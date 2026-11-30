/**
 * The E2E app runs on its own port against its own database (nutri_care_e2e), so the
 * dev database is never reseeded. Invite emails go to storage/logs/laravel.log.
 */
export const port = 8123;
export const baseURL = `http://127.0.0.1:${port}`;

export const e2eEnv = {
    DB_DATABASE: 'nutri_care_e2e',
    APP_URL: baseURL,
    MAIL_MAILER: 'log',
    LOG_CHANNEL: 'single',
    // Boost's dev logger posts every console line back to the app; the single-threaded
    // PHP server stalls under it.
    BOOST_BROWSER_LOGS_WATCHER: 'false',
};
