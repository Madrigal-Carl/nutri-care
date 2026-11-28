# 00 · Setup (Claude Code does this; Phase 0 of PROMPT.md)

The user has only a fresh Laravel React starter kit project and this `docs/nutricare/` folder. **You (Claude Code) do the entire setup yourself** with your terminal tool. Ask the user only when something truly needs them: a password, a GUI click, a restart, or a download you can't do.

Track progress in `docs/nutricare/progress.md` (create it now). After every step, tick it off there, so you can pick up exactly where you stopped after the restart in step 0.6.

## 0.1 Check the tools you need

The user already runs Laravel projects, so don't check PHP, Composer or Node versions. Only make sure these two exist:

```bash
mysql --version
uv --version
```

- **`mysql` not found:** Laragon's MySQL isn't on PATH. Ask the user to start Claude Code from **Laragon → Terminal**, or give you the path to `mysql.exe`. Also check MySQL is running (Laragon → Start All).
- **`uv` not found:** install it (it's needed for graphify and browser-use).
  - Windows: `powershell -ExecutionPolicy ByPass -c "irm https://astral.sh/uv/install.ps1 | iex"`
  - macOS/Linux: `curl -LsSf https://astral.sh/uv/install.sh | sh`

## 0.2 Git baseline

```bash
git status || git init
git add -A && git commit -m "Starter kit baseline + NutriCare kit" || true
```

## 0.3 Databases and .env

```bash
mysql -u root -e "CREATE DATABASE IF NOT EXISTS nutri_care CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci; CREATE DATABASE IF NOT EXISTS nutri_care_test CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;"
```

(Laragon root has no password. If it asks for one, ask the user.)

- Update `.env`: `DB_CONNECTION=mysql`, `DB_HOST=127.0.0.1`, `DB_PORT=3306`, `DB_DATABASE=nutri_care`, `DB_USERNAME=root`, `DB_PASSWORD=`.
- Remove or comment out the SQLite default. Set `APP_NAME=NutriCare`, `APP_URL=http://nutri-care.test` (Laragon) or `http://127.0.0.1:8000`, and `MAIL_MAILER=log` (invite emails, including the setup link, then appear in `storage/logs/laravel.log`. Mailpit works too if the user has it).
- Point the test environment at MySQL: in `phpunit.xml` set `DB_CONNECTION=mysql` and `DB_DATABASE=nutri_care_test`, and remove the SQLite `:memory:` lines.
- Run `composer install`, `npm install`, `php artisan key:generate` (if APP_KEY is empty) and `php artisan migrate` to prove the connection works.

## 0.3b Check what's already installed (do this before 0.4 and 0.5)

The user may already have some of these tools installed globally. **Check first, and only install what's missing.** A global install counts: use it, and don't install a second project copy.

```bash
claude mcp list                 # look for: shadcn, playwright
claude plugin list              # look for: superpowers, ponytail (skip if this command doesn't exist)
ls ~/.claude/skills             # global skills: impeccable, design-taste-frontend / taste, browser-use, graphify
ls .claude/skills 2>/dev/null   # project skills
graphify --version              # graphify CLI
uv tool list                    # look for graphifyy, browser-use
```

On Windows, `~/.claude` is `%USERPROFILE%\.claude`. Also check whether the skills and plugins are already in your own available-skills list in this session; if they are, they're installed.

Write a small table in `progress.md` (tool → already installed globally / installed now / failed), then do 0.4 and 0.5 **only for the tools marked missing**. If everything is already installed and loaded, skip the restart in 0.6 and go straight to 0.7.

## 0.4 MCP servers (terminal commands, project scope)

```bash
npx -y shadcn@latest mcp init --client claude
claude mcp add --scope project playwright -- npx @playwright/mcp@latest
npm i -D @playwright/test
npx playwright install chromium
```

These write `.mcp.json` in the project root. Keep it committed.

## 0.5 Skills and plugins

**Skills** (terminal; install into this project's `.claude/skills`; answer **Claude Code** if asked for the agent):

```bash
npx -y skills add pbakaus/impeccable --skill impeccable --agent claude-code -y
npx -y skills add Leonxlnx/taste-skill --skill design-taste-frontend --agent claude-code -y
npx -y skills add https://github.com/browser-use/browser-use --skill browser-use --agent claude-code -y
uv tool install graphifyy
graphify install --project
```

(If `--project` isn't accepted by your graphify version, run `graphify install`.)

**Plugins.** Try the CLI first:

```bash
claude plugin install superpowers@claude-plugins-official
claude plugin marketplace add DietrichGebert/ponytail
claude plugin install ponytail@ponytail
```

If `superpowers@claude-plugins-official` isn't found, use:

```bash
claude plugin marketplace add obra/superpowers-marketplace
claude plugin install superpowers@superpowers-marketplace
```

If the `claude plugin` CLI isn't available in this version, ask the user to type these slash commands at the prompt instead (you can't type them yourself):

```
/plugin install superpowers@claude-plugins-official
/plugin marketplace add DietrichGebert/ponytail
/plugin install ponytail@ponytail
```

If any single skill or plugin fails after one retry, note it in `progress.md` and continue without it. Don't block the build on a tool.

Commit: `git add -A && git commit -m "Tooling: MCP servers and skills"`.

## 0.6 Restart (the one thing only the user can do)

Only needed if you installed something new in 0.4 or 0.5. New MCP servers and plugins load only when Claude Code starts. Write in `progress.md`: "Next: 0.7 verify tooling". Then tell the user, in one short message:

> Setup is installed. Please restart me so the new tools load: type `/exit`, run `claude` again in this folder, then type **continue**.

Stop and wait.

## 0.7 Verify (after the restart, when the user says "continue")

1. Read `docs/nutricare/progress.md` to see where you are.
2. Check the MCP tools are available: shadcn (component registry) and playwright (browser). Check the skills and plugins are listed: superpowers, ponytail, impeccable, design-taste-frontend, browser-use, graphify. Record anything missing in `progress.md` and carry on.
3. Run `/graphify .` (or the graphify skill) once to map the starter kit.
4. Use superpowers' **writing-plans** to write `docs/nutricare/plan.md`. Show the user the phase list in a few lines, then start Phase 1 unless they object.

## Composer packages

The only extra Composer package is **spatie/laravel-permission**. It's installed at the start of Phase 1 (not here), because its migration and the role seeders belong to the database phase.

## Demo accounts (create them in Phase 1 seeders; local only)

| Role | Email | Password |
|---|---|---|
| Administrator | `admin@nutricare.test` | `password` |
| Health worker (San Isidro) | `maria@nutricare.test` | `password` |
| Health worker (Santa Cruz) | `grace@nutricare.test` | `password` |
| Inactive health worker | `teresa@nutricare.test` | `password` (login is blocked) |

## Running the app (tell the user at the end)

```bash
composer run dev
```

Then open `http://nutri-care.test` (Laragon) or `http://127.0.0.1:8000`.
