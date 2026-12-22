import { requireSupabaseClient } from '../lib/supabase';
import type { ActivityEntityType, ActivityLog, Json } from '../types/database';
import { ServiceError, toServiceError } from './serviceUtils';

export interface AppendActivityLogInput {
  id?: string;
  workspaceId: string;
  actorId: string;
  entityType: ActivityEntityType;
  entityId?: string | null;
  action: string;
  targetLabel: string;
  contextLabel?: string;
  metadata?: Json;
}

/**
 * Append-only client wrapper for `public.activity_logs`.
 * Matches RLS: SELECT and INSERT are allowed for workspace members/writers;
 * UPDATE and DELETE are intentionally omitted because activity logs are immutable.
 */
export const activityLogService = {
  async list(workspaceId: string, limit = 30): Promise<ActivityLog[]> {
    const client = await requireSupabaseClient();
    const { data, error } = await client
      .from('activity_logs')
      .select('*')
      .eq('workspace_id', workspaceId)
      .order('created_at', { ascending: false })
      .limit(limit);

    if (error) {
      throw toServiceError(error, 'Unable to load workspace activity.');
    }
    return data ?? [];
  },

  async append(input: AppendActivityLogInput): Promise<ActivityLog> {
    const cleanAction = input.action.trim();
    const cleanTarget = input.targetLabel.trim();
    if (!cleanAction || !cleanTarget) {
      throw new ServiceError('Activity action and target label are required.');
    }

    const client = await requireSupabaseClient();
    const { data, error } = await client
      .from('activity_logs')
      .insert({
        ...(input.id ? { id: input.id } : {}),
        workspace_id: input.workspaceId,
        actor_id: input.actorId,
        entity_type: input.entityType,
        entity_id: input.entityId ?? null,
        action: cleanAction,
        target_label: cleanTarget,
        context_label: input.contextLabel?.trim() || '',
        metadata: input.metadata ?? {},
      })
      .select('*')
      .single();

    if (error) {
      throw toServiceError(error, 'Unable to record activity log entry.');
    }
    return data;
  },
};
