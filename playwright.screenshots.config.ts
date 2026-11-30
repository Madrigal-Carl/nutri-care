import { defineConfig } from '@playwright/test';
import base from './playwright.config';

/**
 * Re-captures docs/nutricare/screenshots/*.png against a freshly seeded nutri_care_e2e.
 * Run: npx playwright test --config playwright.screenshots.config.ts
 */
export default defineConfig({
    ...base,
    testDir: 'tests/screenshots',
    reporter: 'list',
    timeout: 300_000,
    use: { ...base.use, actionTimeout: 15_000 },
});
