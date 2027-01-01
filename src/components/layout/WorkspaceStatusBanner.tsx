import React from 'react';
import { Link } from 'react-router-dom';
import { AlertCircle, CloudUpload, RefreshCw, X } from 'lucide-react';
import { useWorkspace } from '../../features/workspace/WorkspaceContext';
import { Button } from '../ui/Button';

export const WorkspaceStatusBanner: React.FC = () => {
  const {
    dataSource,
    error,
    isFetching,
    refetchWorkspace,
    localMigrationInspection,
    migrationBannerDismissed,
    dismissLocalMigrationBanner,
  } = useWorkspace();

  if (dataSource !== 'supabase') {
    return null;
  }

  const showMigrationPrompt =
    !error &&
    localMigrationInspection?.shouldPromptUser &&
    !migrationBannerDismissed;

  if (!error && !showMigrationPrompt) {
    return null;
  }

  return (
    <div className="mb-5 space-y-3">
      {error && (
        <div
          role="alert"
          className="flex flex-col gap-3 rounded-xl border border-[var(--ph-error-border)] bg-[var(--ph-error-soft)] px-4 py-3 text-xs text-[var(--ph-error-ink)] sm:flex-row sm:items-center sm:justify-between"
        >
          <div className="flex items-start gap-2.5">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <div>
              <p className="font-semibold">Unable to sync workspace from Supabase</p>
              <p className="mt-0.5 text-[var(--pf-text-secondary)]">{error}</p>
            </div>
          </div>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => void refetchWorkspace()}
            disabled={isFetching}
            className="shrink-0 bg-[var(--pf-bg-elevated)]"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${isFetching ? 'animate-spin' : ''}`} />
            Retry
          </Button>
        </div>
      )}

      {showMigrationPrompt && localMigrationInspection && (
        <div
          role="status"
          className="flex flex-col gap-3 rounded-xl border border-[var(--ph-lavender-border)] bg-[var(--pf-bg-selected)] px-4 py-3 text-xs text-[var(--pf-text-primary)] sm:flex-row sm:items-center sm:justify-between"
        >
          <div className="flex items-start gap-2.5">
            <CloudUpload className="mt-0.5 h-4 w-4 shrink-0 text-[var(--pf-text-primary)]" />
            <div>
              <p className="font-semibold text-[var(--pf-text-primary)]">
                Local browser workspace data detected
              </p>
              <p className="mt-0.5 text-[var(--pf-text-secondary)]">
                Found {localMigrationInspection.totalCustomRecords} custom record(s) in this
                browser. Your local data is untouched — review and optionally import it into
                Supabase from Settings.
              </p>
            </div>
          </div>
          <div className="flex shrink-0 items-center gap-2">
            <Button asChild size="sm" variant="primary">
              <Link to="/settings">Review &amp; import</Link>
            </Button>
            <button
              type="button"
              onClick={dismissLocalMigrationBanner}
              aria-label="Dismiss local import notice"
              className="rounded-md p-1.5 text-[var(--pf-text-muted)] transition-colors hover:bg-[var(--pf-bg-hover)] hover:text-[var(--pf-text-primary)] cursor-pointer"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
