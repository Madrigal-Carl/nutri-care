import { expect, test } from '@playwright/test';
import { confirm, logInAs, MARIA } from './helpers';

test('filter Wasted girls, archive one, restore it from Archived', async ({
    page,
}) => {
    await logInAs(page, MARIA);
    await page.goto('/children');

    await page.getByRole('button', { name: /^Status/ }).click();
    await page.getByRole('option', { name: /^Wasted/ }).click();
    await page.keyboard.press('Escape');
    // Each filter is a visit; wait for it before the next so one doesn't replace the other.
    await expect(page).toHaveURL(/status=W/);
    await page.getByRole('button', { name: /^Sex/ }).click();
    await page.getByRole('option', { name: /^Girl/ }).click();
    await page.keyboard.press('Escape');
    await expect(page).toHaveURL(/status=W.*sex=female|sex=female.*status=W/);

    const rows = page.locator('tbody tr');
    await expect(rows.first()).toBeVisible();
    for (const row of await rows.all()) {
        await expect(row).toContainText('Wasted');
        await expect(row).toContainText('Girl');
    }

    const name = (
        await rows
            .first()
            .locator('td')
            .first()
            .locator('a, span')
            .first()
            .innerText()
    ).trim();
    await rows
        .first()
        .getByRole('button', { name: /^Actions for / })
        .click();
    await page.getByRole('menuitem', { name: 'Archive' }).click();
    await confirm(page, 'Archive');
    await expect(page.locator('tbody')).not.toContainText(name);

    await page.getByRole('button', { name: /^Records/ }).click();
    await page.getByRole('option', { name: /Archived/ }).click();
    await page.keyboard.press('Escape');
    const archived = page.getByRole('row', { name: new RegExp(name) });
    await expect(archived).toBeVisible();
    await archived.getByRole('button', { name: /^Actions for / }).click();
    await page.getByRole('menuitem', { name: 'Restore' }).click();
    await confirm(page, 'Restore');
    await expect(page.locator('tbody')).not.toContainText(name);
});
