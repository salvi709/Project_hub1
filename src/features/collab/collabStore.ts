import { useCallback, useEffect, useState } from 'react';
import {
  safeReadJson,
  safeReadSessionJson,
  safeWriteJson,
  safeWriteSessionJson,
} from '../../lib/storage';
import type { WorkspaceProject } from '../../types/domain';
import { GUEST_COLLAB_STORAGE_KEY, isGuestModeStored } from '../auth/guestMode';
import type { ProjectCollaborator } from '../projects/projectMetaStore';
import { createCollabWorkspaceSeed } from './seedData';
import type { CollabActivityEvent, CollabActivityType, CollabWorkspaceData } from './types';

export const COLLAB_STORAGE_KEY = 'projectflow-collab-workspaces-v1';

type CollabStoreMap = Record<string, CollabWorkspaceData>;
type Listener = () => void;

const listeners = new Set<Listener>();

function emitChange(): void {
  listeners.forEach((fn) => fn());
}

function readCollabMap(isGuest: boolean): CollabStoreMap {
  const result = isGuest
    ? safeReadSessionJson<CollabStoreMap>(GUEST_COLLAB_STORAGE_KEY)
    : safeReadJson<CollabStoreMap>(COLLAB_STORAGE_KEY);
  if (!result.value || typeof result.value !== 'object' || Array.isArray(result.value)) {
    return {};
  }
  return result.value;
}

function writeCollabMap(next: CollabStoreMap, isGuest: boolean): void {
  if (isGuest) {
    safeWriteSessionJson(GUEST_COLLAB_STORAGE_KEY, next);
  } else {
    safeWriteJson(COLLAB_STORAGE_KEY, next);
  }
  emitChange();
}

export function getCollabTimestamp(): string {
  const now = new Date();
  return `Today · ${now.toLocaleTimeString('en-US', {
    hour: 'numeric',
    minute: '2-digit',
  })}`;
}

export function createActivityEvent(
  type: CollabActivityType,
  actorId: string,
  actorName: string,
  summary: string,
  target: string
): CollabActivityEvent {
  return {
    id: `cact-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    type,
    actorId,
    actorName,
    summary,
    target,
    timestamp: getCollabTimestamp(),
  };
}

export function getCollabWorkspaceForProject(
  project: Pick<WorkspaceProject, 'id' | 'name' | 'createdAt'>,
  collaborators: ProjectCollaborator[] = [],
  isGuest: boolean = isGuestModeStored()
): CollabWorkspaceData {
  const map = readCollabMap(isGuest);
  const existing = map[project.id];
  if (existing && existing.projectId === project.id) {
    return existing;
  }
  return createCollabWorkspaceSeed(project, collaborators);
}

export function saveCollabWorkspaceForProject(
  projectId: string,
  nextData: CollabWorkspaceData,
  isGuest: boolean = isGuestModeStored()
): void {
  const current = readCollabMap(isGuest);
  writeCollabMap(
    {
      ...current,
      [projectId]: nextData,
    },
    isGuest
  );
}

export function removeCollabWorkspaceForProject(
  projectId: string,
  isGuest: boolean = isGuestModeStored()
): void {
  const current = readCollabMap(isGuest);
  if (!(projectId in current)) return;
  const next = { ...current };
  delete next[projectId];
  writeCollabMap(next, isGuest);
}

/**
 * Isolated per-project Collab Workspace hook.
 * Every Collab Project owns a strictly independent workspace record keyed by projectId.
 * Guest Preview Mode stores changes in sessionStorage only so real localStorage & Supabase
 * are never touched.
 */
export function useCollabWorkspace(
  project: Pick<WorkspaceProject, 'id' | 'name' | 'createdAt'>,
  collaborators: ProjectCollaborator[] = [],
  isGuestMode?: boolean
) {
  const resolvedGuest = isGuestMode ?? isGuestModeStored();

  const [data, setData] = useState<CollabWorkspaceData>(() =>
    getCollabWorkspaceForProject(project, collaborators, resolvedGuest)
  );

  useEffect(() => {
    const sync = () => {
      setData(getCollabWorkspaceForProject(project, collaborators, resolvedGuest));
    };
    sync();
    listeners.add(sync);

    const onStorage = (e: StorageEvent) => {
      if (!resolvedGuest && e.key === COLLAB_STORAGE_KEY) {
        sync();
      }
    };
    window.addEventListener('storage', onStorage);
    return () => {
      listeners.delete(sync);
      window.removeEventListener('storage', onStorage);
    };
    // Re-sync cleanly when switching between different Collab Project workspaces or Guest mode
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [project.id, resolvedGuest]);

  const updateWorkspace = useCallback(
    (updater: (prev: CollabWorkspaceData) => CollabWorkspaceData) => {
      const current = getCollabWorkspaceForProject(project, collaborators, resolvedGuest);
      const next = updater(current);
      saveCollabWorkspaceForProject(project.id, next, resolvedGuest);
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [project.id, project.name, project.createdAt, resolvedGuest]
  );

  const resetWorkspace = useCallback(() => {
    const fresh = createCollabWorkspaceSeed(project, collaborators);
    saveCollabWorkspaceForProject(project.id, fresh, resolvedGuest);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [project.id, project.name, project.createdAt, resolvedGuest]);

  const deleteWorkspaceData = useCallback(() => {
    removeCollabWorkspaceForProject(project.id, resolvedGuest);
  }, [project.id, resolvedGuest]);

  return {
    data,
    updateWorkspace,
    resetWorkspace,
    deleteWorkspaceData,
    isGuestStorage: resolvedGuest,
  };
}
