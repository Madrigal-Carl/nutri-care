import { expect, test } from '@playwright/test';
import { confirm, logInAs, MARIA } from './helpers';

test('log out from the sidebar asks first, then signs out', async ({
    page,
}) => {
    await logInAs(page, MARIA);

    await page.getByRole('button', { name: 'Log out' }).click();
    await expect(page.getByRole('alertdialog')).toContainText(
        'Log out of NutriCare?',
    );
    await confirm(page, 'Log out');

    await expect(page).toHaveURL(/\/(login)?$/);
    await page.goto('/dashboard');
    await expect(page).toHaveURL(/\/login$/);
});
