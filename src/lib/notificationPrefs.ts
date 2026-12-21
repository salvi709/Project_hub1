import { useCallback, useEffect, useState } from 'react';
import { safeReadJson, safeWriteJson } from './storage';

export const NOTIF_PREFS_KEY = 'projecthub-notification-prefs';
const NOTIF_PREFS_EVENT = 'projecthub:notification-prefs-changed';

export interface NotificationPrefs {
  dueReminders: boolean;
  milestoneAlerts: boolean;
  weeklyDigest: boolean;
}

export const DEFAULT_NOTIFICATION_PREFS: NotificationPrefs = {
  dueReminders: true,
  milestoneAlerts: true,
  weeklyDigest: false,
};

function isPartialPrefs(candidate: unknown): candidate is Partial<NotificationPrefs> {
  return candidate !== null && typeof candidate === 'object' && !Array.isArray(candidate);
}

export function loadNotificationPrefs(): NotificationPrefs {
  const { value } = safeReadJson<Partial<NotificationPrefs>>(NOTIF_PREFS_KEY, isPartialPrefs);
  if (!value) return DEFAULT_NOTIFICATION_PREFS;
  return {
    dueReminders:
      typeof value.dueReminders === 'boolean'
        ? value.dueReminders
        : DEFAULT_NOTIFICATION_PREFS.dueReminders,
    milestoneAlerts:
      typeof value.milestoneAlerts === 'boolean'
        ? value.milestoneAlerts
        : DEFAULT_NOTIFICATION_PREFS.milestoneAlerts,
    weeklyDigest:
      typeof value.weeklyDigest === 'boolean'
        ? value.weeklyDigest
        : DEFAULT_NOTIFICATION_PREFS.weeklyDigest,
  };
}

export function saveNotificationPrefs(next: NotificationPrefs) {
  const result = safeWriteJson(NOTIF_PREFS_KEY, next);
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent<NotificationPrefs>(NOTIF_PREFS_EVENT, { detail: next }));
  }
  return result;
}

export function useNotificationPrefs() {
  const [prefs, setPrefs] = useState<NotificationPrefs>(loadNotificationPrefs);

  useEffect(() => {
    const handleLocalChange = (event: Event) => {
      const custom = event as CustomEvent<NotificationPrefs>;
      if (custom.detail) {
        setPrefs(custom.detail);
      } else {
        setPrefs(loadNotificationPrefs());
      }
    };

    const handleStorage = (event: StorageEvent) => {
      if (event.key === NOTIF_PREFS_KEY) {
        setPrefs(loadNotificationPrefs());
      }
    };

    window.addEventListener(NOTIF_PREFS_EVENT, handleLocalChange);
    window.addEventListener('storage', handleStorage);
    return () => {
      window.removeEventListener(NOTIF_PREFS_EVENT, handleLocalChange);
      window.removeEventListener('storage', handleStorage);
    };
  }, []);

  const updatePref = useCallback(
    <K extends keyof NotificationPrefs>(key: K, value: NotificationPrefs[K]) => {
      const current = loadNotificationPrefs();
      const next: NotificationPrefs = {
        ...current,
        [key]: value,
      };
      setPrefs(next);
      return saveNotificationPrefs(next);
    },
    []
  );

  return { prefs, updatePref };
}
