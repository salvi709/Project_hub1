# ProjectFlow — Supabase Database Schema & RLS Guide

This directory holds PostgreSQL migrations for **ProjectFlow** (`salvi709/project_hub`), hardened for multi-user workspaces with strict Row Level Security (RLS).

> **Important**: Never edit or rewrite previously applied migrations. Always add a new timestamped `.sql` file for schema or policy changes.

---

## 1. Migration Sequence

Apply migrations in strict filename order:

1. `migrations/202611200001_initial_schema.sql` — Initial tables (`profiles`, `workspaces`, `workspace_members`, `projects`, `tasks`, `subtasks`).
2. `migrations/202611200002_rls_policies.sql` — Base RLS policies, membership helpers, and `handle_new_user()` signup bootstrap trigger.
3. `migrations/202612210001_schema_alignment.sql` — **Phase 1** non-destructive schema alignment:
   - Adds `public.projects.category` (`TEXT NOT NULL DEFAULT 'General'`).
   - Safely migrates `public.tasks.due_date` from `TIMESTAMPTZ` to `DATE` (UTC-deterministic).
   - Changes `public.profiles.theme_preference` column default from `'dark'` to `'light'` (existing rows untouched).
   - Adds `notes`, `note_links`, `attachments` (metadata only), `activity_logs` (append-only), and `workspace_invitations` (SHA-256 `token_hash` only).
   - Adds cross-workspace parent integrity triggers across `tasks`, `subtasks`, `notes`, `note_links`, and `attachments`.
   - Adds database-maintained `projects.progress_percent` triggers (`compute_project_progress` / `recalculate_project_progress`) matching the frontend formula identically.
   - Auto-syncs `tasks.completed_at` when status enters or leaves `'done'`.
4. `migrations/202612210002_rls_hardening.sql` — **Phase 1** RLS & governance hardening:
   - Enables RLS on all 11 public tables and revokes `anon` table privileges.
   - Revokes direct `SELECT` on `workspace_invitations.token_hash` from `authenticated` (use `list_workspace_invitations(workspace_id)` or explicit safe columns).
   - Adds role helpers: `is_workspace_owner`, `is_workspace_admin_or_owner`, `is_task_creator`, `is_note_author`.
   - Adds scoped RPCs: `get_workspace_member_profiles`, `list_workspace_invitations`, `accept_workspace_invitation`.
   - Fixes personal workspace deletion policy (`AND is_personal = FALSE`).
   - Adds `BEFORE UPDATE` immutability triggers protecting ownership, tenant (`workspace_id`), parent links, profile email, invitation payloads, and storage object paths.
   - Tightens DELETE rules for `projects`, `tasks`, `subtasks`, `notes`, `note_links`, and `attachments`.
   - Enforces append-only `activity_logs` (no `UPDATE` or `DELETE` policies).

---

## 2. Task Status Standardization & `on_hold` Compatibility

The database and frontend now share one standardized 5-stage task workflow:

```text
backlog → todo → in_progress → review → done
```

- **Legacy `completed` records**: Mapped automatically to `done` on `localStorage` load.
- **Legacy `on_hold` records**: Mapped to `backlog` **with `legacyStatus: 'on_hold'` preserved** so no context is silently lost. Cards and dialogs display a subtle `On Hold` tag until the user explicitly changes the task's status (which clears `legacyStatus` and transitions the task cleanly into the standard workflow).
- **Project statuses unchanged**: `public.projects.status` continues to support `'planning' | 'active' | 'on_hold' | 'completed' | 'archived'`.

---

## 3. Due-Date Migration Strategy (`TIMESTAMPTZ` → `DATE`)

Deadlines in ProjectFlow are calendar dates (`YYYY-MM-DD`). `202612210001_schema_alignment.sql` executes a guarded, idempotent conversion:

```sql
ALTER TABLE public.tasks
  ALTER COLUMN due_date TYPE DATE
  USING (due_date AT TIME ZONE 'UTC')::DATE;
```

**Why `AT TIME ZONE 'UTC'`**: It is deterministic regardless of PostgreSQL server/session timezone.

**Edge case**: If a legacy timestamp was saved late at night in a negative UTC offset (e.g., `2026-05-01T23:30:00-07:00` → `2026-05-02T06:30:00Z`), converting via UTC advances the date by 1 day. Inspect any pre-existing `TIMESTAMPTZ` rows in production before applying.

---

## 4. Single Source of Truth for Project Progress

Both PostgreSQL (`public.compute_project_progress`) and the frontend (`calculateProjectProgress` in `src/lib/statusMeta.ts`) share the exact same formula:

1. If `project.status = 'completed'` → `100`
2. Else if total tasks = `0` → `15` when `project.status = 'active'`, else `0`
3. Else → `ROUND(((done + review * 0.75 + in_progress * 0.4) / total) * 100)` clamped to `0..100`

---

## 5. Table Overview & Relationships

| Table | Purpose | Key Relationships |
|---|---|---|
| `profiles` | 1:1 user account metadata (`theme_preference` defaults to `'light'`) | `id → auth.users(id)` |
| `workspaces` | Tenant boundary (personal or shared team) | `owner_id → profiles(id)` |
| `workspace_members` | Role assignments (`owner`, `admin`, `member`, `viewer`) | `workspace_id → workspaces`, `user_id → profiles` |
| `projects` | Projects with `category` and DB-maintained `progress_percent` | `workspace_id → workspaces`, `owner_id → profiles` |
| `tasks` | Standardized 5-stage tasks with `DATE` `due_date` | `workspace_id → workspaces`, `project_id → projects` (`SET NULL`), `creator_id` / `assignee_id → profiles` |
| `subtasks` | Checklist items belonging to a task | `task_id → tasks` (`CASCADE`), `workspace_id → workspaces` |
| `notes` | Workspace/project documentation notes | `workspace_id → workspaces`, `project_id → projects` (`SET NULL`), `author_id → profiles` |
| `note_links` | Validated `http://` / `https://` external links | `note_id → notes` (`CASCADE`), `workspace_id → workspaces` |
| `attachments` | File metadata & Storage path only (no binary blobs) | `workspace_id → workspaces`, `note_id → notes` (`SET NULL`), `project_id → projects` (`SET NULL`), `uploader_id → profiles` |
| `activity_logs` | Append-only audit trail | `workspace_id → workspaces`, `actor_id → profiles` (`SET NULL`) |
| `workspace_invitations` | Pending/historical invites with SHA-256 `token_hash` only | `workspace_id → workspaces`, `invited_by` / `accepted_by → profiles` |

---

## 6. RLS Role Permission Matrix

> Anonymous (`anon`) has **no** table privileges on any table.

| Table / Action | Owner | Admin | Member | Viewer |
|---|---|---|---|---|
| `profiles` (SELECT own / UPDATE own) | Own only | Own only | Own only | Own only |
| `get_workspace_member_profiles` RPC (no email/timezone) | Yes | Yes | Yes | Yes |
| `workspaces` (SELECT / UPDATE / DELETE non-personal) | S / U / D | S | S | S |
| `workspace_members` (SELECT / INSERT / UPDATE / DELETE) | All (cannot remove/demote owner) | Non-owner, non-self | SELECT + leave self | SELECT + leave self |
| `projects` (SELECT / INSERT / UPDATE / DELETE) | S / I / U / D | S / I / U / D | S / I / U | S |
| `tasks` (SELECT / INSERT / UPDATE / DELETE) | S / I / U / D | S / I / U / D | S / I / U / Own created | S |
| `subtasks` (SELECT / INSERT / UPDATE / DELETE) | S / I / U / D | S / I / U / D | S / I / U / Parent creator | S |
| `notes` (SELECT / INSERT / UPDATE / DELETE) | S / I / U / D | S / I / U / D | S / I / U / Own authored | S |
| `note_links` (SELECT / INSERT / UPDATE / DELETE) | S / I / U / D | S / I / U / D | S / I / U / Parent author | S |
| `attachments` (SELECT / INSERT / UPDATE / DELETE) | S / I / U / D | S / I / U / D | S / I / Own U / Own D | S |
| `activity_logs` (SELECT / INSERT / UPDATE / DELETE) | S / I (append-only) | S / I | S / I | S |
| `workspace_invitations` (no `token_hash` SELECT) | S / I / U / D | S / I / U / D | No | No |

### Invitation Token Flow (When Phase 3 UI Is Built)

1. Generate a cryptographically random raw token (≥ 32 bytes) on the server/Edge Function.
2. Hash with SHA-256 hex digest and store **only** `token_hash` in `public.workspace_invitations`.
3. Send the raw token via email link to the invitee.
4. Invitee authenticates with matching email and calls `supabase.rpc('accept_workspace_invitation', { p_token })`.
5. Note: `workspace_invitations` excludes `token_hash` from direct client `SELECT` grants; call `supabase.rpc('list_workspace_invitations', { target_workspace_id })` instead of `.select('*')`.

---

## 7. Future Storage Bucket Setup (Phase 4+ — Not Active Yet)

File uploads are **not** enabled in Phase 1. When implementing uploads later:

1. Create a **private** bucket named `workspace-attachments` in **Supabase Dashboard → Storage**.
2. Store objects at `<workspace_id>/<entity_id>/<uuid>-<filename>`.
3. Uncomment and apply the reference Storage policies in Section 9 of `migrations/202612210002_rls_hardening.sql`.

---

## 8. Applying Migrations & Regenerating Types

### Via Supabase CLI (Recommended)

```bash
supabase login
supabase link --project-ref <your-project-ref>

# Review pending migrations (dry run / diff check)
supabase db push --dry-run

# Apply migrations to your linked project
supabase db push

# Regenerate strict TypeScript database types
supabase gen types typescript --project-id <your-project-ref> > src/types/database.ts
```

### Via Supabase Dashboard SQL Editor

1. Open **SQL Editor** in your Supabase project.
2. Paste and execute each migration file in exact timestamp order (`202611200001` → `202611200002` → `202612210001` → `202612210002`).
3. Verify under **Table Editor** / **Database → Policies** that all 11 tables show **RLS enabled**.
4. Confirm `pgcrypto` is enabled under **Database → Extensions**.
5. Confirm Auth **Email** (and optional **GitHub OAuth**) providers and `/auth/callback` Redirect URLs are configured under **Authentication**.
