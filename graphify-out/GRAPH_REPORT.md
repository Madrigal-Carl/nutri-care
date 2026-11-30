# Graph Report - nutri-care  (2026-11-28)

## Corpus Check
- 203 files · ~97,678 words
- Verdict: corpus is large enough that graph structure adds value.

## Summary
- 2069 nodes · 4996 edges · 123 communities (87 shown, 36 thin omitted)
- Extraction: 97% EXTRACTED · 3% INFERRED · 0% AMBIGUOUS · INFERRED: 168 edges (avg confidence: 0.86)
- Token cost: 138,920 input · 0 output

## Community Hubs (Navigation)
- Migrations and Schema
- Shared UI Primitives
- NPM Dependencies
- Health Worker Invites
- Child and Guardian Dialogs
- Auth Middleware and Setup
- Child and Guardian Queries
- Domain Models
- List Pages and Row Actions
- Menu and Select Components
- Admin Resource Controllers
- Report Queries and Dashboards
- Data Dictionary Command
- Fortify Auth Tests
- Dashboard and Report Tests
- Measurement and Landing Pages
- Children Feature Tests
- Build Spec Documents
- Appearance Theming
- Sidebar Navigation
- Child Policy and Controller
- Measurement Recording
- User Menu
- DB Test Insert Helpers
- Reports and Follow-ups Pages
- App Shell Layouts
- App Header
- Model Factories
- Filter Dropdown and Combobox
- Constraint Tests
- Barangay and User Controllers
- Guardian Policy and Controller
- Barangay Scope
- Classification Function and Views
- Integrity Tests and Captions
- Inertia Page Controllers
- Database Design and 3NF
- CI Workflow
- Settings Layout
- Trigger Tests
- Profile Validation Requests
- Implementation Plan Decisions
- Vite Build Config
- E2E Specs and Helpers
- Data Tables
- View Tests
- Demo Record Seeder
- shadcn Config
- Measurement Tests
- Service Providers
- Reference Data Seeders
- Auth Layouts
- Child Profile and Growth Chart
- Trigger Error Rendering
- Charts
- Confirm Dialog
- TypeScript Config
- Status and Standard Admin
- Optional NPM Dependencies
- Badges and Toggles
- Users Admin Tests
- Form Requests
- Composer Scripts
- Design System Doc
- Child Store Validation
- Composer Metadata
- Composer Dev Dependencies
- Dependabot
- Guardian Tests
- Password Rules
- Admin Dashboard and KPIs
- Standards Tests
- Demo Data Tests
- WHO Standards Sources
- Roles and Business Rules
- WHO Standards Page
- Breadcrumbs
- Child Form Fields
- Barangay Tests
- Child Codes
- Two-Factor Security
- Composer Requirements
- Auth Types
- Roles and Permissions Seeder
- Playwright Config
- Status Settings Tests
- Classify Function Tests
- Composer Plugin Config
- MCP Config
- NPM Scripts
- Status Settings Page
- Alerts
- Security Settings Tests
- Collapsible
- Composer Autoload
- Composer Installer Hooks
- Clipboard Hook
- Mobile Breakpoint Hook
- Admin Dashboard Tests
- Profile Rules
- Last Login Listener
- Database Seeder
- Switch Component
- pnpm Workspace
- Icon Component
- Placeholder Pattern

## God Nodes (most connected - your core abstractions)
1. `cn()` - 135 edges
2. `User` - 106 edges
3. `react` - 69 edges
4. `Child` - 50 edges
5. `@inertiajs/react` - 44 edges
6. `Barangay` - 43 edges
7. `lucide-react` - 43 edges
8. `Button()` - 41 edges
9. `Guardian` - 37 edges
10. `AppHeader()` - 30 edges

## Surprising Connections (you probably didn't know these)
- `{closure#1}()` --references--> `User`  [EXTRACTED]
  database/factories/UserFactory.php → app/Models/User.php
- `{closure#3}()` --references--> `User`  [EXTRACTED]
  database/factories/UserFactory.php → app/Models/User.php
- `No invented WHO numbers` --rationale_for--> `WHO cut-off CSV files (bfa_boys/girls_0_60, _61_144)`  [EXTRACTED]
  docs/nutricare/PROMPT.md → database/data/who/SOURCES.md
- `guardianIn()` --references--> `Barangay`  [EXTRACTED]
  tests/Feature/GuardiansTest.php → app/Models/Barangay.php
- `dashboardChild()` --references--> `Barangay`  [EXTRACTED]
  tests/Pest.php → app/Models/Barangay.php

## Import Cycles
- None detected.

## Hyperedges (group relationships)
- **Shared list-page component kit** — docs_nutricare_05_design_system_pageheader, docs_nutricare_05_design_system_datatabletoolbar, docs_nutricare_05_design_system_filterdropdown, docs_nutricare_05_design_system_datatable, docs_nutricare_05_design_system_rowactions, docs_nutricare_05_design_system_datapagination, docs_nutricare_05_design_system_emptystate, docs_nutricare_05_design_system_confirmdialog [EXTRACTED 1.00]
- **Derived nutritional status pipeline (never stored)** — docs_nutricare_03_database_design_generated_bmi_column, docs_nutricare_03_database_design_table_bmi_for_age_standards, docs_nutricare_03_database_design_fn_classify_bmi, docs_nutricare_03_database_design_table_nutritional_statuses, docs_nutricare_03_database_design_vw_measurement_assessments, docs_nutricare_03_database_design_vw_child_latest_status [EXTRACTED 1.00]
- **Health worker invite and account setup flow** — docs_nutricare_04_pages_and_routes_admin_users_page, docs_nutricare_plan_health_worker_invite_notification, docs_nutricare_04_pages_and_routes_invite_email, docs_nutricare_04_pages_and_routes_account_setup_page, docs_nutricare_plan_account_setup_controller, docs_nutricare_04_pages_and_routes_login_page [INFERRED 0.85]

## Communities (123 total, 36 thin omitted)

### Community 0 - "Migrations and Schema"
Cohesion: 0.05
Nodes (25): {closure#1}(), {closure#2}(), {closure#3}(), {closure#1}(), {closure#2}(), {closure#1}(), {closure#2}(), {closure#3}() (+17 more)

### Community 1 - "Shared UI Primitives"
Cohesion: 0.10
Nodes (28): @inertiajs/react, lucide-react, react, EditableMeasurement, Props, Props, InputError(), PasswordInput() (+20 more)

### Community 2 - "NPM Dependencies"
Cohesion: 0.05
Nodes (53): dependencies, clsx@^2.1.1, cmdk@^1.1.1, concurrently@^10.0.3, @inertiajs/react@^3.0.0, lucide-react@^0.475.0, @radix-ui/react-avatar@^1.1.3, @radix-ui/react-checkbox@^1.1.4 (+45 more)

### Community 3 - "Health Worker Invites"
Cohesion: 0.09
Nodes (18): {closure#10}(), InviteMail, User, HealthWorkerInvite, {closure#11}(), {closure#12}(), {closure#13}(), {closure#14}() (+10 more)

### Community 4 - "Child and Guardian Dialogs"
Cohesion: 0.14
Nodes (37): DataTable(), EmptyState(), PageHeader(), RowActions(), ChildFieldValues, GuardianPicker(), EditableChild, EditChildDialog() (+29 more)

### Community 5 - "Auth Middleware and Setup"
Cohesion: 0.08
Nodes (14): AccountSetupController, EnsureUserIsActive, HandleAppearance, LoginResponse, {closure#1}(), {closure#2}(), {closure#3}(), {closure#4}() (+6 more)

### Community 6 - "Child and Guardian Queries"
Cohesion: 0.07
Nodes (15): {closure#1}(), {closure#2}(), {closure#3}(), {closure#5}(), {closure#9}(), {closure#1}(), {closure#2}(), {closure#3}() (+7 more)

### Community 7 - "Domain Models"
Cohesion: 0.10
Nodes (5): Barangay, BarangayStatusSummary, ReadOnlyView, Measurement, MeasurementAssessment

### Community 8 - "List Pages and Row Actions"
Cohesion: 0.10
Nodes (26): DataPagination(), Paginator, Props, DataTableToolbar(), Props, Props, FilterOption, Props (+18 more)

### Community 9 - "Menu and Select Components"
Cohesion: 0.10
Nodes (30): DropdownMenuCheckboxItem(), DropdownMenuContent(), DropdownMenuItem(), DropdownMenuLabel(), DropdownMenuRadioItem(), DropdownMenuSeparator(), DropdownMenuShortcut(), DropdownMenuSubContent() (+22 more)

### Community 10 - "Admin Resource Controllers"
Cohesion: 0.09
Nodes (23): {closure#1}(), {closure#2}(), {closure#3}(), {closure#4}(), {closure#5}(), {closure#6}(), {closure#7}(), {closure#8}() (+15 more)

### Community 11 - "Report Queries and Dashboards"
Cohesion: 0.11
Nodes (5): DashboardController, FollowUpController, {closure#3}(), ReportController, ReportQueries

### Community 12 - "Data Dictionary Command"
Cohesion: 0.09
Nodes (5): {closure#10}(), {closure#6}(), {closure#7}(), DataDictionaryCommand, {closure#1}()

### Community 14 - "Dashboard and Report Tests"
Cohesion: 0.09
Nodes (21): {closure#3}(), {closure#4}(), {closure#1}(), {closure#2}(), {closure#3}(), {closure#4}(), {closure#12}(), {closure#13}() (+13 more)

### Community 15 - "Measurement and Landing Pages"
Cohesion: 0.12
Nodes (26): BmiScale(), Cutoffs, Props, StatusBadge(), monthName(), STATUS, STATUS_CODES, StatusCode (+18 more)

### Community 16 - "Children Feature Tests"
Cohesion: 0.09
Nodes (17): boyWithBmi(), {closure#11}(), {closure#12}(), {closure#13}(), {closure#15}(), {closure#23}(), {closure#24}(), {closure#26}() (+9 more)

### Community 17 - "Build Spec Documents"
Cohesion: 0.10
Nodes (30): 00 Setup and Skills, MCP servers (shadcn, playwright), Phase 0 restart and tooling verification, Skills and plugins (superpowers, ponytail, impeccable, taste, browser-use, graphify), spatie/laravel-permission, 01 Project Brief, DepEd Order No. 39, s. 2017 (School-Based Feeding Program), NutriCare child nutrition monitoring system (+22 more)

### Community 18 - "Appearance Theming"
Cohesion: 0.12
Nodes (25): sonner@^2.0.0, sonner, withApp(), AppearanceToggleTab(), Toaster(), TooltipProvider(), Appearance, applyTheme() (+17 more)

### Community 19 - "Sidebar Navigation"
Cohesion: 0.13
Nodes (26): adminItems, AppSidebar(), healthWorkerItems(), NavFooter(), NavMain(), NavUser(), SidebarContent(), SidebarContext (+18 more)

### Community 20 - "Child Policy and Controller"
Cohesion: 0.15
Nodes (3): ChildController, Child, ChildPolicy

### Community 21 - "Measurement Recording"
Cohesion: 0.12
Nodes (7): {closure#1}(), {closure#3}(), MeasurementController, {closure#1}(), PreviewMeasurementRequest, {closure#1}(), StoreMeasurementRequest

### Community 22 - "User Menu"
Cohesion: 0.13
Nodes (14): Avatar(), AvatarFallback(), AvatarImage(), DropdownMenuGroup(), SidebarMenuAction(), UserInfo(), Props, UserMenuContent() (+6 more)

### Community 23 - "DB Test Insert Helpers"
Cohesion: 0.13
Nodes (23): {closure#17}(), {closure#20}(), {closure#21}(), {closure#22}(), {closure#23}(), {closure#27}(), {closure#31}(), {closure#6}() (+15 more)

### Community 24 - "Reports and Follow-ups Pages"
Cohesion: 0.15
Nodes (20): Props, SectionCard(), Tabs(), TabsContent(), TabsList(), tabsListVariants, TabsTrigger(), columns (+12 more)

### Community 25 - "App Shell Layouts"
Cohesion: 0.15
Nodes (15): AppContent(), Props, AppShell(), Props, AppSidebarHeader(), SidebarInset(), SidebarProvider(), AppHeaderLayout() (+7 more)

### Community 26 - "App Header"
Cohesion: 0.16
Nodes (20): AppHeader(), mainNavItems, Props, rightNavItems, AppLogo(), DropdownMenu(), DropdownMenuTrigger(), Sheet() (+12 more)

### Community 27 - "Model Factories"
Cohesion: 0.11
Nodes (7): BarangayFactory, ChildFactory, GuardianFactory, MeasurementFactory, {closure#1}(), {closure#3}(), UserFactory

### Community 28 - "Filter Dropdown and Combobox"
Cohesion: 0.21
Nodes (15): Combobox(), ComboboxOption, Props, FilterDropdown(), Props, Command(), CommandEmpty(), CommandGroup() (+7 more)

### Community 29 - "Constraint Tests"
Cohesion: 0.10
Nodes (12): {closure#18}(), {closure#19}(), {closure#25}(), {closure#3}(), {closure#33}(), {closure#5}(), {closure#11}(), {closure#13}() (+4 more)

### Community 30 - "Barangay and User Controllers"
Cohesion: 0.16
Nodes (4): BarangayController, {closure#7}(), UserController, BarangayRequest

### Community 31 - "Guardian Policy and Controller"
Cohesion: 0.16
Nodes (4): GuardianController, GuardianRequest, Guardian, GuardianPolicy

### Community 32 - "Barangay Scope"
Cohesion: 0.13
Nodes (11): {closure#1}(), {closure#2}(), HandleInertiaRequests, ChildLatestStatus, {closure#1}(), {closure#2}(), {closure#3}(), {closure#4}() (+3 more)

### Community 33 - "Classification Function and Views"
Cohesion: 0.17
Nodes (21): Priority follow-up (needs_assistance, 30-day check-ups), 10 advanced queries (advanced_queries.sql), fn_classify_bmi() stored function, vw_barangay_status_summary view, vw_child_latest_status view, vw_measurement_assessments view, 04 Pages and Routes, Admin dashboard (GET /admin) (+13 more)

### Community 34 - "Integrity Tests and Captions"
Cohesion: 0.15
Nodes (21): Generated bmi column (STORED), measurements table, trg_barangays_before_update (archive guard), trg_guardians_before_update (archive guard), trg_measurements_before_insert, trg_measurements_before_update, Barangays admin page, Guardians page (+13 more)

### Community 35 - "Inertia Page Controllers"
Cohesion: 0.16
Nodes (4): DashboardController, StatusController, ProfileController, WelcomeController

### Community 36 - "Database Design and 3NF"
Cohesion: 0.18
Nodes (20): Demo accounts (admin, maria, grace, teresa @nutricare.test), 03 Database Design, Ana Reyes (demo child, Wasted then Normal), Register child + new guardian transaction, ERD (crow's foot, Mermaid), Seed data plan (barangays, users, demo records), barangays table, children table (+12 more)

### Community 37 - "CI Workflow"
Cohesion: 0.10
Nodes (20): runs-on, steps, jobs, ci, name, on, pull_request, push (+12 more)

### Community 38 - "Settings Layout"
Cohesion: 0.16
Nodes (12): Heading(), Separator(), SidebarSeparator(), IsCurrentOrParentUrlFn, IsCurrentUrlFn, useCurrentUrl(), UseCurrentUrlReturn, WhenCurrentUrlFn (+4 more)

### Community 39 - "Trigger Tests"
Cohesion: 0.13
Nodes (11): {closure#16}(), {closure#2}(), {closure#29}(), {closure#4}(), {closure#10}(), {closure#12}(), {closure#14}(), {closure#20}() (+3 more)

### Community 40 - "Profile Validation Requests"
Cohesion: 0.16
Nodes (3): StoreUserRequest, UpdateUserRequest, ProfileUpdateRequest

### Community 41 - "Implementation Plan Decisions"
Cohesion: 0.14
Nodes (17): MySQL databases nutri_care / nutri_care_test, Health worker invite flow (rule 3a, signed 72 h link), Account setup page (GET /account/setup/{user}, signed), Health workers admin page, Invite email, Login page, Role-based post-login redirect, Application feature test plan (+9 more)

### Community 42 - "Vite Build Config"
Cohesion: 0.11
Nodes (18): @inertiajs/vite@^3.0.0, laravel-vite-plugin@^3.0.0, @tailwindcss/vite@^4.1.11, @vitejs/plugin-react@^6.2.0, devDependencies, @laravel/vite-plugin-wayfinder@^0.1.3, oxc-transform-react@^0.156.0, @playwright/test@^1.65.1 (+10 more)

### Community 43 - "E2E Specs and Helpers"
Cohesion: 0.29
Nodes (7): @playwright/test, ADMIN, confirm(), logIn(), logInAs(), MARIA, PASSWORD

### Community 44 - "Data Tables"
Cohesion: 0.30
Nodes (14): BarangayStatusTable(), NeedsAssistanceBar(), pct(), STATUS_COLUMNS, Props, Table(), TableBody(), TableCell() (+6 more)

### Community 45 - "View Tests"
Cohesion: 0.22
Nodes (13): {closure#10}(), {closure#11}(), {closure#13}(), {closure#15}(), {closure#2}(), {closure#3}(), {closure#5}(), {closure#6}() (+5 more)

### Community 47 - "shadcn Config"
Cohesion: 0.11
Nodes (17): aliases, components, hooks, lib, ui, utils, iconLibrary, rsc (+9 more)

### Community 48 - "Measurement Tests"
Cohesion: 0.19
Nodes (14): {closure#10}(), {closure#11}(), {closure#12}(), {closure#13}(), {closure#14}(), {closure#15}(), {closure#3}(), {closure#4}() (+6 more)

### Community 49 - "Service Providers"
Cohesion: 0.17
Nodes (3): AppServiceProvider, {closure#1}(), FortifyServiceProvider

### Community 50 - "Reference Data Seeders"
Cohesion: 0.15
Nodes (5): BarangaySeeder, BmiForAgeStandardSeeder, DemoUserSeeder, NutritionalStatusSeeder, ReferenceDataSeeder

### Community 51 - "Auth Layouts"
Cohesion: 0.24
Nodes (9): AppLogoIcon(), Card(), CardContent(), CardDescription(), CardFooter(), CardHeader(), CardTitle(), AuthCardLayout() (+1 more)

### Community 52 - "Child Profile and Growth Chart"
Cohesion: 0.20
Nodes (13): Band, ChartPoint, config, GrowthChart(), Props, dateFormat, formatAge(), SEX_LABEL (+5 more)

### Community 53 - "Trigger Error Rendering"
Cohesion: 0.12
Nodes (3): {closure#2}(), {closure#4}(), {closure#6}()

### Community 54 - "Charts"
Cohesion: 0.17
Nodes (15): recharts@^3.8.0, recharts, ChartConfig, ChartContainer(), ChartContext, ChartContextProps, ChartLegendContent(), ChartStyle() (+7 more)

### Community 55 - "Confirm Dialog"
Cohesion: 0.28
Nodes (12): ConfirmDialog(), Props, AlertDialog(), AlertDialogAction(), AlertDialogCancel(), AlertDialogContent(), AlertDialogDescription(), AlertDialogFooter() (+4 more)

### Community 56 - "TypeScript Config"
Cohesion: 0.12
Nodes (15): compilerOptions, allowJs, esModuleInterop, forceConsistentCasingInFileNames, isolatedModules, jsx, module, moduleResolution (+7 more)

### Community 57 - "Status and Standard Admin"
Cohesion: 0.17
Nodes (4): {closure#5}(), StandardController, StandardRequest, BmiForAgeStandard

### Community 58 - "Optional NPM Dependencies"
Cohesion: 0.13
Nodes (15): optionalDependencies, @laravel/multiplex@^0.4.1, lightningcss-linux-x64-gnu@^1.29.1, lightningcss-win32-x64-msvc@^1.29.1, @rollup/rollup-linux-x64-gnu@4.9.5, @rollup/rollup-win32-x64-msvc@4.9.5, @tailwindcss/oxide-linux-x64-gnu@^4.0.1, @tailwindcss/oxide-win32-x64-msvc@^4.0.1 (+7 more)

### Community 59 - "Badges and Toggles"
Cohesion: 0.20
Nodes (11): class-variance-authority@^0.7.1, @radix-ui/react-slot@^1.2.3, class-variance-authority, @radix-ui/react-slot, Badge(), badgeVariants, ToggleGroup(), ToggleGroupContext (+3 more)

### Community 62 - "Composer Scripts"
Cohesion: 0.15
Nodes (13): scripts, ci:check, dev, lint, lint:check, post-autoload-dump, post-create-project-cmd, post-root-package-install (+5 more)

### Community 63 - "Design System Doc"
Cohesion: 0.21
Nodes (12): 05 Design System, Colour tokens (teal primary), Combobox component, DataPagination component, DataTable component, DataTableToolbar component, EmptyState component, FilterDropdown component (+4 more)

### Community 65 - "Composer Metadata"
Cohesion: 0.17
Nodes (11): autoload-dev, psr-4, description, keywords, license, minimum-stability, name, prefer-stable (+3 more)

### Community 66 - "Composer Dev Dependencies"
Cohesion: 0.17
Nodes (12): require-dev, fakerphp/faker, larastan/larastan, laravel/boost, laravel/pail, laravel/pao, laravel/pint, laravel/sail (+4 more)

### Community 67 - "Dependabot"
Cohesion: 0.17
Nodes (11): default-days, patterns, github-actions, interval, updates, cooldown, directory, groups (+3 more)

### Community 68 - "Guardian Tests"
Cohesion: 0.27
Nodes (7): {closure#4}(), {closure#5}(), {closure#6}(), {closure#7}(), {closure#8}(), guardianIn(), listedGuardianIds()

### Community 71 - "Password Rules"
Cohesion: 0.24
Nodes (3): ResetUserPassword, PasswordValidationRules, PasswordUpdateRequest

### Community 72 - "Admin Dashboard and KPIs"
Cohesion: 0.27
Nodes (9): BarangayStatusRow, KpiCard(), Props, Sparkline(), formatDate(), AdminDashboard(), pct(), Props (+1 more)

### Community 73 - "Standards Tests"
Cohesion: 0.25
Nodes (7): {closure#2}(), {closure#3}(), {closure#4}(), {closure#5}(), {closure#8}(), {closure#9}(), standardInput()

### Community 75 - "WHO Standards Sources"
Cohesion: 0.36
Nodes (7): WHO BMI-for-age Sources, BmiForAgeStandardSeeder, WHO Child Growth Standards 2006 (BMI-for-age 0-60 mo), WHO cut-off CSV files (bfa_boys/girls_0_60, _61_144), WHO Growth Reference 2007 (BMI-for-age 5-19 y), bmi_for_age_standards table, WHO reference maintenance page

### Community 76 - "Roles and Business Rules"
Cohesion: 0.31
Nodes (9): 02 System Flow and Roles, Barangay scoping of health worker data, Business rules (DB + App enforcement), Roles and permissions matrix, Administrator role, Health worker role, System flow flowchart (Mermaid), Health worker and administrator sidebars (+1 more)

### Community 77 - "WHO Standards Page"
Cohesion: 0.22
Nodes (8): columns, CutoffKey, CUTOFFS, emptyForm, is2006(), Props, sdSet(), StandardRow

### Community 78 - "Breadcrumbs"
Cohesion: 0.44
Nodes (8): Breadcrumbs(), Breadcrumb(), BreadcrumbEllipsis(), BreadcrumbItem(), BreadcrumbLink(), BreadcrumbList(), BreadcrumbPage(), BreadcrumbSeparator()

### Community 79 - "Child Form Fields"
Cohesion: 0.33
Nodes (7): ChildFields(), Props, RadioGroup(), RadioGroupItem(), ChildRow, GuardianOption, Sex

### Community 81 - "Child Codes"
Cohesion: 0.25
Nodes (3): {closure#7}(), {closure#5}(), {closure#6}()

### Community 82 - "Two-Factor Security"
Cohesion: 0.31
Nodes (3): Controller, SecurityController, TwoFactorAuthenticationRequest

### Community 83 - "Composer Requirements"
Cohesion: 0.22
Nodes (9): require, inertiajs/inertia-laravel, laravel/chisel, laravel/fortify, laravel/framework, laravel/tinker, laravel/wayfinder, php (+1 more)

### Community 84 - "Auth Types"
Cohesion: 0.25
Nodes (7): Auth, Role, User, @inertiajs/core, InertiaConfig, react, InputHTMLAttributes

### Community 86 - "Playwright Config"
Cohesion: 0.39
Nodes (3): baseURL, e2eEnv, port

### Community 88 - "Classify Function Tests"
Cohesion: 0.43
Nodes (7): classify(), {closure#1}(), {closure#2}(), {closure#3}(), {closure#11}(), {closure#13}(), upsertStandardRow()

### Community 89 - "Composer Plugin Config"
Cohesion: 0.29
Nodes (7): pestphp/pest-plugin, php-http/discovery, config, allow-plugins, optimize-autoloader, preferred-install, sort-packages

### Community 91 - "MCP Config"
Cohesion: 0.33
Nodes (6): npx, php, laravel-boost, playwright, shadcn, @playwright/mcp

### Community 92 - "NPM Scripts"
Cohesion: 0.29
Nodes (7): scripts, build, build:ssr, check, check:fix, dev, types:check

### Community 93 - "Status Settings Page"
Cohesion: 0.29
Nodes (5): Column, columns, Props, RANGE, StatusRow

### Community 94 - "Alerts"
Cohesion: 0.62
Nodes (5): AlertError(), Alert(), AlertDescription(), AlertTitle(), alertVariants

### Community 97 - "Composer Autoload"
Cohesion: 0.40
Nodes (5): autoload, psr-4, App\\, Database\\Factories\\, Database\\Seeders\\

### Community 98 - "Composer Installer Hooks"
Cohesion: 0.40
Nodes (5): extra, laravel, post-create-project, dont-discover, installer

### Community 100 - "Clipboard Hook"
Cohesion: 0.40
Nodes (3): CopiedValue, CopyFn, UseClipboardReturn

### Community 101 - "Mobile Breakpoint Hook"
Cohesion: 0.70
Nodes (4): getServerSnapshot(), isSmallerThanBreakpoint(), mediaQueryListener(), useIsMobile()

## Knowledge Gaps
- **12 isolated node(s):** `php`, `@playwright/mcp`, `Phase 0 restart and tooling verification`, `System flow flowchart (Mermaid)`, `Business rules (DB + App enforcement)` (+7 more)
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 618 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **36 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `User` connect `Health Worker Invites` to `Auth Middleware and Setup`, `Child and Guardian Queries`, `Domain Models`, `Admin Resource Controllers`, `Fortify Auth Tests`, `Dashboard and Report Tests`, `Children Feature Tests`, `Child Policy and Controller`, `Model Factories`, `Barangay and User Controllers`, `Guardian Policy and Controller`, `Barangay Scope`, `Inertia Page Controllers`, `Profile Validation Requests`, `Demo Record Seeder`, `Measurement Tests`, `Reference Data Seeders`, `Trigger Error Rendering`, `Users Admin Tests`, `Guardian Tests`, `Access Tests`, `Password Rules`, `Standards Tests`, `Demo Data Tests`, `Barangay Tests`, `Status Settings Tests`, `Authentication Tests`, `Security Settings Tests`, `Admin Dashboard Tests`, `Profile Update Tests`, `Last Login Listener`?**
  _High betweenness centrality (0.093) - this node is a cross-community bridge._
- **What connects `php`, `@playwright/mcp`, `Phase 0 restart and tooling verification` to the rest of the system?**
  _12 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `Migrations and Schema` be split into smaller, more focused modules?**
  _Cohesion score 0.05201266395296246 - nodes in this community are weakly interconnected._
- **Why does `react` connect `Shared UI Primitives` to `NPM Dependencies`, `Child and Guardian Dialogs`, `List Pages and Row Actions`, `Menu and Select Components`, `Measurement and Landing Pages`, `Appearance Theming`, `Sidebar Navigation`, `User Menu`, `Reports and Follow-ups Pages`, `App Shell Layouts`, `App Header`, `Filter Dropdown and Combobox`, `Settings Layout`, `Data Tables`, `Auth Layouts`, `Child Profile and Growth Chart`, `Charts`, `Confirm Dialog`, `Badges and Toggles`, `WHO Standards Page`, `Breadcrumbs`, `Child Form Fields`, `Status Settings Page`, `Alerts`, `Clipboard Hook`, `Mobile Breakpoint Hook`, `Switch Component`, `Placeholder Pattern`?**
  _High betweenness centrality (0.035) - this node is a cross-community bridge._
- **Should `Shared UI Primitives` be split into smaller, more focused modules?**
  _Cohesion score 0.10087719298245613 - nodes in this community are weakly interconnected._
- **Why does `cn()` connect `Menu and Select Components` to `Shared UI Primitives`, `Child and Guardian Dialogs`, `Appearance Theming`, `Sidebar Navigation`, `User Menu`, `Reports and Follow-ups Pages`, `App Shell Layouts`, `App Header`, `Filter Dropdown and Combobox`, `Settings Layout`, `Data Tables`, `Auth Layouts`, `Child Profile and Growth Chart`, `Charts`, `Confirm Dialog`, `Badges and Toggles`, `Admin Dashboard and KPIs`, `Breadcrumbs`, `Child Form Fields`, `Alerts`, `Switch Component`?**
  _High betweenness centrality (0.027) - this node is a cross-community bridge._
- **Should `NPM Dependencies` be split into smaller, more focused modules?**
  _Cohesion score 0.05241090146750524 - nodes in this community are weakly interconnected._