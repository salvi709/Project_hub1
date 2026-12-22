import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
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
import { clearGuestProjectMeta, setProjectMetaGuestMode } from '../projects/projectMetaStore';
import {
  clearAllGuestStorage,
  GUEST_MODE_SESSION_KEY,
  isGuestModeStored,
} from './guestMode';

interface AuthContextValue {
  user: User | null;
  session: Session | null;
  profile: Profile | null;
  isLoading: boolean;
  isSupabaseConfigured: boolean;
  isDemoModeEnabled: boolean;
  /** True only when Supabase is absent, demo/dev mode is explicitly enabled, and user has not signed out of preview */
  isPreviewMode: boolean;
  /** True when user explicitly clicked "Preview as Guest" (isolated session, works even when Supabase is configured) */
  isGuestMode: boolean;
  isAuthenticatedOrPreview: boolean;
  authError: string | null;
  clearAuthError: () => void;
  displayName: string;
  displayEmail: string;
  signOut: () => Promise<{ error: string | null }>;
  enterPreviewMode: () => boolean;
  enterGuestMode: () => void;
  exitGuestMode: () => void;
  applySession: (nextSession: Session) => void;
  refreshProfile: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);
const PREVIEW_SIGNED_OUT_KEY = 'projecthub-preview-signed-out';

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [session, setSession] = useState<Session | null>(null);
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [authError, setAuthError] = useState<string | null>(null);
  const [isGuestMode, setIsGuestMode] = useState<boolean>(() => isGuestModeStored());
  const [isLoading, setIsLoading] = useState<boolean>(
    () => env.isSupabaseConfigured && !isGuestModeStored()
  );
  const [previewSignedOut, setPreviewSignedOut] = useState<boolean>(() => {
    return safeReadSessionItem(PREVIEW_SIGNED_OUT_KEY) === 'true';
  });

  const isSupabaseConfigured = env.isSupabaseConfigured;
  const isDemoModeEnabled = env.isDemoModeEnabled;
  const isPreviewMode =
    !isGuestMode && !isSupabaseConfigured && isDemoModeEnabled && !previewSignedOut;

  const activeUserIdRef = useRef<string | null>(null);

  const loadProfile = useCallback(async (userId: string) => {
    try {
      const { profile: fetched, error } = await profileService.getProfile(userId);
      if (activeUserIdRef.current !== userId) {
        return;
      }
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
    if (!isSupabaseConfigured || isGuestMode) {
      setIsLoading(false);
      return;
    }

    let mounted = true;
    setIsLoading(true);

    authService
      .getSession()
      .then(({ session: activeSession, error }) => {
        if (!mounted) return;
        if (error) {
          setAuthError(error);
        }
        setSession(activeSession);
        setUser(activeSession?.user ?? null);
        activeUserIdRef.current = activeSession?.user?.id ?? null;
        if (activeSession?.user) {
          loadProfile(activeSession.user.id).finally(() => {
            if (mounted) setIsLoading(false);
          });
        } else {
          setProfile(null);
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
        const nextUserId = nextSession?.user?.id ?? null;
        const userChanged = activeUserIdRef.current !== nextUserId;
        activeUserIdRef.current = nextUserId;
        setSession(nextSession);
        setUser(nextSession?.user ?? null);
        if (nextSession?.user) {
          setAuthError(null);
          if (userChanged) {
            setProfile(null);
          }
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
  }, [isSupabaseConfigured, isGuestMode, loadProfile]);

  const enterGuestMode = useCallback(() => {
    safeWriteSessionItem(GUEST_MODE_SESSION_KEY, 'true');
    setProjectMetaGuestMode(true);
    setIsGuestMode(true);
    setIsLoading(false);
    setAuthError(null);
  }, []);

  const exitGuestMode = useCallback(() => {
    clearAllGuestStorage();
    clearGuestProjectMeta();
    setProjectMetaGuestMode(false);
    setIsGuestMode(false);
    if (!isSupabaseConfigured) {
      safeWriteSessionItem(PREVIEW_SIGNED_OUT_KEY, 'true');
      setPreviewSignedOut(true);
    }
  }, [isSupabaseConfigured]);

  const signOut = useCallback(async (): Promise<{ error: string | null }> => {
    if (isGuestMode) {
      exitGuestMode();
      return { error: null };
    }
    if (isSupabaseConfigured) {
      const { error } = await authService.signOut();
      if (error) {
        setAuthError(error);
        return { error };
      }
      activeUserIdRef.current = null;
      setSession(null);
      setUser(null);
      setProfile(null);
      setAuthError(null);
      return { error: null };
    }
    safeWriteSessionItem(PREVIEW_SIGNED_OUT_KEY, 'true');
    setPreviewSignedOut(true);
    return { error: null };
  }, [isGuestMode, exitGuestMode, isSupabaseConfigured]);

  const enterPreviewMode = useCallback((): boolean => {
    if (isSupabaseConfigured || !isDemoModeEnabled) {
      return false;
    }
    safeRemoveSessionItem(PREVIEW_SIGNED_OUT_KEY);
    setPreviewSignedOut(false);
    return true;
  }, [isSupabaseConfigured, isDemoModeEnabled]);

  const applySession = useCallback(
    (nextSession: Session) => {
      if (isGuestMode) {
        clearAllGuestStorage();
        clearGuestProjectMeta();
        setProjectMetaGuestMode(false);
        setIsGuestMode(false);
      }
      const nextUserId = nextSession.user.id;
      const userChanged = activeUserIdRef.current !== nextUserId;
      activeUserIdRef.current = nextUserId;
      setSession(nextSession);
      setUser(nextSession.user);
      setAuthError(null);
      setIsLoading(false);
      if (userChanged) {
        setProfile(null);
      }
      void loadProfile(nextUserId);
    },
    [isGuestMode, loadProfile]
  );

  const clearAuthError = useCallback(() => {
    setAuthError(null);
  }, []);

  const refreshProfile = useCallback(async () => {
    if (!isGuestMode && user) {
      await loadProfile(user.id);
    }
  }, [isGuestMode, user, loadProfile]);

  // Never leak real account identity while in Guest Preview Mode.
  const exposedUser = isGuestMode ? null : user;
  const exposedSession = isGuestMode ? null : session;
  const exposedProfile = isGuestMode ? null : profile;

  const displayName = isGuestMode
    ? 'Guest Explorer'
    : exposedProfile?.full_name ||
      (exposedUser?.user_metadata?.full_name as string | undefined) ||
      (exposedUser?.user_metadata?.name as string | undefined) ||
      (isPreviewMode ? 'Workspace Preview' : 'User');

  const displayEmail = isGuestMode
    ? 'Guest Preview · Temporary session'
    : exposedProfile?.email ||
      exposedUser?.email ||
      (isPreviewMode ? 'Demo Mode · Local Preview' : '');

  const isAuthenticatedOrPreview =
    isGuestMode || (isSupabaseConfigured ? Boolean(session) : isPreviewMode);

  const value = useMemo<AuthContextValue>(
    () => ({
      user: exposedUser,
      session: exposedSession,
      profile: exposedProfile,
      isLoading,
      isSupabaseConfigured,
      isDemoModeEnabled,
      isPreviewMode,
      isGuestMode,
      isAuthenticatedOrPreview,
      authError,
      clearAuthError,
      displayName,
      displayEmail,
      signOut,
      enterPreviewMode,
      enterGuestMode,
      exitGuestMode,
      applySession,
      refreshProfile,
    }),
    [
      exposedUser,
      exposedSession,
      exposedProfile,
      isLoading,
      isSupabaseConfigured,
      isDemoModeEnabled,
      isPreviewMode,
      isGuestMode,
      isAuthenticatedOrPreview,
      authError,
      clearAuthError,
      displayName,
      displayEmail,
      signOut,
      enterPreviewMode,
      enterGuestMode,
      exitGuestMode,
      applySession,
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
