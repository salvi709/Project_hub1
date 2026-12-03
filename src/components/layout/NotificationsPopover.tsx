import React, { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Bell, Calendar, CheckCheck, FolderKanban } from 'lucide-react';
import { useWorkspace } from '../../features/workspace/WorkspaceContext';
import { formatShortDate, isOverdueISO, isTodayISO, offsetISODate } from '../../lib/date';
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
  kind: 'task' | 'milestone';
}

export const NotificationsPopover: React.FC = () => {
  const { tasks, projects, getProjectById } = useWorkspace();
  const navigate = useNavigate();

  const [readIds, setReadIds] = useState<Record<string, boolean>>(() => {
    try {
      const saved = window.localStorage.getItem(READ_STORAGE_KEY);
      return saved ? (JSON.parse(saved) as Record<string, boolean>) : {};
    } catch {
      return {};
    }
  });

  const reminders = useMemo<ReminderItem[]>(() => {
    const items: ReminderItem[] = [];
    const soonLimit = offsetISODate(3);

    tasks
      .filter(
        (t) =>
          t.status !== 'completed' &&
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

    return items;
  }, [tasks, projects, getProjectById]);

  const unreadCount = useMemo(
    () => reminders.filter((item) => !readIds[item.id]).length,
    [reminders, readIds]
  );

  const persistRead = (next: Record<string, boolean>) => {
    setReadIds(next);
    try {
      window.localStorage.setItem(READ_STORAGE_KEY, JSON.stringify(next));
    } catch {
      // ignore storage errors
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
          className="relative flex h-9 w-9 items-center justify-center rounded-lg border border-[var(--ph-border)] bg-[var(--ph-bg-card)] text-[var(--ph-text-secondary)] shadow-[var(--ph-shadow-sm)] transition-colors hover:border-[var(--ph-border-hover)] hover:bg-[var(--ph-bg-hover)] hover:text-[var(--ph-text-primary)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ph-accent)] cursor-pointer"
        >
          <Bell className="h-4 w-4" />
          {unreadCount > 0 && (
            <span
              aria-hidden="true"
              className="absolute -right-1 -top-1 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-[var(--ph-accent)] px-1 font-mono text-[10px] font-bold text-white ring-2 ring-[var(--ph-bg-primary)] tabular-nums"
            >
              {unreadCount}
            </span>
          )}
        </button>
      </DropdownMenuTrigger>

      <DropdownMenuContent align="end" sideOffset={8} className="w-80 rounded-xl p-2">
        <div className="flex items-center justify-between border-b border-[var(--ph-border)] px-2.5 py-2">
          <span className="font-display text-xs font-semibold">Workspace Reminders</span>
          {unreadCount > 0 && (
            <button
              type="button"
              onClick={markAllRead}
              className="flex items-center gap-1 text-[11px] font-medium text-[var(--ph-accent-text)] hover:underline cursor-pointer"
            >
              <CheckCheck className="h-3 w-3" />
              Mark all read
            </button>
          )}
        </div>

        <div className="mt-1 max-h-72 space-y-1 overflow-y-auto">
          {reminders.length === 0 ? (
            <div className="px-2.5 py-6 text-center text-xs text-[var(--ph-text-muted)]">
              No overdue or upcoming deadlines right now.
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
                    'flex w-full items-start gap-2.5 rounded-lg px-2.5 py-2 text-left transition-colors hover:bg-[var(--ph-bg-hover)] cursor-pointer',
                    !isRead && 'bg-[var(--ph-accent-soft)]/50'
                  )}
                >
                  <span
                    className={cn(
                      'mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-md',
                      item.kind === 'milestone'
                        ? 'bg-[var(--ph-mint-soft)] text-[var(--ph-mint-ink)]'
                        : 'bg-[var(--ph-lavender-soft)] text-[var(--ph-lavender-ink)]'
                    )}
                  >
                    {item.kind === 'milestone' ? (
                      <FolderKanban className="h-3.5 w-3.5" />
                    ) : (
                      <Calendar className="h-3.5 w-3.5" />
                    )}
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className="truncate text-xs font-medium text-[var(--ph-text-primary)]">
                        {item.title}
                      </span>
                      <span className="shrink-0 font-mono text-[10px] text-[var(--ph-text-muted)] tabular-nums">
                        {item.timestamp}
                      </span>
                    </div>
                    <p className="mt-0.5 truncate text-[11px] text-[var(--ph-text-secondary)]">
                      {item.detail}
                    </p>
                  </div>
                </button>
              );
            })
          )}
        </div>

        <div className="mt-1 border-t border-[var(--ph-border)] px-2.5 pt-2 pb-1 text-[10px] text-[var(--ph-text-muted)]">
          Synced to live tasks &amp; upcoming project milestones
        </div>
      </DropdownMenuContent>
    </DropdownMenu>
  );
};
