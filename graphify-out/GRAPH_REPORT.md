# Graph Report - nutri-care  (2026-11-28)

## Corpus Check
- 171 files · ~90,671 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 22 file(s) not represented in the graph (top: (none) 17, .example 1, .neon 1)

## Summary
- 805 nodes · 1696 edges · 78 communities (35 shown, 43 thin omitted)
- Extraction: 100% EXTRACTED · 0% INFERRED · 0% AMBIGUOUS · INFERRED: 5 edges (avg confidence: 0.85)
- Token cost: 0 input · 0 output

## Community Hubs (Navigation)
- Settings Pages & Forms
- Validation Rules & Controllers
- Sidebar Navigation
- App Shell Layout
- Auth Card Layout
- App Bootstrap & Theming
- NPM Dependencies
- Navigation Menu UI
- CI Workflow
- Platform Optional Deps
- Core Migrations
- Dropdown Menu UI
- Variant UI Primitives
- shadcn Config
- Header & Mobile Sheet
- TypeScript Config
- User Model & Auth Config
- Composer Scripts
- Service Providers
- Composer Metadata
- Composer Dev Deps
- Dependabot
- User Menu & Mobile Hook
- NPM Dev Deps
- Avatar & Initials
- Fortify Provider Closures
- App Bootstrap Middleware
- Vite Build
- Composer Runtime Deps
- User Factory
- Pest Base
- Security Settings Tests
- Current URL Hook
- Auth Types
- Composer Plugins Config
- MCP Servers
- NPM Scripts
- Appearance Middleware
- App Defaults
- Collapsible UI
- Password Reset Action
- Inertia Shared Props
- PSR-4 Autoload
- Composer Extra
- Database Seeder
- Clipboard Hook
- pnpm Workspace
- Isolated: @radix-ui/react-avatar@^1.1.3
- Isolated: @radix-ui/react-label@^2.1.2
- Isolated: @radix-ui/react-navigation-menu@^1.2.5
- Isolated: @radix-ui/react-separator@^1.1.2
- Isolated: @radix-ui/react-toggle@^1.1.2
- Isolated: @radix-ui/react-toggle-group@^1.1.2
- Isolated: @radix-ui/react-tooltip@^1.1.8
- Isolated: react-dom@^19.2.0
- Isolated: tailwind-merge@^3.0.1
- Isolated: tw-animate-css@^1.4.0
- Isolated: @types/react@^19.2.0
- Isolated: typescript@^5.7.2

## God Nodes (most connected - your core abstractions)
1. `cn()` - 123 edges
2. `react` - 42 edges
3. `@inertiajs/react` - 30 edges
4. `AppHeader()` - 30 edges
5. `Button()` - 23 edges
6. `lucide-react` - 21 edges
7. `User` - 19 edges
8. `DeleteUser()` - 15 edges
9. `SidebarMenuButton()` - 15 edges
10. `AppSidebar()` - 14 edges

## Surprising Connections (you probably didn't know these)
- `BreadcrumbEllipsis()` --calls--> `cn()`  [EXTRACTED]
  resources/js/components/ui/breadcrumb.tsx → resources/js/lib/utils.ts
- `CardFooter()` --calls--> `cn()`  [EXTRACTED]
  resources/js/components/ui/card.tsx → resources/js/lib/utils.ts
- `DialogHeader()` --calls--> `cn()`  [EXTRACTED]
  resources/js/components/ui/dialog.tsx → resources/js/lib/utils.ts
- `DropdownMenuCheckboxItem()` --calls--> `cn()`  [EXTRACTED]
  resources/js/components/ui/dropdown-menu.tsx → resources/js/lib/utils.ts
- `DropdownMenuRadioItem()` --calls--> `cn()`  [EXTRACTED]
  resources/js/components/ui/dropdown-menu.tsx → resources/js/lib/utils.ts

## Import Cycles
- None detected.

## Communities (78 total, 43 thin omitted)

### Community 0 - "Settings Pages & Forms"
Cohesion: 0.08
Nodes (39): @inertiajs/react, lucide-react, react, DeleteUser(), Heading(), InputError(), PasswordInput(), Props (+31 more)

### Community 1 - "Validation Rules & Controllers"
Cohesion: 0.07
Nodes (9): PasswordValidationRules, ProfileValidationRules, Controller, ProfileController, SecurityController, PasswordUpdateRequest, ProfileDeleteRequest, ProfileUpdateRequest (+1 more)

### Community 2 - "Sidebar Navigation"
Cohesion: 0.14
Nodes (29): AppSidebar(), footerNavItems, mainNavItems, NavFooter(), NavMain(), Separator(), SheetDescription(), Sidebar() (+21 more)

### Community 3 - "App Shell Layout"
Cohesion: 0.14
Nodes (22): AppContent(), Props, AppShell(), Props, AppSidebarHeader(), Breadcrumbs(), Breadcrumb(), BreadcrumbEllipsis() (+14 more)

### Community 4 - "Auth Card Layout"
Cohesion: 0.12
Nodes (16): AppLogo(), AppLogoIcon(), Card(), CardContent(), CardDescription(), CardFooter(), CardHeader(), CardTitle() (+8 more)

### Community 5 - "App Bootstrap & Theming"
Cohesion: 0.14
Nodes (23): sonner@^2.0.0, sonner, withApp(), AppearanceToggleTab(), Toaster(), TooltipProvider(), Appearance, applyTheme() (+15 more)

### Community 6 - "NPM Dependencies"
Cohesion: 0.08
Nodes (24): dependencies, clsx@^2.1.1, concurrently@^10.0.3, @inertiajs/react@^3.0.0, lucide-react@^0.475.0, @radix-ui/react-checkbox@^1.1.4, @radix-ui/react-dialog@^1.1.6, @radix-ui/react-dropdown-menu@^2.1.6 (+16 more)

### Community 7 - "Navigation Menu UI"
Cohesion: 0.16
Nodes (18): NavigationMenu(), NavigationMenuContent(), NavigationMenuIndicator(), NavigationMenuItem(), NavigationMenuLink(), NavigationMenuList(), NavigationMenuTrigger(), navigationMenuTriggerStyle (+10 more)

### Community 8 - "CI Workflow"
Cohesion: 0.10
Nodes (20): runs-on, steps, jobs, ci, name, on, pull_request, push (+12 more)

### Community 9 - "Platform Optional Deps"
Cohesion: 0.13
Nodes (20): optionalDependencies, @laravel/multiplex@^0.4.1, lightningcss-linux-x64-gnu@^1.29.1, lightningcss-win32-x64-msvc@^1.29.1, @rollup/rollup-linux-x64-gnu@4.9.5, @rollup/rollup-win32-x64-msvc@4.9.5, @tailwindcss/oxide-linux-x64-gnu@^4.0.1, @tailwindcss/oxide-win32-x64-msvc@^4.0.1 (+12 more)

### Community 10 - "Core Migrations"
Cohesion: 0.16
Nodes (8): {closure#1}(), {closure#2}(), {closure#3}(), {closure#1}(), {closure#2}(), {closure#1}(), {closure#2}(), {closure#3}()

### Community 11 - "Dropdown Menu UI"
Cohesion: 0.15
Nodes (13): DropdownMenuCheckboxItem(), DropdownMenuGroup(), DropdownMenuItem(), DropdownMenuLabel(), DropdownMenuRadioItem(), DropdownMenuSeparator(), DropdownMenuShortcut(), DropdownMenuSubContent() (+5 more)

### Community 12 - "Variant UI Primitives"
Cohesion: 0.18
Nodes (14): class-variance-authority@^0.7.1, class-variance-authority, AlertError(), Alert(), AlertDescription(), AlertTitle(), alertVariants, Badge() (+6 more)

### Community 13 - "shadcn Config"
Cohesion: 0.11
Nodes (17): aliases, components, hooks, lib, ui, utils, iconLibrary, rsc (+9 more)

### Community 14 - "Header & Mobile Sheet"
Cohesion: 0.23
Nodes (14): AppHeader(), mainNavItems, Props, rightNavItems, Sheet(), SheetContent(), SheetHeader(), SheetOverlay() (+6 more)

### Community 15 - "TypeScript Config"
Cohesion: 0.12
Nodes (15): compilerOptions, allowJs, esModuleInterop, forceConsistentCasingInFileNames, isolatedModules, jsx, module, moduleResolution (+7 more)

### Community 17 - "Composer Scripts"
Cohesion: 0.15
Nodes (13): scripts, ci:check, dev, lint, lint:check, post-autoload-dump, post-create-project-cmd, post-root-package-install (+5 more)

### Community 19 - "Composer Metadata"
Cohesion: 0.17
Nodes (11): autoload-dev, psr-4, description, keywords, license, minimum-stability, name, prefer-stable (+3 more)

### Community 20 - "Composer Dev Deps"
Cohesion: 0.17
Nodes (12): require-dev, fakerphp/faker, larastan/larastan, laravel/boost, laravel/pail, laravel/pao, laravel/pint, laravel/sail (+4 more)

### Community 21 - "Dependabot"
Cohesion: 0.17
Nodes (11): default-days, patterns, github-actions, interval, updates, cooldown, directory, groups (+3 more)

### Community 23 - "User Menu & Mobile Hook"
Cohesion: 0.30
Nodes (10): NavUser(), DropdownMenu(), DropdownMenuContent(), DropdownMenuTrigger(), SidebarRail(), useSidebar(), getServerSnapshot(), isSmallerThanBreakpoint() (+2 more)

### Community 24 - "NPM Dev Deps"
Cohesion: 0.18
Nodes (11): devDependencies, @laravel/vite-plugin-wayfinder@^0.1.3, oxc-transform-react@^0.156.0, @playwright/test@^1.65.1, @types/node@^22.13.5, vite-plus@1.8.0, @laravel/vite-plugin-wayfinder, oxc-transform-react (+3 more)

### Community 26 - "Avatar & Initials"
Cohesion: 0.40
Nodes (7): Avatar(), AvatarFallback(), AvatarImage(), UserInfo(), getInitial(), GetInitialsFn, useInitials()

### Community 27 - "Fortify Provider Closures"
Cohesion: 0.36
Nodes (5): {closure#1}(), {closure#2}(), {closure#3}(), {closure#4}(), {closure#5}()

### Community 28 - "App Bootstrap Middleware"
Cohesion: 0.28
Nodes (3): {closure#1}(), {closure#2}(), {closure#3}()

### Community 29 - "Vite Build"
Cohesion: 0.22
Nodes (8): @inertiajs/vite@^3.0.0, laravel-vite-plugin@^3.0.0, @tailwindcss/vite@^4.1.11, @vitejs/plugin-react@^6.2.0, @inertiajs/vite, laravel-vite-plugin, @tailwindcss/vite, @vitejs/plugin-react

### Community 30 - "Composer Runtime Deps"
Cohesion: 0.25
Nodes (8): require, inertiajs/inertia-laravel, laravel/chisel, laravel/fortify, laravel/framework, laravel/tinker, laravel/wayfinder, php

### Community 35 - "Current URL Hook"
Cohesion: 0.32
Nodes (7): IsCurrentOrParentUrlFn, IsCurrentUrlFn, useCurrentUrl(), UseCurrentUrlReturn, WhenCurrentUrlFn, SettingsLayout(), toUrl()

### Community 36 - "Auth Types"
Cohesion: 0.29
Nodes (6): Auth, User, @inertiajs/core, InertiaConfig, react, InputHTMLAttributes

### Community 38 - "Composer Plugins Config"
Cohesion: 0.29
Nodes (7): pestphp/pest-plugin, php-http/discovery, config, allow-plugins, optimize-autoloader, preferred-install, sort-packages

### Community 40 - "MCP Servers"
Cohesion: 0.33
Nodes (6): npx, php, laravel-boost, playwright, shadcn, @playwright/mcp

### Community 41 - "NPM Scripts"
Cohesion: 0.29
Nodes (7): scripts, build, build:ssr, check, check:fix, dev, types:check

### Community 47 - "PSR-4 Autoload"
Cohesion: 0.40
Nodes (5): autoload, psr-4, App\\, Database\\Factories\\, Database\\Seeders\\

### Community 48 - "Composer Extra"
Cohesion: 0.40
Nodes (5): extra, laravel, post-create-project, dont-discover, installer

### Community 52 - "Clipboard Hook"
Cohesion: 0.40
Nodes (3): CopiedValue, CopyFn, UseClipboardReturn

## Knowledge Gaps
- **2 isolated node(s):** `php`, `@playwright/mcp`
  These have ≤1 connection - possible missing edges. (Counts symbols only; 272 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **43 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `cn()` connect `Navigation Menu UI` to `Settings Pages & Forms`, `Sidebar Navigation`, `App Shell Layout`, `Auth Card Layout`, `App Bootstrap & Theming`, `Current URL Hook`, `Dropdown Menu UI`, `Variant UI Primitives`, `Header & Mobile Sheet`, `User Menu & Mobile Hook`, `Avatar & Initials`?**
  _High betweenness centrality (0.067) - this node is a cross-community bridge._
- **What connects `php`, `@playwright/mcp` to the rest of the system?**
  _2 weakly-connected nodes found - possible missing edges._
- **Should `Settings Pages & Forms` be split into smaller, more focused modules?**
  _Cohesion score 0.08225108225108226 - nodes in this community are weakly interconnected._
- **Why does `react` connect `Settings Pages & Forms` to `Sidebar Navigation`, `App Shell Layout`, `Auth Card Layout`, `App Bootstrap & Theming`, `NPM Dependencies`, `Navigation Menu UI`, `Platform Optional Deps`, `Dropdown Menu UI`, `Variant UI Primitives`, `Header & Mobile Sheet`, `Clipboard Hook`, `User Menu & Mobile Hook`, `Avatar & Initials`?**
  _High betweenness centrality (0.058) - this node is a cross-community bridge._
- **Should `Validation Rules & Controllers` be split into smaller, more focused modules?**
  _Cohesion score 0.07180851063829788 - nodes in this community are weakly interconnected._
- **Why does `@inertiajs/react` connect `Settings Pages & Forms` to `Sidebar Navigation`, `App Shell Layout`, `Auth Card Layout`, `App Bootstrap & Theming`, `NPM Dependencies`, `Current URL Hook`, `Platform Optional Deps`, `Dropdown Menu UI`, `Header & Mobile Sheet`, `User Menu & Mobile Hook`?**
  _High betweenness centrality (0.043) - this node is a cross-community bridge._
- **Should `Sidebar Navigation` be split into smaller, more focused modules?**
  _Cohesion score 0.13903743315508021 - nodes in this community are weakly interconnected._