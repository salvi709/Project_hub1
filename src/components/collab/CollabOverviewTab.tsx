import React, { useMemo, useState } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import {
  ArrowRight,
  ArrowUpRight,
  Calendar,
  FileText,
  Hash,
  MessageSquare,
} from 'lucide-react';
import { formatShortDate, isOverdueISO, isTodayISO } from '../../lib/date';
import { isTaskDone, PRIORITY_META, TASK_STATUS_META } from '../../lib/statusMeta';
import type { WorkspaceProject } from '../../types/domain';
import {
  COLLAB_ROLE_META,
  type CollabSection,
  type CollabWorkspaceData,
} from '../../features/collab/types';
import {
  ActivityHeatmap,
  AnimatedCount,
  DistributionDonut,
  EASE_CORBEL,
  HatchedBarChart,
  SegmentedControl,
  type BarDatum,
  type DonutSegment,
  type HeatmapRow,
} from '../dashboard/CorbelWidgets';
import { Badge } from '../ui/Badge';
import { CollabAvatar, CollabAvatarGroup } from './CollabAvatar';

interface CollabOverviewTabProps {
  project: WorkspaceProject;
  data: CollabWorkspaceData;
  onNavigateSection: (section: CollabSection) => void;
}

type TeamFilter = 'all' | 'active' | 'done';
type BreakdownMode = 'status' | 'member';
type DigestTab = 'activity' | 'files';

const DAY_LABELS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

function getWeekdayIdx(isoDate: string): number {
  const parts = isoDate.split('-').map(Number);
  if (parts.length !== 3 || parts.some((n) => Number.isNaN(n))) return 0;
  const d = new Date(parts[0], parts[1] - 1, parts[2]);
  const jsDay = d.getDay();
  return jsDay === 0 ? 6 : jsDay - 1;
}

const SubtleMiniRing: React.FC<{ pct: number }> = ({ pct }) => {
  const prefersReduced = useReducedMotion();
  const r = 13;
  const c = 2 * Math.PI * r;
  const clamped = Math.max(0, Math.min(100, pct));
  const offset = c * (1 - clamped / 100);

  return (
    <svg width="34" height="34" viewBox="0 0 34 34" className="-rotate-90 shrink-0" aria-hidden="true">
      <circle cx="17" cy="17" r={r} fill="none" stroke="var(--cb-track)" strokeWidth="2.75" />
      <motion.circle
        cx="17"
        cy="17"
        r={r}
        fill="none"
        stroke="var(--pf-text-heading)"
        strokeWidth="2.75"
        strokeLinecap="round"
        strokeDasharray={c}
        initial={{ strokeDashoffset: prefersReduced ? offset : c }}
        animate={{ strokeDashoffset: offset }}
        transition={{ duration: 0.75, ease: EASE_CORBEL }}
      />
    </svg>
  );
};

export const CollabOverviewTab: React.FC<CollabOverviewTabProps> = ({
  project,
  data,
  onNavigateSection,
}) => {
  const prefersReduced = useReducedMotion();
  const [taskFilter, setTaskFilter] = useState<TeamFilter>('all');
  const [breakdownMode, setBreakdownMode] = useState<BreakdownMode>('status');
  const [digestTab, setDigestTab] = useState<DigestTab>('activity');
  const [hoveredMemberId, setHoveredMemberId] = useState<string | null>(null);

  const membersById = useMemo(
    () => new Map(data.members.map((m) => [m.id, m])),
    [data.members]
  );

  const filteredTasks = useMemo(() => {
    if (taskFilter === 'active') return data.tasks.filter((t) => !isTaskDone(t.status));
    if (taskFilter === 'done') return data.tasks.filter((t) => isTaskDone(t.status));
    return data.tasks;
  }, [data.tasks, taskFilter]);

  const stats = useMemo(() => {
    const totalTasks = data.tasks.length;
    const completed = data.tasks.filter((t) => isTaskDone(t.status)).length;
    const pending = totalTasks - completed;
    const overdue = data.tasks.filter(
      (t) => !isTaskDone(t.status) && isOverdueISO(t.dueDate)
    ).length;
    const inProgress = data.tasks.filter((t) => t.status === 'in_progress').length;
    const inReview = data.tasks.filter((t) => t.status === 'review').length;
    const todo = data.tasks.filter((t) => t.status === 'todo').length;
    const onlineMembers = data.members.filter((m) => m.status === 'online').length;
    const progress =
      totalTasks === 0
        ? project.status === 'completed'
          ? 100
          : 0
        : Math.round((completed / totalTasks) * 100);
    const onTimeRate =
      pending > 0 ? Math.max(0, Math.round(((pending - overdue) / pending) * 100)) : 100;
    const engagementBoost = Math.min(14, data.messages.length * 2 + data.files.length);
    const healthScore = Math.min(
      100,
      Math.max(15, Math.round(progress * 0.48 + onTimeRate * 0.38 + engagementBoost))
    );

    return {
      totalTasks,
      completed,
      pending,
      overdue,
      inProgress,
      inReview,
      todo,
      onlineMembers,
      progress,
      onTimeRate,
      healthScore,
    };
  }, [data.tasks, data.members, data.messages.length, data.files.length, project.status]);

  const memberWorkloads = useMemo(() => {
    const rows = data.members.map((member) => {
      const assigned = filteredTasks.filter((t) => t.assigneeIds.includes(member.id));
      const done = assigned.filter((t) => isTaskDone(t.status)).length;
      return { member, total: assigned.length, done };
    });
    const max = Math.max(1, ...rows.map((r) => r.total));
    return rows.map((r) => ({ ...r, pct: Math.round((r.total / max) * 100) }));
  }, [data.members, filteredTasks]);

  const breakdownData = useMemo<BarDatum[]>(() => {
    if (breakdownMode === 'member') {
      return data.members.slice(0, 6).map((m) => {
        const assigned = filteredTasks.filter((t) => t.assigneeIds.includes(m.id));
        const doneCount = assigned.filter((t) => isTaskDone(t.status)).length;
        return {
          key: m.id,
          label: m.name.split(' ')[0],
          value: assigned.length,
          detail: `${doneCount} completed`,
        };
      });
    }

    return [
      { key: 'todo', label: 'To Do', value: filteredTasks.filter((t) => t.status === 'todo').length, detail: 'Backlog' },
      { key: 'in_progress', label: 'In Progress', value: filteredTasks.filter((t) => t.status === 'in_progress').length, detail: 'Active sprint' },
      { key: 'review', label: 'Review', value: filteredTasks.filter((t) => t.status === 'review').length, detail: 'Peer QA' },
      { key: 'done', label: 'Done', value: filteredTasks.filter((t) => isTaskDone(t.status)).length, detail: 'Shipped' },
      {
        key: 'overdue',
        label: 'Overdue',
        value: filteredTasks.filter((t) => !isTaskDone(t.status) && isOverdueISO(t.dueDate)).length,
        detail: 'Needs action',
      },
    ];
  }, [breakdownMode, data.members, filteredTasks]);

  const heatmapRows = useMemo<HeatmapRow[]>(() => {
    return data.members.slice(0, 4).map((member) => {
      const vals = [0, 0, 0, 0, 0, 0, 0];
      filteredTasks
        .filter((t) => t.assigneeIds.includes(member.id))
        .forEach((t) => {
          vals[getWeekdayIdx(t.dueDate)] += 1;
        });
      return { label: member.name.split(' ')[0], values: vals };
    });
  }, [data.members, filteredTasks]);

  const donutSegments = useMemo<DonutSegment[]>(
    () => [
      { key: 'done', label: 'Completed', value: stats.completed },
      { key: 'in_progress', label: 'In Progress', value: stats.inProgress },
      { key: 'review', label: 'In Review', value: stats.inReview },
      { key: 'todo', label: 'To Do', value: stats.todo },
    ],
    [stats]
  );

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

  const momentumLabel =
    stats.healthScore >= 80
      ? 'High velocity'
      : stats.healthScore >= 60
      ? 'Steady sprint'
      : 'Needs unblock';

  const momentumSummary =
    stats.overdue > 0
      ? `${stats.overdue} task${stats.overdue === 1 ? ' is' : 's are'} past due across ${project.name}. Coordinate in Discussions to clear blockers.`
      : `${stats.onlineMembers} of ${data.members.length} collaborators online · ${stats.inReview} queued for review.`;

  const pulseMetrics = [
    {
      key: 'members',
      label: 'Collaborators',
      value: data.members.length,
      sub: `${stats.onlineMembers} online right now`,
      action: 'Members',
      target: 'members' as CollabSection,
    },
    {
      key: 'completed',
      label: 'Completed',
      value: stats.completed,
      sub: `of ${stats.totalTasks} total tasks`,
      action: 'Task board',
      target: 'tasks' as CollabSection,
    },
    {
      key: 'progress',
      label: 'Sprint Progress',
      value: stats.progress,
      suffix: '%',
      sub: `${stats.inProgress} active · ${stats.inReview} review`,
      action: 'Activity',
      target: 'activity' as CollabSection,
      ring: true,
    },
    {
      key: 'overdue',
      label: 'Overdue Items',
      value: stats.overdue,
      sub: stats.overdue > 0 ? 'Needs team attention' : 'Schedule on track',
      action: 'Discussions',
      target: 'discussions' as CollabSection,
    },
  ];

  const motionCard = (delay = 0) =>
    prefersReduced
      ? {}
      : {
          initial: { opacity: 0, y: 12 },
          animate: { opacity: 1, y: 0 },
          transition: { duration: 0.42, delay, ease: EASE_CORBEL },
        };

  const totalTicks = 20;
  const activeTicks = Math.round((stats.healthScore / 100) * totalTicks);

  return (
    <div className="space-y-6">
      {/* Row 1: Subtle Editorial Team Pulse Strip (Distinct from Main Overview's 4 bold KPI tiles) */}
      <motion.section
        {...motionCard(0)}
        className="pf-collab-hero-texture pf-card-sheen overflow-hidden"
      >
        <div className="flex flex-col gap-4 px-5 py-4 sm:px-6 sm:py-5 lg:flex-row lg:items-center lg:justify-between border-b border-[var(--pf-border-default)]">
          <div className="min-w-0 space-y-1.5">
            <div className="flex flex-wrap items-center gap-2.5">
              <span className="inline-flex items-center gap-1.5 text-[11px] font-medium text-[var(--pf-text-secondary)]">
                <span className="h-2 w-2 rounded-full bg-[var(--pf-text-heading)] pf-live-dot" />
                {stats.onlineMembers} online
              </span>
              <span className="text-[var(--pf-border-strong)]" aria-hidden="true">·</span>
              <span className="text-[11px] text-[var(--pf-text-muted)] tabular-nums">
                {data.channels.length} channels
              </span>
              <span className="text-[var(--pf-border-strong)]" aria-hidden="true">·</span>
              <span className="text-[11px] text-[var(--pf-text-muted)] tabular-nums">
                {data.files.length} files
              </span>
            </div>
            <div className="flex flex-wrap items-center gap-3">
              <h2 className="font-display text-lg font-bold tracking-tight text-[var(--pf-text-heading)]">
                Team Pulse &amp; Delivery
              </h2>
              <CollabAvatarGroup members={data.members} max={5} size="xs" />
            </div>
          </div>

          <SegmentedControl<TeamFilter>
            size="sm"
            ariaLabel="Filter team workspace metrics"
            layoutId={`collab-scope-${project.id}`}
            value={taskFilter}
            onChange={setTaskFilter}
            options={[
              { value: 'all', label: 'All Tasks', count: data.tasks.length },
              { value: 'active', label: 'Active', count: stats.pending },
              { value: 'done', label: 'Completed', count: stats.completed },
            ]}
          />
        </div>

        {/* Hairline-divided quiet metric strip */}
        <div className="grid grid-cols-1 divide-y divide-[var(--pf-border-default)] sm:grid-cols-2 sm:divide-y-0 lg:grid-cols-4 lg:divide-x">
          {pulseMetrics.map((metric, idx) => (
            <button
              key={metric.key}
              type="button"
              onClick={() => onNavigateSection(metric.target)}
              className={`group flex flex-col justify-between gap-2.5 px-5 py-4 text-left transition-colors duration-150 hover:bg-[var(--pf-bg-hover)]/65 cursor-pointer ${
                idx === 1 || idx === 3 ? 'sm:border-l sm:border-[var(--pf-border-default)]' : ''
              } ${idx >= 2 ? 'sm:border-t sm:border-[var(--pf-border-default)] lg:border-t-0' : ''}`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-medium uppercase tracking-[0.06em] text-[var(--pf-text-muted)]">
                  {metric.label}
                </span>
                <ArrowUpRight className="h-3.5 w-3.5 text-[var(--pf-text-muted)] opacity-0 transition-all duration-150 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:opacity-100 group-hover:text-[var(--pf-text-heading)]" />
              </div>

              <div className="flex items-center justify-between gap-3">
                <div>
                  <p className="font-display text-2xl font-bold tracking-tight text-[var(--pf-text-heading)] tabular-nums leading-none">
                    <AnimatedCount value={metric.value} suffix={metric.suffix} />
                  </p>
                  <p className="mt-1.5 text-[11px] text-[var(--pf-text-secondary)]">
                    {metric.sub}
                  </p>
                </div>
                {metric.ring && <SubtleMiniRing pct={stats.progress} />}
              </div>

              <span className="inline-flex w-fit items-center gap-1 border-b border-dashed border-[var(--pf-border-medium)] pb-0.5 text-[11px] font-medium text-[var(--pf-text-muted)] transition-colors group-hover:border-[var(--pf-text-heading)] group-hover:text-[var(--pf-text-heading)]">
                {metric.action}
              </span>
            </button>
          ))}
        </div>
      </motion.section>

      {/* Row 2: Hatched Interactive Chart (8 cols) + Subtle Team Momentum & Roster (4 cols) — Flipped vs Main Overview */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <div className="lg:col-span-8">
          <HatchedBarChart
            title={breakdownMode === 'status' ? 'Sprint Pipeline' : 'Workload by Member'}
            subtitle={
              breakdownMode === 'status'
                ? 'Scoped team tasks grouped across workflow stages'
                : 'Tasks currently assigned to each collaborator'
            }
            data={breakdownData}
            unit="tasks"
            headerRight={
              <SegmentedControl<BreakdownMode>
                size="sm"
                ariaLabel="Switch breakdown chart"
                layoutId={`collab-chart-${project.id}`}
                value={breakdownMode}
                onChange={setBreakdownMode}
                options={[
                  { value: 'status', label: 'By Status' },
                  { value: 'member', label: 'By Member' },
                ]}
              />
            }
            delay={0.08}
          />
        </div>

        {/* Calmer Monochrome Momentum + Interactive Roster Card */}
        <motion.div
          {...motionCard(0.12)}
          className="pf-subtle-pane flex h-full flex-col justify-between p-5 lg:col-span-4"
        >
          <div>
            <div className="flex items-start justify-between gap-2">
              <div>
                <h3 className="font-display text-[15px] font-semibold tracking-tight text-[var(--pf-text-heading)]">
                  Team Momentum
                </h3>
                <p className="mt-0.5 text-xs text-[var(--pf-text-muted)]">{momentumLabel}</p>
              </div>
              <span className="font-display text-2xl font-bold tracking-tight text-[var(--pf-text-heading)] tabular-nums leading-none">
                <AnimatedCount value={stats.healthScore} />
                <span className="ml-0.5 text-xs font-normal text-[var(--pf-text-muted)]">/100</span>
              </span>
            </div>

            {/* Subtle 20-segment monochrome meter */}
            <div
              className="mt-4 flex items-center gap-1"
              role="img"
              aria-label={`Team momentum score ${stats.healthScore} out of 100`}
            >
              {Array.from({ length: totalTicks }).map((_, idx) => (
                <motion.span
                  key={idx}
                  initial={prefersReduced ? false : { scaleY: 0.3, opacity: 0.2 }}
                  animate={{ scaleY: 1, opacity: 1 }}
                  transition={{ duration: 0.35, delay: 0.14 + idx * 0.015, ease: EASE_CORBEL }}
                  className={`h-4 flex-1 rounded-[2px] origin-bottom transition-colors duration-200 ${
                    idx < activeTicks
                      ? 'bg-[var(--pf-text-heading)]'
                      : 'bg-[var(--cb-track)]'
                  }`}
                />
              ))}
            </div>

            <p className="mt-3 text-xs leading-relaxed text-[var(--pf-text-secondary)]">
              {momentumSummary}
            </p>

            <div className="mt-3 grid grid-cols-2 gap-2.5 border-y border-[var(--pf-border-default)] py-2.5">
              <div>
                <p className="text-[10px] uppercase tracking-[0.06em] text-[var(--pf-text-muted)]">
                  On-time rate
                </p>
                <p className="mt-0.5 font-mono text-sm font-semibold text-[var(--pf-text-heading)] tabular-nums">
                  {stats.onTimeRate}%
                </p>
              </div>
              <div>
                <p className="text-[10px] uppercase tracking-[0.06em] text-[var(--pf-text-muted)]">
                  Discussions
                </p>
                <p className="mt-0.5 font-mono text-sm font-semibold text-[var(--pf-text-heading)] tabular-nums">
                  {data.messages.length} msgs
                </p>
              </div>
            </div>
          </div>

          {/* Inline Team Roster with Interactive Load Bars */}
          <div className="mt-4">
            <div className="mb-2 flex items-center justify-between">
              <span className="text-[11px] font-semibold uppercase tracking-[0.06em] text-[var(--pf-text-muted)]">
                Active Roster
              </span>
              <button
                type="button"
                onClick={() => onNavigateSection('members')}
                className="inline-flex items-center gap-1 text-[11px] font-medium text-[var(--pf-text-secondary)] hover:text-[var(--pf-text-heading)] transition-colors cursor-pointer"
              >
                <span>All ({data.members.length})</span>
                <ArrowRight className="h-3 w-3" />
              </button>
            </div>

            <div className="space-y-2">
              {memberWorkloads.slice(0, 4).map(({ member, total, done, pct }) => {
                const isHovered = hoveredMemberId === member.id;
                const roleMeta = COLLAB_ROLE_META[member.role];
                return (
                  <button
                    key={member.id}
                    type="button"
                    onMouseEnter={() => setHoveredMemberId(member.id)}
                    onMouseLeave={() => setHoveredMemberId(null)}
                    onFocus={() => setHoveredMemberId(member.id)}
                    onBlur={() => setHoveredMemberId(null)}
                    onClick={() => onNavigateSection('members')}
                    className="w-full rounded-lg px-2 py-1.5 text-left transition-colors hover:bg-[var(--pf-bg-hover)] cursor-pointer"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex min-w-0 items-center gap-2">
                        <CollabAvatar member={member} size="xs" showStatus />
                        <span className="truncate text-xs font-medium text-[var(--pf-text-primary)]">
                          {member.name}
                        </span>
                      </div>
                      <span className="shrink-0 font-mono text-[10px] text-[var(--pf-text-muted)] tabular-nums">
                        {isHovered ? `${done}/${total} done` : roleMeta.shortLabel}
                      </span>
                    </div>
                    <div className="mt-1.5 h-1 w-full overflow-hidden rounded-full bg-[var(--cb-track)]">
                      <motion.div
                        initial={prefersReduced ? false : { width: 0 }}
                        animate={{ width: `${Math.max(total > 0 ? 10 : 0, pct)}%` }}
                        transition={{ duration: 0.55, ease: EASE_CORBEL }}
                        className={`h-full rounded-full transition-colors duration-150 ${
                          isHovered ? 'bg-[var(--pf-text-heading)]' : 'bg-[var(--pf-text-secondary)]'
                        }`}
                      />
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </motion.div>
      </div>

      {/* Row 3: Distribution Donut (5 cols) + Team Workload Heatmap (7 cols) — Flipped vs Main Overview */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <div className="lg:col-span-5">
          <DistributionDonut
            title="Task Distribution"
            subtitle="Completion balance inside this workspace"
            segments={donutSegments}
            delay={0.14}
          />
        </div>

        <div className="lg:col-span-7">
          <ActivityHeatmap
            title="Team Workload Matrix"
            subtitle="Task due dates distributed per teammate across the week"
            cols={DAY_LABELS}
            rows={heatmapRows}
            unit="tasks"
            delay={0.18}
          />
        </div>
      </div>

      {/* Row 4: Calm 3-Column Operational Digest */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        {/* Deadlines */}
        <motion.div {...motionCard(0.2)} className="pf-subtle-pane flex flex-col p-5 lg:col-span-4">
          <div className="flex items-center justify-between gap-2 border-b border-[var(--pf-border-default)] pb-3">
            <div>
              <h3 className="font-display text-[15px] font-semibold text-[var(--pf-text-heading)]">
                Upcoming Deadlines
              </h3>
              <p className="text-xs text-[var(--pf-text-muted)]">Next due tasks</p>
            </div>
            <button
              type="button"
              onClick={() => onNavigateSection('tasks')}
              className="inline-flex items-center gap-1 text-xs font-medium text-[var(--pf-text-secondary)] hover:text-[var(--pf-text-heading)] transition-colors cursor-pointer"
            >
              <span>Tasks</span>
              <ArrowRight className="h-3 w-3" />
            </button>
          </div>

          <div className="mt-3.5 space-y-2.5 flex-1">
            {upcomingDeadlines.length === 0 ? (
              <p className="py-8 text-center text-xs text-[var(--pf-text-muted)]">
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
                    className="group w-full rounded-xl border border-[var(--pf-border-default)] bg-[var(--pf-bg-subtle)] p-3 text-left transition-all duration-150 hover:border-[var(--pf-border-hover)] hover:bg-[var(--pf-bg-hover)] hover:-translate-y-[1px] cursor-pointer"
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
                          overdue || dueToday
                            ? 'font-semibold text-[var(--pf-text-heading)]'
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
          </div>
        </motion.div>

        {/* Discussions */}
        <motion.div {...motionCard(0.24)} className="pf-subtle-pane flex flex-col p-5 lg:col-span-4">
          <div className="flex items-center justify-between gap-2 border-b border-[var(--pf-border-default)] pb-3">
            <div>
              <h3 className="font-display text-[15px] font-semibold text-[var(--pf-text-heading)]">
                Recent Discussions
              </h3>
              <p className="text-xs text-[var(--pf-text-muted)]">Latest channel threads</p>
            </div>
            <button
              type="button"
              onClick={() => onNavigateSection('discussions')}
              className="inline-flex items-center gap-1 text-xs font-medium text-[var(--pf-text-secondary)] hover:text-[var(--pf-text-heading)] transition-colors cursor-pointer"
            >
              <span>Open chat</span>
              <ArrowRight className="h-3 w-3" />
            </button>
          </div>

          <div className="mt-3.5 space-y-2.5 flex-1">
            {recentDiscussions.length === 0 ? (
              <p className="py-8 text-center text-xs text-[var(--pf-text-muted)]">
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
                    className="flex w-full items-start gap-2.5 rounded-xl border border-[var(--pf-border-default)] bg-[var(--pf-bg-subtle)] p-3 text-left transition-all duration-150 hover:border-[var(--pf-border-hover)] hover:bg-[var(--pf-bg-hover)] hover:-translate-y-[1px] cursor-pointer"
                  >
                    {author && <CollabAvatar member={author} size="sm" />}
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[var(--pf-text-heading)]">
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
          </div>
        </motion.div>

        {/* Interactive Activity & Files Switcher Card */}
        <motion.div {...motionCard(0.28)} className="pf-subtle-pane flex flex-col p-5 lg:col-span-4">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--pf-border-default)] pb-3">
            <div>
              <h3 className="font-display text-[15px] font-semibold text-[var(--pf-text-heading)]">
                {digestTab === 'activity' ? 'Team Activity' : 'Shared Files'}
              </h3>
              <p className="text-xs text-[var(--pf-text-muted)]">
                {digestTab === 'activity' ? 'Recent workspace events' : 'Latest documents'}
              </p>
            </div>
            <SegmentedControl<DigestTab>
              size="sm"
              ariaLabel="Switch between activity and files"
              layoutId={`collab-digest-${project.id}`}
              value={digestTab}
              onChange={setDigestTab}
              options={[
                { value: 'activity', label: 'Activity' },
                { value: 'files', label: 'Files' },
              ]}
            />
          </div>

          <div className="mt-4 flex-1">
            {digestTab === 'activity' ? (
              data.activity.length === 0 ? (
                <p className="py-8 text-center text-xs text-[var(--pf-text-muted)]">
                  No activity recorded yet.
                </p>
              ) : (
                <ol className="relative space-y-3.5 border-l border-[var(--pf-border-default)] pl-4">
                  {data.activity.slice(0, 5).map((ev) => (
                    <li key={ev.id} className="relative">
                      <span className="absolute -left-[21px] top-1 flex h-2.5 w-2.5 rounded-full border-2 border-[var(--pf-card-bg)] bg-[var(--pf-inverted-bg)]" />
                      <p className="text-xs leading-snug text-[var(--pf-text-secondary)]">
                        <span className="font-semibold text-[var(--pf-text-heading)]">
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
              )
            ) : recentFiles.length === 0 ? (
              <p className="py-8 text-center text-xs text-[var(--pf-text-muted)]">
                No files uploaded yet.
              </p>
            ) : (
              <div className="divide-y divide-[var(--pf-border-default)]">
                {recentFiles.map((file) => {
                  const uploader = membersById.get(file.uploadedById);
                  return (
                    <button
                      key={file.id}
                      type="button"
                      onClick={() => onNavigateSection('files')}
                      className="flex w-full items-center justify-between gap-3 py-2.5 first:pt-0 text-left transition-colors hover:bg-[var(--pf-bg-hover)] rounded-md px-1.5 -mx-1.5 cursor-pointer"
                    >
                      <div className="flex min-w-0 items-center gap-2.5">
                        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[var(--pf-bg-secondary)] text-[var(--pf-text-heading)]">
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
                })}
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={() => onNavigateSection(digestTab === 'activity' ? 'activity' : 'files')}
            className="mt-4 inline-flex w-fit items-center gap-1 border-b border-dashed border-[var(--pf-border-medium)] pb-0.5 text-[11px] font-medium text-[var(--pf-text-secondary)] hover:border-[var(--pf-text-heading)] hover:text-[var(--pf-text-heading)] transition-colors cursor-pointer"
          >
            <span>{digestTab === 'activity' ? 'Full timeline' : 'Browse all files'}</span>
            <ArrowRight className="h-3 w-3" />
          </button>
        </motion.div>
      </div>
    </div>
  );
};
