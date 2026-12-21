# ProjectFlow (ProjectHub Upgrade — Phase 0)

ProjectFlow is a modern, light-only project management and productivity workspace built on the existing ProjectHub codebase (`salvi709/project_hub`). It uses the **Fresh Lavender (Light Only)** design system and is being incrementally upgraded into a full-stack Supabase-backed platform.

---

## Current Status — Phase 0 (Foundation, Code Quality & Security)

Phase 0 hardens the existing React SPA without altering its layout or data model:

- **Strict TypeScript Foundation**: `strict`, `noUnusedLocals`, `noUnusedParameters`, and `noFallthroughCasesInSwitch` enabled (`allowJs: false`).
- **Code Quality Tooling**: ESLint flat config (`eslint.config.js`), dead code removal (`src/utils/formatters.ts`), and unused dependency cleanup. Package manager: **Bun** (`bun.lock`).
- **Error Handling**: Reusable React `ErrorBoundary` wrapping both the application root and individual workspace routes inside `AppShell`, with chunk-load detection and retry/reset recovery.
- **Authentication Hardening**:
  - Explicit preview/demo mode flag (`VITE_ENABLE_DEMO_MODE`). Local `vite` dev allows demo preview unless explicitly disabled; **production builds fail closed** when Supabase is unconfigured.
  - Explicit `flowType: 'pkce'` on the lazy-loaded Supabase client (`src/lib/supabase.ts`).
  - PKCE code exchange, OAuth query/hash error handling, and StrictMode-safe execution in `/auth/callback`.
  - Safe internal redirect-back (`location.state.from`) in `AuthForm`.
  - Client-side guard rejecting accidentally exposed `service_role` JWTs in `VITE_SUPABASE_ANON_KEY`.
- **Bug Fixes**:
  - Shared `useNotificationPrefs` hook wires Settings notification switches (`dueReminders`, `milestoneAlerts`, `weeklyDigest`) directly into `NotificationsPopover` with live same-tab and cross-tab updates.
  - Strict `http:` / `https:` URL validation for note resource links on both input and render (`src/lib/url.ts`).
  - Safe `localStorage` / `sessionStorage` helpers (`src/lib/storage.ts`) with corruption detection and quota-exceeded user feedback.

---

## Technology Stack

- **UI Framework**: React 19, TypeScript 7, React Router 7
- **Build Tool**: Vite 8 (`vite-plugin-pwa` for static shell caching & install prompt)
- **Styling**: Tailwind CSS v4 + Fresh Lavender light-only CSS tokens (`src/styles/tokens.css`)
- **Components & Motion**: Radix UI primitives, Lucide icons, Motion
- **Auth & Prepared DB SDK**: `@supabase/supabase-js` (lazy-loaded)
- **Package Manager**: Bun (`bun.lock`)

---

## Feature Implementation State

- **Local Workspace (`localStorage`)**: Overview dashboard, Projects, Tasks/Subtasks (Kanban & List), Calendar, Notes & Resources (filename-only attachments), Analytics (derived from tasks/projects; time tracking is an empty state), Global Search (`⌘K` / `Ctrl+K`), and Notifications Popover.
- **Prepared / Unverified Live**: Supabase Email/Password Auth, GitHub OAuth, and `public.profiles` editing.
- **Sample Preview Data**: GitHub repositories, commits, and PR stats (`src/features/github/sampleRepos.ts`).
- **Planned in Subsequent Phases**: Supabase migration alignment & RLS hardening (Phase 1), TanStack Query & live PostgreSQL CRUD (Phase 2), Team/RBAC collaboration (Phase 3), live Storage & GitHub API integration (Phase 4), and Playwright/Docker/GitHub Actions CI (Phase 5).

---

## Local Setup

1. **Install dependencies**:
   ```bash
   bun install
   ```

2. **Configure environment variables**:
   ```bash
   cp .env.example .env
   ```
   Variables:
   - `VITE_SUPABASE_URL` — Supabase project URL.
   - `VITE_SUPABASE_ANON_KEY` — Public anon key (**never** use `SUPABASE_SERVICE_ROLE_KEY`).
   - `VITE_ENABLE_DEMO_MODE` — Optional (`"true"` enables demo preview in production builds; `"false"` disables demo preview even during local dev).
   - `APP_URL` — Optional public app URL.

3. **Run development server**:
   ```bash
   bun run dev
   ```
   Serves on `http://localhost:3000`.

4. **Typecheck, lint & build**:
   ```bash
   bun run typecheck
   bun run lint
   bun run build
   ```

---

## Supabase Auth Configuration (When Ready for Live Auth)

1. Apply migrations in `supabase/migrations/` (`202611200001_initial_schema.sql`, `202611200002_rls_policies.sql`). *(Note: Phase 1 will add alignment migrations for task statuses, project categories, notes, activity logs, and hardened RLS policies.)*
2. Under **Authentication → Providers**, enable **Email** and optionally **GitHub** OAuth.
3. Under **Authentication → URL Configuration**, set Site URL and add `<YOUR_APP_URL>/auth/callback` to Redirect URLs.
4. Set `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` in your environment.
