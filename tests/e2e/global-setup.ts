import { execSync } from 'node:child_process';
import { e2eEnv } from './env';

/** A freshly migrated and seeded nutri_care_e2e for every run (the demo seed is deterministic). */
export default function globalSetup(): void {
    execSync('php artisan migrate:fresh --seed --force --no-interaction', {
        env: { ...process.env, ...e2eEnv },
        stdio: 'inherit',
    });
}
