import type { Page } from '@playwright/test';
import { expect } from '@playwright/test';

/** Demo accounts from DemoUserSeeder (local only). */
export const MARIA = 'maria@nutricare.test';
export const ADMIN = 'admin@nutricare.test';
export const PASSWORD = 'password';

export async function logIn(
    page: Page,
    email: string,
    password = PASSWORD,
): Promise<void> {
    // Pages are server-rendered: wait until the scripts have loaded and hydrated the form.
    await page.goto('/login', { waitUntil: 'networkidle' });
    await page.getByLabel('Email address').fill(email);
    await page.getByLabel('Password', { exact: true }).fill(password);
    await page.getByRole('button', { name: 'Log in' }).click();
}

export async function logInAs(page: Page, email: string): Promise<void> {
    await logIn(page, email);
    await expect(page).toHaveURL(email === ADMIN ? /\/admin$/ : /\/dashboard$/);
}

/** Confirms the open alert dialog with the given button label. */
export async function confirm(page: Page, label: string): Promise<void> {
    await page
        .getByRole('alertdialog')
        .getByRole('button', { name: label })
        .click();
}
