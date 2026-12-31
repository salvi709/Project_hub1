import React from 'react';
import { AlertTriangle, Home, RotateCcw } from 'lucide-react';
import { Button } from './Button';

interface ErrorBoundaryProps {
  children: React.ReactNode;
  variant?: 'app' | 'page';
  title?: string;
  description?: string;
  resetKey?: string;
  onReset?: () => void;
}

interface ErrorBoundaryState {
  hasError: boolean;
  error: Error | null;
}

function isChunkLoadError(error: Error | null): boolean {
  if (!error) return false;
  const msg = `${error.name} ${error.message}`.toLowerCase();
  return (
    msg.includes('chunkloaderror') ||
    msg.includes('failed to fetch dynamically imported module') ||
    msg.includes('importing a module script failed') ||
    msg.includes('loading chunk')
  );
}

export class ErrorBoundary extends React.Component<ErrorBoundaryProps, ErrorBoundaryState> {
  state: ErrorBoundaryState = {
    hasError: false,
    error: null,
  };

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      error,
    };
  }

  componentDidUpdate(prevProps: ErrorBoundaryProps): void {
    if (this.state.hasError && prevProps.resetKey !== this.props.resetKey) {
      this.reset();
    }
  }

  componentDidCatch(error: Error, info: React.ErrorInfo): void {
    if (import.meta.env.DEV) {
      console.error('[ErrorBoundary] Caught rendering error:', error, info.componentStack);
    }
  }

  reset = (): void => {
    this.setState({ hasError: false, error: null });
    this.props.onReset?.();
  };

  handleReload = (): void => {
    window.location.reload();
  };

  render(): React.ReactNode {
    if (!this.state.hasError) {
      return this.props.children;
    }

    const { variant = 'page', title, description } = this.props;
    const chunkFailure = isChunkLoadError(this.state.error);

    const resolvedTitle =
      title ??
      (chunkFailure ? 'Update available or view failed to load' : 'Something went wrong');

    const resolvedDescription =
      description ??
      (chunkFailure
        ? 'A required view could not be loaded. This can happen after an app update or while offline. Try reloading the page.'
        : 'An unexpected rendering error occurred in this view. Your saved workspace data has not been removed.');

    const homeHref = variant === 'app' ? '/' : '/overview';
    const homeLabel = variant === 'app' ? 'Go Home' : 'Back to Overview';

    const containerClasses =
      variant === 'app'
        ? 'flex min-h-screen flex-col items-center justify-center bg-[var(--pf-bg-page)] px-4 py-12 text-center'
        : 'flex min-h-[55vh] flex-col items-center justify-center px-4 py-8 text-center';

    return (
      <div className={containerClasses} role="alert" aria-live="assertive">
        <div className="w-full max-w-md rounded-2xl border border-[var(--pf-border-default)] bg-[var(--pf-bg-elevated)] p-8 shadow-[var(--pf-shadow-sm)]">
          <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-xl bg-[var(--ph-peach-soft)] text-[var(--ph-peach-ink)]">
            <AlertTriangle className="h-6 w-6" />
          </div>

          <p className="font-mono text-xs font-semibold text-[var(--pf-sidebar-accent-text)]">
            {chunkFailure ? 'Module load interruption' : 'Unexpected error'}
          </p>

          <h2 className="mt-2 font-display text-xl font-bold tracking-tight text-[var(--pf-text-primary)]">
            {resolvedTitle}
          </h2>

          <p className="mt-2 text-sm leading-relaxed text-[var(--pf-text-secondary)]">
            {resolvedDescription}
          </p>

          {import.meta.env.DEV && this.state.error?.message && (
            <pre className="mt-4 max-h-28 overflow-auto rounded-lg border border-[var(--pf-border-default)] bg-[var(--pf-bg-secondary)] p-2.5 text-left font-mono text-[11px] text-[var(--pf-text-secondary)]">
              {this.state.error.message}
            </pre>
          )}

          <div className="mt-6 flex flex-wrap items-center justify-center gap-2.5">
            {chunkFailure ? (
              <Button size="sm" variant="primary" onClick={this.handleReload}>
                <RotateCcw className="h-3.5 w-3.5" />
                Reload page
              </Button>
            ) : (
              <Button size="sm" variant="primary" onClick={this.reset}>
                <RotateCcw className="h-3.5 w-3.5" />
                Try again
              </Button>
            )}

            <Button size="sm" variant="outline" asChild>
              <a href={homeHref}>
                <Home className="h-3.5 w-3.5" />
                {homeLabel}
              </a>
            </Button>

            {!chunkFailure && (
              <Button size="sm" variant="ghost" onClick={this.handleReload}>
                Reload app
              </Button>
            )}
          </div>
        </div>
      </div>
    );
  }
}
