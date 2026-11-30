import { defineConfig, devices } from '@playwright/test';
import { baseURL, e2eEnv, port } from './tests/e2e/env';

/**
 * End-to-end flows from docs/nutricare/06-testing-qa-and-docs.md §2. Specs share one
 * seeded database and run in file order, one at a time. Run: npx playwright test
 */
export default defineConfig({
    testDir: 'tests/e2e',
    globalSetup: './tests/e2e/global-setup.ts',
    fullyParallel: false,
    workers: 1,
    timeout: 60_000,
    expect: { timeout: 10_000 },
    reporter: [
        ['list'],
        ['html', { outputFolder: 'tests/e2e/report', open: 'never' }],
    ],
    outputDir: 'tests/e2e/results',
    use: {
        baseURL,
        trace: 'retain-on-failure',
        screenshot: 'only-on-failure',
    },
    projects: [
        {
            name: 'chromium',
            use: {
                ...devices['Desktop Chrome'],
                viewport: { width: 1440, height: 900 },
            },
        },
    ],
    // `php artisan serve` drops most environment variables, so run PHP's server with
    // Laravel's router directly to pass the E2E database through.
    webServer: {
        // Laravel's router resolves index.php from the working directory, like `artisan serve`.
        command: `php -S 127.0.0.1:${port} ../vendor/laravel/framework/src/Illuminate/Foundation/resources/server.php`,
        cwd: 'public',
        // The built-in server logs every connection to stderr; failures show in the page instead.
        stdout: 'ignore',
        stderr: 'ignore',
        url: `${baseURL}/up`,
        env: e2eEnv,
        reuseExistingServer: false,
        timeout: 60_000,
    },
});
