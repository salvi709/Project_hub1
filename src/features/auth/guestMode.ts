import {
  safeReadSessionItem,
  safeRemoveSessionItem,
} from '../../lib/storage';

/**
 * Isolated sessionStorage keys strictly scoped to Guest Preview Mode.
 * None of these overlap with real localStorage workspace keys
 * (`projecthub-workspace-v2`, `projectflow-project-meta-v1`, etc.)
 * so guest exploration can never overwrite real user data.
 */
export const GUEST_MODE_SESSION_KEY = 'projectflow-guest-mode';
export const GUEST_WORKSPACE_STORAGE_KEY = 'projectflow-guest-workspace-v1';
export const GUEST_META_STORAGE_KEY = 'projectflow-guest-meta-v1';
export const GUEST_READ_REMINDERS_KEY = 'projectflow-guest-read-reminders-v1';
export const GUEST_COLLAB_STORAGE_KEY = 'projectflow-guest-collab-workspaces-v1';
export const GUEST_PINNED_NOTES_KEY = 'projectflow-guest-pinned-notes-v1';

export function isGuestModeStored(): boolean {
  return safeReadSessionItem(GUEST_MODE_SESSION_KEY) === 'true';
}

export function clearAllGuestStorage(): void {
  safeRemoveSessionItem(GUEST_MODE_SESSION_KEY);
  safeRemoveSessionItem(GUEST_WORKSPACE_STORAGE_KEY);
  safeRemoveSessionItem(GUEST_META_STORAGE_KEY);
  safeRemoveSessionItem(GUEST_READ_REMINDERS_KEY);
  safeRemoveSessionItem(GUEST_COLLAB_STORAGE_KEY);
  safeRemoveSessionItem(GUEST_PINNED_NOTES_KEY);
}
