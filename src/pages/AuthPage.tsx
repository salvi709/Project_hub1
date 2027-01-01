import React from 'react';
import { Link, Navigate, useLocation } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { getSafeInternalRedirect } from '../lib/url';
import { BrandLogo } from '../components/ui/BrandLogo';
import { AuthForm } from '../features/auth/AuthForm';
import { useAuth } from '../features/auth/AuthContext';
import { useTheme } from '../features/theme/ThemeContext';

interface AuthPageProps {
  initialMode?: 'signin' | 'signup';
}

interface AuthRedirectState {
  from?: {
    pathname?: string;
    search?: string;
    hash?: string;
  };
}

export const AuthPage: React.FC<AuthPageProps> = ({ initialMode = 'signin' }) => {
  const { session, isSupabaseConfigured, isGuestMode } = useAuth();
  const { theme } = useTheme();
  const location = useLocation();

  if (isSupabaseConfigured && session && !isGuestMode) {
    const state = location.state as AuthRedirectState | null;
    const from = state?.from;
    const rawTarget = from?.pathname
      ? `${from.pathname}${from.search ?? ''}${from.hash ?? ''}`
      : null;
    return <Navigate to={getSafeInternalRedirect(rawTarget, '/overview')} replace />;
  }

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-[var(--pf-bg-page)] px-4 py-10 transition-colors duration-200">
      <div className="mb-6 flex flex-col items-center text-center">
        <Link to="/" className="focus-visible:outline-none">
          <BrandLogo tone={theme === 'dark' ? 'dark' : 'light'} />
        </Link>
        <p className="mt-2.5 text-xs font-medium text-[var(--pf-text-secondary)]">
          Personal &amp; collaborative project management workspace
        </p>
      </div>

      <AuthForm initialMode={initialMode} />

      <Link
        to="/"
        className="mt-6 inline-flex items-center gap-1.5 text-xs font-medium text-[var(--pf-text-secondary)] transition-colors hover:text-[var(--pf-primary-hover)]"
      >
        <ArrowLeft className="h-3.5 w-3.5" />
        <span>Back to ProjectFlow home</span>
      </Link>
    </div>
  );
};
