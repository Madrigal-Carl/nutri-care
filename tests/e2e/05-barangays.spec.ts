import { expect, test } from '@playwright/test';
import { ADMIN, confirm, logInAs } from './helpers';

test('archiving a barangay in use is blocked; San Roque archives and restores', async ({
    page,
}) => {
    await logInAs(page, ADMIN);
    await page.goto('/admin/barangays');

    await page.getByRole('button', { name: 'Actions for Poblacion' }).click();
    await page.getByRole('menuitem', { name: 'Archive' }).click();
    const blocked = page.getByRole('alertdialog');
    await expect(blocked).toContainText('Can’t archive Poblacion yet');
    await expect(blocked).toContainText('Move or archive them first.');
    await page.keyboard.press('Escape');

    await page.getByRole('button', { name: 'Actions for San Roque' }).click();
    await page.getByRole('menuitem', { name: 'Archive' }).click();
    await confirm(page, 'Archive');
    await expect(page.getByText('San Roque archived.')).toBeVisible();
    await expect(page.getByRole('row', { name: /San Roque/ })).toHaveCount(0);

    await page.getByRole('button', { name: /^Records/ }).click();
    await page.getByRole('option', { name: /Archived/ }).click();
    await page.keyboard.press('Escape');
    await expect(page.getByRole('row', { name: /San Roque/ })).toBeVisible();

    await page.getByRole('button', { name: 'Actions for San Roque' }).click();
    await page.getByRole('menuitem', { name: 'Restore' }).click();
    await confirm(page, 'Restore');
    await expect(page.getByText('San Roque restored.')).toBeVisible();

    await page.goto('/admin/barangays');
    await expect(page.getByRole('row', { name: /San Roque/ })).toBeVisible();
});
