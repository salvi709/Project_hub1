# ProjectFlow (ProjectHub Upgrade — Phase 1)

ProjectFlow is a modern, light-only project management and productivity workspace built on the existing ProjectHub codebase (`salvi709/project_hub`). It uses the **Fresh Lavender (Light Only)** design system and is being incrementally upgraded into a full-stack Supabase-backed platform.

---

## Current Status — Phase 1 (Supabase Schema Alignment & RLS Hardening)

- **Schema Alignment Migrations** (`supabase/migrations/202612210001_schema_alignment.sql`): Adds `projects.category`, converts `tasks.due_date` safely from `TIMESTAMPTZ` to `DATE` (UTC), defaults `profiles.theme_preference` to `'light'`, introduces `notes`, `note_links`, `attachments` (metadata only), `activity_logs` (append-only), and `workspace_invitations` (hashed tokens only), enforces cross-workspace parent integrity, and maintains `projects.progress_percent` via triggers.
- **RLS & Role Governance Hardening** (`supabase/migrations/202612210002_rls_hardening.sql`): Enables RLS on all 11 tables, revokes `anon` privileges, hides `token_hash` from client SELECT grants, adds scoped collaborator profile sharing (`get_workspace_member_profiles` RPC keeping email/timezone private), fixes personal workspace deletion (`is_personal = FALSE`), adds column immutability triggers, tightens DELETE rules, and protects invitation acceptance via SHA-256 verification RPC.
- **Task Status Standardization**: Frontend and database now share `backlog → todo → in_progress → review → done`. Legacy `completed` records migrate to `done`, while legacy `on_hold` records migrate to `backlog` with `legacyStatus: 'on_hold'` preserved until explicitly moved.
- **Typed Supabase Client**: Full `Database` TypeScript schema in `src/types/database.ts` wired into `SupabaseClient<Database>`.
- **Phase 0 Foundation (Preserved)**: Strict TypeScript, ESLint flat config, React `ErrorBoundary`, PKCE auth hardening, explicit `VITE_ENABLE_DEMO_MODE`, notification preference wiring, HTTP/HTTPS URL validation, and safe `localStorage` handling.
- **Code Quality Tooling**: ESLint flat config (`eslint.config.js`), dead code removal (`src/utils/formatters.ts`), and unused dependency cleanup. Package manager: **Bun** (`bun.lock`).
- **Key Notes**: Workspace data currently still runs on `localStorage` (`WorkspaceContext`); TanStack Query and live PostgreSQL CRUD are scheduled for Phase 2. See [`supabase/README.md`](supabase/README.md) for the complete schema, migration strategy, and RLS role permission matrix.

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
- **Completed Phases**: Phase 0 (Foundation & Security), Phase 1 (Supabase Schema Alignment, Task Status Standardization & RLS Hardening).
- **Planned in Subsequent Phases**: TanStack Query & live PostgreSQL CRUD (Phase 2), Team/RBAC collaboration UI (Phase 3), live Storage & GitHub API integration (Phase 4), and Playwright/Docker/GitHub Actions CI (Phase 5).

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

## Supabase Database & Auth Configuration

See [`supabase/README.md`](supabase/README.md) for full migration steps, role permission matrix, and type regeneration instructions.

1. Apply all 4 migrations in `supabase/migrations/` in timestamp order (`202611200001` → `202611200002` → `202612210001` → `202612210002`).
2. Under **Authentication → Providers**, enable **Email** and optionally **GitHub** OAuth.
3. Under **Authentication → URL Configuration**, set Site URL and add `<YOUR_APP_URL>/auth/callback` to Redirect URLs.
4. Set `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` in your environment.
