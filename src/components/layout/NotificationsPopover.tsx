import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { BarChart3, Bell, Calendar, CheckCheck, FolderKanban } from 'lucide-react';
import { useAuth } from '../../features/auth/AuthContext';
import { GUEST_READ_REMINDERS_KEY } from '../../features/auth/guestMode';
import { useWorkspace } from '../../features/workspace/WorkspaceContext';
import { formatShortDate, isOverdueISO, isTodayISO, offsetISODate } from '../../lib/date';
import { isTaskDone } from '../../lib/statusMeta';
import { useNotificationPrefs } from '../../lib/notificationPrefs';
import {
  safeReadJson,
  safeReadSessionJson,
  safeWriteJson,
  safeWriteSessionJson,
} from '../../lib/storage';
import { cn } from '../../lib/utils';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuTrigger,
} from '../ui/DropdownMenu';

const READ_STORAGE_KEY = 'projecthub-read-reminders-v1';

interface ReminderItem {
  id: string;
  title: string;
  detail: string;
  timestamp: string;
  path: string;
  kind: 'task' | 'milestone' | 'digest';
}

function isReadMap(candidate: unknown): candidate is Record<string, boolean> {
  return candidate !== null && typeof candidate === 'object' && !Array.isArray(candidate);
}

function readReminderMap(isGuestMode: boolean): Record<string, boolean> {
  const result = isGuestMode
    ? safeReadSessionJson<Record<string, boolean>>(GUEST_READ_REMINDERS_KEY, isReadMap)
    : safeReadJson<Record<string, boolean>>(READ_STORAGE_KEY, isReadMap);
  return result.value ?? {};
}

export const NotificationsPopover: React.FC = () => {
  const { isGuestMode } = useAuth();
  const { tasks, projects, getProjectById } = useWorkspace();
  const { prefs } = useNotificationPrefs();
  const navigate = useNavigate();

  const [readIds, setReadIds] = useState<Record<string, boolean>>(() =>
    readReminderMap(isGuestMode)
  );

  useEffect(() => {
    setReadIds(readReminderMap(isGuestMode));
  }, [isGuestMode]);

  const allDisabled = !prefs.dueReminders && !prefs.milestoneAlerts && !prefs.weeklyDigest;

  const reminders = useMemo<ReminderItem[]>(() => {
    const items: ReminderItem[] = [];
    const soonLimit = offsetISODate(3);

    if (prefs.dueReminders) {
      tasks
        .filter(
          (t) =>
            !isTaskDone(t.status) &&
            (isOverdueISO(t.dueDate) || isTodayISO(t.dueDate) || t.dueDate <= soonLimit)
        )
        .sort((a, b) => a.dueDate.localeCompare(b.dueDate))
        .slice(0, 4)
        .forEach((t) => {
          const projectName = getProjectById(t.projectId)?.name ?? 'Personal';
          const overdue = isOverdueISO(t.dueDate);
          const dueToday = isTodayISO(t.dueDate);
          items.push({
            id: `rem-task-${t.id}-${t.dueDate}`,
            title: t.title,
            detail: `${projectName} · ${
              overdue ? 'Overdue' : dueToday ? 'Due today' : `Due ${formatShortDate(t.dueDate)}`
            }`,
            timestamp: dueToday ? 'Today' : formatShortDate(t.dueDate),
            path: '/tasks',
            kind: 'task',
          });
        });
    }

    if (prefs.milestoneAlerts) {
      projects
        .filter(
          (p) =>
            p.status !== 'completed' &&
            p.status !== 'archived' &&
            p.targetDate <= offsetISODate(7)
        )
        .sort((a, b) => a.targetDate.localeCompare(b.targetDate))
        .slice(0, 2)
        .forEach((p) => {
          items.push({
            id: `rem-proj-${p.id}-${p.targetDate}`,
            title: `${p.name} milestone`,
            detail: `${p.category} · Target ${formatShortDate(p.targetDate)}`,
            timestamp: formatShortDate(p.targetDate),
            path: `/projects/${p.id}`,
            kind: 'milestone',
          });
        });
    }

    if (prefs.weeklyDigest) {
      const completedCount = tasks.filter((t) => isTaskDone(t.status)).length;
      const openCount = tasks.length - completedCount;
      const activeProjects = projects.filter((p) => p.status === 'active').length;
      const todayKey = offsetISODate(0);
      items.push({
        id: `rem-digest-${todayKey}`,
        title: 'Weekly Summary Digest',
        detail: `${completedCount} completed · ${openCount} open tasks · ${activeProjects} active projects`,
        timestamp: 'Weekly',
        path: '/analytics',
        kind: 'digest',
      });
    }

    return items;
  }, [tasks, projects, getProjectById, prefs.dueReminders, prefs.milestoneAlerts, prefs.weeklyDigest]);

  const unreadCount = useMemo(
    () => reminders.filter((item) => !readIds[item.id]).length,
    [reminders, readIds]
  );

  const persistRead = (next: Record<string, boolean>) => {
    setReadIds(next);
    if (isGuestMode) {
      safeWriteSessionJson(GUEST_READ_REMINDERS_KEY, next);
    } else {
      safeWriteJson(READ_STORAGE_KEY, next);
    }
  };

  const markAllRead = () => {
    const next = { ...readIds };
    reminders.forEach((item) => {
      next[item.id] = true;
    });
    persistRead(next);
  };

  const handleSelectReminder = (item: ReminderItem) => {
    persistRead({ ...readIds, [item.id]: true });
    navigate(item.path);
  };

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button
          type="button"
          aria-label={
            unreadCount > 0 ? `Open reminders (${unreadCount} unread)` : 'Open reminders'
          }
          className="relative flex h-9 w-9 items-center justify-center rounded-lg border border-[var(--pf-border-default)] bg-[var(--pf-bg-elevated)] text-[var(--pf-text-secondary)] shadow-[var(--pf-shadow-sm)] transition-colors hover:border-[var(--pf-border-hover)] hover:bg-[var(--pf-bg-hover)] hover:text-[var(--pf-text-primary)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--pf-sidebar-accent-bg)] cursor-pointer"
        >
          <Bell className="h-4 w-4" />
          {unreadCount > 0 && (
            <span
              aria-hidden="true"
              className="absolute -right-1 -top-1 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-[var(--pf-sidebar-accent-bg)] px-1 font-mono text-[10px] font-bold text-white ring-2 ring-[var(--pf-bg-page)] tabular-nums"
            >
              {unreadCount}
            </span>
          )}
        </button>
      </DropdownMenuTrigger>

      <DropdownMenuContent align="end" sideOffset={8} className="w-80 rounded-xl p-2">
        <div className="flex items-center justify-between border-b border-[var(--pf-border-default)] px-2.5 py-2">
          <span className="font-display text-xs font-semibold">Workspace Reminders</span>
          {unreadCount > 0 && (
            <button
              type="button"
              onClick={markAllRead}
              className="flex items-center gap-1 text-[11px] font-medium text-[var(--pf-sidebar-accent-text)] hover:underline cursor-pointer"
            >
              <CheckCheck className="h-3 w-3" />
              Mark all read
            </button>
          )}
        </div>

        <div className="mt-1 max-h-72 space-y-1 overflow-y-auto">
          {reminders.length === 0 ? (
            <div className="px-2.5 py-6 text-center text-xs text-[var(--pf-text-muted)]">
              {allDisabled
                ? 'All reminder categories are turned off in Settings.'
                : 'No overdue or upcoming deadlines right now.'}
            </div>
          ) : (
            reminders.map((item) => {
              const isRead = Boolean(readIds[item.id]);
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleSelectReminder(item)}
                  className={cn(
                    'flex w-full items-start gap-2.5 rounded-lg px-2.5 py-2 text-left transition-colors hover:bg-[var(--pf-bg-hover)] cursor-pointer',
                    !isRead && 'bg-[var(--pf-sidebar-accent-bg-soft)]/50'
                  )}
                >
                  <span
                    className={cn(
                      'mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-md',
                      item.kind === 'milestone'
                        ? 'bg-[var(--ph-mint-soft)] text-[var(--ph-mint-ink)]'
                        : item.kind === 'digest'
                        ? 'bg-[var(--ph-sky-soft)] text-[var(--ph-sky-ink)]'
                        : 'bg-[var(--pf-bg-selected)] text-[var(--pf-text-primary)]'
                    )}
                  >
                    {item.kind === 'milestone' ? (
                      <FolderKanban className="h-3.5 w-3.5" />
                    ) : item.kind === 'digest' ? (
                      <BarChart3 className="h-3.5 w-3.5" />
                    ) : (
                      <Calendar className="h-3.5 w-3.5" />
                    )}
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className="truncate text-xs font-medium text-[var(--pf-text-primary)]">
                        {item.title}
                      </span>
                      <span className="shrink-0 font-mono text-[10px] text-[var(--pf-text-muted)] tabular-nums">
                        {item.timestamp}
                      </span>
                    </div>
                    <p className="mt-0.5 truncate text-[11px] text-[var(--pf-text-secondary)]">
                      {item.detail}
                    </p>
                  </div>
                </button>
              );
            })
          )}
        </div>

        <div className="mt-1 flex items-center justify-between border-t border-[var(--pf-border-default)] px-2.5 pt-2 pb-1 text-[10px] text-[var(--pf-text-muted)]">
          <span>Synced to Settings reminder preferences</span>
          <button
            type="button"
            onClick={() => navigate('/settings')}
            className="font-medium text-[var(--pf-sidebar-accent-text)] hover:underline cursor-pointer"
          >
            Manage
          </button>
        </div>
      </DropdownMenuContent>
    </DropdownMenu>
  );
};
