export interface EnvConfig {
  supabaseUrl: string;
  supabaseAnonKey: string;
  isSupabaseConfigured: boolean;
  isDemoModeEnabled: boolean;
  validationIssues: string[];
}

const PLACEHOLDER_URLS = [
  'https://your-project-ref.supabase.co',
  'MY_SUPABASE_URL',
  'your-supabase-url',
];

const PLACEHOLDER_KEYS = [
  'your-supabase-anon-key',
  'MY_SUPABASE_ANON_KEY',
];

function isValidHttpUrl(value: string): boolean {
  try {
    const parsed = new URL(value);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

function isServiceRoleJwt(key: string): boolean {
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

export function getEnvConfig(): EnvConfig {
  const rawUrl = (import.meta.env.VITE_SUPABASE_URL ?? '').trim();
  const rawKey = (import.meta.env.VITE_SUPABASE_ANON_KEY ?? '').trim();
  const rawDemoFlag = (import.meta.env.VITE_ENABLE_DEMO_MODE ?? '').trim().toLowerCase();

  // Local development allows preview/demo mode unless explicitly disabled.
  // Production builds fail closed unless VITE_ENABLE_DEMO_MODE="true" is explicitly set.
  const isDemoModeEnabled =
    rawDemoFlag === 'true' || (Boolean(import.meta.env.DEV) && rawDemoFlag !== 'false');

  const issues: string[] = [];

  if (!rawUrl || PLACEHOLDER_URLS.includes(rawUrl)) {
    issues.push('VITE_SUPABASE_URL is not configured.');
  } else if (!isValidHttpUrl(rawUrl)) {
    issues.push('VITE_SUPABASE_URL must be a valid http(s) URL.');
  }

  if (!rawKey || PLACEHOLDER_KEYS.includes(rawKey)) {
    issues.push('VITE_SUPABASE_ANON_KEY is not configured.');
  } else if (isServiceRoleJwt(rawKey)) {
    issues.push(
      'VITE_SUPABASE_ANON_KEY must use the public anon key, not a privileged service_role key.'
    );
  }

  return {
    supabaseUrl: rawUrl,
    supabaseAnonKey: rawKey,
    isSupabaseConfigured: issues.length === 0,
    isDemoModeEnabled,
    validationIssues: issues,
  };
}

export const env = getEnvConfig();
