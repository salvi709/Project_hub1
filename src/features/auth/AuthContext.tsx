import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import type { Session, User } from '@supabase/supabase-js';
import { env } from '../../lib/env';
import {
  safeReadSessionItem,
  safeRemoveSessionItem,
  safeWriteSessionItem,
} from '../../lib/storage';
import { authService } from '../../services/authService';
import { profileService } from '../../services/profileService';
import type { Profile } from '../../types/database';

interface AuthContextValue {
  user: User | null;
  session: Session | null;
  profile: Profile | null;
  isLoading: boolean;
  isSupabaseConfigured: boolean;
  isDemoModeEnabled: boolean;
  /** True only when Supabase is absent, demo/dev mode is explicitly enabled, and user has not signed out of preview */
  isPreviewMode: boolean;
  isAuthenticatedOrPreview: boolean;
  authError: string | null;
  clearAuthError: () => void;
  displayName: string;
  displayEmail: string;
  signOut: () => Promise<{ error: string | null }>;
  enterPreviewMode: () => boolean;
  refreshProfile: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);
const PREVIEW_SIGNED_OUT_KEY = 'projecthub-preview-signed-out';

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [session, setSession] = useState<Session | null>(null);
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [authError, setAuthError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(env.isSupabaseConfigured);
  const [previewSignedOut, setPreviewSignedOut] = useState<boolean>(() => {
    return safeReadSessionItem(PREVIEW_SIGNED_OUT_KEY) === 'true';
  });

  const isSupabaseConfigured = env.isSupabaseConfigured;
  const isDemoModeEnabled = env.isDemoModeEnabled;
  const isPreviewMode = !isSupabaseConfigured && isDemoModeEnabled && !previewSignedOut;

  const loadProfile = useCallback(async (userId: string) => {
    try {
      const { profile: fetched, error } = await profileService.getProfile(userId);
      if (error) {
        if (import.meta.env.DEV) {
          console.error('[AuthContext] Failed to load profile:', error);
        }
        return;
      }
      setProfile(fetched);
    } catch (err) {
      if (import.meta.env.DEV) {
        console.error('[AuthContext] Unexpected error loading profile:', err);
      }
    }
  }, []);

  useEffect(() => {
    if (!isSupabaseConfigured) {
      return;
    }

    let mounted = true;

    authService
      .getSession()
      .then(({ session: activeSession, error }) => {
        if (!mounted) return;
        if (error) {
          setAuthError(error);
        }
        setSession(activeSession);
        setUser(activeSession?.user ?? null);
        if (activeSession?.user) {
          loadProfile(activeSession.user.id).finally(() => {
            if (mounted) setIsLoading(false);
          });
        } else {
          setIsLoading(false);
        }
      })
      .catch((err: unknown) => {
        if (!mounted) return;
        setAuthError(err instanceof Error ? err.message : 'Unable to verify session.');
        setIsLoading(false);
      });

    const { unsubscribe } = authService.onAuthStateChange(
      (_event, nextSession) => {
        if (!mounted) return;
        setSession(nextSession);
        setUser(nextSession?.user ?? null);
        if (nextSession?.user) {
          setAuthError(null);
          void loadProfile(nextSession.user.id);
        } else {
          setProfile(null);
        }
      },
      (message) => {
        if (mounted) {
          setAuthError(message);
        }
      }
    );

    return () => {
      mounted = false;
      unsubscribe();
    };
  }, [isSupabaseConfigured, loadProfile]);

  const signOut = useCallback(async (): Promise<{ error: string | null }> => {
    if (isSupabaseConfigured) {
      const { error } = await authService.signOut();
      if (error) {
        setAuthError(error);
        return { error };
      }
      setSession(null);
      setUser(null);
      setProfile(null);
      setAuthError(null);
      return { error: null };
    }
    safeWriteSessionItem(PREVIEW_SIGNED_OUT_KEY, 'true');
    setPreviewSignedOut(true);
    return { error: null };
  }, [isSupabaseConfigured]);

  const enterPreviewMode = useCallback((): boolean => {
    if (isSupabaseConfigured || !isDemoModeEnabled) {
      return false;
    }
    safeRemoveSessionItem(PREVIEW_SIGNED_OUT_KEY);
    setPreviewSignedOut(false);
    return true;
  }, [isSupabaseConfigured, isDemoModeEnabled]);

  const clearAuthError = useCallback(() => {
    setAuthError(null);
  }, []);

  const refreshProfile = useCallback(async () => {
    if (user) {
      await loadProfile(user.id);
    }
  }, [user, loadProfile]);

  const displayName =
    profile?.full_name ||
    (user?.user_metadata?.full_name as string | undefined) ||
    (user?.user_metadata?.name as string | undefined) ||
    (isPreviewMode ? 'Workspace Preview' : 'User');

  const displayEmail =
    profile?.email ||
    user?.email ||
    (isPreviewMode ? 'Demo Mode · Local Preview' : '');

  const isAuthenticatedOrPreview = isSupabaseConfigured ? Boolean(session) : isPreviewMode;

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      session,
      profile,
      isLoading,
      isSupabaseConfigured,
      isDemoModeEnabled,
      isPreviewMode,
      isAuthenticatedOrPreview,
      authError,
      clearAuthError,
      displayName,
      displayEmail,
      signOut,
      enterPreviewMode,
      refreshProfile,
    }),
    [
      user,
      session,
      profile,
      isLoading,
      isSupabaseConfigured,
      isDemoModeEnabled,
      isPreviewMode,
      isAuthenticatedOrPreview,
      authError,
      clearAuthError,
      displayName,
      displayEmail,
      signOut,
      enterPreviewMode,
      refreshProfile,
    ]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return ctx;
}
