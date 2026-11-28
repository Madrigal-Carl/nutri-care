import { expect, test } from '@playwright/test';
import { logInAs, MARIA } from './helpers';

test('an overdue child → Measure now → saved → no longer overdue', async ({
    page,
}) => {
    await logInAs(page, MARIA);
    await page.goto('/follow-ups');

    const firstRow = page.getByRole('tabpanel').locator('tbody tr').first();
    const measureNow = firstRow.getByRole('link', { name: 'Measure now' });
    const childId = new URL(
        (await measureNow.getAttribute('href'))!,
        'http://x',
    ).searchParams.get('child');
    const name = (await firstRow.locator('td').first().innerText())
        .split('\n')[0]
        .trim();
    await measureNow.click();

    await expect(
        page.getByRole('heading', { name: 'Record measurement' }),
    ).toBeVisible();
    // BMI 16.0 (16 kg, 100 cm) is Normal for every age and sex in the WHO tables used here.
    await page.getByLabel('Weight (kg)').fill('16');
    await page.getByLabel('Height (cm)').fill('100');
    await expect(
        page.getByRole('region', { name: 'Compute and classify' }),
    ).toContainText('Normal');
    await page.getByRole('button', { name: 'Save measurement' }).click();
    await expect(page).toHaveURL(new RegExp(`/children/${childId}$`));

    await page.goto('/follow-ups');
    await expect(page.getByRole('tabpanel')).not.toContainText(name);
});
