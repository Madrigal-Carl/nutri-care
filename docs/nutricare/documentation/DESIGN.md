# ADB documentation: design

**Intent.** Turn NutriCare into the graded *Advanced Database System* documentation. It must follow the rubric's format (sections 1–9 of "Documentation Format") and score Excellent on every criterion. The FINALS_ADB sample shows the expected look; this one must be clearly better: real Crow's Foot ERD, SQL that actually runs, step-by-step normalization with sample rows, test evidence, captioned screenshots.

**Goals.** Every rubric sub-section present and filled from what is actually built. One .docx, also exported to PDF as `Group#_AdvancedDatabaseSystem_Documentation.pdf`.
**Non-goals.** No new research or features. No Laravel framework tables (cache, jobs, sessions, permissions) in the ERD/dictionary beyond one line in the assumptions.
**Anti-goals.** Content that describes the old 4-table system; SQL or numbers that don't match the database and screenshots.

## Decided by the user
- Format: .docx, Times New Roman 12 pt everywhere (headings bold, code italic), matching the FINALS_ADB sample; no grey shading anywhere. Title page as in the sample: "Final Examination", members as SURNAME, First M.
- Title "Nutri Care". Members: Onte, Leal, Miciano. Title page shows a `Group #` placeholder above the members; files stay named `Group#_...` until the number is known. Placeholders left: `[Instructor Name]`, `[Date of Submission]`, and the roles in the 8.2 team table.
- Diagrams: the logical ERD (3.4, `erd.png`) is drawn by `erd-logical.cjs` in Chen style like the FINALS_ADB appendix, one relationship per entity pair plus `erd-crowsfoot.cjs` → `erd-crowsfoot.png` (Figure 2) because the rubric asks for Crow's Foot with PK, FK, cardinality and optionality (no data types; regenerate with `node docs/nutricare/documentation/erd-logical.cjs`); the physical schema (5.1, `physical-schema.png`) is the user's Lucidchart export, with the 7 `decimal` cells rewritten as decimal(5,2)/(5,1) in Inter to show precision. Original plan: Lucidchart. Claude exports `lucidchart-import.csv` (the 8 domain tables from `information_schema`); the user imports it (File → Import Data → Entity Relationship → MySQL), arranges it, and exports two PNGs into this folder: `erd.png` (3.4, Crow's Foot with PK/FK, cardinality, optionality) and `physical-schema.png` (5.1, with data types).

## Approaches
1. **Generated with the docx skill (docx-js script), chosen.** Regenerable when SQL, screenshots or diagrams change; full control of styles, tables, captions, TOC.
2. Hand-built in Word: not regenerable, slow to keep consistent.
3. Markdown → docx via Pandoc: not installed, and weak control over tables and captions.

## Structure (follows the rubric numbering)
| § | Content | Source |
|---|---|---|
| 1 | Title page and table of contents | placeholders |
| 2 | 2.1 Background · 2.2 Objectives (measurable) · 2.3 Scope & limitations · 2.4 Proposed solution | `01-project-brief.md` |
| 3 | 3.1 Business rules · 3.2 Assumptions · 3.3 Entity & attribute summary · 3.4 ERD | `02-system-flow-and-roles.md`, `03-database-design.md`, `erd.png` |
| 4 | UNF → 4.1 1NF → 4.2 2NF → 4.3 3NF, sample rows and dependencies per step | `normalization.md` |
| 5 | 5.1 Physical schema · 5.2 Data dictionary · 5.3 SQL implementation (tables, function, triggers, views) · 5.4 the 10 advanced queries + transaction, each with purpose, SQL, sample output | `data-dictionary.md`, `database/sql/*.sql`, `physical-schema.png` |
| 6 | 6.1 Validation (DB + app layers) · 6.2 Constraint matrix · 6.3 Test cases and results | `integrity-tests.md`, Pest/E2E results, error screenshots |
| 7 | 7.1 Overview · 7.2 Captioned screenshots · 7.3 How Laravel talks to MySQL · 7.4 CRUD per entity | `screenshots/`, `CAPTIONS.md`, `04-pages-and-routes.md` |
| 8 | 8.1 Code annotation · 8.2 Team (placeholders) · 8.3 Presentation (placeholder) · 8.4 Originality & innovation | code, `06` §4 |
| 9 | Conclusion & recommendations | |

## Claude's calls (correctable)
- Letter, 1" margins, 1.5 line spacing; headings bold; code in italics with no box; numbered captions "Figure n." / "Table n."; page numbers in the footer.
- All NutriCare DDL inline in 5.3 (taken from the schema export and migrations); no appendix.
- Generator, CSV, diagrams and outputs live in `docs/nutricare/documentation/`. The `docx` library is installed outside the project (no dependency change).
- Until the Lucidchart PNGs exist, the generator inserts a labelled placeholder box so the rest can be reviewed.
- Concise, human voice: short "we" prose in full sentences, 1.5 line spacing, diagrams (ERD, physical schema) alone on their page with the details on the next; timestamp columns left out of the dictionary; column comments stripped from the DDL; 5 sample rows per query; 19 screenshots (4 error states in 6.1, 15 screens in 7.2); one merged test table; TOC shows levels 1–2.
