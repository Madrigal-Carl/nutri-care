# NutriCare Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking. This build runs **native** (superpowers:executing-plans, inline), one commit per task at minimum and one summary per phase.

**Goal:** Build NutriCare, a child nutrition monitoring system, on the existing Laravel React starter kit, with the database design (constraints, function, triggers, views, advanced queries) as the graded centrepiece.

**Architecture:** MySQL holds every integrity rule (FK/UNIQUE/CHECK, triggers, generated `bmi`) and the only copy of the classification (`fn_classify_bmi`). Views derive the latest status, follow-ups and summaries, so nothing derived is stored. Laravel adds Form Requests, policies and barangay scoping on top of that, and Inertia React pages render it with shadcn components and a small set of shared app components.

**Tech Stack:** Laravel 13, PHP 8.5, Fortify 1.37, Inertia 3 + React 19 + TypeScript, Tailwind 4, shadcn/ui (via shadcn MCP), Wayfinder 0.1, spatie/laravel-permission, Recharts (shadcn `chart`), Pest 5 on MySQL `nutri_care_test`, Playwright.

**Spec:** `docs/nutricare/` — `PROMPT.md`, `01`–`06`, `design/*.dc.html`. The spec wins on behaviour and copy; the installed versions win on APIs.

## Global Constraints

- MySQL binary: `/c/laragon/bin/mysql/mysql-8.4.8-winx64/bin/mysql.exe` (not on PATH); `mysqldump.exe` sits beside it.
- Naming: snake_case plural tables, snake_case columns, `fk_<table>_<column>`, `uq_<table>_<cols>`, `chk_<table>_<rule>`, `trg_<table>_<timing>_<event>`, `vw_<name>`, `fn_<name>`.
- The classification exists **only** in `fn_classify_bmi`. PHP/TS call it or read view columns; never re-implement cut-offs.
- Nutritional status is stored **nowhere**; `bmi` is `GENERATED ALWAYS AS (ROUND(weight_kg / POW(height_cm / 100, 2), 2)) STORED`.
- Never hard-delete from the UI. Barangays, guardians, children, measurements: archive/restore (SoftDeletes). Users: deactivate/reactivate.
- Every archive, restore, deactivate, reactivate and log-out goes through the shared `ConfirmDialog`; a sonner toast after each change.
- Filters are `FilterDropdown`s (never chips). Navigation icons are chevrons, never arrows.
- Tables paginate server-side at **10 rows per page**, keep filters in the query string, return to page 1 on filter change.
- No invented WHO numbers. If the official tables can't be downloaded, stop and ask the user to place them in `database/data/who/`.
- Every column gets `->comment()`; important SQL and code get a one-line what/why comment.
- Only new Composer package: `spatie/laravel-permission`. Only new npm packages: whatever the shadcn MCP adds for listed components (recharts, cmdk, radix pieces) and `@playwright/test` (done).
- Pages work at 375 px; colours from `05-design-system.md` (status colours in `resources/js/lib/status.ts`).
- Run `vendor/bin/pint --dirty --format agent` after PHP edits; `php artisan test --compact <path>` for the touched tests.

## Decisions the spec leaves open (made here)

| Topic | Decision |
|---|---|
| `users.last_login_at` | **Added** (nullable TIMESTAMP, set by a `Login` event listener). The Health workers table needs "last login"; the spec lists no column for it. Noted as a deviation. |
| Never-measured children | `vw_child_latest_status` LEFT JOINs the latest measurement, so they appear with NULL status. `is_overdue` = 0 for them. |
| Address | `guardians.residence_barangay_id` (barangay → municipality, picked from dropdowns) plus a free-text house line. Replaced the earlier `REGEXP_SUBSTR(address, 'Purok [0-9]+')` parsing; puroks are no longer a column or filter. |
| Trigger errors in the UI | `bootstrap/app.php` renders any `QueryException` with SQLSTATE `45000` as a `ValidationException` under key `db` (redirect back). `MeasurementController` catches it and rethrows it under `measured_on`. Archive actions pre-check counts so the UI shows the blocked dialog; the trigger is the safety net. |
| Login refusal keys | Inactive → error on `email`: "Your account is deactivated. Contact your administrator." Unverified → error on `unverified` (rendered as the amber notice). |
| Role redirect | Bind `Laravel\Fortify\Contracts\LoginResponse` to `App\Http\Responses\LoginResponse`: admin → `/admin`, health worker → `/dashboard`. |
| Test seeding | `Tests\TestCase` sets `$seed = true; $seeder = ReferenceDataSeeder::class;` (roles/permissions + statuses + WHO standards), seeded once per `migrate:fresh`. |
| "end_date < start_date" CHECK in 06 §1 | No table has these columns (the feeding program was removed). Skipped; noted. |
| CSV export | Rows of `vw_child_latest_status` in scope: child code, name, sex, age (months), barangay, guardian, last measured, weight, height, BMI, status, next check-up, overdue. |
| "Check-ups on time" | % of measured active children with `is_overdue = 0` (per month as of month end for the sparkline). |
| E2E database | Playwright `webServer` runs `php artisan serve --port=8001` with `DB_DATABASE=nutri_care_test`; `globalSetup` runs `migrate:fresh --seed` against it. |
| Report queries | One class, `App\Support\ReportQueries`, holding the §7 queries as annotated raw SQL. Dashboards, Reports and CSV all call it. Each method takes `?int $barangayId` (null = all). |

## Review Focus

1. **Preview with half-typed input** (empty, `0`, `17,2`, height `0`): `POST /measurements/preview` returns 422 with field errors and never 500s (division by zero); the panel shows its placeholder.
2. **Boundary ages:** a measurement on the birth date (age 0) and one at exactly 144 months are accepted; 145 is rejected by both the Form Request and the trigger.
3. **Wrong-role or missing barangay:** an admin opening `/children`, or a health worker opening `/admin/*`, gets 403, never 500; health workers always have a barangay (Form Request + `required_if`).
4. **Re-opened invite link:** once used, after expiry, or tampered with, it renders the "Link expired" state with a Go to log in button (not a 403 page), and POSTing it does nothing.
5. **Duplicate against an archived row** (same barangay name, same child+date): a friendly validation message suggesting Restore, not a 500 from the UNIQUE key; search terms containing `%`/`_` are escaped.

Each line has its test in the owning task (marked **RF1–RF5**).

---

## Phase 1 — Database

### Task 1.1: spatie/laravel-permission + WHO source data

**Files:** `composer.json`, `config/permission.php`, spatie migration, `app/Models/User.php`, `database/data/who/{bfa_boys_0_60.csv, bfa_girls_0_60.csv, bfa_boys_61_144.csv, bfa_girls_61_144.csv, SOURCES.md}`

- [ ] `composer require spatie/laravel-permission`; `php artisan vendor:publish --provider="Spatie\Permission\PermissionServiceProvider"`; add `HasRoles` to `User`.
- [ ] Download the official WHO monthly z-score tables: BMI-for-age 0–2 y and 2–5 y (WHO Child Growth Standards 2006) and 5–19 y (WHO Growth Reference 2007), boys and girls. Convert them to CSV with the columns `age_months,SD3neg,SD2neg,SD1,SD2,SD3`: 0–23 from the 0–2 table, **24–60 from the 2–5 table** (height-based month 24), and 61–144 from the 2007 table. The conversion script lives in the scratchpad, not the repo. Check that each file has 61 or 84 rows, and spot-check one value against the WHO PDF.
- [ ] Write `SOURCES.md` with the URLs, download date (2026-11-28) and column mapping. If any download fails → **stop and ask the user**.

### Task 1.2: Schema migrations (tables + constraints)

**Files:** `database/migrations/2026_11_28_0000{01..07}_*.php`; Test: `tests/Feature/Database/ConstraintsTest.php`

**Interfaces — produces:** tables `barangays`, `guardians`, `children`, `measurements`, `nutritional_statuses`, `bmi_for_age_standards`; `users.barangay_id`, `users.is_active`, `users.last_login_at`.

Order: barangays → users columns → guardians → children → measurements → nutritional_statuses → bmi_for_age_standards. Every column follows `03-database-design.md` §3 exactly (types, NULL, DEFAULT, FK `ON DELETE` rules, explicit `fk_`/`uq_` names, `->comment()`). CHECKs go through `DB::statement('ALTER TABLE … ADD CONSTRAINT chk_… CHECK (…)')`: `chk_guardians_contact`, `chk_measurements_weight`, `chk_measurements_height`, `chk_standards_age`, `chk_standards_order`, `chk_standards_range`, `chk_statuses_interval`. Indexes: guardians `(last_name, first_name)`. `bmi` uses `storedAs(...)`.

- [ ] Write the failing tests (raw `DB::table()->insert` inside `expect(fn …)->toThrow(QueryException::class)`): `weight 0 and 151 rejected`, `height 39 and 201 rejected`, `contact 0812345678 and 091234567890 rejected; 09171234567 accepted`, `interval 400 rejected`, `standards out of order rejected`, `duplicate child_code / same child same day / barangay name / user email rejected`, `generated bmi equals round(w/(h/100)^2,2)` (17.2 kg, 116 cm → 12.78), `FK restrict: delete barangay with guardian / guardian with child / user with measurement throws`.
- [ ] Run → FAIL (no tables). Write the migrations. `php artisan migrate:fresh` → OK. Run → PASS. Commit.

### Task 1.3: Stored function + triggers

**Files:** `database/migrations/2026_11_28_000008_create_fn_classify_bmi.php`, `…000009_create_triggers.php`; Test: `tests/Feature/Database/ClassifyFunctionTest.php`, `TriggersTest.php`

**Produces:** `fn_classify_bmi(p_sex, p_age_months, p_bmi) RETURNS CHAR(2)`, exactly the §4 body; triggers `trg_children_before_insert`, `trg_children_before_update`, `trg_guardians_before_update`, `trg_barangays_before_update`, `trg_measurements_before_insert`, `trg_measurements_before_update`, each `SIGNAL SQLSTATE '45000'` with the §5 messages. `down()` drops them.

- [ ] Failing tests. Classification: for boy and girl at age 24 and at age 96, read the seeded row; `bmi = severe_low - 0.01 → SW`, `= severe_low → W`, `= low → N`, `= high → N`, `= high + 0.01 → OW`, `= very_high → OW`, `+0.01 → OB`; `age 145 → null`. Triggers: measurement in future / before birth / over 144 months rejected; **RF2** on birth date and at exactly 144 months accepted; child born tomorrow / 145 months old rejected; archive guardian with active child rejected, and allowed once the child is archived; archive barangay with active guardian rejected, with active user rejected; Balaring-style empty barangay archives.
- [ ] Run → FAIL. Write migrations. Run → PASS. Commit.

### Task 1.4: Views + Eloquent models

**Files:** `…000010_create_views.php`; `app/Models/{Barangay,Guardian,Child,Measurement,NutritionalStatus,BmiForAgeStandard,MeasurementAssessment,ChildLatestStatus,BarangayStatusSummary}.php`; factories for Barangay, Guardian, Child, Measurement; Test: `tests/Feature/Database/ViewsTest.php`

**Produces (view columns, used by every later phase):**
- `vw_measurement_assessments`: `measurement_id, child_id, recorded_by, measured_on, weight_kg, height_cm, bmi, age_months, status_code, status_label, needs_assistance, sort_order, checkup_interval_days` (active measurement of an active child of an active guardian only).
- `vw_child_latest_status`: `child_id, child_code, first_name, middle_name, last_name, sex, birth_date, guardian_id, barangay_id, registered_by, measurement_id, measured_on, weight_kg, height_cm, bmi, age_months, status_code, status_label, needs_assistance, sort_order, checkup_interval_days, next_checkup_on, is_overdue`. LEFT JOIN of `ROW_NUMBER() … = 1` over `vw_measurement_assessments`.
- `vw_barangay_status_summary`: `barangay_id, barangay, children, sw, w, n, ow, ob, priority_children, overdue_followups, pct_needs_assistance` (active barangays, LEFT JOIN so empty ones show 0).
- Models: `SoftDeletes` on Barangay/Guardian/Child/Measurement; relations `Barangay hasMany guardians, users`; `Guardian belongsTo barangay, hasMany children`; `Child belongsTo guardian, registeredBy(User), hasMany measurements, hasOne latestStatus(ChildLatestStatus)`; `Measurement belongsTo child, recordedBy(User)`; `User belongsTo barangay`. View models: `$table = 'vw_…'`, `$primaryKey` = `measurement_id`/`child_id`/`barangay_id`, `public $timestamps = false`, and `save()`/`delete()` throw `LogicException`. `Child::nextCode(): string` → `NC-{year}-{NNNN}` (max existing for that year including archived, +1). `BmiForAgeStandard::whoDefaults(): Collection` reads the 4 CSVs and returns the 290 mapped rows (the §9 mapping, plus `source`).
- [ ] Failing tests: `latest status picks newest measurement`, `next_checkup_on = measured_on + interval and is_overdue true when past`, `never-measured child listed with null status`, `archived child / measurement / guardian's children excluded and restore brings them back`, `summary counts per status and pct`, `view models refuse save`.
- [ ] Run → FAIL. Write. Run → PASS. Commit.

### Task 1.5: Seeders

**Files:** `database/seeders/{RolePermissionSeeder,NutritionalStatusSeeder,BmiForAgeStandardSeeder,ReferenceDataSeeder,BarangaySeeder,DemoUserSeeder,DemoRecordSeeder,DatabaseSeeder}.php`, `tests/TestCase.php`; Test: `tests/Feature/Database/SeedersTest.php`

- [ ] Roles `admin`, `health_worker`; the 10 permissions from 02 assigned per the matrix. Statuses: the 5 rows. Standards: `upsert(whoDefaults(), ['sex','age_months'])`, which is also what "Restore all" calls. `ReferenceDataSeeder` = these three; `TestCase` seeds it once.
- [ ] Barangays (5, Balaring unused); users from `00-setup` + Jose Aquino, Ramon Ocampo, Ben Salazar, Liza Navarro (pending), Teresa Lopez (inactive), all `password`, verified except Liza.
- [ ] Demo records, anchored to `today()`, deterministic (`mt_srand(42)`, `fake()->seed(42)`): 60–80 children per active barangay, 2–8 measurements 1–3 months apart. Heights from a simple age curve; each BMI is picked inside a target band read from that age's standards row (target mix 4/9/75/8/4; some improve over time); weight = BMI × (h/100)². Named children: Ana Reyes, Miguel Santos, Jasmine Villanueva, Joshua Ramos (overdue), Sofia Lim (OW). Plus a few never measured, a few whose status got worse, archived Mark Dizon and Angela Cruz, archived guardian Lorna Dizon.
- [ ] Tests: `290 standards rows`, `admin has manage users but not manage children`, `demo seed gives SW/W/N/OW/OB all present and Ana Reyes now N with an earlier W`. Run `php artisan migrate:fresh --seed`, then PASS. Commit **"Phase 1: database"**.

## Phase 2 — Auth, roles, access

### Task 2.1: Middleware, login rules, role redirect

**Files:** `bootstrap/app.php` (aliases `role`, `permission`, `role_or_permission`; the 45000 renderer), `app/Providers/FortifyServiceProvider.php` (`authenticateUsing`), `app/Http/Responses/LoginResponse.php`, `app/Listeners/RecordLastLogin.php`; Test: `tests/Feature/Auth/AccessTest.php`

- [ ] Tests: `/register returns 404`, `inactive user refused with deactivated message`, `unverified user refused with unverified key`, `admin lands on /admin, health worker on /dashboard`, `last_login_at set on login`, **RF3** `admin GET /children 403; health worker GET /admin 403`.
- [ ] Implement, PASS, commit.

### Task 2.2: Invite + account setup

**Files:** `app/Notifications/HealthWorkerInvite.php`, `app/Mail/InviteMail.php`, `resources/views/mail/invite.blade.php` (copy from `InviteEmail.dc.html`), `app/Http/Controllers/AccountSetupController.php` (`show`, `store`), `resources/js/pages/auth/setup-account.tsx`, `User::sendEmailVerificationNotification()` override; Test: `tests/Feature/Auth/InviteTest.php`

**Produces:** `HealthWorkerInvite::__construct(User $invitedBy)`; `User::inviteUrl(): string` = `URL::temporarySignedRoute('account.setup', now()->addHours(72), ['user' => $id])`.

- [ ] Tests: `setup link sets password and email_verified_at in one request`, **RF4** `expired, tampered and already-used links render expired=true and POST changes nothing`, `password rules: 8+ chars and a number, confirmed`.
- [ ] Implement (the controller checks `$request->hasValidSignature() && ! $user->hasVerifiedEmail()` itself instead of using the `signed` middleware, so failures render the expired state). PASS, commit.

### Task 2.3: Shared props, scoping, sidebars

**Files:** `HandleInertiaRequests::share()` (`auth.user` with `roles`, `permissions`, `barangay`; `overdueCount` for health workers), `resources/js/types/auth.ts`, `Child::scopeVisibleTo(User)`, `Guardian::scopeVisibleTo(User)`, `ChildLatestStatus::scopeVisibleTo(User)`, `app/Policies/{ChildPolicy,GuardianPolicy}.php`, `resources/js/components/app-sidebar.tsx`, `nav-user.tsx` (log-out ConfirmDialog); Test: `tests/Feature/Auth/BarangayScopeTest.php`

- [ ] Tests: `health worker A cannot view, update, archive or measure a child of barangay B (403)`, `index lists only own barangay`.
- [ ] Implement the two sidebars from `04` and `design/Sidebar.dc.html`. PASS, commit **"Phase 2: auth, roles, access"**. Playwright MCP: log in as both roles and check sidebar vs mockup.

## Phase 3 — Health worker features

### Task 3.1: shadcn components + shared app components

**Files:** shadcn MCP adds `table, textarea, radio-group, switch, tabs, alert-dialog, popover, command, chart`; create `resources/js/components/app/{page-header,data-table,data-table-toolbar,filter-dropdown,row-actions,data-pagination,empty-state,confirm-dialog,combobox,status-badge,kpi-card}.tsx`, `resources/js/lib/status.ts`, theme tokens in `resources/css/app.css`.

**Produces:** the props in `05-design-system.md` → Components table, verbatim. `DataPagination` takes Laravel's paginator (`{data, current_page, last_page, from, to, total}`) plus a `noun`. `FilterDropdown` reads/writes the URL via `router.get(url, {...query, [key]: value, page: undefined}, {preserveState: true, replace: true})`. `STATUS: Record<'SW'|'W'|'N'|'OW'|'OB', {fill, badgeBg, badgeText}>`.

- [ ] Build against `design/Components.dc.html`. `npm run types:check` and `npm run build` must pass. Commit.

### Task 3.2: Children + guardians CRUD

**Files:** `app/Http/Controllers/{ChildController,GuardianController}.php`, `app/Http/Requests/{StoreChildRequest,UpdateChildRequest,StoreGuardianRequest,UpdateGuardianRequest}.php`, `routes/web.php`, `resources/js/pages/children/{index,show}.tsx`, `resources/js/pages/guardians/index.tsx`; Test: `tests/Feature/{ChildrenTest,GuardiansTest}.php`

Routes per 04: `index, store, update, PATCH {id}/archive, PATCH {id}/restore` (+ `children.show`), behind `permission:manage children|manage guardians`. Index filters `q` (escaped, **RF5**), `status[]`, `sex`, `records=archived`, `children=has|none`. Store-child-with-new-guardian runs inside `DB::transaction()`.

- [ ] Tests: `store with existing guardian`, `store with new guardian is atomic: forced child failure leaves no guardian`, `validation: future birth date, 145 months, bad contact`, `filters status/sex/records/q`, `archive/restore child`, `archive guardian blocked while active children` (redirects with error, row unchanged), `no DELETE routes exist`, **RF5** `q = "%" returns no rows when no name contains a percent sign`.
- [ ] Implement; build pages from `Children.dc.html`, `ChildProfile.dc.html` (GrowthChart with WHO bands + shaded priority periods; history from `vw_measurement_assessments` + archived greyed), `Guardians.dc.html`. PASS, commit.

### Task 3.3: Record measurement + live preview

**Files:** `app/Http/Controllers/MeasurementController.php` (`create, store, preview, update, archive, restore`), `app/Http/Requests/{StoreMeasurementRequest,PreviewMeasurementRequest}.php`, `resources/js/pages/measurements/create.tsx`, `resources/js/components/app/bmi-scale.tsx`; Test: `tests/Feature/MeasurementsTest.php`

`preview` runs the §4 SELECT with bindings and returns `{age_months, bmi, status: {code,label,needs_assistance,checkup_interval_days} | null, cutoffs: {severe_low,low,high,very_high} | null, next_checkup_on}`. The frontend debounces it at 300 ms with `useHttp`.

- [ ] Tests: `preview status equals vw_measurement_assessments status for the same saved inputs`, **RF1** `preview with empty/0/non-numeric weight or height returns 422`, `store redirects to child profile`, `same-day duplicate returns measured_on error` (**RF5**), `trigger message surfaces under measured_on when the Form Request is bypassed`, `priority list gains child on W and loses it after N`, `archive measurement drops it from the status and restore brings it back`.
- [ ] Implement. PASS, commit.

### Task 3.4: Dashboard + follow-ups

**Files:** `app/Http/Controllers/{DashboardController,FollowUpController}.php`, `app/Support/ReportQueries.php` (first methods), `resources/js/pages/{dashboard,follow-ups/index}.tsx`; Test: `tests/Feature/{DashboardTest,FollowUpsTest}.php`

- [ ] Tests: `dashboard KPIs match view counts for own barangay`, `follow-up tabs bucket overdue / due within 7 days / later with counts`.
- [ ] Implement per `Main.dc.html`, `FollowUps.dc.html` (print stylesheet for the list). PASS. `/impeccable audit` on the new pages → fix P0/P1. Playwright MCP walkthrough vs mockups. Commit **"Phase 3: health worker features"**.

## Phase 4 — Administrator features

### Task 4.1: Admin dashboard + health workers

**Files:** `app/Http/Controllers/Admin/{DashboardController,UserController}.php`, `app/Http/Requests/Admin/{StoreUserRequest,UpdateUserRequest}.php`, `resources/js/pages/admin/{dashboard,users/index}.tsx`; Test: `tests/Feature/Admin/UsersTest.php`

- [ ] Tests: `creating a health worker sends exactly one HealthWorkerInvite and the user cannot log in`, `admins are not listed`, `resend invite works for pending users and is rate-limited (4th within 10 min → error)`, `resend refused for verified users`, `deactivate/reactivate toggles is_active`, `filters barangay/email/records`.
- [ ] Implement per `AdminDashboard.dc.html`, `AdminUsers.dc.html`. PASS, commit.

### Task 4.2: Barangays, status settings, WHO reference

**Files:** `app/Http/Controllers/Admin/{BarangayController,StatusController,StandardController}.php` + Form Requests, pages `admin/{barangays,statuses,standards}/index.tsx`; Test: `tests/Feature/Admin/{BarangaysTest,StatusesTest,StandardsTest}.php`

- [ ] Tests: `archive barangay in use shows blocked error; Balaring archives and restores`, **RF5** `duplicate name of an archived barangay → validation message mentioning Restore`, `status edit: interval 7–365, codes immutable`, `standards edit requires a reason and increasing order`, `classification changes immediately after an edit`, `reset row restores CSV values and nulls updated_by/change_note`, `reset-all restores all 290 rows`.
- [ ] Implement per mockups. `/impeccable audit` → fix P0/P1, Playwright MCP walkthrough. Commit **"Phase 4: administrator features"**.

## Phase 5 — Reports

### Task 5.1: Report queries, page, CSV

**Files:** `app/Support/ReportQueries.php` (methods `statusByBarangay`, `monthlyTrend(int $months)`, `barangaysAboveThreshold`, `neverMeasured`, `gotWorse`, `needsAssistanceByAgeGroup`, `measurementsPerWeek`, `recoveriesPerMonth`, `healthWorkerActivity`, `overdueFollowUps`, `statusChangeAtLastCheckup`), `app/Http/Controllers/ReportController.php` (`index`, `export`), `resources/js/pages/reports/index.tsx`; Test: `tests/Feature/ReportsTest.php`

- [ ] Tests: `health worker sees only own barangay totals; admin sees all + byBarangay table`, `period=ytd|6|12 changes month count`, `CSV has the header row and one line per child in scope`, `gotWorse lists the seeded worsened child`, `recoveries counts Ana Reyes in the right month`.
- [ ] Implement charts per `Reports.dc.html` (tooltip, legend when 2+ series, `aria-label`, table fallback), "Lists to act on" tabs with the SQL technique footer, print stylesheet, `response()->streamDownload`. Audit + walkthrough. Commit **"Phase 5: reports"**.

## Phase 6 — Landing

### Task 6.1: Landing page

**Files:** `resources/js/pages/welcome.tsx`; Test: `tests/Feature/ExampleTest.php` (`/` 200, no "Register" text, "Go to dashboard" when logged in)

- [ ] Build from `Landing.dc.html` with taste guidance inside the mockup's direction. Restyle `auth/login.tsx` per `Login.dc.html` (back-to-home link, amber unverified notice). PASS. Commit **"Phase 6: landing"**.

## Phase 7 — QA, polish, documentation

### Task 7.1: E2E + QA

**Files:** `playwright.config.ts`, `tests/e2e/global-setup.ts`, `tests/e2e/*.spec.ts` (the 10 flows in 06 §2)

- [ ] Full Pest suite green; Playwright suite green (HTML report kept); `/impeccable audit` → `/impeccable polish`; browser-use exploratory pass as both roles; keyboard and 375 px passes. Fix findings. Commit.

### Task 7.2: Documentation outputs

**Files:** `app/Console/Commands/DataDictionaryCommand.php` (`nutricare:data-dictionary`), `docs/nutricare/{data-dictionary,normalization,integrity-tests}.md`, `docs/nutricare/erd.mmd`, `database/sql/{nutricare_schema,advanced_queries}.sql`, `docs/nutricare/screenshots/*.png` + `CAPTIONS.md`

- [ ] Generate each output in 06 §4 (advanced queries annotated with sample output from the seeded DB, plus the transaction example). Re-run graphify including docs. Tick the 06 §5 rubric. Commit **"Phase 7: QA and documentation"**.
