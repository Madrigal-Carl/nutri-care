import { expect, test } from '@playwright/test';
import { ADMIN, MARIA, confirm, logInAs } from './helpers';

test('archiving a barangay in use is blocked; Balaring archives and restores', async ({
    page,
}) => {
    await logInAs(page, ADMIN);
    // 218 barangays: narrow to Boac's demo barangays by search.
    await page.goto('/admin/barangays?q=Mercado');

    await page.getByRole('button', { name: 'Actions for Mercado' }).click();
    await page.getByRole('menuitem', { name: 'Archive' }).click();
    const blocked = page.getByRole('alertdialog');
    await expect(blocked).toContainText('Can’t archive Mercado yet');
    await expect(blocked).toContainText('Move or archive them first.');
    await page.keyboard.press('Escape');

    await page.goto('/admin/barangays?q=Balaring');
    await page.getByRole('button', { name: 'Actions for Balaring' }).click();
    await page.getByRole('menuitem', { name: 'Archive' }).click();
    await confirm(page, 'Archive');
    await expect(page.getByText('Balaring archived.')).toBeVisible();
    await expect(page.getByRole('row', { name: /Balaring/ })).toHaveCount(0);

    await page.getByRole('button', { name: /^Records/ }).click();
    await page.getByRole('option', { name: /Archived/ }).click();
    await page.keyboard.press('Escape');
    await expect(page.getByRole('row', { name: /Balaring/ })).toBeVisible();

    await page.getByRole('button', { name: 'Actions for Balaring' }).click();
    await page.getByRole('menuitem', { name: 'Restore' }).click();
    await confirm(page, 'Restore');
    await expect(page.getByText('Balaring restored.')).toBeVisible();

    await page.goto('/admin/barangays?q=Balaring');
    await expect(page.getByRole('row', { name: /Balaring/ })).toBeVisible();
});

test('the admin adds a purok, and a health worker can pick it in a guardian address', async ({
    page,
    browser,
}) => {
    await logInAs(page, ADMIN);
    await page.goto('/admin/barangays?q=Murallon');
    await page.getByRole('button', { name: 'Actions for Murallon' }).click();
    await page.getByRole('menuitem', { name: 'Manage puroks' }).click();
    await expect(page).toHaveURL(/\/admin\/puroks\?/);
    await expect(page.getByRole('row', { name: /Purok 7/ })).toBeVisible();

    await page.getByRole('button', { name: 'Add purok' }).click();
    const dialog = page.getByRole('dialog', { name: 'Add purok' });
    await expect(dialog.locator('#purok_barangay')).toHaveText('Murallon');
    await dialog.getByLabel('Purok name').fill('Purok 8');
    await dialog.getByRole('button', { name: 'Save' }).click();
    await expect(page.getByText('Purok 8, Murallon added.')).toBeVisible();

    // In-use puroks explain why they can't be archived.
    await page
        .getByRole('button', { name: 'Actions for Purok 2, Murallon' })
        .click();
    await page.getByRole('menuitem', { name: 'Archive' }).click();
    await expect(page.getByRole('alertdialog')).toContainText(
        'Can’t archive Purok 2, Murallon yet',
    );
    await page.keyboard.press('Escape');

    const worker = await (await browser.newContext()).newPage();
    await logInAs(worker, MARIA);
    await worker.goto('/guardians');
    await worker.getByRole('button', { name: 'Add guardian' }).click();
    await worker
        .getByRole('dialog', { name: 'Add guardian' })
        .locator('#guardian_purok_id')
        .click();
    await expect(
        worker.getByRole('option', { name: 'Purok 8', exact: true }),
    ).toBeVisible();
});
