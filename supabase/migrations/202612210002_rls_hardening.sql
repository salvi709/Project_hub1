-- ProjectFlow Phase 1: Row Level Security (RLS) Hardening
-- Date: 2026-12-21
--
-- Non-destructive hardening migration layered on top of:
--   202611200001_initial_schema.sql
--   202611200002_rls_policies.sql
--   202612210001_schema_alignment.sql
--
-- Key hardening measures:
--   1. RLS enabled on all 11 public tables; anon role revoked at table level.
--   2. Role helper functions enforce owner/admin/member/viewer hierarchy cleanly.
--   3. Teammate profile visibility via scoped RPC (keeps email/timezone private).
--   4. Personal workspace deletion bug fixed (is_personal = FALSE).
--   5. Protected column immutability triggers prevent tenant/ownership tampering.
--   6. Tightened DELETE permissions for projects, tasks, subtasks, notes, links.
--   7. Append-only activity_logs (no UPDATE/DELETE policies).
--   8. Secure workspace_invitations (token_hash revoked from client SELECT;
--      acceptance happens strictly through accept_workspace_invitation RPC).

-- ============================================================================
-- 1. Enable RLS on All Tables & Revoke Anonymous Privileges
-- ============================================================================
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.workspaces ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.workspace_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.projects ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.tasks ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.subtasks ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.note_links ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.attachments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.activity_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.workspace_invitations ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON TABLE public.profiles FROM anon;
REVOKE ALL ON TABLE public.workspaces FROM anon;
REVOKE ALL ON TABLE public.workspace_members FROM anon;
REVOKE ALL ON TABLE public.projects FROM anon;
REVOKE ALL ON TABLE public.tasks FROM anon;
REVOKE ALL ON TABLE public.subtasks FROM anon;
REVOKE ALL ON TABLE public.notes FROM anon;
REVOKE ALL ON TABLE public.note_links FROM anon;
REVOKE ALL ON TABLE public.attachments FROM anon;
REVOKE ALL ON TABLE public.activity_logs FROM anon;
REVOKE ALL ON TABLE public.workspace_invitations FROM anon;

-- Protect invitation token hashes from direct client SELECT even for admins.
REVOKE SELECT ON public.workspace_invitations FROM authenticated;
GRANT SELECT (
  id,
  workspace_id,
  invited_by,
  email,
  role,
  status,
  expires_at,
  accepted_by,
  accepted_at,
  created_at,
  updated_at
) ON public.workspace_invitations TO authenticated;

-- ============================================================================
-- 2. Role & Ownership Helper Functions (SECURITY DEFINER, locked search_path)
-- ============================================================================
CREATE OR REPLACE FUNCTION public.is_workspace_owner(target_workspace_id UUID)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.workspaces w
    WHERE w.id = target_workspace_id
      AND w.owner_id = auth.uid()
  );
$$;

CREATE OR REPLACE FUNCTION public.is_workspace_admin_or_owner(target_workspace_id UUID)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.workspaces w
    WHERE w.id = target_workspace_id
      AND w.owner_id = auth.uid()
  )
  OR EXISTS (
    SELECT 1
    FROM public.workspace_members wm
    WHERE wm.workspace_id = target_workspace_id
      AND wm.user_id = auth.uid()
      AND wm.role IN ('owner', 'admin')
  );
$$;

CREATE OR REPLACE FUNCTION public.is_task_creator(target_task_id UUID)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.tasks t
    WHERE t.id = target_task_id
      AND t.creator_id = auth.uid()
  );
$$;

CREATE OR REPLACE FUNCTION public.is_note_author(target_note_id UUID)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.notes n
    WHERE n.id = target_note_id
      AND n.author_id = auth.uid()
  );
$$;

REVOKE ALL ON FUNCTION public.is_workspace_member(UUID) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.has_workspace_write_access(UUID) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.is_workspace_owner(UUID) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.is_workspace_admin_or_owner(UUID) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.is_task_creator(UUID) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.is_note_author(UUID) FROM PUBLIC;

GRANT EXECUTE ON FUNCTION public.is_workspace_member(UUID) TO authenticated;
GRANT EXECUTE ON FUNCTION public.has_workspace_write_access(UUID) TO authenticated;
GRANT EXECUTE ON FUNCTION public.is_workspace_owner(UUID) TO authenticated;
GRANT EXECUTE ON FUNCTION public.is_workspace_admin_or_owner(UUID) TO authenticated;
GRANT EXECUTE ON FUNCTION public.is_task_creator(UUID) TO authenticated;
GRANT EXECUTE ON FUNCTION public.is_note_author(UUID) TO authenticated;

-- ============================================================================
-- 3. Scoped Collaboration RPCs (Safe Profile Sharing & Invite Handling)
-- ============================================================================

-- 3.1 Expose only non-sensitive collaborator profile fields to workspace peers.
--     Private fields (email, timezone, github_username) remain visible strictly
--     to the profile owner via public.profiles RLS.
CREATE OR REPLACE FUNCTION public.get_workspace_member_profiles(target_workspace_id UUID)
RETURNS TABLE (
  id UUID,
  full_name TEXT,
  avatar_url TEXT,
  role_title TEXT,
  workspace_role TEXT,
  joined_at TIMESTAMPTZ
)
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF auth.uid() IS NULL THEN
    RAISE EXCEPTION 'Authentication required.';
  END IF;

  IF NOT public.is_workspace_member(target_workspace_id) THEN
    RAISE EXCEPTION 'Not authorized to view members of this workspace.';
  END IF;

  RETURN QUERY
  SELECT
    p.id,
    p.full_name,
    p.avatar_url,
    p.role_title,
    wm.role AS workspace_role,
    wm.joined_at
  FROM public.workspace_members wm
  INNER JOIN public.profiles p ON p.id = wm.user_id
  WHERE wm.workspace_id = target_workspace_id
  ORDER BY wm.joined_at ASC;
END;
$$;

REVOKE ALL ON FUNCTION public.get_workspace_member_profiles(UUID) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.get_workspace_member_profiles(UUID) FROM anon;
GRANT EXECUTE ON FUNCTION public.get_workspace_member_profiles(UUID) TO authenticated;

-- 3.2 List workspace invitations for admins/owners without ever returning token_hash.
CREATE OR REPLACE FUNCTION public.list_workspace_invitations(target_workspace_id UUID)
RETURNS TABLE (
  id UUID,
  workspace_id UUID,
  invited_by UUID,
  email TEXT,
  role TEXT,
  status TEXT,
  expires_at TIMESTAMPTZ,
  accepted_by UUID,
  accepted_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ,
  updated_at TIMESTAMPTZ
)
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF auth.uid() IS NULL THEN
    RAISE EXCEPTION 'Authentication required.';
  END IF;

  IF NOT public.is_workspace_admin_or_owner(target_workspace_id) THEN
    RAISE EXCEPTION 'Admin or owner role required to view invitations.';
  END IF;

  RETURN QUERY
  SELECT
    wi.id,
    wi.workspace_id,
    wi.invited_by,
    wi.email,
    wi.role,
    wi.status,
    wi.expires_at,
    wi.accepted_by,
    wi.accepted_at,
    wi.created_at,
    wi.updated_at
  FROM public.workspace_invitations wi
  WHERE wi.workspace_id = target_workspace_id
  ORDER BY wi.created_at DESC;
END;
$$;

REVOKE ALL ON FUNCTION public.list_workspace_invitations(UUID) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.list_workspace_invitations(UUID) FROM anon;
GRANT EXECUTE ON FUNCTION public.list_workspace_invitations(UUID) TO authenticated;

-- 3.3 Accept a workspace invitation by raw token (matched against SHA-256 hash).
--     NOTE: search_path includes `extensions` so pgcrypto `digest()` resolves
--     on both standard PostgreSQL and hosted Supabase instances.
CREATE OR REPLACE FUNCTION public.accept_workspace_invitation(p_token TEXT)
RETURNS TABLE (
  workspace_id UUID,
  assigned_role TEXT
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, extensions
AS $$
DECLARE
  v_user_id UUID;
  v_user_email TEXT;
  v_token_hash TEXT;
  v_invite public.workspace_invitations%ROWTYPE;
BEGIN
  v_user_id := auth.uid();
  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'Authentication required to accept an invitation.';
  END IF;

  IF p_token IS NULL OR char_length(trim(p_token)) < 16 THEN
    RAISE EXCEPTION 'Invalid invitation token.';
  END IF;

  SELECT lower(u.email)
  INTO v_user_email
  FROM auth.users u
  WHERE u.id = v_user_id;

  IF v_user_email IS NULL OR v_user_email = '' THEN
    RAISE EXCEPTION 'Verified account email is required to accept an invitation.';
  END IF;

  v_token_hash := encode(digest(trim(p_token), 'sha256'), 'hex');

  SELECT *
  INTO v_invite
  FROM public.workspace_invitations wi
  WHERE wi.token_hash = v_token_hash
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Invitation not found or invalid.';
  END IF;

  IF v_invite.status <> 'pending' THEN
    RAISE EXCEPTION 'Invitation is no longer active (status: %).', v_invite.status;
  END IF;

  IF v_invite.expires_at <= NOW() THEN
    UPDATE public.workspace_invitations
    SET status = 'expired'
    WHERE id = v_invite.id;
    RAISE EXCEPTION 'Invitation has expired.';
  END IF;

  IF lower(v_invite.email) <> v_user_email THEN
    RAISE EXCEPTION 'This invitation was issued for a different email address.';
  END IF;

  IF v_invite.role NOT IN ('admin', 'member', 'viewer') THEN
    RAISE EXCEPTION 'Invalid invitation role.';
  END IF;

  INSERT INTO public.workspace_members (workspace_id, user_id, role)
  VALUES (v_invite.workspace_id, v_user_id, v_invite.role)
  ON CONFLICT (workspace_id, user_id) DO NOTHING;

  UPDATE public.workspace_invitations
  SET
    status = 'accepted',
    accepted_by = v_user_id,
    accepted_at = NOW()
  WHERE id = v_invite.id;

  INSERT INTO public.activity_logs (
    workspace_id,
    actor_id,
    entity_type,
    entity_id,
    action,
    target_label,
    context_label
  )
  VALUES (
    v_invite.workspace_id,
    v_user_id,
    'member',
    v_user_id,
    'joined workspace via invitation',
    v_user_email,
    v_invite.role
  );

  RETURN QUERY SELECT v_invite.workspace_id, v_invite.role;
END;
$$;

REVOKE ALL ON FUNCTION public.accept_workspace_invitation(TEXT) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.accept_workspace_invitation(TEXT) FROM anon;
GRANT EXECUTE ON FUNCTION public.accept_workspace_invitation(TEXT) TO authenticated;

-- ============================================================================
-- 4. Protected Column Immutability & Integrity Triggers
-- ============================================================================
-- PostgreSQL RLS WITH CHECK cannot compare OLD vs NEW columns directly; BEFORE
-- UPDATE triggers guarantee immutable tenant/ownership fields cannot be tampered with.

CREATE OR REPLACE FUNCTION public.enforce_profile_email_immutability()
RETURNS TRIGGER
LANGUAGE plpgsql
SET search_path = public
AS $$
BEGIN
  IF auth.uid() IS NOT NULL AND NEW.email IS DISTINCT FROM OLD.email THEN
    RAISE EXCEPTION 'Profile email cannot be modified directly. Update it through authentication settings.';
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_profiles_immutable_email ON public.profiles;
CREATE TRIGGER trg_profiles_immutable_email
  BEFORE UPDATE OF email ON public.profiles
  FOR EACH ROW
  EXECUTE FUNCTION public.enforce_profile_email_immutability();

CREATE OR REPLACE FUNCTION public.enforce_workspace_immutability()
RETURNS TRIGGER
LANGUAGE plpgsql
SET search_path = public
AS $$
BEGIN
  IF NEW.owner_id IS DISTINCT FROM OLD.owner_id THEN
    RAISE EXCEPTION 'Workspace owner_id cannot be changed directly.';
  END IF;
  IF NEW.is_personal IS DISTINCT FROM OLD.is_personal THEN
    RAISE EXCEPTION 'Workspace is_personal flag cannot be changed.';
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_workspaces_immutability ON public.workspaces;
CREATE TRIGGER trg_workspaces_immutability
  BEFORE UPDATE OF owner_id, is_personal ON public.workspaces
  FOR EACH ROW
  EXECUTE FUNCTION public.enforce_workspace_immutability();

CREATE OR REPLACE FUNCTION public.enforce_workspace_member_integrity()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_owner_id UUID;
BEGIN
  SELECT w.owner_id
  INTO v_owner_id
  FROM public.workspaces w
  WHERE w.id = NEW.workspace_id;

  IF TG_OP = 'UPDATE' THEN
    IF NEW.workspace_id IS DISTINCT FROM OLD.workspace_id THEN
      RAISE EXCEPTION 'Membership workspace_id cannot be changed.';
    END IF;
    IF NEW.user_id IS DISTINCT FROM OLD.user_id THEN
      RAISE EXCEPTION 'Membership user_id cannot be changed.';
    END IF;
    IF OLD.user_id = v_owner_id AND NEW.role <> 'owner' THEN
      RAISE EXCEPTION 'The workspace owner membership role cannot be downgraded.';
    END IF;
  END IF;

  IF NEW.role = 'owner' AND NEW.user_id IS DISTINCT FROM v_owner_id THEN
    RAISE EXCEPTION 'Only the workspace owner may hold the owner role.';
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_workspace_members_integrity ON public.workspace_members;
CREATE TRIGGER trg_workspace_members_integrity
  BEFORE INSERT OR UPDATE ON public.workspace_members
  FOR EACH ROW
  EXECUTE FUNCTION public.enforce_workspace_member_integrity();

CREATE OR REPLACE FUNCTION public.prevent_owner_membership_delete()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_owner_id UUID;
BEGIN
  SELECT w.owner_id
  INTO v_owner_id
  FROM public.workspaces w
  WHERE w.id = OLD.workspace_id;

  IF v_owner_id IS NOT NULL AND OLD.user_id = v_owner_id THEN
    RAISE EXCEPTION 'Cannot remove the workspace owner from workspace_members.';
  END IF;

  RETURN OLD;
END;
$$;

DROP TRIGGER IF EXISTS trg_workspace_members_prevent_owner_delete ON public.workspace_members;
CREATE TRIGGER trg_workspace_members_prevent_owner_delete
  BEFORE DELETE ON public.workspace_members
  FOR EACH ROW
  EXECUTE FUNCTION public.prevent_owner_membership_delete();

CREATE OR REPLACE FUNCTION public.enforce_project_immutability()
RETURNS TRIGGER
LANGUAGE plpgsql
SET search_path = public
AS $$
BEGIN
  IF NEW.workspace_id IS DISTINCT FROM OLD.workspace_id THEN
    RAISE EXCEPTION 'Project workspace_id cannot be changed.';
  END IF;
  IF NEW.owner_id IS DISTINCT FROM OLD.owner_id THEN
    RAISE EXCEPTION 'Project owner_id cannot be changed directly.';
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_projects_immutability ON public.projects;
CREATE TRIGGER trg_projects_immutability
  BEFORE UPDATE OF workspace_id, owner_id ON public.projects
  FOR EACH ROW
  EXECUTE FUNCTION public.enforce_project_immutability();

CREATE OR REPLACE FUNCTION public.enforce_task_immutability()
RETURNS TRIGGER
LANGUAGE plpgsql
SET search_path = public
AS $$
BEGIN
  IF NEW.workspace_id IS DISTINCT FROM OLD.workspace_id THEN
    RAISE EXCEPTION 'Task workspace_id cannot be changed.';
  END IF;
  IF NEW.creator_id IS DISTINCT FROM OLD.creator_id THEN
    RAISE EXCEPTION 'Task creator_id cannot be changed.';
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_tasks_immutability ON public.tasks;
CREATE TRIGGER trg_tasks_immutability
  BEFORE UPDATE OF workspace_id, creator_id ON public.tasks
  FOR EACH ROW
  EXECUTE FUNCTION public.enforce_task_immutability();

CREATE OR REPLACE FUNCTION public.enforce_subtask_immutability()
RETURNS TRIGGER
LANGUAGE plpgsql
SET search_path = public
AS $$
BEGIN
  IF NEW.workspace_id IS DISTINCT FROM OLD.workspace_id THEN
    RAISE EXCEPTION 'Subtask workspace_id cannot be changed.';
  END IF;
  IF NEW.task_id IS DISTINCT FROM OLD.task_id THEN
    RAISE EXCEPTION 'Subtask task_id cannot be changed.';
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_subtasks_immutability ON public.subtasks;
CREATE TRIGGER trg_subtasks_immutability
  BEFORE UPDATE OF workspace_id, task_id ON public.subtasks
  FOR EACH ROW
  EXECUTE FUNCTION public.enforce_subtask_immutability();

CREATE OR REPLACE FUNCTION public.enforce_note_immutability()
RETURNS TRIGGER
LANGUAGE plpgsql
SET search_path = public
AS $$
BEGIN
  IF NEW.workspace_id IS DISTINCT FROM OLD.workspace_id THEN
    RAISE EXCEPTION 'Note workspace_id cannot be changed.';
  END IF;
  IF NEW.author_id IS DISTINCT FROM OLD.author_id THEN
    RAISE EXCEPTION 'Note author_id cannot be changed.';
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_notes_immutability ON public.notes;
CREATE TRIGGER trg_notes_immutability
  BEFORE UPDATE OF workspace_id, author_id ON public.notes
  FOR EACH ROW
  EXECUTE FUNCTION public.enforce_note_immutability();

CREATE OR REPLACE FUNCTION public.enforce_note_link_immutability()
RETURNS TRIGGER
LANGUAGE plpgsql
SET search_path = public
AS $$
BEGIN
  IF NEW.workspace_id IS DISTINCT FROM OLD.workspace_id THEN
    RAISE EXCEPTION 'Note link workspace_id cannot be changed.';
  END IF;
  IF NEW.note_id IS DISTINCT FROM OLD.note_id THEN
    RAISE EXCEPTION 'Note link note_id cannot be changed.';
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_note_links_immutability ON public.note_links;
CREATE TRIGGER trg_note_links_immutability
  BEFORE UPDATE OF workspace_id, note_id ON public.note_links
  FOR EACH ROW
  EXECUTE FUNCTION public.enforce_note_link_immutability();

CREATE OR REPLACE FUNCTION public.enforce_attachment_immutability()
RETURNS TRIGGER
LANGUAGE plpgsql
SET search_path = public
AS $$
BEGIN
  IF NEW.workspace_id IS DISTINCT FROM OLD.workspace_id THEN
    RAISE EXCEPTION 'Attachment workspace_id cannot be changed.';
  END IF;
  IF NEW.uploader_id IS DISTINCT FROM OLD.uploader_id THEN
    RAISE EXCEPTION 'Attachment uploader_id cannot be changed.';
  END IF;
  IF NEW.storage_bucket IS DISTINCT FROM OLD.storage_bucket THEN
    RAISE EXCEPTION 'Attachment storage_bucket cannot be changed.';
  END IF;
  IF NEW.storage_path IS DISTINCT FROM OLD.storage_path THEN
    RAISE EXCEPTION 'Attachment storage_path cannot be changed.';
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_attachments_immutability ON public.attachments;
CREATE TRIGGER trg_attachments_immutability
  BEFORE UPDATE OF workspace_id, uploader_id, storage_bucket, storage_path ON public.attachments
  FOR EACH ROW
  EXECUTE FUNCTION public.enforce_attachment_immutability();

CREATE OR REPLACE FUNCTION public.enforce_invitation_immutability()
RETURNS TRIGGER
LANGUAGE plpgsql
SET search_path = public
AS $$
BEGIN
  IF NEW.workspace_id IS DISTINCT FROM OLD.workspace_id THEN
    RAISE EXCEPTION 'Invitation workspace_id cannot be changed.';
  END IF;
  IF NEW.invited_by IS DISTINCT FROM OLD.invited_by THEN
    RAISE EXCEPTION 'Invitation invited_by cannot be changed.';
  END IF;
  IF NEW.token_hash IS DISTINCT FROM OLD.token_hash THEN
    RAISE EXCEPTION 'Invitation token_hash cannot be changed.';
  END IF;
  IF NEW.email IS DISTINCT FROM OLD.email THEN
    RAISE EXCEPTION 'Invitation email cannot be changed.';
  END IF;
  IF NEW.role IS DISTINCT FROM OLD.role THEN
    RAISE EXCEPTION 'Invitation role cannot be changed. Revoke and create a new invitation.';
  END IF;
  IF OLD.status <> 'pending' AND NEW.status IS DISTINCT FROM OLD.status THEN
    RAISE EXCEPTION 'Finalized invitations (%) cannot transition to %.', OLD.status, NEW.status;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_workspace_invitations_immutability ON public.workspace_invitations;
CREATE TRIGGER trg_workspace_invitations_immutability
  BEFORE UPDATE ON public.workspace_invitations
  FOR EACH ROW
  EXECUTE FUNCTION public.enforce_invitation_immutability();

-- ============================================================================
-- 5. Hardened Workspaces Policy (Fix Personal Workspace Deletion Bug)
-- ============================================================================
DROP POLICY IF EXISTS "Workspace owners can delete non-personal workspaces" ON public.workspaces;
CREATE POLICY "Workspace owners can delete non-personal workspaces"
  ON public.workspaces FOR DELETE
  USING (auth.uid() = owner_id AND is_personal = FALSE);

-- ============================================================================
-- 6. Hardened Workspace Members Policies (No Self-Escalation / Role Governance)
-- ============================================================================
DROP POLICY IF EXISTS "Workspace owners can manage members" ON public.workspace_members;

DROP POLICY IF EXISTS "Owners and admins can add members" ON public.workspace_members;
CREATE POLICY "Owners and admins can add members"
  ON public.workspace_members FOR INSERT
  WITH CHECK (
    (
      public.is_workspace_owner(workspace_id)
      AND (role IN ('admin', 'member', 'viewer') OR (role = 'owner' AND user_id = auth.uid()))
    )
    OR (
      public.is_workspace_admin_or_owner(workspace_id)
      AND role IN ('admin', 'member', 'viewer')
      AND user_id <> auth.uid()
    )
  );

DROP POLICY IF EXISTS "Owners and admins can update member roles" ON public.workspace_members;
CREATE POLICY "Owners and admins can update member roles"
  ON public.workspace_members FOR UPDATE
  USING (
    (public.is_workspace_owner(workspace_id) AND role <> 'owner')
    OR (
      public.is_workspace_admin_or_owner(workspace_id)
      AND role <> 'owner'
      AND user_id <> auth.uid()
    )
  )
  WITH CHECK (
    role IN ('admin', 'member', 'viewer')
    AND (
      public.is_workspace_owner(workspace_id)
      OR (
        public.is_workspace_admin_or_owner(workspace_id)
        AND user_id <> auth.uid()
      )
    )
  );

DROP POLICY IF EXISTS "Owners admins or self can remove non-owner memberships" ON public.workspace_members;
CREATE POLICY "Owners admins or self can remove non-owner memberships"
  ON public.workspace_members FOR DELETE
  USING (
    role <> 'owner'
    AND (
      public.is_workspace_owner(workspace_id)
      OR (public.is_workspace_admin_or_owner(workspace_id) AND user_id <> auth.uid())
      OR user_id = auth.uid()
    )
  );

-- ============================================================================
-- 7. Tightened DELETE Policies on Projects, Tasks & Subtasks
-- ============================================================================
DROP POLICY IF EXISTS "Workspace writers can delete projects" ON public.projects;
DROP POLICY IF EXISTS "Workspace owners and admins can delete projects" ON public.projects;
CREATE POLICY "Workspace owners and admins can delete projects"
  ON public.projects FOR DELETE
  USING (public.is_workspace_admin_or_owner(workspace_id));

DROP POLICY IF EXISTS "Workspace writers can delete tasks" ON public.tasks;
DROP POLICY IF EXISTS "Owners admins or task creators can delete tasks" ON public.tasks;
CREATE POLICY "Owners admins or task creators can delete tasks"
  ON public.tasks FOR DELETE
  USING (
    public.is_workspace_admin_or_owner(workspace_id)
    OR (creator_id = auth.uid() AND public.has_workspace_write_access(workspace_id))
  );

DROP POLICY IF EXISTS "Workspace writers can delete subtasks" ON public.subtasks;
DROP POLICY IF EXISTS "Owners admins or task creators can delete subtasks" ON public.subtasks;
CREATE POLICY "Owners admins or task creators can delete subtasks"
  ON public.subtasks FOR DELETE
  USING (
    public.is_workspace_admin_or_owner(workspace_id)
    OR (public.is_task_creator(task_id) AND public.has_workspace_write_access(workspace_id))
  );

-- ============================================================================
-- 8. Policies for New Tables (Notes, Note Links, Attachments, Activity, Invites)
-- ============================================================================

-- 8.1 Notes
DROP POLICY IF EXISTS "Workspace members can view notes" ON public.notes;
CREATE POLICY "Workspace members can view notes"
  ON public.notes FOR SELECT
  USING (public.is_workspace_member(workspace_id));

DROP POLICY IF EXISTS "Workspace writers can create notes" ON public.notes;
CREATE POLICY "Workspace writers can create notes"
  ON public.notes FOR INSERT
  WITH CHECK (
    public.has_workspace_write_access(workspace_id)
    AND auth.uid() = author_id
  );

DROP POLICY IF EXISTS "Workspace writers can update notes" ON public.notes;
CREATE POLICY "Workspace writers can update notes"
  ON public.notes FOR UPDATE
  USING (public.has_workspace_write_access(workspace_id))
  WITH CHECK (public.has_workspace_write_access(workspace_id));

DROP POLICY IF EXISTS "Owners admins or note authors can delete notes" ON public.notes;
CREATE POLICY "Owners admins or note authors can delete notes"
  ON public.notes FOR DELETE
  USING (
    public.is_workspace_admin_or_owner(workspace_id)
    OR (author_id = auth.uid() AND public.has_workspace_write_access(workspace_id))
  );

-- 8.2 Note Links
DROP POLICY IF EXISTS "Workspace members can view note links" ON public.note_links;
CREATE POLICY "Workspace members can view note links"
  ON public.note_links FOR SELECT
  USING (public.is_workspace_member(workspace_id));

DROP POLICY IF EXISTS "Workspace writers can create note links" ON public.note_links;
CREATE POLICY "Workspace writers can create note links"
  ON public.note_links FOR INSERT
  WITH CHECK (public.has_workspace_write_access(workspace_id));

DROP POLICY IF EXISTS "Workspace writers can update note links" ON public.note_links;
CREATE POLICY "Workspace writers can update note links"
  ON public.note_links FOR UPDATE
  USING (public.has_workspace_write_access(workspace_id))
  WITH CHECK (public.has_workspace_write_access(workspace_id));

DROP POLICY IF EXISTS "Owners admins or note authors can delete note links" ON public.note_links;
CREATE POLICY "Owners admins or note authors can delete note links"
  ON public.note_links FOR DELETE
  USING (
    public.is_workspace_admin_or_owner(workspace_id)
    OR (public.is_note_author(note_id) AND public.has_workspace_write_access(workspace_id))
  );

-- 8.3 Attachments (Metadata only; Storage bucket policies documented below)
DROP POLICY IF EXISTS "Workspace members can view attachments" ON public.attachments;
CREATE POLICY "Workspace members can view attachments"
  ON public.attachments FOR SELECT
  USING (public.is_workspace_member(workspace_id));

DROP POLICY IF EXISTS "Workspace writers can create attachment metadata" ON public.attachments;
CREATE POLICY "Workspace writers can create attachment metadata"
  ON public.attachments FOR INSERT
  WITH CHECK (
    public.has_workspace_write_access(workspace_id)
    AND auth.uid() = uploader_id
  );

DROP POLICY IF EXISTS "Owners admins or uploaders can update attachment metadata" ON public.attachments;
CREATE POLICY "Owners admins or uploaders can update attachment metadata"
  ON public.attachments FOR UPDATE
  USING (
    public.is_workspace_admin_or_owner(workspace_id)
    OR (uploader_id = auth.uid() AND public.has_workspace_write_access(workspace_id))
  )
  WITH CHECK (
    public.is_workspace_admin_or_owner(workspace_id)
    OR (uploader_id = auth.uid() AND public.has_workspace_write_access(workspace_id))
  );

DROP POLICY IF EXISTS "Owners admins or uploaders can delete attachment metadata" ON public.attachments;
CREATE POLICY "Owners admins or uploaders can delete attachment metadata"
  ON public.attachments FOR DELETE
  USING (
    public.is_workspace_admin_or_owner(workspace_id)
    OR (uploader_id = auth.uid() AND public.has_workspace_write_access(workspace_id))
  );

-- 8.4 Activity Logs (Strictly append-only: no UPDATE or DELETE policies)
DROP POLICY IF EXISTS "Workspace members can view activity logs" ON public.activity_logs;
CREATE POLICY "Workspace members can view activity logs"
  ON public.activity_logs FOR SELECT
  USING (public.is_workspace_member(workspace_id));

DROP POLICY IF EXISTS "Workspace writers can append activity logs" ON public.activity_logs;
CREATE POLICY "Workspace writers can append activity logs"
  ON public.activity_logs FOR INSERT
  WITH CHECK (
    public.has_workspace_write_access(workspace_id)
    AND auth.uid() = actor_id
  );

-- 8.5 Workspace Invitations (Admins/owners only; token_hash column excluded from SELECT grant)
DROP POLICY IF EXISTS "Owners and admins can view invitations" ON public.workspace_invitations;
CREATE POLICY "Owners and admins can view invitations"
  ON public.workspace_invitations FOR SELECT
  USING (public.is_workspace_admin_or_owner(workspace_id));

DROP POLICY IF EXISTS "Owners and admins can create invitations" ON public.workspace_invitations;
CREATE POLICY "Owners and admins can create invitations"
  ON public.workspace_invitations FOR INSERT
  WITH CHECK (
    public.is_workspace_admin_or_owner(workspace_id)
    AND invited_by = auth.uid()
    AND role IN ('admin', 'member', 'viewer')
    AND status = 'pending'
    AND expires_at > NOW()
  );

DROP POLICY IF EXISTS "Owners and admins can revoke or expire invitations" ON public.workspace_invitations;
CREATE POLICY "Owners and admins can revoke or expire invitations"
  ON public.workspace_invitations FOR UPDATE
  USING (public.is_workspace_admin_or_owner(workspace_id))
  WITH CHECK (
    public.is_workspace_admin_or_owner(workspace_id)
    AND status IN ('pending', 'revoked', 'expired')
  );

DROP POLICY IF EXISTS "Owners and admins can delete invitations" ON public.workspace_invitations;
CREATE POLICY "Owners and admins can delete invitations"
  ON public.workspace_invitations FOR DELETE
  USING (public.is_workspace_admin_or_owner(workspace_id));

-- ============================================================================
-- 9. Supabase Storage Configuration Reference (NOT auto-applied; Phase 4+)
-- ============================================================================
-- When implementing file uploads in a future phase:
--   1. Create a PRIVATE bucket named `workspace-attachments` in Supabase Storage.
--   2. Store files using path convention: `<workspace_id>/<entity_id>/<uuid>-<filename>`
--   3. Apply Storage object policies matching workspace membership:
--
--      CREATE POLICY "Workspace members can download attachments"
--        ON storage.objects FOR SELECT
--        USING (
--          bucket_id = 'workspace-attachments'
--          AND public.is_workspace_member(((storage.foldername(name))[1])::uuid)
--        );
--
--      CREATE POLICY "Workspace writers can upload attachments"
--        ON storage.objects FOR INSERT
--        WITH CHECK (
--          bucket_id = 'workspace-attachments'
--          AND public.has_workspace_write_access(((storage.foldername(name))[1])::uuid)
--        );
--
--      CREATE POLICY "Owners admins or uploaders can delete attachments"
--        ON storage.objects FOR DELETE
--        USING (
--          bucket_id = 'workspace-attachments'
--          AND (
--            public.is_workspace_admin_or_owner(((storage.foldername(name))[1])::uuid)
--            OR owner = auth.uid()
--          )
--        );
--
-- Note: File upload UI is NOT enabled in Phase 1. Keep bucket private.
