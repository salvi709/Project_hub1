import type {
  ActivityEntityType,
  ActivityLog,
  Note,
  NoteLink,
  Project,
  Subtask,
  Task,
} from '../types/database';
import type {
  WorkspaceActivityItem,
  WorkspaceNote,
  WorkspaceProject,
  WorkspaceSubtask,
  WorkspaceTask,
} from '../types/domain';
import { formatShortDate, isTodayISO, toISODate } from '../lib/date';

const ISO_DATE_ONLY_REGEX = /^\d{4}-\d{2}-\d{2}$/;

/**
 * Extracts a YYYY-MM-DD calendar date from a DATE or TIMESTAMPTZ string.
 */
export function extractDateOnly(raw: string | null | undefined): string {
  if (!raw) return '';
  const trimmed = raw.trim();
  if (ISO_DATE_ONLY_REGEX.test(trimmed)) {
    return trimmed;
  }
  const isoPrefix = trimmed.slice(0, 10);
  if (ISO_DATE_ONLY_REGEX.test(isoPrefix)) {
    return isoPrefix;
  }
  const parsed = new Date(trimmed);
  if (Number.isNaN(parsed.getTime())) {
    return '';
  }
  return toISODate(parsed);
}

/**
 * Normalizes a frontend date input into a strict YYYY-MM-DD string or null for PostgreSQL DATE columns.
 */
export function normalizeNullableDate(raw: string | null | undefined): string | null {
  if (!raw) return null;
  const dateOnly = extractDateOnly(raw);
  return dateOnly || null;
}

export function formatActivityTimestamp(rawIso: string): string {
  const parsed = new Date(rawIso);
  if (Number.isNaN(parsed.getTime())) {
    return rawIso;
  }
  const isoDate = toISODate(parsed);
  const timeText = parsed.toLocaleTimeString('en-US', {
    hour: 'numeric',
    minute: '2-digit',
  });
  if (isTodayISO(isoDate)) {
    return `Today · ${timeText}`;
  }
  return `${formatShortDate(isoDate)} · ${timeText}`;
}

export function mapActivityEntityToCategory(
  entityType: ActivityEntityType
): WorkspaceActivityItem['category'] {
  switch (entityType) {
    case 'project':
      return 'project';
    case 'note':
    case 'note_link':
    case 'attachment':
      return 'note';
    case 'task':
    case 'subtask':
    default:
      return 'task';
  }
}

export function mapProjectRowToDomain(row: Project): WorkspaceProject {
  return {
    id: row.id,
    name: row.name,
    description: row.description ?? '',
    category: row.category || 'General',
    status: row.status,
    priority: row.priority,
    githubRepo: row.github_repo_full_name ?? undefined,
    targetDate: extractDateOnly(row.target_date),
    createdAt: extractDateOnly(row.created_at),
    updatedAt: extractDateOnly(row.updated_at),
    isSample: false,
  };
}

export function mapSubtaskRowToDomain(row: Subtask): WorkspaceSubtask {
  return {
    id: row.id,
    title: row.title,
    completed: row.is_completed,
  };
}

export function mapTaskRowToDomain(row: Task, subtaskRows: Subtask[]): WorkspaceTask {
  const sortedSubtasks = [...subtaskRows].sort((a, b) => a.position - b.position);
  return {
    id: row.id,
    title: row.title,
    description: row.description ?? undefined,
    projectId: row.project_id,
    status: row.status,
    priority: row.priority,
    dueDate: extractDateOnly(row.due_date),
    subtasks: sortedSubtasks.map(mapSubtaskRowToDomain),
    createdAt: extractDateOnly(row.created_at),
    updatedAt: extractDateOnly(row.updated_at),
    isSample: false,
  };
}

export function mapNoteRowToDomain(row: Note, linkRows: NoteLink[]): WorkspaceNote {
  const sortedLinks = [...linkRows].sort((a, b) => a.position - b.position);
  return {
    id: row.id,
    title: row.title,
    content: row.content,
    projectId: row.project_id,
    resourceLinks: sortedLinks.map((link) => ({
      label: link.label,
      url: link.url,
    })),
    // Real binary attachments live in Supabase Storage (Phase 4+).
    attachmentNames: [],
    updatedAt: extractDateOnly(row.updated_at),
    isSample: false,
  };
}

export function mapActivityRowToDomain(
  row: ActivityLog,
  currentUserId?: string
): WorkspaceActivityItem {
  const actor =
    row.actor_id && currentUserId && row.actor_id === currentUserId
      ? 'You'
      : row.actor_id
      ? 'Workspace member'
      : 'System';

  return {
    id: row.id,
    actor,
    action: row.action,
    target: row.target_label,
    context: row.context_label || 'Workspace',
    timestamp: formatActivityTimestamp(row.created_at),
    category: mapActivityEntityToCategory(row.entity_type),
    isSample: false,
  };
}
