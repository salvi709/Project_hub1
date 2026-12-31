import React, { useEffect, useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { AlertCircle } from 'lucide-react';
import { env } from '../lib/env';
import { getSafeInternalRedirect } from '../lib/url';
import { authService } from '../services/authService';
import { useAuth } from '../features/auth/AuthContext';
import { Button } from '../components/ui/Button';

function readCallbackParams(search: string, hash: string): {
  code: string | null;
  error: string | null;
  errorDescription: string | null;
  next: string;
} {
  const searchParams = new URLSearchParams(search);
  const hashRaw = hash.startsWith('#') ? hash.slice(1) : hash;
  const hashParams = new URLSearchParams(hashRaw);

  const error = searchParams.get('error') ?? hashParams.get('error');
  const errorDescription =
    searchParams.get('error_description') ?? hashParams.get('error_description');
  const code = searchParams.get('code');
  const next = getSafeInternalRedirect(searchParams.get('next'), '/overview');

  return {
    code,
    error,
    errorDescription,
    next,
  };
}

export const AuthCallbackPage: React.FC = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { applySession } = useAuth();
  const [error, setError] = useState<string | null>(() => {
    const { error: oauthError, errorDescription } = readCallbackParams(
      location.search,
      location.hash
    );
    return oauthError || errorDescription
      ? errorDescription || oauthError || 'Authentication provider returned an error.'
      : null;
  });
  const processedRef = useRef(false);

  useEffect(() => {
    if (processedRef.current) return;
    processedRef.current = true;

    let active = true;
    let timerId: number | null = null;
    let authUnsubscribe: (() => void) | null = null;

    const { code, error: oauthError, errorDescription, next } = readCallbackParams(
      location.search,
      location.hash
    );

    if (oauthError || errorDescription) {
      return;
    }

    if (!authService.isConfigured()) {
      navigate(env.isDemoModeEnabled ? next : '/login', { replace: true });
      return;
    }

    const completeAuth = async () => {
      if (code) {
        const { session, error: exchangeError } = await authService.exchangeCodeForSession(code);
        if (!active) return;
        if (exchangeError) {
          // If detectSessionInUrl already consumed the code, confirm whether a session exists.
          const fallback = await authService.getSession();
          if (!active) return;
          if (fallback.session) {
            applySession(fallback.session);
            navigate(next, { replace: true });
            return;
          }
          setError(exchangeError);
          return;
        }
        if (session) {
          applySession(session);
          navigate(next, { replace: true });
          return;
        }
      }

      const { session, error: sessionError } = await authService.getSession();
      if (!active) return;
      if (sessionError) {
        setError(sessionError);
        return;
      }
      if (session) {
        applySession(session);
        navigate(next, { replace: true });
        return;
      }

      // Wait briefly in case detectSessionInUrl finishes exchanging tokens asynchronously.
      let resolved = false;
      timerId = window.setTimeout(() => {
        if (!active || resolved) return;
        resolved = true;
        setError('No active authentication session was found. Please try signing in again.');
      }, 3000);

      const { unsubscribe } = authService.onAuthStateChange(
        (_event, nextSession) => {
          if (!active || resolved || !nextSession) return;
          resolved = true;
          if (timerId !== null) window.clearTimeout(timerId);
          unsubscribe();
          applySession(nextSession);
          navigate(next, { replace: true });
        },
        (subErr) => {
          if (!active || resolved) return;
          resolved = true;
          if (timerId !== null) window.clearTimeout(timerId);
          setError(subErr);
        }
      );
      authUnsubscribe = unsubscribe;
    };

    void completeAuth();

    return () => {
      active = false;
      if (timerId !== null) window.clearTimeout(timerId);
      authUnsubscribe?.();
    };
  }, [applySession, location.hash, location.search, navigate]);

  return (
    <div className="flex min-h-screen items-center justify-center bg-[var(--pf-bg-page)] px-4">
      <div className="w-full max-w-sm rounded-2xl border border-[var(--pf-border-default)] bg-[var(--pf-bg-elevated)] p-7 text-center shadow-[var(--pf-shadow-sm)]">
        {error ? (
          <div className="space-y-4" role="alert">
            <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-xl border border-[var(--ph-error-border)] bg-[var(--ph-error-soft)] text-[var(--ph-error-ink)]">
              <AlertCircle className="h-5 w-5" />
            </div>
            <h1 className="font-display text-lg font-bold text-[var(--pf-text-primary)]">
              Authentication Failed
            </h1>
            <p className="text-xs leading-relaxed text-[var(--pf-text-secondary)]">{error}</p>
            <div className="flex items-center justify-center gap-2 pt-1">
              <Button size="sm" variant="primary" onClick={() => navigate('/login', { replace: true })}>
                Return to Sign In
              </Button>
              <Button size="sm" variant="outline" onClick={() => navigate('/', { replace: true })}>
                Home
              </Button>
            </div>
          </div>
        ) : (
          <div className="space-y-3" role="status">
            <div className="mx-auto h-7 w-7 animate-spin rounded-full border-2 border-[var(--pf-border-default)] border-t-[var(--pf-sidebar-accent-bg)]" />
            <p className="text-sm text-[var(--pf-text-secondary)]">
              Completing authentication redirect...
            </p>
          </div>
        )}
      </div>
    </div>
  );
};
