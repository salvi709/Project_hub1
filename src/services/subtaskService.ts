import { requireSupabaseClient } from '../lib/supabase';
import type { Subtask } from '../types/database';
import { isValidUuid, ServiceError, toServiceError } from './serviceUtils';

export interface CreateSubtaskRecordInput {
  id?: string;
  taskId: string;
  workspaceId: string;
  title: string;
  isCompleted?: boolean;
  position?: number;
}

export interface UpdateSubtaskRecordInput {
  title?: string;
  isCompleted?: boolean;
  position?: number;
}

export interface SyncSubtaskDraft {
  id: string;
  title: string;
  completed: boolean;
}

export const subtaskService = {
  async listByWorkspace(workspaceId: string): Promise<Subtask[]> {
    const client = await requireSupabaseClient();
    const { data, error } = await client
      .from('subtasks')
      .select('*')
      .eq('workspace_id', workspaceId)
      .order('position', { ascending: true })
      .order('created_at', { ascending: true });

    if (error) {
      throw toServiceError(error, 'Unable to load subtasks.');
    }
    return data ?? [];
  },

  async listByTask(workspaceId: string, taskId: string): Promise<Subtask[]> {
    const client = await requireSupabaseClient();
    const { data, error } = await client
      .from('subtasks')
      .select('*')
      .eq('workspace_id', workspaceId)
      .eq('task_id', taskId)
      .order('position', { ascending: true })
      .order('created_at', { ascending: true });

    if (error) {
      throw toServiceError(error, 'Unable to load task subtasks.');
    }
    return data ?? [];
  },

  async create(input: CreateSubtaskRecordInput): Promise<Subtask> {
    const cleanTitle = input.title.trim();
    if (!cleanTitle) {
      throw new ServiceError('Subtask title is required.');
    }

    const client = await requireSupabaseClient();
    const { data, error } = await client
      .from('subtasks')
      .insert({
        ...(input.id ? { id: input.id } : {}),
        task_id: input.taskId,
        workspace_id: input.workspaceId,
        title: cleanTitle,
        is_completed: Boolean(input.isCompleted),
        position: input.position ?? 0,
      })
      .select('*')
      .single();

    if (error) {
      throw toServiceError(error, 'Unable to create subtask.');
    }
    return data;
  },

  async createMany(items: CreateSubtaskRecordInput[]): Promise<Subtask[]> {
    const validRows = items
      .map((item, index) => ({
        ...(item.id ? { id: item.id } : {}),
        task_id: item.taskId,
        workspace_id: item.workspaceId,
        title: item.title.trim(),
        is_completed: Boolean(item.isCompleted),
        position: item.position ?? index,
      }))
      .filter((row) => row.title.length > 0);

    if (validRows.length === 0) {
      return [];
    }

    const client = await requireSupabaseClient();
    const { data, error } = await client
      .from('subtasks')
      .insert(validRows)
      .select('*');

    if (error) {
      throw toServiceError(error, 'Unable to create subtasks.');
    }
    return data ?? [];
  },

  async update(
    workspaceId: string,
    subtaskId: string,
    updates: UpdateSubtaskRecordInput
  ): Promise<Subtask> {
    const patch: {
      title?: string;
      is_completed?: boolean;
      position?: number;
    } = {};

    if (updates.title !== undefined) {
      const cleanTitle = updates.title.trim();
      if (!cleanTitle) {
        throw new ServiceError('Subtask title cannot be empty.');
      }
      patch.title = cleanTitle;
    }
    if (updates.isCompleted !== undefined) {
      patch.is_completed = updates.isCompleted;
    }
    if (updates.position !== undefined) {
      patch.position = updates.position;
    }

    const client = await requireSupabaseClient();
    const { data, error } = await client
      .from('subtasks')
      .update(patch)
      .eq('workspace_id', workspaceId)
      .eq('id', subtaskId)
      .select('*')
      .single();

    if (error) {
      throw toServiceError(error, 'Unable to update subtask.');
    }
    return data;
  },

  async toggle(workspaceId: string, subtaskId: string, nextCompleted: boolean): Promise<Subtask> {
    return this.update(workspaceId, subtaskId, { isCompleted: nextCompleted });
  },

  async delete(workspaceId: string, subtaskId: string): Promise<void> {
    const client = await requireSupabaseClient();
    const { error } = await client
      .from('subtasks')
      .delete()
      .eq('workspace_id', workspaceId)
      .eq('id', subtaskId);

    if (error) {
      throw toServiceError(error, 'Unable to delete subtask.');
    }
  },

  /**
   * Synchronizes a task's subtask checklist from a dialog edit form against
   * existing database rows (insert new, update changed, delete removed).
   */
  async syncForTask(
    workspaceId: string,
    taskId: string,
    desired: SyncSubtaskDraft[]
  ): Promise<Subtask[]> {
    const existing = await this.listByTask(workspaceId, taskId);
    const existingById = new Map(existing.map((row) => [row.id, row]));
    const keptIds = new Set<string>();

    const toCreate: CreateSubtaskRecordInput[] = [];
    const toUpdate: { id: string; updates: UpdateSubtaskRecordInput }[] = [];

    desired.forEach((item, index) => {
      const cleanTitle = item.title.trim();
      if (!cleanTitle) return;

      const existingRow = existingById.get(item.id);
      if (existingRow) {
        keptIds.add(existingRow.id);
        if (
          existingRow.title !== cleanTitle ||
          existingRow.is_completed !== item.completed ||
          existingRow.position !== index
        ) {
          toUpdate.push({
            id: existingRow.id,
            updates: {
              title: cleanTitle,
              isCompleted: item.completed,
              position: index,
            },
          });
        }
      } else {
        toCreate.push({
          ...(isValidUuid(item.id) ? { id: item.id } : {}),
          workspaceId,
          taskId,
          title: cleanTitle,
          isCompleted: item.completed,
          position: index,
        });
      }
    });

    const toDelete = existing.filter((row) => !keptIds.has(row.id));

    if (toDelete.length > 0) {
      const client = await requireSupabaseClient();
      const { error } = await client
        .from('subtasks')
        .delete()
        .eq('workspace_id', workspaceId)
        .in(
          'id',
          toDelete.map((row) => row.id)
        );
      if (error) {
        throw toServiceError(error, 'Unable to remove deleted subtasks.');
      }
    }

    await Promise.all(toUpdate.map((entry) => this.update(workspaceId, entry.id, entry.updates)));

    if (toCreate.length > 0) {
      await this.createMany(toCreate);
    }

    return this.listByTask(workspaceId, taskId);
  },
};
