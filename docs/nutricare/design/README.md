# Design mockups

These are the approved UI mockups for NutriCare, one file per page. They come from the design canvas:
https://claude.ai/artifact/BvfMCTc4j8PKRe8me71rcC (it's private to its owner; open it while signed in to see and click through the pages).

## How to read a `.dc.html` file (for Claude Code)

They're HTML in a small template format. They won't render if you open them directly in a browser, but the markup is the spec:

- **Inline `style="…"`** gives the exact spacing, sizes, colours, radii and font weights. Translate them to Tailwind classes and shadcn components. Don't copy the inline styles.
- Copy text written directly in the markup is the approved wording (titles, labels, button text, empty states, help text). Reuse it.
- `{{name}}` is a value filled from the `<script>` block at the bottom (`renderVals()`). That block also holds the **sample data** and the **interaction logic** (modal open/close, tabs, filters, live BMI preview). Read it to understand behaviour.
- `<sc-for list=… as=…>` is a loop, `<sc-if value=…>` is a condition, and `<dc-import name="Sidebar" …>` mounts `Sidebar.dc.html`.
- `<a href="X.dc.html">` links show navigation between pages. Map them to the real routes in `04-pages-and-routes.md`.
- Sample numbers and names are illustrative. The real app gets every value from the database. The WHO values in `Standards.dc.html` are approximate; the seeder loads the official tables.
- Where a mockup and `05-design-system.md` disagree on a colour, `05-design-system.md` wins.

## Files → pages (15 pages, the shared sidebar and the components board)

| File | Page | Role |
|---|---|---|
| `Components.dc.html` | **Shared components**: PageHeader, toolbar + FilterDropdown, Combobox (searchable select), DataTable + RowActions, EmptyState, Pagination, ConfirmDialog, toast, badges | Both |
| `Landing.dc.html` | Public landing page (`/`) | Public |
| `Login.dc.html` | Login (type an email starting with `l.navarro` to see the unverified notice) | Public |
| `SetupAccount.dc.html` | Account setup from the invite link: verify email + set password (tweak `expired` for the expired state) | Public |
| `InviteEmail.dc.html` | The invite email a new health worker receives | Email |
| `Sidebar.dc.html` | Sidebar for both roles (prop `role`) | Both |
| `Main.dc.html` | Health worker dashboard | Health worker |
| `Children.dc.html` | Children list + Register child modal | Health worker |
| `ChildProfile.dc.html` | Child profile + growth chart | Health worker |
| `Guardians.dc.html` | Guardians CRUD (modals) | Health worker |
| `RecordMeasurement.dc.html` | Record measurement + live compute and classify | Health worker |
| `FollowUps.dc.html` | Follow-ups | Health worker |
| `Reports.dc.html` | Reports with charts | Both |
| `AdminDashboard.dc.html` | Admin dashboard | Admin |
| `AdminUsers.dc.html` | Health worker accounts (modals) | Admin |
| `Barangays.dc.html` | Barangays CRUD (modals) | Admin |
| `StatusSettings.dc.html` | Status settings (edit modal) | Admin |
| `Standards.dc.html` | WHO reference maintenance: edit cut-offs, reset to the WHO default | Admin |
