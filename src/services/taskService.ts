import { requireSupabaseClient } from '../lib/supabase';
import type { PriorityLevel, Task, TaskStatus } from '../types/database';
import { normalizeNullableDate } from './mappers';
import { ServiceError, toServiceError } from './serviceUtils';

export interface CreateTaskRecordInput {
  id?: string;
  workspaceId: string;
  creatorId: string;
  projectId?: string | null;
  assigneeId?: string | null;
  title: string;
  description?: string | null;
  status?: TaskStatus;
  priority?: PriorityLevel;
  dueDate?: string | null;
  position?: number;
}

export interface UpdateTaskRecordInput {
  projectId?: string | null;
  assigneeId?: string | null;
  title?: string;
  description?: string | null;
  status?: TaskStatus;
  priority?: PriorityLevel;
  dueDate?: string | null;
  position?: number;
}

export const taskService = {
  async list(workspaceId: string): Promise<Task[]> {
    const client = await requireSupabaseClient();
    const { data, error } = await client
      .from('tasks')
      .select('*')
      .eq('workspace_id', workspaceId)
      .order('created_at', { ascending: false });

    if (error) {
      throw toServiceError(error, 'Unable to load tasks.');
    }
    return data ?? [];
  },

  async getById(workspaceId: string, taskId: string): Promise<Task | null> {
    const client = await requireSupabaseClient();
    const { data, error } = await client
      .from('tasks')
      .select('*')
      .eq('workspace_id', workspaceId)
      .eq('id', taskId)
      .maybeSingle();

    if (error) {
      throw toServiceError(error, 'Unable to load task.');
    }
    return data;
  },

  async create(input: CreateTaskRecordInput): Promise<Task> {
    const cleanTitle = input.title.trim();
    if (!cleanTitle) {
      throw new ServiceError('Task title is required.');
    }

    const client = await requireSupabaseClient();
    const { data, error } = await client
      .from('tasks')
      .insert({
        ...(input.id ? { id: input.id } : {}),
        workspace_id: input.workspaceId,
        creator_id: input.creatorId,
        project_id: input.projectId ?? null,
        assignee_id: input.assigneeId ?? null,
        title: cleanTitle,
        description: input.description?.trim() || null,
        status: input.status ?? 'todo',
        priority: input.priority ?? 'medium',
        due_date: normalizeNullableDate(input.dueDate),
        position: input.position ?? 0,
      })
      .select('*')
      .single();

    if (error) {
      throw toServiceError(error, 'Unable to create task.');
    }
    return data;
  },

  async update(
    workspaceId: string,
    taskId: string,
    updates: UpdateTaskRecordInput
  ): Promise<Task> {
    // Immutable columns (workspace_id, creator_id) are intentionally excluded.
    const patch: {
      project_id?: string | null;
      assignee_id?: string | null;
      title?: string;
      description?: string | null;
      status?: TaskStatus;
      priority?: PriorityLevel;
      due_date?: string | null;
      position?: number;
    } = {};

    if (updates.title !== undefined) {
      const cleanTitle = updates.title.trim();
      if (!cleanTitle) {
        throw new ServiceError('Task title cannot be empty.');
      }
      patch.title = cleanTitle;
    }
    if (updates.description !== undefined) {
      patch.description = updates.description?.trim() || null;
    }
    if (updates.projectId !== undefined) {
      patch.project_id = updates.projectId;
    }
    if (updates.assigneeId !== undefined) {
      patch.assignee_id = updates.assigneeId;
    }
    if (updates.status !== undefined) {
      patch.status = updates.status;
    }
    if (updates.priority !== undefined) {
      patch.priority = updates.priority;
    }
    if (updates.dueDate !== undefined) {
      patch.due_date = normalizeNullableDate(updates.dueDate);
    }
    if (updates.position !== undefined) {
      patch.position = updates.position;
    }

    const client = await requireSupabaseClient();
    const { data, error } = await client
      .from('tasks')
      .update(patch)
      .eq('workspace_id', workspaceId)
      .eq('id', taskId)
      .select('*')
      .single();

    if (error) {
      throw toServiceError(error, 'Unable to update task.');
    }
    return data;
  },

  async moveStatus(workspaceId: string, taskId: string, status: TaskStatus): Promise<Task> {
    return this.update(workspaceId, taskId, { status });
  },

  async delete(workspaceId: string, taskId: string): Promise<void> {
    const client = await requireSupabaseClient();
    const { error } = await client
      .from('tasks')
      .delete()
      .eq('workspace_id', workspaceId)
      .eq('id', taskId);

    if (error) {
      throw toServiceError(error, 'Unable to delete task.');
    }
  },
};
