import React, { useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  Calendar,
  Check,
  CheckSquare,
  Edit3,
  ExternalLink,
  FileText,
  FolderKanban,
  GitBranch,
  GitCommit,
  Plus,
  Trash2,
  User,
  Users,
} from 'lucide-react';
import type { WorkspaceTask, WorkspaceTaskStatus } from '../types/domain';
import { formatFullDate, formatShortDate, isOverdueISO, isTodayISO } from '../lib/date';
import { getProjectVisual } from '../lib/projectVisuals';
import {
  isTaskDone,
  PRIORITY_META,
  PROJECT_STATUS_META,
  TASK_STATUS_META,
  TASK_STATUS_ORDER,
} from '../lib/statusMeta';
import { MOCK_IMPORTABLE_REPOS } from '../features/github/mockGitHubData';
import { useProjectMeta } from '../features/projects/projectMetaStore';
import { useAuth } from '../features/auth/AuthContext';
import { useWorkspace } from '../features/workspace/WorkspaceContext';
import { ProjectFormDialog } from '../components/projects/ProjectFormDialog';
import { TaskFormDialog } from '../components/tasks/TaskFormDialog';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../components/ui/Card';
import { ConnectionStatus } from '../components/ui/ConnectionStatus';
import { EmptyState } from '../components/ui/EmptyState';
import { Select } from '../components/ui/Select';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../components/ui/Tabs';
import { useToast } from '../components/ui/ToastProvider';

export const ProjectDetailPage: React.FC = () => {
  const { projectId } = useParams<{ projectId: string }>();
  const navigate = useNavigate();
  const { user, profile } = useAuth();
  const {
    getProjectById,
    getProjectProgress,
    tasks,
    notes,
    deleteProject,
    moveTaskStatus,
    deleteTask,
  } = useWorkspace();
  const { toast } = useToast();
  const { getMeta, deleteMeta } = useProjectMeta();

  const [editProjectOpen, setEditProjectOpen] = useState(false);
  const [taskDialogOpen, setTaskDialogOpen] = useState(false);
  const [editingTask, setEditingTask] = useState<WorkspaceTask | null>(null);

  const openNewTask = () => {
    setEditingTask(null);
    setTaskDialogOpen(true);
  };

  const openEditTask = (task: WorkspaceTask) => {
    setEditingTask(task);
    setTaskDialogOpen(true);
  };

  const project = getProjectById(projectId ?? null);
  const projectMeta = project ? getMeta(project) : null;

  const projectTasks = useMemo(
    () => tasks.filter((t) => t.projectId === projectId),
    [tasks, projectId]
  );

  const projectNotes = useMemo(
    () => notes.filter((n) => n.projectId === projectId),
    [notes, projectId]
  );

  const resourceLinks = useMemo(
    () =>
      projectNotes.flatMap((n) =>
        n.resourceLinks.map((link) => ({ ...link, noteTitle: n.title }))
      ),
    [projectNotes]
  );

  const linkedRepo = project?.githubRepo
    ? MOCK_IMPORTABLE_REPOS.find((r) => r.fullName === project.githubRepo)
    : undefined;

  const isGitHubConnected =
    user?.app_metadata?.provider === 'github' || Boolean(profile?.github_username);

  if (!project) {
    return (
      <EmptyState
        icon={<FolderKanban className="h-5 w-5" />}
        title="Project not found"
        description="This project may have been deleted or does not exist in your current workspace."
        action={
          <Button asChild variant="outline" size="sm">
            <Link to="/projects">
              <ArrowLeft className="h-3.5 w-3.5" />
              Back to My Projects
            </Link>
          </Button>
        }
      />
    );
  }

  const progress = getProjectProgress(project.id);
  const statusMeta = PROJECT_STATUS_META[project.status];
  const priorityMeta = PRIORITY_META[project.priority];
  const visual = getProjectVisual(project.category, project.id);
  const Icon = visual.Icon;

  const completedTasks = projectTasks.filter((t) => isTaskDone(t.status)).length;
  const reviewTasks = projectTasks.filter((t) => t.status === 'review').length;
  const inProgressTasks = projectTasks.filter((t) => t.status === 'in_progress').length;
  const todoTasks = projectTasks.filter(
    (t) => t.status === 'todo' || t.status === 'backlog'
  ).length;

  const handleDeleteProject = () => {
    const backTab = projectMeta?.projectType === 'collab' ? 'collab' : 'personal';
    deleteProject(project.id);
    deleteMeta(project.id);
    toast({ title: 'Project deleted', description: project.name });
    navigate(`/projects?tab=${backTab}`);
  };

  return (
    <div className="space-y-6">
      {/* Pastel Header Card */}
      <section
        className="rounded-2xl border border-[var(--ph-border)] p-5 shadow-[var(--ph-shadow-sm)] sm:p-6"
        style={{
          background: `linear-gradient(125deg, ${visual.softBg} 0%, #FFFFFF 60%)`,
        }}
      >
        <div className="flex flex-col gap-5 lg:flex-row lg:items-start lg:justify-between">
          <div className="flex items-start gap-4">
            <div
              className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-white shadow-[var(--ph-shadow-sm)]"
              style={{ color: visual.inkColor }}
            >
              <Icon className="h-6 w-6" />
            </div>

            <div className="space-y-2">
              <div className="flex flex-wrap items-center gap-2">
                <Link
                  to={`/projects?tab=${projectMeta?.projectType ?? 'personal'}`}
                  className={`inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-[11px] font-semibold transition-opacity hover:opacity-85 ${
                    projectMeta?.projectType === 'collab'
                      ? 'bg-[var(--ph-sky-soft)] text-[var(--ph-sky-ink)]'
                      : 'bg-[var(--ph-lavender-soft)] text-[var(--ph-lavender-ink)]'
                  }`}
                >
                  {projectMeta?.projectType === 'collab' ? (
                    <>
                      <Users className="h-3 w-3" />
                      <span>Collab Project</span>
                    </>
                  ) : (
                    <>
                      <User className="h-3 w-3" />
                      <span>Personal Project</span>
                    </>
                  )}
                </Link>
                <Badge variant={statusMeta.variant}>{statusMeta.label}</Badge>
                <Badge variant={priorityMeta.variant}>{priorityMeta.label} priority</Badge>
                <span className="text-xs text-[var(--ph-text-secondary)]">{project.category}</span>
              </div>

              <h2 className="font-display text-2xl font-bold tracking-tight text-[var(--ph-text-primary)]">
                {project.name}
              </h2>
              <p className="max-w-2xl text-sm leading-relaxed text-[var(--ph-text-secondary)]">
                {project.description || 'No description added for this project yet.'}
              </p>

              <div className="flex flex-wrap items-center gap-4 pt-1 text-xs text-[var(--ph-text-secondary)]">
                {projectMeta?.startDate && (
                  <span className="inline-flex items-center gap-1.5">
                    <Calendar className="h-3.5 w-3.5 text-[var(--ph-text-muted)]" />
                    Started: {formatShortDate(projectMeta.startDate)}
                  </span>
                )}
                <span className="inline-flex items-center gap-1.5">
                  <Calendar className="h-3.5 w-3.5 text-[var(--ph-text-muted)]" />
                  Deadline: {formatFullDate(project.targetDate)}
                </span>
                {project.githubRepo && (
                  <span className="inline-flex items-center gap-1.5 rounded-md bg-white/80 px-2 py-0.5 font-mono text-[11px] text-[var(--ph-text-primary)]">
                    <GitBranch className="h-3.5 w-3.5 text-[var(--ph-accent)]" />
                    {project.githubRepo}
                  </span>
                )}
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <Button
              variant="outline"
              size="sm"
              onClick={() => setEditProjectOpen(true)}
              className="bg-white/90 hover:bg-white"
            >
              <Edit3 className="h-3.5 w-3.5" />
              Edit Project
            </Button>
            <Button size="sm" onClick={openNewTask}>
              <Plus className="h-3.5 w-3.5" />
              Add Task
            </Button>
            <Button
              variant="ghost"
              size="icon"
              aria-label="Delete project"
              onClick={handleDeleteProject}
              className="text-[var(--ph-text-muted)] hover:text-[var(--ph-error)]"
            >
              <Trash2 className="h-4 w-4" />
            </Button>
          </div>
        </div>

        {/* Completion Progress */}
        <div className="mt-6 rounded-xl border border-[var(--ph-border)] bg-white/90 p-4">
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="text-xs font-semibold text-[var(--ph-text-primary)]">
                Project Completion
              </p>
              <p className="text-xs text-[var(--ph-text-secondary)]">
                {completedTasks} done · {reviewTasks} review · {inProgressTasks} in progress · {todoTasks} queued
              </p>
            </div>
            <span className="font-mono text-xl font-bold text-[var(--ph-text-primary)] tabular-nums">
              {progress}%
            </span>
          </div>
          <div className="mt-2.5 h-2 w-full overflow-hidden rounded-full bg-[var(--ph-bg-secondary)]">
            <div
              className="h-full rounded-full transition-all duration-300"
              style={{ width: `${progress}%`, backgroundColor: visual.barColor }}
            />
          </div>
        </div>

        {/* Collaborators Strip (Collab projects only) */}
        {projectMeta?.projectType === 'collab' && (
          <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#C5DDF9] bg-white/90 px-4 py-3 text-xs">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 font-semibold text-[var(--ph-sky-ink)]">
                <Users className="h-3.5 w-3.5" />
                Collaborators ({projectMeta.collaborators.length})
              </span>
              {projectMeta.collaborators.length > 0 ? (
                <div className="flex flex-wrap items-center gap-2 pl-1">
                  {projectMeta.collaborators.map((member) => (
                    <span
                      key={member.id}
                      className="rounded-md bg-[var(--ph-sky-soft)]/70 px-2 py-0.5 text-[11px] text-[var(--ph-text-primary)]"
                    >
                      <span className="font-medium">{member.name}</span>
                      <span className="text-[var(--ph-text-muted)]"> · {member.role}</span>
                    </span>
                  ))}
                </div>
              ) : (
                <span className="text-[var(--ph-text-muted)]">
                  No collaborators listed yet.
                </span>
              )}
            </div>
            <button
              type="button"
              onClick={() => setEditProjectOpen(true)}
              className="text-xs font-medium text-[var(--ph-sky-ink)] hover:underline cursor-pointer"
            >
              Manage team
            </button>
          </div>
        )}
      </section>

      {/* Tabs */}
      <Tabs defaultValue="tasks">
        <TabsList className="flex-wrap">
          <TabsTrigger value="tasks">Tasks ({projectTasks.length})</TabsTrigger>
          <TabsTrigger value="notes">Notes &amp; Resources ({projectNotes.length})</TabsTrigger>
          <TabsTrigger value="github">GitHub Activity</TabsTrigger>
          <TabsTrigger value="timeline">Timeline</TabsTrigger>
        </TabsList>

        <TabsContent value="tasks">
          {projectTasks.length === 0 ? (
            <EmptyState
              icon={<CheckSquare className="h-5 w-5" />}
              title="No tasks in this project"
              description="Break this project into actionable tasks with deadlines and subtasks."
              action={
                <Button size="sm" onClick={openNewTask}>
                  <Plus className="h-3.5 w-3.5" />
                  Add first task
                </Button>
              }
            />
          ) : (
            <Card>
              <div className="divide-y divide-[var(--ph-border)]">
                {projectTasks.map((task) => {
                  const tStatus = TASK_STATUS_META[task.status];
                  const tPriority = PRIORITY_META[task.priority];
                  const isDone = isTaskDone(task.status);
                  const doneSubs = task.subtasks.filter((s) => s.completed).length;
                  const overdue = !isDone && isOverdueISO(task.dueDate);
                  const dueToday = isTodayISO(task.dueDate);

                  return (
                    <div
                      key={task.id}
                      className="flex flex-col gap-3 p-4 transition-colors hover:bg-[#FAF8FF] sm:flex-row sm:items-center sm:justify-between"
                    >
                      <div className="flex min-w-0 items-start gap-3">
                        <button
                          type="button"
                          onClick={() =>
                            moveTaskStatus(task.id, isDone ? 'todo' : 'done')
                          }
                          aria-label={`Toggle completion for ${task.title}`}
                          className={`mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded border transition-colors cursor-pointer ${
                            isDone
                              ? 'border-[var(--ph-accent)] bg-[var(--ph-accent)] text-white'
                              : 'border-[var(--ph-border-hover)] hover:border-[var(--ph-accent)]'
                          }`}
                        >
                          {isDone && <Check className="h-3 w-3" />}
                        </button>
                        <div className="min-w-0">
                          <button
                            type="button"
                            onClick={() => openEditTask(task)}
                            className={`text-left text-sm font-medium hover:text-[var(--ph-accent-hover)] hover:underline cursor-pointer ${
                              isDone
                                ? 'line-through text-[var(--ph-text-muted)]'
                                : 'text-[var(--ph-text-primary)]'
                            }`}
                          >
                            {task.title}
                          </button>
                          {task.description && (
                            <p className="mt-0.5 text-xs text-[var(--ph-text-secondary)]">
                              {task.description}
                            </p>
                          )}
                          {task.subtasks.length > 0 && (
                            <p className="mt-1 font-mono text-[11px] text-[var(--ph-text-muted)] tabular-nums">
                              {doneSubs}/{task.subtasks.length} subtasks
                            </p>
                          )}
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-2">
                        <Select
                          aria-label={`Status for ${task.title}`}
                          value={task.status}
                          onChange={(e) =>
                            moveTaskStatus(task.id, e.target.value as WorkspaceTaskStatus)
                          }
                          className="h-7 w-28 text-xs"
                        >
                          {TASK_STATUS_ORDER.map((stage) => (
                            <option key={stage} value={stage}>
                              {TASK_STATUS_META[stage].label}
                            </option>
                          ))}
                        </Select>
                        {task.legacyStatus === 'on_hold' && (
                          <Badge variant="peach">On Hold</Badge>
                        )}
                        <span className="sr-only">{tStatus.label}</span>
                        <Badge variant={tPriority.variant}>{tPriority.label}</Badge>
                        <span
                          className={`font-mono text-xs tabular-nums ${
                            overdue
                              ? 'font-semibold text-[#B53D3D]'
                              : dueToday
                              ? 'font-semibold text-[var(--ph-accent-hover)]'
                              : 'text-[var(--ph-text-secondary)]'
                          }`}
                        >
                          {overdue
                            ? `Overdue · ${formatShortDate(task.dueDate)}`
                            : dueToday
                            ? 'Today'
                            : formatShortDate(task.dueDate)}
                        </span>
                        <Button
                          variant="ghost"
                          size="icon"
                          aria-label={`Edit ${task.title}`}
                          onClick={() => openEditTask(task)}
                          className="h-7 w-7 text-[var(--ph-text-muted)] hover:text-[var(--ph-text-primary)]"
                        >
                          <Edit3 className="h-3.5 w-3.5" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          aria-label={`Delete ${task.title}`}
                          onClick={() => {
                            deleteTask(task.id);
                            toast({ title: 'Task deleted', description: task.title });
                          }}
                          className="h-7 w-7 text-[var(--ph-text-muted)] hover:text-[var(--ph-error)]"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </Button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </Card>
          )}
        </TabsContent>

        <TabsContent value="notes" className="space-y-4">
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
            <div className="space-y-3 lg:col-span-7">
              {projectNotes.length === 0 ? (
                <EmptyState
                  icon={<FileText className="h-5 w-5" />}
                  title="No project notes yet"
                  description="Create notes linked to this project in Notes & Resources."
                  action={
                    <Button asChild variant="outline" size="sm">
                      <Link to="/notes">Go to Notes &amp; Resources</Link>
                    </Button>
                  }
                />
              ) : (
                <>
                  <div className="flex items-center justify-between px-1">
                    <span className="text-xs font-medium text-[var(--ph-text-secondary)]">
                      {projectNotes.length} project {projectNotes.length === 1 ? 'note' : 'notes'}
                    </span>
                    <Button asChild variant="outline" size="sm">
                      <Link to="/notes">Manage in Notes</Link>
                    </Button>
                  </div>
                  {projectNotes.map((note) => (
                    <Card key={note.id} className="p-4">
                      <div className="flex items-center justify-between gap-2">
                        <h4 className="font-display text-sm font-semibold text-[var(--ph-text-primary)]">
                          {note.title}
                        </h4>
                        <span className="text-[11px] text-[var(--ph-text-muted)]">
                          Updated {formatShortDate(note.updatedAt)}
                        </span>
                      </div>
                      <p className="mt-2 whitespace-pre-line text-xs leading-relaxed text-[var(--ph-text-secondary)]">
                        {note.content}
                      </p>
                    </Card>
                  ))}
                </>
              )}
            </div>

            <div className="lg:col-span-5">
              <Card>
                <CardHeader className="border-b border-[var(--ph-border)] pb-3">
                  <div>
                    <CardTitle>Linked Resources</CardTitle>
                    <CardDescription>URLs &amp; references attached to project notes</CardDescription>
                  </div>
                </CardHeader>
                <CardContent className="pt-3">
                  {resourceLinks.length === 0 ? (
                    <p className="py-4 text-center text-xs text-[var(--ph-text-muted)]">
                      No resource links attached yet.
                    </p>
                  ) : (
                    <div className="space-y-2">
                      {resourceLinks.map((link, i) => (
                        <a
                          key={`${link.url}-${i}`}
                          href={link.url}
                          target="_blank"
                          rel="noreferrer"
                          className="flex items-center justify-between gap-2 rounded-lg border border-[var(--ph-border)] px-3 py-2 text-xs hover:border-[var(--ph-border-hover)] hover:bg-[var(--ph-bg-hover)] transition-colors"
                        >
                          <div className="min-w-0">
                            <p className="truncate font-medium text-[var(--ph-text-primary)]">
                              {link.label}
                            </p>
                            <p className="truncate text-[11px] text-[var(--ph-text-muted)]">
                              From {link.noteTitle}
                            </p>
                          </div>
                          <ExternalLink className="h-3.5 w-3.5 shrink-0 text-[var(--ph-text-muted)]" />
                        </a>
                      ))}
                    </div>
                  )}
                </CardContent>
              </Card>
            </div>
          </div>
        </TabsContent>

        <TabsContent value="github">
          <Card>
            <CardHeader className="border-b border-[var(--ph-border)] pb-4">
              <div>
                <CardTitle>Repository Integration</CardTitle>
                <CardDescription>
                  {isGitHubConnected
                    ? 'Connected via GitHub OAuth'
                    : 'GitHub OAuth is not connected — showing repository metadata preview only'}
                </CardDescription>
              </div>
              <ConnectionStatus state={isGitHubConnected ? 'connected' : 'not_connected'} />
            </CardHeader>
            <CardContent className="pt-4">
              {!project.githubRepo ? (
                <EmptyState
                  icon={<GitBranch className="h-5 w-5" />}
                  title="No repository linked"
                  description="Edit this project or visit the GitHub page to link a repository."
                  action={
                    <Button variant="outline" size="sm" onClick={() => setEditProjectOpen(true)}>
                      Link repository
                    </Button>
                  }
                />
              ) : linkedRepo ? (
                <div className="space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[var(--ph-border)] bg-[#FAF8FF] p-4">
                    <div>
                      <p className="font-mono text-sm font-semibold text-[var(--ph-text-primary)]">
                        {linkedRepo.fullName}
                      </p>
                      <p className="mt-0.5 text-xs text-[var(--ph-text-secondary)]">
                        {linkedRepo.description}
                      </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-2 font-mono text-xs text-[var(--ph-text-secondary)]">
                      <span className="font-semibold text-[var(--ph-lavender-ink)]">
                        {linkedRepo.branch}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>{linkedRepo.openIssues} issues</span>
                      <span aria-hidden="true">·</span>
                      <span>{linkedRepo.openPrs} PRs</span>
                    </div>
                  </div>

                  <div className="space-y-2">
                    <p className="text-xs font-semibold text-[var(--ph-text-secondary)]">
                      Sample Commit Preview
                    </p>
                    {linkedRepo.recentCommits.map((commit) => (
                      <div
                        key={commit.sha}
                        className="flex items-center justify-between gap-3 rounded-lg border border-[var(--ph-border)] px-3 py-2 text-xs transition-colors hover:border-[var(--ph-border-hover)] hover:bg-[#FAF8FF]"
                      >
                        <div className="flex min-w-0 items-center gap-2">
                          <GitCommit className="h-3.5 w-3.5 shrink-0 text-[var(--ph-accent)]" />
                          <span className="font-mono text-[11px] text-[var(--ph-text-muted)]">
                            {commit.sha}
                          </span>
                          <span className="truncate text-[var(--ph-text-primary)]">
                            {commit.message}
                          </span>
                        </div>
                        <span className="shrink-0 text-[11px] text-[var(--ph-text-muted)]">
                          {commit.timestamp}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              ) : (
                <div className="rounded-lg border border-[var(--ph-border)] p-4 text-xs text-[var(--ph-text-secondary)]">
                  Linked repository <span className="font-mono font-medium">{project.githubRepo}</span>.
                  Connect GitHub OAuth in Settings to fetch live commits and pull requests.
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="timeline">
          <Card className="p-5">
            <div className="flex items-center justify-between border-b border-[var(--ph-border)] pb-3">
              <h4 className="font-display text-sm font-semibold text-[var(--ph-text-primary)]">
                Milestone Timeline
              </h4>
              <span className="text-[11px] text-[var(--ph-text-muted)]">
                Click any task to edit
              </span>
            </div>
            <div className="divide-y divide-[var(--ph-border)]">
              <div className="flex items-center justify-between gap-2 py-3.5">
                <div>
                  <p className="text-xs font-medium text-[var(--ph-text-primary)]">Project Created</p>
                  <p className="text-[11px] text-[var(--ph-text-muted)]">Kickoff milestone</p>
                </div>
                <span className="font-mono text-[11px] text-[var(--ph-text-muted)] tabular-nums">
                  {formatFullDate(project.createdAt)}
                </span>
              </div>
              {projectTasks
                .slice()
                .sort((a, b) => a.dueDate.localeCompare(b.dueDate))
                .map((task) => {
                  const overdue = !isTaskDone(task.status) && isOverdueISO(task.dueDate);
                  return (
                    <button
                      key={task.id}
                      type="button"
                      onClick={() => openEditTask(task)}
                      className="flex w-full items-center justify-between gap-2 py-3 text-left transition-colors hover:bg-[#FAF8FF] cursor-pointer"
                    >
                      <div className="min-w-0">
                        <p
                          className={`truncate text-xs font-medium ${
                            isTaskDone(task.status)
                              ? 'line-through text-[var(--ph-text-muted)]'
                              : 'text-[var(--ph-text-primary)]'
                          }`}
                        >
                          {task.title}
                        </p>
                        <p className="text-[11px] text-[var(--ph-text-muted)]">
                          {TASK_STATUS_META[task.status].label}
                        </p>
                      </div>
                      <span
                        className={`shrink-0 font-mono text-[11px] tabular-nums ${
                          overdue ? 'font-semibold text-[#B53D3D]' : 'text-[var(--ph-text-secondary)]'
                        }`}
                      >
                        {formatShortDate(task.dueDate)}
                      </span>
                    </button>
                  );
                })}
              <div className="flex items-center justify-between gap-2 pt-3.5">
                <div>
                  <p className="text-xs font-semibold text-[var(--ph-lavender-ink)]">
                    Target Completion Date
                  </p>
                  <p className="text-[11px] text-[var(--ph-text-secondary)]">Scheduled delivery</p>
                </div>
                <span className="font-mono text-[11px] font-semibold text-[var(--ph-lavender-ink)] tabular-nums">
                  {formatFullDate(project.targetDate)}
                </span>
              </div>
            </div>
          </Card>
        </TabsContent>
      </Tabs>

      <ProjectFormDialog
        open={editProjectOpen}
        onOpenChange={setEditProjectOpen}
        project={project}
      />
      <TaskFormDialog
        open={taskDialogOpen}
        onOpenChange={(open) => {
          setTaskDialogOpen(open);
          if (!open) setEditingTask(null);
        }}
        task={editingTask}
        defaultProjectId={project.id}
      />
    </div>
  );
};
