# NutriCare kit

Everything Claude Code needs to build NutriCare inside your `nutri-care` Laravel project.

## Quick start

1. **Unzip into the root of `nutri-care/`.** You should end up with `nutri-care/docs/nutricare/…`.
2. (Your project should be the React starter kit with **Email verification** as the only auth feature.) Make sure Laragon is running (**Start All**). Open **Laragon → Terminal**, then `cd` into `nutri-care` and run `claude`.
3. Type: **Read docs/nutricare/PROMPT.md and follow it.**
4. Claude creates the databases, edits `.env`, checks which MCP servers, skills and plugins you already have installed globally, and installs only the missing ones itself (Phase 0).
5. If it installed anything new, it asks you to **restart it once**: type `/exit`, run `claude`, then type **continue**.
6. It writes `plan.md`, then builds Phases 1–7 with a commit and a summary after each. Approve its commands when asked. To change something, just tell it.

## What's inside

| File | Purpose | Also useful for your documentation |
|---|---|---|
| `PROMPT.md` | The master prompt to paste into Claude Code | |
| `00-setup-and-skills.md` | Phase 0 steps Claude runs itself: databases, .env, MCP servers, skills, plugins, restart, demo accounts | §7.1 Application overview |
| `01-project-brief.md` | Background, problem, objectives, scope and limitations, proposed solution | §2 Proposal (almost ready to use) |
| `02-system-flow-and-roles.md` | Flowchart (Mermaid), permission matrix, 17 business rules, assumptions | §3.1, §3.2 |
| `03-database-design.md` | ERD (Mermaid), every table and constraint, function, triggers, views, 10 advanced queries, normalization outline, seed plan | §3.3–3.4, §4, §5 |
| `04-pages-and-routes.md` | Every page: route, contents and behaviour | §7.2, §7.4 |
| `05-design-system.md` | Colours, type, status colours, components, accessibility | |
| `06-testing-qa-and-docs.md` | Tests, E2E flows, QA, generated documentation outputs, rubric checklist | §6, §7, §8 |
| `design/` | 15 approved page mockups, the shared sidebar, a components board, and how to read them | Reference for §7.2 screenshots |

After the build, Claude will also have generated `normalization.md`, `data-dictionary.md`, `integrity-tests.md`, `erd.mmd`, `database/sql/*.sql`, `screenshots/` and `graphify-out/`. These are the raw material for the final `Group#_AdvancedDatabaseSystem_Documentation.pdf`.
