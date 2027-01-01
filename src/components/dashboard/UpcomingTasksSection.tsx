import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { AnimatePresence, motion } from 'motion/react';
import { ArrowRight, Calendar, Check, CheckSquare, Plus } from 'lucide-react';
import type { PriorityLevel } from '../../types/database';
import type { WorkspaceTask } from '../../types/domain';
import { formatShortDate, isOverdueISO, isTodayISO, offsetISODate } from '../../lib/date';
import { isTaskDone, PRIORITY_META } from '../../lib/statusMeta';
import { useWorkspace } from '../../features/workspace/WorkspaceContext';
import { TaskFormDialog } from '../tasks/TaskFormDialog';
import { Badge } from '../ui/Badge';
import { Button } from '../ui/Button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../ui/Card';
import { EmptyState } from '../ui/EmptyState';
import { Input } from '../ui/Input';
import { Select } from '../ui/Select';
import { useToast } from '../ui/ToastProvider';

interface UpcomingTasksSectionProps {
  onNewTask: () => void;
}

const PRIORITY_CARD_TINTS = [
  { bg: 'var(--pf-bg-subtle)', border: 'var(--pf-border-default)' },
  { bg: 'var(--pf-bg-subtle)', border: 'var(--pf-border-default)' },
  { bg: 'var(--pf-bg-subtle)', border: 'var(--pf-border-default)' },
];

export const UpcomingTasksSection: React.FC<UpcomingTasksSectionProps> = React.memo(({ onNewTask }) => {
  const { tasks, getProjectById, moveTaskStatus, createTask } = useWorkspace();
  const { toast } = useToast();
  const [quickTitle, setQuickTitle] = useState('');
  const [quickPriority, setQuickPriority] = useState<PriorityLevel>('medium');
  const [editingTask, setEditingTask] = useState<WorkspaceTask | null>(null);

  const openTasks = useMemo(
    () =>
      tasks
        .filter((t) => !isTaskDone(t.status))
        .sort((a, b) => {
          const priorityDiff =
            PRIORITY_META[b.priority].rank - PRIORITY_META[a.priority].rank;
          if (priorityDiff !== 0) return priorityDiff;
          return a.dueDate.localeCompare(b.dueDate);
        }),
    [tasks]
  );

  const todaysPriorities = useMemo(() => {
    const dueOrUrgent = openTasks.filter(
      (t) => isTodayISO(t.dueDate) || isOverdueISO(t.dueDate) || t.priority === 'urgent'
    );
    return (dueOrUrgent.length > 0 ? dueOrUrgent : openTasks).slice(0, 3);
  }, [openTasks]);

  const upcomingList = useMemo(() => {
    const topIds = new Set(todaysPriorities.map((t) => t.id));
    return openTasks.filter((t) => !topIds.has(t.id)).slice(0, 4);
  }, [openTasks, todaysPriorities]);

  const handleQuickAdd = (e: React.FormEvent) => {
    e.preventDefault();
    const clean = quickTitle.trim();
    if (!clean) return;
    createTask({
      title: clean,
      projectId: null,
      status: 'todo',
      priority: quickPriority,
      dueDate: offsetISODate(0),
      subtasks: [],
    });
    setQuickTitle('');
    toast({ title: 'Task added for today', description: clean, variant: 'success' });
  };

  return (
    <Card className="h-full flex flex-col justify-between">
      <div>
        <CardHeader className="border-b border-[var(--pf-border-default)] pb-4">
          <div>
            <CardTitle>Tasks &amp; Deadlines</CardTitle>
            <CardDescription>Items that need attention soon</CardDescription>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <span className="font-mono text-xs font-medium text-[var(--pf-text-muted)] tabular-nums">
              {openTasks.length} open
            </span>
            <Button asChild variant="ghost" size="sm">
              <Link to="/tasks">
                All
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </Button>
          </div>
        </CardHeader>

        <CardContent className="space-y-4 pt-4">
          {/* Quick Inline Capture */}
          <form onSubmit={handleQuickAdd} className="flex items-center gap-2">
            <Input
              value={quickTitle}
              onChange={(e) => setQuickTitle(e.target.value)}
              placeholder="Add a task..."
              className="flex-1 bg-[var(--ph-bg-subtle)]"
            />
            <Select
              aria-label="Quick task priority"
              value={quickPriority}
              onChange={(e) => setQuickPriority(e.target.value as PriorityLevel)}
              className="w-28 shrink-0 bg-[var(--ph-bg-subtle)] text-[13px]"
            >
              <option value="low">Low</option>
              <option value="medium">Medium</option>
              <option value="high">High</option>
              <option value="urgent">Urgent</option>
            </Select>
            <Button type="submit" size="md" variant="subtle" disabled={!quickTitle.trim()}>
              <Plus className="h-4 w-4" />
              Add
            </Button>
          </form>

          {openTasks.length === 0 ? (
            <EmptyState
              icon={<CheckSquare className="h-5 w-5" />}
              title="No upcoming tasks."
              description="You're all caught up."
              action={
                <Button variant="outline" size="sm" onClick={onNewTask}>
                  Add Task
                </Button>
              }
            />
          ) : (
            <>
              {/* Highlighted Today Priority Cards */}
              <div className="space-y-2.5">
                <AnimatePresence initial={false}>
                  {todaysPriorities.map((task, idx) => {
                    const project = getProjectById(task.projectId);
                    const priorityMeta = PRIORITY_META[task.priority];
                    const doneSubs = task.subtasks.filter((s) => s.completed).length;
                    const cardTone = PRIORITY_CARD_TINTS[idx % PRIORITY_CARD_TINTS.length];
                    const overdue = isOverdueISO(task.dueDate);
                    const dueToday = isTodayISO(task.dueDate);

                    return (
                      <motion.div
                        key={task.id}
                        layout="position"
                        initial={{ opacity: 0, y: 6 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, x: 10 }}
                        transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
                        className="flex items-start justify-between gap-3 rounded-xl border p-3.5 transition-transform duration-150 hover:-translate-y-0.5"
                        style={{ backgroundColor: cardTone.bg, borderColor: cardTone.border }}
                      >
                        <div className="flex min-w-0 items-start gap-3">
                          <button
                            type="button"
                            onClick={() => {
                              moveTaskStatus(task.id, 'done');
                              toast({
                                title: 'Task completed',
                                description: task.title,
                                variant: 'success',
                              });
                            }}
                            aria-label={`Complete ${task.title}`}
                            className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-md border border-[var(--pf-border-strong)] bg-[var(--pf-bg-elevated)] text-transparent transition-colors hover:border-[var(--pf-primary)] hover:text-[var(--pf-primary)] cursor-pointer"
                          >
                            <Check className="h-3 w-3" />
                          </button>
                          <div className="min-w-0">
                            <button
                              type="button"
                              onClick={() => setEditingTask(task)}
                              className="block max-w-full truncate text-left font-display text-sm font-semibold text-[var(--pf-text-primary)] hover:text-[var(--pf-primary-hover)] hover:underline cursor-pointer"
                            >
                              {task.title}
                            </button>
                            <div className="mt-1 flex flex-wrap items-center gap-2 text-[11px] text-[var(--pf-text-secondary)]">
                              <span>{project?.name ?? 'Personal'}</span>
                              {task.subtasks.length > 0 && (
                                <span className="font-mono text-[10px]">
                                  · {doneSubs}/{task.subtasks.length} steps
                                </span>
                              )}
                            </div>
                          </div>
                        </div>

                        <div className="flex shrink-0 flex-col items-end gap-1">
                          <Badge variant={priorityMeta.variant}>{priorityMeta.label}</Badge>
                          <span
                            className={`font-mono text-[11px] font-medium ${
                              overdue
                                ? 'text-[var(--ph-error-ink)]'
                                : dueToday
                                ? 'text-[var(--pf-primary-hover)]'
                                : 'text-[var(--pf-text-secondary)]'
                            }`}
                          >
                            {dueToday ? 'Today' : formatShortDate(task.dueDate)}
                          </span>
                        </div>
                      </motion.div>
                    );
                  })}
                </AnimatePresence>
              </div>

              {/* Upcoming Deadlines List */}
              {upcomingList.length > 0 && (
                <div className="pt-1">
                  <p className="mb-2 text-[11px] font-semibold text-[var(--pf-text-secondary)]">
                    Upcoming Deadlines
                  </p>
                  <div className="divide-y divide-[var(--pf-border-default)] rounded-xl border border-[var(--pf-border-default)] bg-[var(--pf-bg-elevated)] overflow-hidden">
                    {upcomingList.map((task) => {
                      const project = getProjectById(task.projectId);
                      return (
                        <div
                          key={task.id}
                          className="flex items-center justify-between gap-2 px-3 py-2.5 text-[13px] transition-colors hover:bg-[var(--ph-bg-subtle)]"
                        >
                          <div className="flex min-w-0 items-center gap-2.5">
                            <button
                              type="button"
                              onClick={() => moveTaskStatus(task.id, 'done')}
                              aria-label={`Complete ${task.title}`}
                              className="flex h-4 w-4 shrink-0 items-center justify-center rounded border border-[var(--pf-border-hover)] text-transparent hover:border-[var(--pf-primary)] hover:text-[var(--pf-primary)] cursor-pointer"
                            >
                              <Check className="h-2.5 w-2.5" />
                            </button>
                            <div className="min-w-0">
                              <button
                                type="button"
                                onClick={() => setEditingTask(task)}
                                className="block max-w-full truncate text-left font-medium text-[var(--pf-text-primary)] hover:text-[var(--pf-primary-hover)] hover:underline cursor-pointer"
                              >
                                {task.title}
                              </button>
                              <p className="truncate text-xs text-[var(--pf-text-muted)]">
                                {project?.name ?? 'Personal'}
                              </p>
                            </div>
                          </div>

                          <span className="inline-flex shrink-0 items-center gap-1 font-mono text-xs text-[var(--pf-text-secondary)]">
                            <Calendar className="h-3 w-3 text-[var(--pf-text-muted)]" />
                            {formatShortDate(task.dueDate)}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </>
          )}
        </CardContent>
      </div>

      <TaskFormDialog
        open={Boolean(editingTask)}
        onOpenChange={(open) => {
          if (!open) setEditingTask(null);
        }}
        task={editingTask}
      />
    </Card>
  );
});
UpcomingTasksSection.displayName = 'UpcomingTasksSection';
