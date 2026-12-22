import { requireSupabaseClient } from '../lib/supabase';
import type { Note } from '../types/database';
import { ServiceError, toServiceError } from './serviceUtils';

export interface CreateNoteRecordInput {
  id?: string;
  workspaceId: string;
  authorId: string;
  projectId?: string | null;
  title: string;
  content?: string;
}

export interface UpdateNoteRecordInput {
  projectId?: string | null;
  title?: string;
  content?: string;
}

export const noteService = {
  async list(workspaceId: string): Promise<Note[]> {
    const client = await requireSupabaseClient();
    const { data, error } = await client
      .from('notes')
      .select('*')
      .eq('workspace_id', workspaceId)
      .order('updated_at', { ascending: false });

    if (error) {
      throw toServiceError(error, 'Unable to load notes.');
    }
    return data ?? [];
  },

  async getById(workspaceId: string, noteId: string): Promise<Note | null> {
    const client = await requireSupabaseClient();
    const { data, error } = await client
      .from('notes')
      .select('*')
      .eq('workspace_id', workspaceId)
      .eq('id', noteId)
      .maybeSingle();

    if (error) {
      throw toServiceError(error, 'Unable to load note.');
    }
    return data;
  },

  async create(input: CreateNoteRecordInput): Promise<Note> {
    const cleanTitle = input.title.trim();
    if (!cleanTitle) {
      throw new ServiceError('Note title is required.');
    }

    const client = await requireSupabaseClient();
    const { data, error } = await client
      .from('notes')
      .insert({
        ...(input.id ? { id: input.id } : {}),
        workspace_id: input.workspaceId,
        author_id: input.authorId,
        project_id: input.projectId ?? null,
        title: cleanTitle,
        content: input.content ?? '',
      })
      .select('*')
      .single();

    if (error) {
      throw toServiceError(error, 'Unable to create note.');
    }
    return data;
  },

  async update(
    workspaceId: string,
    noteId: string,
    updates: UpdateNoteRecordInput
  ): Promise<Note> {
    // Immutable columns (workspace_id, author_id) are intentionally excluded.
    const patch: {
      project_id?: string | null;
      title?: string;
      content?: string;
    } = {};

    if (updates.title !== undefined) {
      const cleanTitle = updates.title.trim();
      if (!cleanTitle) {
        throw new ServiceError('Note title cannot be empty.');
      }
      patch.title = cleanTitle;
    }
    if (updates.content !== undefined) {
      patch.content = updates.content;
    }
    if (updates.projectId !== undefined) {
      patch.project_id = updates.projectId;
    }

    const client = await requireSupabaseClient();
    const { data, error } = await client
      .from('notes')
      .update(patch)
      .eq('workspace_id', workspaceId)
      .eq('id', noteId)
      .select('*')
      .single();

    if (error) {
      throw toServiceError(error, 'Unable to update note.');
    }
    return data;
  },

  async delete(workspaceId: string, noteId: string): Promise<void> {
    const client = await requireSupabaseClient();
    const { error } = await client
      .from('notes')
      .delete()
      .eq('workspace_id', workspaceId)
      .eq('id', noteId);

    if (error) {
      throw toServiceError(error, 'Unable to delete note.');
    }
  },
};
