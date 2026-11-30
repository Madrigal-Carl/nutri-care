# Screenshot captions

Captured with Playwright at 1440×900 (light mode) from a freshly seeded demo database on 2026-11-29 by `npx playwright test --config playwright.screenshots.config.ts` (`tests/screenshots/capture.spec.ts`). Health worker: Maria Dela Cruz (Barangay Murallon). Administrator: Carmela Bautista. Names `NN-page-state.png`. A few are full-page captures of long pages (13, 21, 23, 34).

| File | Page · state | What it shows |
|---|---|---|
| 01-landing.png | Landing | Public page: problem, features, how it works, the five statuses, roles. No sign-up. A live sample is classified by `fn_classify_bmi`. |
| 02-login.png | Log in | Accounts are created by the administrator; there is no registration link. |
| 03-login-pending-account.png | Log in · pending | A health worker who hasn't used the invite link yet is told to check their email. |
| 04-login-deactivated-account.png | Log in · deactivated | A deactivated account is refused with a clear message. |
| 05-account-setup.png | Account setup | The invite link: verify the email and set a password (rules checked live). |
| 06-dashboard-health-worker.png | Dashboard · health worker | Barangay KPIs, priority children, follow-ups due, status mix and trend. |
| 07-children-list.png | Children · list (Read) | Search, dropdown filters (Status, Sex, Records), status badges, next check-up. |
| 08-children-filtered-wasted.png | Children · filtered | Status = Wasted, kept in the URL. |
| 09-register-child-dialog.png | Register child (Create) | Child and a new guardian in one form, saved in one transaction. The address is Municipality → Barangay dropdowns, defaulting to the worker's barangay, plus a house no./street line. |
| 10-register-child-validation.png | Register child · validation | Form Request errors under each field before anything reaches the database. |
| 11-record-measurement-preview.png | Record measurement (Create) | Live "Compute and classify": age, BMI and status from `fn_classify_bmi`, on the WHO band, with the follow-up it schedules. |
| 12-record-measurement-out-of-range.png | Record measurement · invalid | Weight outside 1–150 kg (mirrors `chk_measurements_weight`); no classification is shown. |
| 13-child-profile.png | Child profile (Read) | Growth chart over the WHO bands, measurement history (Update/Archive per row), guardian, monitoring state. |
| 14-edit-child-dialog.png | Edit child (Update) | Edit the child's details. |
| 15-archive-child-confirm.png | Archive child · confirm | Every archive asks first; nothing is hard-deleted. |
| 16-children-archived-records.png | Children · Records: Archived | Archived children, with Restore. |
| 17-guardians-list.png | Guardians · list (Read) | Guardians with their address (house line, then barangay and municipality from the barangay row) and children. |
| 18-add-guardian-dialog.png | Add guardian (Create) | Address picked from searchable Municipality and Barangay dropdowns (barangay list open); contact number checked as 09 + 9 digits (`chk_guardians_contact`). |
| 19-archive-guardian-blocked.png | Archive guardian · blocked | A guardian with active children can't be archived (`trg_guardians_before_update`). |
| 20-follow-ups-overdue.png | Follow-ups · overdue | Children past their next check-up, days late, Measure now. |
| 21-reports-health-worker.png | Reports · health worker | KPIs, status donut, monthly status mix, recoveries, status change, age groups, weekly measurements, lists, CSV export. |
| 22-log-out-confirm.png | Log out · confirm | Logging out asks first. |
| 23-dashboard-admin.png | Dashboard · administrator | City-wide KPIs, status by barangay, on-time follow-ups, health worker activity. |
| 24-health-workers.png | Health workers (Read) | Accounts with state (Active, Pending, Deactivated), barangay, children recorded, last login. |
| 25-add-health-worker-dialog.png | Add health worker (Create) | Creates the account and emails a setup link. The assigned barangay is picked like a guardian address: Municipality first, then a Barangay dropdown narrowed to that municipality. |
| 26-deactivate-health-worker-confirm.png | Deactivate · confirm | Users are deactivated, never deleted; their records stay. |
| 27-barangays.png | Barangays (Read) | Marinduque's 218 barangays with their municipality, guardians, workers and children; Municipality and in-use filters. |
| 28-archive-barangay-blocked.png | Archive barangay · blocked | A barangay still in use can't be archived (`trg_barangays_before_update`). |
| 29-add-barangay-duplicate.png | Add barangay · duplicate | Duplicate name in the same municipality refused (`uq_barangays_municipality_name`). |
| 30-status-settings.png | Status settings (Read) | The five statuses, priority flag and check-up interval. |
| 31-status-interval-out-of-range.png | Edit status · invalid | Interval outside 7–365 days (`chk_statuses_interval`). |
| 32-who-standards.png | WHO reference (Read) | The 290 BMI-for-age cut-off rows, Default/Modified, Reset. |
| 33-who-standard-order-error.png | Edit cut-offs · invalid | Cut-offs must increase (`chk_standards_order`), and a reason is required. |
| 34-reports-admin.png | Reports · administrator | City-wide reports with the barangay picker and the status-by-barangay table. |
| 35-municipalities.png | Municipalities (Read) | The six municipalities of Marinduque with their barangay counts; one with active barangays can't be archived (`trg_municipalities_before_update`). |
