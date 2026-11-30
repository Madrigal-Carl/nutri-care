# 06 · Testing, QA and documentation outputs

## 1. Automated tests (Pest/PHPUnit on MySQL `nutri_care_test`)

Point `phpunit.xml` at MySQL, not SQLite. SQLite can't run the function, triggers or views. Use `RefreshDatabase`, and seed the WHO standards and statuses in the test setup.

**Database integrity (`tests/Feature/Database/`)**
- `fn_classify_bmi`: for one boy and one girl row at ages ≤ 60 and > 60, a BMI just below and at each cut-off returns the right code. Out-of-range age returns NULL.
- Generated `bmi` matches weight ÷ height².
- Triggers reject: a measurement in the future; before birth; over 144 months; a child born in the future; a child older than 144 months at registration.
- CHECK rejects: weight 0 / 151, height 39 / 201, end_date < start_date, a bad contact number format, a check-up interval of 400.
- UNIQUE rejects: duplicate child_code, two measurements on the same day, a duplicate barangay name, a duplicate user email.
- FK RESTRICT blocks hard-deleting a barangay with guardians, a guardian with children, a user who recorded measurements.
- Archive triggers reject archiving a guardian with an active child, and a barangay with an active guardian or active user.
- Views exclude archived children, guardians and measurements; restoring brings them back.
- Views: `vw_child_latest_status` picks the newest measurement; `next_checkup_on` and `is_overdue` are correct.

**Application (`tests/Feature/`)**
- Registration route is gone (404). Inactive users can't log in. Role redirects work.
- Invite flow: creating a health worker sends the invite notification; that user can't log in before verifying; the signed setup link sets the password and `email_verified_at`; an expired, tampered or already-used link is refused; Resend invite works and is rate-limited.
- Permission matrix: each role gets 403 on the other role's routes.
- Barangay scoping: health worker A can't view, edit or measure a child in barangay B.
- CRUD happy path + validation errors for children, guardians, measurements, health workers, barangays, status settings.
- Archive and restore endpoints for children, guardians, barangays and measurements; there is no hard-delete route.
- Index filters (`status`, `sex`, `records=archived`, `q`) return the right rows.
- WHO cut-offs: editing needs a reason and keeps increasing order (CHECK); classification changes immediately after an edit; Reset to WHO default restores the CSV values and clears `updated_by`; Restore all resets all 290 rows.
- The preview endpoint returns the same status as the view for the same inputs.
- Registering a child with a new guardian is one transaction: if the child insert fails, no guardian is left behind.
- A child appears in the priority list when the latest status is SW/W, and drops off after a Normal measurement.
- CSV export downloads with the right headers and row count.

## 2. End-to-end (Playwright, `tests/e2e/`)

1. Landing → Log in as Maria → dashboard shows KPIs.
2. Register a child with a new guardian → Save and measure → enter 17.2 kg / 116 cm for a boy aged about 6 y 8 m → the preview shows Wasted and "priority follow-up" → Save measurement → the child profile shows the new status.
3. Dashboard → the child shows under Priority children with a next check-up in 30 days.
4. Follow-ups: an overdue child → Measure now → saved → no longer overdue.
5. Admin: add a health worker in the modal → they show as Pending → their login is refused with the verify notice → open the setup link from the log → set a password → log in works → admin deactivates them → login refused again.
6. Admin: archive a barangay in use → the blocked dialog shows; archive Balaring → confirm → toast → Records: Archived shows it → Restore → confirm → back in the list.
7. Children: filter Status = Wasted + Sex = Girl → only matching rows; ⋯ → Archive → confirm → row disappears; Records: Archived → Restore.
8. Log out from the sidebar → the confirm dialog → Log out → login page.
9. Reports: every chart renders and Export CSV downloads.
10. Admin: add a barangay to a municipality → a health worker picks that municipality and finds the new barangay in the guardian address dropdown.

Run them against `php artisan serve` with a freshly seeded database. Save the HTML report.

## 3. Manual / agent QA

- **Playwright MCP** walkthrough of each page against its mockup in `design/`. Note any differences, then fix them.
- `/impeccable audit` on all pages → fix P0/P1 → `/impeccable polish`.
- **browser-use** exploratory pass as each role (unscripted). Report confusing copy, dead ends and errors.
- Keyboard-only pass on: register child modal, record measurement, follow-ups tabs.
- Mobile width (375 px) pass on the dashboard, children list and record measurement.

## 4. Documentation outputs (generate these into the repo)

They map directly onto the required documentation format:

| Doc section | Output to generate |
|---|---|
| 2 Proposal | `docs/nutricare/01-project-brief.md` (already written) |
| 3.1–3.3 Business rules, assumptions, entities | `02-system-flow-and-roles.md`, `03-database-design.md` §1 |
| 3.4 ERD | `docs/nutricare/erd.mmd` (Mermaid) and, if possible, an exported `erd.png` |
| 4 Normalization | `docs/nutricare/normalization.md` (UNF → 1NF → 2NF → 3NF with sample rows) |
| 5.1–5.2 Physical schema, data dictionary | `php artisan nutricare:data-dictionary` → `docs/nutricare/data-dictionary.md`, built from `information_schema` (table, column, type, nullable, default, key, constraint, description from column comments). Add `->comment()` to every column in the migrations. |
| 5.3 SQL implementation | `database/sql/nutricare_schema.sql` from `mysqldump --no-data --routines --triggers nutri_care` |
| 5.4 Advanced queries | `database/sql/advanced_queries.sql` (annotated, each with sample output in comments) |
| 6.1–6.3 Validation, constraints, testing | `docs/nutricare/integrity-tests.md`: a table of test case → expected → actual (from the test run), plus screenshots of DB errors shown in the UI |
| 7 UI / integration / CRUD | `docs/nutricare/screenshots/*.png` captured with Playwright at 1440×900, named `NN-page-state.png`, plus `screenshots/CAPTIONS.md` |
| 8.1 Code annotation | Brief comments in migrations, SQL, controllers and key React components; `graphify-out/GRAPH_REPORT.md` |
| 8.4 Innovation | DB-side classification function shared by the live preview and reports; growth chart over WHO bands; trigger-enforced integrity; window-function views; automatic follow-up scheduling |

## 5. Rubric checklist (finish with every box ticked)

- [x] Real-world problem, measurable objectives, justified scope (§2)
- [x] ERD with all entities, PK/FK, cardinality and optionality; 3NF shown step by step
- [x] All tables, FKs (with ON DELETE rules), UNIQUE, CHECK, DEFAULT, NOT NULL, generated column
- [x] Function, triggers, 3 views, 10 annotated advanced queries, 1 transaction
- [x] Consistent, realistic seed data; validation in both the DB and the app; integrity test cases with results
- [x] Every CRUD operation works through the UI for every maintained entity; screenshots captured
- [x] Consistent naming for tables, columns and constraints; readable SQL formatting
- [x] Innovation features working and described
