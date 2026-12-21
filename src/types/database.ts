/**
 * ProjectFlow Supabase Database Schema Types
 *
 * Hand-maintained to match the SQL migrations in `/supabase/migrations/` through:
 *   - 202611200001_initial_schema.sql
 *   - 202611200002_rls_policies.sql
 *   - 202612210001_schema_alignment.sql
 *   - 202612210002_rls_hardening.sql
 *
 * Note: Object row definitions use `type` aliases (rather than `interface`) so
 * they satisfy `@supabase/postgrest-js` `Record<string, unknown>` constraints.
 *
 * Once connected to a live Supabase project, regenerate directly from the schema:
 *   supabase gen types typescript --project-id <your-project-ref> > src/types/database.ts
 *
 * UI/workspace domain models live separately in `src/types/domain.ts`.
 */

export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[];

export type ThemePreference = 'dark' | 'light' | 'system';

export type WorkspaceRole = 'owner' | 'admin' | 'member' | 'viewer';

export type InvitableWorkspaceRole = 'admin' | 'member' | 'viewer';

export type InvitationStatus = 'pending' | 'accepted' | 'revoked' | 'expired';

export type ProjectStatus = 'planning' | 'active' | 'on_hold' | 'completed' | 'archived';

/**
 * Standardized task workflow: backlog -> todo -> in_progress -> review -> done.
 */
export type TaskStatus = 'backlog' | 'todo' | 'in_progress' | 'review' | 'done';

export type PriorityLevel = 'low' | 'medium' | 'high' | 'urgent';

export type ActivityEntityType =
  | 'workspace'
  | 'member'
  | 'invitation'
  | 'project'
  | 'task'
  | 'subtask'
  | 'note'
  | 'note_link'
  | 'attachment';

export type Profile = {
  id: string;
  email: string;
  full_name: string | null;
  avatar_url: string | null;
  github_username: string | null;
  role_title: string | null;
  theme_preference: ThemePreference;
  timezone: string;
  created_at: string;
  updated_at: string;
};

export type WorkspaceMemberProfile = {
  id: string;
  full_name: string | null;
  avatar_url: string | null;
  role_title: string | null;
  workspace_role: WorkspaceRole;
  joined_at: string;
};

export type Workspace = {
  id: string;
  owner_id: string;
  name: string;
  slug: string;
  description: string | null;
  is_personal: boolean;
  created_at: string;
  updated_at: string;
};

export type WorkspaceMember = {
  id: string;
  workspace_id: string;
  user_id: string;
  role: WorkspaceRole;
  joined_at: string;
};

export type Project = {
  id: string;
  workspace_id: string;
  owner_id: string;
  name: string;
  description: string | null;
  category: string;
  status: ProjectStatus;
  priority: PriorityLevel;
  github_repo_full_name: string | null;
  target_date: string | null;
  progress_percent: number;
  created_at: string;
  updated_at: string;
};

export type Task = {
  id: string;
  workspace_id: string;
  project_id: string | null;
  creator_id: string;
  assignee_id: string | null;
  title: string;
  description: string | null;
  status: TaskStatus;
  priority: PriorityLevel;
  /** Date-only deadline (YYYY-MM-DD), stored as PostgreSQL DATE. */
  due_date: string | null;
  completed_at: string | null;
  position: number;
  created_at: string;
  updated_at: string;
};

export type Subtask = {
  id: string;
  task_id: string;
  workspace_id: string;
  title: string;
  is_completed: boolean;
  position: number;
  created_at: string;
  updated_at: string;
};

export type Note = {
  id: string;
  workspace_id: string;
  project_id: string | null;
  author_id: string;
  title: string;
  content: string;
  created_at: string;
  updated_at: string;
};

export type NoteLink = {
  id: string;
  note_id: string;
  workspace_id: string;
  label: string;
  url: string;
  position: number;
  created_at: string;
  updated_at: string;
};

export type Attachment = {
  id: string;
  workspace_id: string;
  note_id: string | null;
  project_id: string | null;
  uploader_id: string;
  file_name: string;
  storage_bucket: string;
  storage_path: string;
  mime_type: string | null;
  size_bytes: number;
  created_at: string;
  updated_at: string;
};

export type ActivityLog = {
  id: string;
  workspace_id: string;
  actor_id: string | null;
  entity_type: ActivityEntityType;
  entity_id: string | null;
  action: string;
  target_label: string;
  context_label: string;
  metadata: Json;
  created_at: string;
};

/**
 * Full database row for `public.workspace_invitations` (including `token_hash`).
 * Note: `token_hash` is revoked from authenticated SELECT grants; use
 * `WorkspaceInvitationPublic` / `list_workspace_invitations` RPC on the client.
 */
export type WorkspaceInvitation = {
  id: string;
  workspace_id: string;
  invited_by: string;
  email: string;
  role: InvitableWorkspaceRole;
  token_hash: string;
  status: InvitationStatus;
  expires_at: string;
  accepted_by: string | null;
  accepted_at: string | null;
  created_at: string;
  updated_at: string;
};

export type WorkspaceInvitationPublic = Omit<WorkspaceInvitation, 'token_hash'>;

export type Database = {
  public: {
    Tables: {
      profiles: {
        Row: Profile;
        Insert: {
          id: string;
          email: string;
          full_name?: string | null;
          avatar_url?: string | null;
          github_username?: string | null;
          role_title?: string | null;
          theme_preference?: ThemePreference;
          timezone?: string;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          email?: string;
          full_name?: string | null;
          avatar_url?: string | null;
          github_username?: string | null;
          role_title?: string | null;
          theme_preference?: ThemePreference;
          timezone?: string;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      workspaces: {
        Row: Workspace;
        Insert: {
          id?: string;
          owner_id: string;
          name: string;
          slug: string;
          description?: string | null;
          is_personal?: boolean;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          owner_id?: string;
          name?: string;
          slug?: string;
          description?: string | null;
          is_personal?: boolean;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'workspaces_owner_id_fkey';
            columns: ['owner_id'];
            isOneToOne: false;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
        ];
      };
      workspace_members: {
        Row: WorkspaceMember;
        Insert: {
          id?: string;
          workspace_id: string;
          user_id: string;
          role?: WorkspaceRole;
          joined_at?: string;
        };
        Update: {
          id?: string;
          workspace_id?: string;
          user_id?: string;
          role?: WorkspaceRole;
          joined_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'workspace_members_workspace_id_fkey';
            columns: ['workspace_id'];
            isOneToOne: false;
            referencedRelation: 'workspaces';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'workspace_members_user_id_fkey';
            columns: ['user_id'];
            isOneToOne: false;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
        ];
      };
      projects: {
        Row: Project;
        Insert: {
          id?: string;
          workspace_id: string;
          owner_id: string;
          name: string;
          description?: string | null;
          category?: string;
          status?: ProjectStatus;
          priority?: PriorityLevel;
          github_repo_full_name?: string | null;
          target_date?: string | null;
          progress_percent?: number;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          workspace_id?: string;
          owner_id?: string;
          name?: string;
          description?: string | null;
          category?: string;
          status?: ProjectStatus;
          priority?: PriorityLevel;
          github_repo_full_name?: string | null;
          target_date?: string | null;
          progress_percent?: number;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'projects_workspace_id_fkey';
            columns: ['workspace_id'];
            isOneToOne: false;
            referencedRelation: 'workspaces';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'projects_owner_id_fkey';
            columns: ['owner_id'];
            isOneToOne: false;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
        ];
      };
      tasks: {
        Row: Task;
        Insert: {
          id?: string;
          workspace_id: string;
          project_id?: string | null;
          creator_id: string;
          assignee_id?: string | null;
          title: string;
          description?: string | null;
          status?: TaskStatus;
          priority?: PriorityLevel;
          due_date?: string | null;
          completed_at?: string | null;
          position?: number;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          workspace_id?: string;
          project_id?: string | null;
          creator_id?: string;
          assignee_id?: string | null;
          title?: string;
          description?: string | null;
          status?: TaskStatus;
          priority?: PriorityLevel;
          due_date?: string | null;
          completed_at?: string | null;
          position?: number;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'tasks_workspace_id_fkey';
            columns: ['workspace_id'];
            isOneToOne: false;
            referencedRelation: 'workspaces';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'tasks_project_id_fkey';
            columns: ['project_id'];
            isOneToOne: false;
            referencedRelation: 'projects';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'tasks_creator_id_fkey';
            columns: ['creator_id'];
            isOneToOne: false;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'tasks_assignee_id_fkey';
            columns: ['assignee_id'];
            isOneToOne: false;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
        ];
      };
      subtasks: {
        Row: Subtask;
        Insert: {
          id?: string;
          task_id: string;
          workspace_id: string;
          title: string;
          is_completed?: boolean;
          position?: number;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          task_id?: string;
          workspace_id?: string;
          title?: string;
          is_completed?: boolean;
          position?: number;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'subtasks_task_id_fkey';
            columns: ['task_id'];
            isOneToOne: false;
            referencedRelation: 'tasks';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'subtasks_workspace_id_fkey';
            columns: ['workspace_id'];
            isOneToOne: false;
            referencedRelation: 'workspaces';
            referencedColumns: ['id'];
          },
        ];
      };
      notes: {
        Row: Note;
        Insert: {
          id?: string;
          workspace_id: string;
          project_id?: string | null;
          author_id: string;
          title: string;
          content?: string;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          workspace_id?: string;
          project_id?: string | null;
          author_id?: string;
          title?: string;
          content?: string;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'notes_workspace_id_fkey';
            columns: ['workspace_id'];
            isOneToOne: false;
            referencedRelation: 'workspaces';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'notes_project_id_fkey';
            columns: ['project_id'];
            isOneToOne: false;
            referencedRelation: 'projects';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'notes_author_id_fkey';
            columns: ['author_id'];
            isOneToOne: false;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
        ];
      };
      note_links: {
        Row: NoteLink;
        Insert: {
          id?: string;
          note_id: string;
          workspace_id: string;
          label: string;
          url: string;
          position?: number;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          note_id?: string;
          workspace_id?: string;
          label?: string;
          url?: string;
          position?: number;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'note_links_note_id_fkey';
            columns: ['note_id'];
            isOneToOne: false;
            referencedRelation: 'notes';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'note_links_workspace_id_fkey';
            columns: ['workspace_id'];
            isOneToOne: false;
            referencedRelation: 'workspaces';
            referencedColumns: ['id'];
          },
        ];
      };
      attachments: {
        Row: Attachment;
        Insert: {
          id?: string;
          workspace_id: string;
          note_id?: string | null;
          project_id?: string | null;
          uploader_id: string;
          file_name: string;
          storage_bucket?: string;
          storage_path: string;
          mime_type?: string | null;
          size_bytes?: number;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          workspace_id?: string;
          note_id?: string | null;
          project_id?: string | null;
          uploader_id?: string;
          file_name?: string;
          storage_bucket?: string;
          storage_path?: string;
          mime_type?: string | null;
          size_bytes?: number;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'attachments_workspace_id_fkey';
            columns: ['workspace_id'];
            isOneToOne: false;
            referencedRelation: 'workspaces';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'attachments_note_id_fkey';
            columns: ['note_id'];
            isOneToOne: false;
            referencedRelation: 'notes';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'attachments_project_id_fkey';
            columns: ['project_id'];
            isOneToOne: false;
            referencedRelation: 'projects';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'attachments_uploader_id_fkey';
            columns: ['uploader_id'];
            isOneToOne: false;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
        ];
      };
      activity_logs: {
        Row: ActivityLog;
        Insert: {
          id?: string;
          workspace_id: string;
          actor_id?: string | null;
          entity_type: ActivityEntityType;
          entity_id?: string | null;
          action: string;
          target_label: string;
          context_label?: string;
          metadata?: Json;
          created_at?: string;
        };
        Update: {
          id?: string;
          workspace_id?: string;
          actor_id?: string | null;
          entity_type?: ActivityEntityType;
          entity_id?: string | null;
          action?: string;
          target_label?: string;
          context_label?: string;
          metadata?: Json;
          created_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'activity_logs_workspace_id_fkey';
            columns: ['workspace_id'];
            isOneToOne: false;
            referencedRelation: 'workspaces';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'activity_logs_actor_id_fkey';
            columns: ['actor_id'];
            isOneToOne: false;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
        ];
      };
      workspace_invitations: {
        Row: WorkspaceInvitation;
        Insert: {
          id?: string;
          workspace_id: string;
          invited_by: string;
          email: string;
          role?: InvitableWorkspaceRole;
          token_hash: string;
          status?: InvitationStatus;
          expires_at: string;
          accepted_by?: string | null;
          accepted_at?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          workspace_id?: string;
          invited_by?: string;
          email?: string;
          role?: InvitableWorkspaceRole;
          token_hash?: string;
          status?: InvitationStatus;
          expires_at?: string;
          accepted_by?: string | null;
          accepted_at?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'workspace_invitations_workspace_id_fkey';
            columns: ['workspace_id'];
            isOneToOne: false;
            referencedRelation: 'workspaces';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'workspace_invitations_invited_by_fkey';
            columns: ['invited_by'];
            isOneToOne: false;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'workspace_invitations_accepted_by_fkey';
            columns: ['accepted_by'];
            isOneToOne: false;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
        ];
      };
    };
    Views: {
      [_ in never]: never;
    };
    Functions: {
      is_workspace_member: {
        Args: { target_workspace_id: string };
        Returns: boolean;
      };
      has_workspace_write_access: {
        Args: { target_workspace_id: string };
        Returns: boolean;
      };
      is_workspace_owner: {
        Args: { target_workspace_id: string };
        Returns: boolean;
      };
      is_workspace_admin_or_owner: {
        Args: { target_workspace_id: string };
        Returns: boolean;
      };
      is_task_creator: {
        Args: { target_task_id: string };
        Returns: boolean;
      };
      is_note_author: {
        Args: { target_note_id: string };
        Returns: boolean;
      };
      get_workspace_member_profiles: {
        Args: { target_workspace_id: string };
        Returns: WorkspaceMemberProfile[];
      };
      list_workspace_invitations: {
        Args: { target_workspace_id: string };
        Returns: WorkspaceInvitationPublic[];
      };
      accept_workspace_invitation: {
        Args: { p_token: string };
        Returns: {
          workspace_id: string;
          assigned_role: InvitableWorkspaceRole;
        }[];
      };
    };
    Enums: {
      [_ in never]: never;
    };
    CompositeTypes: {
      [_ in never]: never;
    };
  };
};
