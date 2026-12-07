import type { AuthChangeEvent, Session, User } from '@supabase/supabase-js';
import { env } from '../lib/env';
import { getSupabaseClient } from '../lib/supabase';

export interface AuthResult {
  error: string | null;
  user?: User | null;
  session?: Session | null;
  requiresEmailConfirmation?: boolean;
}

const NOT_CONFIGURED_MESSAGE =
  'Supabase is not configured. Supply VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY to test live authentication.';

export const authService = {
  isConfigured(): boolean {
    return env.isSupabaseConfigured;
  },

  async getSession(): Promise<{ session: Session | null; error: string | null }> {
    const client = await getSupabaseClient();
    if (!client) {
      return { session: null, error: null };
    }
    const { data, error } = await client.auth.getSession();
    return {
      session: data.session,
      error: error ? error.message : null,
    };
  },

  async signInWithEmail(email: string, password: string): Promise<AuthResult> {
    const client = await getSupabaseClient();
    if (!client) {
      return { error: NOT_CONFIGURED_MESSAGE };
    }
    const { data, error } = await client.auth.signInWithPassword({
      email: email.trim(),
      password,
    });
    if (error) {
      return { error: error.message };
    }
    return { error: null, user: data.user, session: data.session };
  },

  async signUpWithEmail(email: string, password: string, fullName?: string): Promise<AuthResult> {
    const client = await getSupabaseClient();
    if (!client) {
      return { error: NOT_CONFIGURED_MESSAGE };
    }
    const { data, error } = await client.auth.signUp({
      email: email.trim(),
      password,
      options: {
        data: fullName?.trim() ? { full_name: fullName.trim() } : undefined,
        emailRedirectTo: `${window.location.origin}/auth/callback`,
      },
    });
    if (error) {
      return { error: error.message };
    }
    return {
      error: null,
      user: data.user,
      session: data.session,
      requiresEmailConfirmation: !data.session,
    };
  },

  async signInWithGitHub(): Promise<AuthResult> {
    const client = await getSupabaseClient();
    if (!client) {
      return { error: NOT_CONFIGURED_MESSAGE };
    }
    const { error } = await client.auth.signInWithOAuth({
      provider: 'github',
      options: {
        redirectTo: `${window.location.origin}/auth/callback`,
        scopes: 'read:user user:email',
      },
    });
    if (error) {
      return { error: error.message };
    }
    return { error: null };
  },

  async signOut(): Promise<{ error: string | null }> {
    const client = await getSupabaseClient();
    if (!client) {
      return { error: null };
    }
    const { error } = await client.auth.signOut();
    return { error: error ? error.message : null };
  },

  onAuthStateChange(callback: (event: AuthChangeEvent, session: Session | null) => void) {
    if (!env.isSupabaseConfigured) {
      return { unsubscribe: () => {} };
    }
    let unsubscribed = false;
    let subscription: { unsubscribe: () => void } | null = null;

    getSupabaseClient().then((client) => {
      if (!client || unsubscribed) return;
      const { data } = client.auth.onAuthStateChange(callback);
      subscription = data.subscription;
    });

    return {
      unsubscribe: () => {
        unsubscribed = true;
        subscription?.unsubscribe();
      },
    };
  },
};
