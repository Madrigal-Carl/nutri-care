import { expect, test } from '@playwright/test';
import { MARIA, PASSWORD } from './helpers';

test('landing → log in as Maria → dashboard shows the KPIs', async ({
    page,
}) => {
    await page.goto('/');
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(
        'Know which children need help the day they’re weighed.',
    );
    await expect(
        page.getByRole('link', { name: /register|sign up/i }),
    ).toHaveCount(0);

    await page.getByRole('link', { name: 'Log in to NutriCare' }).click();
    await expect(page).toHaveURL(/\/login$/);
    await page.getByLabel('Email address').fill(MARIA);
    await page.getByLabel('Password', { exact: true }).fill(PASSWORD);
    await page.getByRole('button', { name: 'Log in' }).click();

    await expect(page).toHaveURL(/\/dashboard$/);
    const summary = page.getByRole('region', { name: 'Summary' });
    for (const kpi of [
        'Children monitored',
        'Need assistance',
        'Measured this month',
        'Follow-ups overdue',
    ]) {
        await expect(summary).toContainText(kpi);
    }
});
