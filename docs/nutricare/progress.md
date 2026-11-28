# NutriCare build progress

Resume rule: read this file, pick up at the next unticked step.

## Environment notes
- MySQL 8.4.8 (Laragon) is NOT on PATH. Use `/c/laragon/bin/mysql/mysql-8.4.8-winx64/bin/mysql.exe -u root`.
- Laravel 13, Inertia 3, React 19, Tailwind 4, Fortify 1.37, Wayfinder 0.1, Pest 5.

## Phase 0: Setup
- [x] 0.1 mysql (full path) and uv 0.11.19 available
- [x] 0.2 git baseline (tree was already clean and committed)
- [x] 0.3 `nutri_care` / `nutri_care_test` exist; `.env` and `phpunit.xml` point at MySQL; migrate OK
- [x] 0.3b inventory (table below)
- [x] 0.4 MCP servers: shadcn, playwright in `.mcp.json` (user ran the commands; shadcn devDependency step failed on missing pnpm, harmless)
- [x] 0.5 skills: impeccable, design-taste-frontend in `.claude/skills` (gitignored; recorded in `skills-lock.json`)
- [x] 0.6 restart
- [x] 0.7 tools verified (shadcn + playwright MCP loaded, all skills listed); graphify AST-only run (docs deferred to final run); plan.md written

| Tool | Status |
|---|---|
| superpowers (plugin) | already installed globally |
| ponytail (plugin) | already installed globally |
| browser-use (skill + uv tool) | already installed globally |
| graphify (skill + CLI 0.9.114) | already installed globally |
| @playwright/test + chromium | installed now (dev dependency) |
| shadcn MCP | installed now (project `.mcp.json`) |
| playwright MCP | installed now (project `.mcp.json`) |
| impeccable skill | installed now |
| design-taste-frontend skill | installed now |

Next: Phase 7, finish 7.1 (impeccable audit + polish, browser-use pass, keyboard and 375 px passes), then the 7.2 leftovers (CAPTIONS.md, graphify, rubric) and the commit.

## Build (tasks from plan.md)
- [x] Phase 1: 1.1 · 1.2 · 1.3 · 1.4 · 1.5 (98 tests green)
- [x] Phase 2: 2.1 · 2.2 · 2.3 (122 tests green; sidebars checked in browser)
- [x] Phase 3: 3.1 · 3.2 · 3.3 · 3.4 (176 tests green; impeccable audit 18/20, P1 fixed; all six pages checked in browser, light + dark, 375 px)
- [x] Phase 4: 4.1 · 4.2 (203 tests green; detector 0 findings; all admin pages checked in browser)
- [x] Phase 5: 5.1 (211 tests green; both roles checked in browser, light + dark, 375 px, print)
- [x] Phase 6: 6.1 (215 tests green; landing at 1440/390, light + dark; login states checked in browser)
- [ ] Phase 7: 7.1 · 7.2 (in progress)
  - [x] E2E: 9 Playwright tests for the 9 flows pass against a fresh nutri_care_e2e (npx playwright test; report in tests/e2e/report)
  - [x] Full Pest suite: 216 tests, 214 passed, 2 skipped
  - [x] nutricare:data-dictionary command + data-dictionary.md; erd.mmd; normalization.md; integrity-tests.md
  - [x] database/sql/nutricare_schema.sql and advanced_queries.sql (10 queries + transaction, sample output)
  - [x] 34 screenshots (1440×900) + CAPTIONS.md
  - [x] impeccable audit 17/20 (P1 dark red text contrast, P2 dialog focus return, P3 skip link: all fixed; detector 0); 375 px pass (13 pages, no overflow); keyboard pass; browser-use read-only pass (health worker); E2E 9/9 after fixes
  - [ ] graphify re-run, rubric ticked, commit

## Notes
- graphify CLI lives in the Store Python 3.13 (`py -3.13`), not a uv tool.
