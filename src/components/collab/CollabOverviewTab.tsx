import React, { useMemo } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  Calendar,
  CheckCircle2,
  Clock,
  FileText,
  Hash,
  MessageSquare,
  Users,
} from 'lucide-react';
import { formatShortDate, isOverdueISO, isTodayISO } from '../../lib/date';
import { isTaskDone, PRIORITY_META, TASK_STATUS_META } from '../../lib/statusMeta';
import type { WorkspaceProject } from '../../types/domain';
import {
  COLLAB_ROLE_META,
  type CollabSection,
  type CollabWorkspaceData,
} from '../../features/collab/types';
import { Badge } from '../ui/Badge';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../ui/Card';
import { CollabAvatar, CollabAvatarGroup } from './CollabAvatar';

interface CollabOverviewTabProps {
  project: WorkspaceProject;
  data: CollabWorkspaceData;
  onNavigateSection: (section: CollabSection) => void;
}

export const CollabOverviewTab: React.FC<CollabOverviewTabProps> = ({
  project,
  data,
  onNavigateSection,
}) => {
  const membersById = useMemo(
    () => new Map(data.members.map((m) => [m.id, m])),
    [data.members]
  );

  const stats = useMemo(() => {
    const totalTasks = data.tasks.length;
    const completed = data.tasks.filter((t) => isTaskDone(t.status)).length;
    const pending = totalTasks - completed;
    const overdue = data.tasks.filter(
      (t) => !isTaskDone(t.status) && isOverdueISO(t.dueDate)
    ).length;
    const inProgress = data.tasks.filter((t) => t.status === 'in_progress').length;
    const inReview = data.tasks.filter((t) => t.status === 'review').length;
    const progress =
      totalTasks === 0
        ? project.status === 'completed'
          ? 100
          : 0
        : Math.round((completed / totalTasks) * 100);
    return {
      totalTasks,
      completed,
      pending,
      overdue,
      inProgress,
      inReview,
      progress,
    };
  }, [data.tasks, project.status]);

  const upcomingDeadlines = useMemo(
    () =>
      data.tasks
        .filter((t) => !isTaskDone(t.status))
        .slice()
        .sort((a, b) => a.dueDate.localeCompare(b.dueDate))
        .slice(0, 4),
    [data.tasks]
  );

  const recentDiscussions = useMemo(() => data.messages.slice(0, 3), [data.messages]);
  const recentFiles = useMemo(
    () =>
      data.files
        .slice()
        .sort((a, b) => b.uploadedAt.localeCompare(a.uploadedAt))
        .slice(0, 4),
    [data.files]
  );

  const channelMap = useMemo(
    () => new Map(data.channels.map((c) => [c.id, c])),
    [data.channels]
  );

  const donutRadius = 42;
  const donutCircumference = 2 * Math.PI * donutRadius;
  const donutOffset = donutCircumference * (1 - stats.progress / 100);

  return (
    <div className="space-y-6">
      {/* KPI Summary Row */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <button
          type="button"
          onClick={() => onNavigateSection('members')}
          className="flex items-center gap-3 rounded-xl border border-[var(--pf-border-default)] bg-white p-4 text-left shadow-[var(--pf-shadow-sm)] transition-all hover:border-[var(--pf-border-hover)] hover:-translate-y-0.5 cursor-pointer"
        >
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[var(--ph-sky-soft)] text-[var(--ph-sky-ink)]">
            <Users className="h-5 w-5" />
          </span>
          <div className="min-w-0">
            <p className="text-xs font-medium text-[var(--pf-text-secondary)]">Members</p>
            <p className="font-display text-xl font-bold text-[var(--pf-text-primary)] tabular-nums">
              {data.members.length}
            </p>
          </div>
        </button>

        <button
          type="button"
          onClick={() => onNavigateSection('tasks')}
          className="flex items-center gap-3 rounded-xl border border-[var(--pf-border-default)] bg-white p-4 text-left shadow-[var(--pf-shadow-sm)] transition-all hover:border-[var(--pf-border-hover)] hover:-translate-y-0.5 cursor-pointer"
        >
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[var(--ph-mint-soft)] text-[var(--ph-mint-ink)]">
            <CheckCircle2 className="h-5 w-5" />
          </span>
          <div className="min-w-0">
            <p className="text-xs font-medium text-[var(--pf-text-secondary)]">Completed</p>
            <p className="font-display text-xl font-bold text-[var(--pf-text-primary)] tabular-nums">
              {stats.completed}
            </p>
          </div>
        </button>

        <button
          type="button"
          onClick={() => onNavigateSection('tasks')}
          className="flex items-center gap-3 rounded-xl border border-[var(--pf-border-default)] bg-white p-4 text-left shadow-[var(--pf-shadow-sm)] transition-all hover:border-[var(--pf-border-hover)] hover:-translate-y-0.5 cursor-pointer"
        >
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[var(--pf-bg-selected)] text-[var(--pf-text-primary)]">
            <Clock className="h-5 w-5" />
          </span>
          <div className="min-w-0">
            <p className="text-xs font-medium text-[var(--pf-text-secondary)]">Pending</p>
            <p className="font-display text-xl font-bold text-[var(--pf-text-primary)] tabular-nums">
              {stats.pending}
            </p>
          </div>
        </button>

        <button
          type="button"
          onClick={() => onNavigateSection('tasks')}
          className="flex items-center gap-3 rounded-xl border border-[var(--pf-border-default)] bg-white p-4 text-left shadow-[var(--pf-shadow-sm)] transition-all hover:border-[var(--pf-border-hover)] hover:-translate-y-0.5 cursor-pointer"
        >
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[var(--ph-peach-soft)] text-[var(--ph-peach-ink)]">
            <AlertTriangle className="h-5 w-5" />
          </span>
          <div className="min-w-0">
            <p className="text-xs font-medium text-[var(--pf-text-secondary)]">Overdue</p>
            <p className="font-display text-xl font-bold text-[var(--pf-text-primary)] tabular-nums">
              {stats.overdue}
            </p>
          </div>
        </button>
      </div>

      {/* Main 3-Column Bento Dashboard */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        {/* Left Column: Progress Ring + Team Roster */}
        <div className="space-y-5 lg:col-span-4">
          <Card>
            <CardHeader className="border-b border-[var(--pf-border-default)] pb-3">
              <div>
                <CardTitle>Progress</CardTitle>
                <CardDescription>Task completion</CardDescription>
              </div>
            </CardHeader>
            <CardContent className="pt-5">
              <div className="flex items-center gap-5">
                <div className="relative flex h-28 w-28 shrink-0 items-center justify-center">
                  <svg className="h-28 w-28 -rotate-90" viewBox="0 0 100 100" aria-hidden="true">
                    <circle
                      cx="50"
                      cy="50"
                      r={donutRadius}
                      fill="none"
                      stroke="#F5F5F5"
                      strokeWidth="10"
                    />
                    <circle
                      cx="50"
                      cy="50"
                      r={donutRadius}
                      fill="none"
                      stroke="#111111"
                      strokeWidth="10"
                      strokeLinecap="round"
                      strokeDasharray={donutCircumference}
                      strokeDashoffset={donutOffset}
                      className="transition-all duration-500"
                    />
                  </svg>
                  <div className="absolute inset-0 flex flex-col items-center justify-center">
                    <span className="font-display text-2xl font-bold text-[var(--pf-text-primary)] tabular-nums">
                      {stats.progress}%
                    </span>
                    <span className="text-[10px] font-medium text-[var(--pf-text-muted)]">
                      Complete
                    </span>
                  </div>
                </div>

                <div className="flex-1 space-y-2.5 text-xs">
                  <div className="flex items-center justify-between">
                    <span className="text-[var(--pf-text-secondary)]">In Progress</span>
                    <span className="font-mono font-semibold text-[var(--pf-text-primary)] tabular-nums">
                      {stats.inProgress}
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-[var(--pf-text-secondary)]">In Review</span>
                    <span className="font-mono font-semibold text-[var(--pf-text-primary)] tabular-nums">
                      {stats.inReview}
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-[var(--pf-text-secondary)]">Completed</span>
                    <span className="font-mono font-semibold text-[var(--ph-mint-ink)] tabular-nums">
                      {stats.completed}
                    </span>
                  </div>
                  <div className="flex items-center justify-between border-t border-[var(--pf-border-default)] pt-2">
                    <span className="font-medium text-[var(--pf-text-primary)]">Total</span>
                    <span className="font-mono font-bold text-[var(--pf-text-primary)] tabular-nums">
                      {stats.totalTasks}
                    </span>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="border-b border-[var(--pf-border-default)] pb-3">
              <div>
                <CardTitle>Team Roster</CardTitle>
                <CardDescription>
                  {data.members.filter((m) => m.status === 'online').length} online now
                </CardDescription>
              </div>
              <button
                type="button"
                onClick={() => onNavigateSection('members')}
                className="inline-flex items-center gap-1 text-xs font-medium text-[var(--pf-sidebar-accent-text)] hover:underline cursor-pointer"
              >
                <span>View all</span>
                <ArrowRight className="h-3 w-3" />
              </button>
            </CardHeader>
            <CardContent className="divide-y divide-[var(--pf-border-default)] pt-1">
              {data.members.slice(0, 5).map((member) => {
                const roleMeta = COLLAB_ROLE_META[member.role];
                return (
                  <div
                    key={member.id}
                    className="flex items-center justify-between gap-2.5 py-2.5"
                  >
                    <div className="flex min-w-0 items-center gap-2.5">
                      <CollabAvatar member={member} size="sm" showStatus />
                      <div className="min-w-0">
                        <p className="truncate text-xs font-semibold text-[var(--pf-text-primary)]">
                          {member.name}
                        </p>
                        <p className="truncate text-[11px] text-[var(--pf-text-muted)]">
                          {member.title}
                        </p>
                      </div>
                    </div>
                    <span
                      className="shrink-0 rounded-md px-2 py-0.5 text-[10px] font-semibold"
                      style={{ backgroundColor: roleMeta.bg, color: roleMeta.ink }}
                    >
                      {roleMeta.shortLabel}
                    </span>
                  </div>
                );
              })}
            </CardContent>
          </Card>
        </div>

        {/* Center Column: Upcoming Deadlines + Recent Discussions */}
        <div className="space-y-5 lg:col-span-4">
          <Card>
            <CardHeader className="border-b border-[var(--pf-border-default)] pb-3">
              <div>
                <CardTitle>Upcoming Deadlines</CardTitle>
                <CardDescription>Next due tasks</CardDescription>
              </div>
              <button
                type="button"
                onClick={() => onNavigateSection('tasks')}
                className="inline-flex items-center gap-1 text-xs font-medium text-[var(--pf-sidebar-accent-text)] hover:underline cursor-pointer"
              >
                <span>Tasks</span>
                <ArrowRight className="h-3 w-3" />
              </button>
            </CardHeader>
            <CardContent className="space-y-2.5 pt-4">
              {upcomingDeadlines.length === 0 ? (
                <p className="py-6 text-center text-xs text-[var(--pf-text-muted)]">
                  No open task deadlines right now.
                </p>
              ) : (
                upcomingDeadlines.map((task) => {
                  const overdue = isOverdueISO(task.dueDate);
                  const dueToday = isTodayISO(task.dueDate);
                  const assignees = task.assigneeIds
                    .map((id) => membersById.get(id))
                    .filter((m): m is NonNullable<typeof m> => Boolean(m));
                  const priorityMeta = PRIORITY_META[task.priority];

                  return (
                    <button
                      key={task.id}
                      type="button"
                      onClick={() => onNavigateSection('tasks')}
                      className="w-full rounded-xl border border-[var(--pf-border-default)] bg-[var(--ph-bg-subtle)] p-3 text-left transition-colors hover:border-[var(--pf-border-hover)] hover:bg-[var(--pf-bg-hover)] cursor-pointer"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <p className="line-clamp-1 text-xs font-semibold text-[var(--pf-text-primary)]">
                          {task.title}
                        </p>
                        <Badge variant={priorityMeta.variant}>{priorityMeta.label}</Badge>
                      </div>
                      <div className="mt-2.5 flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <CollabAvatarGroup members={assignees} max={3} size="xs" />
                          <span className="text-[10px] text-[var(--pf-text-muted)]">
                            {TASK_STATUS_META[task.status].label}
                          </span>
                        </div>
                        <span
                          className={`inline-flex items-center gap-1 font-mono text-[11px] tabular-nums ${
                            overdue
                              ? 'font-semibold text-[var(--ph-error-ink)]'
                              : dueToday
                              ? 'font-semibold text-[var(--pf-text-primary)]'
                              : 'text-[var(--pf-text-secondary)]'
                          }`}
                        >
                          <Calendar className="h-3 w-3" />
                          {overdue
                            ? `Overdue · ${formatShortDate(task.dueDate)}`
                            : dueToday
                            ? 'Today'
                            : formatShortDate(task.dueDate)}
                        </span>
                      </div>
                    </button>
                  );
                })
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="border-b border-[var(--pf-border-default)] pb-3">
              <div>
                <CardTitle>Recent Discussions</CardTitle>
                <CardDescription>Latest messages</CardDescription>
              </div>
              <button
                type="button"
                onClick={() => onNavigateSection('discussions')}
                className="inline-flex items-center gap-1 text-xs font-medium text-[var(--pf-sidebar-accent-text)] hover:underline cursor-pointer"
              >
                <span>Open chat</span>
                <ArrowRight className="h-3 w-3" />
              </button>
            </CardHeader>
            <CardContent className="space-y-3 pt-4">
              {recentDiscussions.length === 0 ? (
                <p className="py-6 text-center text-xs text-[var(--pf-text-muted)]">
                  No discussions posted yet.
                </p>
              ) : (
                recentDiscussions.map((msg) => {
                  const author = membersById.get(msg.memberId);
                  const channel = channelMap.get(msg.channelId);
                  return (
                    <button
                      key={msg.id}
                      type="button"
                      onClick={() => onNavigateSection('discussions')}
                      className="flex w-full items-start gap-2.5 rounded-xl border border-[var(--pf-border-default)] p-3 text-left transition-colors hover:border-[var(--pf-border-hover)] hover:bg-[var(--ph-bg-subtle)] cursor-pointer"
                    >
                      {author && <CollabAvatar member={author} size="sm" />}
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-2">
                          <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[var(--pf-text-primary)]">
                            <Hash className="h-3 w-3" />
                            {channel?.name ?? 'general'}
                          </span>
                          <span className="text-[10px] text-[var(--pf-text-muted)]">
                            {msg.timestamp}
                          </span>
                        </div>
                        <p className="mt-1 line-clamp-2 text-xs text-[var(--pf-text-secondary)]">
                          <span className="font-semibold text-[var(--pf-text-primary)]">
                            {author?.name.split(' ')[0] ?? 'Member'}:
                          </span>{' '}
                          {msg.content}
                        </p>
                      </div>
                    </button>
                  );
                })
              )}
            </CardContent>
          </Card>
        </div>

        {/* Right Column: Recent Files + Activity Timeline */}
        <div className="space-y-5 lg:col-span-4">
          <Card>
            <CardHeader className="border-b border-[var(--pf-border-default)] pb-3">
              <div>
                <CardTitle>Recent Files</CardTitle>
                <CardDescription>Shared documents</CardDescription>
              </div>
              <button
                type="button"
                onClick={() => onNavigateSection('files')}
                className="inline-flex items-center gap-1 text-xs font-medium text-[var(--pf-sidebar-accent-text)] hover:underline cursor-pointer"
              >
                <span>Files</span>
                <ArrowRight className="h-3 w-3" />
              </button>
            </CardHeader>
            <CardContent className="divide-y divide-[var(--pf-border-default)] pt-1">
              {recentFiles.length === 0 ? (
                <p className="py-6 text-center text-xs text-[var(--pf-text-muted)]">
                  No files uploaded yet.
                </p>
              ) : (
                recentFiles.map((file) => {
                  const uploader = membersById.get(file.uploadedById);
                  return (
                    <button
                      key={file.id}
                      type="button"
                      onClick={() => onNavigateSection('files')}
                      className="flex w-full items-center justify-between gap-3 py-2.5 text-left transition-colors hover:bg-[var(--ph-bg-subtle)] cursor-pointer"
                    >
                      <div className="flex min-w-0 items-center gap-2.5">
                        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[var(--pf-bg-selected)] text-[var(--pf-text-primary)]">
                          <FileText className="h-4 w-4" />
                        </span>
                        <div className="min-w-0">
                          <p className="truncate text-xs font-semibold text-[var(--pf-text-primary)]">
                            {file.name}
                          </p>
                          <p className="truncate text-[10px] text-[var(--pf-text-muted)]">
                            {file.folder} · {uploader?.name.split(' ')[0] ?? 'Member'}
                          </p>
                        </div>
                      </div>
                      <span className="shrink-0 font-mono text-[10px] text-[var(--pf-text-muted)] tabular-nums">
                        {file.sizeLabel}
                      </span>
                    </button>
                  );
                })
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="border-b border-[var(--pf-border-default)] pb-3">
              <div>
                <CardTitle>Team Activity</CardTitle>
                <CardDescription>Recent workspace events</CardDescription>
              </div>
              <button
                type="button"
                onClick={() => onNavigateSection('activity')}
                className="inline-flex items-center gap-1 text-xs font-medium text-[var(--pf-sidebar-accent-text)] hover:underline cursor-pointer"
              >
                <span>Timeline</span>
                <ArrowRight className="h-3 w-3" />
              </button>
            </CardHeader>
            <CardContent className="pt-4">
              {data.activity.length === 0 ? (
                <p className="py-6 text-center text-xs text-[var(--pf-text-muted)]">
                  No activity recorded yet.
                </p>
              ) : (
                <ol className="relative space-y-4 border-l border-[var(--pf-border-default)] pl-4">
                  {data.activity.slice(0, 5).map((ev) => (
                    <li key={ev.id} className="relative">
                      <span className="absolute -left-[21px] top-1 flex h-2.5 w-2.5 rounded-full border-2 border-white bg-[var(--pf-sidebar-accent-bg)]" />
                      <p className="text-xs leading-snug text-[var(--pf-text-secondary)]">
                        <span className="font-semibold text-[var(--pf-text-primary)]">
                          {ev.actorName}
                        </span>{' '}
                        {ev.summary}{' '}
                        <span className="font-medium text-[var(--pf-text-primary)]">
                          {ev.target}
                        </span>
                      </p>
                      <p className="mt-0.5 flex items-center gap-1.5 text-[10px] text-[var(--pf-text-muted)]">
                        <MessageSquare className="h-2.5 w-2.5 opacity-60" />
                        <span>{ev.timestamp}</span>
                      </p>
                    </li>
                  ))}
                </ol>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
};
