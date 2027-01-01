import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  Bell,
  CheckCircle2,
  CloudUpload,
  Database,
  Download,
  Eye,
  Github,
  LogIn,
  LogOut,
  Mail,
  Moon,
  Plug,
  RefreshCw,
  RotateCcw,
  ShieldAlert,
  Smartphone,
  Sun,
  Trash2,
  User,
} from 'lucide-react';
import { env } from '../lib/env';
import { toISODate } from '../lib/date';
import { type NotificationPrefs, useNotificationPrefs } from '../lib/notificationPrefs';
import type { LocalMigrationResult } from '../services/localMigrationService';
import { profileService } from '../services/profileService';
import { useAuth } from '../features/auth/AuthContext';
import { useTheme } from '../features/theme/ThemeContext';
import { useWorkspace } from '../features/workspace/WorkspaceContext';
import { useOnlineStatus } from '../hooks/useOnlineStatus';
import { SegmentedControl } from '../components/dashboard/CorbelWidgets';
import { PWAInstallButton } from '../components/layout/PWAInstallButton';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../components/ui/Card';
import { IntegrationCard } from '../components/ui/ConnectionStatus';
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '../components/ui/Dialog';
import { Input } from '../components/ui/Input';
import { Switch } from '../components/ui/Switch';
import { useToast } from '../components/ui/ToastProvider';

export const SettingsPage: React.FC = () => {
  const {
    user,
    profile,
    isSupabaseConfigured,
    isPreviewMode,
    isGuestMode,
    displayName,
    displayEmail,
    refreshProfile,
    exitGuestMode,
    signOut,
  } = useAuth();
  const {
    dataSource,
    isFetching,
    refetchWorkspace,
    localMigrationInspection,
    runLocalMigration,
    projects,
    tasks,
    notes,
    hasSampleData,
    clearWorkspaceData,
    restoreSampleData,
  } = useWorkspace();
  const isOnline = useOnlineStatus();
  const navigate = useNavigate();
  const { toast } = useToast();
  const { theme, setTheme } = useTheme();

  const [fullName, setFullName] = useState(profile?.full_name ?? '');
  const [roleTitle, setRoleTitle] = useState(profile?.role_title ?? 'Builder');
  const [saving, setSaving] = useState(false);

  const [includeSampleInImport, setIncludeSampleInImport] = useState(false);
  const [importing, setImporting] = useState(false);
  const [lastImportResult, setLastImportResult] = useState<LocalMigrationResult | null>(null);

  const { prefs, updatePref } = useNotificationPrefs();
  const [confirmClearOpen, setConfirmClearOpen] = useState(false);

  const handleRunMigration = async () => {
    setImporting(true);
    try {
      const result = await runLocalMigration({ includeSampleData: includeSampleInImport });
      setLastImportResult(result);
      if (result.ok) {
        const importedTotal =
          result.importedCounts.projects +
          result.importedCounts.tasks +
          result.importedCounts.subtasks +
          result.importedCounts.notes +
          result.importedCounts.noteLinks +
          result.importedCounts.activity;
        toast({
          title: 'Local data import verified',
          description: `Imported ${importedTotal} new record(s) into Supabase. Local backup preserved.`,
          variant: 'success',
        });
      } else {
        toast({
          title: result.status === 'partial' ? 'Partial import completed' : 'Import failed',
          description: result.error ?? 'Review the warnings below and retry safely.',
          variant: result.status === 'partial' ? 'warning' : 'error',
        });
      }
    } finally {
      setImporting(false);
    }
  };

  const handleExportWorkspace = () => {
    const payload = {
      exportedAt: new Date().toISOString(),
      projects,
      tasks,
      notes,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `projectflow-workspace-${toISODate(new Date())}.json`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
    toast({
      title: 'Workspace exported',
      description: `Saved ${projects.length} projects, ${tasks.length} tasks, and ${notes.length} notes.`,
      variant: 'success',
    });
  };

  useEffect(() => {
    if (profile) {
      setFullName(profile.full_name ?? '');
      setRoleTitle(profile.role_title ?? 'Builder');
    }
  }, [profile]);

  const updateNotifPref = (key: keyof NotificationPrefs, value: boolean) => {
    if (isGuestMode) {
      toast({
        title: 'Preview mode is read-only for preferences',
        description: 'Notification preferences are saved locally once you exit Guest Preview or sign in.',
        variant: 'warning',
      });
      return;
    }
    const result = updatePref(key, value);
    if (!result.ok) {
      toast({
        title: 'Unable to save preference',
        description: result.error ?? 'Local browser storage could not be updated.',
        variant: 'error',
      });
      return;
    }
    toast({ title: 'Notification preference updated' });
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !isSupabaseConfigured) {
      toast({
        title: 'Supabase session required',
        description: 'Connect Supabase and sign in to persist profile changes.',
        variant: 'warning',
      });
      return;
    }
    setSaving(true);
    const { error } = await profileService.updateProfile(user.id, {
      full_name: fullName.trim() || null,
      role_title: roleTitle.trim() || null,
      theme_preference: 'light',
    });
    setSaving(false);
    if (error) {
      toast({ title: 'Unable to save profile', description: error, variant: 'error' });
    } else {
      await refreshProfile();
      toast({ title: 'Profile updated in Supabase', variant: 'success' });
    }
  };

  const githubUsername =
    profile?.github_username ||
    (user?.user_metadata?.user_name as string | undefined) ||
    null;
  const isGitHubConnected =
    user?.app_metadata?.provider === 'github' || Boolean(githubUsername);

  return (
    <div className="max-w-4xl space-y-6">
      <div className="border-b border-[var(--pf-border-default)] pb-5">
        <h2 className="font-display text-2xl font-bold tracking-tight text-[var(--pf-text-primary)]">
          Settings
        </h2>
        <p className="mt-1 text-sm text-[var(--pf-text-secondary)]">
          Manage your profile, notifications, and integrations.
        </p>
      </div>

      {/* Appearance */}
      <Card>
        <CardHeader className="border-b border-[var(--pf-border-default)] pb-4">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-[var(--pf-bg-secondary)] text-[var(--pf-text-heading)]">
              {theme === 'dark' ? <Moon className="h-4 w-4" /> : <Sun className="h-4 w-4" />}
            </div>
            <div>
              <CardTitle>Appearance</CardTitle>
              <CardDescription>Choose Light or Dark monochrome theme</CardDescription>
            </div>
          </div>
          <SegmentedControl<'light' | 'dark'>
            size="sm"
            ariaLabel="Theme mode"
            layoutId="settings-theme-pill"
            value={theme}
            onChange={setTheme}
            options={[
              { value: 'light', label: 'Light' },
              { value: 'dark', label: 'Dark' },
            ]}
          />
        </CardHeader>
        <CardContent className="pt-4">
          <p className="text-xs text-[var(--pf-text-secondary)]">
            {theme === 'dark'
              ? 'Dark mode is active with pure charcoal backgrounds and high-contrast white typography. The landing page always remains black.'
              : 'Light mode is active with crisp white cards, off-white canvas, and near-black typography. The landing page always remains black.'}
          </p>
        </CardContent>
      </Card>

      {/* 1. Profile Settings */}
      <Card>
        <CardHeader className="border-b border-[var(--pf-border-default)] pb-4">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-[var(--pf-bg-selected)] text-[var(--pf-text-primary)]">
              <User className="h-4 w-4" />
            </div>
            <div>
              <CardTitle>Profile</CardTitle>
              <CardDescription>Update your display name and role</CardDescription>
            </div>
          </div>
          <Button asChild variant="outline" size="sm" className="shrink-0">
            <Link to="/profile">
              <span>View Profile</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </Button>
        </CardHeader>
        <CardContent className="pt-5">
          <form onSubmit={handleSaveProfile} className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <label htmlFor="profile-name" className="text-xs font-medium text-[var(--pf-text-secondary)]">
                Full Name
              </label>
              <Input
                id="profile-name"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder={displayName}
                disabled={!isSupabaseConfigured || !user}
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="profile-role" className="text-xs font-medium text-[var(--pf-text-secondary)]">
                Role Title
              </label>
              <Input
                id="profile-role"
                value={roleTitle}
                onChange={(e) => setRoleTitle(e.target.value)}
                placeholder="Builder"
                disabled={!isSupabaseConfigured || !user}
              />
            </div>

            <div className="flex flex-col gap-3 sm:col-span-2 sm:flex-row sm:items-center sm:justify-between">
              <span className="text-xs text-[var(--pf-text-muted)]">
                {isGuestMode
                  ? 'Profile editing is disabled in Guest Preview Mode.'
                  : isSupabaseConfigured && user
                  ? 'Changes save directly to Supabase.'
                  : 'Connect Supabase and sign in to persist profile edits.'}
              </span>
              <Button
                type="submit"
                size="sm"
                variant="outline"
                disabled={!isSupabaseConfigured || !user || saving}
              >
                {saving ? 'Saving...' : 'Save profile'}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>

      {/* 2. Account & Supabase */}
      <Card>
        <CardHeader className="border-b border-[var(--pf-border-default)] pb-4">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-[var(--ph-sky-soft)] text-[var(--ph-sky-ink)]">
              <Database className="h-4 w-4" />
            </div>
            <div>
              <CardTitle>Account Settings</CardTitle>
              <CardDescription>
                Supabase authentication session and environment readiness.
              </CardDescription>
            </div>
          </div>
        </CardHeader>
        <CardContent className="space-y-4 pt-5">
          {isGuestMode ? (
            <div className="flex items-start gap-2.5 rounded-xl border border-[var(--ph-lavender-border)] bg-[var(--pf-bg-selected)] p-3.5 text-xs text-[var(--pf-text-secondary)]">
              <Eye className="mt-0.5 h-4 w-4 shrink-0 text-[var(--pf-text-primary)]" />
              <div className="space-y-1">
                <p className="font-semibold text-[var(--pf-text-primary)]">
                  Guest Preview Mode Active
                </p>
                <p>
                  You are exploring isolated sample data. Changes stay temporary for this tab and
                  never modify Supabase records or saved browser workspace data.
                </p>
              </div>
            </div>
          ) : isSupabaseConfigured ? (
            <div className="flex items-start gap-2.5 rounded-xl bg-[var(--ph-mint-soft)] p-3.5 text-xs text-[var(--ph-mint-ink)]">
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
              <div>
                <p className="font-semibold">Supabase configured</p>
                <p className="mt-0.5 text-[var(--pf-text-secondary)]">
                  Active account: {displayName} ({displayEmail || 'no active session'})
                </p>
              </div>
            </div>
          ) : (
            <div className="flex items-start gap-2.5 rounded-xl border border-[var(--ph-warning-border)] bg-[var(--ph-warning-soft)] p-3.5 text-xs text-[var(--pf-text-secondary)]">
              <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-[var(--ph-warning-ink)]" />
              <div className="space-y-1">
                <p className="font-semibold text-[var(--ph-warning-ink)]">
                  Supabase Not Configured (Local Preview Mode)
                </p>
                <p>{env.validationIssues.join(' ')}</p>
              </div>
            </div>
          )}

          <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
            <span className="text-xs text-[var(--pf-text-secondary)]">
              {isGuestMode
                ? 'No account connected during guest preview'
                : isPreviewMode
                ? 'Exploring local preview workspace'
                : `Signed in as ${displayEmail}`}
            </span>
            <div className="flex items-center gap-2">
              {isGuestMode ? (
                <>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => {
                      exitGuestMode();
                      navigate('/login');
                    }}
                  >
                    <LogOut className="h-3.5 w-3.5" />
                    Exit Preview
                  </Button>
                  <Button
                    variant="primary"
                    size="sm"
                    onClick={() => {
                      exitGuestMode();
                      navigate('/login');
                    }}
                  >
                    <LogIn className="h-3.5 w-3.5" />
                    Sign In / Create Account
                  </Button>
                </>
              ) : (
                <Button
                  variant="outline"
                  size="sm"
                  onClick={async () => {
                    await signOut();
                    navigate('/login');
                  }}
                >
                  <LogOut className="h-3.5 w-3.5" />
                  {isPreviewMode ? 'Go to Sign In' : 'Sign out'}
                </Button>
              )}
            </div>
          </div>
        </CardContent>
      </Card>

      {/* 3. Integrations & Auth Providers */}
      <Card>
        <CardHeader className="border-b border-[var(--pf-border-default)] pb-4">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-[var(--ph-peach-soft)] text-[var(--ph-peach-ink)]">
              <Plug className="h-4 w-4" />
            </div>
            <div>
              <CardTitle>Integrations</CardTitle>
              <CardDescription>
                Manage optional developer integrations and upcoming authentication providers
              </CardDescription>
            </div>
          </div>
        </CardHeader>
        <CardContent className="space-y-3 pt-5">
          <IntegrationCard
            icon={<Github className="h-5 w-5 text-[var(--pf-text-primary)]" />}
            iconBg="bg-[var(--pf-bg-secondary)]"
            title="GitHub"
            subtitle="Optional integration · Repositories, branches & contribution calendar"
            description={
              isGitHubConnected
                ? `GitHub account linked as @${githubUsername ?? 'github'}.`
                : 'Connect GitHub anytime to import repositories into Personal or Collab Projects. You can use all core features without connecting.'
            }
            state={isGitHubConnected ? 'connected' : 'not_connected'}
            stateLabel={
              isGitHubConnected ? `Connected · @${githubUsername ?? 'github'}` : 'Not Connected'
            }
            action={
              <Button variant="outline" size="sm" onClick={() => navigate('/github')}>
                <Github className="h-3.5 w-3.5" />
                {isGitHubConnected ? 'Manage GitHub' : 'Open GitHub'}
              </Button>
            }
          />

          <IntegrationCard
            icon={
              <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
                <path
                  fill="#404040"
                  d="M23.52 12.27c0-.85-.08-1.68-.22-2.48H12v4.69h6.46a5.52 5.52 0 0 1-2.4 3.62v3h3.88c2.27-2.09 3.58-5.17 3.58-8.83z"
                />
                <path
                  fill="#262626"
                  d="M12 24c3.24 0 5.95-1.07 7.94-2.9l-3.88-3c-1.07.72-2.45 1.15-4.06 1.15-3.12 0-5.77-2.11-6.71-4.95H1.28v3.1A12 12 0 0 0 12 24z"
                />
                <path
                  fill="#404040"
                  d="M5.29 14.3a7.2 7.2 0 0 1 0-4.6V6.6H1.28a12 12 0 0 0 0 10.8l4.01-3.1z"
                />
                <path
                  fill="#111111"
                  d="M12 4.75c1.76 0 3.34.6 4.58 1.8l3.44-3.44C17.95 1.19 15.24 0 12 0A12 12 0 0 0 1.28 6.6l4.01 3.1c.94-2.84 3.59-4.95 6.71-4.95z"
                />
              </svg>
            }
            iconBg="bg-[var(--pf-bg-elevated)] border border-[var(--pf-border-default)]"
            title="Google Sign-In (Firebase Authentication)"
            subtitle="Future authentication option · Frontend-ready"
            description="UI placeholder prepared for future Firebase Google authentication. No Firebase SDK or credentials are configured in this frontend phase."
            state="coming_soon"
          />

          <IntegrationCard
            icon={<Mail className="h-5 w-5 text-[var(--pf-text-primary)]" />}
            iconBg="bg-[var(--pf-bg-selected)]"
            title="Email Authentication"
            subtitle="Current sign-in provider"
            description={
              isSupabaseConfigured && user
                ? `Authenticated session active for ${displayEmail}.`
                : 'Available once valid Supabase URL and public key are configured.'
            }
            state={isSupabaseConfigured && user ? 'connected' : 'not_connected'}
          />
        </CardContent>
      </Card>

      {/* 4. Notification Settings */}
      <Card>
        <CardHeader className="border-b border-[var(--pf-border-default)] pb-4">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-[var(--ph-mint-soft)] text-[var(--ph-mint-ink)]">
              <Bell className="h-4 w-4" />
            </div>
            <div>
              <CardTitle>Notification Settings</CardTitle>
              <CardDescription>Choose which workspace reminders are highlighted</CardDescription>
            </div>
          </div>
        </CardHeader>
        <CardContent className="divide-y divide-[var(--pf-border-default)] pt-2">
          <div className="flex items-center justify-between gap-4 py-3.5">
            <div>
              <p className="text-sm font-medium text-[var(--pf-text-primary)]">
                Tasks due today reminders
              </p>
              <p className="text-xs text-[var(--pf-text-secondary)]">
                Highlight overdue and due-today tasks in Overview and header popover.
              </p>
            </div>
            <Switch
              checked={prefs.dueReminders}
              onCheckedChange={(v) => updateNotifPref('dueReminders', v)}
              aria-label="Toggle tasks due today reminders"
            />
          </div>

          <div className="flex items-center justify-between gap-4 py-3.5">
            <div>
              <p className="text-sm font-medium text-[var(--pf-text-primary)]">
                Project milestone alerts
              </p>
              <p className="text-xs text-[var(--pf-text-secondary)]">
                Surface approaching project target deadlines.
              </p>
            </div>
            <Switch
              checked={prefs.milestoneAlerts}
              onCheckedChange={(v) => updateNotifPref('milestoneAlerts', v)}
              aria-label="Toggle project milestone alerts"
            />
          </div>

          <div className="flex items-center justify-between gap-4 py-3.5">
            <div>
              <p className="text-sm font-medium text-[var(--pf-text-primary)]">
                Weekly summary digest
              </p>
              <p className="text-xs text-[var(--pf-text-secondary)]">
                Include a summary digest inside your workspace reminders popover.
              </p>
            </div>
            <Switch
              checked={prefs.weeklyDigest}
              onCheckedChange={(v) => updateNotifPref('weeklyDigest', v)}
              aria-label="Toggle weekly summary digest"
            />
          </div>
        </CardContent>
      </Card>

      {/* 5. Application Preferences */}
      <Card>
        <CardHeader className="border-b border-[var(--pf-border-default)] pb-4">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-[var(--pf-bg-selected)] text-[var(--pf-text-primary)]">
              <Smartphone className="h-4 w-4" />
            </div>
            <div>
              <CardTitle>Application Preferences</CardTitle>
              <CardDescription>
                Progressive Web App installability and local workspace sample controls
              </CardDescription>
            </div>
          </div>
        </CardHeader>
        <CardContent className="space-y-4 pt-5">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="text-sm font-medium text-[var(--pf-text-primary)]">
                Installable Web App (PWA)
              </p>
              <p className="text-xs text-[var(--pf-text-secondary)]">
                Network status:{' '}
                <span className={isOnline ? 'font-medium text-[var(--ph-mint-ink)]' : 'font-medium text-[var(--ph-warning-ink)]'}>
                  {isOnline ? 'Online' : 'Offline (shell cached)'}
                </span>
              </p>
            </div>
            <PWAInstallButton />
          </div>

          <div className="border-t border-[var(--pf-border-default)] pt-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="text-sm font-medium text-[var(--pf-text-primary)]">
                {dataSource === 'supabase'
                  ? 'Workspace Data (Supabase Cloud)'
                  : dataSource === 'guest'
                  ? 'Guest Preview Workspace (Temporary)'
                  : 'Sample Starter Workspace'}
              </p>
              <p className="text-xs text-[var(--pf-text-secondary)] tabular-nums">
                {projects.length} projects · {tasks.length} tasks · {notes.length} notes{' '}
                {dataSource === 'supabase'
                  ? '(synced to your personal Supabase workspace)'
                  : dataSource === 'guest'
                  ? '(isolated preview data · cleared on exit)'
                  : hasSampleData
                  ? '(includes sample data)'
                  : '(custom workspace)'}
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              {dataSource === 'supabase' && (
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => void refetchWorkspace()}
                  disabled={isFetching}
                >
                  <RefreshCw className={`h-3.5 w-3.5 ${isFetching ? 'animate-spin' : ''}`} />
                  Sync now
                </Button>
              )}
              <Button
                variant="outline"
                size="sm"
                onClick={handleExportWorkspace}
                disabled={projects.length === 0 && tasks.length === 0 && notes.length === 0}
              >
                <Download className="h-3.5 w-3.5" />
                Export JSON
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  restoreSampleData();
                  if (dataSource !== 'supabase') {
                    toast({ title: 'Sample data restored', variant: 'success' });
                  }
                }}
              >
                <RotateCcw className="h-3.5 w-3.5" />
                {dataSource === 'supabase' ? 'Add sample data' : 'Restore sample data'}
              </Button>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setConfirmClearOpen(true)}
                className="text-[var(--ph-error-ink)]"
              >
                <Trash2 className="h-3.5 w-3.5" />
                Clear all data
              </Button>
            </div>
          </div>

          {dataSource === 'supabase' && localMigrationInspection && (
            <div className="border-t border-[var(--pf-border-default)] pt-4 space-y-3">
              <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <p className="flex items-center gap-1.5 text-sm font-medium text-[var(--pf-text-primary)]">
                    <CloudUpload className="h-4 w-4 text-[var(--pf-primary)]" />
                    One-Time Local Browser Import
                  </p>
                  <p className="mt-0.5 text-xs text-[var(--pf-text-secondary)]">
                    Safely copy records from <code className="font-mono text-[11px]">projecthub-workspace-v2</code> into
                    Supabase. A backup is saved first and local data is never deleted automatically.
                  </p>
                </div>
                <Badge
                  variant={
                    localMigrationInspection.ledger?.status === 'completed'
                      ? 'mint'
                      : localMigrationInspection.ledger?.status === 'partial'
                      ? 'peach'
                      : 'neutral'
                  }
                >
                  {localMigrationInspection.ledger?.status === 'completed'
                    ? 'Imported & verified'
                    : localMigrationInspection.ledger?.status === 'partial'
                    ? 'Partial — retry safe'
                    : localMigrationInspection.hasLocalData
                    ? 'Ready to review'
                    : 'No local data'}
                </Badge>
              </div>

              {localMigrationInspection.hasCorruptData ? (
                <div className="rounded-xl border border-[var(--ph-error-border)] bg-[var(--ph-error-soft)] p-3 text-xs text-[var(--ph-error-ink)]">
                  {localMigrationInspection.loadError ?? 'Local workspace snapshot could not be parsed.'}
                </div>
              ) : localMigrationInspection.hasLocalData ? (
                <div className="rounded-xl border border-[var(--pf-border-default)] bg-[var(--pf-bg-secondary)] p-3.5 space-y-3 text-xs">
                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                    <div className="rounded-lg bg-[var(--pf-bg-elevated)] p-2.5 border border-[var(--pf-border-default)]">
                      <p className="font-semibold text-[var(--pf-text-primary)]">Custom user records</p>
                      <p className="mt-0.5 text-[var(--pf-text-secondary)] tabular-nums">
                        {localMigrationInspection.customCounts.projects} projects ·{' '}
                        {localMigrationInspection.customCounts.tasks} tasks ·{' '}
                        {localMigrationInspection.customCounts.subtasks} subtasks ·{' '}
                        {localMigrationInspection.customCounts.notes} notes ·{' '}
                        {localMigrationInspection.customCounts.noteLinks} links ·{' '}
                        {localMigrationInspection.customCounts.activity} activity
                      </p>
                    </div>
                    <div className="rounded-lg bg-[var(--pf-bg-elevated)] p-2.5 border border-[var(--pf-border-default)]">
                      <p className="font-semibold text-[var(--pf-text-primary)]">Sample / demo records</p>
                      <p className="mt-0.5 text-[var(--pf-text-secondary)] tabular-nums">
                        {localMigrationInspection.sampleCounts.projects} projects ·{' '}
                        {localMigrationInspection.sampleCounts.tasks} tasks ·{' '}
                        {localMigrationInspection.sampleCounts.subtasks} subtasks ·{' '}
                        {localMigrationInspection.sampleCounts.notes} notes ·{' '}
                        {localMigrationInspection.sampleCounts.noteLinks} links ·{' '}
                        {localMigrationInspection.sampleCounts.activity} activity
                      </p>
                    </div>
                  </div>

                  {(localMigrationInspection.legacyOnHoldTaskCount > 0 ||
                    localMigrationInspection.skippedAttachmentNamesCount > 0 ||
                    localMigrationInspection.invalidRecordCount > 0 ||
                    localMigrationInspection.invalidLinkCount > 0) && (
                    <ul className="list-disc space-y-1 pl-4 text-[var(--pf-text-secondary)]">
                      {localMigrationInspection.legacyOnHoldTaskCount > 0 && (
                        <li>
                          {localMigrationInspection.legacyOnHoldTaskCount} legacy{' '}
                          <code className="font-mono text-[11px]">on_hold</code> task(s) will map to{' '}
                          <code className="font-mono text-[11px]">backlog</code> with a note preserved in
                          the task description.
                        </li>
                      )}
                      {localMigrationInspection.skippedAttachmentNamesCount > 0 && (
                        <li>
                          {localMigrationInspection.skippedAttachmentNamesCount} filename-only note
                          attachment reference(s) stay preserved in your local backup until file storage
                          is added.
                        </li>
                      )}
                      {(localMigrationInspection.invalidRecordCount > 0 ||
                        localMigrationInspection.invalidLinkCount > 0) && (
                        <li>
                          {localMigrationInspection.invalidRecordCount} invalid record(s) and{' '}
                          {localMigrationInspection.invalidLinkCount} invalid URL(s) will be skipped safely.
                        </li>
                      )}
                    </ul>
                  )}

                  <label className="flex items-center gap-2 text-xs text-[var(--pf-text-primary)] cursor-pointer">
                    <input
                      type="checkbox"
                      checked={includeSampleInImport}
                      onChange={(e) => setIncludeSampleInImport(e.target.checked)}
                      className="h-3.5 w-3.5 rounded border-[var(--pf-border-hover)] accent-[var(--pf-primary)]"
                    />
                    Also include sample/demo starter records (off by default)
                  </label>

                  <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                    <span className="text-[11px] text-[var(--pf-text-muted)]">
                      {localMigrationInspection.hasBackup
                        ? 'Immutable backup saved in browser storage.'
                        : 'A backup will be created automatically before importing.'}
                    </span>
                    <Button
                      type="button"
                      size="sm"
                      variant="primary"
                      disabled={
                        importing ||
                        (localMigrationInspection.totalCustomRecords === 0 && !includeSampleInImport)
                      }
                      onClick={() => void handleRunMigration()}
                    >
                      <CloudUpload className="h-3.5 w-3.5" />
                      {importing
                        ? 'Importing...'
                        : localMigrationInspection.ledger?.status === 'partial'
                        ? 'Retry import'
                        : 'Import to Supabase'}
                    </Button>
                  </div>

                  {lastImportResult && (
                    <div
                      className={`rounded-lg border p-2.5 text-[11px] ${
                        lastImportResult.ok
                          ? 'border-[var(--ph-success-border)] bg-[var(--ph-success-soft)] text-[var(--ph-mint-ink)]'
                          : 'border-[var(--ph-error-border)] bg-[var(--ph-error-soft)] text-[var(--ph-error-ink)]'
                      }`}
                    >
                      <p className="font-semibold">
                        {lastImportResult.ok
                          ? `Verified ${lastImportResult.verifiedCount} record(s) in Supabase.`
                          : lastImportResult.error ?? 'Import did not finish completely.'}
                      </p>
                      {lastImportResult.warnings.length > 0 && (
                        <ul className="mt-1 list-disc space-y-0.5 pl-4 text-[var(--pf-text-secondary)]">
                          {lastImportResult.warnings.slice(0, 5).map((warning, idx) => (
                            <li key={idx}>{warning}</li>
                          ))}
                        </ul>
                      )}
                    </div>
                  )}
                </div>
              ) : (
                <p className="text-xs text-[var(--pf-text-muted)]">
                  No legacy workspace snapshot found in this browser.
                </p>
              )}
            </div>
          )}
        </CardContent>
      </Card>

      <Dialog open={confirmClearOpen} onOpenChange={setConfirmClearOpen}>
        <DialogContent className="max-w-md">
          <DialogTitle>Clear workspace data?</DialogTitle>
          <DialogDescription>
            {dataSource === 'supabase'
              ? 'This removes all projects, tasks, subtasks, notes, and note links in your active Supabase workspace. Append-only activity logs and local browser backups are preserved. Export a JSON backup first if you want a copy.'
              : dataSource === 'guest'
              ? 'This clears your temporary Guest Preview items only. Real saved browser data and Supabase records are completely unaffected.'
              : 'This removes all local projects, tasks, notes, and activity items so you can start from clean empty states. Export a JSON backup first if you want to keep a copy.'}
          </DialogDescription>
          <div className="mt-5 flex items-center justify-end gap-2">
            <Button variant="ghost" size="sm" onClick={() => setConfirmClearOpen(false)}>
              Cancel
            </Button>
            <Button
              variant="destructive"
              size="sm"
              onClick={() => {
                clearWorkspaceData();
                setConfirmClearOpen(false);
                if (dataSource !== 'supabase') {
                  toast({ title: 'Workspace cleared', description: 'Showing clean empty states.' });
                }
              }}
            >
              <Trash2 className="h-3.5 w-3.5" />
              Confirm clear
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
};
