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
- [ ] 0.6 restart
- [ ] 0.7 verify tooling, graphify, plan.md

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

Next: 0.6 restart, then 0.7 verify tooling.
