import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Bell,
  CheckCircle2,
  CloudUpload,
  Database,
  Download,
  Github,
  LogOut,
  RefreshCw,
  RotateCcw,
  ShieldAlert,
  Smartphone,
  Trash2,
  User,
} from 'lucide-react';
import { env } from '../lib/env';
import { toISODate } from '../lib/date';
import { type NotificationPrefs, useNotificationPrefs } from '../lib/notificationPrefs';
import type { LocalMigrationResult } from '../services/localMigrationService';
import { profileService } from '../services/profileService';
import { useAuth } from '../features/auth/AuthContext';
import { useWorkspace } from '../features/workspace/WorkspaceContext';
import { useOnlineStatus } from '../hooks/useOnlineStatus';
import { PWAInstallButton } from '../components/layout/PWAInstallButton';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../components/ui/Card';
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
    displayName,
    displayEmail,
    refreshProfile,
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
    link.download = `projecthub-workspace-${toISODate(new Date())}.json`;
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
      <div className="border-b border-[var(--ph-border)] pb-5">
        <h2 className="font-display text-2xl font-bold tracking-tight text-[var(--ph-text-primary)]">
          Settings
        </h2>
        <p className="mt-1 text-sm text-[var(--ph-text-secondary)]">
          Manage your profile, account status, GitHub integration, notifications, and workspace preferences.
        </p>
      </div>

      {/* 1. Profile Settings */}
      <Card>
        <CardHeader className="border-b border-[var(--ph-border)] pb-4">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-[var(--ph-lavender-soft)] text-[var(--ph-lavender-ink)]">
              <User className="h-4 w-4" />
            </div>
            <div>
              <CardTitle>Profile Settings</CardTitle>
              <CardDescription>
                Identity synced to <code className="font-mono text-[11px]">public.profiles</code> when authenticated.
              </CardDescription>
            </div>
          </div>
        </CardHeader>
        <CardContent className="pt-5">
          <form onSubmit={handleSaveProfile} className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <label htmlFor="profile-name" className="text-xs font-medium text-[var(--ph-text-secondary)]">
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
              <label htmlFor="profile-role" className="text-xs font-medium text-[var(--ph-text-secondary)]">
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
              <span className="text-xs text-[var(--ph-text-muted)]">
                {isSupabaseConfigured && user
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
        <CardHeader className="border-b border-[var(--ph-border)] pb-4">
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
          {isSupabaseConfigured ? (
            <div className="flex items-start gap-2.5 rounded-xl bg-[var(--ph-mint-soft)] p-3.5 text-xs text-[var(--ph-mint-ink)]">
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
              <div>
                <p className="font-semibold">Supabase configured</p>
                <p className="mt-0.5 text-[var(--ph-text-secondary)]">
                  Active account: {displayName} ({displayEmail || 'no active session'})
                </p>
              </div>
            </div>
          ) : (
            <div className="flex items-start gap-2.5 rounded-xl bg-[var(--ph-warning-soft)] p-3.5 text-xs text-[var(--ph-text-secondary)]">
              <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-[#9B6218]" />
              <div className="space-y-1">
                <p className="font-semibold text-[#9B6218]">
                  Supabase Not Configured (Local Preview Mode)
                </p>
                <p>{env.validationIssues.join(' ')}</p>
              </div>
            </div>
          )}

          <div className="flex items-center justify-between pt-1">
            <span className="text-xs text-[var(--ph-text-secondary)]">
              {isPreviewMode ? 'Exploring local preview workspace' : `Signed in as ${displayEmail}`}
            </span>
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
          </div>
        </CardContent>
      </Card>

      {/* 3. GitHub Settings */}
      <Card>
        <CardHeader className="border-b border-[var(--ph-border)] pb-4">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-[var(--ph-peach-soft)] text-[var(--ph-peach-ink)]">
              <Github className="h-4 w-4" />
            </div>
            <div>
              <CardTitle>GitHub Settings</CardTitle>
              <CardDescription>OAuth identity and repository linking status</CardDescription>
            </div>
          </div>
          <Badge variant={isGitHubConnected ? 'mint' : 'neutral'}>
            {isGitHubConnected ? `Connected · @${githubUsername ?? 'github'}` : 'Not connected'}
          </Badge>
        </CardHeader>
        <CardContent className="flex flex-col gap-3 pt-5 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-xs text-[var(--ph-text-secondary)]">
            {isGitHubConnected
              ? 'GitHub provider linked to your Supabase user session.'
              : 'Connect GitHub via Supabase OAuth from the GitHub page or Sign In screen.'}
          </p>
          <Button variant="outline" size="sm" onClick={() => navigate('/github')}>
            <Github className="h-3.5 w-3.5" />
            Open GitHub view
          </Button>
        </CardContent>
      </Card>

      {/* 4. Notification Settings */}
      <Card>
        <CardHeader className="border-b border-[var(--ph-border)] pb-4">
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
        <CardContent className="divide-y divide-[var(--ph-border)] pt-2">
          <div className="flex items-center justify-between gap-4 py-3.5">
            <div>
              <p className="text-sm font-medium text-[var(--ph-text-primary)]">
                Tasks due today reminders
              </p>
              <p className="text-xs text-[var(--ph-text-secondary)]">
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
              <p className="text-sm font-medium text-[var(--ph-text-primary)]">
                Project milestone alerts
              </p>
              <p className="text-xs text-[var(--ph-text-secondary)]">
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
              <p className="text-sm font-medium text-[var(--ph-text-primary)]">
                Weekly summary digest
              </p>
              <p className="text-xs text-[var(--ph-text-secondary)]">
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
        <CardHeader className="border-b border-[var(--ph-border)] pb-4">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-[var(--ph-lavender-soft)] text-[var(--ph-lavender-ink)]">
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
              <p className="text-sm font-medium text-[var(--ph-text-primary)]">
                Installable Web App (PWA)
              </p>
              <p className="text-xs text-[var(--ph-text-secondary)]">
                Network status:{' '}
                <span className={isOnline ? 'font-medium text-[var(--ph-mint-ink)]' : 'font-medium text-[#9B6218]'}>
                  {isOnline ? 'Online' : 'Offline (shell cached)'}
                </span>
              </p>
            </div>
            <PWAInstallButton />
          </div>

          <div className="border-t border-[var(--ph-border)] pt-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="text-sm font-medium text-[var(--ph-text-primary)]">
                {dataSource === 'supabase' ? 'Workspace Data (Supabase Cloud)' : 'Sample Starter Workspace'}
              </p>
              <p className="text-xs text-[var(--ph-text-secondary)] tabular-nums">
                {projects.length} projects · {tasks.length} tasks · {notes.length} notes{' '}
                {dataSource === 'supabase'
                  ? '(synced to your personal Supabase workspace)'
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
                className="text-[#B53D3D]"
              >
                <Trash2 className="h-3.5 w-3.5" />
                Clear all data
              </Button>
            </div>
          </div>

          {dataSource === 'supabase' && localMigrationInspection && (
            <div className="border-t border-[var(--ph-border)] pt-4 space-y-3">
              <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <p className="flex items-center gap-1.5 text-sm font-medium text-[var(--ph-text-primary)]">
                    <CloudUpload className="h-4 w-4 text-[var(--ph-accent)]" />
                    One-Time Local Browser Import
                  </p>
                  <p className="mt-0.5 text-xs text-[var(--ph-text-secondary)]">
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
                <div className="rounded-xl border border-[#F0B4B4] bg-[var(--ph-error-soft)] p-3 text-xs text-[#B53D3D]">
                  {localMigrationInspection.loadError ?? 'Local workspace snapshot could not be parsed.'}
                </div>
              ) : localMigrationInspection.hasLocalData ? (
                <div className="rounded-xl border border-[var(--ph-border)] bg-[var(--ph-bg-secondary)] p-3.5 space-y-3 text-xs">
                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                    <div className="rounded-lg bg-white p-2.5 border border-[var(--ph-border)]">
                      <p className="font-semibold text-[var(--ph-text-primary)]">Custom user records</p>
                      <p className="mt-0.5 text-[var(--ph-text-secondary)] tabular-nums">
                        {localMigrationInspection.customCounts.projects} projects ·{' '}
                        {localMigrationInspection.customCounts.tasks} tasks ·{' '}
                        {localMigrationInspection.customCounts.subtasks} subtasks ·{' '}
                        {localMigrationInspection.customCounts.notes} notes ·{' '}
                        {localMigrationInspection.customCounts.noteLinks} links ·{' '}
                        {localMigrationInspection.customCounts.activity} activity
                      </p>
                    </div>
                    <div className="rounded-lg bg-white p-2.5 border border-[var(--ph-border)]">
                      <p className="font-semibold text-[var(--ph-text-primary)]">Sample / demo records</p>
                      <p className="mt-0.5 text-[var(--ph-text-secondary)] tabular-nums">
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
                    <ul className="list-disc space-y-1 pl-4 text-[var(--ph-text-secondary)]">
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

                  <label className="flex items-center gap-2 text-xs text-[var(--ph-text-primary)] cursor-pointer">
                    <input
                      type="checkbox"
                      checked={includeSampleInImport}
                      onChange={(e) => setIncludeSampleInImport(e.target.checked)}
                      className="h-3.5 w-3.5 rounded border-[var(--ph-border-hover)] accent-[var(--ph-accent)]"
                    />
                    Also include sample/demo starter records (off by default)
                  </label>

                  <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                    <span className="text-[11px] text-[var(--ph-text-muted)]">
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
                          ? 'border-[#B8E6CF] bg-[var(--ph-success-soft)] text-[var(--ph-mint-ink)]'
                          : 'border-[#F0B4B4] bg-[var(--ph-error-soft)] text-[#B53D3D]'
                      }`}
                    >
                      <p className="font-semibold">
                        {lastImportResult.ok
                          ? `Verified ${lastImportResult.verifiedCount} record(s) in Supabase.`
                          : lastImportResult.error ?? 'Import did not finish completely.'}
                      </p>
                      {lastImportResult.warnings.length > 0 && (
                        <ul className="mt-1 list-disc space-y-0.5 pl-4 text-[var(--ph-text-secondary)]">
                          {lastImportResult.warnings.slice(0, 5).map((warning, idx) => (
                            <li key={idx}>{warning}</li>
                          ))}
                        </ul>
                      )}
                    </div>
                  )}
                </div>
              ) : (
                <p className="text-xs text-[var(--ph-text-muted)]">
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
              : 'This removes all local projects, tasks, notes, and activity items so you can start from clean empty states. Export a JSON backup first if you want to keep a copy.'}
          </DialogDescription>
          <div className="mt-5 flex items-center justify-end gap-2">
            <Button variant="ghost" size="sm" onClick={() => setConfirmClearOpen(false)}>
              Cancel
            </Button>
            <Button
              variant="outline"
              size="sm"
              className="border-[#E47777] bg-[var(--ph-error-soft)] text-[#B53D3D] hover:bg-[#FADADA]"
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
