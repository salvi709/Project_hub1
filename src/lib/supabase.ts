import type { SupabaseClient } from '@supabase/supabase-js';
import { env } from './env';

let supabaseInstance: SupabaseClient | null = null;
let supabaseInitPromise: Promise<SupabaseClient | null> | null = null;

export async function getSupabaseClient(): Promise<SupabaseClient | null> {
  if (!env.isSupabaseConfigured) {
    return null;
  }
  if (supabaseInstance) {
    return supabaseInstance;
  }
  if (!supabaseInitPromise) {
    supabaseInitPromise = import('@supabase/supabase-js')
      .then(({ createClient }) => {
        supabaseInstance = createClient(env.supabaseUrl, env.supabaseAnonKey, {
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

export async function requireSupabaseClient(): Promise<SupabaseClient> {
  const client = await getSupabaseClient();
  if (!client) {
    throw new Error(
      'Supabase client is not configured. Add VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY to your environment.'
    );
  }
  return client;
}
