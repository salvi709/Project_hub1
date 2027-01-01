import React, { useEffect, useMemo, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import {
  AlertCircle,
  CheckCircle2,
  Eye,
  GitBranch,
  KeyRound,
  Mail,
  ShieldAlert,
} from 'lucide-react';
import { env } from '../../lib/env';
import { getSafeInternalRedirect } from '../../lib/url';
import { authService } from '../../services/authService';
import { useAuth } from './AuthContext';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { ConnectionStatus } from '../../components/ui/ConnectionStatus';
import { Input } from '../../components/ui/Input';
import { Tabs, TabsList, TabsTrigger } from '../../components/ui/Tabs';

interface AuthFormProps {
  initialMode?: 'signin' | 'signup';
}

interface LocationState {
  from?: {
    pathname?: string;
    search?: string;
    hash?: string;
  };
}

const GoogleGlyph: React.FC<{ className?: string }> = ({ className }) => (
  <svg
    className={className}
    viewBox="0 0 24 24"
    width="16"
    height="16"
    aria-hidden="true"
  >
    <path
      fill="currentColor"
      fillOpacity="0.65"
      d="M23.52 12.27c0-.85-.08-1.68-.22-2.48H12v4.69h6.46a5.52 5.52 0 0 1-2.4 3.62v3h3.88c2.27-2.09 3.58-5.17 3.58-8.83z"
    />
    <path
      fill="currentColor"
      fillOpacity="0.85"
      d="M12 24c3.24 0 5.95-1.07 7.94-2.9l-3.88-3c-1.07.72-2.45 1.15-4.06 1.15-3.12 0-5.77-2.11-6.71-4.95H1.28v3.1A12 12 0 0 0 12 24z"
    />
    <path
      fill="currentColor"
      fillOpacity="0.55"
      d="M5.29 14.3a7.2 7.2 0 0 1 0-4.6V6.6H1.28a12 12 0 0 0 0 10.8l4.01-3.1z"
    />
    <path
      fill="currentColor"
      d="M12 4.75c1.76 0 3.34.6 4.58 1.8l3.44-3.44C17.95 1.19 15.24 0 12 0A12 12 0 0 0 1.28 6.6l4.01 3.1c.94-2.84 3.59-4.95 6.71-4.95z"
    />
  </svg>
);

export const AuthForm: React.FC<AuthFormProps> = ({ initialMode = 'signin' }) => {
  const [mode, setMode] = useState<'signin' | 'signup'>(initialMode);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  useEffect(() => {
    setMode(initialMode);
  }, [initialMode]);

  const [fullName, setFullName] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [infoMessage, setInfoMessage] = useState<string | null>(null);
  const [googleNoticeVisible, setGoogleNoticeVisible] = useState(false);

  const {
    isSupabaseConfigured,
    isDemoModeEnabled,
    authError,
    clearAuthError,
    enterGuestMode,
    applySession,
  } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const redirectTo = useMemo(() => {
    const state = location.state as LocationState | null;
    const from = state?.from;
    const rawTarget = from?.pathname
      ? `${from.pathname}${from.search ?? ''}${from.hash ?? ''}`
      : null;
    return getSafeInternalRedirect(rawTarget, '/overview');
  }, [location.state]);

  const displayedError = errorMessage ?? authError;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);
    setInfoMessage(null);
    setGoogleNoticeVisible(false);
    clearAuthError();

    if (!isSupabaseConfigured) {
      setErrorMessage(
        'Live authentication is unavailable until VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY are configured.'
      );
      return;
    }

    setSubmitting(true);
    try {
      if (mode === 'signin') {
        const result = await authService.signInWithEmail(email, password);
        if (result.error) {
          setErrorMessage(result.error);
        } else {
          if (result.session) {
            applySession(result.session);
          }
          navigate(redirectTo, { replace: true });
        }
      } else {
        const result = await authService.signUpWithEmail(email, password, fullName);
        if (result.error) {
          setErrorMessage(result.error);
        } else if (result.requiresEmailConfirmation) {
          setInfoMessage('Check your inbox for a confirmation link to activate your account.');
        } else {
          if (result.session) {
            applySession(result.session);
          }
          navigate(redirectTo, { replace: true });
        }
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleGooglePlannedClick = () => {
    setErrorMessage(null);
    setInfoMessage(null);
    setGoogleNoticeVisible(true);
  };

  const handlePreviewAsGuest = () => {
    setErrorMessage(null);
    setInfoMessage(null);
    setGoogleNoticeVisible(false);
    clearAuthError();
    enterGuestMode();
    navigate('/overview', { replace: true });
  };

  return (
    <Card className="w-full max-w-md p-6 sm:p-7">
      <div className="mb-5">
        <h2 className="font-display text-xl font-bold tracking-tight text-[var(--pf-text-primary)]">
          {mode === 'signin' ? 'Welcome back' : 'Create your workspace'}
        </h2>
        <p className="mt-1 text-xs leading-relaxed text-[var(--pf-text-secondary)]">
          Sign in with your email address or choose a supported identity provider.
        </p>
      </div>

      {/* Honest Authentication Configuration State */}
      {!isSupabaseConfigured ? (
        isDemoModeEnabled ? (
          <div className="mb-5 rounded-xl border border-[var(--pf-border-default)] bg-[var(--ph-warning-soft)] p-3.5 text-xs text-[var(--pf-text-secondary)]">
            <div className="flex items-start gap-2.5">
              <KeyRound className="mt-0.5 h-4 w-4 shrink-0 text-[var(--ph-warning-ink)]" />
              <div className="space-y-1">
                <p className="font-semibold text-[var(--ph-warning-ink)]">
                  Email authentication not configured · Guest preview available
                </p>
                <p className="leading-relaxed">
                  {env.validationIssues.join(' ')} Supply valid credentials in your environment
                  for live sign-in, or explore with Preview as Guest below.
                </p>
              </div>
            </div>
          </div>
        ) : (
          <div
            role="alert"
            className="mb-5 rounded-xl border border-[var(--ph-error-border)] bg-[var(--ph-error-soft)] p-3.5 text-xs text-[var(--ph-error-ink)]"
          >
            <div className="flex items-start gap-2.5">
              <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0" />
              <div className="space-y-1">
                <p className="font-semibold">Authentication service unavailable</p>
                <p className="leading-relaxed text-[var(--pf-text-secondary)]">
                  Live sign-in requires valid Supabase authentication configuration.{' '}
                  {env.validationIssues.join(' ')} You can still explore using Preview as Guest below.
                </p>
              </div>
            </div>
          </div>
        )
      ) : (
        <div className="mb-5 flex items-center justify-between gap-2 rounded-xl border border-[var(--pf-border-default)] bg-[var(--ph-success-soft)] px-3.5 py-2.5 text-xs text-[var(--ph-mint-ink)]">
          <span className="inline-flex items-center gap-2 font-medium">
            <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
            <span>Email authentication ready</span>
          </span>
          <ConnectionStatus state="connected" label="Configured" className="border-[var(--ph-success-border)]" />
        </div>
      )}

      {/* Primary Multi-Provider Option: Google (Firebase Auth Planned) */}
      <div className="space-y-2.5">
        <button
          type="button"
          onClick={handleGooglePlannedClick}
          className="flex w-full items-center justify-between gap-3 rounded-lg border border-[var(--pf-border-medium)] bg-[var(--pf-bg-elevated)] px-4 py-2.5 text-sm font-medium text-[var(--pf-text-primary)] shadow-[var(--pf-shadow-sm)] transition-all duration-150 hover:border-[var(--pf-border-hover)] hover:bg-[var(--ph-bg-subtle)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--pf-primary)] cursor-pointer"
        >
          <span className="inline-flex items-center gap-2.5 whitespace-nowrap">
            <GoogleGlyph className="h-4 w-4 shrink-0" />
            <span>Continue with Google</span>
          </span>
          <ConnectionStatus state="coming_soon" />
        </button>

        {googleNoticeVisible && (
          <div
            role="status"
            className="rounded-xl border border-[var(--ph-lavender-border)] bg-[var(--pf-bg-selected)] px-3.5 py-2.5 text-xs leading-relaxed text-[var(--pf-text-secondary)]"
          >
            <p className="font-semibold text-[var(--pf-text-primary)]">
              Google Sign-In (Firebase) is coming soon
            </p>
            <p className="mt-0.5">
              Firebase Google authentication will be wired in an upcoming backend phase. For now,
              please use Continue with Email below.
            </p>
          </div>
        )}
      </div>

      <div className="my-5 flex items-center gap-3">
        <div className="h-px flex-1 bg-[var(--pf-border-default)]" />
        <span className="text-[11px] text-[var(--pf-text-muted)]">or continue with email</span>
        <div className="h-px flex-1 bg-[var(--pf-border-default)]" />
      </div>

      <Tabs value={mode} onValueChange={(v) => setMode(v as 'signin' | 'signup')} className="mb-4">
        <TabsList className="grid w-full grid-cols-2">
          <TabsTrigger value="signin">Sign In</TabsTrigger>
          <TabsTrigger value="signup">Create Account</TabsTrigger>
        </TabsList>
      </Tabs>

      {displayedError && (
        <div
          role="alert"
          className="mb-4 flex items-start gap-2 rounded-xl border border-[var(--ph-error-border)] bg-[var(--ph-error-soft)] px-3.5 py-2.5 text-xs text-[var(--ph-error-ink)]"
        >
          <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
          <span>{displayedError}</span>
        </div>
      )}

      {infoMessage && (
        <div
          role="status"
          className="mb-4 flex items-start gap-2 rounded-xl border border-[var(--pf-border-default)] bg-[var(--ph-success-soft)] px-3.5 py-2.5 text-xs text-[var(--ph-mint-ink)]"
        >
          <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0" />
          <span>{infoMessage}</span>
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-4">
        {mode === 'signup' && (
          <div className="space-y-1.5">
            <label htmlFor="auth-fullname" className="block text-xs font-medium text-[var(--pf-text-secondary)]">
              Full name
            </label>
            <Input
              id="auth-fullname"
              type="text"
              placeholder="Sarthak Salvi"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              autoComplete="name"
            />
          </div>
        )}

        <div className="space-y-1.5">
          <label htmlFor="auth-email" className="block text-xs font-medium text-[var(--pf-text-secondary)]">
            Email address
          </label>
          <Input
            id="auth-email"
            type="email"
            required
            placeholder="you@example.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            autoComplete="email"
          />
        </div>

        <div className="space-y-1.5">
          <label htmlFor="auth-password" className="block text-xs font-medium text-[var(--pf-text-secondary)]">
            Password
          </label>
          <Input
            id="auth-password"
            type="password"
            required
            minLength={6}
            placeholder="••••••••"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            autoComplete={mode === 'signin' ? 'current-password' : 'new-password'}
          />
        </div>

        <Button type="submit" className="w-full" disabled={submitting || !isSupabaseConfigured}>
          <Mail className="h-4 w-4" />
          <span>
            {submitting
              ? mode === 'signin'
                ? 'Signing in...'
                : 'Creating account...'
              : mode === 'signin'
              ? 'Continue with Email'
              : 'Create account with Email'}
          </span>
        </Button>
      </form>

      {/* Preview as Guest (always available below Email & Google sign-in options) */}
      <div className="mt-5 border-t border-[var(--pf-border-default)] pt-4">
        <button
          type="button"
          onClick={handlePreviewAsGuest}
          className="group flex w-full items-center justify-center gap-2 rounded-lg border border-[var(--ph-lavender-border)] bg-[var(--pf-bg-selected)] px-4 py-2.5 text-sm font-semibold text-[var(--pf-text-primary)] shadow-[var(--pf-shadow-sm)] transition-all duration-150 hover:border-[var(--pf-primary)] hover:bg-[var(--pf-bg-hover)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--pf-primary)] cursor-pointer"
        >
          <Eye className="h-4 w-4 shrink-0 transition-transform duration-150 group-hover:scale-105" />
          <span>Preview as Guest</span>
        </button>
        <p className="mt-2 text-center text-[11px] leading-relaxed text-[var(--pf-text-secondary)]">
          Explore ProjectFlow without creating an account.
        </p>
      </div>

      {/* Optional GitHub explanation note (not mandatory at sign-in) */}
      <div className="mt-4 flex items-start gap-2.5 rounded-xl border border-[var(--pf-border-default)] bg-[var(--ph-bg-subtle)] p-3.5 text-xs text-[var(--pf-text-secondary)]">
        <GitBranch className="mt-0.5 h-4 w-4 shrink-0 text-[var(--pf-primary)]" />
        <p className="leading-relaxed">
          <span className="font-semibold text-[var(--pf-text-primary)]">GitHub is optional.</span>{' '}
          You can connect your GitHub account after signing in to import repositories and track
          commits alongside your projects.
        </p>
      </div>
    </Card>
  );
};
