import { requireSupabaseClient } from '../lib/supabase';
import { normalizeExternalUrl } from '../lib/url';
import type { NoteLink } from '../types/database';
import { ServiceError, toServiceError } from './serviceUtils';

export interface CreateNoteLinkRecordInput {
  id?: string;
  noteId: string;
  workspaceId: string;
  label: string;
  url: string;
  position?: number;
}

export interface NoteLinkDraft {
  label: string;
  url: string;
}

export interface UpdateNoteLinkRecordInput {
  label?: string;
  url?: string;
  position?: number;
}

function validateLink(label: string, url: string): { label: string; url: string } {
  const cleanLabel = label.trim();
  if (!cleanLabel) {
    throw new ServiceError('Resource link label is required.');
  }
  const normalized = normalizeExternalUrl(url);
  if (!normalized.url || normalized.error) {
    throw new ServiceError(normalized.error ?? 'Only http:// and https:// URLs are allowed.');
  }
  return { label: cleanLabel, url: normalized.url };
}

export const noteLinkService = {
  async listByWorkspace(workspaceId: string): Promise<NoteLink[]> {
    const client = await requireSupabaseClient();
    const { data, error } = await client
      .from('note_links')
      .select('*')
      .eq('workspace_id', workspaceId)
      .order('position', { ascending: true })
      .order('created_at', { ascending: true });

    if (error) {
      throw toServiceError(error, 'Unable to load note resource links.');
    }
    return data ?? [];
  },

  async listByNote(workspaceId: string, noteId: string): Promise<NoteLink[]> {
    const client = await requireSupabaseClient();
    const { data, error } = await client
      .from('note_links')
      .select('*')
      .eq('workspace_id', workspaceId)
      .eq('note_id', noteId)
      .order('position', { ascending: true })
      .order('created_at', { ascending: true });

    if (error) {
      throw toServiceError(error, 'Unable to load resource links for this note.');
    }
    return data ?? [];
  },

  async create(input: CreateNoteLinkRecordInput): Promise<NoteLink> {
    const validated = validateLink(input.label, input.url);
    const client = await requireSupabaseClient();
    const { data, error } = await client
      .from('note_links')
      .insert({
        ...(input.id ? { id: input.id } : {}),
        note_id: input.noteId,
        workspace_id: input.workspaceId,
        label: validated.label,
        url: validated.url,
        position: Math.max(0, input.position ?? 0),
      })
      .select('*')
      .single();

    if (error) {
      throw toServiceError(error, 'Unable to create resource link.');
    }
    return data;
  },

  async createMany(items: CreateNoteLinkRecordInput[]): Promise<NoteLink[]> {
    if (items.length === 0) return [];

    const rows = items.map((item, index) => {
      const validated = validateLink(item.label, item.url);
      return {
        ...(item.id ? { id: item.id } : {}),
        note_id: item.noteId,
        workspace_id: item.workspaceId,
        label: validated.label,
        url: validated.url,
        position: Math.max(0, item.position ?? index),
      };
    });

    const client = await requireSupabaseClient();
    const { data, error } = await client.from('note_links').insert(rows).select('*');

    if (error) {
      throw toServiceError(error, 'Unable to create resource links.');
    }
    return data ?? [];
  },

  async update(
    workspaceId: string,
    linkId: string,
    updates: UpdateNoteLinkRecordInput
  ): Promise<NoteLink> {
    const patch: {
      label?: string;
      url?: string;
      position?: number;
    } = {};

    if (updates.label !== undefined) {
      const cleanLabel = updates.label.trim();
      if (!cleanLabel) {
        throw new ServiceError('Resource link label cannot be empty.');
      }
      patch.label = cleanLabel;
    }
    if (updates.url !== undefined) {
      const normalized = normalizeExternalUrl(updates.url);
      if (!normalized.url || normalized.error) {
        throw new ServiceError(normalized.error ?? 'Only http:// and https:// URLs are allowed.');
      }
      patch.url = normalized.url;
    }
    if (updates.position !== undefined) {
      patch.position = Math.max(0, updates.position);
    }

    const client = await requireSupabaseClient();
    const { data, error } = await client
      .from('note_links')
      .update(patch)
      .eq('workspace_id', workspaceId)
      .eq('id', linkId)
      .select('*')
      .single();

    if (error) {
      throw toServiceError(error, 'Unable to update resource link.');
    }
    return data;
  },

  async delete(workspaceId: string, linkId: string): Promise<void> {
    const client = await requireSupabaseClient();
    const { error } = await client
      .from('note_links')
      .delete()
      .eq('workspace_id', workspaceId)
      .eq('id', linkId);

    if (error) {
      throw toServiceError(error, 'Unable to delete resource link.');
    }
  },

  async replaceForNote(
    workspaceId: string,
    noteId: string,
    links: NoteLinkDraft[]
  ): Promise<NoteLink[]> {
    // Validate every link BEFORE deleting existing records so an invalid URL never wipes saved links.
    const validated = links.map((link, index) => ({
      ...validateLink(link.label, link.url),
      position: index,
    }));

    const existing = await this.listByNote(workspaceId, noteId);
    const sameOrderAndValues =
      existing.length === validated.length &&
      existing.every(
        (row, idx) =>
          row.label === validated[idx].label &&
          row.url === validated[idx].url &&
          row.position === validated[idx].position
      );

    if (sameOrderAndValues) {
      return existing;
    }

    const client = await requireSupabaseClient();
    const { error: deleteError } = await client
      .from('note_links')
      .delete()
      .eq('workspace_id', workspaceId)
      .eq('note_id', noteId);

    if (deleteError) {
      throw toServiceError(deleteError, 'Unable to update note resource links.');
    }

    if (validated.length === 0) {
      return [];
    }

    return this.createMany(
      validated.map((link) => ({
        workspaceId,
        noteId,
        label: link.label,
        url: link.url,
        position: link.position,
      }))
    );
  },
};
