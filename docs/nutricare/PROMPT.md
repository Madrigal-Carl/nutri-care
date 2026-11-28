# NutriCare — master build prompt for Claude Code

> **How to use:** open Claude Code in the root of the `nutri-care` Laravel project and type: **Read docs/nutricare/PROMPT.md and follow it.** Claude installs and configures everything itself (Phase 0), asks you to restart it once, and then builds the whole system.

---

You are building **NutriCare**. **You do everything yourself, setup included.** The user has only a fresh starter kit project and this folder. Run all commands with your terminal tool. Ask the user only for things you truly can't do: a restart, a password, a GUI click, or a file download you can't reach. Keep `docs/nutricare/progress.md` up to date, so any session (including the one after the restart) can resume. If the user says **continue**, read `progress.md` and pick up from the next unticked step.

You are building **NutriCare**, a child nutrition monitoring system, inside this existing Laravel project. It was created with the official **Laravel React starter kit** with only the **Email verification** auth feature enabled (no registration, 2FA, passkeys or password confirmation). Authentication (login, password reset, email verification, settings) already works. Keep it and build on it, don't rebuild it.

This is a school project for an **Advanced Database Systems** course. The database design matters as much as the app: real constraints, a stored function, triggers, views and annotated advanced queries. Keep the feature set small and the code lean. A clear, correct, well-documented system beats a big one.

## 0. Read the spec first

Everything is specified in `docs/nutricare/`. Read all of it before writing code:

| File | What it gives you |
|---|---|
| `01-project-brief.md` | Problem, objectives, scope and limitations |
| `02-system-flow-and-roles.md` | System flow, roles, permission matrix, business rules |
| `03-database-design.md` | Every table, column and constraint; the stored function, triggers, views, advanced queries; normalization notes; seed data |
| `04-pages-and-routes.md` | Every page: route, permission, contents, behaviour, design file |
| `05-design-system.md` | Colours, type, status colours, shadcn components, layout rules |
| `06-testing-qa-and-docs.md` | Test plan, E2E flows, screenshots and SQL exports for the written documentation |
| `design/*.dc.html` | Approved UI mockups, one file per page. Read `design/README.md` for how to read them |

The mockups are the source of truth for layout, copy and interaction. Match them closely, but build with the project's real shadcn/ui components. Never paste the mockup markup in.

Also inspect the project before planning: `composer.json` and `package.json` for exact versions (Laravel, Inertia, React, Tailwind, Fortify, Wayfinder), `resources/js` (layouts, `app-sidebar`, `components/ui`), `routes/`, `config/fortify.php`, `phpunit.xml`. Follow the starter kit's existing conventions: TypeScript types, Wayfinder route helpers if present, layout components, form patterns. Where the spec and the installed versions disagree, the installed versions win; note the difference.

## 1. Tech stack (fixed)

- Laravel (the version already installed), PHP, Inertia + **React + TypeScript**, **Tailwind CSS**, **shadcn/ui** (already in the starter kit)
- **MySQL 8** through **Laragon** (or MariaDB 10.6+ through XAMPP, see the notes in `03-database-design.md`)
- **spatie/laravel-permission** for roles and permissions
- Charts: the shadcn `chart` component (Recharts)
- Tests: Pest/PHPUnit (whatever the starter kit uses) on a **MySQL** test database, plus **Playwright** for end-to-end tests

Don't add other packages without a clear reason; say why in the plan if you do. No Filament, no Livewire, no separate API, no Redux.

## 2. Skills and tools to use, and when

You install these in Phase 0 (`00-setup-and-skills.md`). Use them at these points. If one fails to install or load, note it in `progress.md` and continue without it.

- **superpowers**: drives the whole workflow. Skip open-ended brainstorming, because the spec is final; only clarify real gaps. Use its **writing-plans** skill to turn this spec into a phased plan saved to `docs/nutricare/plan.md`. Then execute phase by phase with its **executing-plans** / **subagent-driven-development** skills, **test-driven-development** for the backend and database logic, **systematic-debugging** when something fails, and **verification-before-completion** before you call any phase done.
- **ponytail**: keep it on the whole time. Simplest code that meets the spec. Reuse the starter kit and shadcn components before writing new ones. No speculative abstractions, repositories or service layers beyond what's described.
- **shadcn MCP**: the only way you add UI components. Look up and install components through it, so every screen uses the same component set and stays consistent with the starter kit.
- **taste** (`design-taste-frontend`) and **impeccable**: use taste's guidance while building pages, within the visual direction set by the mockups and `05-design-system.md` (don't restyle the app). After each UI phase run `/impeccable audit` on the new pages, fix P0/P1 issues, and finish the UI with `/impeccable polish`.
- **Playwright MCP**: after each UI phase, open the running app, click through that phase's flows, and check them against the mockups. In the QA phase, write the permanent Playwright E2E tests in `tests/e2e`.
- **browser-use**: an exploratory QA pass at the end. Act as a health worker and as an admin with no script, and report anything confusing or broken.
- **graphify**: run `/graphify .` once after the starter kit is understood (before phase 1) and again at the end. Keep `graphify-out/`. Its `GRAPH_REPORT.md` feeds the written documentation (architecture, code annotation).

## 3. Phases

Make one git commit per phase, at minimum, with a clear message. At the end of each phase, give me a short summary: what was built, the test results, anything that differs from the spec. Then continue to the next phase unless I've asked you to stop.

**Phase 0: Setup, done by you (follow `00-setup-and-skills.md` step by step)**
- 0.1 Check that `mysql` and `uv` are available (install uv if missing). Don't check PHP, Composer or Node versions.
- 0.2 Make the git baseline commit.
- 0.3 Create `nutri_care` and `nutri_care_test`, and point `.env` and `phpunit.xml` at MySQL. Run `composer install`, `npm install`, `migrate`.
- 0.3b **Check what's already installed globally** (`claude mcp list`, `claude plugin list`, `~/.claude/skills`, `graphify --version`, `uv tool list`) and reuse it. Install only what's missing.
- 0.4 Install any missing MCP servers: shadcn, playwright.
- 0.5 Install any missing skills (impeccable, taste, browser-use, graphify) and plugins (superpowers, ponytail).
- 0.6 If you installed anything new, **ask the user to restart you once** (`/exit`, `claude`, then "continue"), and stop. If everything was already installed, skip this.
- 0.7 After the restart: verify the tools, run graphify, write `docs/nutricare/plan.md` with superpowers' writing-plans, then go straight on to Phase 1.

**Phase 1: Database**
- **First, install spatie/laravel-permission:** `composer require spatie/laravel-permission`, then `php artisan vendor:publish --provider="Spatie\Permission\PermissionServiceProvider"` (config + migration). Add the `HasRoles` trait to `App\Models\User`, and run its migration together with yours. Its 5 tables are part of the ERD.
- Build everything in `03-database-design.md`: migrations with all constraints (FKs with the stated ON DELETE rules, UNIQUE, CHECK, DEFAULT, the generated `bmi` column), the stored function `fn_classify_bmi`, the triggers and the three views. Use `DB::unprepared()` inside migrations, with a matching `down()`.
- Add Eloquent models and relationships, including read-only models on the views.
- Seeders:
  1. Roles and permissions
  2. Barangays
  3. Nutritional statuses
  4. **Official WHO BMI-for-age cut-offs**: see the data-source rules in `03-database-design.md`. Never invent or approximate these numbers.
  5. Demo users
  6. Demo guardians, children and measurements

  The demo data must look realistic and give the dashboard and charts something to show.
- Soft deletes (`deleted_at`) on barangays, guardians, children and measurements, plus the archive-guard triggers.
- Tests, TDD first: the classification function against known WHO cut-offs; trigger rejections (including archive guards); FK RESTRICT; CHECK violations; UNIQUE violations; view output, with archived rows excluded.

**Phase 2: Auth, roles, access**
- Use spatie/laravel-permission (installed in Phase 1): register the `role` / `permission` middleware aliases (in `bootstrap/app.php` for current Laravel), and protect routes with them.
- **Make sure public registration is off** in Fortify and that no sign-up link exists.
- **Invite + email verification flow** (see `04-pages-and-routes.md` → Account setup, and business rule 3a): `User implements MustVerifyEmail`; when the admin creates a health worker, store a random unusable password and send **one** invite email with a 72-hour signed link (`URL::temporarySignedRoute`). The link opens `/account/setup/{user}`, where the user sets a password; that request sets the password and calls `markEmailAsVerified()` in one transaction. Replace Fortify's default verification email for these users with this invite (a custom Notification + Mailable). Unverified users can't log in: reject them in Fortify's `authenticateUsing` with the message from the mockup, and keep the `verified` middleware on all app routes. Admins can **Resend invite** (rate-limited) for pending users.
- Block login for `is_active = false` users with a clear message.
- After login, redirect by role: admin → `/admin`, health worker → `/dashboard`.
- Protect routes with permission middleware. Scope every health worker query to their own `barangay_id`, and add a policy test proving one barangay can't see another's children.
- Share the user's roles and permissions through Inertia, and build the two sidebars from `04-pages-and-routes.md`.

**Phase 3: Health worker features**
- **Build the shared components first** (`design/Components.dc.html`, `05-design-system.md`): PageHeader, DataTable + toolbar, FilterDropdown, RowActions, DataPagination, EmptyState, ConfirmDialog. Every list page must use them.
- Dashboard, Children (list + Register child modal), Child profile with growth chart, Guardians CRUD, Record measurement with the **live compute-and-classify preview**, Follow-ups (including priority children).
- The live preview must call the database function through a small JSON endpoint (debounced). It must not duplicate the classification logic in TypeScript.

**Phase 4: Administrator features**
- Admin dashboard, Health workers CRUD (modal, activate/deactivate), Barangays CRUD (archive blocked by trigger while in use, with a friendly message), Status settings (edit only), WHO reference maintenance (edit cut-offs with a reason, reset a row or all rows to the WHO defaults).

**Phase 5: Reports**
- Build the Reports page with charts: summary tiles with sparklines, a status donut, stacked status-by-month columns, status change at last check-up, recoveries to Normal per month, needs-assistance by age group, and measurements per week.
- Add the "Lists to act on" tabs.
- Health workers see their barangay. Admins see all barangays plus the status-by-barangay table.
- Add CSV export with `response()->streamDownload` (no package) and a print stylesheet.
- Every report query comes from `03-database-design.md` §7 or a view.

**Phase 6: Landing page**
- Replace the starter kit's welcome page at `/` with the NutriCare landing page from `design/Landing.dc.html`. It's public, with a "Log in" button and no sign-up.

**Phase 7: QA, polish and documentation outputs**
- Run everything in `06-testing-qa-and-docs.md`: full Pest suite green, Playwright E2E suite green, `/impeccable audit` then `/impeccable polish`, a browser-use exploratory pass, and an accessibility check (keyboard, labels, contrast).
- Produce the documentation outputs listed in `06-testing-qa-and-docs.md` §4: `database/sql/` exports, the annotated advanced queries, captioned screenshots and the data dictionary.
- Re-run graphify.

## 4. Non-negotiable rules

- **Database first.** Integrity is enforced in MySQL (constraints, triggers) **and** in Laravel (Form Requests). Never only in the UI.
- The classification exists **only** in `fn_classify_bmi`. PHP and TypeScript call or read it; they never re-implement the cut-off logic.
- **Never hard-delete from the UI.** Records are archived (soft delete) and restorable; users are deactivated. Every archive, restore, deactivate and log-out goes through the shared ConfirmDialog.
- Filters are dropdowns (FilterDropdown), never chips. Icons for navigation are chevrons, never arrows.
- Store the nutritional status **nowhere**. It's derived through the function and views, which keeps the design in 3NF. `bmi` is a generated column.
- No invented WHO numbers. If you can't download the official tables, stop and ask me to place the files in `database/data/who/`.
- Comment important SQL and code briefly: what it does and why. The rubric grades code annotation.
- Naming: snake_case plural tables, snake_case columns, `fk_<table>_<column>`, `uq_<table>_<cols>`, `chk_<table>_<rule>`, `trg_<table>_<timing>_<event>`, `vw_<name>`, `fn_<name>`.
- Don't commit `.env` or secrets. Demo passwords are for local use only.
- Ask me before anything destructive outside this project, or before a dependency that isn't listed here.
- When you finish, reply with: how to run it, the demo accounts, the test results, and anything left open.
