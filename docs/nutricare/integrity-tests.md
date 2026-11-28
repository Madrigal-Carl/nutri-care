# NutriCare integrity tests

Documentation sections 6.1–6.3. Every rule is enforced twice: in MySQL (constraint, trigger, function or view), so no client can break it, and in a Laravel Form Request, so the user gets a friendly message before the database is reached. Each test below runs against MySQL (`nutri_care_test`). Most write straight to the database and bypass the app, to prove the database layer holds on its own.

**Run:** `php artisan test --compact` on 2026-11-29 (PHP and MySQL both on UTC, as in CI). Result: **243 tests, 241 passed, 2 skipped, 0 failed** (1068 assertions). The two skipped tests are the starter kit's two-factor security-page tests; two-factor authentication is turned off in this app. "Actual" below is from that run.

## 1. Domain constraints (CHECK, generated column)

| # | Rule | Database object | Test case (bypassing the app) | Expected | Actual | App-side check |
|---|---|---|---|---|---|---|
| 1 | Contact number is `09` + 9 digits | `chk_guardians_contact` | insert 08123456789, 0912345678, 0917123456a | rejected by CHECK; 09171234567 and NULL accepted | Pass | `GuardianRules` regex: "Use a mobile number like 09171234567." |
| 2 | Weight 1–150 kg | `chk_measurements_weight` | insert weight 0 and 151 | rejected | Pass | `StoreMeasurementRequest` between:1,150 (screenshot 12) |
| 3 | Height 40–200 cm | `chk_measurements_height` | insert height 39 and 201 | rejected | Pass | `StoreMeasurementRequest` between:40,200 |
| 4 | Check-up interval 7–365 days | `chk_statuses_interval` | update Normal to 400 days | rejected | Pass | `StatusRequest` between:7,365 (screenshot 31) |
| 5 | WHO cut-offs strictly increasing | `chk_standards_order` | `low` below `severe_low` | rejected | Pass | `StandardRequest` gt: rule, "Must be higher than …" (screenshot 33) |
| 6 | WHO cut-offs within 5–40 | `chk_standards_range` | `very_high` = 41 | rejected | Pass | `StandardRequest` between:5,40 |
| 7 | WHO age 0–144 months | `chk_standards_age` | `age_months` = 145 | rejected | Pass | not editable in the UI |
| 8 | BMI is never typed | `measurements.bmi` GENERATED STORED | insert 17.2 kg, 116 cm | bmi = 12.78 | Pass | the field doesn't exist in any form |

## 2. Keys (UNIQUE, FOREIGN KEY)

| # | Rule | Database object | Test case | Expected | Actual | App-side check |
|---|---|---|---|---|---|---|
| 9 | Child code unique, archived included | `uq_children_code` | insert a second NC-2026-0001 | duplicate-key error | Pass | `Child::nextCode()` counts archived children too |
| 10 | One measurement per child per day | `uq_measurements_child_date` | two rows, same child and date | duplicate-key error | Pass | `StoreMeasurementRequest` unique; an archived duplicate says "Restore it instead" |
| 11 | Barangay names unique within a municipality, archived included | `uq_barangays_municipality_name` | insert "Malbog" twice in Boac; once in Buenavista | duplicate-key error; the other town is accepted | Pass | `BarangayRequest`: "Mercado already exists in this municipality." (screenshot 29) |
| 11a | Municipality names unique; purok names unique within a barangay | `uq_municipalities_name`, `uq_puroks_barangay_name` | insert "Gasan" twice; "Purok 1" twice in one barangay | duplicate-key error | Pass | `MunicipalityRequest`, `PurokRequest` (archived duplicates say "Restore it") |
| 12 | User email unique | `uq_users_email` | two users with one email | duplicate-key error | Pass | `StoreUserRequest` unique |
| 13 | Barangay with guardians can't be deleted | `fk_guardians_barangay_id` ON DELETE RESTRICT | `DELETE FROM barangays` | FK error | Pass | the app never hard-deletes; it archives |
| 13a | Purok a guardian lives in, and a municipality with barangays, can't be deleted | `fk_guardians_purok_id`, `fk_barangays_municipality_id` RESTRICT | `DELETE FROM puroks`, `DELETE FROM municipalities` | FK error | Pass | archive only |
| 14 | Guardian with children can't be deleted | `fk_children_guardian_id` RESTRICT | `DELETE FROM guardians` | FK error | Pass | archive only |
| 15 | User who recorded data can't be deleted | `fk_measurements_recorded_by` RESTRICT | `DELETE FROM users` | FK error | Pass | users are deactivated, never deleted |
| 16 | A deleted child takes its measurements | `fk_measurements_child_id` CASCADE | hard-delete a child | its measurements are gone | Pass | (maintenance only; the UI archives) |

## 3. Triggers (rules CHECK cannot express)

| # | Rule | Trigger | Test case | Expected | Actual | App-side check |
|---|---|---|---|---|---|---|
| 17 | Birth date not in the future | `trg_children_before_insert/update` | insert tomorrow's date | SIGNAL 45000 "Birth date cannot be in the future." | Pass | `StoreChildRequest`/`UpdateChildRequest` before_or_equal:today |
| 18 | Child is 12 or younger at registration | `trg_children_before_insert` | 145 months old; exactly 144 | rejected; accepted | Pass | `StoreChildRequest`/`UpdateChildRequest` after_or_equal |
| 19 | Measurement not in the future | `trg_measurements_before_insert/update` | dated tomorrow, or moved there | rejected | Pass | `StoreMeasurementRequest` before_or_equal:today |
| 20 | Measurement not before birth | `trg_measurements_before_insert` | the day before the birth date; on the birth date | rejected; accepted | Pass | `StoreMeasurementRequest` after_or_equal:birth date |
| 21 | Child 12 or younger on the measurement date | `trg_measurements_before_insert` | at 145 months; at exactly 144 | rejected; accepted | Pass | `StoreMeasurementRequest` |
| 22 | Guardian with an active child can't be archived | `trg_guardians_before_update` | set `deleted_at` | SIGNAL "Guardian has active children and cannot be archived." | Pass | blocked dialog (screenshot 19) |
| 23 | …allowed once the children are archived | same | archive children first | accepted | Pass | |
| 24 | Barangay in use can't be archived | `trg_barangays_before_update` | active guardian, active user, or a guardian of another barangay living in one of its puroks | rejected | Pass | blocked dialog naming the counts (screenshot 28) |
| 25 | …a deactivated user doesn't count | same | only a deactivated user | accepted | Pass | |
| 26 | Other edits to a barangay in use are fine | same | rename it | accepted | Pass | |
| 26a | Municipality with an active barangay can't be archived | `trg_municipalities_before_update` | set `deleted_at` | SIGNAL "Municipality has active barangays and cannot be archived." | Pass | blocked dialog on the Municipalities page |
| 26b | Purok where active guardians live can't be archived | `trg_puroks_before_update` | set `deleted_at` | SIGNAL "Purok has active guardians and cannot be archived." | Pass | blocked dialog on the Puroks page |
| 26c | Nothing is restored under an archived parent | `trg_barangays_before_update`, `trg_puroks_before_update` | restore a barangay of an archived municipality, a purok of an archived barangay | SIGNAL "… Restore the municipality / barangay first." | Pass | "Restore Boac first, then the barangay." |
| 26d | A guardian's address must be an active purok | `trg_guardians_before_insert/update` | insert, or move, a guardian into an archived purok | SIGNAL "Purok is archived. Choose an active purok." | Pass | `GuardianRules`: purok, barangay and municipality all active |
| 27 | A trigger error reaches the user as a form error | `bootstrap/app.php` handler for SQLSTATE 45000 | bypass the Form Request | 422 / form error with the trigger's text, never a 500 | Pass | |

## 4. Classification function and views

| # | Rule | Object | Test case | Expected | Actual |
|---|---|---|---|---|---|
| 28 | Status at each WHO cut-off | `fn_classify_bmi` | boy and girl at 24 and 96 months, a BMI just below and exactly at each cut-off | SW / W / N / OW / OB on the right side of every boundary | Pass |
| 29 | No status outside 0–144 months | `fn_classify_bmi` | age 145 | NULL | Pass |
| 30 | Status is never stored | `fn_classify_bmi` + `vw_measurement_assessments` | edit a cut-off, re-read an old measurement | its status changes at once | Pass |
| 31 | The live preview matches the saved status | `MeasurementController::preview` → `fn_classify_bmi` | BMI 11.0, 12.5, 15.0, 18.6, 21.0 | preview = view after saving | Pass |
| 32 | Latest status = newest active measurement | `vw_child_latest_status` | archive the latest measurement, then restore it | falls back to the previous one, then returns | Pass |
| 33 | Next check-up and overdue are derived | `vw_child_latest_status` | measured 31 days ago as Wasted (30-day interval) | overdue; due today is not overdue | Pass |
| 34 | Archived rows drop out everywhere | all three views | archive a child, then restore | gone, then back | Pass |
| 35 | Barangay summary counts | `vw_barangay_status_summary` | known children per status | counts, priority children, overdue, % | Pass |
| 36 | Views are read-only in the app | `ChildLatestStatus` model | `save()` on a view model | exception | Pass |

## 5. Transaction

| # | Rule | Test case | Expected | Actual |
|---|---|---|---|---|
| 37 | A new guardian and child are saved together or not at all | `ChildController::store` in `DB::transaction()`; SQL version in `database/sql/advanced_queries.sql` with a child the trigger rejects | ROLLBACK leaves 0 guardians named "Rollback Example" | Pass (sample output: `orphan_guardians = 0`) |

## 6. Database errors shown in the UI

Screenshots in `docs/nutricare/screenshots/` (see `CAPTIONS.md`):

- `12-record-measurement-out-of-range.png`: weight outside 1–150 kg, caught before saving
- `19-archive-guardian-blocked.png`: guardian with active children (the rule behind `trg_guardians_before_update`)
- `28-archive-barangay-blocked.png`: barangay still in use (`trg_barangays_before_update`)
- `29-add-barangay-duplicate.png`: duplicate barangay name in one municipality (`uq_barangays_municipality_name`)
- `31-status-interval-out-of-range.png`: interval outside 7–365 days (`chk_statuses_interval`)
- `33-who-standard-order-error.png`: cut-offs out of order (`chk_standards_order`)
