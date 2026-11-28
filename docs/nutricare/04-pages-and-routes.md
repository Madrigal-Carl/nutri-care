# 04 · Pages and routes

Every page has an approved mockup in `design/`. Build pages as Inertia React pages under `resources/js/pages/…`, and use the starter kit's app layout and sidebar.

## Sidebars

**Health worker:** Dashboard · Children · Guardians · Record measurement · Follow-ups (badge: overdue count) · Reports

**Administrator:** Dashboard · Health workers · Barangays · Status settings · WHO reference · Reports

The sidebar header shows "NutriCare" and the user's barangay ("Municipal Nutrition Office" for admins). The footer shows the user's name and role, with a log-out icon button that opens a **ConfirmDialog** ("Log out of NutriCare?").

## List pages (all use the shared components)

Children, Guardians, Barangays, Health workers and Status settings are built from the same components (see `05-design-system.md` and `design/Components.dc.html`):

- **PageHeader**: eyebrow + title (+ optional description) with an optional primary action on the right (e.g. "+ Register child").
- **Toolbar**: search on the left, **FilterDropdown** buttons (never chips) grouped on the right. Multi-select facets show counts, plus a single-select **Records: Active / Archived** filter. A Reset button appears when any filter is on.
- **DataTable**: last column is a ⋯ **RowActions** menu: **View · Edit · Archive** for active rows, **View · Restore** for archived rows (archived rows are greyed with "Archived on …"). Health workers use **Deactivate / Reactivate** instead. Status settings only has **View · Edit**.
- **Pagination** (result summary + Previous/Next with chevrons), **EmptyState**, **ConfirmDialog** before every archive, restore, deactivate and log-out, and a **Toast** after each change.

Routes per resource: `GET index` (with `?status=&sex=&purok=&records=archived&q=` query filters), `POST store`, `PUT update`, `PATCH {id}/archive`, `PATCH {id}/restore`. View opens a read-only modal, except children, whose View opens the profile.

## Public

| Route | Page | Design | Notes |
|---|---|---|---|
| `GET /` | Landing | `Landing.dc.html` | Replaces the starter kit's welcome page. Sections: hero with sample result card, the problem, 6 features, how it works (4 steps), nutritional status table, who uses it, call-to-action, footer. "Log in" buttons only. Logged-in users see "Go to dashboard". |
| `GET /account/setup/{user}` (signed) | Account setup | `SetupAccount.dc.html` | Opened from the invite email. Shows the email being verified, the read-only name, new password + confirm with live rules (8+ chars, a number, match). Submit (`POST`, same signed URL) sets the password, marks the email verified, and redirects to login with "Email verified. You can log in now." An expired or used link shows the "Link expired" state (tweak `expired`) with a Go to log in button. |
| — | Invite email | `InviteEmail.dc.html` | Subject "You’re invited to NutriCare: verify your email"; who invited them, role, barangay, button, 72-hour note, plain-text link fallback. Locally it goes to the log (`MAIL_MAILER=log`) or Mailpit. |
| `GET /login` | Login | `Login.dc.html` | Starter kit login, restyled to the mockup. "← Back to home" link. No sign-up link. Inactive users get "Your account is deactivated. Contact your administrator." Unverified users get the amber notice from the mockup ("Your email isn’t verified yet…"). |

After login, redirect admins to `/admin` and health workers to `/dashboard`. Use Fortify's `LoginResponse` binding or the `home` config.

## Health worker (role `health_worker`, scoped to their barangay)

| Route | Page | Design | Contents and behaviour |
|---|---|---|---|
| `GET /dashboard` | Dashboard | `Main.dc.html` | 4 KPI cards (children monitored, need assistance, measured this month, follow-ups overdue); status distribution bar + legend; "children needing assistance" monthly bars (6 months); **priority children** (latest status SW/W, top 4, View); overdue follow-ups (top 4, Measure) |
| `GET /children` | Children list | `Children.dc.html` | Search (name/code/guardian); filter dropdowns **Status** (with colour dots), **Sex**, **Purok**, **Records**; paginated table (child + code/sex, age, guardian, purok, BMI, status badge, next check-up with overdue in red, ⋯ View/Edit/Archive). "+ Register child" opens a **modal**. Edit opens a smaller modal (name, sex, birth date, guardian) |
| `POST /children` | Register child modal | `Children.dc.html` (modalOpen) | First/middle/last name, sex (radio), birth date; guardian **Existing** (**Combobox**: select-style dropdown with a search box; options show name, contact and purok) or **New guardian** (name, contact; address as cascading searchable comboboxes **Municipality → Barangay → Purok**, defaulting to the worker's barangay, plus an optional house/landmark line). Buttons: Cancel · Save · **Save and measure** (goes to Record measurement with the child preselected). Creating a guardian and a child happens in one transaction. |
| `GET /children/{child}` | Child profile | `ChildProfile.dc.html` | Header (name, status badge, code, sex, birth date), 5 stat tiles, **growth chart** (BMI points over the WHO bands for the child's sex and age range, with priority follow-up periods shaded), measurement history table (each row: ⋯ Edit · Archive; archived measurements are listed greyed and don't count toward status), guardian card, monitoring card (current routine or priority interval, past priority periods). Edit opens a modal. |
| `GET /guardians` | Guardians | `Guardians.dc.html` | Search; filters **Purok**, **Children** (has / no active children), **Records**; table (guardian + contact, address, purok, active children, ⋯). Add / Edit / View modals. **Archive** asks to confirm, or explains it's blocked while the guardian has active children |
| `GET /measurements/create?child=` | Record measurement | `RecordMeasurement.dc.html` | Child select, date (default today), weight, height, notes. Right panel **Compute and classify**: age (months + y/m), BMI, status, a scale bar with cut-off ticks and a marker, and a result box: "Needs assistance → priority follow-up, next check-up in 30 days" or "Routine monitoring → next check-up date". Calls `POST /measurements/preview` (debounced ~300 ms). Field errors show inline. |
| `POST /measurements` | Save | | Form Request mirrors the DB rules. DB trigger errors become field errors. Redirects to the child profile. |
| `POST /measurements/preview` | JSON | | Returns age_months, bmi, status (code, label, needs_assistance, interval) and the cut-off row. Nothing is stored. |
| `GET /follow-ups` | Follow-ups | `FollowUps.dc.html` | Tabs: Overdue / Due in 7 days / Later, each with a count. Table: child, status, last measured, due date + "N days late" / "in N days", guardian + phone, "Measure now". Print list. |
| `GET /reports` | Reports | `Reports.dc.html` | See below |

## Administrator (role `admin`)

| Route | Page | Design | Contents and behaviour |
|---|---|---|---|
| `GET /admin` | Admin dashboard | `AdminDashboard.dc.html` | KPIs (children, need assistance %, active health workers, measurements this month); **status by barangay** table with a needs-assistance bar; follow-ups city-wide card (on-time %, overdue, due in 7 days, priority children); health worker activity this month |
| `GET /admin/users` | Health workers | `AdminUsers.dc.html` | **Health worker accounts only. Admins are not listed.** Search; filters **Barangay**, **Email: Verified / Pending verification**, **Records: Active / Deactivated**; table (user + email, barangay, **Email** badge Verified/Pending, children recorded, last login or "Not yet · invited …", ⋯ View/Edit/**Resend invite** (pending only)/Deactivate, or View/Reactivate). "+ Add health worker" and Edit open a **modal** (name, email, barangay; role fixed to Health worker). Creating sends the invite email (verify + set password). Deactivate and Reactivate both confirm first. |
| `GET /admin/municipalities` | Municipalities | (same pattern as Barangays) | Search; filter **Records**; table (municipality, barangays, children, ⋯ Edit / View barangays / Archive). **Archive** is blocked while it has active barangays |
| `GET /admin/barangays` | Barangays | `Barangays.dc.html` | Search; filters **Municipality**, **Usage** (in use / not in use), **Records**; table (name + municipality, puroks, health workers, guardians, children, ⋯ View / Edit / Manage puroks / Archive). Add / Edit (municipality combobox) / View modals. **Archive**: confirm, or a blocked explanation while active guardians or users belong to it, or guardians live in its puroks |
| `GET /admin/puroks` | Puroks | (same pattern as Barangays) | Search (purok or barangay); filters **Municipality**, **Barangay** (searchable), **Records**; table (purok, barangay + municipality, guardians living there, ⋯). Add (municipality → barangay → name) / Edit (rename only). **Archive** is blocked while active guardians live there |
| `GET /admin/statuses` | Status settings | `StatusSettings.dc.html` | 5 rows (code, label badge, BMI-for-age range, priority follow-up, check-up interval), filter **Priority**, ⋯ **View · Edit** only (no archive: the codes are fixed). Edit modal: label, interval 7–365, needs assistance checkbox |
| `GET /admin/standards` | WHO reference | `Standards.dc.html` | **Maintenance of the cut-offs.** Header action **Restore all WHO defaults** (ConfirmDialog). Filters **Sex**, **Source** (2006 / 2007), **Values** (WHO default / Modified). Table: sex, age, the 4 cut-offs (labelled "Severely wasted below", "Wasted below", "Normal up to", "Overweight up to"), source, Values badge (WHO default / Modified + who and when). ⋯ **View · Edit · Reset to WHO default** (the last only on modified rows, with a ConfirmDialog). Edit modal: the 4 values + a required reason; validated in increasing order. No add and no archive: there's one row per sex per month. `PUT /admin/standards/{id}`, `PATCH /admin/standards/{id}/reset`, `POST /admin/standards/reset-all` |
| `GET /reports` | Reports | `Reports.dc.html` | Same page, all barangays, plus a barangay filter and the status-by-barangay table |

## Reports page (both roles)

Header: barangay scope, period select (last 6 months / YTD / 12 months), Print, Export CSV.

1. 4 summary tiles with sparklines: children monitored, need assistance, recovered to Normal (were SW/W, last 6 months), check-ups on time.
2. **Current status**: donut + legend table. **Status mix by month**: stacked columns with month totals.
3. **Status change at last check-up**: one stacked bar (improved / no change / got worse), from `LAG()`. **Recoveries to Normal**: columns per month, counting children who moved from SW/W to N.
4. **Needs assistance by age group**: horizontal bars with "n of N · %". **Measurements recorded**: columns per week, last 8 weeks.
5. **Lists to act on** (tabs): Priority children overdue · Never measured · Got worse since last check-up. Each shows the SQL technique in the footer, which also helps with the documentation.

Charts: shadcn `chart` (Recharts). Every chart gets a tooltip, a legend when it has 2+ series, direct labels on key values, and an `aria-label`. Colours come from `05-design-system.md`.

## Shared UI behaviour

- Modals: shadcn `Dialog`. Confirmations: one shared `ConfirmDialog` (shadcn `AlertDialog`). Success: a `sonner` toast.
- Icons: lucide. Use **chevrons** (ChevronLeft/Right/Down) for navigation, pagination and breadcrumbs, never arrow icons. Server validation errors show inline under fields.
- Every table has an empty state and is paginated at **10 rows per page** (server-side, `?page=`), keeping the current filters.
- Every page works at 375 px width: the sidebar collapses, tables scroll horizontally, toolbars wrap.
