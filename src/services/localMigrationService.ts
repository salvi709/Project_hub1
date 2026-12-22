import type { PriorityLevel, ProjectStatus } from '../types/database';
import type {
  WorkspaceActivityItem,
  WorkspaceNote,
  WorkspaceProject,
  WorkspaceTask,
} from '../types/domain';
import { normalizeTaskStatus } from '../lib/statusMeta';
import { safeReadJson, safeWriteJson } from '../lib/storage';
import { normalizeExternalUrl } from '../lib/url';
import { SAMPLE_PROJECTS } from '../features/projects/sampleProjects';
import { SAMPLE_ACTIVITY, SAMPLE_NOTES, SAMPLE_TASKS } from '../features/tasks/sampleTasks';
import { activityLogService } from './activityLogService';
import { normalizeNullableDate } from './mappers';
import { noteLinkService } from './noteLinkService';
import { noteService } from './noteService';
import { projectService } from './projectService';
import { deterministicUuidFromSeed, toServiceError } from './serviceUtils';
import { subtaskService } from './subtaskService';
import { taskService } from './taskService';
import { workspaceService } from './workspaceService';

export const WORKSPACE_STORAGE_KEY = 'projecthub-workspace-v2';

export function getMigrationBackupKey(userId: string): string {
  return `projecthub-workspace-v2-backup-${userId}`;
}

export function getMigrationLedgerKey(userId: string): string {
  return `projecthub-migration-ledger-v1:${userId}`;
}

export interface LegacyWorkspaceSnapshot {
  projects: WorkspaceProject[];
  tasks: WorkspaceTask[];
  notes: WorkspaceNote[];
  activity: WorkspaceActivityItem[];
}

export interface MigrationLedger {
  version: 1;
  userId: string;
  workspaceId: string;
  status: 'idle' | 'in_progress' | 'partial' | 'completed' | 'failed';
  includeSampleData: boolean;
  lastRunAt: string;
  backupKey: string;
  verifiedCount: number;
  importedIds: {
    projects: string[];
    tasks: string[];
    subtasks: string[];
    notes: string[];
    noteLinks: string[];
    activity: string[];
  };
  warnings: string[];
  lastError: string | null;
}

export interface LocalMigrationCounts {
  projects: number;
  tasks: number;
  subtasks: number;
  notes: number;
  noteLinks: number;
  activity: number;
}

export interface LocalMigrationInspection {
  hasLocalData: boolean;
  hasCorruptData: boolean;
  loadError: string | null;
  hasBackup: boolean;
  customCounts: LocalMigrationCounts;
  sampleCounts: LocalMigrationCounts;
  totalCustomRecords: number;
  totalSampleRecords: number;
  legacyOnHoldTaskCount: number;
  skippedAttachmentNamesCount: number;
  invalidRecordCount: number;
  invalidLinkCount: number;
  ledger: MigrationLedger | null;
  shouldPromptUser: boolean;
}

export interface LocalMigrationOptions {
  userId: string;
  workspaceId?: string;
  includeSampleData: boolean;
}

export interface LocalMigrationResult {
  ok: boolean;
  workspaceId: string;
  status: MigrationLedger['status'];
  backupKey: string;
  importedCounts: LocalMigrationCounts;
  skippedExistingCounts: LocalMigrationCounts;
  warnings: string[];
  verifiedCount: number;
  error: string | null;
}

const KNOWN_SAMPLE_PROJECT_IDS = new Set(SAMPLE_PROJECTS.map((p) => p.id));
const KNOWN_SAMPLE_TASK_IDS = new Set(SAMPLE_TASKS.map((t) => t.id));
const KNOWN_SAMPLE_NOTE_IDS = new Set(SAMPLE_NOTES.map((n) => n.id));
const KNOWN_SAMPLE_ACTIVITY_IDS = new Set(SAMPLE_ACTIVITY.map((a) => a.id));

const VALID_PROJECT_STATUSES = new Set<ProjectStatus>([
  'planning',
  'active',
  'on_hold',
  'completed',
  'archived',
]);
const VALID_PRIORITIES = new Set<PriorityLevel>(['low', 'medium', 'high', 'urgent']);

function emptyCounts(): LocalMigrationCounts {
  return { projects: 0, tasks: 0, subtasks: 0, notes: 0, noteLinks: 0, activity: 0 };
}

function emptyLedger(userId: string, workspaceId: string, includeSampleData: boolean): MigrationLedger {
  return {
    version: 1,
    userId,
    workspaceId,
    status: 'in_progress',
    includeSampleData,
    lastRunAt: new Date().toISOString(),
    backupKey: getMigrationBackupKey(userId),
    verifiedCount: 0,
    importedIds: {
      projects: [],
      tasks: [],
      subtasks: [],
      notes: [],
      noteLinks: [],
      activity: [],
    },
    warnings: [],
    lastError: null,
  };
}

function isLegacyWorkspaceSnapshot(candidate: unknown): candidate is LegacyWorkspaceSnapshot {
  if (!candidate || typeof candidate !== 'object' || Array.isArray(candidate)) return false;
  const record = candidate as Partial<LegacyWorkspaceSnapshot>;
  return (
    Array.isArray(record.projects) &&
    Array.isArray(record.tasks) &&
    Array.isArray(record.notes) &&
    Array.isArray(record.activity)
  );
}

function isMigrationLedger(candidate: unknown): candidate is MigrationLedger {
  if (!candidate || typeof candidate !== 'object' || Array.isArray(candidate)) return false;
  const rec = candidate as Partial<MigrationLedger>;
  return rec.version === 1 && typeof rec.userId === 'string' && typeof rec.workspaceId === 'string';
}

function isRecordObject(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

export function isSampleProjectRecord(project: { id?: unknown; isSample?: unknown }): boolean {
  return (
    project.isSample === true ||
    (typeof project.id === 'string' &&
      (KNOWN_SAMPLE_PROJECT_IDS.has(project.id) || project.id.startsWith('proj-sample-')))
  );
}

export function isSampleTaskRecord(task: { id?: unknown; isSample?: unknown }): boolean {
  return (
    task.isSample === true ||
    (typeof task.id === 'string' &&
      (KNOWN_SAMPLE_TASK_IDS.has(task.id) || task.id.startsWith('task-sample-')))
  );
}

export function isSampleNoteRecord(note: { id?: unknown; isSample?: unknown }): boolean {
  return (
    note.isSample === true ||
    (typeof note.id === 'string' &&
      (KNOWN_SAMPLE_NOTE_IDS.has(note.id) || note.id.startsWith('note-sample-')))
  );
}

export function isSampleActivityRecord(activity: { id?: unknown; isSample?: unknown }): boolean {
  return (
    activity.isSample === true ||
    (typeof activity.id === 'string' &&
      (KNOWN_SAMPLE_ACTIVITY_IDS.has(activity.id) || activity.id.startsWith('act-sample-')))
  );
}

function sanitizeProjectStatus(raw: unknown): ProjectStatus {
  return typeof raw === 'string' && VALID_PROJECT_STATUSES.has(raw as ProjectStatus)
    ? (raw as ProjectStatus)
    : 'active';
}

function sanitizePriority(raw: unknown): PriorityLevel {
  return typeof raw === 'string' && VALID_PRIORITIES.has(raw as PriorityLevel)
    ? (raw as PriorityLevel)
    : 'medium';
}

function safeAddUnique(list: string[], id: string): void {
  if (!list.includes(id)) {
    list.push(id);
  }
}

function readLocalSnapshot(): {
  snapshot: LegacyWorkspaceSnapshot | null;
  error: string | null;
  hadCorruptData: boolean;
} {
  const res = safeReadJson<LegacyWorkspaceSnapshot>(
    WORKSPACE_STORAGE_KEY,
    isLegacyWorkspaceSnapshot
  );
  return {
    snapshot: res.value,
    error: res.error,
    hadCorruptData: res.hadCorruptData,
  };
}

function readLedger(userId: string): MigrationLedger | null {
  return safeReadJson<MigrationLedger>(getMigrationLedgerKey(userId), isMigrationLedger).value;
}

function writeLedger(ledger: MigrationLedger): void {
  safeWriteJson(getMigrationLedgerKey(ledger.userId), ledger);
}

function hasBackupForUser(userId: string): boolean {
  const res = safeReadJson<unknown>(getMigrationBackupKey(userId));
  return res.value !== null;
}

/**
 * Pure inspection helper that analyzes a localStorage snapshot without touching
 * Supabase or mutating browser storage.
 */
export function analyzeLocalSnapshot(
  snapshot: LegacyWorkspaceSnapshot | null,
  options: {
    hasCorruptData?: boolean;
    loadError?: string | null;
    hasBackup?: boolean;
    ledger?: MigrationLedger | null;
  } = {}
): LocalMigrationInspection {
  const customCounts = emptyCounts();
  const sampleCounts = emptyCounts();
  let legacyOnHoldTaskCount = 0;
  let skippedAttachmentNamesCount = 0;
  let invalidRecordCount = 0;
  let invalidLinkCount = 0;

  if (snapshot) {
    for (const rawProject of snapshot.projects as unknown[]) {
      if (!isRecordObject(rawProject) || typeof rawProject.id !== 'string' || typeof rawProject.name !== 'string' || !rawProject.name.trim()) {
        invalidRecordCount++;
        continue;
      }
      if (isSampleProjectRecord(rawProject)) sampleCounts.projects++;
      else customCounts.projects++;
    }

    for (const rawTask of snapshot.tasks as unknown[]) {
      if (!isRecordObject(rawTask) || typeof rawTask.id !== 'string' || typeof rawTask.title !== 'string' || !rawTask.title.trim()) {
        invalidRecordCount++;
        continue;
      }
      const isSample = isSampleTaskRecord(rawTask);
      const bucket = isSample ? sampleCounts : customCounts;
      bucket.tasks++;
      const normalized = normalizeTaskStatus(rawTask.status, rawTask.legacyStatus);
      if (normalized.legacyStatus === 'on_hold' && !isSample) {
        legacyOnHoldTaskCount++;
      }
      if (Array.isArray(rawTask.subtasks)) {
        for (const sub of rawTask.subtasks as unknown[]) {
          if (isRecordObject(sub) && typeof sub.title === 'string' && sub.title.trim()) {
            bucket.subtasks++;
          } else {
            invalidRecordCount++;
          }
        }
      }
    }

    for (const rawNote of snapshot.notes as unknown[]) {
      if (!isRecordObject(rawNote) || typeof rawNote.id !== 'string' || typeof rawNote.title !== 'string' || !rawNote.title.trim()) {
        invalidRecordCount++;
        continue;
      }
      const isSample = isSampleNoteRecord(rawNote);
      const bucket = isSample ? sampleCounts : customCounts;
      bucket.notes++;
      if (Array.isArray(rawNote.resourceLinks)) {
        for (const link of rawNote.resourceLinks as unknown[]) {
          if (
            isRecordObject(link) &&
            typeof link.label === 'string' &&
            link.label.trim() &&
            typeof link.url === 'string'
          ) {
            const norm = normalizeExternalUrl(link.url);
            if (norm.url && !norm.error) {
              bucket.noteLinks++;
            } else {
              invalidLinkCount++;
            }
          } else {
            invalidLinkCount++;
          }
        }
      }
      if (!isSample && Array.isArray(rawNote.attachmentNames)) {
        skippedAttachmentNamesCount += rawNote.attachmentNames.filter(
          (name) => typeof name === 'string' && name.trim().length > 0
        ).length;
      }
    }

    for (const rawAct of snapshot.activity as unknown[]) {
      if (
        !isRecordObject(rawAct) ||
        typeof rawAct.id !== 'string' ||
        typeof rawAct.action !== 'string' ||
        !rawAct.action.trim() ||
        typeof rawAct.target !== 'string' ||
        !rawAct.target.trim()
      ) {
        invalidRecordCount++;
        continue;
      }
      if (isSampleActivityRecord(rawAct)) sampleCounts.activity++;
      else customCounts.activity++;
    }
  }

  const totalCustomRecords =
    customCounts.projects +
    customCounts.tasks +
    customCounts.subtasks +
    customCounts.notes +
    customCounts.noteLinks +
    customCounts.activity;

  const totalSampleRecords =
    sampleCounts.projects +
    sampleCounts.tasks +
    sampleCounts.subtasks +
    sampleCounts.notes +
    sampleCounts.noteLinks +
    sampleCounts.activity;

  const ledger = options.ledger ?? null;
  const shouldPromptUser =
    totalCustomRecords > 0 && (!ledger || ledger.status !== 'completed');

  return {
    hasLocalData: Boolean(snapshot) && (totalCustomRecords > 0 || totalSampleRecords > 0),
    hasCorruptData: Boolean(options.hasCorruptData),
    loadError: options.loadError ?? null,
    hasBackup: Boolean(options.hasBackup),
    customCounts,
    sampleCounts,
    totalCustomRecords,
    totalSampleRecords,
    legacyOnHoldTaskCount,
    skippedAttachmentNamesCount,
    invalidRecordCount,
    invalidLinkCount,
    ledger,
    shouldPromptUser,
  };
}

export function inspectLocalMigration(userId: string): LocalMigrationInspection {
  const { snapshot, error, hadCorruptData } = readLocalSnapshot();
  return analyzeLocalSnapshot(snapshot, {
    hasCorruptData: hadCorruptData,
    loadError: error,
    hasBackup: hasBackupForUser(userId),
    ledger: readLedger(userId),
  });
}

function buildMigrationEntityId(
  userId: string,
  workspaceId: string,
  entity: 'project' | 'task' | 'subtask' | 'note' | 'note_link' | 'activity',
  legacyId: string
): string {
  return deterministicUuidFromSeed(`${userId}:${workspaceId}:${entity}:${legacyId}`);
}

export function mapActivityCategoryToEntityType(
  category: unknown
): 'project' | 'task' | 'note' {
  if (category === 'project') return 'project';
  if (category === 'note') return 'note';
  return 'task';
}

export const localMigrationService = {
  inspect(userId: string): LocalMigrationInspection {
    return inspectLocalMigration(userId);
  },

  /**
   * Safely imports localStorage records (`projecthub-workspace-v2`) into Supabase.
   *
   * Safety guarantees:
   *  - Saves an immutable local backup BEFORE any cloud write.
   *  - Never auto-uploads sample/demo records unless `includeSampleData` is true.
   *  - Uses deterministic UUIDs so retries never duplicate records.
   *  - Never overwrites existing cloud records.
   *  - Re-queries cloud IDs after import to verify success.
   *  - Never deletes `projecthub-workspace-v2` or its backup.
   */
  async importToSupabase(options: LocalMigrationOptions): Promise<LocalMigrationResult> {
    const { userId, includeSampleData } = options;
    const backupKey = getMigrationBackupKey(userId);
    const importedCounts = emptyCounts();
    const skippedExistingCounts = emptyCounts();
    const warnings: string[] = [];

    const { snapshot, error: readError, hadCorruptData } = readLocalSnapshot();
    if (!snapshot || hadCorruptData) {
      return {
        ok: false,
        workspaceId: options.workspaceId ?? '',
        status: 'failed',
        backupKey,
        importedCounts,
        skippedExistingCounts,
        warnings,
        verifiedCount: 0,
        error:
          readError ??
          'No valid local workspace snapshot was found in projecthub-workspace-v2.',
      };
    }

    // 1. Ensure a personal workspace exists for this authenticated user.
    const workspace = options.workspaceId
      ? { id: options.workspaceId }
      : await workspaceService.ensurePersonalWorkspace(userId);
    const workspaceId = workspace.id;

    // 2. Preserve an immutable backup of the original local snapshot before writing anything.
    if (!hasBackupForUser(userId)) {
      const backupWrite = safeWriteJson(backupKey, {
        backedUpAt: new Date().toISOString(),
        sourceKey: WORKSPACE_STORAGE_KEY,
        userId,
        snapshot,
      });
      if (!backupWrite.ok) {
        return {
          ok: false,
          workspaceId,
          status: 'failed',
          backupKey,
          importedCounts,
          skippedExistingCounts,
          warnings,
          verifiedCount: 0,
          error:
            backupWrite.error ??
            'Could not create a local backup before migration. Import aborted to protect your data.',
        };
      }
    }

    const existingLedger = readLedger(userId);
    const ledger: MigrationLedger =
      existingLedger && existingLedger.workspaceId === workspaceId
        ? {
            ...existingLedger,
            status: 'in_progress',
            includeSampleData: existingLedger.includeSampleData || includeSampleData,
            lastRunAt: new Date().toISOString(),
            warnings: [],
            lastError: null,
          }
        : emptyLedger(userId, workspaceId, includeSampleData);
    writeLedger(ledger);

    const attemptedIds = {
      projects: new Set<string>(),
      tasks: new Set<string>(),
      subtasks: new Set<string>(),
      notes: new Set<string>(),
      noteLinks: new Set<string>(),
      activity: new Set<string>(),
    };

    try {
      // 3. Snapshot existing cloud IDs so we never overwrite or duplicate records.
      const [
        existingProjects,
        existingTasks,
        existingSubtasks,
        existingNotes,
        existingLinks,
        existingLogs,
      ] = await Promise.all([
        projectService.list(workspaceId),
        taskService.list(workspaceId),
        subtaskService.listByWorkspace(workspaceId),
        noteService.list(workspaceId),
        noteLinkService.listByWorkspace(workspaceId),
        activityLogService.list(workspaceId, 200),
      ]);

      const existingProjectIds = new Set(existingProjects.map((r) => r.id));
      const existingTaskIds = new Set(existingTasks.map((r) => r.id));
      const existingSubtaskIds = new Set(existingSubtasks.map((r) => r.id));
      const existingNoteIds = new Set(existingNotes.map((r) => r.id));
      const existingLinkIds = new Set(existingLinks.map((r) => r.id));
      const existingLogIds = new Set(existingLogs.map((r) => r.id));

      // 4. Import projects (preserving deterministic ID map for tasks & notes).
      const projectIdMap = new Map<string, string>();
      for (const rawProject of snapshot.projects as unknown[]) {
        if (
          !isRecordObject(rawProject) ||
          typeof rawProject.id !== 'string' ||
          typeof rawProject.name !== 'string' ||
          !rawProject.name.trim()
        ) {
          warnings.push('Skipped an invalid project record missing an id or name.');
          continue;
        }
        const isSample = isSampleProjectRecord(rawProject);
        if (isSample && !includeSampleData) {
          continue;
        }

        const mappedId = buildMigrationEntityId(userId, workspaceId, 'project', rawProject.id);
        projectIdMap.set(rawProject.id, mappedId);
        attemptedIds.projects.add(mappedId);

        if (existingProjectIds.has(mappedId)) {
          skippedExistingCounts.projects++;
          safeAddUnique(ledger.importedIds.projects, mappedId);
          continue;
        }

        await projectService.create({
          id: mappedId,
          workspaceId,
          ownerId: userId,
          name: rawProject.name,
          description: typeof rawProject.description === 'string' ? rawProject.description : null,
          category: typeof rawProject.category === 'string' ? rawProject.category : 'General',
          status: sanitizeProjectStatus(rawProject.status),
          priority: sanitizePriority(rawProject.priority),
          githubRepo: typeof rawProject.githubRepo === 'string' ? rawProject.githubRepo : null,
          targetDate:
            typeof rawProject.targetDate === 'string'
              ? normalizeNullableDate(rawProject.targetDate)
              : null,
        });
        existingProjectIds.add(mappedId);
        importedCounts.projects++;
        safeAddUnique(ledger.importedIds.projects, mappedId);
      }
      writeLedger(ledger);

      // 5. Import tasks and their subtasks (preserving task -> project and subtask -> task links).
      for (const rawTask of snapshot.tasks as unknown[]) {
        if (
          !isRecordObject(rawTask) ||
          typeof rawTask.id !== 'string' ||
          typeof rawTask.title !== 'string' ||
          !rawTask.title.trim()
        ) {
          warnings.push('Skipped an invalid task record missing an id or title.');
          continue;
        }
        const isSample = isSampleTaskRecord(rawTask);
        if (isSample && !includeSampleData) {
          continue;
        }

        const mappedTaskId = buildMigrationEntityId(userId, workspaceId, 'task', rawTask.id);
        attemptedIds.tasks.add(mappedTaskId);

        let mappedProjectId: string | null = null;
        if (typeof rawTask.projectId === 'string' && rawTask.projectId) {
          const candidateProjectId = projectIdMap.get(rawTask.projectId);
          if (candidateProjectId && existingProjectIds.has(candidateProjectId)) {
            mappedProjectId = candidateProjectId;
          } else {
            warnings.push(
              `Task "${rawTask.title}" referenced an unavailable project and was imported as Personal.`
            );
          }
        }

        const normalizedStatus = normalizeTaskStatus(rawTask.status, rawTask.legacyStatus);
        let description =
          typeof rawTask.description === 'string' ? rawTask.description.trim() : '';
        if (normalizedStatus.legacyStatus === 'on_hold') {
          const tag = '[Migrated from legacy status: on_hold]';
          if (!description.includes(tag)) {
            description = description ? `${description}\n\n${tag}` : tag;
          }
        }

        if (existingTaskIds.has(mappedTaskId)) {
          skippedExistingCounts.tasks++;
          safeAddUnique(ledger.importedIds.tasks, mappedTaskId);
        } else {
          await taskService.create({
            id: mappedTaskId,
            workspaceId,
            creatorId: userId,
            projectId: mappedProjectId,
            title: rawTask.title,
            description: description || null,
            status: normalizedStatus.status,
            priority: sanitizePriority(rawTask.priority),
            dueDate:
              typeof rawTask.dueDate === 'string' ? normalizeNullableDate(rawTask.dueDate) : null,
          });
          existingTaskIds.add(mappedTaskId);
          importedCounts.tasks++;
          safeAddUnique(ledger.importedIds.tasks, mappedTaskId);
        }

        if (Array.isArray(rawTask.subtasks)) {
          const pendingSubtasks = [];
          for (let index = 0; index < rawTask.subtasks.length; index++) {
            const rawSub = rawTask.subtasks[index] as unknown;
            if (!isRecordObject(rawSub) || typeof rawSub.title !== 'string' || !rawSub.title.trim()) {
              warnings.push(`Skipped an invalid subtask under task "${rawTask.title}".`);
              continue;
            }
            const legacySubId =
              typeof rawSub.id === 'string' && rawSub.id ? rawSub.id : `idx-${index}`;
            const mappedSubId = buildMigrationEntityId(
              userId,
              workspaceId,
              'subtask',
              `${rawTask.id}:${legacySubId}`
            );
            attemptedIds.subtasks.add(mappedSubId);

            if (existingSubtaskIds.has(mappedSubId)) {
              skippedExistingCounts.subtasks++;
              safeAddUnique(ledger.importedIds.subtasks, mappedSubId);
              continue;
            }

            pendingSubtasks.push({
              id: mappedSubId,
              taskId: mappedTaskId,
              workspaceId,
              title: rawSub.title,
              isCompleted: Boolean(rawSub.completed),
              position: index,
            });
          }

          if (pendingSubtasks.length > 0) {
            const createdSubs = await subtaskService.createMany(pendingSubtasks);
            for (const row of createdSubs) {
              existingSubtaskIds.add(row.id);
              importedCounts.subtasks++;
              safeAddUnique(ledger.importedIds.subtasks, row.id);
            }
          }
        }
      }
      writeLedger(ledger);

      // 6. Import notes and validated note_links.
      for (const rawNote of snapshot.notes as unknown[]) {
        if (
          !isRecordObject(rawNote) ||
          typeof rawNote.id !== 'string' ||
          typeof rawNote.title !== 'string' ||
          !rawNote.title.trim()
        ) {
          warnings.push('Skipped an invalid note record missing an id or title.');
          continue;
        }
        const isSample = isSampleNoteRecord(rawNote);
        if (isSample && !includeSampleData) {
          continue;
        }

        const mappedNoteId = buildMigrationEntityId(userId, workspaceId, 'note', rawNote.id);
        attemptedIds.notes.add(mappedNoteId);

        let mappedProjectId: string | null = null;
        if (typeof rawNote.projectId === 'string' && rawNote.projectId) {
          const candidateProjectId = projectIdMap.get(rawNote.projectId);
          if (candidateProjectId && existingProjectIds.has(candidateProjectId)) {
            mappedProjectId = candidateProjectId;
          } else {
            warnings.push(
              `Note "${rawNote.title}" referenced an unavailable project and was imported as General.`
            );
          }
        }

        if (existingNoteIds.has(mappedNoteId)) {
          skippedExistingCounts.notes++;
          safeAddUnique(ledger.importedIds.notes, mappedNoteId);
        } else {
          await noteService.create({
            id: mappedNoteId,
            workspaceId,
            authorId: userId,
            projectId: mappedProjectId,
            title: rawNote.title,
            content: typeof rawNote.content === 'string' ? rawNote.content : '',
          });
          existingNoteIds.add(mappedNoteId);
          importedCounts.notes++;
          safeAddUnique(ledger.importedIds.notes, mappedNoteId);
        }

        if (Array.isArray(rawNote.attachmentNames) && rawNote.attachmentNames.length > 0) {
          warnings.push(
            `Note "${rawNote.title}" had ${rawNote.attachmentNames.length} filename-only attachment reference(s) kept in local backup (real file storage is planned for a later phase).`
          );
        }

        if (Array.isArray(rawNote.resourceLinks)) {
          const pendingLinks = [];
          for (let index = 0; index < rawNote.resourceLinks.length; index++) {
            const rawLink = rawNote.resourceLinks[index] as unknown;
            if (
              !isRecordObject(rawLink) ||
              typeof rawLink.label !== 'string' ||
              !rawLink.label.trim() ||
              typeof rawLink.url !== 'string'
            ) {
              warnings.push(`Skipped an invalid resource link on note "${rawNote.title}".`);
              continue;
            }
            const normalizedUrl = normalizeExternalUrl(rawLink.url);
            if (!normalizedUrl.url || normalizedUrl.error) {
              warnings.push(
                `Skipped invalid URL "${rawLink.url}" on note "${rawNote.title}".`
              );
              continue;
            }

            const mappedLinkId = buildMigrationEntityId(
              userId,
              workspaceId,
              'note_link',
              `${rawNote.id}:${index}:${rawLink.label.trim()}:${normalizedUrl.url}`
            );
            attemptedIds.noteLinks.add(mappedLinkId);

            if (existingLinkIds.has(mappedLinkId)) {
              skippedExistingCounts.noteLinks++;
              safeAddUnique(ledger.importedIds.noteLinks, mappedLinkId);
              continue;
            }

            pendingLinks.push({
              id: mappedLinkId,
              noteId: mappedNoteId,
              workspaceId,
              label: rawLink.label.trim(),
              url: normalizedUrl.url,
              position: index,
            });
          }

          if (pendingLinks.length > 0) {
            const createdLinks = await noteLinkService.createMany(pendingLinks);
            for (const row of createdLinks) {
              existingLinkIds.add(row.id);
              importedCounts.noteLinks++;
              safeAddUnique(ledger.importedIds.noteLinks, row.id);
            }
          }
        }
      }
      writeLedger(ledger);

      // 7. Import activity logs (append-only).
      for (const rawAct of snapshot.activity as unknown[]) {
        if (
          !isRecordObject(rawAct) ||
          typeof rawAct.id !== 'string' ||
          typeof rawAct.action !== 'string' ||
          !rawAct.action.trim() ||
          typeof rawAct.target !== 'string' ||
          !rawAct.target.trim()
        ) {
          continue;
        }
        const isSample = isSampleActivityRecord(rawAct);
        if (isSample && !includeSampleData) {
          continue;
        }

        const mappedLogId = buildMigrationEntityId(userId, workspaceId, 'activity', rawAct.id);
        attemptedIds.activity.add(mappedLogId);

        if (existingLogIds.has(mappedLogId)) {
          skippedExistingCounts.activity++;
          safeAddUnique(ledger.importedIds.activity, mappedLogId);
          continue;
        }

        await activityLogService.append({
          id: mappedLogId,
          workspaceId,
          actorId: userId,
          entityType: mapActivityCategoryToEntityType(rawAct.category),
          action: rawAct.action,
          targetLabel: rawAct.target,
          contextLabel: typeof rawAct.context === 'string' ? rawAct.context : 'Workspace',
          metadata: {
            imported_from: WORKSPACE_STORAGE_KEY,
            legacy_id: rawAct.id,
            legacy_timestamp: typeof rawAct.timestamp === 'string' ? rawAct.timestamp : null,
          },
        });
        existingLogIds.add(mappedLogId);
        importedCounts.activity++;
        safeAddUnique(ledger.importedIds.activity, mappedLogId);
      }

      // 8. Post-import verification: re-read cloud IDs to confirm all attempted rows exist.
      const [vProjects, vTasks, vSubtasks, vNotes, vLinks, vLogs] = await Promise.all([
        projectService.list(workspaceId),
        taskService.list(workspaceId),
        subtaskService.listByWorkspace(workspaceId),
        noteService.list(workspaceId),
        noteLinkService.listByWorkspace(workspaceId),
        activityLogService.list(workspaceId, 200),
      ]);

      const checkSet = (attempted: Set<string>, actualRows: { id: string }[]): number => {
        const present = new Set(actualRows.map((r) => r.id));
        let verified = 0;
        for (const id of attempted) {
          if (present.has(id)) verified++;
        }
        return verified;
      };

      const totalAttempted =
        attemptedIds.projects.size +
        attemptedIds.tasks.size +
        attemptedIds.subtasks.size +
        attemptedIds.notes.size +
        attemptedIds.noteLinks.size +
        attemptedIds.activity.size;

      const verifiedCount =
        checkSet(attemptedIds.projects, vProjects) +
        checkSet(attemptedIds.tasks, vTasks) +
        checkSet(attemptedIds.subtasks, vSubtasks) +
        checkSet(attemptedIds.notes, vNotes) +
        checkSet(attemptedIds.noteLinks, vLinks) +
        checkSet(attemptedIds.activity, vLogs);

      const allVerified = verifiedCount === totalAttempted;
      ledger.status = allVerified ? 'completed' : 'partial';
      ledger.verifiedCount = verifiedCount;
      ledger.warnings = warnings;
      ledger.lastRunAt = new Date().toISOString();
      ledger.lastError = allVerified
        ? null
        : `Verified ${verifiedCount} of ${totalAttempted} records in Supabase. Retry import safely to complete remaining items.`;
      writeLedger(ledger);

      return {
        ok: allVerified,
        workspaceId,
        status: ledger.status,
        backupKey,
        importedCounts,
        skippedExistingCounts,
        warnings,
        verifiedCount,
        error: ledger.lastError,
      };
    } catch (err) {
      const serviceErr = toServiceError(err, 'Local data import was interrupted.');
      const partialImported =
        importedCounts.projects +
        importedCounts.tasks +
        importedCounts.subtasks +
        importedCounts.notes +
        importedCounts.noteLinks +
        importedCounts.activity;

      ledger.status = partialImported > 0 ? 'partial' : 'failed';
      ledger.warnings = warnings;
      ledger.lastRunAt = new Date().toISOString();
      ledger.lastError = serviceErr.message;
      writeLedger(ledger);

      return {
        ok: false,
        workspaceId,
        status: ledger.status,
        backupKey,
        importedCounts,
        skippedExistingCounts,
        warnings,
        verifiedCount: ledger.verifiedCount,
        error: serviceErr.message,
      };
    }
  },

  /**
   * Explicitly seeds the bundled starter sample dataset into a Supabase workspace
   * ONLY when requested by the user (e.g. "Restore sample data" in Settings).
   * Uses deterministic UUIDs so repeated clicks never duplicate records.
   */
  async seedSampleData(workspaceId: string, userId: string): Promise<void> {
    const [existingProjects, existingTasks, existingSubtasks, existingNotes, existingLinks, existingLogs] =
      await Promise.all([
        projectService.list(workspaceId),
        taskService.list(workspaceId),
        subtaskService.listByWorkspace(workspaceId),
        noteService.list(workspaceId),
        noteLinkService.listByWorkspace(workspaceId),
        activityLogService.list(workspaceId, 100),
      ]);

    const pIds = new Set(existingProjects.map((r) => r.id));
    const tIds = new Set(existingTasks.map((r) => r.id));
    const sIds = new Set(existingSubtasks.map((r) => r.id));
    const nIds = new Set(existingNotes.map((r) => r.id));
    const lIds = new Set(existingLinks.map((r) => r.id));
    const aIds = new Set(existingLogs.map((r) => r.id));

    const projectMap = new Map<string, string>();
    for (const p of SAMPLE_PROJECTS) {
      const id = deterministicUuidFromSeed(`sample:${workspaceId}:project:${p.id}`);
      projectMap.set(p.id, id);
      if (!pIds.has(id)) {
        await projectService.create({
          id,
          workspaceId,
          ownerId: userId,
          name: p.name,
          description: p.description,
          category: p.category,
          status: p.status,
          priority: p.priority,
          githubRepo: p.githubRepo ?? null,
          targetDate: p.targetDate,
        });
      }
    }

    for (const t of SAMPLE_TASKS) {
      const id = deterministicUuidFromSeed(`sample:${workspaceId}:task:${t.id}`);
      if (!tIds.has(id)) {
        await taskService.create({
          id,
          workspaceId,
          creatorId: userId,
          projectId: t.projectId ? projectMap.get(t.projectId) ?? null : null,
          title: t.title,
          description: t.description ?? null,
          status: t.status,
          priority: t.priority,
          dueDate: t.dueDate,
        });
      }
      const newSubs = t.subtasks
        .map((s, idx) => ({
          id: deterministicUuidFromSeed(`sample:${workspaceId}:subtask:${t.id}:${s.id}`),
          taskId: id,
          workspaceId,
          title: s.title,
          isCompleted: s.completed,
          position: idx,
        }))
        .filter((s) => !sIds.has(s.id));
      if (newSubs.length > 0) {
        await subtaskService.createMany(newSubs);
      }
    }

    for (const n of SAMPLE_NOTES) {
      const id = deterministicUuidFromSeed(`sample:${workspaceId}:note:${n.id}`);
      if (!nIds.has(id)) {
        await noteService.create({
          id,
          workspaceId,
          authorId: userId,
          projectId: n.projectId ? projectMap.get(n.projectId) ?? null : null,
          title: n.title,
          content: n.content,
        });
      }
      const newLinks = n.resourceLinks
        .map((link, idx) => ({
          id: deterministicUuidFromSeed(`sample:${workspaceId}:note_link:${n.id}:${idx}:${link.url}`),
          noteId: id,
          workspaceId,
          label: link.label,
          url: link.url,
          position: idx,
        }))
        .filter((link) => !lIds.has(link.id));
      if (newLinks.length > 0) {
        await noteLinkService.createMany(newLinks);
      }
    }

    for (const a of SAMPLE_ACTIVITY) {
      const id = deterministicUuidFromSeed(`sample:${workspaceId}:activity:${a.id}`);
      if (!aIds.has(id)) {
        await activityLogService.append({
          id,
          workspaceId,
          actorId: userId,
          entityType: a.category,
          action: a.action,
          targetLabel: a.target,
          contextLabel: a.context,
          metadata: { sample_seed: true },
        });
      }
    }
  },
};
