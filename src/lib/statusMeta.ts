import type { PriorityLevel, ProjectStatus } from '../types/database';
import type { LegacyTaskStatus, WorkspaceTaskStatus } from '../types/domain';

export type BadgeTone =
  | 'neutral'
  | 'accent'
  | 'peach'
  | 'mint'
  | 'sky'
  | 'success'
  | 'warning'
  | 'error'
  | 'info';

export const PROJECT_STATUS_META: Record<
  ProjectStatus,
  { label: string; variant: BadgeTone }
> = {
  planning: { label: 'Planning', variant: 'sky' },
  active: { label: 'Active', variant: 'accent' },
  on_hold: { label: 'On Hold', variant: 'peach' },
  completed: { label: 'Completed', variant: 'mint' },
  archived: { label: 'Archived', variant: 'neutral' },
};

/**
 * Canonical task workflow ordering aligned with `public.tasks.status`.
 */
export const TASK_STATUS_ORDER: readonly WorkspaceTaskStatus[] = [
  'backlog',
  'todo',
  'in_progress',
  'review',
  'done',
] as const;

export const TASK_STATUS_META: Record<
  WorkspaceTaskStatus,
  { label: string; variant: BadgeTone }
> = {
  backlog: { label: 'Backlog', variant: 'neutral' },
  todo: { label: 'To Do', variant: 'accent' },
  in_progress: { label: 'In Progress', variant: 'sky' },
  review: { label: 'Review', variant: 'peach' },
  done: { label: 'Done', variant: 'mint' },
};

export const PRIORITY_META: Record<
  PriorityLevel,
  { label: string; variant: BadgeTone; rank: number }
> = {
  low: { label: 'Low', variant: 'neutral', rank: 1 },
  medium: { label: 'Medium', variant: 'sky', rank: 2 },
  high: { label: 'High', variant: 'peach', rank: 3 },
  urgent: { label: 'Urgent', variant: 'error', rank: 4 },
};

const VALID_TASK_STATUS_SET = new Set<string>(TASK_STATUS_ORDER);

export function isTaskDone(status: WorkspaceTaskStatus): boolean {
  return status === 'done';
}

export interface NormalizedTaskStatusResult {
  status: WorkspaceTaskStatus;
  legacyStatus?: LegacyTaskStatus;
  wasMigrated: boolean;
}

/**
 * Safely migrates legacy task status strings from persisted localStorage data
 * into the standardized workflow without losing the meaning of `on_hold`.
 *
 * - `completed` -> `done`
 * - `on_hold` -> `backlog` with `legacyStatus: 'on_hold'` preserved
 * - Valid workflow statuses pass through untouched
 * - Unknown/corrupted values fall back safely to `todo`
 */
export function normalizeTaskStatus(
  rawStatus: unknown,
  existingLegacyStatus?: unknown
): NormalizedTaskStatusResult {
  const preservedLegacy: LegacyTaskStatus | undefined =
    existingLegacyStatus === 'on_hold' ? 'on_hold' : undefined;

  if (typeof rawStatus === 'string') {
    if (rawStatus === 'completed') {
      return { status: 'done', legacyStatus: undefined, wasMigrated: true };
    }
    if (rawStatus === 'on_hold') {
      return { status: 'backlog', legacyStatus: 'on_hold', wasMigrated: true };
    }
    if (VALID_TASK_STATUS_SET.has(rawStatus)) {
      const status = rawStatus as WorkspaceTaskStatus;
      return {
        status,
        legacyStatus: status === 'backlog' ? preservedLegacy : undefined,
        wasMigrated: false,
      };
    }
  }

  return { status: 'todo', legacyStatus: undefined, wasMigrated: true };
}

export interface ProjectProgressCounts {
  total: number;
  done: number;
  review: number;
  inProgress: number;
}

/**
 * Matches PostgreSQL `public.compute_project_progress` exactly so frontend
 * previews and database-maintained `projects.progress_percent` never diverge.
 */
export function calculateProjectProgress(
  projectStatus: ProjectStatus,
  counts: ProjectProgressCounts
): number {
  if (projectStatus === 'completed') return 100;
  if (counts.total === 0) return projectStatus === 'active' ? 15 : 0;
  const weighted = counts.done + counts.review * 0.75 + counts.inProgress * 0.4;
  return Math.min(100, Math.max(0, Math.round((weighted / counts.total) * 100)));
}
