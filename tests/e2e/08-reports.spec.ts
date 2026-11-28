import { readFileSync } from 'node:fs';
import { expect, test } from '@playwright/test';
import { ADMIN, logInAs, MARIA } from './helpers';

for (const [role, email] of [
    ['health worker', MARIA],
    ['administrator', ADMIN],
] as const) {
    test(`reports render every chart and export a CSV (${role})`, async ({
        page,
    }) => {
        await logInAs(page, email);
        await page.goto('/reports');

        for (const chart of [
            /^Current status/,
            /^Status mix by month/,
            /^Children who moved/,
            /^Measurements recorded/,
            /^Improved/,
        ]) {
            await expect(page.getByRole('img', { name: chart })).toBeVisible();
        }
        await expect(
            page.locator('.recharts-bar-rectangle').first(),
        ).toBeVisible();

        const [download] = await Promise.all([
            page.waitForEvent('download'),
            page.getByRole('link', { name: 'Export CSV' }).click(),
        ]);
        const csv = readFileSync(await download.path(), 'utf8')
            .trim()
            .split('\n');
        expect(download.suggestedFilename()).toMatch(/^nutricare-.+\.csv$/);
        expect(csv[0]).toContain('Child code');
        expect(csv.length).toBeGreaterThan(1);
    });
}
