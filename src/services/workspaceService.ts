import { requireSupabaseClient } from '../lib/supabase';
import type { Workspace } from '../types/database';
import { ServiceError, toServiceError } from './serviceUtils';

export const workspaceService = {
  async getPersonalWorkspace(userId: string): Promise<Workspace | null> {
    const client = await requireSupabaseClient();

    const { data: personal, error: personalError } = await client
      .from('workspaces')
      .select('*')
      .eq('owner_id', userId)
      .eq('is_personal', true)
      .order('created_at', { ascending: true })
      .limit(1)
      .maybeSingle();

    if (personalError) {
      throw toServiceError(personalError, 'Unable to load your personal workspace.');
    }
    if (personal) {
      return personal;
    }

    // Fall back to any workspace owned by the user if no personal flag is set.
    const { data: fallback, error: fallbackError } = await client
      .from('workspaces')
      .select('*')
      .eq('owner_id', userId)
      .order('created_at', { ascending: true })
      .limit(1)
      .maybeSingle();

    if (fallbackError) {
      throw toServiceError(fallbackError, 'Unable to load your workspace.');
    }
    return fallback;
  },

  async ensurePersonalWorkspace(userId: string): Promise<Workspace> {
    if (!userId) {
      throw new ServiceError('Authentication required to initialize your workspace.', {
        isAuthError: true,
        status: 401,
      });
    }

    const existing = await this.getPersonalWorkspace(userId);
    if (existing) {
      return existing;
    }

    const client = await requireSupabaseClient();
    const slug = `personal-${userId.replace(/-/g, '')}`;

    const { data: created, error: createError } = await client
      .from('workspaces')
      .insert({
        owner_id: userId,
        name: 'Personal Workspace',
        slug,
        description: 'Default personal workspace for projects and tasks',
        is_personal: true,
      })
      .select('*')
      .single();

    let workspace = created;

    if (createError) {
      // Handle concurrent signup trigger / tab creation race cleanly.
      if (createError.code === '23505') {
        const retried = await this.getPersonalWorkspace(userId);
        if (retried) {
          workspace = retried;
        } else {
          throw toServiceError(createError, 'Unable to create your personal workspace.');
        }
      } else {
        throw toServiceError(createError, 'Unable to create your personal workspace.');
      }
    }

    if (!workspace) {
      throw new ServiceError('Personal workspace could not be initialized.');
    }

    // Ensure owner membership record exists (idempotent).
    const { error: memberError } = await client.from('workspace_members').insert({
      workspace_id: workspace.id,
      user_id: userId,
      role: 'owner',
    });

    if (memberError && memberError.code !== '23505') {
      throw toServiceError(memberError, 'Unable to initialize workspace ownership membership.');
    }

    return workspace;
  },

  /**
   * Removes user-editable workspace entities inside the given workspace while
   * intentionally leaving append-only `public.activity_logs` untouched (RLS).
   */
  async clearWorkspaceEntities(workspaceId: string): Promise<void> {
    const client = await requireSupabaseClient();

    const { error: linksError } = await client
      .from('note_links')
      .delete()
      .eq('workspace_id', workspaceId);
    if (linksError) {
      throw toServiceError(linksError, 'Unable to clear note links.');
    }

    const { error: notesError } = await client
      .from('notes')
      .delete()
      .eq('workspace_id', workspaceId);
    if (notesError) {
      throw toServiceError(notesError, 'Unable to clear notes.');
    }

    const { error: subtasksError } = await client
      .from('subtasks')
      .delete()
      .eq('workspace_id', workspaceId);
    if (subtasksError) {
      throw toServiceError(subtasksError, 'Unable to clear subtasks.');
    }

    const { error: tasksError } = await client
      .from('tasks')
      .delete()
      .eq('workspace_id', workspaceId);
    if (tasksError) {
      throw toServiceError(tasksError, 'Unable to clear tasks.');
    }

    const { error: projectsError } = await client
      .from('projects')
      .delete()
      .eq('workspace_id', workspaceId);
    if (projectsError) {
      throw toServiceError(projectsError, 'Unable to clear projects.');
    }
  },
};
