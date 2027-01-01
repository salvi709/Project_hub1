import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, Compass } from 'lucide-react';
import { Button } from '../components/ui/Button';

export const NotFoundPage: React.FC = () => {
  return (
    <div className="flex min-h-[60vh] flex-col items-center justify-center px-4 text-center">
      <div className="w-full max-w-md rounded-2xl border border-[var(--pf-border-default)] bg-[var(--pf-bg-elevated)] p-8 shadow-[var(--pf-shadow-sm)]">
        <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-xl bg-[var(--pf-bg-selected)] text-[var(--pf-text-primary)]">
          <Compass className="h-6 w-6" />
        </div>
        <p className="font-mono text-xs font-semibold text-[var(--pf-primary)] tabular-nums">
          404 · Route not found
        </p>
        <h2 className="mt-2 font-display text-2xl font-bold tracking-tight text-[var(--pf-text-primary)]">
          Page not found
        </h2>
        <p className="mt-2 text-sm leading-relaxed text-[var(--pf-text-secondary)]">
          The requested workspace route does not exist in ProjectFlow. Return to your overview or
          home page.
        </p>
        <div className="mt-6 flex items-center justify-center gap-3">
          <Button asChild variant="primary" size="sm">
            <Link to="/overview">
              <ArrowLeft className="h-3.5 w-3.5" />
              <span>Back to Overview</span>
            </Link>
          </Button>
          <Button asChild variant="outline" size="sm">
            <Link to="/">Home</Link>
          </Button>
        </div>
      </div>
    </div>
  );
};
