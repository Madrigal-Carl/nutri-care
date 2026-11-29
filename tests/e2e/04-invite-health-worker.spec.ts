import { readFileSync } from 'node:fs';
import { expect, test } from '@playwright/test';
import { ADMIN, confirm, logIn, logInAs } from './helpers';

const name = 'Tomas Reyes';
const email = `tomas.${Date.now()}@nutricare.test`;
const password = 'Weigh-in 2026';

/** The setup link from the newest invite email to `to` in the mail log. */
function inviteLink(to: string): string {
    const log = readFileSync('storage/logs/laravel.log', 'utf8').replaceAll(
        '&amp;',
        '&',
    );
    const tail = log.slice(log.lastIndexOf(to));
    const link = tail.match(
        /https?:\/\/[^\s"'<>()\]]*\/account\/setup\/\d+\?[^\s"'<>()\]]+/,
    );

    if (!link) {
        throw new Error(`No invite link for ${to} in the mail log`);
    }

    return link[0];
}

test('admin invites a health worker → pending → sets a password → logs in → deactivated', async ({
    page,
    browser,
}) => {
    await logInAs(page, ADMIN);
    await page.goto('/admin/users');
    await page.getByRole('button', { name: 'Add health worker' }).click();
    // Named: the Barangay combobox's popover is a dialog too.
    const dialog = page.getByRole('dialog', { name: 'Add health worker' });
    await dialog.getByLabel('Full name').fill(name);
    await dialog.getByLabel('Email').fill(email);
    await dialog.getByRole('combobox', { name: 'Municipality' }).click();
    await page.getByRole('option', { name: 'Boac' }).click();
    await dialog.getByRole('combobox', { name: 'Barangay' }).click();
    await page.getByRole('option', { name: 'Murallon' }).click();
    await dialog.getByRole('button', { name: 'Send invite' }).click();
    await expect(dialog).toBeHidden();
    await expect(
        page.getByRole('row', { name: new RegExp(name) }),
    ).toContainText('Pending');

    // Before the invite is used there is no password, so any login is refused.
    const worker = await (await browser.newContext()).newPage();
    await logIn(worker, email, password);
    await expect(worker).toHaveURL(/\/login$/);
    await expect(
        worker.getByText('These credentials do not match our records.'),
    ).toBeVisible();

    // Open the setup link from the mail log and set a password.
    await worker.goto(inviteLink(email));
    await worker.getByLabel('New password').fill(password);
    await worker.getByLabel(/Confirm/).fill(password);
    await worker
        .getByRole('button', { name: 'Verify email and set password' })
        .click();
    await expect(worker).toHaveURL(/\/login$/);
    await expect(worker.getByText(/Email verified/)).toBeVisible();

    await logIn(worker, email, password);
    await expect(worker).toHaveURL(/\/dashboard$/);

    // The admin deactivates the account; the next login is refused.
    await page.reload();
    await page.getByRole('button', { name: `Actions for ${name}` }).click();
    await page.getByRole('menuitem', { name: 'Deactivate' }).click();
    await confirm(page, 'Deactivate');
    await expect(page.getByRole('row', { name: new RegExp(name) })).toHaveCount(
        0,
    );

    await worker.context().clearCookies();
    await logIn(worker, email, password);
    await expect(
        worker.getByText(
            'Your account is deactivated. Contact your administrator.',
        ),
    ).toBeVisible();
});
