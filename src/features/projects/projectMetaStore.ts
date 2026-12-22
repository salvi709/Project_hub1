import { useCallback, useEffect, useState } from 'react';
import {
  safeReadJson,
  safeReadSessionJson,
  safeRemoveSessionItem,
  safeWriteJson,
  safeWriteSessionJson,
} from '../../lib/storage';
import { toISODate } from '../../lib/date';
import { GUEST_META_STORAGE_KEY, isGuestModeStored } from '../auth/guestMode';
import type { WorkspaceProject } from '../../types/domain';

export type ProjectType = 'personal' | 'collab';

export interface ProjectCollaborator {
  id: string;
  name: string;
  email?: string;
  role: string;
}

export interface ProjectFrontendMeta {
  projectType: ProjectType;
  startDate: string;
  collaborators: ProjectCollaborator[];
  source?: 'manual' | 'github-preview';
}

const META_STORAGE_KEY = 'projectflow-project-meta-v1';

/**
 * Default frontend-only classification for built-in sample projects so Personal
 * and Collab sections are cleanly separated without modifying database schemas.
 */
const DEFAULT_SAMPLE_META: Record<string, ProjectFrontendMeta> = {
  'proj-sample-1': {
    projectType: 'personal',
    startDate: '',
    collaborators: [],
    source: 'manual',
  },
  'proj-sample-2': {
    projectType: 'collab',
    startDate: '',
    collaborators: [
      { id: 'collab-a', name: 'Riya Sharma', email: 'riya@example.com', role: 'Backend' },
      { id: 'collab-b', name: 'Arjun Mehta', email: 'arjun@example.com', role: 'Reviewer' },
    ],
    source: 'manual',
  },
  'proj-sample-3': {
    projectType: 'collab',
    startDate: '',
    collaborators: [
      { id: 'collab-c', name: 'Ananya Patel', email: 'ananya@example.com', role: 'Design Lead' },
      { id: 'collab-d', name: 'Kabir Verma', email: 'kabir@example.com', role: 'Frontend' },
    ],
    source: 'manual',
  },
  'proj-sample-4': {
    projectType: 'personal',
    startDate: '',
    collaborators: [],
    source: 'manual',
  },
};

type MetaMap = Record<string, ProjectFrontendMeta>;
type Listener = () => void;

const listeners = new Set<Listener>();
let guestModeOverride: boolean | null = null;

export function isProjectMetaGuestMode(): boolean {
  return guestModeOverride !== null ? guestModeOverride : isGuestModeStored();
}

export function setProjectMetaGuestMode(active: boolean): void {
  guestModeOverride = active;
  emitChange();
}

export function clearGuestProjectMeta(): void {
  safeRemoveSessionItem(GUEST_META_STORAGE_KEY);
  emitChange();
}

function emitChange() {
  listeners.forEach((fn) => fn());
}

function readMetaMap(): MetaMap {
  const result = isProjectMetaGuestMode()
    ? safeReadSessionJson<MetaMap>(GUEST_META_STORAGE_KEY)
    : safeReadJson<MetaMap>(META_STORAGE_KEY);
  if (!result.value || typeof result.value !== 'object' || Array.isArray(result.value)) {
    return {};
  }
  return result.value;
}

function writeMetaMap(next: MetaMap): void {
  if (isProjectMetaGuestMode()) {
    safeWriteSessionJson(GUEST_META_STORAGE_KEY, next);
  } else {
    safeWriteJson(META_STORAGE_KEY, next);
  }
  emitChange();
}

export function getProjectMetaFromMap(
  map: MetaMap,
  project: Pick<WorkspaceProject, 'id' | 'createdAt'>
): ProjectFrontendMeta {
  const saved = map[project.id];
  if (saved) {
    return {
      projectType: saved.projectType === 'collab' ? 'collab' : 'personal',
      startDate: saved.startDate || toISODate(new Date(project.createdAt)),
      collaborators: Array.isArray(saved.collaborators) ? saved.collaborators : [],
      source: saved.source ?? 'manual',
    };
  }
  const sampleDefault = DEFAULT_SAMPLE_META[project.id];
  if (sampleDefault) {
    return {
      ...sampleDefault,
      startDate: sampleDefault.startDate || toISODate(new Date(project.createdAt)),
    };
  }
  return {
    projectType: 'personal',
    startDate: toISODate(new Date(project.createdAt)),
    collaborators: [],
    source: 'manual',
  };
}

export function setProjectMeta(projectId: string, meta: ProjectFrontendMeta): void {
  const current = readMetaMap();
  writeMetaMap({
    ...current,
    [projectId]: meta,
  });
}

export function removeProjectMeta(projectId: string): void {
  const current = readMetaMap();
  if (!(projectId in current)) return;
  const next = { ...current };
  delete next[projectId];
  writeMetaMap(next);
}

/**
 * Reactive hook providing frontend-only Personal/Collab classification,
 * start dates, and collaborator lists.
 * Uses localStorage in normal mode and strictly isolated sessionStorage in Guest Preview Mode.
 */
export function useProjectMeta() {
  const [metaMap, setMetaMap] = useState<MetaMap>(() => readMetaMap());

  useEffect(() => {
    const sync = () => setMetaMap(readMetaMap());
    listeners.add(sync);

    const onStorage = (e: StorageEvent) => {
      if (!isProjectMetaGuestMode() && e.key === META_STORAGE_KEY) sync();
    };
    window.addEventListener('storage', onStorage);

    return () => {
      listeners.delete(sync);
      window.removeEventListener('storage', onStorage);
    };
  }, []);

  const getMeta = useCallback(
    (project: Pick<WorkspaceProject, 'id' | 'createdAt'>): ProjectFrontendMeta =>
      getProjectMetaFromMap(metaMap, project),
    [metaMap]
  );

  const saveMeta = useCallback((projectId: string, meta: ProjectFrontendMeta) => {
    setProjectMeta(projectId, meta);
  }, []);

  const deleteMeta = useCallback((projectId: string) => {
    removeProjectMeta(projectId);
  }, []);

  return { metaMap, getMeta, saveMeta, deleteMeta };
}
