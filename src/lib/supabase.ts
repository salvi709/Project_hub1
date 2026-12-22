import type { SupabaseClient } from '@supabase/supabase-js';
import type { Database } from '../types/database';
import { env } from './env';

let supabaseInstance: SupabaseClient<Database> | null = null;
let supabaseInitPromise: Promise<SupabaseClient<Database> | null> | null = null;

export async function getSupabaseClient(): Promise<SupabaseClient<Database> | null> {
  if (!env.isSupabaseConfigured) {
    return null;
  }
  if (supabaseInstance) {
    return supabaseInstance;
  }
  if (!supabaseInitPromise) {
    supabaseInitPromise = import('@supabase/supabase-js')
      .then(({ createClient }) => {
        supabaseInstance = createClient<Database>(env.supabaseUrl, env.supabaseAnonKey, {
          auth: {
            persistSession: true,
            autoRefreshToken: true,
            detectSessionInUrl: true,
            flowType: 'pkce',
            storageKey: 'projecthub-auth-session',
          },
        });
        return supabaseInstance;
      })
      .catch((err) => {
        supabaseInitPromise = null;
        throw err;
      });
  }
  return supabaseInitPromise;
}

export async function requireSupabaseClient(): Promise<SupabaseClient<Database>> {
  const client = await getSupabaseClient();
  if (!client) {
    const details = env.validationIssues.length > 0 ? ` ${env.validationIssues.join(' ')}` : '';
    throw new Error(
      `Supabase client is not configured. Check VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY.${details}`
    );
  }
  return client;
}
