import React, { useDeferredValue, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  Code2,
  Download,
  GitBranch,
  GitCommit,
  GitPullRequest,
  Github,
  Link2,
  Lock,
  Search,
  Star,
  User,
  Users,
  X,
} from 'lucide-react';
import { offsetISODate, toISODate } from '../lib/date';
import { authService } from '../services/authService';
import { useAuth } from '../features/auth/AuthContext';
import {
  generateMockContributionCalendar,
  MOCK_GITHUB_ACTIVITY,
  MOCK_IMPORTABLE_REPOS,
  type PreviewImportableRepo,
} from '../features/github/mockGitHubData';
import { type ProjectType, useProjectMeta } from '../features/projects/projectMetaStore';
import { useWorkspace } from '../features/workspace/WorkspaceContext';
import { ContributionCalendar } from '../components/github/ContributionCalendar';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../components/ui/Card';
import { ConnectionStatus, type ConnectionState } from '../components/ui/ConnectionStatus';
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '../components/ui/Dialog';
import { Input } from '../components/ui/Input';
import { Select } from '../components/ui/Select';
import { useToast } from '../components/ui/ToastProvider';

function repoSlugToProjectName(fullName: string): string {
  const slug = fullName.split('/')[1] ?? fullName;
  return slug
    .replace(/[-_]+/g, ' ')
    .replace(/\b\w/g, (c) => c.toUpperCase());
}

export const GitHubPage: React.FC = () => {
  const { user, profile, isSupabaseConfigured, isGuestMode } = useAuth();
  const { projects, createProject, updateProject } = useWorkspace();
  const { getMeta, saveMeta } = useProjectMeta();
  const { toast } = useToast();

  const [search, setSearch] = useState('');
  const deferredSearch = useDeferredValue(search);
  const [selectedRepoId, setSelectedRepoId] = useState<string>(
    MOCK_IMPORTABLE_REPOS[0]?.id ?? ''
  );
  const [linkProjectId, setLinkProjectId] = useState<string>('');
  const [customRepoName, setCustomRepoName] = useState<string>('');
  const [connecting, setConnecting] = useState(false);
  const [connectionFailed, setConnectionFailed] = useState(false);

  // 3-step Repository Import Workflow state
  const [importDialogOpen, setImportDialogOpen] = useState(false);
  const [importStep, setImportStep] = useState<'select' | 'destination' | 'confirm'>('select');
  const [importRepo, setImportRepo] = useState<PreviewImportableRepo | null>(null);
  const [importDestination, setImportDestination] = useState<ProjectType | null>(null);
  const [importProjectName, setImportProjectName] = useState('');

  const githubUsername = isGuestMode
    ? null
    : profile?.github_username ||
      (user?.user_metadata?.user_name as string | undefined) ||
      null;

  const isConnected =
    !isGuestMode && (user?.app_metadata?.provider === 'github' || Boolean(githubUsername));

  const connectionState: ConnectionState = isConnected
    ? 'connected'
    : connecting
    ? 'connecting'
    : connectionFailed
    ? 'failed'
    : 'not_connected';

  const contributionDays = useMemo(() => generateMockContributionCalendar(26), []);

  const filteredRepos = useMemo(() => {
    const q = deferredSearch.trim().toLowerCase();
    if (!q) return MOCK_IMPORTABLE_REPOS;
    return MOCK_IMPORTABLE_REPOS.filter(
      (r) =>
        r.fullName.toLowerCase().includes(q) ||
        r.description.toLowerCase().includes(q) ||
        r.language.toLowerCase().includes(q)
    );
  }, [deferredSearch]);

  const activeRepo =
    filteredRepos.find((r) => r.id === selectedRepoId) ?? filteredRepos[0] ?? null;

  // Imported / linked repositories strictly separated by Personal vs Collab
  const { personalLinkedProjects, collabLinkedProjects } = useMemo(() => {
    const personal = projects.filter(
      (p) => Boolean(p.githubRepo) && getMeta(p).projectType === 'personal'
    );
    const collab = projects.filter(
      (p) => Boolean(p.githubRepo) && getMeta(p).projectType === 'collab'
    );
    return { personalLinkedProjects: personal, collabLinkedProjects: collab };
  }, [projects, getMeta]);

  const handleConnectGitHub = async () => {
    setConnectionFailed(false);
    if (isGuestMode) {
      toast({
        title: 'Unavailable in Guest Preview',
        description:
          'GitHub OAuth is disabled during Guest Preview Mode. Sign in with an account to connect your GitHub repositories.',
        variant: 'warning',
      });
      return;
    }
    if (!isSupabaseConfigured) {
      toast({
        title: 'GitHub OAuth not configured',
        description:
          'GitHub is optional. Configure live OAuth credentials later to connect your real GitHub account.',
        variant: 'warning',
      });
      return;
    }
    setConnecting(true);
    try {
      const res = await authService.signInWithGitHub();
      if (res.error) {
        setConnectionFailed(true);
        toast({ title: 'GitHub connection failed', description: res.error, variant: 'error' });
      }
    } finally {
      setConnecting(false);
    }
  };

  const openImportWorkflow = (repo?: PreviewImportableRepo) => {
    if (repo) {
      setImportRepo(repo);
      setImportProjectName(repoSlugToProjectName(repo.fullName));
      setImportDestination(null);
      setImportStep('destination');
    } else {
      setImportRepo(null);
      setImportProjectName('');
      setImportDestination(null);
      setImportStep('select');
    }
    setImportDialogOpen(true);
  };

  const handleConfirmImport = () => {
    if (!importRepo || !importDestination) return;

    const projectName = importProjectName.trim() || repoSlugToProjectName(importRepo.fullName);
    const created = createProject({
      name: projectName,
      description: importRepo.description,
      category: importRepo.suggestedCategory,
      status: 'active',
      priority: 'medium',
      targetDate: offsetISODate(21),
      githubRepo: importRepo.fullName,
    });

    saveMeta(created.id, {
      projectType: importDestination,
      startDate: toISODate(new Date()),
      collaborators: [],
      source: 'github-preview',
    });

    toast({
      title: 'Repository imported (preview)',
      description: `${importRepo.fullName} added to ${
        importDestination === 'personal' ? 'Personal Projects' : 'Collab Projects'
      }.`,
      variant: 'success',
    });

    setImportDialogOpen(false);
  };

  const handleLinkRepoToProject = () => {
    const repoToLink = customRepoName.trim() || activeRepo?.fullName;
    if (!repoToLink || !linkProjectId) return;
    updateProject(linkProjectId, { githubRepo: repoToLink });
    const proj = projects.find((p) => p.id === linkProjectId);
    toast({
      title: 'Repository linked',
      description: `${repoToLink} linked to ${proj?.name ?? 'project'}.`,
      variant: 'success',
    });
    setLinkProjectId('');
    setCustomRepoName('');
  };

  const handleUnlinkRepoFromProject = (projectIdToUnlink: string, projectName: string) => {
    updateProject(projectIdToUnlink, { githubRepo: '' });
    toast({
      title: 'Repository unlinked',
      description: `Removed linked repository from ${projectName}.`,
    });
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="font-display text-2xl font-bold tracking-tight text-[var(--pf-text-primary)]">
            GitHub Integration
          </h2>
          <p className="mt-1 text-sm text-[var(--pf-text-secondary)]">
            Optional developer workflow for repository importing, branches, commits, and activity tracking.
          </p>
        </div>

        <ConnectionStatus
          state={connectionState}
          label={
            isConnected
              ? `Connected · @${githubUsername ?? 'github'}`
              : isGuestMode
              ? 'Not Connected · Preview'
              : undefined
          }
        />
      </div>

      {/* Honest Connection Banner */}
      <section className="rounded-2xl border border-[var(--pf-border-default)] bg-[linear-gradient(125deg,#F5F5F5_0%,#FFFFFF_55%,#F5F5F5_100%)] p-5 shadow-[var(--pf-shadow-sm)]">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex items-start gap-3.5">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[var(--pf-bg-elevated)] text-[var(--pf-text-primary)] shadow-[var(--pf-shadow-sm)]">
              <Github className="h-5 w-5" />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h3 className="font-display text-sm font-bold text-[var(--pf-text-primary)]">
                  {isConnected
                    ? `Connected as @${githubUsername ?? 'GitHub User'}`
                    : 'GitHub is optional — connect for a richer development workflow'}
                </h3>
                {!isConnected && (
                  <span className="text-[11px] font-medium text-[var(--pf-text-primary)]">
                    Recommended
                  </span>
                )}
              </div>
              <p className="mt-1 max-w-2xl text-xs leading-relaxed text-[var(--pf-text-secondary)]">
                {isConnected
                  ? 'Your account session includes GitHub identity metadata. Live repository API sync is planned for the next integration phase; previews below remain clearly labeled.'
                  : 'You can use ProjectFlow fully without connecting GitHub. When ready, connect your account to sync live repositories, branches, commits, and contributions. All repository cards and graph data below are clearly labeled mock previews.'}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <Button
              variant="outline"
              size="sm"
              onClick={() => openImportWorkflow()}
              className="bg-[var(--pf-bg-elevated)]/90 hover:bg-[var(--pf-bg-elevated)]"
            >
              <Download className="h-3.5 w-3.5 text-[var(--pf-primary)]" />
              <span>Import Repository</span>
            </Button>
            {!isConnected && (
              <Button
                variant="primary"
                size="sm"
                onClick={handleConnectGitHub}
                disabled={connecting}
              >
                <Github className="h-3.5 w-3.5" />
                <span>{connecting ? 'Connecting...' : 'Connect GitHub'}</span>
              </Button>
            )}
          </div>
        </div>
      </section>

      {/* Contribution Calendar */}
      <Card>
        <CardHeader className="border-b border-[var(--pf-border-default)] pb-3.5">
          <div>
            <CardTitle>Contribution Calendar</CardTitle>
            <CardDescription>
              Daily development cadence across your repositories
            </CardDescription>
          </div>
          <Badge variant="neutral">Mock Preview</Badge>
        </CardHeader>
        <CardContent className="pt-5">
          <ContributionCalendar days={contributionDays} isPreview={!isConnected} />
        </CardContent>
      </Card>

      {/* Imported Repositories — Strictly Separated into Personal & Collab */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader className="border-b border-[var(--pf-border-default)] pb-3.5">
            <div className="flex items-center gap-2.5">
              <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[var(--pf-bg-selected)] text-[var(--pf-text-primary)]">
                <User className="h-4 w-4" />
              </span>
              <div>
                <CardTitle>Personal Projects ({personalLinkedProjects.length})</CardTitle>
                <CardDescription>Repositories assigned to Personal Projects</CardDescription>
              </div>
            </div>
            <Link
              to="/projects?tab=personal"
              className="text-xs font-medium text-[var(--pf-primary)] hover:underline whitespace-nowrap"
            >
              Open section
            </Link>
          </CardHeader>
          <CardContent className="pt-4 space-y-2">
            {personalLinkedProjects.length === 0 ? (
              <p className="py-5 text-center text-xs text-[var(--pf-text-muted)]">
                No repositories imported into Personal Projects yet.
              </p>
            ) : (
              personalLinkedProjects.map((proj) => (
                <div
                  key={proj.id}
                  className="flex items-center justify-between gap-3 rounded-xl border border-[var(--pf-border-default)] bg-[var(--pf-bg-elevated)] px-3.5 py-2.5 text-xs"
                >
                  <div className="min-w-0">
                    <Link
                      to={`/projects/${proj.id}`}
                      className="font-semibold text-[var(--pf-text-primary)] hover:text-[var(--pf-primary-hover)] hover:underline"
                    >
                      {proj.name}
                    </Link>
                    <p className="truncate font-mono text-[11px] text-[var(--pf-text-muted)]">
                      {proj.githubRepo}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleUnlinkRepoFromProject(proj.id, proj.name)}
                    aria-label={`Unlink repository from ${proj.name}`}
                    className="rounded-md p-1 text-[var(--pf-text-muted)] hover:bg-[var(--ph-error-soft)] hover:text-[var(--pf-text-heading)] cursor-pointer"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </div>
              ))
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="border-b border-[var(--pf-border-default)] pb-3.5">
            <div className="flex items-center gap-2.5">
              <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[var(--ph-sky-soft)] text-[var(--ph-sky-ink)]">
                <Users className="h-4 w-4" />
              </span>
              <div>
                <CardTitle>Collab Projects ({collabLinkedProjects.length})</CardTitle>
                <CardDescription>Repositories assigned to Collab Projects</CardDescription>
              </div>
            </div>
            <Link
              to="/projects?tab=collab"
              className="text-xs font-medium text-[var(--ph-sky-ink)] hover:underline whitespace-nowrap"
            >
              Open section
            </Link>
          </CardHeader>
          <CardContent className="pt-4 space-y-2">
            {collabLinkedProjects.length === 0 ? (
              <p className="py-5 text-center text-xs text-[var(--pf-text-muted)]">
                No repositories imported into Collab Projects yet.
              </p>
            ) : (
              collabLinkedProjects.map((proj) => (
                <div
                  key={proj.id}
                  className="flex items-center justify-between gap-3 rounded-xl border border-[var(--pf-border-default)] bg-[var(--pf-bg-elevated)] px-3.5 py-2.5 text-xs"
                >
                  <div className="min-w-0">
                    <Link
                      to={`/projects/${proj.id}`}
                      className="font-semibold text-[var(--pf-text-primary)] hover:text-[var(--pf-primary-hover)] hover:underline"
                    >
                      {proj.name}
                    </Link>
                    <p className="truncate font-mono text-[11px] text-[var(--pf-text-muted)]">
                      {proj.githubRepo}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleUnlinkRepoFromProject(proj.id, proj.name)}
                    aria-label={`Unlink repository from ${proj.name}`}
                    className="rounded-md p-1 text-[var(--pf-text-muted)] hover:bg-[var(--ph-error-soft)] hover:text-[var(--pf-text-heading)] cursor-pointer"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </div>
              ))
            )}
          </CardContent>
        </Card>
      </div>

      {/* Repository Browser & Inspector */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <Card className="lg:col-span-5">
          <CardHeader className="border-b border-[var(--pf-border-default)] pb-3">
            <div className="w-full space-y-3">
              <div className="flex items-center justify-between gap-2">
                <CardTitle>Available Repositories</CardTitle>
                <span className="font-mono text-[11px] font-medium text-[var(--pf-text-muted)] tabular-nums">
                  Preview · {filteredRepos.length}
                </span>
              </div>
              <div className="relative">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[var(--pf-text-muted)]" />
                <Input
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search repositories..."
                  className="pl-8"
                />
              </div>
            </div>
          </CardHeader>

          <CardContent className="p-3 space-y-2">
            {filteredRepos.length === 0 ? (
              <p className="py-8 text-center text-xs text-[var(--pf-text-muted)]">
                No repositories match &ldquo;{search}&rdquo;.
              </p>
            ) : (
              filteredRepos.map((repo) => {
                const selected = activeRepo?.id === repo.id;
                return (
                  <button
                    key={repo.id}
                    type="button"
                    onClick={() => setSelectedRepoId(repo.id)}
                    className={`w-full rounded-xl border p-3.5 text-left transition-all cursor-pointer ${
                      selected
                        ? 'border-[var(--pf-primary)] bg-[var(--pf-bg-selected)]/50 shadow-[var(--pf-shadow-sm)]'
                        : 'border-[var(--pf-border-default)] bg-[var(--pf-bg-elevated)] hover:border-[var(--pf-border-hover)] hover:bg-[var(--pf-bg-hover)]'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="inline-flex min-w-0 items-center gap-1.5 font-mono text-xs font-bold text-[var(--pf-text-primary)]">
                        {repo.visibility === 'private' && (
                          <Lock className="h-3 w-3 shrink-0 text-[var(--pf-text-muted)]" />
                        )}
                        <span className="truncate">{repo.fullName}</span>
                      </span>
                      <Badge variant="sky">
                        <Code2 className="h-3 w-3" />
                        {repo.language}
                      </Badge>
                    </div>
                    <p className="mt-1.5 line-clamp-2 text-xs text-[var(--pf-text-secondary)]">
                      {repo.description}
                    </p>
                    <div className="mt-2.5 flex flex-wrap items-center gap-3 text-[11px] text-[var(--pf-text-muted)] tabular-nums">
                      <span className="inline-flex items-center gap-1">
                        <GitBranch className="h-3 w-3 text-[var(--pf-primary)]" />
                        {repo.branch}
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <Star className="h-3 w-3" />
                        {repo.stars}
                      </span>
                      <span>{repo.openIssues} issues</span>
                      <span>{repo.openPrs} PRs</span>
                    </div>
                  </button>
                );
              })
            )}
          </CardContent>
        </Card>

        {/* Inspector + Recent GitHub Activity */}
        <div className="space-y-6 lg:col-span-7">
          {activeRepo ? (
            <Card>
              <CardHeader className="flex-col gap-3 border-b border-[var(--pf-border-default)] pb-4 sm:flex-row sm:items-start sm:justify-between">
                <div className="min-w-0">
                  <CardTitle className="font-mono text-base truncate">{activeRepo.fullName}</CardTitle>
                  <CardDescription className="mt-1">{activeRepo.description}</CardDescription>
                </div>
                <Button
                  size="sm"
                  onClick={() => openImportWorkflow(activeRepo)}
                  className="shrink-0"
                >
                  <Download className="h-3.5 w-3.5" />
                  <span>Import Repo</span>
                </Button>
              </CardHeader>

              <CardContent className="space-y-5 pt-5">
                {/* Stats Strip */}
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                  <div className="rounded-xl bg-[var(--ph-peach-soft)] p-3.5">
                    <div className="flex items-center gap-1.5 text-[11px] font-medium text-[var(--ph-peach-ink)]">
                      <AlertCircle className="h-3.5 w-3.5" />
                      Open Issues
                    </div>
                    <p className="mt-1 font-display text-xl font-bold text-[var(--pf-text-primary)] tabular-nums">
                      {activeRepo.openIssues}
                    </p>
                  </div>
                  <div className="rounded-xl bg-[var(--ph-sky-soft)] p-3.5">
                    <div className="flex items-center gap-1.5 text-[11px] font-medium text-[var(--ph-sky-ink)]">
                      <GitPullRequest className="h-3.5 w-3.5" />
                      Pull Requests
                    </div>
                    <p className="mt-1 font-display text-xl font-bold text-[var(--pf-text-primary)] tabular-nums">
                      {activeRepo.openPrs}
                    </p>
                  </div>
                  <div className="rounded-xl bg-[var(--ph-mint-soft)] p-3.5">
                    <div className="flex items-center gap-1.5 text-[11px] font-medium text-[var(--ph-mint-ink)]">
                      <GitBranch className="h-3.5 w-3.5" />
                      Last Push
                    </div>
                    <p className="mt-1 font-display text-base font-bold text-[var(--pf-text-primary)]">
                      {activeRepo.lastPush}
                    </p>
                  </div>
                </div>

                {/* Branches */}
                <div>
                  <h4 className="mb-2 text-xs font-semibold text-[var(--pf-text-primary)]">
                    Active Branches (Preview)
                  </h4>
                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    {activeRepo.branches.map((branch) => (
                      <span
                        key={branch}
                        className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 font-mono text-[11px] ${
                          branch === activeRepo.branch
                            ? 'border-[var(--pf-border-medium)] bg-[var(--pf-bg-selected)] font-semibold text-[var(--pf-text-primary)]'
                            : 'border-[var(--pf-border-default)] bg-[var(--pf-bg-elevated)] text-[var(--pf-text-secondary)]'
                        }`}
                      >
                        <GitBranch className="h-3 w-3" />
                        {branch}
                      </span>
                    ))}
                  </div>
                </div>

                {/* Link to Existing Project */}
                <div className="rounded-xl border border-[var(--pf-border-default)] bg-[var(--pf-bg-subtle)] p-4">
                  <p className="font-display text-xs font-semibold text-[var(--pf-text-primary)]">
                    Link repository to an existing project
                  </p>
                  <p className="mt-0.5 text-[11px] text-[var(--pf-text-secondary)]">
                    Use &ldquo;Import Repo&rdquo; above to create a new project in Personal or Collab Projects, or attach this repository to an existing one.
                  </p>
                  <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-12">
                    <div className="sm:col-span-5">
                      <Select
                        aria-label="Select project to link"
                        value={linkProjectId}
                        onChange={(e) => setLinkProjectId(e.target.value)}
                      >
                        <option value="">Choose a project...</option>
                        {projects.map((p) => {
                          const pType = getMeta(p).projectType;
                          return (
                            <option key={p.id} value={p.id}>
                              [{pType === 'collab' ? 'Collab' : 'Personal'}] {p.name}
                            </option>
                          );
                        })}
                      </Select>
                    </div>
                    <div className="sm:col-span-4">
                      <Input
                        aria-label="Custom owner/repo (optional)"
                        value={customRepoName}
                        onChange={(e) => setCustomRepoName(e.target.value)}
                        placeholder={activeRepo.fullName}
                        className="bg-[var(--pf-bg-elevated)] font-mono text-xs"
                      />
                    </div>
                    <Button
                      size="sm"
                      variant="primary"
                      disabled={!linkProjectId}
                      onClick={handleLinkRepoToProject}
                      className="sm:col-span-3"
                    >
                      <Link2 className="h-3.5 w-3.5" />
                      Link repo
                    </Button>
                  </div>
                </div>

                {/* Recent Commits */}
                <div>
                  <h4 className="mb-2.5 text-xs font-semibold text-[var(--pf-text-primary)]">
                    Recent Commits (Preview)
                  </h4>
                  <div className="space-y-2">
                    {activeRepo.recentCommits.map((commit) => (
                      <div
                        key={commit.sha}
                        className="flex items-center justify-between gap-3 rounded-xl border border-[var(--pf-border-default)] bg-[var(--pf-bg-elevated)] px-3.5 py-2.5 text-xs transition-colors hover:border-[var(--pf-border-hover)] hover:bg-[var(--pf-bg-hover)]"
                      >
                        <div className="flex min-w-0 items-center gap-2.5">
                          <GitCommit className="h-3.5 w-3.5 shrink-0 text-[var(--pf-primary)]" />
                          <span className="rounded bg-[var(--pf-bg-secondary)] px-1.5 py-0.5 font-mono text-[10px] text-[var(--pf-text-primary)]">
                            {commit.sha}
                          </span>
                          <span className="truncate text-[var(--pf-text-primary)]">
                            {commit.message}
                          </span>
                        </div>
                        <span className="shrink-0 text-[11px] text-[var(--pf-text-muted)]">
                          {commit.timestamp}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              </CardContent>
            </Card>
          ) : (
            <Card className="p-8 text-center text-xs text-[var(--pf-text-muted)]">
              Select a repository to inspect details.
            </Card>
          )}

          {/* Recent GitHub Activity */}
          <Card>
            <CardHeader className="border-b border-[var(--pf-border-default)] pb-3.5">
              <div>
                <CardTitle>Recent GitHub Activity</CardTitle>
                <CardDescription>Sample commits, pull requests, and branch updates</CardDescription>
              </div>
              <Badge variant="neutral">Mock Preview</Badge>
            </CardHeader>
            <CardContent className="divide-y divide-[var(--pf-border-default)] pt-1">
              {MOCK_GITHUB_ACTIVITY.map((item) => {
                const Icon =
                  item.type === 'pr'
                    ? GitPullRequest
                    : item.type === 'branch'
                    ? GitBranch
                    : GitCommit;
                return (
                  <div
                    key={item.id}
                    className="flex items-start justify-between gap-3 py-3 text-xs"
                  >
                    <div className="flex min-w-0 items-start gap-2.5">
                      <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[var(--pf-bg-secondary)] text-[var(--pf-text-primary)]">
                        <Icon className="h-3.5 w-3.5" />
                      </span>
                      <div className="min-w-0">
                        <p className="truncate font-medium text-[var(--pf-text-primary)]">
                          {item.title}
                        </p>
                        <p className="mt-0.5 text-[11px] text-[var(--pf-text-muted)]">
                          <span className="font-mono">{item.repo}</span> ·{' '}
                          <span className="font-mono">{item.ref}</span>
                        </p>
                      </div>
                    </div>
                    <span className="shrink-0 text-[11px] text-[var(--pf-text-muted)]">
                      {item.timestamp}
                    </span>
                  </div>
                );
              })}
            </CardContent>
          </Card>
        </div>
      </div>

      {/* 3-Step Repository Import Workflow Dialog */}
      <Dialog open={importDialogOpen} onOpenChange={setImportDialogOpen}>
        <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
          <DialogTitle>Import GitHub Repository</DialogTitle>
          <DialogDescription>
            Preview workflow — choose a repository, pick its destination section, and confirm.
          </DialogDescription>

          {/* Step Indicator */}
          <div className="mt-4 flex items-center gap-2 text-[11px] font-medium">
            {(['select', 'destination', 'confirm'] as const).map((step, idx) => {
              const active = importStep === step;
              const completed =
                (step === 'select' && importStep !== 'select') ||
                (step === 'destination' && importStep === 'confirm');
              const label =
                step === 'select'
                  ? '1. Repository'
                  : step === 'destination'
                  ? '2. Destination'
                  : '3. Confirm';
              return (
                <React.Fragment key={step}>
                  {idx > 0 && <ArrowRight className="h-3 w-3 text-[var(--pf-text-muted)]" />}
                  <span
                    className={`whitespace-nowrap ${
                      active
                        ? 'font-semibold text-[var(--pf-text-primary)]'
                        : completed
                        ? 'text-[var(--ph-mint-ink)]'
                        : 'text-[var(--pf-text-muted)]'
                    }`}
                  >
                    {label}
                  </span>
                </React.Fragment>
              );
            })}
          </div>

          <div className="mt-5">
            {importStep === 'select' && (
              <div className="space-y-2.5">
                {MOCK_IMPORTABLE_REPOS.map((repo) => {
                  const selected = importRepo?.id === repo.id;
                  return (
                    <button
                      key={repo.id}
                      type="button"
                      onClick={() => {
                        setImportRepo(repo);
                        setImportProjectName(repoSlugToProjectName(repo.fullName));
                      }}
                      className={`w-full rounded-xl border p-3 text-left transition-all cursor-pointer ${
                        selected
                          ? 'border-[var(--pf-primary)] bg-[var(--pf-bg-selected)]/55 ring-1 ring-[var(--pf-primary)]'
                          : 'border-[var(--pf-border-default)] bg-[var(--pf-bg-elevated)] hover:border-[var(--pf-border-hover)] hover:bg-[var(--pf-bg-hover)]'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="truncate font-mono text-xs font-semibold text-[var(--pf-text-primary)]">
                          {repo.fullName}
                        </span>
                        <span className="text-[11px] text-[var(--pf-text-muted)]">
                          {repo.language}
                        </span>
                      </div>
                      <p className="mt-1 line-clamp-1 text-xs text-[var(--pf-text-secondary)]">
                        {repo.description}
                      </p>
                    </button>
                  );
                })}

                <div className="flex justify-end gap-2 pt-3">
                  <Button variant="ghost" size="sm" onClick={() => setImportDialogOpen(false)}>
                    Cancel
                  </Button>
                  <Button
                    size="sm"
                    disabled={!importRepo}
                    onClick={() => setImportStep('destination')}
                  >
                    Next: Choose destination
                  </Button>
                </div>
              </div>
            )}

            {importStep === 'destination' && importRepo && (
              <div className="space-y-4">
                <div className="rounded-xl bg-[var(--pf-bg-subtle)] border border-[var(--pf-border-default)] p-3 text-xs">
                  <p className="text-[var(--pf-text-muted)]">Selected repository (preview)</p>
                  <p className="mt-0.5 font-mono font-semibold text-[var(--pf-text-primary)]">
                    {importRepo.fullName}
                  </p>
                </div>

                <div className="space-y-1.5">
                  <label
                    htmlFor="import-project-name"
                    className="block text-xs font-medium text-[var(--pf-text-secondary)]"
                  >
                    Project name
                  </label>
                  <Input
                    id="import-project-name"
                    value={importProjectName}
                    onChange={(e) => setImportProjectName(e.target.value)}
                  />
                </div>

                <div className="space-y-2">
                  <p className="text-xs font-medium text-[var(--pf-text-secondary)]">
                    Where should this repository be added?
                  </p>
                  <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                    <button
                      type="button"
                      onClick={() => setImportDestination('personal')}
                      className={`flex items-start gap-3 rounded-xl border p-3.5 text-left transition-all cursor-pointer ${
                        importDestination === 'personal'
                          ? 'border-[var(--pf-primary)] bg-[var(--pf-bg-selected)]/55 ring-1 ring-[var(--pf-primary)]'
                          : 'border-[var(--pf-border-default)] bg-[var(--pf-bg-elevated)] hover:border-[var(--pf-border-hover)]'
                      }`}
                    >
                      <User className="mt-0.5 h-4 w-4 shrink-0 text-[var(--pf-text-primary)]" />
                      <div>
                        <p className="font-display text-sm font-semibold text-[var(--pf-text-primary)]">
                          Personal Projects
                        </p>
                        <p className="mt-0.5 text-[11px] text-[var(--pf-text-secondary)]">
                          Appears only in your Personal section.
                        </p>
                      </div>
                    </button>

                    <button
                      type="button"
                      onClick={() => setImportDestination('collab')}
                      className={`flex items-start gap-3 rounded-xl border p-3.5 text-left transition-all cursor-pointer ${
                        importDestination === 'collab'
                          ? 'border-[#404040] bg-[var(--ph-sky-soft)]/60 ring-1 ring-[#404040]'
                          : 'border-[var(--pf-border-default)] bg-[var(--pf-bg-elevated)] hover:border-[var(--pf-border-hover)]'
                      }`}
                    >
                      <Users className="mt-0.5 h-4 w-4 shrink-0 text-[var(--ph-sky-ink)]" />
                      <div>
                        <p className="font-display text-sm font-semibold text-[var(--pf-text-primary)]">
                          Collab Projects
                        </p>
                        <p className="mt-0.5 text-[11px] text-[var(--pf-text-secondary)]">
                          Appears only in your Collab section.
                        </p>
                      </div>
                    </button>
                  </div>
                </div>

                <div className="flex items-center justify-between pt-2">
                  <Button variant="ghost" size="sm" onClick={() => setImportStep('select')}>
                    Back
                  </Button>
                  <Button
                    size="sm"
                    disabled={!importDestination || !importProjectName.trim()}
                    onClick={() => setImportStep('confirm')}
                  >
                    Review &amp; Confirm
                  </Button>
                </div>
              </div>
            )}

            {importStep === 'confirm' && importRepo && importDestination && (
              <div className="space-y-4">
                <div className="rounded-xl border border-[var(--pf-border-default)] bg-[var(--pf-bg-subtle)] p-4 space-y-2.5 text-xs">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[var(--pf-text-secondary)]">Repository</span>
                    <span className="font-mono font-semibold text-[var(--pf-text-primary)]">
                      {importRepo.fullName}
                    </span>
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[var(--pf-text-secondary)]">Default Branch</span>
                    <span className="font-mono text-[var(--pf-text-primary)]">
                      {importRepo.branch}
                    </span>
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[var(--pf-text-secondary)]">Project Name</span>
                    <span className="font-semibold text-[var(--pf-text-primary)]">
                      {importProjectName.trim()}
                    </span>
                  </div>
                  <div className="flex items-center justify-between gap-2 border-t border-[var(--pf-border-default)] pt-2.5">
                    <span className="text-[var(--pf-text-secondary)]">Destination Section</span>
                    <span
                      className={`inline-flex items-center gap-1 rounded-md px-2 py-0.5 font-semibold ${
                        importDestination === 'collab'
                          ? 'bg-[var(--ph-sky-soft)] text-[var(--ph-sky-ink)]'
                          : 'bg-[var(--pf-bg-selected)] text-[var(--pf-text-primary)]'
                      }`}
                    >
                      {importDestination === 'collab' ? (
                        <>
                          <Users className="h-3 w-3" />
                          Collab Projects
                        </>
                      ) : (
                        <>
                          <User className="h-3 w-3" />
                          Personal Projects
                        </>
                      )}
                    </span>
                  </div>
                </div>

                <p className="text-[11px] leading-relaxed text-[var(--pf-text-muted)]">
                  This creates a workspace project using preview repository metadata so you can
                  verify the Personal/Collab workflow before live GitHub OAuth is connected.
                </p>

                <div className="flex items-center justify-between pt-1">
                  <Button variant="ghost" size="sm" onClick={() => setImportStep('destination')}>
                    Back
                  </Button>
                  <Button size="sm" onClick={handleConfirmImport}>
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    Confirm Import
                  </Button>
                </div>
              </div>
            )}
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
};
