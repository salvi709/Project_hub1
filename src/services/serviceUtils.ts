export interface ServiceErrorOptions {
  code?: string;
  status?: number;
  isAuthError?: boolean;
  isForbidden?: boolean;
  cause?: unknown;
}

export class ServiceError extends Error {
  readonly code?: string;
  readonly status?: number;
  readonly isAuthError: boolean;
  readonly isForbidden: boolean;
  readonly cause?: unknown;

  constructor(message: string, options: ServiceErrorOptions = {}) {
    super(message);
    this.name = 'ServiceError';
    this.code = options.code;
    this.status = options.status;
    this.isAuthError = Boolean(options.isAuthError);
    this.isForbidden = Boolean(options.isForbidden);
    this.cause = options.cause;
  }
}

interface PostgrestLikeError {
  message?: string;
  code?: string;
  details?: string | null;
  hint?: string | null;
  status?: number;
}

const AUTH_ERROR_CODES = new Set(['PGRST301', 'PGRST302', 'PGRST303', '401']);
const FORBIDDEN_ERROR_CODES = new Set(['42501', '403']);
const NON_RETRYABLE_CODES = new Set([
  '22P02',
  '23502',
  '23503',
  '23505',
  '23514',
  '42501',
  'PGRST116',
  'PGRST301',
  'PGRST302',
  'PGRST303',
]);

export function toServiceError(error: unknown, fallbackMessage: string): ServiceError {
  if (error instanceof ServiceError) {
    return error;
  }

  if (error && typeof error === 'object') {
    const pg = error as PostgrestLikeError;
    const code = typeof pg.code === 'string' ? pg.code : undefined;
    const status = typeof pg.status === 'number' ? pg.status : undefined;
    const rawMessage = typeof pg.message === 'string' ? pg.message : fallbackMessage;
    const lower = rawMessage.toLowerCase();

    const isAuthError =
      status === 401 ||
      (code !== undefined && AUTH_ERROR_CODES.has(code)) ||
      lower.includes('jwt expired') ||
      lower.includes('invalid jwt') ||
      lower.includes('authentication required');

    const isForbidden =
      status === 403 ||
      (code !== undefined && FORBIDDEN_ERROR_CODES.has(code)) ||
      lower.includes('row-level security') ||
      lower.includes('permission denied') ||
      lower.includes('not authorized');

    if (isAuthError) {
      return new ServiceError('Your session has expired. Please sign in again.', {
        code,
        status: status ?? 401,
        isAuthError: true,
        isForbidden: false,
        cause: error,
      });
    }

    if (isForbidden) {
      return new ServiceError('You do not have permission to perform this action in this workspace.', {
        code,
        status: status ?? 403,
        isAuthError: false,
        isForbidden: true,
        cause: error,
      });
    }

    return new ServiceError(rawMessage || fallbackMessage, {
      code,
      status,
      cause: error,
    });
  }

  if (error instanceof Error && error.message) {
    return new ServiceError(error.message, { cause: error });
  }

  return new ServiceError(fallbackMessage, { cause: error });
}

export function isNonRetryableServiceError(error: unknown): boolean {
  if (!(error instanceof ServiceError)) {
    return false;
  }
  if (error.isAuthError || error.isForbidden) {
    return true;
  }
  if (error.status !== undefined && error.status >= 400 && error.status < 500) {
    return true;
  }
  if (error.code && NON_RETRYABLE_CODES.has(error.code)) {
    return true;
  }
  return false;
}

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export function isValidUuid(value: string): boolean {
  return UUID_REGEX.test(value);
}

export function generateUuid(): string {
  if (typeof globalThis.crypto !== 'undefined' && typeof globalThis.crypto.randomUUID === 'function') {
    return globalThis.crypto.randomUUID();
  }
  // Fallback RFC-4122 v4 formatted identifier for restricted test environments.
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (char) => {
    const rand = Math.floor(Math.random() * 16);
    const val = char === 'x' ? rand : (rand & 0x3) | 0x8;
    return val.toString(16);
  });
}

/**
 * Generates a deterministic RFC-4122 v4-style UUID string from a seed string.
 * Used for idempotent localStorage-to-Supabase imports so retries produce the
 * exact same primary keys and never create duplicate cloud records.
 */
export function deterministicUuidFromSeed(seed: string): string {
  const hashPart = (salt: number): string => {
    let h1 = 0xdeadbeef ^ salt;
    let h2 = 0x41c6ce57 ^ salt;
    for (let i = 0; i < seed.length; i++) {
      const ch = seed.charCodeAt(i);
      h1 = Math.imul(h1 ^ ch, 2654435761);
      h2 = Math.imul(h2 ^ ch, 1597334677);
    }
    h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
    h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
    return (h1 >>> 0).toString(16).padStart(8, '0') + (h2 >>> 0).toString(16).padStart(8, '0');
  };

  const hex = hashPart(0x1f3d) + hashPart(0x9e37);
  const versionNibble = '4';
  const variantNibble = ((parseInt(hex[16], 16) & 0x3) | 0x8).toString(16);
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${versionNibble}${hex.slice(13, 16)}-${variantNibble}${hex.slice(17, 20)}-${hex.slice(20, 32)}`;
}
