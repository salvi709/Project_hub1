import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type {
  ActivityEntityType,
  Note,
  NoteLink,
  PriorityLevel,
  Project,
  ProjectStatus,
  Subtask,
  Task,
} from '../../types/database';
import type {
  WorkspaceActivityItem,
  WorkspaceNote,
  WorkspaceProject,
  WorkspaceSubtask,
  WorkspaceTask,
  WorkspaceTaskStatus,
} from '../../types/domain';
import { toISODate } from '../../lib/date';
import { queryKeys } from '../../lib/queryKeys';
import {
  calculateProjectProgress,
  isTaskDone,
  normalizeTaskStatus,
} from '../../lib/statusMeta';
import {
  safeReadJson,
  safeReadSessionItem,
  safeReadSessionJson,
  safeWriteJson,
  safeWriteSessionItem,
  safeWriteSessionJson,
} from '../../lib/storage';
import { activityLogService } from '../../services/activityLogService';
import {
  inspectLocalMigration,
  localMigrationService,
  type LocalMigrationInspection,
  type LocalMigrationResult,
  WORKSPACE_STORAGE_KEY,
} from '../../services/localMigrationService';
import {
  mapActivityRowToDomain,
  mapNoteRowToDomain,
  mapProjectRowToDomain,
  mapTaskRowToDomain,
  normalizeNullableDate,
} from '../../services/mappers';
import { noteLinkService } from '../../services/noteLinkService';
import { noteService } from '../../services/noteService';
import { projectService } from '../../services/projectService';
import { generateUuid, ServiceError } from '../../services/serviceUtils';
import { subtaskService } from '../../services/subtaskService';
import { taskService } from '../../services/taskService';
import { workspaceService } from '../../services/workspaceService';
import { useAuth } from '../auth/AuthContext';
import { GUEST_WORKSPACE_STORAGE_KEY } from '../auth/guestMode';
import { SAMPLE_PROJECTS } from '../projects/sampleProjects';
import { SAMPLE_ACTIVITY, SAMPLE_NOTES, SAMPLE_TASKS } from '../tasks/sampleTasks';
import { useToast } from '../../components/ui/ToastProvider';

const MIGRATION_DISMISS_SESSION_PREFIX = 'projecthub-migration-dismissed:';

interface WorkspacePersistedState {
  projects: WorkspaceProject[];
  tasks: WorkspaceTask[];
  notes: WorkspaceNote[];
  activity: WorkspaceActivityItem[];
}

export interface ProjectInput {
  name: string;
  description: string;
  category: string;
  status: ProjectStatus;
  priority: PriorityLevel;
  githubRepo?: string;
  targetDate: string;
}

export interface TaskInput {
  title: string;
  description?: string;
  projectId: string | null;
  status: WorkspaceTaskStatus;
  priority: PriorityLevel;
  dueDate: string;
  subtasks?: WorkspaceSubtask[];
}

export interface NoteInput {
  title: string;
  content: string;
  projectId: string | null;
  resourceLinks?: { label: string; url: string }[];
  attachmentNames?: string[];
}

interface WorkspaceContextValue {
  dataSource: 'supabase' | 'local' | 'guest';
  workspaceId: string | null;
  isLoading: boolean;
  isFetching: boolean;
  isMutating: boolean;
  error: string | null;
  refetchWorkspace: () => Promise<void>;
  localMigrationInspection: LocalMigrationInspection | null;
  migrationBannerDismissed: boolean;
  dismissLocalMigrationBanner: () => void;
  runLocalMigration: (options: { includeSampleData: boolean }) => Promise<LocalMigrationResult>;
  projects: WorkspaceProject[];
  tasks: WorkspaceTask[];
  notes: WorkspaceNote[];
  activity: WorkspaceActivityItem[];
  hasSampleData: boolean;
  getProjectById: (id: string | null) => WorkspaceProject | undefined;
  getProjectProgress: (projectId: string) => number;
  getProjectTaskStats: (projectId: string) => { total: number; completed: number };
  createProject: (input: ProjectInput) => WorkspaceProject;
  updateProject: (id: string, updates: Partial<ProjectInput>) => void;
  deleteProject: (id: string) => void;
  createTask: (input: TaskInput) => WorkspaceTask;
  updateTask: (id: string, updates: Partial<TaskInput>) => void;
  deleteTask: (id: string) => void;
  moveTaskStatus: (id: string, status: WorkspaceTaskStatus) => void;
  toggleSubtask: (taskId: string, subtaskId: string) => void;
  addSubtask: (taskId: string, title: string) => void;
  deleteSubtask: (taskId: string, subtaskId: string) => void;
  createNote: (input: NoteInput) => WorkspaceNote;
  updateNote: (id: string, updates: Partial<NoteInput>) => void;
  deleteNote: (id: string) => void;
  clearWorkspaceData: () => void;
  restoreSampleData: () => void;
}

const WorkspaceContext = createContext<WorkspaceContextValue | undefined>(undefined);

function getDefaultLocalState(): WorkspacePersistedState {
  return {
    projects: SAMPLE_PROJECTS,
    tasks: SAMPLE_TASKS,
    notes: SAMPLE_NOTES,
    activity: SAMPLE_ACTIVITY,
  };
}

const EMPTY_PROJECTS: WorkspaceProject[] = [];
const EMPTY_TASKS: WorkspaceTask[] = [];
const EMPTY_NOTES: WorkspaceNote[] = [];
const EMPTY_ACTIVITY: WorkspaceActivityItem[] = [];

function getEmptyLocalState(): WorkspacePersistedState {
  return {
    projects: [],
    tasks: [],
    notes: [],
    activity: [],
  };
}

function isWorkspacePersistedState(candidate: unknown): candidate is WorkspacePersistedState {
  if (!candidate || typeof candidate !== 'object' || Array.isArray(candidate)) return false;
  const record = candidate as Partial<WorkspacePersistedState>;
  return (
    Array.isArray(record.projects) &&
    Array.isArray(record.tasks) &&
    Array.isArray(record.notes) &&
    Array.isArray(record.activity)
  );
}

interface InitialLoadResult {
  state: WorkspacePersistedState;
  loadError: string | null;
}

function normalizeTaskRecord(task: WorkspaceTask): WorkspaceTask {
  const { status, legacyStatus } = normalizeTaskStatus(task.status, task.legacyStatus);
  const subtasks = Array.isArray(task.subtasks) ? task.subtasks : [];
  if (
    status === task.status &&
    legacyStatus === task.legacyStatus &&
    subtasks === task.subtasks
  ) {
    return task;
  }
  const normalized: WorkspaceTask = {
    ...task,
    status,
    subtasks,
  };
  if (legacyStatus) {
    normalized.legacyStatus = legacyStatus;
  } else {
    delete normalized.legacyStatus;
  }
  return normalized;
}

function normalizeWorkspaceState(raw: WorkspacePersistedState): WorkspacePersistedState {
  return {
    ...raw,
    tasks: raw.tasks.map((task) => normalizeTaskRecord(task)),
  };
}

function loadInitialLocalState(): InitialLoadResult {
  const result = safeReadJson<WorkspacePersistedState>(
    WORKSPACE_STORAGE_KEY,
    isWorkspacePersistedState
  );
  if (result.value) {
    return { state: normalizeWorkspaceState(result.value), loadError: null };
  }
  return {
    state: getDefaultLocalState(),
    loadError: result.error,
  };
}

function loadInitialGuestState(): WorkspacePersistedState {
  const result = safeReadSessionJson<WorkspacePersistedState>(
    GUEST_WORKSPACE_STORAGE_KEY,
    isWorkspacePersistedState
  );
  if (result.value) {
    return normalizeWorkspaceState(result.value);
  }
  return getDefaultLocalState();
}

function nowStamp(): string {
  const now = new Date();
  return `Today · ${now.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })}`;
}

function getErrorMessage(err: unknown, fallback: string): string {
  if (err instanceof ServiceError && err.message) {
    return err.message;
  }
  if (err instanceof Error && err.message) {
    return err.message;
  }
  return fallback;
}

export const WorkspaceProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const { user, isSupabaseConfigured, isDemoModeEnabled, isGuestMode } = useAuth();

  const isSupabaseMode = !isGuestMode && isSupabaseConfigured && Boolean(user);
  const isLocalPreviewMode = !isGuestMode && !isSupabaseConfigured && isDemoModeEnabled;
  const isUsingClientState = isGuestMode || isLocalPreviewMode;
  const userId = isGuestMode ? null : (user?.id ?? null);

  // ---------------------------------------------------------------------------
  // Isolated Guest Preview State (sessionStorage only; NEVER touches localStorage or Supabase)
  // ---------------------------------------------------------------------------
  const [guestState, setGuestState] = useState<WorkspacePersistedState>(() =>
    isGuestMode ? loadInitialGuestState() : getDefaultLocalState()
  );
  const latestGuestStateRef = useRef(guestState);
  const hasUserMutatedGuestRef = useRef(false);
  const prevGuestModeRef = useRef(isGuestMode);

  useEffect(() => {
    latestGuestStateRef.current = guestState;
  }, [guestState]);

  useEffect(() => {
    if (prevGuestModeRef.current !== isGuestMode) {
      prevGuestModeRef.current = isGuestMode;
      hasUserMutatedGuestRef.current = false;
      setGuestState(isGuestMode ? loadInitialGuestState() : getDefaultLocalState());
    }
  }, [isGuestMode]);

  useEffect(() => {
    if (!isGuestMode || !hasUserMutatedGuestRef.current) {
      return;
    }
    const timer = window.setTimeout(() => {
      safeWriteSessionJson(GUEST_WORKSPACE_STORAGE_KEY, latestGuestStateRef.current);
    }, 150);
    return () => window.clearTimeout(timer);
  }, [isGuestMode, guestState]);

  useEffect(() => {
    if (!isGuestMode) return;
    const flushGuestState = () => {
      if (!hasUserMutatedGuestRef.current) return;
      safeWriteSessionJson(GUEST_WORKSPACE_STORAGE_KEY, latestGuestStateRef.current);
    };
    window.addEventListener('pagehide', flushGuestState);
    window.addEventListener('beforeunload', flushGuestState);
    return () => {
      window.removeEventListener('pagehide', flushGuestState);
      window.removeEventListener('beforeunload', flushGuestState);
    };
  }, [isGuestMode]);

  // ---------------------------------------------------------------------------
  // Local Preview State (used ONLY when Supabase is not configured & demo mode is enabled)
  // ---------------------------------------------------------------------------
  const [initialLocalLoad] = useState<InitialLoadResult>(() =>
    isLocalPreviewMode ? loadInitialLocalState() : { state: getEmptyLocalState(), loadError: null }
  );
  const [localState, setLocalState] = useState<WorkspacePersistedState>(initialLocalLoad.state);
  const latestLocalStateRef = useRef(localState);
  const hasUserMutatedLocalRef = useRef(false);
  const lastWriteErrorRef = useRef<string | null>(null);

  useEffect(() => {
    latestLocalStateRef.current = localState;
  }, [localState]);

  const updateLocalState = useCallback(
    (
      updater:
        | WorkspacePersistedState
        | ((prev: WorkspacePersistedState) => WorkspacePersistedState)
    ) => {
      if (isGuestMode) {
        hasUserMutatedGuestRef.current = true;
        setGuestState(updater);
        return;
      }
      if (!isLocalPreviewMode) return;
      hasUserMutatedLocalRef.current = true;
      setLocalState(updater);
    },
    [isGuestMode, isLocalPreviewMode]
  );

  useEffect(() => {
    if (isLocalPreviewMode && initialLocalLoad.loadError) {
      toast({
        title: 'Local workspace could not be loaded',
        description: `${initialLocalLoad.loadError} Showing starter workspace data temporarily.`,
        variant: 'warning',
      });
    }
  }, [isLocalPreviewMode, initialLocalLoad.loadError, toast]);

  const persistLocalState = useCallback(
    (snapshot: WorkspacePersistedState) => {
      if (!isLocalPreviewMode) return;
      const result = safeWriteJson(WORKSPACE_STORAGE_KEY, snapshot);
      if (!result.ok) {
        const message = result.error ?? 'Unable to save workspace data locally.';
        if (lastWriteErrorRef.current !== message) {
          lastWriteErrorRef.current = message;
          toast({
            title: result.isQuotaError ? 'Browser storage is full' : 'Local save failed',
            description: message,
            variant: 'error',
          });
        }
      } else {
        lastWriteErrorRef.current = null;
      }
    },
    [isLocalPreviewMode, toast]
  );

  useEffect(() => {
    if (!isLocalPreviewMode || !hasUserMutatedLocalRef.current) {
      return;
    }
    const timer = window.setTimeout(() => {
      persistLocalState(latestLocalStateRef.current);
    }, 200);

    return () => window.clearTimeout(timer);
  }, [isLocalPreviewMode, localState, persistLocalState]);

  useEffect(() => {
    if (!isLocalPreviewMode) return;
    const flushState = () => {
      if (!hasUserMutatedLocalRef.current) return;
      safeWriteJson(WORKSPACE_STORAGE_KEY, latestLocalStateRef.current);
    };
    window.addEventListener('pagehide', flushState);
    window.addEventListener('beforeunload', flushState);
    return () => {
      window.removeEventListener('pagehide', flushState);
      window.removeEventListener('beforeunload', flushState);
    };
  }, [isLocalPreviewMode]);

  // Clear cached Supabase queries when user changes or signs out to prevent cross-account leakage.
  const prevUserIdRef = useRef<string | null>(userId);
  useEffect(() => {
    if (prevUserIdRef.current !== userId) {
      queryClient.clear();
      prevUserIdRef.current = userId;
    }
  }, [queryClient, userId]);

  // ---------------------------------------------------------------------------
  // Local Migration Inspection (Supabase mode only)
  // ---------------------------------------------------------------------------
  const [migrationRevision, setMigrationRevision] = useState(0);
  const [migrationBannerDismissed, setMigrationBannerDismissed] = useState<boolean>(() => {
    if (!userId) return false;
    return safeReadSessionItem(`${MIGRATION_DISMISS_SESSION_PREFIX}${userId}`) === 'true';
  });

  useEffect(() => {
    if (!userId) {
      setMigrationBannerDismissed(false);
      return;
    }
    setMigrationBannerDismissed(
      safeReadSessionItem(`${MIGRATION_DISMISS_SESSION_PREFIX}${userId}`) === 'true'
    );
  }, [userId]);

  const localMigrationInspection = useMemo<LocalMigrationInspection | null>(() => {
    if (!isSupabaseMode || !userId) return null;
    // migrationRevision forces re-inspection immediately after an import finishes.
    void migrationRevision;
    return inspectLocalMigration(userId);
  }, [isSupabaseMode, userId, migrationRevision]);

  const dismissLocalMigrationBanner = useCallback(() => {
    if (userId) {
      safeWriteSessionItem(`${MIGRATION_DISMISS_SESSION_PREFIX}${userId}`, 'true');
    }
    setMigrationBannerDismissed(true);
  }, [userId]);

  // ---------------------------------------------------------------------------
  // TanStack Query: Personal Workspace & Entity Queries (Supabase mode)
  // ---------------------------------------------------------------------------
  const personalWorkspaceQuery = useQuery({
    queryKey: userId ? queryKeys.workspace.personal(userId) : ['workspace', 'personal', 'none'],
    queryFn: () => workspaceService.ensurePersonalWorkspace(userId as string),
    enabled: isSupabaseMode && Boolean(userId),
  });

  const activeWorkspaceId = isSupabaseMode ? (personalWorkspaceQuery.data?.id ?? null) : null;

  const projectsQuery = useQuery({
    queryKey: activeWorkspaceId ? queryKeys.projects.all(activeWorkspaceId) : ['projects', 'none'],
    queryFn: () => projectService.list(activeWorkspaceId as string),
    enabled: isSupabaseMode && Boolean(activeWorkspaceId),
  });

  const tasksQuery = useQuery({
    queryKey: activeWorkspaceId ? queryKeys.tasks.all(activeWorkspaceId) : ['tasks', 'none'],
    queryFn: () => taskService.list(activeWorkspaceId as string),
    enabled: isSupabaseMode && Boolean(activeWorkspaceId),
  });

  const subtasksQuery = useQuery({
    queryKey: activeWorkspaceId ? queryKeys.subtasks.all(activeWorkspaceId) : ['subtasks', 'none'],
    queryFn: () => subtaskService.listByWorkspace(activeWorkspaceId as string),
    enabled: isSupabaseMode && Boolean(activeWorkspaceId),
  });

  const notesQuery = useQuery({
    queryKey: activeWorkspaceId ? queryKeys.notes.all(activeWorkspaceId) : ['notes', 'none'],
    queryFn: () => noteService.list(activeWorkspaceId as string),
    enabled: isSupabaseMode && Boolean(activeWorkspaceId),
  });

  const noteLinksQuery = useQuery({
    queryKey: activeWorkspaceId ? queryKeys.noteLinks.all(activeWorkspaceId) : ['noteLinks', 'none'],
    queryFn: () => noteLinkService.listByWorkspace(activeWorkspaceId as string),
    enabled: isSupabaseMode && Boolean(activeWorkspaceId),
  });

  const activityQuery = useQuery({
    queryKey: activeWorkspaceId ? queryKeys.activity.all(activeWorkspaceId) : ['activity', 'none'],
    queryFn: () => activityLogService.list(activeWorkspaceId as string, 30),
    enabled: isSupabaseMode && Boolean(activeWorkspaceId),
  });

  const invalidateWorkspaceEntities = useCallback(
    async (wsId: string) => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: queryKeys.projects.all(wsId) }),
        queryClient.invalidateQueries({ queryKey: queryKeys.tasks.all(wsId) }),
        queryClient.invalidateQueries({ queryKey: queryKeys.subtasks.all(wsId) }),
        queryClient.invalidateQueries({ queryKey: queryKeys.notes.all(wsId) }),
        queryClient.invalidateQueries({ queryKey: queryKeys.noteLinks.all(wsId) }),
        queryClient.invalidateQueries({ queryKey: queryKeys.activity.all(wsId) }),
      ]);
    },
    [queryClient]
  );

  const refetchWorkspace = useCallback(async () => {
    if (!isSupabaseMode) return;
    await personalWorkspaceQuery.refetch();
    if (activeWorkspaceId) {
      await invalidateWorkspaceEntities(activeWorkspaceId);
    }
  }, [isSupabaseMode, personalWorkspaceQuery, activeWorkspaceId, invalidateWorkspaceEntities]);

  // ---------------------------------------------------------------------------
  // Best-effort Activity Log helper for Supabase mutations
  // ---------------------------------------------------------------------------
  const logActivityBestEffort = useCallback(
    (
      entityType: ActivityEntityType,
      action: string,
      targetLabel: string,
      contextLabel: string,
      entityId?: string | null
    ) => {
      if (!activeWorkspaceId || !userId) return;
      void activityLogService
        .append({
          workspaceId: activeWorkspaceId,
          actorId: userId,
          entityType,
          entityId: entityId ?? null,
          action,
          targetLabel,
          contextLabel,
        })
        .then(() => {
          void queryClient.invalidateQueries({
            queryKey: queryKeys.activity.all(activeWorkspaceId),
          });
        })
        .catch((err: unknown) => {
          if (import.meta.env.DEV) {
            console.warn('[WorkspaceContext] Failed to append activity log:', err);
          }
        });
    },
    [activeWorkspaceId, userId, queryClient]
  );

  // ---------------------------------------------------------------------------
  // Mapped Domain State (single source of truth per mode)
  // ---------------------------------------------------------------------------
  const supabaseProjects = useMemo<WorkspaceProject[]>(() => {
    if (!isSupabaseMode || !projectsQuery.data) return [];
    return projectsQuery.data.map(mapProjectRowToDomain);
  }, [isSupabaseMode, projectsQuery.data]);

  const supabaseTasks = useMemo<WorkspaceTask[]>(() => {
    if (!isSupabaseMode || !tasksQuery.data) return [];
    const subsByTask = new Map<string, Subtask[]>();
    for (const sub of subtasksQuery.data ?? []) {
      const list = subsByTask.get(sub.task_id);
      if (list) list.push(sub);
      else subsByTask.set(sub.task_id, [sub]);
    }
    return tasksQuery.data.map((row) => mapTaskRowToDomain(row, subsByTask.get(row.id) ?? []));
  }, [isSupabaseMode, tasksQuery.data, subtasksQuery.data]);

  const supabaseNotes = useMemo<WorkspaceNote[]>(() => {
    if (!isSupabaseMode || !notesQuery.data) return [];
    const linksByNote = new Map<string, NoteLink[]>();
    for (const link of noteLinksQuery.data ?? []) {
      const list = linksByNote.get(link.note_id);
      if (list) list.push(link);
      else linksByNote.set(link.note_id, [link]);
    }
    return notesQuery.data.map((row) => mapNoteRowToDomain(row, linksByNote.get(row.id) ?? []));
  }, [isSupabaseMode, notesQuery.data, noteLinksQuery.data]);

  const supabaseActivity = useMemo<WorkspaceActivityItem[]>(() => {
    if (!isSupabaseMode || !activityQuery.data) return [];
    return activityQuery.data.map((row) => mapActivityRowToDomain(row, userId ?? undefined));
  }, [isSupabaseMode, activityQuery.data, userId]);

  const projects = isSupabaseMode
    ? supabaseProjects
    : isGuestMode
    ? guestState.projects
    : isLocalPreviewMode
    ? localState.projects
    : EMPTY_PROJECTS;
  const tasks = isSupabaseMode
    ? supabaseTasks
    : isGuestMode
    ? guestState.tasks
    : isLocalPreviewMode
    ? localState.tasks
    : EMPTY_TASKS;
  const notes = isSupabaseMode
    ? supabaseNotes
    : isGuestMode
    ? guestState.notes
    : isLocalPreviewMode
    ? localState.notes
    : EMPTY_NOTES;
  const activity = isSupabaseMode
    ? supabaseActivity
    : isGuestMode
    ? guestState.activity
    : isLocalPreviewMode
    ? localState.activity
    : EMPTY_ACTIVITY;

  const isLoading =
    isSupabaseMode &&
    (personalWorkspaceQuery.isLoading ||
      (Boolean(activeWorkspaceId) &&
        (projectsQuery.isLoading ||
          tasksQuery.isLoading ||
          subtasksQuery.isLoading ||
          notesQuery.isLoading ||
          noteLinksQuery.isLoading)));

  const isFetching =
    isSupabaseMode &&
    (personalWorkspaceQuery.isFetching ||
      projectsQuery.isFetching ||
      tasksQuery.isFetching ||
      subtasksQuery.isFetching ||
      notesQuery.isFetching ||
      noteLinksQuery.isFetching ||
      activityQuery.isFetching);

  const firstQueryError = isSupabaseMode
    ? personalWorkspaceQuery.error ??
      projectsQuery.error ??
      tasksQuery.error ??
      subtasksQuery.error ??
      notesQuery.error ??
      noteLinksQuery.error ??
      activityQuery.error
    : null;

  const error = firstQueryError
    ? getErrorMessage(firstQueryError, 'Unable to load workspace data from Supabase.')
    : null;

  // ---------------------------------------------------------------------------
  // TanStack Query Mutations (Supabase mode)
  // ---------------------------------------------------------------------------
  const notifyMutationError = useCallback(
    (title: string, err: unknown) => {
      toast({
        title,
        description: getErrorMessage(err, 'Please try again.'),
        variant: 'error',
      });
    },
    [toast]
  );

  const requireWorkspaceIds = useCallback((): { workspaceId: string; userId: string } | null => {
    if (!activeWorkspaceId || !userId) {
      toast({
        title: 'Workspace still loading',
        description: 'Wait for your Supabase workspace to finish loading and try again.',
        variant: 'warning',
      });
      return null;
    }
    return { workspaceId: activeWorkspaceId, userId };
  }, [activeWorkspaceId, userId, toast]);

  const createProjectMutation = useMutation({
    mutationFn: (vars: {
      id: string;
      workspaceId: string;
      ownerId: string;
      input: ProjectInput;
    }) =>
      projectService.create({
        id: vars.id,
        workspaceId: vars.workspaceId,
        ownerId: vars.ownerId,
        name: vars.input.name,
        description: vars.input.description,
        category: vars.input.category,
        status: vars.input.status,
        priority: vars.input.priority,
        githubRepo: vars.input.githubRepo ?? null,
        targetDate: vars.input.targetDate,
      }),
    onMutate: async (vars) => {
      const key = queryKeys.projects.all(vars.workspaceId);
      await queryClient.cancelQueries({ queryKey: key });
      const previous = queryClient.getQueryData<Project[]>(key);
      const nowIso = new Date().toISOString();
      const optimistic: Project = {
        id: vars.id,
        workspace_id: vars.workspaceId,
        owner_id: vars.ownerId,
        name: vars.input.name.trim(),
        description: vars.input.description.trim() || null,
        category: vars.input.category.trim() || 'General',
        status: vars.input.status,
        priority: vars.input.priority,
        github_repo_full_name: vars.input.githubRepo?.trim() || null,
        target_date: normalizeNullableDate(vars.input.targetDate),
        progress_percent: vars.input.status === 'completed' ? 100 : vars.input.status === 'active' ? 15 : 0,
        created_at: nowIso,
        updated_at: nowIso,
      };
      queryClient.setQueryData<Project[]>(key, (old = []) => [optimistic, ...old]);
      return { previous, key };
    },
    onError: (err, _vars, ctx) => {
      if (ctx?.previous !== undefined) {
        queryClient.setQueryData(ctx.key, ctx.previous);
      }
      notifyMutationError('Failed to create project', err);
    },
    onSuccess: (created) => {
      logActivityBestEffort('project', 'created project', created.name, created.category, created.id);
    },
    onSettled: (_data, _err, vars) => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.projects.all(vars.workspaceId) });
    },
  });

  const updateProjectMutation = useMutation({
    mutationFn: (vars: {
      workspaceId: string;
      projectId: string;
      updates: Partial<ProjectInput>;
    }) =>
      projectService.update(vars.workspaceId, vars.projectId, {
        name: vars.updates.name,
        description: vars.updates.description,
        category: vars.updates.category,
        status: vars.updates.status,
        priority: vars.updates.priority,
        githubRepo: vars.updates.githubRepo,
        targetDate: vars.updates.targetDate,
      }),
    onMutate: async (vars) => {
      const key = queryKeys.projects.all(vars.workspaceId);
      await queryClient.cancelQueries({ queryKey: key });
      const previous = queryClient.getQueryData<Project[]>(key);
      queryClient.setQueryData<Project[]>(key, (old = []) =>
        old.map((p) => {
          if (p.id !== vars.projectId) return p;
          return {
            ...p,
            ...(vars.updates.name !== undefined ? { name: vars.updates.name.trim() } : {}),
            ...(vars.updates.description !== undefined
              ? { description: vars.updates.description.trim() || null }
              : {}),
            ...(vars.updates.category !== undefined
              ? { category: vars.updates.category.trim() || 'General' }
              : {}),
            ...(vars.updates.status !== undefined ? { status: vars.updates.status } : {}),
            ...(vars.updates.priority !== undefined ? { priority: vars.updates.priority } : {}),
            ...(vars.updates.githubRepo !== undefined
              ? { github_repo_full_name: vars.updates.githubRepo.trim() || null }
              : {}),
            ...(vars.updates.targetDate !== undefined
              ? { target_date: normalizeNullableDate(vars.updates.targetDate) }
              : {}),
            updated_at: new Date().toISOString(),
          };
        })
      );
      return { previous, key };
    },
    onError: (err, _vars, ctx) => {
      if (ctx?.previous !== undefined) {
        queryClient.setQueryData(ctx.key, ctx.previous);
      }
      notifyMutationError('Failed to update project', err);
    },
    onSuccess: (updated) => {
      logActivityBestEffort('project', 'updated project', updated.name, 'Projects', updated.id);
    },
    onSettled: (_data, _err, vars) => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.projects.all(vars.workspaceId) });
    },
  });

  const deleteProjectMutation = useMutation({
    mutationFn: (vars: { workspaceId: string; projectId: string; projectName: string }) =>
      projectService.delete(vars.workspaceId, vars.projectId),
    onMutate: async (vars) => {
      const pKey = queryKeys.projects.all(vars.workspaceId);
      const tKey = queryKeys.tasks.all(vars.workspaceId);
      const nKey = queryKeys.notes.all(vars.workspaceId);
      await Promise.all([
        queryClient.cancelQueries({ queryKey: pKey }),
        queryClient.cancelQueries({ queryKey: tKey }),
        queryClient.cancelQueries({ queryKey: nKey }),
      ]);
      const prevProjects = queryClient.getQueryData<Project[]>(pKey);
      const prevTasks = queryClient.getQueryData<Task[]>(tKey);
      const prevNotes = queryClient.getQueryData<Note[]>(nKey);

      queryClient.setQueryData<Project[]>(pKey, (old = []) =>
        old.filter((p) => p.id !== vars.projectId)
      );
      queryClient.setQueryData<Task[]>(tKey, (old = []) =>
        old.map((t) => (t.project_id === vars.projectId ? { ...t, project_id: null } : t))
      );
      queryClient.setQueryData<Note[]>(nKey, (old = []) =>
        old.map((n) => (n.project_id === vars.projectId ? { ...n, project_id: null } : n))
      );

      return { prevProjects, prevTasks, prevNotes, pKey, tKey, nKey };
    },
    onError: (err, _vars, ctx) => {
      if (ctx) {
        if (ctx.prevProjects !== undefined) queryClient.setQueryData(ctx.pKey, ctx.prevProjects);
        if (ctx.prevTasks !== undefined) queryClient.setQueryData(ctx.tKey, ctx.prevTasks);
        if (ctx.prevNotes !== undefined) queryClient.setQueryData(ctx.nKey, ctx.prevNotes);
      }
      notifyMutationError('Failed to delete project', err);
    },
    onSuccess: (_data, vars) => {
      logActivityBestEffort('project', 'deleted project', vars.projectName, 'Projects', vars.projectId);
    },
    onSettled: (_data, _err, vars) => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.projects.all(vars.workspaceId) });
      void queryClient.invalidateQueries({ queryKey: queryKeys.tasks.all(vars.workspaceId) });
      void queryClient.invalidateQueries({ queryKey: queryKeys.notes.all(vars.workspaceId) });
    },
  });

  const createTaskMutation = useMutation({
    mutationFn: async (vars: {
      id: string;
      workspaceId: string;
      creatorId: string;
      input: TaskInput;
      subtaskRows: { id: string; title: string; isCompleted: boolean; position: number }[];
    }) => {
      const created = await taskService.create({
        id: vars.id,
        workspaceId: vars.workspaceId,
        creatorId: vars.creatorId,
        projectId: vars.input.projectId,
        title: vars.input.title,
        description: vars.input.description ?? null,
        status: vars.input.status,
        priority: vars.input.priority,
        dueDate: vars.input.dueDate,
      });

      if (vars.subtaskRows.length > 0) {
        await subtaskService.createMany(
          vars.subtaskRows.map((s) => ({
            id: s.id,
            taskId: created.id,
            workspaceId: vars.workspaceId,
            title: s.title,
            isCompleted: s.isCompleted,
            position: s.position,
          }))
        );
      }
      return created;
    },
    onMutate: async (vars) => {
      const tKey = queryKeys.tasks.all(vars.workspaceId);
      const sKey = queryKeys.subtasks.all(vars.workspaceId);
      await Promise.all([
        queryClient.cancelQueries({ queryKey: tKey }),
        queryClient.cancelQueries({ queryKey: sKey }),
      ]);
      const prevTasks = queryClient.getQueryData<Task[]>(tKey);
      const prevSubtasks = queryClient.getQueryData<Subtask[]>(sKey);
      const nowIso = new Date().toISOString();

      const optimisticTask: Task = {
        id: vars.id,
        workspace_id: vars.workspaceId,
        project_id: vars.input.projectId,
        creator_id: vars.creatorId,
        assignee_id: null,
        title: vars.input.title.trim(),
        description: vars.input.description?.trim() || null,
        status: vars.input.status,
        priority: vars.input.priority,
        due_date: normalizeNullableDate(vars.input.dueDate),
        completed_at: vars.input.status === 'done' ? nowIso : null,
        position: 0,
        created_at: nowIso,
        updated_at: nowIso,
      };
      queryClient.setQueryData<Task[]>(tKey, (old = []) => [optimisticTask, ...old]);

      if (vars.subtaskRows.length > 0) {
        const optimisticSubs: Subtask[] = vars.subtaskRows.map((s) => ({
          id: s.id,
          task_id: vars.id,
          workspace_id: vars.workspaceId,
          title: s.title,
          is_completed: s.isCompleted,
          position: s.position,
          created_at: nowIso,
          updated_at: nowIso,
        }));
        queryClient.setQueryData<Subtask[]>(sKey, (old = []) => [...old, ...optimisticSubs]);
      }

      return { prevTasks, prevSubtasks, tKey, sKey };
    },
    onError: (err, _vars, ctx) => {
      if (ctx) {
        if (ctx.prevTasks !== undefined) queryClient.setQueryData(ctx.tKey, ctx.prevTasks);
        if (ctx.prevSubtasks !== undefined) queryClient.setQueryData(ctx.sKey, ctx.prevSubtasks);
      }
      notifyMutationError('Failed to create task', err);
    },
    onSuccess: (created, vars) => {
      const projectName =
        queryClient
          .getQueryData<Project[]>(queryKeys.projects.all(vars.workspaceId))
          ?.find((p) => p.id === created.project_id)?.name ?? 'Personal';
      logActivityBestEffort('task', 'created task', created.title, projectName, created.id);
    },
    onSettled: (_data, _err, vars) => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.tasks.all(vars.workspaceId) });
      void queryClient.invalidateQueries({ queryKey: queryKeys.subtasks.all(vars.workspaceId) });
      void queryClient.invalidateQueries({ queryKey: queryKeys.projects.all(vars.workspaceId) });
    },
  });

  const updateTaskMutation = useMutation({
    mutationFn: async (vars: {
      workspaceId: string;
      taskId: string;
      updates: Partial<TaskInput>;
    }) => {
      const updated = await taskService.update(vars.workspaceId, vars.taskId, {
        title: vars.updates.title,
        description: vars.updates.description,
        projectId: vars.updates.projectId,
        status: vars.updates.status,
        priority: vars.updates.priority,
        dueDate: vars.updates.dueDate,
      });

      if (vars.updates.subtasks !== undefined) {
        await subtaskService.syncForTask(vars.workspaceId, vars.taskId, vars.updates.subtasks);
      }
      return updated;
    },
    onMutate: async (vars) => {
      const tKey = queryKeys.tasks.all(vars.workspaceId);
      await queryClient.cancelQueries({ queryKey: tKey });
      const prevTasks = queryClient.getQueryData<Task[]>(tKey);
      queryClient.setQueryData<Task[]>(tKey, (old = []) =>
        old.map((t) => {
          if (t.id !== vars.taskId) return t;
          return {
            ...t,
            ...(vars.updates.title !== undefined ? { title: vars.updates.title.trim() } : {}),
            ...(vars.updates.description !== undefined
              ? { description: vars.updates.description.trim() || null }
              : {}),
            ...(vars.updates.projectId !== undefined
              ? { project_id: vars.updates.projectId }
              : {}),
            ...(vars.updates.status !== undefined ? { status: vars.updates.status } : {}),
            ...(vars.updates.priority !== undefined ? { priority: vars.updates.priority } : {}),
            ...(vars.updates.dueDate !== undefined
              ? { due_date: normalizeNullableDate(vars.updates.dueDate) }
              : {}),
            updated_at: new Date().toISOString(),
          };
        })
      );
      return { prevTasks, tKey };
    },
    onError: (err, _vars, ctx) => {
      if (ctx?.prevTasks !== undefined) {
        queryClient.setQueryData(ctx.tKey, ctx.prevTasks);
      }
      notifyMutationError('Failed to update task', err);
    },
    onSuccess: (updated, vars) => {
      const projectName =
        queryClient
          .getQueryData<Project[]>(queryKeys.projects.all(vars.workspaceId))
          ?.find((p) => p.id === updated.project_id)?.name ?? 'Personal';
      logActivityBestEffort('task', 'updated task', updated.title, projectName, updated.id);
    },
    onSettled: (_data, _err, vars) => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.tasks.all(vars.workspaceId) });
      void queryClient.invalidateQueries({ queryKey: queryKeys.subtasks.all(vars.workspaceId) });
      void queryClient.invalidateQueries({ queryKey: queryKeys.projects.all(vars.workspaceId) });
    },
  });

  const moveTaskStatusMutation = useMutation({
    mutationFn: (vars: {
      workspaceId: string;
      taskId: string;
      status: WorkspaceTaskStatus;
      taskTitle: string;
      projectName: string;
    }) => taskService.moveStatus(vars.workspaceId, vars.taskId, vars.status),
    onMutate: async (vars) => {
      const tKey = queryKeys.tasks.all(vars.workspaceId);
      await queryClient.cancelQueries({ queryKey: tKey });
      const prevTasks = queryClient.getQueryData<Task[]>(tKey);
      const nowIso = new Date().toISOString();
      queryClient.setQueryData<Task[]>(tKey, (old = []) =>
        old.map((t) =>
          t.id === vars.taskId
            ? {
                ...t,
                status: vars.status,
                completed_at: vars.status === 'done' ? nowIso : null,
                updated_at: nowIso,
              }
            : t
        )
      );
      return { prevTasks, tKey };
    },
    onError: (err, _vars, ctx) => {
      if (ctx?.prevTasks !== undefined) {
        queryClient.setQueryData(ctx.tKey, ctx.prevTasks);
      }
      notifyMutationError('Failed to move task', err);
    },
    onSuccess: (_data, vars) => {
      const actionVerb = isTaskDone(vars.status)
        ? 'completed task'
        : `moved task to ${vars.status.replace('_', ' ')}`;
      logActivityBestEffort('task', actionVerb, vars.taskTitle, vars.projectName, vars.taskId);
    },
    onSettled: (_data, _err, vars) => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.tasks.all(vars.workspaceId) });
      void queryClient.invalidateQueries({ queryKey: queryKeys.projects.all(vars.workspaceId) });
    },
  });

  const deleteTaskMutation = useMutation({
    mutationFn: (vars: {
      workspaceId: string;
      taskId: string;
      taskTitle: string;
      projectName: string;
    }) => taskService.delete(vars.workspaceId, vars.taskId),
    onMutate: async (vars) => {
      const tKey = queryKeys.tasks.all(vars.workspaceId);
      const sKey = queryKeys.subtasks.all(vars.workspaceId);
      await Promise.all([
        queryClient.cancelQueries({ queryKey: tKey }),
        queryClient.cancelQueries({ queryKey: sKey }),
      ]);
      const prevTasks = queryClient.getQueryData<Task[]>(tKey);
      const prevSubtasks = queryClient.getQueryData<Subtask[]>(sKey);
      queryClient.setQueryData<Task[]>(tKey, (old = []) => old.filter((t) => t.id !== vars.taskId));
      queryClient.setQueryData<Subtask[]>(sKey, (old = []) =>
        old.filter((s) => s.task_id !== vars.taskId)
      );
      return { prevTasks, prevSubtasks, tKey, sKey };
    },
    onError: (err, _vars, ctx) => {
      if (ctx) {
        if (ctx.prevTasks !== undefined) queryClient.setQueryData(ctx.tKey, ctx.prevTasks);
        if (ctx.prevSubtasks !== undefined) queryClient.setQueryData(ctx.sKey, ctx.prevSubtasks);
      }
      notifyMutationError('Failed to delete task', err);
    },
    onSuccess: (_data, vars) => {
      logActivityBestEffort('task', 'deleted task', vars.taskTitle, vars.projectName, vars.taskId);
    },
    onSettled: (_data, _err, vars) => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.tasks.all(vars.workspaceId) });
      void queryClient.invalidateQueries({ queryKey: queryKeys.subtasks.all(vars.workspaceId) });
      void queryClient.invalidateQueries({ queryKey: queryKeys.projects.all(vars.workspaceId) });
    },
  });

  const toggleSubtaskMutation = useMutation({
    mutationFn: (vars: { workspaceId: string; subtaskId: string; nextCompleted: boolean }) =>
      subtaskService.toggle(vars.workspaceId, vars.subtaskId, vars.nextCompleted),
    onMutate: async (vars) => {
      const sKey = queryKeys.subtasks.all(vars.workspaceId);
      await queryClient.cancelQueries({ queryKey: sKey });
      const prev = queryClient.getQueryData<Subtask[]>(sKey);
      queryClient.setQueryData<Subtask[]>(sKey, (old = []) =>
        old.map((s) =>
          s.id === vars.subtaskId ? { ...s, is_completed: vars.nextCompleted } : s
        )
      );
      return { prev, sKey };
    },
    onError: (err, _vars, ctx) => {
      if (ctx?.prev !== undefined) queryClient.setQueryData(ctx.sKey, ctx.prev);
      notifyMutationError('Failed to update subtask', err);
    },
    onSettled: (_data, _err, vars) => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.subtasks.all(vars.workspaceId) });
    },
  });

  const addSubtaskMutation = useMutation({
    mutationFn: (vars: {
      id: string;
      workspaceId: string;
      taskId: string;
      title: string;
      position: number;
    }) =>
      subtaskService.create({
        id: vars.id,
        workspaceId: vars.workspaceId,
        taskId: vars.taskId,
        title: vars.title,
        isCompleted: false,
        position: vars.position,
      }),
    onMutate: async (vars) => {
      const sKey = queryKeys.subtasks.all(vars.workspaceId);
      await queryClient.cancelQueries({ queryKey: sKey });
      const prev = queryClient.getQueryData<Subtask[]>(sKey);
      const nowIso = new Date().toISOString();
      queryClient.setQueryData<Subtask[]>(sKey, (old = []) => [
        ...old,
        {
          id: vars.id,
          task_id: vars.taskId,
          workspace_id: vars.workspaceId,
          title: vars.title.trim(),
          is_completed: false,
          position: vars.position,
          created_at: nowIso,
          updated_at: nowIso,
        },
      ]);
      return { prev, sKey };
    },
    onError: (err, _vars, ctx) => {
      if (ctx?.prev !== undefined) queryClient.setQueryData(ctx.sKey, ctx.prev);
      notifyMutationError('Failed to add subtask', err);
    },
    onSettled: (_data, _err, vars) => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.subtasks.all(vars.workspaceId) });
    },
  });

  const deleteSubtaskMutation = useMutation({
    mutationFn: (vars: { workspaceId: string; subtaskId: string }) =>
      subtaskService.delete(vars.workspaceId, vars.subtaskId),
    onMutate: async (vars) => {
      const sKey = queryKeys.subtasks.all(vars.workspaceId);
      await queryClient.cancelQueries({ queryKey: sKey });
      const prev = queryClient.getQueryData<Subtask[]>(sKey);
      queryClient.setQueryData<Subtask[]>(sKey, (old = []) =>
        old.filter((s) => s.id !== vars.subtaskId)
      );
      return { prev, sKey };
    },
    onError: (err, _vars, ctx) => {
      if (ctx?.prev !== undefined) queryClient.setQueryData(ctx.sKey, ctx.prev);
      notifyMutationError('Failed to delete subtask', err);
    },
    onSettled: (_data, _err, vars) => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.subtasks.all(vars.workspaceId) });
    },
  });

  const createNoteMutation = useMutation({
    mutationFn: async (vars: {
      id: string;
      workspaceId: string;
      authorId: string;
      input: NoteInput;
    }) => {
      const created = await noteService.create({
        id: vars.id,
        workspaceId: vars.workspaceId,
        authorId: vars.authorId,
        projectId: vars.input.projectId,
        title: vars.input.title,
        content: vars.input.content,
      });

      const links = vars.input.resourceLinks ?? [];
      if (links.length > 0) {
        await noteLinkService.createMany(
          links.map((link, idx) => ({
            noteId: created.id,
            workspaceId: vars.workspaceId,
            label: link.label,
            url: link.url,
            position: idx,
          }))
        );
      }
      return created;
    },
    onMutate: async (vars) => {
      const nKey = queryKeys.notes.all(vars.workspaceId);
      await queryClient.cancelQueries({ queryKey: nKey });
      const prevNotes = queryClient.getQueryData<Note[]>(nKey);
      const nowIso = new Date().toISOString();
      queryClient.setQueryData<Note[]>(nKey, (old = []) => [
        {
          id: vars.id,
          workspace_id: vars.workspaceId,
          project_id: vars.input.projectId,
          author_id: vars.authorId,
          title: vars.input.title.trim(),
          content: vars.input.content,
          created_at: nowIso,
          updated_at: nowIso,
        },
        ...old,
      ]);
      return { prevNotes, nKey };
    },
    onError: (err, _vars, ctx) => {
      if (ctx?.prevNotes !== undefined) {
        queryClient.setQueryData(ctx.nKey, ctx.prevNotes);
      }
      notifyMutationError('Failed to create note', err);
    },
    onSuccess: (created, vars) => {
      const projectName =
        queryClient
          .getQueryData<Project[]>(queryKeys.projects.all(vars.workspaceId))
          ?.find((p) => p.id === created.project_id)?.name ?? 'General Notes';
      logActivityBestEffort('note', 'created note', created.title, projectName, created.id);
    },
    onSettled: (_data, _err, vars) => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.notes.all(vars.workspaceId) });
      void queryClient.invalidateQueries({ queryKey: queryKeys.noteLinks.all(vars.workspaceId) });
    },
  });

  const updateNoteMutation = useMutation({
    mutationFn: async (vars: {
      workspaceId: string;
      noteId: string;
      updates: Partial<NoteInput>;
    }) => {
      const updated = await noteService.update(vars.workspaceId, vars.noteId, {
        title: vars.updates.title,
        content: vars.updates.content,
        projectId: vars.updates.projectId,
      });

      if (vars.updates.resourceLinks !== undefined) {
        await noteLinkService.replaceForNote(
          vars.workspaceId,
          vars.noteId,
          vars.updates.resourceLinks
        );
      }
      return updated;
    },
    onMutate: async (vars) => {
      const nKey = queryKeys.notes.all(vars.workspaceId);
      await queryClient.cancelQueries({ queryKey: nKey });
      const prevNotes = queryClient.getQueryData<Note[]>(nKey);
      queryClient.setQueryData<Note[]>(nKey, (old = []) =>
        old.map((n) =>
          n.id === vars.noteId
            ? {
                ...n,
                ...(vars.updates.title !== undefined ? { title: vars.updates.title.trim() } : {}),
                ...(vars.updates.content !== undefined ? { content: vars.updates.content } : {}),
                ...(vars.updates.projectId !== undefined
                  ? { project_id: vars.updates.projectId }
                  : {}),
                updated_at: new Date().toISOString(),
              }
            : n
        )
      );
      return { prevNotes, nKey };
    },
    onError: (err, _vars, ctx) => {
      if (ctx?.prevNotes !== undefined) {
        queryClient.setQueryData(ctx.nKey, ctx.prevNotes);
      }
      notifyMutationError('Failed to save note', err);
    },
    onSuccess: (updated, vars) => {
      const projectName =
        queryClient
          .getQueryData<Project[]>(queryKeys.projects.all(vars.workspaceId))
          ?.find((p) => p.id === updated.project_id)?.name ?? 'General Notes';
      logActivityBestEffort('note', 'updated note', updated.title, projectName, updated.id);
    },
    onSettled: (_data, _err, vars) => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.notes.all(vars.workspaceId) });
      void queryClient.invalidateQueries({ queryKey: queryKeys.noteLinks.all(vars.workspaceId) });
    },
  });

  const deleteNoteMutation = useMutation({
    mutationFn: (vars: { workspaceId: string; noteId: string; noteTitle: string }) =>
      noteService.delete(vars.workspaceId, vars.noteId),
    onMutate: async (vars) => {
      const nKey = queryKeys.notes.all(vars.workspaceId);
      const lKey = queryKeys.noteLinks.all(vars.workspaceId);
      await Promise.all([
        queryClient.cancelQueries({ queryKey: nKey }),
        queryClient.cancelQueries({ queryKey: lKey }),
      ]);
      const prevNotes = queryClient.getQueryData<Note[]>(nKey);
      const prevLinks = queryClient.getQueryData<NoteLink[]>(lKey);
      queryClient.setQueryData<Note[]>(nKey, (old = []) => old.filter((n) => n.id !== vars.noteId));
      queryClient.setQueryData<NoteLink[]>(lKey, (old = []) =>
        old.filter((l) => l.note_id !== vars.noteId)
      );
      return { prevNotes, prevLinks, nKey, lKey };
    },
    onError: (err, _vars, ctx) => {
      if (ctx) {
        if (ctx.prevNotes !== undefined) queryClient.setQueryData(ctx.nKey, ctx.prevNotes);
        if (ctx.prevLinks !== undefined) queryClient.setQueryData(ctx.lKey, ctx.prevLinks);
      }
      notifyMutationError('Failed to delete note', err);
    },
    onSuccess: (_data, vars) => {
      logActivityBestEffort('note', 'deleted note', vars.noteTitle, 'Notes', vars.noteId);
    },
    onSettled: (_data, _err, vars) => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.notes.all(vars.workspaceId) });
      void queryClient.invalidateQueries({ queryKey: queryKeys.noteLinks.all(vars.workspaceId) });
    },
  });

  const isMutating =
    createProjectMutation.isPending ||
    updateProjectMutation.isPending ||
    deleteProjectMutation.isPending ||
    createTaskMutation.isPending ||
    updateTaskMutation.isPending ||
    moveTaskStatusMutation.isPending ||
    deleteTaskMutation.isPending ||
    toggleSubtaskMutation.isPending ||
    addSubtaskMutation.isPending ||
    deleteSubtaskMutation.isPending ||
    createNoteMutation.isPending ||
    updateNoteMutation.isPending ||
    deleteNoteMutation.isPending;

  // ---------------------------------------------------------------------------
  // Local Preview Helper
  // ---------------------------------------------------------------------------
  const appendLocalActivity = (
    prev: WorkspaceActivityItem[],
    action: string,
    target: string,
    context: string,
    category: WorkspaceActivityItem['category']
  ): WorkspaceActivityItem[] => {
    const item: WorkspaceActivityItem = {
      id: `act-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      actor: isGuestMode ? 'Guest' : 'You',
      action,
      target,
      context,
      timestamp: nowStamp(),
      category,
      isSample: false,
    };
    return [item, ...prev].slice(0, 30);
  };

  // ---------------------------------------------------------------------------
  // Derived Lookup & Progress Maps (Single calculation over active source)
  // ---------------------------------------------------------------------------
  const projectsById = useMemo(() => {
    const map = new Map<string, WorkspaceProject>();
    for (const project of projects) {
      map.set(project.id, project);
    }
    return map;
  }, [projects]);

  const taskStatsByProject = useMemo(() => {
    const taskStats = new Map<
      string,
      { total: number; done: number; review: number; inProgress: number }
    >();
    for (const task of tasks) {
      if (!task.projectId) continue;
      const entry = taskStats.get(task.projectId) ?? {
        total: 0,
        done: 0,
        review: 0,
        inProgress: 0,
      };
      entry.total += 1;
      if (isTaskDone(task.status)) entry.done += 1;
      else if (task.status === 'review') entry.review += 1;
      else if (task.status === 'in_progress') entry.inProgress += 1;
      taskStats.set(task.projectId, entry);
    }
    return taskStats;
  }, [tasks]);

  const projectProgressMap = useMemo(() => {
    const progressMap = new Map<string, number>();
    for (const project of projects) {
      const stats = taskStatsByProject.get(project.id) ?? {
        total: 0,
        done: 0,
        review: 0,
        inProgress: 0,
      };
      progressMap.set(project.id, calculateProjectProgress(project.status, stats));
    }
    return progressMap;
  }, [projects, taskStatsByProject]);

  const getProjectById = useCallback(
    (id: string | null) => {
      if (!id) return undefined;
      return projectsById.get(id);
    },
    [projectsById]
  );

  const getProjectProgress = useCallback(
    (projectId: string) => projectProgressMap.get(projectId) ?? 0,
    [projectProgressMap]
  );

  const getProjectTaskStats = useCallback(
    (projectId: string) => {
      const stats = taskStatsByProject.get(projectId);
      return stats ? { total: stats.total, completed: stats.done } : { total: 0, completed: 0 };
    },
    [taskStatsByProject]
  );

  // ---------------------------------------------------------------------------
  // Public CRUD Actions (preserving synchronous return types for existing UI)
  // ---------------------------------------------------------------------------
  const createProject = useCallback(
    (input: ProjectInput): WorkspaceProject => {
      const today = toISODate(new Date());
      const id = isSupabaseMode ? generateUuid() : `proj-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      const newProject: WorkspaceProject = {
        id,
        name: input.name.trim(),
        description: input.description.trim(),
        category: input.category.trim() || 'General',
        status: input.status,
        priority: input.priority,
        githubRepo: input.githubRepo?.trim() || undefined,
        targetDate: input.targetDate,
        createdAt: today,
        updatedAt: today,
        isSample: false,
      };

      if (isSupabaseMode) {
        const ids = requireWorkspaceIds();
        if (ids) {
          createProjectMutation.mutate({
            id,
            workspaceId: ids.workspaceId,
            ownerId: ids.userId,
            input,
          });
        }
        return newProject;
      }

      if (isUsingClientState) {
        updateLocalState((prev) => ({
          ...prev,
          projects: [newProject, ...prev.projects],
          activity: appendLocalActivity(
            prev.activity,
            'created project',
            newProject.name,
            newProject.category,
            'project'
          ),
        }));
      }
      return newProject;
    },
    [isSupabaseMode, isUsingClientState, requireWorkspaceIds, createProjectMutation, updateLocalState]
  );

  const updateProject = useCallback(
    (id: string, updates: Partial<ProjectInput>) => {
      if (isSupabaseMode) {
        const ids = requireWorkspaceIds();
        if (!ids) return;
        updateProjectMutation.mutate({
          workspaceId: ids.workspaceId,
          projectId: id,
          updates,
        });
        return;
      }

      if (!isUsingClientState) return;
      const today = toISODate(new Date());
      updateLocalState((prev) => {
        const existing = prev.projects.find((p) => p.id === id);
        if (!existing) return prev;
        const nextName = updates.name !== undefined ? updates.name.trim() : existing.name;
        return {
          ...prev,
          projects: prev.projects.map((p) =>
            p.id === id
              ? {
                  ...p,
                  ...updates,
                  name: nextName,
                  description:
                    updates.description !== undefined ? updates.description.trim() : p.description,
                  category: updates.category !== undefined ? updates.category.trim() : p.category,
                  githubRepo:
                    updates.githubRepo !== undefined
                      ? updates.githubRepo.trim() || undefined
                      : p.githubRepo,
                  updatedAt: today,
                  isSample: false,
                }
              : p
          ),
          activity: appendLocalActivity(prev.activity, 'updated project', nextName, 'Projects', 'project'),
        };
      });
    },
    [isSupabaseMode, isUsingClientState, requireWorkspaceIds, updateProjectMutation, updateLocalState]
  );

  const deleteProject = useCallback(
    (id: string) => {
      if (isSupabaseMode) {
        const ids = requireWorkspaceIds();
        if (!ids) return;
        const target = projectsById.get(id);
        deleteProjectMutation.mutate({
          workspaceId: ids.workspaceId,
          projectId: id,
          projectName: target?.name ?? 'Project',
        });
        return;
      }

      if (!isUsingClientState) return;
      updateLocalState((prev) => {
        const target = prev.projects.find((p) => p.id === id);
        if (!target) return prev;
        return {
          ...prev,
          projects: prev.projects.filter((p) => p.id !== id),
          tasks: prev.tasks.map((t) => (t.projectId === id ? { ...t, projectId: null } : t)),
          notes: prev.notes.map((n) => (n.projectId === id ? { ...n, projectId: null } : n)),
          activity: appendLocalActivity(prev.activity, 'deleted project', target.name, 'Projects', 'project'),
        };
      });
    },
    [isSupabaseMode, isUsingClientState, requireWorkspaceIds, projectsById, deleteProjectMutation, updateLocalState]
  );

  const createTask = useCallback(
    (input: TaskInput): WorkspaceTask => {
      const today = toISODate(new Date());
      const taskId = isSupabaseMode ? generateUuid() : `task-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      const normalizedSubtasks: WorkspaceSubtask[] = (input.subtasks ?? []).map((s) => ({
        ...s,
        id: isSupabaseMode ? generateUuid() : s.id,
        title: s.title.trim(),
      })).filter((s) => s.title.length > 0);

      const newTask: WorkspaceTask = {
        id: taskId,
        title: input.title.trim(),
        description: input.description?.trim() || undefined,
        projectId: input.projectId,
        status: input.status,
        priority: input.priority,
        dueDate: input.dueDate,
        subtasks: normalizedSubtasks,
        createdAt: today,
        updatedAt: today,
        isSample: false,
      };

      if (isSupabaseMode) {
        const ids = requireWorkspaceIds();
        if (ids) {
          createTaskMutation.mutate({
            id: taskId,
            workspaceId: ids.workspaceId,
            creatorId: ids.userId,
            input,
            subtaskRows: normalizedSubtasks.map((s, idx) => ({
              id: s.id,
              title: s.title,
              isCompleted: s.completed,
              position: idx,
            })),
          });
        }
        return newTask;
      }

      if (isUsingClientState) {
        updateLocalState((prev) => {
          const projectName =
            prev.projects.find((p) => p.id === newTask.projectId)?.name ?? 'Personal';
          return {
            ...prev,
            tasks: [newTask, ...prev.tasks],
            activity: appendLocalActivity(prev.activity, 'created task', newTask.title, projectName, 'task'),
          };
        });
      }
      return newTask;
    },
    [isSupabaseMode, isUsingClientState, requireWorkspaceIds, createTaskMutation, updateLocalState]
  );

  const updateTask = useCallback(
    (id: string, updates: Partial<TaskInput>) => {
      if (isSupabaseMode) {
        const ids = requireWorkspaceIds();
        if (!ids) return;
        updateTaskMutation.mutate({
          workspaceId: ids.workspaceId,
          taskId: id,
          updates,
        });
        return;
      }

      if (!isUsingClientState) return;
      const today = toISODate(new Date());
      updateLocalState((prev) => {
        const existing = prev.tasks.find((t) => t.id === id);
        if (!existing) return prev;
        const nextTitle = updates.title !== undefined ? updates.title.trim() : existing.title;
        const nextProjectId =
          updates.projectId !== undefined ? updates.projectId : existing.projectId;
        const projectName = prev.projects.find((p) => p.id === nextProjectId)?.name ?? 'Personal';
        return {
          ...prev,
          tasks: prev.tasks.map((t) => {
            if (t.id !== id) return t;
            const nextTask: WorkspaceTask = {
              ...t,
              ...updates,
              title: nextTitle,
              description:
                updates.description !== undefined
                  ? updates.description.trim() || undefined
                  : t.description,
              updatedAt: today,
              isSample: false,
            };
            if (updates.status !== undefined && updates.status !== t.status) {
              delete nextTask.legacyStatus;
            }
            return nextTask;
          }),
          activity: appendLocalActivity(prev.activity, 'updated task', nextTitle, projectName, 'task'),
        };
      });
    },
    [isSupabaseMode, isUsingClientState, requireWorkspaceIds, updateTaskMutation, updateLocalState]
  );

  const deleteTask = useCallback(
    (id: string) => {
      if (isSupabaseMode) {
        const ids = requireWorkspaceIds();
        if (!ids) return;
        const target = tasks.find((t) => t.id === id);
        const projectName = getProjectById(target?.projectId ?? null)?.name ?? 'Personal';
        deleteTaskMutation.mutate({
          workspaceId: ids.workspaceId,
          taskId: id,
          taskTitle: target?.title ?? 'Task',
          projectName,
        });
        return;
      }

      if (!isUsingClientState) return;
      updateLocalState((prev) => {
        const target = prev.tasks.find((t) => t.id === id);
        if (!target) return prev;
        const projectName =
          prev.projects.find((p) => p.id === target.projectId)?.name ?? 'Personal';
        return {
          ...prev,
          tasks: prev.tasks.filter((t) => t.id !== id),
          activity: appendLocalActivity(prev.activity, 'deleted task', target.title, projectName, 'task'),
        };
      });
    },
    [isSupabaseMode, isUsingClientState, requireWorkspaceIds, tasks, getProjectById, deleteTaskMutation, updateLocalState]
  );

  const moveTaskStatus = useCallback(
    (id: string, status: WorkspaceTaskStatus) => {
      if (isSupabaseMode) {
        const ids = requireWorkspaceIds();
        if (!ids) return;
        const target = tasks.find((t) => t.id === id);
        if (!target || target.status === status) return;
        const projectName = getProjectById(target.projectId)?.name ?? 'Personal';
        moveTaskStatusMutation.mutate({
          workspaceId: ids.workspaceId,
          taskId: id,
          status,
          taskTitle: target.title,
          projectName,
        });
        return;
      }

      if (!isUsingClientState) return;
      const today = toISODate(new Date());
      updateLocalState((prev) => {
        const target = prev.tasks.find((t) => t.id === id);
        if (!target || (target.status === status && !target.legacyStatus)) return prev;
        const projectName =
          prev.projects.find((p) => p.id === target.projectId)?.name ?? 'Personal';
        const actionVerb = isTaskDone(status)
          ? 'completed task'
          : `moved task to ${status.replace('_', ' ')}`;
        return {
          ...prev,
          tasks: prev.tasks.map((t) => {
            if (t.id !== id) return t;
            const nextTask: WorkspaceTask = {
              ...t,
              status,
              updatedAt: today,
              isSample: false,
            };
            delete nextTask.legacyStatus;
            return nextTask;
          }),
          activity: appendLocalActivity(prev.activity, actionVerb, target.title, projectName, 'task'),
        };
      });
    },
    [isSupabaseMode, isUsingClientState, requireWorkspaceIds, tasks, getProjectById, moveTaskStatusMutation, updateLocalState]
  );

  const toggleSubtask = useCallback(
    (taskId: string, subtaskId: string) => {
      if (isSupabaseMode) {
        const ids = requireWorkspaceIds();
        if (!ids) return;
        const parentTask = tasks.find((t) => t.id === taskId);
        const sub = parentTask?.subtasks.find((s) => s.id === subtaskId);
        if (!sub) return;
        toggleSubtaskMutation.mutate({
          workspaceId: ids.workspaceId,
          subtaskId,
          nextCompleted: !sub.completed,
        });
        return;
      }

      if (!isUsingClientState) return;
      const today = toISODate(new Date());
      updateLocalState((prev) => ({
        ...prev,
        tasks: prev.tasks.map((t) =>
          t.id === taskId
            ? {
                ...t,
                updatedAt: today,
                subtasks: t.subtasks.map((s) =>
                  s.id === subtaskId ? { ...s, completed: !s.completed } : s
                ),
              }
            : t
        ),
      }));
    },
    [isSupabaseMode, isUsingClientState, requireWorkspaceIds, tasks, toggleSubtaskMutation, updateLocalState]
  );

  const addSubtask = useCallback(
    (taskId: string, title: string) => {
      const clean = title.trim();
      if (!clean) return;

      if (isSupabaseMode) {
        const ids = requireWorkspaceIds();
        if (!ids) return;
        const parentTask = tasks.find((t) => t.id === taskId);
        addSubtaskMutation.mutate({
          id: generateUuid(),
          workspaceId: ids.workspaceId,
          taskId,
          title: clean,
          position: parentTask?.subtasks.length ?? 0,
        });
        return;
      }

      if (!isUsingClientState) return;
      const today = toISODate(new Date());
      updateLocalState((prev) => ({
        ...prev,
        tasks: prev.tasks.map((t) =>
          t.id === taskId
            ? {
                ...t,
                updatedAt: today,
                subtasks: [
                  ...t.subtasks,
                  {
                    id: `sub-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
                    title: clean,
                    completed: false,
                  },
                ],
              }
            : t
        ),
      }));
    },
    [isSupabaseMode, isUsingClientState, requireWorkspaceIds, tasks, addSubtaskMutation, updateLocalState]
  );

  const deleteSubtask = useCallback(
    (taskId: string, subtaskId: string) => {
      if (isSupabaseMode) {
        const ids = requireWorkspaceIds();
        if (!ids) return;
        deleteSubtaskMutation.mutate({
          workspaceId: ids.workspaceId,
          subtaskId,
        });
        return;
      }

      if (!isUsingClientState) return;
      const today = toISODate(new Date());
      updateLocalState((prev) => ({
        ...prev,
        tasks: prev.tasks.map((t) =>
          t.id === taskId
            ? {
                ...t,
                updatedAt: today,
                subtasks: t.subtasks.filter((s) => s.id !== subtaskId),
              }
            : t
        ),
      }));
    },
    [isSupabaseMode, isUsingClientState, requireWorkspaceIds, deleteSubtaskMutation, updateLocalState]
  );

  const createNote = useCallback(
    (input: NoteInput): WorkspaceNote => {
      const today = toISODate(new Date());
      const noteId = isSupabaseMode ? generateUuid() : `note-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      const newNote: WorkspaceNote = {
        id: noteId,
        title: input.title.trim(),
        content: input.content.trim(),
        projectId: input.projectId,
        resourceLinks: input.resourceLinks ?? [],
        attachmentNames: isSupabaseMode ? [] : (input.attachmentNames ?? []),
        updatedAt: today,
        isSample: false,
      };

      if (isSupabaseMode) {
        const ids = requireWorkspaceIds();
        if (ids) {
          createNoteMutation.mutate({
            id: noteId,
            workspaceId: ids.workspaceId,
            authorId: ids.userId,
            input: {
              ...input,
              content: input.content.trim(),
            },
          });
        }
        return newNote;
      }

      if (isUsingClientState) {
        updateLocalState((prev) => {
          const projectName =
            prev.projects.find((p) => p.id === newNote.projectId)?.name ?? 'General Notes';
          return {
            ...prev,
            notes: [newNote, ...prev.notes],
            activity: appendLocalActivity(prev.activity, 'created note', newNote.title, projectName, 'note'),
          };
        });
      }
      return newNote;
    },
    [isSupabaseMode, isUsingClientState, requireWorkspaceIds, createNoteMutation, updateLocalState]
  );

  const updateNote = useCallback(
    (id: string, updates: Partial<NoteInput>) => {
      if (isSupabaseMode) {
        const ids = requireWorkspaceIds();
        if (!ids) return;
        updateNoteMutation.mutate({
          workspaceId: ids.workspaceId,
          noteId: id,
          updates: {
            ...updates,
            ...(updates.content !== undefined ? { content: updates.content.trim() } : {}),
          },
        });
        return;
      }

      if (!isUsingClientState) return;
      const today = toISODate(new Date());
      updateLocalState((prev) => {
        const existing = prev.notes.find((n) => n.id === id);
        if (!existing) return prev;
        const nextTitle = updates.title !== undefined ? updates.title.trim() : existing.title;
        const nextProjectId =
          updates.projectId !== undefined ? updates.projectId : existing.projectId;
        const projectName = prev.projects.find((p) => p.id === nextProjectId)?.name ?? 'General Notes';
        return {
          ...prev,
          notes: prev.notes.map((n) =>
            n.id === id
              ? {
                  ...n,
                  ...updates,
                  title: nextTitle,
                  content: updates.content !== undefined ? updates.content.trim() : n.content,
                  updatedAt: today,
                  isSample: false,
                }
              : n
          ),
          activity: appendLocalActivity(prev.activity, 'updated note', nextTitle, projectName, 'note'),
        };
      });
    },
    [isSupabaseMode, isUsingClientState, requireWorkspaceIds, updateNoteMutation, updateLocalState]
  );

  const deleteNote = useCallback(
    (id: string) => {
      if (isSupabaseMode) {
        const ids = requireWorkspaceIds();
        if (!ids) return;
        const target = notes.find((n) => n.id === id);
        deleteNoteMutation.mutate({
          workspaceId: ids.workspaceId,
          noteId: id,
          noteTitle: target?.title ?? 'Note',
        });
        return;
      }

      if (!isUsingClientState) return;
      updateLocalState((prev) => {
        const target = prev.notes.find((n) => n.id === id);
        if (!target) return prev;
        return {
          ...prev,
          notes: prev.notes.filter((n) => n.id !== id),
          activity: appendLocalActivity(prev.activity, 'deleted note', target.title, 'Notes', 'note'),
        };
      });
    },
    [isSupabaseMode, isUsingClientState, requireWorkspaceIds, notes, deleteNoteMutation, updateLocalState]
  );

  const clearWorkspaceData = useCallback(() => {
    if (isSupabaseMode) {
      const ids = requireWorkspaceIds();
      if (!ids) return;
      void workspaceService
        .clearWorkspaceEntities(ids.workspaceId)
        .then(async () => {
          await invalidateWorkspaceEntities(ids.workspaceId);
          toast({
            title: 'Workspace cleared',
            description: 'Removed projects, tasks, subtasks, and notes. Activity logs and local backups are preserved.',
          });
        })
        .catch((err: unknown) => notifyMutationError('Failed to clear workspace', err));
      return;
    }

    if (isUsingClientState) {
      updateLocalState(getEmptyLocalState());
    }
  }, [isSupabaseMode, isUsingClientState, requireWorkspaceIds, invalidateWorkspaceEntities, toast, notifyMutationError, updateLocalState]);

  const restoreSampleData = useCallback(() => {
    if (isSupabaseMode) {
      const ids = requireWorkspaceIds();
      if (!ids) return;
      void localMigrationService
        .seedSampleData(ids.workspaceId, ids.userId)
        .then(async () => {
          await invalidateWorkspaceEntities(ids.workspaceId);
          toast({
            title: 'Sample starter data added',
            description: 'Added starter records to your Supabase workspace without duplicating existing items.',
            variant: 'success',
          });
        })
        .catch((err: unknown) => notifyMutationError('Failed to add sample data', err));
      return;
    }

    if (isUsingClientState) {
      updateLocalState(getDefaultLocalState());
    }
  }, [isSupabaseMode, isUsingClientState, requireWorkspaceIds, invalidateWorkspaceEntities, toast, notifyMutationError, updateLocalState]);

  const runLocalMigration = useCallback(
    async (options: { includeSampleData: boolean }): Promise<LocalMigrationResult> => {
      if (!isSupabaseMode || !userId) {
        return {
          ok: false,
          workspaceId: '',
          status: 'failed',
          backupKey: '',
          importedCounts: { projects: 0, tasks: 0, subtasks: 0, notes: 0, noteLinks: 0, activity: 0 },
          skippedExistingCounts: { projects: 0, tasks: 0, subtasks: 0, notes: 0, noteLinks: 0, activity: 0 },
          warnings: [],
          verifiedCount: 0,
          error: 'Sign in with Supabase before importing local workspace data.',
        };
      }

      const result = await localMigrationService.importToSupabase({
        userId,
        workspaceId: activeWorkspaceId ?? undefined,
        includeSampleData: options.includeSampleData,
      });

      setMigrationRevision((r) => r + 1);
      if (result.workspaceId) {
        await invalidateWorkspaceEntities(result.workspaceId);
      }
      return result;
    },
    [isSupabaseMode, userId, activeWorkspaceId, invalidateWorkspaceEntities]
  );

  const hasSampleData = useMemo(
    () =>
      projects.some((p) => p.isSample) ||
      tasks.some((t) => t.isSample) ||
      notes.some((n) => n.isSample),
    [projects, tasks, notes]
  );

  const value = useMemo<WorkspaceContextValue>(
    () => ({
      dataSource: isSupabaseMode ? 'supabase' : isGuestMode ? 'guest' : 'local',
      workspaceId: activeWorkspaceId,
      isLoading,
      isFetching,
      isMutating,
      error,
      refetchWorkspace,
      localMigrationInspection,
      migrationBannerDismissed,
      dismissLocalMigrationBanner,
      runLocalMigration,
      projects,
      tasks,
      notes,
      activity,
      hasSampleData,
      getProjectById,
      getProjectProgress,
      getProjectTaskStats,
      createProject,
      updateProject,
      deleteProject,
      createTask,
      updateTask,
      deleteTask,
      moveTaskStatus,
      toggleSubtask,
      addSubtask,
      deleteSubtask,
      createNote,
      updateNote,
      deleteNote,
      clearWorkspaceData,
      restoreSampleData,
    }),
    [
      isSupabaseMode,
      isGuestMode,
      activeWorkspaceId,
      isLoading,
      isFetching,
      isMutating,
      error,
      refetchWorkspace,
      localMigrationInspection,
      migrationBannerDismissed,
      dismissLocalMigrationBanner,
      runLocalMigration,
      projects,
      tasks,
      notes,
      activity,
      hasSampleData,
      getProjectById,
      getProjectProgress,
      getProjectTaskStats,
      createProject,
      updateProject,
      deleteProject,
      createTask,
      updateTask,
      deleteTask,
      moveTaskStatus,
      toggleSubtask,
      addSubtask,
      deleteSubtask,
      createNote,
      updateNote,
      deleteNote,
      clearWorkspaceData,
      restoreSampleData,
    ]
  );

  return <WorkspaceContext.Provider value={value}>{children}</WorkspaceContext.Provider>;
};

export function useWorkspace(): WorkspaceContextValue {
  const ctx = useContext(WorkspaceContext);
  if (!ctx) {
    throw new Error('useWorkspace must be used within a WorkspaceProvider');
  }
  return ctx;
}
