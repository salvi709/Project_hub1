-- ProjectFlow Phase 1: Schema Alignment & Collaboration Foundations
-- Date: 2026-12-21
--
-- Non-destructive, idempotent migration layered on top of:
--   202611200001_initial_schema.sql
--   202611200002_rls_policies.sql
--
-- NEVER edit previously applied migrations. All changes here preserve existing
-- records, relationships, and workspace data.

-- Ensure pgcrypto is available (used for UUIDs and invitation token hashing).
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- ============================================================================
-- 1. Projects: Add category column aligned with frontend model
-- ============================================================================
ALTER TABLE public.projects
  ADD COLUMN IF NOT EXISTS category TEXT NOT NULL DEFAULT 'General';

CREATE INDEX IF NOT EXISTS idx_projects_category
  ON public.projects(category);

COMMENT ON COLUMN public.projects.category IS
  'Display and filtering category (e.g. Product, Engineering, Design System, General).';

-- ============================================================================
-- 2. Tasks: Date-only due_date conversion & workflow standardization notes
-- ============================================================================
-- Conversion strategy (TIMESTAMPTZ -> DATE):
--   Frontend treats deadlines strictly as date-only calendar values (YYYY-MM-DD).
--   We convert existing TIMESTAMPTZ values deterministically using AT TIME ZONE 'UTC'
--   so results never depend on the PostgreSQL server session timezone.
--
--   Edge case note: If a legacy row was inserted at e.g. 2026-05-01T23:30:00-07:00
--   (which is 2026-05-02T06:30:00Z), converting via UTC shifts the calendar day to
--   2026-05-02. Verify any legacy TIMESTAMPTZ rows before running in production.
DO $$
BEGIN
  IF EXISTS (
    SELECT 1
    FROM information_schema.columns
    WHERE table_schema = 'public'
      AND table_name = 'tasks'
      AND column_name = 'due_date'
      AND data_type = 'timestamp with time zone'
  ) THEN
    ALTER TABLE public.tasks
      ALTER COLUMN due_date TYPE DATE
      USING (due_date AT TIME ZONE 'UTC')::DATE;
  END IF;
END;
$$;

-- Task workflow standardization:
--   Standard workflow: backlog -> todo -> in_progress -> review -> done
--   The initial schema already defines:
--     CHECK (status IN ('backlog', 'todo', 'in_progress', 'review', 'done'))
--   Legacy frontend 'completed' records map to 'done'.
--   Legacy frontend 'on_hold' records are NOT dropped or hidden; the client
--   maps them to 'backlog' while preserving `legacyStatus: 'on_hold'` metadata
--   in localStorage until a user explicitly moves the task into the standard workflow.
--   (Note: public.projects.status retains 'on_hold' and 'completed' unchanged.)
COMMENT ON COLUMN public.tasks.status IS
  'Standardized workflow status: backlog, todo, in_progress, review, done.';

COMMENT ON COLUMN public.tasks.due_date IS
  'Date-only deadline (YYYY-MM-DD) stored as PostgreSQL DATE to prevent timezone shifts.';

CREATE INDEX IF NOT EXISTS idx_tasks_workspace_status
  ON public.tasks(workspace_id, status);

CREATE INDEX IF NOT EXISTS idx_tasks_workspace_due_date
  ON public.tasks(workspace_id, due_date);

-- Automatically maintain tasks.completed_at when status enters or leaves 'done'
CREATE OR REPLACE FUNCTION public.sync_task_completed_at()
RETURNS TRIGGER
LANGUAGE plpgsql
SET search_path = public
AS $$
BEGIN
  IF NEW.status = 'done' AND (TG_OP = 'INSERT' OR OLD.status IS DISTINCT FROM 'done') THEN
    NEW.completed_at := COALESCE(NEW.completed_at, NOW());
  ELSIF NEW.status <> 'done' AND TG_OP = 'UPDATE' AND OLD.status = 'done' THEN
    NEW.completed_at := NULL;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_tasks_sync_completed_at ON public.tasks;
CREATE TRIGGER trg_tasks_sync_completed_at
  BEFORE INSERT OR UPDATE OF status ON public.tasks
  FOR EACH ROW
  EXECUTE FUNCTION public.sync_task_completed_at();

-- ============================================================================
-- 3. Profiles: Align default theme_preference with Fresh Lavender light theme
-- ============================================================================
-- Only updates the column default for newly created profiles. Existing rows
-- are intentionally left unchanged.
ALTER TABLE public.profiles
  ALTER COLUMN theme_preference SET DEFAULT 'light';

COMMENT ON COLUMN public.profiles.theme_preference IS
  'Defaults to light to match the Fresh Lavender light-only design system. Existing user preferences are preserved.';

-- ============================================================================
-- 4. Missing Core Tables: Notes, Note Links, Attachments, Activity Logs, Invites
-- ============================================================================

-- 4.1 Notes
CREATE TABLE IF NOT EXISTS public.notes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  workspace_id UUID NOT NULL REFERENCES public.workspaces(id) ON DELETE CASCADE,
  project_id UUID REFERENCES public.projects(id) ON DELETE SET NULL,
  author_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  title TEXT NOT NULL CHECK (char_length(trim(title)) > 0),
  content TEXT NOT NULL DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_notes_workspace_id ON public.notes(workspace_id);
CREATE INDEX IF NOT EXISTS idx_notes_project_id ON public.notes(project_id);
CREATE INDEX IF NOT EXISTS idx_notes_author_id ON public.notes(author_id);

DROP TRIGGER IF EXISTS trg_notes_updated_at ON public.notes;
CREATE TRIGGER trg_notes_updated_at
  BEFORE UPDATE ON public.notes
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_updated_at();

-- 4.2 Note Links (HTTP/HTTPS external references attached to notes)
CREATE TABLE IF NOT EXISTS public.note_links (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  note_id UUID NOT NULL REFERENCES public.notes(id) ON DELETE CASCADE,
  workspace_id UUID NOT NULL REFERENCES public.workspaces(id) ON DELETE CASCADE,
  label TEXT NOT NULL CHECK (char_length(trim(label)) > 0),
  url TEXT NOT NULL CHECK (url ~* '^https?://'),
  position INTEGER NOT NULL DEFAULT 0 CHECK (position >= 0),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_note_links_note_id ON public.note_links(note_id);
CREATE INDEX IF NOT EXISTS idx_note_links_workspace_id ON public.note_links(workspace_id);

DROP TRIGGER IF EXISTS trg_note_links_updated_at ON public.note_links;
CREATE TRIGGER trg_note_links_updated_at
  BEFORE UPDATE ON public.note_links
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_updated_at();

-- 4.3 Attachments (Metadata & Supabase Storage object paths only; no binary blobs)
CREATE TABLE IF NOT EXISTS public.attachments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  workspace_id UUID NOT NULL REFERENCES public.workspaces(id) ON DELETE CASCADE,
  note_id UUID REFERENCES public.notes(id) ON DELETE SET NULL,
  project_id UUID REFERENCES public.projects(id) ON DELETE SET NULL,
  uploader_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  file_name TEXT NOT NULL CHECK (char_length(trim(file_name)) > 0),
  storage_bucket TEXT NOT NULL DEFAULT 'workspace-attachments' CHECK (char_length(trim(storage_bucket)) > 0),
  storage_path TEXT NOT NULL UNIQUE CHECK (char_length(trim(storage_path)) > 0),
  mime_type TEXT,
  size_bytes BIGINT NOT NULL DEFAULT 0 CHECK (size_bytes >= 0),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_attachments_workspace_id ON public.attachments(workspace_id);
CREATE INDEX IF NOT EXISTS idx_attachments_note_id ON public.attachments(note_id);
CREATE INDEX IF NOT EXISTS idx_attachments_project_id ON public.attachments(project_id);
CREATE INDEX IF NOT EXISTS idx_attachments_uploader_id ON public.attachments(uploader_id);

DROP TRIGGER IF EXISTS trg_attachments_updated_at ON public.attachments;
CREATE TRIGGER trg_attachments_updated_at
  BEFORE UPDATE ON public.attachments
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_updated_at();

-- 4.4 Activity Logs (Append-only workspace audit feed)
CREATE TABLE IF NOT EXISTS public.activity_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  workspace_id UUID NOT NULL REFERENCES public.workspaces(id) ON DELETE CASCADE,
  actor_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  entity_type TEXT NOT NULL CHECK (
    entity_type IN (
      'workspace',
      'member',
      'invitation',
      'project',
      'task',
      'subtask',
      'note',
      'note_link',
      'attachment'
    )
  ),
  entity_id UUID,
  action TEXT NOT NULL CHECK (char_length(trim(action)) > 0),
  target_label TEXT NOT NULL CHECK (char_length(trim(target_label)) > 0),
  context_label TEXT NOT NULL DEFAULT '',
  metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_activity_logs_workspace_created_at
  ON public.activity_logs(workspace_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_activity_logs_actor_id
  ON public.activity_logs(actor_id);
CREATE INDEX IF NOT EXISTS idx_activity_logs_entity
  ON public.activity_logs(entity_type, entity_id);

-- 4.5 Workspace Invitations (Stores SHA-256 token hashes ONLY; never raw tokens)
CREATE TABLE IF NOT EXISTS public.workspace_invitations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  workspace_id UUID NOT NULL REFERENCES public.workspaces(id) ON DELETE CASCADE,
  invited_by UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  email TEXT NOT NULL CHECK (char_length(trim(email)) > 0 AND position('@' IN email) > 1),
  role TEXT NOT NULL DEFAULT 'member' CHECK (role IN ('admin', 'member', 'viewer')),
  token_hash TEXT NOT NULL UNIQUE CHECK (char_length(token_hash) = 64),
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'accepted', 'revoked', 'expired')),
  expires_at TIMESTAMPTZ NOT NULL,
  accepted_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  accepted_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_workspace_invitations_workspace_id
  ON public.workspace_invitations(workspace_id);
CREATE INDEX IF NOT EXISTS idx_workspace_invitations_status_expires_at
  ON public.workspace_invitations(status, expires_at);
CREATE UNIQUE INDEX IF NOT EXISTS idx_workspace_invitations_pending_email
  ON public.workspace_invitations(workspace_id, lower(email))
  WHERE status = 'pending';

DROP TRIGGER IF EXISTS trg_workspace_invitations_updated_at ON public.workspace_invitations;
CREATE TRIGGER trg_workspace_invitations_updated_at
  BEFORE UPDATE ON public.workspace_invitations
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_updated_at();

-- Normalize invitation email to trimmed lowercase
CREATE OR REPLACE FUNCTION public.normalize_invitation_email()
RETURNS TRIGGER
LANGUAGE plpgsql
SET search_path = public
AS $$
BEGIN
  NEW.email := lower(trim(NEW.email));
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_workspace_invitations_normalize_email ON public.workspace_invitations;
CREATE TRIGGER trg_workspace_invitations_normalize_email
  BEFORE INSERT OR UPDATE OF email ON public.workspace_invitations
  FOR EACH ROW
  EXECUTE FUNCTION public.normalize_invitation_email();

-- ============================================================================
-- 5. Cross-Workspace Parent Consistency Triggers
-- ============================================================================
-- Prevents records in workspace A from referencing parents in workspace B.

CREATE OR REPLACE FUNCTION public.enforce_project_workspace_match()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_project_workspace_id UUID;
BEGIN
  IF NEW.project_id IS NULL THEN
    RETURN NEW;
  END IF;

  SELECT p.workspace_id
  INTO v_project_workspace_id
  FROM public.projects p
  WHERE p.id = NEW.project_id;

  IF v_project_workspace_id IS NULL THEN
    RAISE EXCEPTION 'Referenced project does not exist.';
  END IF;

  IF v_project_workspace_id <> NEW.workspace_id THEN
    RAISE EXCEPTION 'Project belongs to a different workspace.';
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_tasks_project_workspace_match ON public.tasks;
CREATE TRIGGER trg_tasks_project_workspace_match
  BEFORE INSERT OR UPDATE OF project_id, workspace_id ON public.tasks
  FOR EACH ROW
  EXECUTE FUNCTION public.enforce_project_workspace_match();

DROP TRIGGER IF EXISTS trg_notes_project_workspace_match ON public.notes;
CREATE TRIGGER trg_notes_project_workspace_match
  BEFORE INSERT OR UPDATE OF project_id, workspace_id ON public.notes
  FOR EACH ROW
  EXECUTE FUNCTION public.enforce_project_workspace_match();

CREATE OR REPLACE FUNCTION public.enforce_subtask_task_workspace_match()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_task_workspace_id UUID;
BEGIN
  SELECT t.workspace_id
  INTO v_task_workspace_id
  FROM public.tasks t
  WHERE t.id = NEW.task_id;

  IF v_task_workspace_id IS NULL THEN
    RAISE EXCEPTION 'Referenced task does not exist.';
  END IF;

  IF v_task_workspace_id <> NEW.workspace_id THEN
    RAISE EXCEPTION 'Task belongs to a different workspace.';
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_subtasks_task_workspace_match ON public.subtasks;
CREATE TRIGGER trg_subtasks_task_workspace_match
  BEFORE INSERT OR UPDATE OF task_id, workspace_id ON public.subtasks
  FOR EACH ROW
  EXECUTE FUNCTION public.enforce_subtask_task_workspace_match();

CREATE OR REPLACE FUNCTION public.enforce_note_link_workspace_match()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_note_workspace_id UUID;
BEGIN
  SELECT n.workspace_id
  INTO v_note_workspace_id
  FROM public.notes n
  WHERE n.id = NEW.note_id;

  IF v_note_workspace_id IS NULL THEN
    RAISE EXCEPTION 'Referenced note does not exist.';
  END IF;

  IF v_note_workspace_id <> NEW.workspace_id THEN
    RAISE EXCEPTION 'Note belongs to a different workspace.';
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_note_links_workspace_match ON public.note_links;
CREATE TRIGGER trg_note_links_workspace_match
  BEFORE INSERT OR UPDATE OF note_id, workspace_id ON public.note_links
  FOR EACH ROW
  EXECUTE FUNCTION public.enforce_note_link_workspace_match();

CREATE OR REPLACE FUNCTION public.enforce_attachment_workspace_match()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_note_workspace_id UUID;
  v_project_workspace_id UUID;
BEGIN
  IF NEW.note_id IS NOT NULL THEN
    SELECT n.workspace_id
    INTO v_note_workspace_id
    FROM public.notes n
    WHERE n.id = NEW.note_id;

    IF v_note_workspace_id IS NULL OR v_note_workspace_id <> NEW.workspace_id THEN
      RAISE EXCEPTION 'Attachment note belongs to a different workspace.';
    END IF;
  END IF;

  IF NEW.project_id IS NOT NULL THEN
    SELECT p.workspace_id
    INTO v_project_workspace_id
    FROM public.projects p
    WHERE p.id = NEW.project_id;

    IF v_project_workspace_id IS NULL OR v_project_workspace_id <> NEW.workspace_id THEN
      RAISE EXCEPTION 'Attachment project belongs to a different workspace.';
    END IF;
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_attachments_workspace_match ON public.attachments;
CREATE TRIGGER trg_attachments_workspace_match
  BEFORE INSERT OR UPDATE OF note_id, project_id, workspace_id ON public.attachments
  FOR EACH ROW
  EXECUTE FUNCTION public.enforce_attachment_workspace_match();

-- ============================================================================
-- 6. Single Source of Truth: Database-Maintained Project Progress
-- ============================================================================
-- Progress formula (matches WorkspaceContext.tsx identically):
--   1. If project.status = 'completed' -> 100
--   2. Else if total tasks = 0 -> 15 when status = 'active', otherwise 0
--   3. Else -> ROUND(((done + review * 0.75 + in_progress * 0.4) / total) * 100)
--      clamped to [0, 100].

CREATE OR REPLACE FUNCTION public.compute_project_progress(
  p_project_id UUID,
  p_project_status TEXT
)
RETURNS SMALLINT
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT CASE
    WHEN p_project_status = 'completed' THEN 100::SMALLINT
    ELSE (
      SELECT CASE
        WHEN COUNT(*) = 0 THEN
          CASE WHEN p_project_status = 'active' THEN 15::SMALLINT ELSE 0::SMALLINT END
        ELSE LEAST(
          100,
          GREATEST(
            0,
            ROUND(
              (
                (
                  COUNT(*) FILTER (WHERE t.status = 'done')
                  + COUNT(*) FILTER (WHERE t.status = 'review') * 0.75
                  + COUNT(*) FILTER (WHERE t.status = 'in_progress') * 0.4
                ) / COUNT(*)::NUMERIC
              ) * 100
            )
          )
        )::SMALLINT
      END
      FROM public.tasks t
      WHERE t.project_id = p_project_id
    )
  END;
$$;

REVOKE ALL ON FUNCTION public.compute_project_progress(UUID, TEXT) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.compute_project_progress(UUID, TEXT) FROM anon;
REVOKE ALL ON FUNCTION public.compute_project_progress(UUID, TEXT) FROM authenticated;

CREATE OR REPLACE FUNCTION public.recalculate_project_progress(p_project_id UUID)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF p_project_id IS NULL THEN
    RETURN;
  END IF;

  UPDATE public.projects p
  SET progress_percent = public.compute_project_progress(p.id, p.status)
  WHERE p.id = p_project_id;
END;
$$;

REVOKE ALL ON FUNCTION public.recalculate_project_progress(UUID) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.recalculate_project_progress(UUID) FROM anon;
REVOKE ALL ON FUNCTION public.recalculate_project_progress(UUID) FROM authenticated;

CREATE OR REPLACE FUNCTION public.trg_fn_tasks_recalculate_project_progress()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    PERFORM public.recalculate_project_progress(NEW.project_id);
  ELSIF TG_OP = 'DELETE' THEN
    PERFORM public.recalculate_project_progress(OLD.project_id);
  ELSIF TG_OP = 'UPDATE' THEN
    IF OLD.project_id IS DISTINCT FROM NEW.project_id THEN
      PERFORM public.recalculate_project_progress(OLD.project_id);
      PERFORM public.recalculate_project_progress(NEW.project_id);
    ELSIF OLD.status IS DISTINCT FROM NEW.status THEN
      PERFORM public.recalculate_project_progress(NEW.project_id);
    END IF;
  END IF;
  RETURN NULL;
END;
$$;

DROP TRIGGER IF EXISTS trg_tasks_recalculate_project_progress ON public.tasks;
CREATE TRIGGER trg_tasks_recalculate_project_progress
  AFTER INSERT OR UPDATE OF status, project_id OR DELETE ON public.tasks
  FOR EACH ROW
  EXECUTE FUNCTION public.trg_fn_tasks_recalculate_project_progress();

CREATE OR REPLACE FUNCTION public.trg_fn_projects_sync_progress()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  NEW.progress_percent := public.compute_project_progress(NEW.id, NEW.status);
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_projects_sync_progress ON public.projects;
CREATE TRIGGER trg_projects_sync_progress
  BEFORE INSERT OR UPDATE OF status ON public.projects
  FOR EACH ROW
  EXECUTE FUNCTION public.trg_fn_projects_sync_progress();

-- Backfill progress_percent for any existing projects safely
UPDATE public.projects p
SET progress_percent = public.compute_project_progress(p.id, p.status)
WHERE p.progress_percent IS DISTINCT FROM public.compute_project_progress(p.id, p.status);
