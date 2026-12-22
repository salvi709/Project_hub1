import type { AuthChangeEvent, Session, User } from '@supabase/supabase-js';
import { env } from '../lib/env';
import { getSupabaseClient } from '../lib/supabase';

export interface AuthResult {
  error: string | null;
  user?: User | null;
  session?: Session | null;
  requiresEmailConfirmation?: boolean;
}

function getNotConfiguredMessage(): string {
  const details = env.validationIssues.length > 0 ? ` ${env.validationIssues.join(' ')}` : '';
  return `Supabase is not configured. Supply valid VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY to use live authentication.${details}`;
}

function formatAuthError(err: unknown, fallback: string): string {
  if (err instanceof Error && err.message) {
    return err.message;
  }
  return fallback;
}

export const authService = {
  isConfigured(): boolean {
    return env.isSupabaseConfigured;
  },

  async getSession(): Promise<{ session: Session | null; error: string | null }> {
    try {
      const client = await getSupabaseClient();
      if (!client) {
        return { session: null, error: null };
      }
      const { data, error } = await client.auth.getSession();
      return {
        session: data.session,
        error: error ? error.message : null,
      };
    } catch (err) {
      return {
        session: null,
        error: formatAuthError(err, 'Unable to initialize authentication client.'),
      };
    }
  },

  async exchangeCodeForSession(code: string): Promise<AuthResult> {
    try {
      const client = await getSupabaseClient();
      if (!client) {
        return { error: getNotConfiguredMessage() };
      }
      const { data, error } = await client.auth.exchangeCodeForSession(code);
      if (error) {
        return { error: error.message };
      }
      return { error: null, user: data.user, session: data.session };
    } catch (err) {
      return { error: formatAuthError(err, 'Failed to exchange authentication code.') };
    }
  },

  async signInWithEmail(email: string, password: string): Promise<AuthResult> {
    try {
      const client = await getSupabaseClient();
      if (!client) {
        return { error: getNotConfiguredMessage() };
      }
      const { data, error } = await client.auth.signInWithPassword({
        email: email.trim(),
        password,
      });
      if (error) {
        return { error: error.message };
      }
      return { error: null, user: data.user, session: data.session };
    } catch (err) {
      return { error: formatAuthError(err, 'Unable to sign in right now. Please try again.') };
    }
  },

  async signUpWithEmail(email: string, password: string, fullName?: string): Promise<AuthResult> {
    try {
      const client = await getSupabaseClient();
      if (!client) {
        return { error: getNotConfiguredMessage() };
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
    } catch (err) {
      return { error: formatAuthError(err, 'Unable to create account right now. Please try again.') };
    }
  },

  async signInWithGitHub(redirectPath?: string): Promise<AuthResult> {
    try {
      const client = await getSupabaseClient();
      if (!client) {
        return { error: getNotConfiguredMessage() };
      }
      const callbackUrl = new URL('/auth/callback', window.location.origin);
      if (redirectPath && redirectPath.startsWith('/') && !redirectPath.startsWith('//')) {
        callbackUrl.searchParams.set('next', redirectPath);
      }
      const { error } = await client.auth.signInWithOAuth({
        provider: 'github',
        options: {
          redirectTo: callbackUrl.toString(),
          scopes: 'read:user user:email',
        },
      });
      if (error) {
        return { error: error.message };
      }
      return { error: null };
    } catch (err) {
      return { error: formatAuthError(err, 'Unable to start GitHub sign-in right now.') };
    }
  },

  async signOut(): Promise<{ error: string | null }> {
    try {
      const client = await getSupabaseClient();
      if (!client) {
        return { error: null };
      }
      const { error } = await client.auth.signOut();
      return { error: error ? error.message : null };
    } catch (err) {
      return { error: formatAuthError(err, 'Unable to sign out cleanly.') };
    }
  },

  onAuthStateChange(
    callback: (event: AuthChangeEvent, session: Session | null) => void,
    onError?: (message: string) => void
  ) {
    if (!env.isSupabaseConfigured) {
      return { unsubscribe: () => {} };
    }
    let unsubscribed = false;
    let subscription: { unsubscribe: () => void } | null = null;

    getSupabaseClient()
      .then((client) => {
        if (!client || unsubscribed) return;
        const { data } = client.auth.onAuthStateChange(callback);
        subscription = data.subscription;
      })
      .catch((err: unknown) => {
        if (unsubscribed) return;
        onError?.(formatAuthError(err, 'Unable to subscribe to authentication updates.'));
      });

    return {
      unsubscribe: () => {
        unsubscribed = true;
        subscription?.unsubscribe();
      },
    };
  },
};
