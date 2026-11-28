import { expect, test } from '@playwright/test';
import { logInAs, MARIA } from './helpers';

/** A birth date that makes the child 80 months old today (6 y 8 m). */
function birthDateFor80Months(): string {
    const d = new Date();
    d.setMonth(d.getMonth() - 80);
    d.setDate(d.getDate() - 10);

    return d.toISOString().slice(0, 10);
}

test.describe.configure({ mode: 'serial' });

test('register a child with a new guardian, measure, see Wasted on the profile and dashboard', async ({
    page,
}) => {
    await logInAs(page, MARIA);

    // Flow 2: register with a new guardian → Save and measure.
    await page.goto('/children');
    await page.getByRole('button', { name: 'Register child' }).click();
    const dialog = page.getByRole('dialog', { name: 'Register child' });
    await dialog.getByRole('radio', { name: 'New guardian' }).click();
    await dialog.locator('#guardian_first_name').fill('Lorna');
    await dialog.locator('#guardian_last_name').fill('Dimaculangan');
    await dialog.locator('#guardian_contact_number').fill('09171234567');
    // Municipality and barangay default to the worker's own (Boac > Murallon); pick the purok.
    await expect(dialog.locator('#guardian_barangay')).toHaveText('Murallon');
    await dialog.locator('#guardian_purok_id').click();
    await page.getByRole('option', { name: 'Purok 3', exact: true }).click();
    await dialog.locator('#guardian_address_line').fill('Blk 2');
    await dialog.locator('#first_name').fill('Paulo');
    await dialog.locator('#last_name').fill('Dimaculangan');
    await dialog.getByRole('radio', { name: 'Boy' }).click();
    await dialog.locator('#birth_date').fill(birthDateFor80Months());
    await dialog.getByRole('button', { name: 'Save and measure' }).click();

    await expect(
        page.getByRole('heading', { name: 'Record measurement' }),
    ).toBeVisible();
    await page.getByLabel('Weight (kg)').fill('17.2');
    await page.getByLabel('Height (cm)').fill('116');
    const preview = page.getByRole('region', { name: 'Compute and classify' });
    await expect(preview).toContainText('Wasted');
    await expect(preview).toContainText('priority follow-up');
    await page.getByRole('button', { name: 'Save measurement' }).click();

    // The profile header carries the status badge; Wasted schedules the next check-up in 30 days.
    const header = page
        .getByRole('heading', { level: 1, name: /Paulo Dimaculangan/ })
        .locator('..');
    await expect(header).toContainText('Wasted');
    const in30Days = new Date();
    in30Days.setDate(in30Days.getDate() + 30);
    const due = new Intl.DateTimeFormat('en-US', {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
    }).format(in30Days);
    await expect(
        page.getByRole('region', { name: 'Latest measurement' }),
    ).toContainText(due);

    // Flow 3: the dashboard lists him under Priority children (most recently measured first).
    await page.goto('/dashboard');
    const priority = page.locator('section', {
        has: page.getByRole('heading', { name: 'Priority children' }),
    });
    await expect(priority).toContainText('Paulo Dimaculangan');
});
