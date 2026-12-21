const ALLOWED_EXTERNAL_PROTOCOLS = new Set(['http:', 'https:']);
const EXPLICIT_SCHEME_REGEX = /^[a-zA-Z][a-zA-Z0-9+.-]*:/;

export function isSafeExternalUrl(raw: string): boolean {
  const trimmed = raw.trim();
  if (!trimmed) return false;
  try {
    const parsed = new URL(trimmed);
    return ALLOWED_EXTERNAL_PROTOCOLS.has(parsed.protocol);
  } catch {
    return false;
  }
}

export interface NormalizedUrlResult {
  url: string | null;
  error: string | null;
}

export function normalizeExternalUrl(raw: string): NormalizedUrlResult {
  const trimmed = raw.trim();
  if (!trimmed) {
    return { url: null, error: 'Please enter a URL.' };
  }

  // Reject any explicit non-http(s) scheme immediately (e.g., javascript:, data:, vbscript:, file:)
  if (EXPLICIT_SCHEME_REGEX.test(trimmed)) {
    try {
      const parsed = new URL(trimmed);
      if (!ALLOWED_EXTERNAL_PROTOCOLS.has(parsed.protocol)) {
        return {
          url: null,
          error: 'Only http:// and https:// URLs are allowed.',
        };
      }
      if (!parsed.hostname) {
        return { url: null, error: 'Please enter a valid web URL.' };
      }
      return { url: parsed.toString(), error: null };
    } catch {
      return { url: null, error: 'Please enter a valid http:// or https:// URL.' };
    }
  }

  // Reject protocol-relative URLs like //evil.com
  if (trimmed.startsWith('//')) {
    return { url: null, error: 'Please enter a full http:// or https:// URL.' };
  }

  try {
    const parsed = new URL(`https://${trimmed}`);
    if (
      !ALLOWED_EXTERNAL_PROTOCOLS.has(parsed.protocol) ||
      (!parsed.hostname.includes('.') && parsed.hostname !== 'localhost')
    ) {
      return { url: null, error: 'Please enter a valid web address (e.g., https://example.com).' };
    }
    return { url: parsed.toString(), error: null };
  } catch {
    return { url: null, error: 'Please enter a valid http:// or https:// URL.' };
  }
}

const DISALLOWED_REDIRECT_PREFIXES = ['/login', '/signup', '/auth/callback'];

export function getSafeInternalRedirect(candidate: unknown, fallback = '/overview'): string {
  if (typeof candidate !== 'string') return fallback;
  const trimmed = candidate.trim();
  if (!trimmed.startsWith('/') || trimmed.startsWith('//') || trimmed.includes('\\')) {
    return fallback;
  }
  const lowerPath = trimmed.split(/[?#]/)[0].toLowerCase();
  if (DISALLOWED_REDIRECT_PREFIXES.some((prefix) => lowerPath === prefix || lowerPath.startsWith(`${prefix}/`))) {
    return fallback;
  }
  return trimmed;
}
