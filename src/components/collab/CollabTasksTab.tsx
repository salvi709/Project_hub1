import React, { useMemo, useState } from 'react';
import {
  Calendar,
  Check,
  CheckSquare,
  LayoutGrid,
  List,
  MessageSquare,
  Paperclip,
  Plus,
  Search,
  Send,
  Trash2,
  X,
} from 'lucide-react';
import type { PriorityLevel } from '../../types/database';
import type { WorkspaceSubtask, WorkspaceTaskStatus } from '../../types/domain';
import { formatShortDate, isOverdueISO, isTodayISO, offsetISODate, toISODate } from '../../lib/date';
import {
  isTaskDone,
  PRIORITY_META,
  TASK_STATUS_META,
  TASK_STATUS_ORDER,
} from '../../lib/statusMeta';
import { createActivityEvent, getCollabTimestamp } from '../../features/collab/collabStore';
import type {
  CollabFileKind,
  CollabTask,
  CollabWorkspaceData,
} from '../../features/collab/types';
import { Badge } from '../ui/Badge';
import { Button } from '../ui/Button';
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '../ui/Dialog';
import { EmptyState } from '../ui/EmptyState';
import { Input } from '../ui/Input';
import { Select } from '../ui/Select';
import { Textarea } from '../ui/Textarea';
import { useToast } from '../ui/ToastProvider';
import { CollabAvatar, CollabAvatarGroup } from './CollabAvatar';

interface CollabTasksTabProps {
  data: CollabWorkspaceData;
  updateWorkspace: (updater: (prev: CollabWorkspaceData) => CollabWorkspaceData) => void;
}

type TaskScopeFilter = 'all' | 'mine' | 'others' | 'completed' | 'overdue';

const BOARD_COLUMNS: { id: WorkspaceTaskStatus; label: string; tint: string }[] = [
  { id: 'todo', label: 'To Do', tint: '#F5F5F5' },
  { id: 'in_progress', label: 'In Progress', tint: '#F5F5F5' },
  { id: 'review', label: 'In Review', tint: '#F5F5F5' },
  { id: 'done', label: 'Done', tint: '#F5F5F5' },
];

function createCollabId(prefix: string): string {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
}

export const CollabTasksTab: React.FC<CollabTasksTabProps> = ({ data, updateWorkspace }) => {
  const { toast } = useToast();
  const currentUser = data.members.find((m) => m.isCurrentUser) ?? data.members[0];

  const [viewMode, setViewMode] = useState<'kanban' | 'list'>('kanban');
  const [scope, setScope] = useState<TaskScopeFilter>('all');
  const [search, setSearch] = useState('');
  const [priorityFilter, setPriorityFilter] = useState<'all' | PriorityLevel>('all');
  const [draggedTaskId, setDraggedTaskId] = useState<string | null>(null);

  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingTaskId, setEditingTaskId] = useState<string | null>(null);

  // Form state
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [status, setStatus] = useState<WorkspaceTaskStatus>('todo');
  const [priority, setPriority] = useState<PriorityLevel>('medium');
  const [dueDate, setDueDate] = useState(offsetISODate(5));
  const [assigneeIds, setAssigneeIds] = useState<string[]>(currentUser ? [currentUser.id] : []);
  const [subtasks, setSubtasks] = useState<WorkspaceSubtask[]>([]);
  const [newSubtaskTitle, setNewSubtaskTitle] = useState('');
  const [newComment, setNewComment] = useState('');
  const [newAttachmentName, setNewAttachmentName] = useState('');

  const membersById = useMemo(
    () => new Map(data.members.map((m) => [m.id, m])),
    [data.members]
  );

  const editingTask = editingTaskId
    ? data.tasks.find((t) => t.id === editingTaskId) ?? null
    : null;

  const filteredTasks = useMemo(() => {
    const q = search.trim().toLowerCase();
    return data.tasks.filter((task) => {
      const done = isTaskDone(task.status);
      const overdue = !done && isOverdueISO(task.dueDate);
      const isMine = currentUser ? task.assigneeIds.includes(currentUser.id) : false;

      if (scope === 'mine' && !isMine) return false;
      if (scope === 'others' && (isMine || task.assigneeIds.length === 0)) return false;
      if (scope === 'completed' && !done) return false;
      if (scope === 'overdue' && !overdue) return false;

      if (priorityFilter !== 'all' && task.priority !== priorityFilter) return false;
      if (
        q &&
        !task.title.toLowerCase().includes(q) &&
        !task.description.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [data.tasks, scope, priorityFilter, search, currentUser]);

  const stats = useMemo(() => {
    const total = data.tasks.length;
    const completed = data.tasks.filter((t) => isTaskDone(t.status)).length;
    const overdue = data.tasks.filter(
      (t) => !isTaskDone(t.status) && isOverdueISO(t.dueDate)
    ).length;
    const pct = total === 0 ? 0 : Math.round((completed / total) * 100);
    return { total, completed, pending: total - completed, overdue, pct };
  }, [data.tasks]);

  const openCreateTask = (defaultStatus: WorkspaceTaskStatus = 'todo') => {
    setEditingTaskId(null);
    setTitle('');
    setDescription('');
    setStatus(defaultStatus);
    setPriority('medium');
    setDueDate(offsetISODate(5));
    setAssigneeIds(currentUser ? [currentUser.id] : []);
    setSubtasks([]);
    setNewSubtaskTitle('');
    setNewComment('');
    setNewAttachmentName('');
    setDialogOpen(true);
  };

  const openEditTask = (task: CollabTask) => {
    setEditingTaskId(task.id);
    setTitle(task.title);
    setDescription(task.description);
    setStatus(task.status);
    setPriority(task.priority);
    setDueDate(task.dueDate);
    setAssigneeIds(task.assigneeIds);
    setSubtasks(task.subtasks);
    setNewSubtaskTitle('');
    setNewComment('');
    setNewAttachmentName('');
    setDialogOpen(true);
  };

  const toggleAssignee = (memberId: string) => {
    setAssigneeIds((prev) =>
      prev.includes(memberId) ? prev.filter((id) => id !== memberId) : [...prev, memberId]
    );
  };

  const handleMoveStatus = (taskId: string, nextStatus: WorkspaceTaskStatus) => {
    const target = data.tasks.find((t) => t.id === taskId);
    if (!target || target.status === nextStatus) return;
    const actorName = currentUser?.name.replace(/\s*\(.*?\)/, '') ?? 'You';
    const done = isTaskDone(nextStatus);

    updateWorkspace((prev) => ({
      ...prev,
      tasks: prev.tasks.map((t) =>
        t.id === taskId
          ? {
              ...t,
              status: nextStatus,
              updatedAt: toISODate(new Date()),
              activity: [
                {
                  id: `ta-${Date.now()}`,
                  memberId: currentUser?.id ?? 'owner',
                  text: `moved task to ${TASK_STATUS_META[nextStatus].label}`,
                  timestamp: getCollabTimestamp(),
                },
                ...t.activity,
              ],
            }
          : t
      ),
      activity: [
        createActivityEvent(
          done ? 'task_completed' : 'task_assigned',
          currentUser?.id ?? 'owner',
          actorName,
          done
            ? 'completed task'
            : `moved task to ${TASK_STATUS_META[nextStatus].label}`,
          target.title
        ),
        ...prev.activity,
      ].slice(0, 60),
    }));
  };

  const handleSaveTask = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanTitle = title.trim();
    if (!cleanTitle) return;
    const today = toISODate(new Date());
    const actorName = currentUser?.name.replace(/\s*\(.*?\)/, '') ?? 'You';

    if (editingTask) {
      const deadlineChanged = editingTask.dueDate !== dueDate;
      const doneTransition = !isTaskDone(editingTask.status) && isTaskDone(status);

      updateWorkspace((prev) => ({
        ...prev,
        tasks: prev.tasks.map((t) =>
          t.id === editingTask.id
            ? {
                ...t,
                title: cleanTitle,
                description: description.trim(),
                status,
                priority,
                dueDate,
                assigneeIds,
                subtasks,
                updatedAt: today,
                activity: [
                  {
                    id: `ta-${Date.now()}`,
                    memberId: currentUser?.id ?? 'owner',
                    text: deadlineChanged
                      ? `updated deadline to ${formatShortDate(dueDate)}`
                      : 'updated task details',
                    timestamp: getCollabTimestamp(),
                  },
                  ...t.activity,
                ],
              }
            : t
        ),
        activity: [
          createActivityEvent(
            doneTransition
              ? 'task_completed'
              : deadlineChanged
              ? 'deadline_updated'
              : 'task_assigned',
            currentUser?.id ?? 'owner',
            actorName,
            doneTransition
              ? 'completed task'
              : deadlineChanged
              ? `updated deadline (${formatShortDate(dueDate)}) for`
              : 'updated task',
            cleanTitle
          ),
          ...prev.activity,
        ].slice(0, 60),
      }));
      toast({ title: 'Task updated', description: cleanTitle, variant: 'success' });
    } else {
      const nextTask: CollabTask = {
        id: createCollabId('ctask'),
        title: cleanTitle,
        description: description.trim(),
        status,
        priority,
        dueDate,
        assigneeIds,
        subtasks,
        comments: [],
        attachments: [],
        activity: [
          {
            id: createCollabId('ta'),
            memberId: currentUser?.id ?? 'owner',
            text: 'created this task',
            timestamp: getCollabTimestamp(),
          },
        ],
        createdAt: today,
        updatedAt: today,
      };
      updateWorkspace((prev) => ({
        ...prev,
        tasks: [nextTask, ...prev.tasks],
        activity: [
          createActivityEvent(
            'task_created',
            currentUser?.id ?? 'owner',
            actorName,
            'created task',
            cleanTitle
          ),
          ...prev.activity,
        ].slice(0, 60),
      }));
      toast({ title: 'Task created', description: cleanTitle, variant: 'success' });
    }
    setDialogOpen(false);
  };

  const handleDeleteTask = (task: CollabTask) => {
    updateWorkspace((prev) => ({
      ...prev,
      tasks: prev.tasks.filter((t) => t.id !== task.id),
      activity: [
        createActivityEvent(
          'task_created',
          currentUser?.id ?? 'owner',
          currentUser?.name.replace(/\s*\(.*?\)/, '') ?? 'You',
          'deleted task',
          task.title
        ),
        ...prev.activity,
      ].slice(0, 60),
    }));
    setDialogOpen(false);
    toast({ title: 'Task deleted', description: task.title });
  };

  const handleAddSubtask = () => {
    const clean = newSubtaskTitle.trim();
    if (!clean) return;
    setSubtasks((prev) => [
      ...prev,
      { id: `sub-${Date.now()}`, title: clean, completed: false },
    ]);
    setNewSubtaskTitle('');
  };

  const handleAddComment = () => {
    if (!editingTask || !newComment.trim()) return;
    const text = newComment.trim();
    updateWorkspace((prev) => ({
      ...prev,
      tasks: prev.tasks.map((t) =>
        t.id === editingTask.id
          ? {
              ...t,
              comments: [
                ...t.comments,
                {
                  id: `tc-${Date.now()}`,
                  memberId: currentUser?.id ?? 'owner',
                  content: text,
                  createdAt: getCollabTimestamp(),
                },
              ],
            }
          : t
      ),
    }));
    setNewComment('');
  };

  const handleAddAttachment = () => {
    if (!editingTask || !newAttachmentName.trim()) return;
    const name = newAttachmentName.trim();
    const ext = name.split('.').pop()?.toLowerCase() ?? '';
    const kind: CollabFileKind =
      ext === 'pdf'
        ? 'pdf'
        : ['png', 'jpg', 'jpeg', 'webp'].includes(ext)
        ? 'image'
        : ['xls', 'xlsx', 'csv'].includes(ext)
        ? 'excel'
        : ['ppt', 'pptx'].includes(ext)
        ? 'ppt'
        : ext === 'zip'
        ? 'archive'
        : 'doc';

    updateWorkspace((prev) => ({
      ...prev,
      tasks: prev.tasks.map((t) =>
        t.id === editingTask.id
          ? {
              ...t,
              attachments: [
                ...t.attachments,
                {
                  id: `att-${Date.now()}`,
                  name,
                  size: 'Preview file',
                  kind,
                  uploadedBy: currentUser?.name.replace(/\s*\(.*?\)/, '') ?? 'You',
                },
              ],
            }
          : t
      ),
    }));
    setNewAttachmentName('');
    toast({ title: 'Attachment added (preview)', description: name });
  };

  const scopeButtons: { id: TaskScopeFilter; label: string }[] = [
    { id: 'all', label: 'All tasks' },
    { id: 'mine', label: 'My tasks' },
    { id: 'others', label: 'Assigned to others' },
    { id: 'completed', label: 'Completed' },
    { id: 'overdue', label: 'Overdue' },
  ];

  const donutR = 38;
  const donutC = 2 * Math.PI * donutR;
  const donutOff = donutC * (1 - stats.pct / 100);

  return (
    <div className="space-y-5">
      {/* Toolbar & Filters */}
      <div className="space-y-3 rounded-xl border border-[var(--pf-border-default)] bg-[var(--pf-bg-elevated)] p-3.5 shadow-[var(--pf-shadow-sm)]">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative w-full sm:w-64">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[var(--pf-text-muted)]" />
              <Input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search team tasks..."
                className="pl-8"
              />
            </div>

            <div className="w-36">
              <Select
                aria-label="Filter by priority"
                value={priorityFilter}
                onChange={(e) => setPriorityFilter(e.target.value as 'all' | PriorityLevel)}
              >
                <option value="all">All priorities</option>
                <option value="urgent">Urgent</option>
                <option value="high">High</option>
                <option value="medium">Medium</option>
                <option value="low">Low</option>
              </Select>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <div className="inline-flex rounded-lg border border-[var(--pf-border-default)] bg-[var(--pf-bg-secondary)] p-0.5">
              <button
                type="button"
                onClick={() => setViewMode('kanban')}
                className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                  viewMode === 'kanban'
                    ? 'bg-[var(--pf-bg-elevated)] text-[var(--pf-text-primary)] shadow-[var(--pf-shadow-sm)]'
                    : 'text-[var(--pf-text-secondary)] hover:text-[var(--pf-text-primary)]'
                }`}
              >
                <LayoutGrid className="h-3.5 w-3.5" />
                <span>Board</span>
              </button>
              <button
                type="button"
                onClick={() => setViewMode('list')}
                className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                  viewMode === 'list'
                    ? 'bg-[var(--pf-bg-elevated)] text-[var(--pf-text-primary)] shadow-[var(--pf-shadow-sm)]'
                    : 'text-[var(--pf-text-secondary)] hover:text-[var(--pf-text-primary)]'
                }`}
              >
                <List className="h-3.5 w-3.5" />
                <span>List</span>
              </button>
            </div>

            <Button size="sm" onClick={() => openCreateTask('todo')}>
              <Plus className="h-3.5 w-3.5" />
              <span>New Task</span>
            </Button>
          </div>
        </div>

        {/* Scope Filter Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[var(--pf-border-default)] pt-3">
          <div className="flex flex-wrap items-center gap-1.5">
            {scopeButtons.map((btn) => (
              <button
                key={btn.id}
                type="button"
                onClick={() => setScope(btn.id)}
                className={`rounded-lg px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                  scope === btn.id
                    ? 'bg-[var(--pf-inverted-bg)] text-[var(--pf-inverted-text)] shadow-[var(--pf-shadow-sm)]'
                    : 'bg-[var(--pf-bg-secondary)]/75 text-[var(--pf-text-secondary)] hover:bg-[var(--pf-bg-selected)] hover:text-[var(--pf-text-primary)]'
                }`}
              >
                {btn.label}
              </button>
            ))}
          </div>
          <span className="font-mono text-[11px] text-[var(--pf-text-muted)] tabular-nums">
            {filteredTasks.length} of {data.tasks.length} tasks
          </span>
        </div>
      </div>

      {/* Main Board / List + Productivity Summary Rail */}
      <div className="grid grid-cols-1 gap-5 xl:grid-cols-12">
        <div className="xl:col-span-9">
          {viewMode === 'kanban' ? (
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2 2xl:grid-cols-4">
              {BOARD_COLUMNS.map((col) => {
                const colTasks = filteredTasks.filter((t) =>
                  col.id === 'todo'
                    ? t.status === 'todo' || t.status === 'backlog'
                    : t.status === col.id
                );

                return (
                  <div
                    key={col.id}
                    onDragOver={(e) => e.preventDefault()}
                    onDrop={() => {
                      if (draggedTaskId) {
                        handleMoveStatus(draggedTaskId, col.id);
                        setDraggedTaskId(null);
                      }
                    }}
                    className="flex min-h-[260px] flex-col rounded-2xl border border-[var(--pf-border-default)] bg-[var(--pf-bg-elevated)]/90 p-3"
                  >
                    <div className="mb-3 flex items-center justify-between gap-2 px-1">
                      <div className="flex items-center gap-2">
                        <span
                          className="h-2.5 w-2.5 rounded-full"
                          style={{ backgroundColor: col.tint, border: '1px solid var(--pf-border-hover)' }}
                        />
                        <h4 className="font-display text-xs font-bold text-[var(--pf-text-primary)]">
                          {col.label}
                        </h4>
                        <span className="font-mono text-[11px] text-[var(--pf-text-muted)] tabular-nums">
                          {colTasks.length}
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() => openCreateTask(col.id)}
                        aria-label={`Add task to ${col.label}`}
                        className="rounded-md p-1 text-[var(--pf-text-muted)] hover:bg-[var(--pf-bg-selected)] hover:text-[var(--pf-text-primary)] cursor-pointer"
                      >
                        <Plus className="h-3.5 w-3.5" />
                      </button>
                    </div>

                    <div className="space-y-2.5 flex-1">
                      {colTasks.length === 0 ? (
                        <div className="rounded-xl border border-dashed border-[var(--pf-border-default)] px-3 py-6 text-center text-[11px] text-[var(--pf-text-muted)]">
                          Drop task here
                        </div>
                      ) : (
                        colTasks.map((task) => {
                          const pMeta = PRIORITY_META[task.priority];
                          const done = isTaskDone(task.status);
                          const overdue = !done && isOverdueISO(task.dueDate);
                          const doneSubs = task.subtasks.filter((s) => s.completed).length;
                          const taskPct =
                            task.subtasks.length === 0
                              ? done
                                ? 100
                                : 0
                              : Math.round((doneSubs / task.subtasks.length) * 100);
                          const assignees = task.assigneeIds
                            .map((id) => membersById.get(id))
                            .filter((m): m is NonNullable<typeof m> => Boolean(m));

                          return (
                            <div
                              key={task.id}
                              draggable
                              onDragStart={() => setDraggedTaskId(task.id)}
                              onClick={() => openEditTask(task)}
                              className="rounded-xl border border-[var(--pf-border-default)] bg-[var(--pf-bg-elevated)] p-3.5 shadow-[var(--pf-shadow-sm)] transition-all hover:border-[var(--pf-border-hover)] hover:shadow-[var(--pf-shadow-md)] cursor-pointer"
                            >
                              <div className="flex items-start justify-between gap-2">
                                <p
                                  className={`text-xs font-semibold leading-snug ${
                                    done
                                      ? 'line-through text-[var(--pf-text-muted)]'
                                      : 'text-[var(--pf-text-primary)]'
                                  }`}
                                >
                                  {task.title}
                                </p>
                              </div>

                              {task.description && (
                                <p className="mt-1 line-clamp-2 text-[11px] leading-relaxed text-[var(--pf-text-secondary)]">
                                  {task.description}
                                </p>
                              )}

                              <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
                                <Badge variant={pMeta.variant}>{pMeta.label}</Badge>
                                <span
                                  className={`inline-flex items-center gap-1 font-mono text-[10px] tabular-nums ${
                                    overdue
                                      ? 'font-semibold text-[var(--ph-error-ink)]'
                                      : isTodayISO(task.dueDate)
                                      ? 'font-semibold text-[var(--pf-text-primary)]'
                                      : 'text-[var(--pf-text-muted)]'
                                  }`}
                                >
                                  <Calendar className="h-3 w-3" />
                                  {overdue ? `Overdue · ${formatShortDate(task.dueDate)}` : formatShortDate(task.dueDate)}
                                </span>
                              </div>

                              {task.subtasks.length > 0 && (
                                <div className="mt-2.5 space-y-1">
                                  <div className="flex items-center justify-between text-[10px] text-[var(--pf-text-muted)] tabular-nums">
                                    <span>Progress</span>
                                    <span>
                                      {doneSubs}/{task.subtasks.length} ({taskPct}%)
                                    </span>
                                  </div>
                                  <div className="h-1.5 w-full overflow-hidden rounded-full bg-[var(--pf-bg-secondary)]">
                                    <div
                                      className="h-full rounded-full bg-[var(--pf-primary)]"
                                      style={{ width: `${taskPct}%` }}
                                    />
                                  </div>
                                </div>
                              )}

                              <div className="mt-3 flex items-center justify-between gap-2 border-t border-[var(--pf-border-default)] pt-2.5">
                                <CollabAvatarGroup members={assignees} max={3} size="xs" />
                                <div className="flex items-center gap-2 text-[10px] text-[var(--pf-text-muted)] tabular-nums">
                                  {task.comments.length > 0 && (
                                    <span className="inline-flex items-center gap-0.5">
                                      <MessageSquare className="h-3 w-3" />
                                      {task.comments.length}
                                    </span>
                                  )}
                                  {task.attachments.length > 0 && (
                                    <span className="inline-flex items-center gap-0.5">
                                      <Paperclip className="h-3 w-3" />
                                      {task.attachments.length}
                                    </span>
                                  )}
                                </div>
                              </div>
                            </div>
                          );
                        })
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          ) : filteredTasks.length === 0 ? (
            <EmptyState
              icon={<CheckSquare className="h-5 w-5" />}
              title="No matching team tasks"
              description="Try another filter or create a new team task for this workspace."
              action={
                <Button size="sm" onClick={() => openCreateTask('todo')}>
                  <Plus className="h-3.5 w-3.5" />
                  New Task
                </Button>
              }
            />
          ) : (
            <div className="overflow-hidden rounded-2xl border border-[var(--pf-border-default)] bg-[var(--pf-bg-elevated)] shadow-[var(--pf-shadow-sm)]">
              <div className="divide-y divide-[var(--pf-border-default)]">
                {filteredTasks.map((task) => {
                  const done = isTaskDone(task.status);
                  const overdue = !done && isOverdueISO(task.dueDate);
                  const pMeta = PRIORITY_META[task.priority];
                  const assignees = task.assigneeIds
                    .map((id) => membersById.get(id))
                    .filter((m): m is NonNullable<typeof m> => Boolean(m));
                  const doneSubs = task.subtasks.filter((s) => s.completed).length;

                  return (
                    <div
                      key={task.id}
                      className="flex flex-col gap-3 p-4 transition-colors hover:bg-[var(--ph-bg-subtle)] sm:flex-row sm:items-center sm:justify-between"
                    >
                      <div className="flex min-w-0 items-start gap-3">
                        <button
                          type="button"
                          onClick={() =>
                            handleMoveStatus(task.id, done ? 'todo' : 'done')
                          }
                          aria-label={`Toggle ${task.title}`}
                          className={`mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded border transition-colors cursor-pointer ${
                            done
                              ? 'border-[var(--pf-inverted-bg)] bg-[var(--pf-inverted-bg)] text-[var(--pf-inverted-text)]'
                              : 'border-[var(--pf-border-hover)] hover:border-[var(--pf-primary)]'
                          }`}
                        >
                          {done && <Check className="h-3 w-3" />}
                        </button>
                        <div className="min-w-0">
                          <button
                            type="button"
                            onClick={() => openEditTask(task)}
                            className={`text-left text-sm font-semibold hover:text-[var(--pf-primary-hover)] hover:underline cursor-pointer ${
                              done
                                ? 'line-through text-[var(--pf-text-muted)]'
                                : 'text-[var(--pf-text-primary)]'
                            }`}
                          >
                            {task.title}
                          </button>
                          <div className="mt-1 flex flex-wrap items-center gap-3 text-[11px] text-[var(--pf-text-muted)]">
                            {task.subtasks.length > 0 && (
                              <span className="font-mono tabular-nums">
                                {doneSubs}/{task.subtasks.length} subtasks
                              </span>
                            )}
                            {task.comments.length > 0 && (
                              <span>{task.comments.length} comments</span>
                            )}
                            {task.attachments.length > 0 && (
                              <span>{task.attachments.length} files</span>
                            )}
                          </div>
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-2.5">
                        <CollabAvatarGroup members={assignees} max={3} size="xs" />
                        <Badge variant={pMeta.variant}>{pMeta.label}</Badge>
                        <Select
                          aria-label={`Status for ${task.title}`}
                          value={task.status}
                          onChange={(e) =>
                            handleMoveStatus(task.id, e.target.value as WorkspaceTaskStatus)
                          }
                          className="h-7 w-28 text-xs"
                        >
                          {TASK_STATUS_ORDER.map((s) => (
                            <option key={s} value={s}>
                              {TASK_STATUS_META[s].label}
                            </option>
                          ))}
                        </Select>
                        <span
                          className={`font-mono text-xs tabular-nums ${
                            overdue ? 'font-semibold text-[var(--ph-error-ink)]' : 'text-[var(--pf-text-secondary)]'
                          }`}
                        >
                          {overdue ? `Overdue · ${formatShortDate(task.dueDate)}` : formatShortDate(task.dueDate)}
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        {/* Right Productivity Overview Rail */}
        <div className="space-y-4 xl:col-span-3">
          <div className="rounded-2xl border border-[var(--pf-border-default)] bg-[var(--pf-bg-elevated)] p-5 shadow-[var(--pf-shadow-sm)]">
            <h4 className="font-display text-sm font-bold text-[var(--pf-text-primary)]">
              Productivity Overview
            </h4>
            <p className="mt-0.5 text-[11px] text-[var(--pf-text-secondary)]">
              Live progress across this workspace
            </p>
            <div className="my-5 flex justify-center">
              <div className="relative flex h-28 w-28 items-center justify-center">
                <svg className="h-28 w-28 -rotate-90" viewBox="0 0 100 100" aria-hidden="true">
                  <circle cx="50" cy="50" r={donutR} fill="none" stroke="#F5F5F5" strokeWidth="10" />
                  <circle
                    cx="50"
                    cy="50"
                    r={donutR}
                    fill="none"
                    stroke="#111111"
                    strokeWidth="10"
                    strokeLinecap="round"
                    strokeDasharray={donutC}
                    strokeDashoffset={donutOff}
                    className="transition-all duration-500"
                  />
                </svg>
                <div className="absolute inset-0 flex flex-col items-center justify-center">
                  <span className="font-display text-xl font-bold text-[var(--pf-text-primary)] tabular-nums">
                    {stats.pct}%
                  </span>
                  <span className="text-[10px] text-[var(--pf-text-muted)]">Done</span>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2 text-xs">
              <div className="rounded-xl bg-[var(--ph-mint-soft)]/70 p-2.5">
                <p className="text-[10px] text-[var(--ph-mint-ink)]">Completed</p>
                <p className="font-display text-lg font-bold text-[var(--pf-text-primary)] tabular-nums">
                  {stats.completed}
                </p>
              </div>
              <div className="rounded-xl bg-[var(--ph-peach-soft)]/70 p-2.5">
                <p className="text-[10px] text-[var(--ph-peach-ink)]">Overdue</p>
                <p className="font-display text-lg font-bold text-[var(--pf-text-primary)] tabular-nums">
                  {stats.overdue}
                </p>
              </div>
            </div>
          </div>

          <div className="rounded-2xl border border-[var(--pf-border-default)] bg-[var(--pf-bg-elevated)] p-5 shadow-[var(--pf-shadow-sm)]">
            <h4 className="font-display text-sm font-bold text-[var(--pf-text-primary)]">
              Team Contributors
            </h4>
            <div className="mt-3 space-y-2.5">
              {data.members.slice(0, 5).map((m) => {
                const count = data.tasks.filter((t) => t.assigneeIds.includes(m.id)).length;
                return (
                  <div key={m.id} className="flex items-center justify-between gap-2 text-xs">
                    <div className="flex min-w-0 items-center gap-2">
                      <CollabAvatar member={m} size="xs" showStatus />
                      <span className="truncate font-medium text-[var(--pf-text-primary)]">
                        {m.name.replace(/\s*\(.*?\)/, '')}
                      </span>
                    </div>
                    <span className="shrink-0 font-mono text-[11px] text-[var(--pf-text-muted)] tabular-nums">
                      {count} task{count === 1 ? '' : 's'}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>

      {/* Create / Edit Rich Team Task Modal */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogTitle>{editingTask ? 'Edit Team Task' : 'Create Team Task'}</DialogTitle>
          <DialogDescription>
            Assign one or more team members, manage checklists, and track task comments and activity.
          </DialogDescription>

          <form onSubmit={handleSaveTask} className="mt-4 space-y-4">
            <div className="space-y-1.5">
              <label htmlFor="ctask-title" className="text-xs font-medium text-[var(--pf-text-secondary)]">
                Task Title
              </label>
              <Input
                id="ctask-title"
                required
                placeholder="e.g. Review API retry backoff policy"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="ctask-desc" className="text-xs font-medium text-[var(--pf-text-secondary)]">
                Description
              </label>
              <Textarea
                id="ctask-desc"
                rows={3}
                placeholder="Outline goals, acceptance criteria, or context..."
                value={description}
                onChange={(e) => setDescription(e.target.value)}
              />
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <div className="space-y-1.5">
                <label htmlFor="ctask-status" className="text-xs font-medium text-[var(--pf-text-secondary)]">
                  Status
                </label>
                <Select
                  id="ctask-status"
                  value={status}
                  onChange={(e) => setStatus(e.target.value as WorkspaceTaskStatus)}
                >
                  {TASK_STATUS_ORDER.map((s) => (
                    <option key={s} value={s}>
                      {TASK_STATUS_META[s].label}
                    </option>
                  ))}
                </Select>
              </div>
              <div className="space-y-1.5">
                <label htmlFor="ctask-priority" className="text-xs font-medium text-[var(--pf-text-secondary)]">
                  Priority
                </label>
                <Select
                  id="ctask-priority"
                  value={priority}
                  onChange={(e) => setPriority(e.target.value as PriorityLevel)}
                >
                  <option value="low">Low</option>
                  <option value="medium">Medium</option>
                  <option value="high">High</option>
                  <option value="urgent">Urgent</option>
                </Select>
              </div>
              <div className="space-y-1.5">
                <label htmlFor="ctask-due" className="text-xs font-medium text-[var(--pf-text-secondary)]">
                  Deadline
                </label>
                <Input
                  id="ctask-due"
                  type="date"
                  value={dueDate}
                  onChange={(e) => setDueDate(e.target.value)}
                />
              </div>
            </div>

            {/* Multiple Assignees */}
            <div className="space-y-1.5">
              <p className="text-xs font-medium text-[var(--pf-text-secondary)]">
                Assign Members ({assigneeIds.length})
              </p>
              <div className="flex flex-wrap gap-2">
                {data.members.map((member) => {
                  const selected = assigneeIds.includes(member.id);
                  return (
                    <button
                      key={member.id}
                      type="button"
                      onClick={() => toggleAssignee(member.id)}
                      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-medium transition-all cursor-pointer ${
                        selected
                          ? 'border-[var(--pf-primary)] bg-[var(--pf-bg-selected)] text-[var(--pf-text-primary)]'
                          : 'border-[var(--pf-border-default)] bg-[var(--pf-bg-elevated)] text-[var(--pf-text-secondary)] hover:border-[var(--pf-border-hover)]'
                      }`}
                    >
                      <CollabAvatar member={member} size="xs" />
                      <span>{member.name.replace(/\s*\(.*?\)/, '')}</span>
                      {selected && <Check className="h-3 w-3" />}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Subtasks / Checklists */}
            <div className="space-y-2 rounded-xl border border-[var(--pf-border-default)] bg-[var(--ph-bg-subtle)] p-3.5">
              <p className="text-xs font-semibold text-[var(--pf-text-primary)]">
                Subtasks &amp; Checklist ({subtasks.filter((s) => s.completed).length}/{subtasks.length})
              </p>
              <div className="space-y-1.5">
                {subtasks.map((sub) => (
                  <div key={sub.id} className="flex items-center justify-between gap-2 text-xs">
                    <label className="flex items-center gap-2 cursor-pointer min-w-0">
                      <input
                        type="checkbox"
                        checked={sub.completed}
                        onChange={() =>
                          setSubtasks((prev) =>
                            prev.map((item) =>
                              item.id === sub.id
                                ? { ...item, completed: !item.completed }
                                : item
                            )
                          )
                        }
                        className="accent-[var(--pf-primary)]"
                      />
                      <span
                        className={`truncate ${
                          sub.completed ? 'line-through text-[var(--pf-text-muted)]' : 'text-[var(--pf-text-primary)]'
                        }`}
                      >
                        {sub.title}
                      </span>
                    </label>
                    <button
                      type="button"
                      onClick={() => setSubtasks((prev) => prev.filter((item) => item.id !== sub.id))}
                      aria-label={`Remove subtask ${sub.title}`}
                      className="text-[var(--pf-text-muted)] hover:text-[var(--ph-error-ink)] cursor-pointer"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ))}
              </div>
              <div className="flex gap-2 pt-1">
                <Input
                  placeholder="Add checklist item..."
                  value={newSubtaskTitle}
                  onChange={(e) => setNewSubtaskTitle(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      handleAddSubtask();
                    }
                  }}
                  className="bg-[var(--pf-bg-elevated)]"
                />
                <Button type="button" variant="outline" size="sm" onClick={handleAddSubtask}>
                  Add
                </Button>
              </div>
            </div>

            {/* Comments, Attachments & Activity (when editing an existing task) */}
            {editingTask && (
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div className="space-y-2 rounded-xl border border-[var(--pf-border-default)] p-3.5">
                  <p className="text-xs font-semibold text-[var(--pf-text-primary)]">
                    Comments ({editingTask.comments.length})
                  </p>
                  <div className="max-h-36 space-y-2 overflow-y-auto">
                    {editingTask.comments.length === 0 ? (
                      <p className="text-[11px] text-[var(--pf-text-muted)]">No comments yet.</p>
                    ) : (
                      editingTask.comments.map((c) => {
                        const author = membersById.get(c.memberId);
                        return (
                          <div key={c.id} className="rounded-lg bg-[var(--ph-bg-subtle)] p-2 text-xs">
                            <div className="flex items-center justify-between gap-2">
                              <span className="font-semibold text-[var(--pf-text-primary)]">
                                {author?.name.replace(/\s*\(.*?\)/, '') ?? 'Member'}
                              </span>
                              <span className="text-[10px] text-[var(--pf-text-muted)]">
                                {c.createdAt}
                              </span>
                            </div>
                            <p className="mt-0.5 text-[var(--pf-text-secondary)]">{c.content}</p>
                          </div>
                        );
                      })
                    )}
                  </div>
                  <div className="flex gap-1.5">
                    <Input
                      placeholder="Write a comment..."
                      value={newComment}
                      onChange={(e) => setNewComment(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault();
                          handleAddComment();
                        }
                      }}
                    />
                    <Button type="button" variant="outline" size="icon" onClick={handleAddComment}>
                      <Send className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                </div>

                <div className="space-y-3">
                  <div className="space-y-2 rounded-xl border border-[var(--pf-border-default)] p-3.5">
                    <p className="text-xs font-semibold text-[var(--pf-text-primary)]">
                      Attachments ({editingTask.attachments.length})
                    </p>
                    <div className="space-y-1.5">
                      {editingTask.attachments.map((att) => (
                        <div
                          key={att.id}
                          className="flex items-center justify-between gap-2 rounded-lg bg-[var(--ph-bg-subtle)] px-2.5 py-1.5 text-[11px]"
                        >
                          <span className="inline-flex min-w-0 items-center gap-1.5">
                            <Paperclip className="h-3 w-3 shrink-0 text-[var(--pf-primary)]" />
                            <span className="truncate font-medium">{att.name}</span>
                          </span>
                          <span className="shrink-0 text-[var(--pf-text-muted)]">{att.size}</span>
                        </div>
                      ))}
                    </div>
                    <div className="flex gap-1.5">
                      <Input
                        placeholder="spec-v2.pdf"
                        value={newAttachmentName}
                        onChange={(e) => setNewAttachmentName(e.target.value)}
                      />
                      <Button type="button" variant="outline" size="sm" onClick={handleAddAttachment}>
                        Attach
                      </Button>
                    </div>
                  </div>

                  {editingTask.activity.length > 0 && (
                    <div className="space-y-1.5 rounded-xl border border-[var(--pf-border-default)] p-3.5">
                      <p className="text-xs font-semibold text-[var(--pf-text-primary)]">
                        Task History
                      </p>
                      <div className="max-h-24 space-y-1 overflow-y-auto text-[11px] text-[var(--pf-text-secondary)]">
                        {editingTask.activity.map((act) => {
                          const actor = membersById.get(act.memberId);
                          return (
                            <p key={act.id}>
                              <span className="font-medium text-[var(--pf-text-primary)]">
                                {actor?.name.replace(/\s*\(.*?\)/, '') ?? 'Member'}
                              </span>{' '}
                              {act.text}{' '}
                              <span className="text-[var(--pf-text-muted)]">· {act.timestamp}</span>
                            </p>
                          );
                        })}
                      </div>
                    </div>
                  )}
                </div>
              </div>
            )}

            <div className="flex items-center justify-between gap-2 border-t border-[var(--pf-border-default)] pt-4">
              {editingTask ? (
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => handleDeleteTask(editingTask)}
                  className="text-[var(--ph-error-ink)] hover:bg-[var(--ph-error-soft)]"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  Delete Task
                </Button>
              ) : (
                <span />
              )}
              <div className="flex items-center gap-2">
                <Button type="button" variant="ghost" size="sm" onClick={() => setDialogOpen(false)}>
                  Cancel
                </Button>
                <Button type="submit" size="sm">
                  {editingTask ? 'Save Changes' : 'Create Task'}
                </Button>
              </div>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
};
