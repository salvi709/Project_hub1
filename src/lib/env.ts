export interface EnvConfig {
  supabaseUrl: string;
  supabaseAnonKey: string;
  isSupabaseConfigured: boolean;
  isDemoModeEnabled: boolean;
  validationIssues: string[];
}

export interface SupabaseConfigValidation {
  supabaseUrl: string;
  supabaseAnonKey: string;
  isSupabaseConfigured: boolean;
  validationIssues: string[];
}

const PLACEHOLDER_URLS = [
  'https://your-project-ref.supabase.co',
  'my_supabase_url',
  'your-supabase-url',
];

const PLACEHOLDER_KEYS = [
  'your-supabase-anon-key',
  'my_supabase_anon_key',
];

const SUPABASE_ENDPOINT_PATH_PREFIXES = [
  '/rest',
  '/auth',
  '/storage',
  '/functions',
  '/realtime',
  '/graphql',
];

function hasSurroundingQuotes(value: string): boolean {
  return (
    value.length >= 2 &&
    ((value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'")))
  );
}

function isPrivilegedSupabaseKey(key: string): boolean {
  if (key.startsWith('sb_secret_')) {
    return true;
  }
  const parts = key.split('.');
  if (parts.length !== 3) return false;
  try {
    const base64 = parts[1].replace(/-/g, '+').replace(/_/g, '/');
    const padded = base64.padEnd(Math.ceil(base64.length / 4) * 4, '=');
    const payload: unknown = JSON.parse(atob(padded));
    return (
      payload !== null &&
      typeof payload === 'object' &&
      'role' in payload &&
      (payload as { role?: unknown }).role === 'service_role'
    );
  } catch {
    return false;
  }
}

export function validateSupabaseConfig(
  rawUrlInput?: string,
  rawKeyInput?: string
): SupabaseConfigValidation {
  const rawUrl = (rawUrlInput ?? '').trim();
  const rawKey = (rawKeyInput ?? '').trim();
  const issues: string[] = [];
  let normalizedUrl = '';
  let normalizedKey = '';

  if (!rawUrl || PLACEHOLDER_URLS.includes(rawUrl.toLowerCase())) {
    issues.push('VITE_SUPABASE_URL is not configured.');
  } else if (hasSurroundingQuotes(rawUrl)) {
    issues.push('VITE_SUPABASE_URL must not be wrapped in quotes.');
  } else if (/\s/.test(rawUrl)) {
    issues.push('VITE_SUPABASE_URL must not contain whitespace.');
  } else {
    let parsed: URL | null = null;
    try {
      parsed = new URL(rawUrl);
    } catch {
      issues.push('VITE_SUPABASE_URL must be a valid http(s) base URL.');
    }

    if (parsed) {
      const hostname = parsed.hostname.toLowerCase();
      const pathname = parsed.pathname.replace(/\/+$/, '');
      const lowerPath = pathname.toLowerCase();

      if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
        issues.push('VITE_SUPABASE_URL must use http:// or https://.');
      } else if (!hostname) {
        issues.push('VITE_SUPABASE_URL must include a valid hostname.');
      } else if (parsed.username || parsed.password) {
        issues.push('VITE_SUPABASE_URL must not include embedded credentials.');
      } else if (
        hostname === 'supabase.com' ||
        hostname === 'app.supabase.com' ||
        lowerPath.startsWith('/dashboard')
      ) {
        issues.push(
          'VITE_SUPABASE_URL must be your project API origin (https://<project-ref>.supabase.co), not a Supabase dashboard URL.'
        );
      } else if (
        SUPABASE_ENDPOINT_PATH_PREFIXES.some(
          (prefix) => lowerPath === prefix || lowerPath.startsWith(`${prefix}/`)
        )
      ) {
        issues.push(
          `VITE_SUPABASE_URL must be a bare project base URL without endpoint suffixes like "${pathname}" (use "${parsed.origin}").`
        );
      } else if (pathname !== '') {
        issues.push(
          `VITE_SUPABASE_URL must be a bare project base URL without a path (use "${parsed.origin}").`
        );
      } else if (parsed.search || parsed.hash) {
        issues.push('VITE_SUPABASE_URL must not include query parameters or hash fragments.');
      } else {
        normalizedUrl = parsed.origin;
      }
    }
  }

  if (!rawKey || PLACEHOLDER_KEYS.includes(rawKey.toLowerCase())) {
    issues.push('VITE_SUPABASE_ANON_KEY is not configured.');
  } else if (hasSurroundingQuotes(rawKey)) {
    issues.push('VITE_SUPABASE_ANON_KEY must not be wrapped in quotes.');
  } else if (/\s/.test(rawKey)) {
    issues.push('VITE_SUPABASE_ANON_KEY must not contain whitespace.');
  } else if (isPrivilegedSupabaseKey(rawKey)) {
    issues.push(
      'VITE_SUPABASE_ANON_KEY must use the public anon/publishable key, not a privileged secret or service_role key.'
    );
  } else {
    normalizedKey = rawKey;
  }

  return {
    supabaseUrl: normalizedUrl,
    supabaseAnonKey: normalizedKey,
    isSupabaseConfigured: issues.length === 0,
    validationIssues: issues,
  };
}

export function getEnvConfig(): EnvConfig {
  const rawUrl = import.meta.env?.VITE_SUPABASE_URL;
  const rawKey = import.meta.env?.VITE_SUPABASE_ANON_KEY;
  const rawDemoFlag = (import.meta.env?.VITE_ENABLE_DEMO_MODE ?? '').trim().toLowerCase();

  // Local development allows preview/demo mode unless explicitly disabled.
  // Production builds fail closed unless VITE_ENABLE_DEMO_MODE="true" is explicitly set.
  const isDemoModeEnabled =
    rawDemoFlag === 'true' || (Boolean(import.meta.env?.DEV) && rawDemoFlag !== 'false');

  const supabaseConfig = validateSupabaseConfig(rawUrl, rawKey);

  return {
    ...supabaseConfig,
    isDemoModeEnabled,
  };
}

export const env = getEnvConfig();
