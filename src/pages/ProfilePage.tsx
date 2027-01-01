import React, { useMemo } from 'react';
import { Link } from 'react-router-dom';
import {
  CheckCircle2,
  FolderKanban,
  GitBranch,
  Github,
  Mail,
  Settings,
  User,
  Users,
} from 'lucide-react';
import { isTaskDone } from '../lib/statusMeta';
import { useAuth } from '../features/auth/AuthContext';
import { useProjectMeta } from '../features/projects/projectMetaStore';
import { useWorkspace } from '../features/workspace/WorkspaceContext';
import { Button } from '../components/ui/Button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../components/ui/Card';
import { IntegrationCard } from '../components/ui/ConnectionStatus';

const GoogleMark: React.FC = () => (
  <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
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

export const ProfilePage: React.FC = () => {
  const {
    user,
    profile,
    displayName,
    displayEmail,
    isPreviewMode,
    isGuestMode,
    isSupabaseConfigured,
  } = useAuth();
  const { projects, tasks, notes, activity } = useWorkspace();
  const { getMeta } = useProjectMeta();

  const initials = useMemo(
    () =>
      displayName
        .split(' ')
        .filter(Boolean)
        .map((p) => p[0])
        .join('')
        .slice(0, 2)
        .toUpperCase() || 'PH',
    [displayName]
  );

  const stats = useMemo(() => {
    const personalCount = projects.filter((p) => getMeta(p).projectType === 'personal').length;
    const collabCount = projects.filter((p) => getMeta(p).projectType === 'collab').length;
    const doneTasks = tasks.filter((t) => isTaskDone(t.status)).length;
    const linkedRepos = projects.filter((p) => Boolean(p.githubRepo)).length;
    return { personalCount, collabCount, doneTasks, totalTasks: tasks.length, linkedRepos };
  }, [projects, tasks, getMeta]);

  const githubUsername =
    profile?.github_username ||
    (user?.user_metadata?.user_name as string | undefined) ||
    null;
  const isGitHubConnected =
    user?.app_metadata?.provider === 'github' || Boolean(githubUsername);

  const emailAuthState = isSupabaseConfigured && user ? 'connected' : 'not_connected';

  return (
    <div className="max-w-5xl space-y-6">
      {/* Profile Hero */}
      <section className="rounded-2xl border border-[var(--pf-card-border)] bg-[var(--pf-bg-elevated)] p-5 shadow-[var(--pf-card-shadow)] sm:p-6">
        <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-4">
            <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl bg-[var(--pf-inverted-bg)] font-display text-xl font-bold text-[var(--pf-inverted-text)] shadow-[var(--pf-shadow-sm)]">
              {initials}
            </div>
            <div className="min-w-0">
              <h2 className="truncate font-display text-2xl font-bold tracking-tight text-[var(--pf-text-primary)]">
                {displayName}
              </h2>
              <p className="mt-0.5 text-sm text-[var(--pf-text-secondary)]">
                {isGuestMode
                  ? 'Guest Explorer · Guest Preview Mode'
                  : `${profile?.role_title || 'Builder'} · ${
                      isPreviewMode ? 'Local Preview Mode' : displayEmail || 'Signed in'
                    }`}
              </p>
              <p className="mt-1 text-xs text-[var(--pf-text-muted)] tabular-nums">
                {projects.length} projects · {notes.length} notes · {stats.doneTasks}/
                {stats.totalTasks} tasks completed
              </p>
            </div>
          </div>

          <Button asChild variant="outline" size="sm" className="bg-[var(--pf-bg-elevated)] hover:bg-[var(--ph-bg-subtle)] shrink-0">
            <Link to="/settings">
              <Settings className="h-3.5 w-3.5" />
              <span>Settings</span>
            </Link>
          </Button>
        </div>

        {/* Project & Productivity Stats */}
        <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
          <Link
            to="/projects?tab=personal"
            className="flex items-center gap-3 rounded-xl border border-[var(--pf-border-default)] bg-[var(--pf-bg-elevated)]/90 px-4 py-3 transition-colors hover:border-[var(--pf-border-hover)]"
          >
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[var(--pf-bg-selected)] text-[var(--pf-text-primary)]">
              <User className="h-4 w-4" />
            </div>
            <div className="min-w-0">
              <p className="truncate text-[11px] font-medium text-[var(--pf-text-secondary)]">
                Personal
              </p>
              <p className="font-display text-lg font-bold text-[var(--pf-text-primary)] tabular-nums">
                {stats.personalCount}
              </p>
            </div>
          </Link>

          <Link
            to="/projects?tab=collab"
            className="flex items-center gap-3 rounded-xl border border-[var(--pf-border-default)] bg-[var(--pf-bg-elevated)]/90 px-4 py-3 transition-colors hover:border-[var(--pf-border-hover)]"
          >
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[var(--ph-sky-soft)] text-[var(--ph-sky-ink)]">
              <Users className="h-4 w-4" />
            </div>
            <div className="min-w-0">
              <p className="truncate text-[11px] font-medium text-[var(--pf-text-secondary)]">
                Collab
              </p>
              <p className="font-display text-lg font-bold text-[var(--pf-text-primary)] tabular-nums">
                {stats.collabCount}
              </p>
            </div>
          </Link>

          <Link
            to="/tasks"
            className="flex items-center gap-3 rounded-xl border border-[var(--pf-border-default)] bg-[var(--pf-bg-elevated)]/90 px-4 py-3 transition-colors hover:border-[var(--pf-border-hover)]"
          >
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[var(--ph-mint-soft)] text-[var(--ph-mint-ink)]">
              <CheckCircle2 className="h-4 w-4" />
            </div>
            <div className="min-w-0">
              <p className="truncate text-[11px] font-medium text-[var(--pf-text-secondary)]">
                Tasks Done
              </p>
              <p className="font-display text-lg font-bold text-[var(--pf-text-primary)] tabular-nums">
                {stats.doneTasks}
              </p>
            </div>
          </Link>

          <Link
            to="/github"
            className="flex items-center gap-3 rounded-xl border border-[var(--pf-border-default)] bg-[var(--pf-bg-elevated)]/90 px-4 py-3 transition-colors hover:border-[var(--pf-border-hover)]"
          >
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[var(--ph-peach-soft)] text-[var(--ph-peach-ink)]">
              <GitBranch className="h-4 w-4" />
            </div>
            <div className="min-w-0">
              <p className="truncate text-[11px] font-medium text-[var(--pf-text-secondary)]">
                Linked Repos
              </p>
              <p className="font-display text-lg font-bold text-[var(--pf-text-primary)] tabular-nums">
                {stats.linkedRepos}
              </p>
            </div>
          </Link>
        </div>
      </section>

      {/* Integrations Area */}
      <Card>
        <CardHeader className="border-b border-[var(--pf-border-default)] pb-4">
          <div>
            <CardTitle>Connected Accounts &amp; Integrations</CardTitle>
            <CardDescription>
              Accurate status of your authentication providers and optional developer tools
            </CardDescription>
          </div>
          <Button asChild variant="ghost" size="sm">
            <Link to="/settings">Manage all</Link>
          </Button>
        </CardHeader>
        <CardContent className="space-y-3 pt-5">
          <IntegrationCard
            icon={<Github className="h-5 w-5 text-[var(--pf-text-primary)]" />}
            iconBg="bg-[var(--pf-bg-secondary)]"
            title="GitHub"
            subtitle="Optional developer integration · Repositories, branches & commits"
            description={
              isGitHubConnected
                ? `GitHub identity linked as @${githubUsername ?? 'github'}.`
                : 'Not connected yet. You can use ProjectFlow without GitHub, or connect anytime to import repositories into Personal or Collab Projects.'
            }
            state={isGitHubConnected ? 'connected' : 'not_connected'}
            stateLabel={
              isGitHubConnected ? `Connected · @${githubUsername ?? 'github'}` : 'Not Connected'
            }
            action={
              <Button asChild variant="outline" size="sm">
                <Link to="/github">{isGitHubConnected ? 'Manage' : 'Open GitHub'}</Link>
              </Button>
            }
          />

          <IntegrationCard
            icon={<GoogleMark />}
            iconBg="bg-[var(--pf-bg-elevated)] border border-[var(--pf-border-default)]"
            title="Google Sign-In (Firebase)"
            subtitle="Planned authentication provider"
            description="Frontend UI is ready for future Firebase Google authentication. No Firebase SDK or credentials are active in this build."
            state="coming_soon"
          />

          <IntegrationCard
            icon={<Mail className="h-5 w-5 text-[var(--pf-text-primary)]" />}
            iconBg="bg-[var(--pf-bg-selected)]"
            title="Email Authentication"
            subtitle="Primary sign-in provider"
            description={
              isGuestMode
                ? 'Not connected in Guest Preview Mode. Sign in with an account to link authentication.'
                : emailAuthState === 'connected'
                ? `Active email session for ${displayEmail}.`
                : 'Sign in with email when environment credentials are active.'
            }
            state={isGuestMode ? 'not_connected' : emailAuthState}
          />
        </CardContent>
      </Card>

      {/* Recent Activity */}
      <Card>
        <CardHeader className="border-b border-[var(--pf-border-default)] pb-4">
          <div>
            <CardTitle>Recent Workspace Activity</CardTitle>
            <CardDescription>Latest updates across your projects, tasks, and notes</CardDescription>
          </div>
          <Button asChild variant="ghost" size="sm">
            <Link to="/overview">Overview</Link>
          </Button>
        </CardHeader>
        <CardContent className="divide-y divide-[var(--pf-border-default)] pt-1">
          {activity.length === 0 ? (
            <div className="py-8 text-center text-xs text-[var(--pf-text-muted)]">
              No recent activity recorded yet.
            </div>
          ) : (
            activity.slice(0, 6).map((item) => (
              <div
                key={item.id}
                className="flex items-center justify-between gap-3 py-3 text-xs"
              >
                <div className="flex min-w-0 items-center gap-2.5">
                  <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[var(--pf-bg-secondary)] text-[var(--pf-text-primary)]">
                    <FolderKanban className="h-3.5 w-3.5" />
                  </span>
                  <div className="min-w-0">
                    <p className="truncate text-[var(--pf-text-secondary)]">
                      <span className="font-semibold text-[var(--pf-text-primary)]">
                        {item.actor}
                      </span>{' '}
                      {item.action}{' '}
                      <span className="font-semibold text-[var(--pf-text-primary)]">
                        {item.target}
                      </span>
                    </p>
                    <p className="text-[11px] text-[var(--pf-text-muted)]">{item.context}</p>
                  </div>
                </div>
                <span className="shrink-0 text-[11px] text-[var(--pf-text-muted)]">
                  {item.timestamp}
                </span>
              </div>
            ))
          )}
        </CardContent>
      </Card>
    </div>
  );
};
