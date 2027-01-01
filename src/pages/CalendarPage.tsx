import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Calendar as CalendarIcon,
  Check,
  ChevronLeft,
  ChevronRight,
  Edit3,
  FolderKanban,
  Plus,
} from 'lucide-react';
import type { WorkspaceTask } from '../types/domain';
import { formatFullDate, formatShortDate, toISODate } from '../lib/date';
import { getProjectVisual } from '../lib/projectVisuals';
import {
  isTaskDone,
  PRIORITY_META,
  PROJECT_STATUS_META,
  TASK_STATUS_META,
} from '../lib/statusMeta';
import { useProjectMeta } from '../features/projects/projectMetaStore';
import { useWorkspace } from '../features/workspace/WorkspaceContext';
import { TaskFormDialog } from '../components/tasks/TaskFormDialog';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../components/ui/Card';

type CalendarMode = 'month' | 'week' | 'day';

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

export const CalendarPage: React.FC = () => {
  const { projects, tasks, getProjectById, moveTaskStatus } = useWorkspace();
  const { getMeta } = useProjectMeta();

  const [mode, setMode] = useState<CalendarMode>('month');
  const [eventFilter, setEventFilter] = useState<'all' | 'tasks' | 'milestones'>('all');
  const [cursorDate, setCursorDate] = useState<Date>(() => new Date());
  const [selectedISO, setSelectedISO] = useState<string>(() => toISODate(new Date()));
  const [taskDialogOpen, setTaskDialogOpen] = useState(false);
  const [editingTask, setEditingTask] = useState<WorkspaceTask | null>(null);

  const openCreateTask = () => {
    setEditingTask(null);
    setTaskDialogOpen(true);
  };

  const openEditTask = (task: WorkspaceTask) => {
    setEditingTask(task);
    setTaskDialogOpen(true);
  };

  const todayISO = toISODate(new Date());

  const eventsByDate = useMemo(() => {
    const map: Record<
      string,
      {
        tasks: typeof tasks;
        milestones: typeof projects;
      }
    > = {};

    const ensure = (iso: string) => {
      if (!map[iso]) map[iso] = { tasks: [], milestones: [] };
      return map[iso];
    };

    if (eventFilter === 'all' || eventFilter === 'tasks') {
      tasks.forEach((t) => {
        if (t.dueDate) ensure(t.dueDate).tasks.push(t);
      });
    }
    if (eventFilter === 'all' || eventFilter === 'milestones') {
      projects.forEach((p) => {
        if (p.targetDate) ensure(p.targetDate).milestones.push(p);
      });
    }

    return map;
  }, [tasks, projects, eventFilter]);

  const monthCells = useMemo(() => {
    const year = cursorDate.getFullYear();
    const month = cursorDate.getMonth();
    const firstDay = new Date(year, month, 1);
    const startOffset = firstDay.getDay();
    const gridStart = new Date(year, month, 1 - startOffset);

    const cells: { date: Date; iso: string; inMonth: boolean }[] = [];
    for (let i = 0; i < 42; i++) {
      const d = new Date(gridStart);
      d.setDate(gridStart.getDate() + i);
      cells.push({
        date: d,
        iso: toISODate(d),
        inMonth: d.getMonth() === month,
      });
    }
    return cells;
  }, [cursorDate]);

  const weekDays = useMemo(() => {
    const start = new Date(cursorDate);
    start.setDate(cursorDate.getDate() - cursorDate.getDay());
    return Array.from({ length: 7 }, (_, i) => {
      const d = new Date(start);
      d.setDate(start.getDate() + i);
      return { date: d, iso: toISODate(d) };
    });
  }, [cursorDate]);

  const navigatePeriod = (dir: -1 | 1) => {
    const next = new Date(cursorDate);
    if (mode === 'month') {
      next.setMonth(cursorDate.getMonth() + dir);
    } else if (mode === 'week') {
      next.setDate(cursorDate.getDate() + dir * 7);
    } else {
      next.setDate(cursorDate.getDate() + dir);
      setSelectedISO(toISODate(next));
    }
    setCursorDate(next);
  };

  const jumpToday = () => {
    const now = new Date();
    setCursorDate(now);
    setSelectedISO(toISODate(now));
  };

  const periodLabel = useMemo(() => {
    if (mode === 'month') {
      return cursorDate.toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
    }
    if (mode === 'week') {
      const first = weekDays[0].date;
      const last = weekDays[6].date;
      return `${first.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })} – ${last.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}`;
    }
    return formatFullDate(selectedISO);
  }, [mode, cursorDate, weekDays, selectedISO]);

  const selectedDayEvents = eventsByDate[selectedISO] ?? { tasks: [], milestones: [] };

  const upcomingEvents = useMemo(() => {
    const combined: {
      id: string;
      type: 'task' | 'milestone';
      title: string;
      date: string;
      meta: string;
      projectId?: string | null;
    }[] = [];

    tasks
      .filter((t) => !isTaskDone(t.status) && t.dueDate >= todayISO)
      .forEach((t) => {
        combined.push({
          id: `t-${t.id}`,
          type: 'task',
          title: t.title,
          date: t.dueDate,
          meta: getProjectById(t.projectId)?.name ?? 'Personal',
          projectId: t.projectId,
        });
      });

    projects
      .filter((p) => p.status !== 'completed' && p.targetDate >= todayISO)
      .forEach((p) => {
        combined.push({
          id: `p-${p.id}`,
          type: 'milestone',
          title: `${p.name} target deadline`,
          date: p.targetDate,
          meta: p.category,
          projectId: p.id,
        });
      });

    return combined.sort((a, b) => a.date.localeCompare(b.date)).slice(0, 7);
  }, [tasks, projects, todayISO, getProjectById]);

  const getTaskTint = (priority: string) => {
    if (priority === 'urgent') return { bg: 'var(--pf-bg-hover)', ink: 'var(--pf-text-heading)' };
    if (priority === 'high') return { bg: 'var(--pf-bg-secondary)', ink: 'var(--pf-text-heading)' };
    return { bg: 'var(--pf-bg-subtle)', ink: 'var(--pf-text-primary)' };
  };

  return (
    <div className="space-y-6">
      {/* Header & Controls */}
      <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <h2 className="font-display text-2xl font-bold tracking-tight text-[var(--pf-text-primary)]">
            Calendar
          </h2>
          <p className="mt-1 text-sm text-[var(--pf-text-secondary)]">
            Upcoming task and project deadlines.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="inline-flex rounded-lg border border-[var(--pf-border-default)] bg-[var(--pf-bg-secondary)] p-0.5">
            {(['month', 'week', 'day'] as CalendarMode[]).map((m) => (
              <button
                key={m}
                type="button"
                onClick={() => setMode(m)}
                className={`rounded-md px-3 py-1.5 text-xs font-medium capitalize transition-colors cursor-pointer ${
                  mode === m
                    ? 'bg-[var(--pf-bg-elevated)] text-[var(--pf-text-primary)] shadow-[var(--pf-shadow-sm)]'
                    : 'text-[var(--pf-text-secondary)] hover:text-[var(--pf-text-primary)]'
                }`}
              >
                {m}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-1 rounded-lg border border-[var(--pf-border-default)] bg-[var(--pf-bg-elevated)] p-0.5 shadow-[var(--pf-shadow-sm)]">
            <button
              type="button"
              onClick={() => navigatePeriod(-1)}
              aria-label="Previous period"
              className="rounded-md p-1.5 text-[var(--pf-text-secondary)] hover:bg-[var(--pf-bg-secondary)] hover:text-[var(--pf-text-primary)] cursor-pointer"
            >
              <ChevronLeft className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={jumpToday}
              className="rounded-md px-2.5 py-1 text-xs font-semibold text-[var(--pf-text-primary)] hover:bg-[var(--pf-bg-secondary)] cursor-pointer"
            >
              Today
            </button>
            <button
              type="button"
              onClick={() => navigatePeriod(1)}
              aria-label="Next period"
              className="rounded-md p-1.5 text-[var(--pf-text-secondary)] hover:bg-[var(--pf-bg-secondary)] hover:text-[var(--pf-text-primary)] cursor-pointer"
            >
              <ChevronRight className="h-3.5 w-3.5" />
            </button>
          </div>

          <Button size="md" onClick={openCreateTask}>
            <Plus className="h-4 w-4" />
            Add Task
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
        {/* Main Calendar Surface */}
        <Card className="overflow-hidden xl:col-span-8">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--pf-border-default)] bg-[var(--pf-bg-subtle)] px-5 py-3.5">
            <h3 className="font-display text-sm font-bold text-[var(--pf-text-primary)]">
              {periodLabel}
            </h3>
            <div className="flex flex-wrap items-center gap-3 text-[11px] text-[var(--pf-text-secondary)]">
              <div className="inline-flex rounded-lg border border-[var(--pf-border-default)] bg-[var(--pf-bg-elevated)] p-0.5">
                {(
                  [
                    { id: 'all', label: 'All' },
                    { id: 'tasks', label: 'Tasks' },
                    { id: 'milestones', label: 'Project Deadlines' },
                  ] as const
                ).map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setEventFilter(opt.id)}
                    className={`rounded-md px-2 py-1 text-[11px] font-medium transition-colors whitespace-nowrap cursor-pointer ${
                      eventFilter === opt.id
                        ? 'bg-[var(--pf-bg-selected)] text-[var(--pf-text-primary)]'
                        : 'text-[var(--pf-text-secondary)] hover:text-[var(--pf-text-primary)]'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-[3px] bg-[var(--ph-sky-soft)] border border-[var(--pf-text-secondary)]" />
                Task
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-[3px] bg-[var(--ph-mint-soft)] border border-[var(--pf-text-heading)]" />
                Project Deadline
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-[3px] bg-[var(--ph-peach-soft)] border border-[var(--pf-text-muted)]" />
                Urgent
              </span>
            </div>
          </div>

          {mode === 'month' && (
            <div>
              <div className="grid grid-cols-7 border-b border-[var(--pf-border-default)] bg-[var(--pf-bg-secondary)]/60">
                {WEEKDAYS.map((day) => (
                  <div
                    key={day}
                    className="py-2.5 text-center text-[11px] font-semibold text-[var(--pf-text-secondary)]"
                  >
                    {day}
                  </div>
                ))}
              </div>
              <div className="grid grid-cols-7 divide-x divide-y divide-[var(--pf-border-default)]">
                {monthCells.map((cell) => {
                  const dayEvents = eventsByDate[cell.iso];
                  const isToday = cell.iso === todayISO;
                  const isSelected = cell.iso === selectedISO;

                  return (
                    <button
                      key={cell.iso}
                      type="button"
                      onClick={() => setSelectedISO(cell.iso)}
                      className={`min-h-[94px] p-2 text-left transition-colors cursor-pointer ${
                        isSelected
                          ? 'bg-[var(--pf-bg-selected)]/70 ring-1 ring-inset ring-[var(--pf-primary)]'
                          : 'bg-[var(--pf-bg-elevated)] hover:bg-[var(--pf-bg-hover)]'
                      } ${!cell.inMonth ? 'opacity-40' : ''}`}
                    >
                      <div className="flex items-center justify-between">
                        <span
                          className={`inline-flex h-6 w-6 items-center justify-center rounded-lg text-xs font-semibold tabular-nums ${
                            isToday
                              ? 'bg-[var(--pf-inverted-bg)] text-[var(--pf-inverted-text)] shadow-[var(--pf-shadow-sm)]'
                              : isSelected
                              ? 'text-[var(--pf-text-primary)]'
                              : 'text-[var(--pf-text-primary)]'
                          }`}
                        >
                          {cell.date.getDate()}
                        </span>
                      </div>

                      {dayEvents && (
                        <div className="mt-1.5 space-y-1">
                          {dayEvents.milestones.slice(0, 1).map((proj) => (
                            <div
                              key={proj.id}
                              className="truncate rounded-md bg-[var(--ph-mint-soft)] px-1.5 py-0.5 text-[10px] font-semibold text-[var(--ph-mint-ink)]"
                            >
                              {proj.name}
                            </div>
                          ))}
                          {dayEvents.tasks.slice(0, 2).map((task) => {
                            const tint = getTaskTint(task.priority);
                            return (
                              <div
                                key={task.id}
                                className="truncate rounded-md px-1.5 py-0.5 text-[10px] font-medium"
                                style={{ backgroundColor: tint.bg, color: tint.ink }}
                              >
                                {task.title}
                              </div>
                            );
                          })}
                          {dayEvents.tasks.length + dayEvents.milestones.length > 3 && (
                            <div className="text-[10px] font-medium text-[var(--pf-text-muted)]">
                              +{dayEvents.tasks.length + dayEvents.milestones.length - 3} more
                            </div>
                          )}
                        </div>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {mode === 'week' && (
            <div className="grid grid-cols-1 divide-y divide-[var(--pf-border-default)] sm:grid-cols-7 sm:divide-x sm:divide-y-0">
              {weekDays.map((day) => {
                const dayEvents = eventsByDate[day.iso];
                const isToday = day.iso === todayISO;
                const isSelected = day.iso === selectedISO;

                return (
                  <div
                    key={day.iso}
                    role="button"
                    tabIndex={0}
                    onClick={() => setSelectedISO(day.iso)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        setSelectedISO(day.iso);
                      }
                    }}
                    className={`min-h-[280px] p-3 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[var(--pf-primary)] cursor-pointer ${
                      isSelected
                        ? 'bg-[var(--pf-bg-selected)]/50 ring-1 ring-inset ring-[var(--pf-primary)]'
                        : 'hover:bg-[var(--pf-bg-hover)]'
                    }`}
                  >
                    <div className="flex items-center justify-between border-b border-[var(--pf-border-default)] pb-2">
                      <span className="text-[11px] font-semibold text-[var(--pf-text-secondary)]">
                        {day.date.toLocaleDateString('en-US', { weekday: 'short' })}
                      </span>
                      <span
                        className={`inline-flex h-6 w-6 items-center justify-center rounded-lg text-xs font-bold tabular-nums ${
                          isToday
                            ? 'bg-[var(--pf-inverted-bg)] text-[var(--pf-inverted-text)]'
                            : 'text-[var(--pf-text-primary)]'
                        }`}
                      >
                        {day.date.getDate()}
                      </span>
                    </div>
                    <div className="mt-2.5 space-y-1.5">
                      {dayEvents?.milestones.map((p) => (
                        <div
                          key={p.id}
                          className="rounded-lg bg-[var(--ph-mint-soft)] px-2 py-1.5 text-[11px] font-semibold text-[var(--ph-mint-ink)]"
                        >
                          {p.name}
                        </div>
                      ))}
                      {dayEvents?.tasks.map((t) => {
                        const tint = getTaskTint(t.priority);
                        return (
                          <div
                            key={t.id}
                            className="rounded-lg px-2 py-1.5 text-[11px] font-medium"
                            style={{ backgroundColor: tint.bg, color: tint.ink }}
                          >
                            {t.title}
                          </div>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {mode === 'day' && (
            <div className="p-5 space-y-4">
              {selectedDayEvents.milestones.length === 0 &&
              selectedDayEvents.tasks.length === 0 ? (
                <div className="py-12 text-center text-xs text-[var(--pf-text-muted)]">
                  No tasks or milestones scheduled for {formatFullDate(selectedISO)}.
                </div>
              ) : (
                <div className="space-y-3">
                  {selectedDayEvents.milestones.map((p) => {
                    const visual = getProjectVisual(p.category, p.id);
                    const Icon = visual.Icon;
                    return (
                      <Link
                        key={p.id}
                        to={`/projects/${p.id}`}
                        className="flex items-center justify-between rounded-xl border border-[var(--pf-border-default)] p-3.5 transition-colors hover:border-[var(--pf-border-hover)] hover:bg-[var(--pf-bg-hover)]"
                      >
                        <div className="flex items-center gap-3">
                          <div
                            className="flex h-9 w-9 items-center justify-center rounded-lg"
                            style={{ backgroundColor: visual.softBg, color: visual.inkColor }}
                          >
                            <Icon className="h-4 w-4" />
                          </div>
                          <div>
                            <p className="font-display text-sm font-semibold text-[var(--pf-text-primary)]">
                              {p.name}
                            </p>
                            <p className="text-xs text-[var(--pf-text-secondary)]">
                              {getMeta(p).projectType === 'collab' ? 'Collab' : 'Personal'} project deadline
                            </p>
                          </div>
                        </div>
                        <Badge variant={PROJECT_STATUS_META[p.status].variant}>
                          {PROJECT_STATUS_META[p.status].label}
                        </Badge>
                      </Link>
                    );
                  })}

                  {selectedDayEvents.tasks.map((t) => {
                    const isDone = isTaskDone(t.status);
                    return (
                      <div
                        key={t.id}
                        className="flex items-center justify-between gap-3 rounded-xl border border-[var(--pf-border-default)] p-3.5 transition-colors hover:border-[var(--pf-border-hover)] hover:bg-[var(--pf-bg-hover)]"
                      >
                        <div className="flex min-w-0 items-center gap-3">
                          <button
                            type="button"
                            onClick={() => moveTaskStatus(t.id, isDone ? 'todo' : 'done')}
                            aria-label={isDone ? `Mark ${t.title} incomplete` : `Mark ${t.title} completed`}
                            className={`flex h-4.5 w-4.5 shrink-0 items-center justify-center rounded border transition-colors cursor-pointer ${
                              isDone
                                ? 'border-[var(--pf-inverted-bg)] bg-[var(--pf-inverted-bg)] text-[var(--pf-inverted-text)]'
                                : 'border-[var(--pf-border-hover)] hover:border-[var(--pf-primary)]'
                            }`}
                          >
                            {isDone && <Check className="h-3 w-3" />}
                          </button>
                          <div className="min-w-0">
                            <button
                              type="button"
                              onClick={() => openEditTask(t)}
                              className={`truncate text-left font-display text-sm font-semibold hover:text-[var(--pf-primary-hover)] hover:underline cursor-pointer ${
                                isDone
                                  ? 'line-through text-[var(--pf-text-muted)]'
                                  : 'text-[var(--pf-text-primary)]'
                              }`}
                            >
                              {t.title}
                            </button>
                            <p className="text-xs text-[var(--pf-text-secondary)]">
                              {getProjectById(t.projectId)?.name ?? 'Personal'}
                            </p>
                          </div>
                        </div>
                        <div className="flex shrink-0 items-center gap-2">
                          <Badge variant={PRIORITY_META[t.priority].variant}>
                            {PRIORITY_META[t.priority].label}
                          </Badge>
                          <Badge variant={TASK_STATUS_META[t.status].variant}>
                            {TASK_STATUS_META[t.status].label}
                          </Badge>
                          <button
                            type="button"
                            onClick={() => openEditTask(t)}
                            aria-label={`Edit ${t.title}`}
                            className="rounded-md p-1.5 text-[var(--pf-text-muted)] hover:bg-[var(--pf-bg-secondary)] hover:text-[var(--pf-text-primary)] cursor-pointer"
                          >
                            <Edit3 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}
        </Card>

        {/* Right Panel: Selected Date + Upcoming Deadlines */}
        <div className="space-y-6 xl:col-span-4">
          <Card>
            <CardHeader className="border-b border-[var(--pf-border-default)] pb-3">
              <div>
                <CardTitle>{formatFullDate(selectedISO)}</CardTitle>
                <CardDescription>
                  {selectedDayEvents.tasks.length + selectedDayEvents.milestones.length} scheduled
                  item(s)
                </CardDescription>
              </div>
              <Button variant="subtle" size="sm" onClick={openCreateTask}>
                <Plus className="h-3.5 w-3.5" />
                Add
              </Button>
            </CardHeader>
            <CardContent className="pt-4">
              {selectedDayEvents.tasks.length === 0 &&
              selectedDayEvents.milestones.length === 0 ? (
                <p className="py-5 text-center text-xs text-[var(--pf-text-muted)]">
                  Nothing scheduled on this date.
                </p>
              ) : (
                <div className="space-y-2.5">
                  {selectedDayEvents.milestones.map((p) => (
                    <Link
                      key={p.id}
                      to={`/projects/${p.id}`}
                      className="flex items-center gap-2.5 rounded-xl bg-[var(--ph-mint-soft)] p-3 text-xs hover:opacity-90"
                    >
                      <FolderKanban className="h-4 w-4 shrink-0 text-[var(--ph-mint-ink)]" />
                      <div className="min-w-0">
                        <p className="font-semibold text-[var(--ph-mint-ink)]">Milestone</p>
                        <p className="truncate font-medium text-[var(--pf-text-primary)]">{p.name}</p>
                      </div>
                    </Link>
                  ))}
                  {selectedDayEvents.tasks.map((t) => {
                    const tint = getTaskTint(t.priority);
                    const isDone = isTaskDone(t.status);
                    return (
                      <div
                        key={t.id}
                        className="rounded-xl p-3 text-xs transition-opacity"
                        style={{ backgroundColor: tint.bg }}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="flex min-w-0 items-start gap-2">
                            <button
                              type="button"
                              onClick={() => moveTaskStatus(t.id, isDone ? 'todo' : 'done')}
                              aria-label={isDone ? `Mark ${t.title} incomplete` : `Mark ${t.title} completed`}
                              className={`mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded border transition-colors cursor-pointer ${
                                isDone
                                  ? 'border-[var(--pf-inverted-bg)] bg-[var(--pf-inverted-bg)] text-[var(--pf-inverted-text)]'
                                  : 'border-[var(--pf-border-medium)] bg-[var(--pf-bg-elevated)] hover:border-[var(--pf-primary)]'
                              }`}
                            >
                              {isDone && <Check className="h-2.5 w-2.5" />}
                            </button>
                            <button
                              type="button"
                              onClick={() => openEditTask(t)}
                              className={`text-left font-semibold hover:underline cursor-pointer ${
                                isDone
                                  ? 'line-through text-[var(--pf-text-muted)]'
                                  : 'text-[var(--pf-text-primary)]'
                              }`}
                            >
                              {t.title}
                            </button>
                          </div>
                          <Badge variant={PRIORITY_META[t.priority].variant}>
                            {PRIORITY_META[t.priority].label}
                          </Badge>
                        </div>
                        <p className="mt-1 pl-6 text-[11px] text-[var(--pf-text-secondary)]">
                          {getProjectById(t.projectId)?.name ?? 'Personal'} ·{' '}
                          {TASK_STATUS_META[t.status].label}
                        </p>
                      </div>
                    );
                  })}
                </div>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="border-b border-[var(--pf-border-default)] pb-3">
              <div>
                <CardTitle>Upcoming Deadlines</CardTitle>
                <CardDescription>Click an item to jump to its date</CardDescription>
              </div>
              <CalendarIcon className="h-4 w-4 text-[var(--pf-primary)]" />
            </CardHeader>
            <CardContent className="pt-3">
              {upcomingEvents.length === 0 ? (
                <p className="py-4 text-center text-xs text-[var(--pf-text-muted)]">
                  No upcoming events.
                </p>
              ) : (
                <div className="divide-y divide-[var(--pf-border-default)]">
                  {upcomingEvents.map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => {
                        setSelectedISO(item.date);
                        setCursorDate(new Date(`${item.date}T12:00:00`));
                      }}
                      className="flex w-full items-center justify-between gap-3 py-2.5 first:pt-0 last:pb-0 text-left text-xs transition-colors hover:bg-[var(--pf-bg-hover)] rounded-md px-1 -mx-1 cursor-pointer"
                    >
                      <div className="flex min-w-0 items-center gap-2">
                        <span
                          className="h-2 w-2 shrink-0 rounded-[3px]"
                          style={{
                            backgroundColor:
                              item.type === 'milestone' ? 'var(--pf-text-secondary)' : 'var(--pf-text-heading)',
                          }}
                        />
                        <div className="min-w-0">
                          <p className="truncate font-medium text-[var(--pf-text-primary)]">
                            {item.title}
                          </p>
                          <p className="truncate text-[11px] text-[var(--pf-text-muted)]">
                            {item.meta}
                          </p>
                        </div>
                      </div>
                      <span className="shrink-0 font-mono text-[11px] font-medium text-[var(--pf-text-secondary)]">
                        {formatShortDate(item.date)}
                      </span>
                    </button>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>

      <TaskFormDialog
        open={taskDialogOpen}
        onOpenChange={(open) => {
          setTaskDialogOpen(open);
          if (!open) setEditingTask(null);
        }}
        task={editingTask}
        defaultDueDate={selectedISO}
      />
    </div>
  );
};
