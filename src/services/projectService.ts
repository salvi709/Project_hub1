import { requireSupabaseClient } from '../lib/supabase';
import type { PriorityLevel, Project, ProjectStatus } from '../types/database';
import { normalizeNullableDate } from './mappers';
import { ServiceError, toServiceError } from './serviceUtils';

export interface CreateProjectRecordInput {
  id?: string;
  workspaceId: string;
  ownerId: string;
  name: string;
  description?: string | null;
  category?: string;
  status?: ProjectStatus;
  priority?: PriorityLevel;
  githubRepo?: string | null;
  targetDate?: string | null;
}

export interface UpdateProjectRecordInput {
  name?: string;
  description?: string | null;
  category?: string;
  status?: ProjectStatus;
  priority?: PriorityLevel;
  githubRepo?: string | null;
  targetDate?: string | null;
}

export const projectService = {
  async list(workspaceId: string): Promise<Project[]> {
    const client = await requireSupabaseClient();
    const { data, error } = await client
      .from('projects')
      .select('*')
      .eq('workspace_id', workspaceId)
      .order('created_at', { ascending: false });

    if (error) {
      throw toServiceError(error, 'Unable to load projects.');
    }
    return data ?? [];
  },

  async getById(workspaceId: string, projectId: string): Promise<Project | null> {
    const client = await requireSupabaseClient();
    const { data, error } = await client
      .from('projects')
      .select('*')
      .eq('workspace_id', workspaceId)
      .eq('id', projectId)
      .maybeSingle();

    if (error) {
      throw toServiceError(error, 'Unable to load project.');
    }
    return data;
  },

  async create(input: CreateProjectRecordInput): Promise<Project> {
    const cleanName = input.name.trim();
    if (!cleanName) {
      throw new ServiceError('Project name is required.');
    }

    const client = await requireSupabaseClient();
    const { data, error } = await client
      .from('projects')
      .insert({
        ...(input.id ? { id: input.id } : {}),
        workspace_id: input.workspaceId,
        owner_id: input.ownerId,
        name: cleanName,
        description: input.description?.trim() || null,
        category: input.category?.trim() || 'General',
        status: input.status ?? 'active',
        priority: input.priority ?? 'medium',
        github_repo_full_name: input.githubRepo?.trim() || null,
        target_date: normalizeNullableDate(input.targetDate),
      })
      .select('*')
      .single();

    if (error) {
      throw toServiceError(error, 'Unable to create project.');
    }
    return data;
  },

  async update(
    workspaceId: string,
    projectId: string,
    updates: UpdateProjectRecordInput
  ): Promise<Project> {
    // Immutable columns (workspace_id, owner_id) are intentionally excluded.
    const patch: {
      name?: string;
      description?: string | null;
      category?: string;
      status?: ProjectStatus;
      priority?: PriorityLevel;
      github_repo_full_name?: string | null;
      target_date?: string | null;
    } = {};

    if (updates.name !== undefined) {
      const cleanName = updates.name.trim();
      if (!cleanName) {
        throw new ServiceError('Project name cannot be empty.');
      }
      patch.name = cleanName;
    }
    if (updates.description !== undefined) {
      patch.description = updates.description?.trim() || null;
    }
    if (updates.category !== undefined) {
      patch.category = updates.category.trim() || 'General';
    }
    if (updates.status !== undefined) {
      patch.status = updates.status;
    }
    if (updates.priority !== undefined) {
      patch.priority = updates.priority;
    }
    if (updates.githubRepo !== undefined) {
      patch.github_repo_full_name = updates.githubRepo?.trim() || null;
    }
    if (updates.targetDate !== undefined) {
      patch.target_date = normalizeNullableDate(updates.targetDate);
    }

    const client = await requireSupabaseClient();
    const { data, error } = await client
      .from('projects')
      .update(patch)
      .eq('workspace_id', workspaceId)
      .eq('id', projectId)
      .select('*')
      .single();

    if (error) {
      throw toServiceError(error, 'Unable to update project.');
    }
    return data;
  },

  async delete(workspaceId: string, projectId: string): Promise<void> {
    const client = await requireSupabaseClient();
    const { error } = await client
      .from('projects')
      .delete()
      .eq('workspace_id', workspaceId)
      .eq('id', projectId);

    if (error) {
      throw toServiceError(error, 'Unable to delete project.');
    }
  },
};
