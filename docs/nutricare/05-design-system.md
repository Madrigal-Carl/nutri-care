# 05 · Design system

Visual direction: **calm, clinical, trustworthy**. shadcn/ui (the starter kit's style, neutral base), one teal accent, generous whitespace, no gradients, no emoji, no decorative left-border cards.

## Typography

- **Instrument Sans** (already in the Laravel starter kit), weights 400 / 500 / 600 / 700
- Page title 28px/600, tracking −0.02em · Section title 16px/600 · Body 14px · Meta 12–13px, muted
- Numbers in tables and KPIs: `tabular-nums`

## Colour tokens

Set these as CSS variables in `resources/css/app.css`, mapping them onto the shadcn theme variables where they fit (`--primary` = teal).

| Token | Hex | Use |
|---|---|---|
| `--primary` (teal-700) | `#0f766e` | Primary buttons, active nav, links, single-series charts |
| primary hover / dark | `#0f4f49` | Hover, active nav text |
| primary tint | `#e7f3f1` | Active nav background, avatar, icon tiles |
| primary light (chart) | `#9fd1ca` | Non-highlighted bars |
| foreground | `#0a0a0a` | Text |
| muted foreground | `#525252` | Secondary text (≥ 4.5:1 on white) |
| border | `#e5e5e5` | Cards, inputs, tables |
| row divider | `#f0f0f0` | Table rows |
| subtle background | `#fafafa` | Sidebar, table headers, side panels |
| destructive | `#b91c1c` | Archive / Deactivate, overdue text |

### Nutritional status colours

These are validated for colour-blind separation. Every chart and badge also shows a text label.

| Code | Label | Chart fill | Badge bg | Badge text |
|---|---|---|---|---|
| SW | Severely Wasted | `#b91c1c` | `#fee2e2` | `#991b1b` |
| W | Wasted | `#f97316` | `#ffedd5` | `#9a3412` |
| N | Normal | `#15803d` | `#dcfce7` | `#166534` |
| OW | Overweight | `#38bdf8` | `#e0f2fe` | `#075985` |
| OB | Obese | `#6d28d9` | `#ede9fe` | `#5b21b6` |

Put these in one TS module (`resources/js/lib/status.ts`), keyed by code, and reuse it in badges, charts and legends. Labels come from the DB (`nutritional_statuses.label`); colours come from this map.

## Components (install through the shadcn MCP)

button · card · badge · table · input · label · textarea · select · checkbox · radio-group · switch · tabs · toggle-group (Boys/Girls toggle, guardian Existing/New toggle) · dialog · alert-dialog · popover + command (guardian combobox) · dropdown-menu · breadcrumb · sonner · skeleton · tooltip · chart · separator · sidebar (starter kit).

Build these app components once (`resources/js/components/app/`) and reuse them everywhere. `design/Components.dc.html` shows every one:

| Component | Props / behaviour |
|---|---|
| `PageHeader` | `eyebrow`, `title`, `description?`, `actions?` (ReactNode, right-aligned; omit for no buttons) |
| `DataTable<T>` | `columns`, `rows`, `getRowActions(row)`, `toolbar` slot, `emptyState`, archived-row styling (greyed + "Archived on …" under the first cell) |
| `DataTableToolbar` | search input on the **left** (debounced, synced to `?q=`); the `FilterDropdown`s + Reset **grouped on the right** (`justify-content: space-between`; wraps under the search on narrow screens). Dropdown panels align to the button's right edge |
| `FilterDropdown` | shadcn Popover + Command: `label`, `options[{value,label,count,dot?}]`, `multiple` (checkbox) or single (radio), list-filter icon, chevron-down, selection badge ("Girl" / "2 selected"), "Clear filter". Synced to the URL query |
| `RowActions` | ⋯ icon button (`aria-label="Actions for {name}"`) + DropdownMenu: View · Edit · separator · Archive (red); archived rows: View · Restore. Labels configurable (Deactivate / Reactivate) |
| `DataPagination` | **10 rows per page**. "Showing 11–20 of 248 children" + Previous / Next with ChevronLeft / ChevronRight; Previous disabled on the first page, Next on the last. Changing a filter or search goes back to page 1 |
| `EmptyState` | icon, title, text |
| `Combobox` | searchable select: a select-style trigger (placeholder, chevron-down) whose dropdown has a search input on top, options with a secondary line, a check on the chosen one, and a no-results message. shadcn Popover + Command. Use it for any long list (guardian picker in Register / Edit child) |
| `ConfirmDialog` | shadcn AlertDialog: `title`, `description`, `confirmLabel`, `tone` (`danger` red / `primary` teal), `blocked?` (shows only OK). Used for archive, restore, deactivate, reactivate, log out |
| `StatusBadge`, `KpiCard`, `BmiScale`, `GrowthChart` | as before |

## Layout

- App pages: sidebar + content, content padding 24–32px, sections 20–24px apart, cards 12px radius, 1px border, no heavy shadows (modals only).
- Buttons and inputs at least 40px tall; touch targets ≥ 44px where possible.
- Modals max-width 480–600px, title + one-line description, footer with Cancel + primary action.
- Mobile: sidebar becomes a sheet; grids collapse to one column; tables scroll inside their card.

## Accessibility

- Real `<label>` on every field, `aria-label` on icon-only buttons, visible focus rings (teal 2px)
- Status is never shown by colour alone: there's always a text label
- Navigation icons are chevrons (lucide ChevronLeft/Right/Down), never arrows
- Charts have `aria-label` summaries and a table or list fallback
- Keyboard: modals trap focus, Esc closes, tabs and toggle groups use arrow keys (Radix default)
