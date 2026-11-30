import { readFileSync } from 'node:fs';
import type { Browser, Page } from '@playwright/test';
import { expect, test } from '@playwright/test';
import { ADMIN, logIn, logInAs, MARIA } from '../e2e/helpers';

/** Captures every documented screen (see docs/nutricare/screenshots/CAPTIONS.md) in order. */
const DIR = 'docs/nutricare/screenshots';

async function shot(page: Page, name: string, fullPage = false): Promise<void> {
    // Let toasts, popovers and charts settle.
    await page.waitForTimeout(600);
    await page.screenshot({ path: `${DIR}/${name}.png`, fullPage });
}

async function newPage(browser: Browser): Promise<Page> {
    return (await browser.newContext()).newPage();
}

function inviteLink(to: string): string {
    const log = readFileSync('storage/logs/laravel.log', 'utf8').replaceAll(
        '&amp;',
        '&',
    );
    const link = log
        .slice(log.lastIndexOf(to))
        .match(
            /https?:\/\/[^\s"'<>()\]]*\/account\/setup\/\d+\?[^\s"'<>()\]]+/,
        );

    if (!link) {
        throw new Error(`No invite link for ${to} in the mail log`);
    }

    return link[0];
}

async function openActions(page: Page, name: string | RegExp): Promise<void> {
    await page
        .getByRole('button', {
            name: typeof name === 'string' ? `Actions for ${name}` : name,
        })
        .first()
        .click();
}

test('capture the documentation screenshots', async ({ page, browser }) => {
    // Public and login states.
    await page.goto('/', { waitUntil: 'networkidle' });
    await shot(page, '01-landing');
    await page.goto('/login', { waitUntil: 'networkidle' });
    await shot(page, '02-login');

    await logIn(page, 'liza@nutricare.test');
    await expect(page.getByRole('alert').first()).toBeVisible();
    await shot(page, '03-login-pending-account');

    await logIn(page, 'teresa@nutricare.test');
    await expect(page.getByText(/deactivated/i).first()).toBeVisible();
    await shot(page, '04-login-deactivated-account');

    // A fresh invite for Liza (pending) gives the setup link.
    const admin = await newPage(browser);
    await logInAs(admin, ADMIN);
    await admin.goto('/admin/users?q=Liza');
    await openActions(admin, 'Liza Navarro');
    await admin.getByRole('menuitem', { name: /Resend invite/ }).click();
    await expect(admin.getByText(/Invite sent again/)).toBeVisible();
    const setup = await newPage(browser);
    await setup.goto(inviteLink('liza@nutricare.test'), {
        waitUntil: 'networkidle',
    });
    await setup.getByLabel('New password').fill('nutricare-2026');
    await shot(setup, '05-account-setup');

    // Health worker: Maria Dela Cruz (Brgy. Murallon).
    await logInAs(page, MARIA);
    await shot(page, '06-dashboard-health-worker');

    await page.goto('/children');
    await shot(page, '07-children-list');
    await page.goto('/children?status=W');
    await expect(page.locator('tbody tr').first()).toContainText('Wasted');
    await shot(page, '08-children-filtered-wasted');

    await page.goto('/children');
    await page.getByRole('button', { name: 'Register child' }).click();
    let dialog = page.getByRole('dialog', { name: 'Register child' });
    await dialog.getByRole('radio', { name: 'New guardian' }).click();
    await dialog.locator('#guardian_first_name').fill('Lorna');
    await dialog.locator('#guardian_last_name').fill('Dimaculangan');
    await dialog.locator('#guardian_contact_number').fill('09171234567');
    await dialog
        .locator('#guardian_address_line')
        .fill('Blk 2, near the chapel');
    await dialog.locator('#first_name').fill('Paulo');
    await dialog.locator('#last_name').fill('Dimaculangan');
    await dialog.getByRole('radio', { name: 'Boy' }).click();
    await shot(page, '09-register-child-dialog');

    await page.keyboard.press('Escape');
    await page.getByRole('button', { name: 'Register child' }).click();
    dialog = page.getByRole('dialog', { name: 'Register child' });
    await dialog.getByRole('radio', { name: 'New guardian' }).click();
    await dialog.locator('#guardian_contact_number').fill('0917123');
    await dialog.getByRole('button', { name: 'Save', exact: true }).click();
    await expect(dialog.locator('[aria-invalid="true"]').first()).toBeVisible();
    await shot(page, '10-register-child-validation');
    await page.keyboard.press('Escape');

    // Record measurement for a named demo child.
    await page.goto('/children?q=Andrea');
    await openActions(page, 'Andrea Bautista');
    await page.getByRole('menuitem', { name: 'View' }).click();
    await page.locator('a[href*="/measurements/create?child="]').click();
    await expect(page.locator('#child, [id*="child"]').first()).not.toHaveText(
        'Select a child',
    );
    await page.getByLabel('Weight (kg)').fill('9.6');
    await page.getByLabel('Height (cm)').fill('88.5');
    const preview = page.getByRole('region', { name: 'Compute and classify' });
    await expect(preview).toContainText(/Wasted|Normal/);
    await shot(page, '11-record-measurement-preview');
    await page.getByLabel('Weight (kg)').fill('151');
    await page.getByLabel('Height (cm)').click();
    await shot(page, '12-record-measurement-out-of-range');

    await page.goto('/children?q=Ana Reyes');
    await openActions(page, 'Ana Reyes');
    await page.getByRole('menuitem', { name: 'View' }).click();
    await expect(
        page.getByRole('region', { name: 'Latest measurement' }),
    ).toBeVisible();
    await shot(page, '13-child-profile', true);
    await page.getByRole('button', { name: 'Edit' }).first().click();
    await expect(
        page.getByRole('dialog', { name: 'Edit child' }),
    ).toBeVisible();
    await shot(page, '14-edit-child-dialog');
    await page.keyboard.press('Escape');

    await page.goto('/children');
    await openActions(page, /^Actions for /);
    await page.getByRole('menuitem', { name: 'Archive' }).click();
    await expect(page.getByRole('alertdialog')).toBeVisible();
    await shot(page, '15-archive-child-confirm');
    await page.keyboard.press('Escape');

    await page.goto('/children?records=archived');
    await shot(page, '16-children-archived-records');

    await page.goto('/guardians');
    await shot(page, '17-guardians-list');
    await page.getByRole('button', { name: 'Add guardian' }).click();
    dialog = page.getByRole('dialog', { name: 'Add guardian' });
    await dialog.locator('#guardian_municipality').click();
    await page.getByRole('option', { name: 'Boac', exact: true }).click();
    await dialog.locator('#guardian_residence_barangay_id').click();
    await expect(page.getByRole('option').first()).toBeVisible();
    await shot(page, '18-add-guardian-dialog');
    await page.keyboard.press('Escape');
    await page.keyboard.press('Escape');

    await page.goto('/guardians?q=Rosa Reyes');
    await openActions(page, /Rosa Reyes/);
    await page.getByRole('menuitem', { name: 'Archive' }).click();
    await expect(page.getByRole('alertdialog')).toContainText(/archive/i);
    await shot(page, '19-archive-guardian-blocked');
    await page.keyboard.press('Escape');

    await page.goto('/follow-ups');
    await shot(page, '20-follow-ups-overdue');
    await page.goto('/reports', { waitUntil: 'networkidle' });
    await shot(page, '21-reports-health-worker', true);

    await page.goto('/dashboard');
    await page.getByRole('button', { name: 'Log out' }).click();
    await expect(page.getByRole('alertdialog')).toBeVisible();
    await shot(page, '22-log-out-confirm');
    await page.keyboard.press('Escape');

    // Administrator: Carmela Bautista.
    await admin.goto('/admin', { waitUntil: 'networkidle' });
    await shot(admin, '23-dashboard-admin', true);

    await admin.goto('/admin/users');
    await shot(admin, '24-health-workers');
    await admin.getByRole('button', { name: 'Add health worker' }).click();
    dialog = admin.getByRole('dialog', { name: 'Add health worker' });
    await dialog.getByLabel('Full name').fill('Juan Dela Cruz');
    await dialog.getByLabel('Email').fill('juan@example.gov.ph');
    await dialog.getByRole('combobox', { name: 'Municipality' }).click();
    await admin.getByRole('option', { name: 'Boac', exact: true }).click();
    await dialog.getByRole('combobox', { name: 'Barangay' }).click();
    await admin.getByRole('option', { name: 'Murallon', exact: true }).click();
    await shot(admin, '25-add-health-worker-dialog');
    await admin.goto('/admin/users');

    await openActions(admin, 'Jose Aquino');
    await admin.getByRole('menuitem', { name: 'Deactivate' }).click();
    await expect(admin.getByRole('alertdialog')).toBeVisible();
    await shot(admin, '26-deactivate-health-worker-confirm');
    await admin.keyboard.press('Escape');

    await admin.goto('/admin/barangays');
    await shot(admin, '27-barangays');
    await admin.goto('/admin/barangays?q=Mercado');
    await openActions(admin, 'Mercado');
    await admin.getByRole('menuitem', { name: 'Archive' }).click();
    await expect(admin.getByRole('alertdialog')).toContainText('Can’t archive');
    await shot(admin, '28-archive-barangay-blocked');
    await admin.keyboard.press('Escape');

    await admin.goto('/admin/barangays');
    await admin.getByRole('button', { name: 'Add barangay' }).click();
    dialog = admin.getByRole('dialog', { name: 'Add barangay' });
    await dialog.locator('#barangay_municipality').click();
    await admin.getByRole('option', { name: 'Boac', exact: true }).click();
    await dialog.getByLabel('Barangay name').fill('Murallon');
    await dialog.getByRole('button', { name: 'Save' }).click();
    await expect(dialog.locator('[aria-invalid="true"]').first()).toBeVisible();
    await shot(admin, '29-add-barangay-duplicate');
    await admin.keyboard.press('Escape');

    await admin.goto('/admin/statuses');
    await shot(admin, '30-status-settings');
    await openActions(admin, 'Normal');
    await admin.getByRole('menuitem', { name: 'Edit' }).click();
    await admin.locator('#status_interval').fill('400');
    await admin
        .getByRole('dialog')
        .getByRole('button', { name: 'Save' })
        .click();
    await expect(admin.getByText(/between 7 and 365/)).toBeVisible();
    await shot(admin, '31-status-interval-out-of-range');
    await admin.keyboard.press('Escape');

    await admin.goto('/admin/standards');
    await shot(admin, '32-who-standards');
    await openActions(admin, /^Actions for /);
    await admin.getByRole('menuitem', { name: 'Edit' }).click();
    await admin.locator('#std_low').fill('5');
    await admin.locator('#std_note').fill('Checking the order rule');
    await admin
        .getByRole('dialog')
        .getByRole('button', { name: 'Save' })
        .click();
    await expect(admin.locator('#std_low')).toHaveAttribute(
        'aria-invalid',
        'true',
    );
    await shot(admin, '33-who-standard-order-error');
    await admin.keyboard.press('Escape');

    await admin.goto('/reports', { waitUntil: 'networkidle' });
    await shot(admin, '34-reports-admin', true);
    await admin.goto('/admin/municipalities');
    await shot(admin, '35-municipalities');
});
