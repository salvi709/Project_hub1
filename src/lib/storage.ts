export interface StorageReadResult<T> {
  value: T | null;
  error: string | null;
  hadCorruptData: boolean;
}

export interface StorageWriteResult {
  ok: boolean;
  error: string | null;
  isQuotaError: boolean;
}

export function isQuotaExceededError(err: unknown): boolean {
  if (!err || typeof err !== 'object') return false;
  const domErr = err as { name?: string; code?: number };
  return (
    domErr.name === 'QuotaExceededError' ||
    domErr.name === 'NS_ERROR_DOM_QUOTA_REACHED' ||
    domErr.code === 22 ||
    domErr.code === 1014
  );
}

export function safeReadJson<T>(
  key: string,
  validator?: (candidate: unknown) => candidate is T
): StorageReadResult<T> {
  if (typeof window === 'undefined') {
    return { value: null, error: null, hadCorruptData: false };
  }

  let raw: string | null;
  try {
    raw = window.localStorage.getItem(key);
  } catch {
    return {
      value: null,
      error: 'Browser storage is unavailable. Changes may not persist across reloads.',
      hadCorruptData: false,
    };
  }

  if (raw === null) {
    return { value: null, error: null, hadCorruptData: false };
  }

  try {
    const parsed: unknown = JSON.parse(raw);
    if (validator && !validator(parsed)) {
      return {
        value: null,
        error: `Saved data for "${key}" has an unexpected format and could not be loaded.`,
        hadCorruptData: true,
      };
    }
    return { value: parsed as T, error: null, hadCorruptData: false };
  } catch {
    return {
      value: null,
      error: `Saved data for "${key}" is corrupted and could not be parsed.`,
      hadCorruptData: true,
    };
  }
}

export function safeWriteJson(key: string, value: unknown): StorageWriteResult {
  if (typeof window === 'undefined') {
    return { ok: true, error: null, isQuotaError: false };
  }

  let serialized: string;
  try {
    serialized = JSON.stringify(value);
  } catch {
    return {
      ok: false,
      error: 'Failed to serialize workspace data for local storage.',
      isQuotaError: false,
    };
  }

  try {
    window.localStorage.setItem(key, serialized);
    return { ok: true, error: null, isQuotaError: false };
  } catch (err) {
    if (isQuotaExceededError(err)) {
      return {
        ok: false,
        error:
          'Local browser storage quota is full. Export a JSON backup from Settings and clear old items to avoid losing changes.',
        isQuotaError: true,
      };
    }
    return {
      ok: false,
      error: 'Unable to save changes to local browser storage.',
      isQuotaError: false,
    };
  }
}

export function safeReadSessionItem(key: string): string | null {
  if (typeof window === 'undefined') return null;
  try {
    return window.sessionStorage.getItem(key);
  } catch {
    return null;
  }
}

export function safeWriteSessionItem(key: string, value: string): boolean {
  if (typeof window === 'undefined') return false;
  try {
    window.sessionStorage.setItem(key, value);
    return true;
  } catch {
    return false;
  }
}

export function safeRemoveSessionItem(key: string): void {
  if (typeof window === 'undefined') return;
  try {
    window.sessionStorage.removeItem(key);
  } catch {
    // Ignore storage removal errors in restricted contexts
  }
}

export function safeReadSessionJson<T>(
  key: string,
  validator?: (candidate: unknown) => candidate is T
): StorageReadResult<T> {
  if (typeof window === 'undefined') {
    return { value: null, error: null, hadCorruptData: false };
  }

  let raw: string | null;
  try {
    raw = window.sessionStorage.getItem(key);
  } catch {
    return {
      value: null,
      error: 'Session storage is unavailable.',
      hadCorruptData: false,
    };
  }

  if (raw === null) {
    return { value: null, error: null, hadCorruptData: false };
  }

  try {
    const parsed: unknown = JSON.parse(raw);
    if (validator && !validator(parsed)) {
      return {
        value: null,
        error: `Session data for "${key}" has an unexpected format.`,
        hadCorruptData: true,
      };
    }
    return { value: parsed as T, error: null, hadCorruptData: false };
  } catch {
    return {
      value: null,
      error: `Session data for "${key}" could not be parsed.`,
      hadCorruptData: true,
    };
  }
}

export function safeWriteSessionJson(key: string, value: unknown): StorageWriteResult {
  if (typeof window === 'undefined') {
    return { ok: true, error: null, isQuotaError: false };
  }

  let serialized: string;
  try {
    serialized = JSON.stringify(value);
  } catch {
    return {
      ok: false,
      error: 'Failed to serialize temporary session data.',
      isQuotaError: false,
    };
  }

  try {
    window.sessionStorage.setItem(key, serialized);
    return { ok: true, error: null, isQuotaError: false };
  } catch (err) {
    if (isQuotaExceededError(err)) {
      return {
        ok: false,
        error: 'Session storage quota is full.',
        isQuotaError: true,
      };
    }
    return {
      ok: false,
      error: 'Unable to save temporary session data.',
      isQuotaError: false,
    };
  }
}

