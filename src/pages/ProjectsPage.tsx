import React, { useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  ArrowUpRight,
  Calendar,
  ChevronRight,
  CheckSquare,
  Edit3,
  LayoutGrid,
  List,
  MoreHorizontal,
  Plus,
  Search,
  SlidersHorizontal,
  Trash2,
  User,
  Users,
} from 'lucide-react';
import type { PriorityLevel, ProjectStatus } from '../types/database';
import type { WorkspaceProject } from '../types/domain';
import { formatShortDate, isOverdueISO, isTodayISO } from '../lib/date';
import { getProjectVisual } from '../lib/projectVisuals';
import { isTaskDone, PRIORITY_META, PROJECT_STATUS_META } from '../lib/statusMeta';
import { useAuth } from '../features/auth/AuthContext';
import {
  getCollabWorkspaceForProject,
  removeCollabWorkspaceForProject,
} from '../features/collab/collabStore';
import { type ProjectType, useProjectMeta } from '../features/projects/projectMetaStore';
import { useWorkspace } from '../features/workspace/WorkspaceContext';
import { CollabAvatar } from '../components/collab/CollabAvatar';
import { ProjectFormDialog } from '../components/projects/ProjectFormDialog';
import { TaskFormDialog } from '../components/tasks/TaskFormDialog';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../components/ui/Card';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '../components/ui/DropdownMenu';
import { EmptyState } from '../components/ui/EmptyState';
import { Input } from '../components/ui/Input';
import { Select } from '../components/ui/Select';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '../components/ui/Table';
import { useToast } from '../components/ui/ToastProvider';

function getMemberInitials(name: string): string {
  return name
    .split(' ')
    .filter(Boolean)
    .map((p) => p[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();
}

export const ProjectsPage: React.FC = () => {
  const { isGuestMode } = useAuth();
  const { projects, tasks, getProjectProgress, getProjectTaskStats, deleteProject } = useWorkspace();
  const { getMeta, deleteMeta } = useProjectMeta();
  const { toast } = useToast();
  const [searchParams, setSearchParams] = useSearchParams();

  const activeTab: ProjectType =
    searchParams.get('tab') === 'collab' ? 'collab' : 'personal';

  const setActiveTab = (tab: ProjectType) => {
    const next = new URLSearchParams(searchParams);
    next.set('tab', tab);
    setSearchParams(next, { replace: true });
  };

  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | ProjectStatus>('all');
  const [priorityFilter, setPriorityFilter] = useState<'all' | PriorityLevel>('all');
  const [sortBy, setSortBy] = useState<'targetDate' | 'name' | 'progress'>('targetDate');
  const [showFilters, setShowFilters] = useState(false);

  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingProject, setEditingProject] = useState<WorkspaceProject | null>(null);
  const [taskDialogProjectId, setTaskDialogProjectId] = useState<string | null>(null);

  // Strictly separate Personal Projects and Collab Projects
  const { personalProjects, collabProjects } = useMemo(() => {
    const personal: WorkspaceProject[] = [];
    const collab: WorkspaceProject[] = [];
    for (const p of projects) {
      if (getMeta(p).projectType === 'collab') {
        collab.push(p);
      } else {
        personal.push(p);
      }
    }
    return { personalProjects: personal, collabProjects: collab };
  }, [projects, getMeta]);

  const tabProjects = activeTab === 'personal' ? personalProjects : collabProjects;

  const summary = useMemo(() => {
    const active = tabProjects.filter((p) => p.status === 'active').length;
    const completed = tabProjects.filter((p) => p.status === 'completed').length;
    const overdue = tabProjects.filter(
      (p) => p.status !== 'completed' && p.status !== 'archived' && isOverdueISO(p.targetDate)
    ).length;
    return { total: tabProjects.length, active, completed, overdue };
  }, [tabProjects]);

  const personalTaskOverview = useMemo(() => {
    const personalIds = new Set(personalProjects.map((p) => p.id));
    const scoped = tasks.filter(
      (t) => !isTaskDone(t.status) && (t.projectId === null || personalIds.has(t.projectId))
    );
    const attention = scoped
      .filter((t) => isOverdueISO(t.dueDate) || isTodayISO(t.dueDate) || t.priority === 'urgent')
      .slice(0, 3);
    const upcoming = [...scoped]
      .sort((a, b) => a.dueDate.localeCompare(b.dueDate))
      .slice(0, 3);
    return { openCount: scoped.length, attention, upcoming };
  }, [personalProjects, tasks]);

  const teamActivity = useMemo(() => {
    if (activeTab !== 'collab') return [];
    return collabProjects
      .flatMap((project) => {
        const ws = getCollabWorkspaceForProject(
          project,
          getMeta(project).collaborators,
          isGuestMode
        );
        return ws.activity.slice(0, 2).map((evt) => ({
          ...evt,
          projectId: project.id,
          projectName: project.name,
          member: ws.members.find((m) => m.id === evt.actorId),
        }));
      })
      .slice(0, 5);
  }, [activeTab, collabProjects, getMeta, isGuestMode]);

  const hasActiveFilters = statusFilter !== 'all' || priorityFilter !== 'all' || sortBy !== 'targetDate';

  const filteredProjects = useMemo(() => {
    const q = search.trim().toLowerCase();
    return tabProjects
      .filter((p) => {
        if (statusFilter !== 'all' && p.status !== statusFilter) return false;
        if (priorityFilter !== 'all' && p.priority !== priorityFilter) return false;
        if (q) {
          const meta = getMeta(p);
          const collaboratorMatch = meta.collaborators.some((c) =>
            c.name.toLowerCase().includes(q)
          );
          if (
            !p.name.toLowerCase().includes(q) &&
            !p.description.toLowerCase().includes(q) &&
            !p.category.toLowerCase().includes(q) &&
            !collaboratorMatch
          ) {
            return false;
          }
        }
        return true;
      })
      .sort((a, b) => {
        if (sortBy === 'name') return a.name.localeCompare(b.name);
        if (sortBy === 'progress') {
          return getProjectProgress(b.id) - getProjectProgress(a.id);
        }
        return a.targetDate.localeCompare(b.targetDate);
      });
  }, [tabProjects, search, statusFilter, priorityFilter, sortBy, getProjectProgress, getMeta]);

  const handleCreate = () => {
    setEditingProject(null);
    setDialogOpen(true);
  };

  const handleEdit = (project: WorkspaceProject) => {
    setEditingProject(project);
    setDialogOpen(true);
  };

  const handleDelete = (project: WorkspaceProject) => {
    const meta = getMeta(project);
    if (meta.projectType === 'collab') {
      removeCollabWorkspaceForProject(project.id, isGuestMode);
    }
    deleteProject(project.id);
    deleteMeta(project.id);
    toast({
      title: 'Project deleted',
      description: `${project.name} was removed.`,
    });
  };

  return (
    <div className="space-y-6">
      {/* Calm Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h2 className="font-display text-2xl font-bold tracking-tight text-[var(--pf-text-primary)]">
            {activeTab === 'personal' ? 'Personal Projects' : 'Collab Projects'}
          </h2>
          <p className="mt-1 text-sm text-[var(--pf-text-secondary)]">
            {activeTab === 'personal'
              ? 'Your solo projects, progress, and deadlines.'
              : 'Team projects with dedicated workspaces.'}
          </p>
        </div>

        <Button size="md" onClick={handleCreate} className="shrink-0 self-start sm:self-auto">
          <Plus className="h-4 w-4" />
          <span>New Project</span>
        </Button>
      </div>

      {/* Category Switcher + Inline Summary */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div
          role="tablist"
          aria-label="Project sections"
          className="inline-flex w-full rounded-xl border border-[var(--pf-border-medium)] bg-[var(--pf-bg-elevated)] p-1 shadow-[var(--pf-shadow-sm)] sm:w-auto"
        >
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'personal'}
            onClick={() => setActiveTab('personal')}
            className={`flex flex-1 items-center justify-center gap-2 rounded-lg px-4 py-2 text-[13px] font-semibold transition-all whitespace-nowrap cursor-pointer sm:flex-none ${
              activeTab === 'personal'
                ? 'bg-[var(--pf-inverted-bg)] text-[var(--pf-inverted-text)] shadow-[var(--pf-shadow-sm)]'
                : 'text-[var(--pf-text-secondary)] hover:bg-[var(--pf-bg-hover)] hover:text-[var(--pf-text-primary)]'
            }`}
          >
            <User className="h-4 w-4 shrink-0" />
            <span>Personal</span>
            <span
              className={`font-mono text-xs tabular-nums ${
                activeTab === 'personal' ? 'text-white/90' : 'text-[var(--pf-text-muted)]'
              }`}
            >
              {personalProjects.length}
            </span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'collab'}
            onClick={() => setActiveTab('collab')}
            className={`flex flex-1 items-center justify-center gap-2 rounded-lg px-4 py-2 text-[13px] font-semibold transition-all whitespace-nowrap cursor-pointer sm:flex-none ${
              activeTab === 'collab'
                ? 'bg-[#404040] text-white shadow-[var(--pf-shadow-sm)]'
                : 'text-[var(--pf-text-secondary)] hover:bg-[var(--pf-bg-hover)] hover:text-[var(--pf-text-primary)]'
            }`}
          >
            <Users className="h-4 w-4 shrink-0" />
            <span>Collab</span>
            <span
              className={`font-mono text-xs tabular-nums ${
                activeTab === 'collab' ? 'text-white/90' : 'text-[var(--pf-text-muted)]'
              }`}
            >
              {collabProjects.length}
            </span>
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[13px] text-[var(--pf-text-secondary)] tabular-nums">
          <span>
            <strong className="font-semibold text-[var(--pf-text-primary)]">
              {summary.active}
            </strong>{' '}
            active
          </span>
          <span aria-hidden="true" className="text-[var(--pf-border-hover)]">·</span>
          <span>
            <strong className="font-semibold text-[var(--pf-text-primary)]">
              {summary.completed}
            </strong>{' '}
            done
          </span>
          {summary.overdue > 0 && (
            <>
              <span aria-hidden="true" className="text-[var(--pf-border-hover)]">·</span>
              <span className="font-medium text-[var(--pf-text-heading)]">
                {summary.overdue} overdue
              </span>
            </>
          )}
        </div>
      </div>

      {/* Personal Task Snapshot (compact, only on Personal tab) */}
      {activeTab === 'personal' && personalTaskOverview.upcoming.length > 0 && (
        <div className="rounded-xl border border-[var(--pf-border-default)] bg-[var(--pf-bg-elevated)] p-4 shadow-[var(--pf-shadow-sm)]">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
            <p className="text-[13px] font-semibold text-[var(--pf-text-primary)]">
              Upcoming personal tasks
              <span className="ml-2 font-mono text-xs font-normal text-[var(--pf-text-muted)] tabular-nums">
                {personalTaskOverview.openCount} open
              </span>
            </p>
            <Link
              to="/tasks"
              className="text-xs font-medium text-[var(--pf-primary)] hover:underline"
            >
              View tasks
            </Link>
          </div>
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
            {(personalTaskOverview.attention.length > 0
              ? personalTaskOverview.attention
              : personalTaskOverview.upcoming
            ).map((task) => {
              const overdue = isOverdueISO(task.dueDate);
              const dueToday = isTodayISO(task.dueDate);
              return (
                <Link
                  key={task.id}
                  to="/tasks"
                  className="flex items-center justify-between gap-2 rounded-lg border border-[var(--pf-border-default)] bg-[var(--ph-bg-subtle)] px-3 py-2 text-[13px] transition-colors hover:border-[var(--pf-border-hover)]"
                >
                  <span className="truncate font-medium text-[var(--pf-text-primary)]">
                    {task.title}
                  </span>
                  <span
                    className={`shrink-0 font-mono text-xs tabular-nums ${
                      overdue
                        ? 'font-semibold text-[var(--pf-text-heading)]'
                        : dueToday
                        ? 'font-medium text-[var(--pf-primary)]'
                        : 'text-[var(--pf-text-muted)]'
                    }`}
                  >
                    {dueToday ? 'Today' : formatShortDate(task.dueDate)}
                  </span>
                </Link>
              );
            })}
          </div>
        </div>
      )}

      {/* Search + Progressive-Disclosure Filters */}
      <div className="space-y-3">
        <div className="flex flex-wrap items-center gap-2.5">
          <div className="relative flex-1 min-w-[200px] max-w-md">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--pf-text-muted)]" />
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={
                activeTab === 'collab' ? 'Search collab projects...' : 'Search personal projects...'
              }
              className="pl-9 bg-[var(--pf-bg-elevated)]"
            />
          </div>

          <Button
            variant={showFilters || hasActiveFilters ? 'subtle' : 'outline'}
            size="md"
            onClick={() => setShowFilters((prev) => !prev)}
            className="bg-[var(--pf-bg-elevated)]"
          >
            <SlidersHorizontal className="h-4 w-4" />
            <span>Filters</span>
            {hasActiveFilters && (
              <span className="ml-0.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-[var(--pf-inverted-bg)] px-1 font-mono text-[10px] font-bold text-[var(--pf-inverted-text)]">
                {(statusFilter !== 'all' ? 1 : 0) +
                  (priorityFilter !== 'all' ? 1 : 0) +
                  (sortBy !== 'targetDate' ? 1 : 0)}
              </span>
            )}
          </Button>

          <div className="ml-auto inline-flex rounded-lg border border-[var(--pf-border-medium)] bg-[var(--pf-bg-elevated)] p-0.5">
            <button
              type="button"
              onClick={() => setViewMode('grid')}
              aria-label="Grid view"
              className={`rounded-md p-2 transition-colors cursor-pointer ${
                viewMode === 'grid'
                  ? 'bg-[var(--pf-bg-selected)] text-[var(--pf-text-primary)]'
                  : 'text-[var(--pf-text-secondary)] hover:text-[var(--pf-text-primary)]'
              }`}
            >
              <LayoutGrid className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => setViewMode('list')}
              aria-label="List view"
              className={`rounded-md p-2 transition-colors cursor-pointer ${
                viewMode === 'list'
                  ? 'bg-[var(--pf-bg-selected)] text-[var(--pf-text-primary)]'
                  : 'text-[var(--pf-text-secondary)] hover:text-[var(--pf-text-primary)]'
              }`}
            >
              <List className="h-4 w-4" />
            </button>
          </div>
        </div>

        {(showFilters || hasActiveFilters) && (
          <div className="flex flex-wrap items-center gap-2.5 rounded-xl border border-[var(--pf-border-default)] bg-[var(--pf-bg-elevated)] p-3">
            <div className="w-40">
              <Select
                aria-label="Filter by status"
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value as 'all' | ProjectStatus)}
              >
                <option value="all">All statuses</option>
                <option value="planning">Planning</option>
                <option value="active">Active</option>
                <option value="on_hold">On Hold</option>
                <option value="completed">Completed</option>
                <option value="archived">Archived</option>
              </Select>
            </div>

            <div className="w-40">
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

            <div className="w-44">
              <Select
                aria-label="Sort projects"
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as 'targetDate' | 'name' | 'progress')}
              >
                <option value="targetDate">Sort: Deadline</option>
                <option value="progress">Sort: Progress</option>
                <option value="name">Sort: Name</option>
              </Select>
            </div>

            {(search.trim() !== '' || hasActiveFilters) && (
              <button
                type="button"
                onClick={() => {
                  setSearch('');
                  setStatusFilter('all');
                  setPriorityFilter('all');
                  setSortBy('targetDate');
                }}
                className="px-2 py-1 text-[13px] font-medium text-[var(--pf-primary)] hover:underline cursor-pointer"
              >
                Reset
              </button>
            )}
          </div>
        )}
      </div>

      {/* Grid / List for Active Section */}
      {filteredProjects.length === 0 ? (
        <EmptyState
          icon={
            activeTab === 'personal' ? (
              <User className="h-5 w-5" />
            ) : (
              <Users className="h-5 w-5" />
            )
          }
          title={
            tabProjects.length === 0
              ? activeTab === 'personal'
                ? 'No personal projects yet.'
                : 'No collab projects yet.'
              : 'No matching projects.'
          }
          description={
            tabProjects.length === 0
              ? activeTab === 'personal'
                ? 'Create your first project.'
                : 'Create your first team project.'
              : 'Try adjusting your search or filters.'
          }
          action={
            tabProjects.length === 0 ? (
              <Button size="sm" onClick={handleCreate}>
                <Plus className="h-3.5 w-3.5" />
                New Project
              </Button>
            ) : (
              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  setSearch('');
                  setStatusFilter('all');
                  setPriorityFilter('all');
                  setSortBy('targetDate');
                }}
              >
                Reset Filters
              </Button>
            )
          }
        />
      ) : viewMode === 'grid' ? (
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3">
          {filteredProjects.map((project) => {
            const meta = getMeta(project);
            const progress = getProjectProgress(project.id);
            const statusMeta = PROJECT_STATUS_META[project.status];
            const visual = getProjectVisual(project.category, project.id);
            const Icon = visual.Icon;
            const taskStats = getProjectTaskStats(project.id);
            const pendingTasks = Math.max(0, taskStats.total - taskStats.completed);
            const isOverdue =
              project.status !== 'completed' &&
              project.status !== 'archived' &&
              isOverdueISO(project.targetDate);

            return (
              <article
                key={project.id}
                className="group flex flex-col justify-between overflow-hidden rounded-xl border border-[var(--pf-border-default)] bg-[var(--pf-bg-elevated)] shadow-[var(--pf-shadow-sm)] transition-all duration-150 hover:-translate-y-0.5 hover:border-[var(--pf-border-hover)] hover:shadow-[var(--pf-shadow-md)]"
              >
                <div className="flex flex-1 flex-col justify-between p-5">
                  <div>
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex min-w-0 items-center gap-3">
                        <div
                          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl"
                          style={{ backgroundColor: visual.softBg, color: visual.inkColor }}
                        >
                          <Icon className="h-5 w-5" />
                        </div>
                        <div className="min-w-0">
                          <Link
                            to={`/projects/${project.id}`}
                            className="inline-flex max-w-full items-center gap-1 font-display text-base font-semibold tracking-tight text-[var(--pf-text-primary)] group-hover:text-[var(--pf-primary-hover)] transition-colors"
                          >
                            <span className="truncate">{project.name}</span>
                            <ArrowUpRight className="h-3.5 w-3.5 shrink-0 opacity-0 transition-opacity group-hover:opacity-100" />
                          </Link>
                          <p className="truncate text-xs text-[var(--pf-text-muted)]">
                            {project.category}
                          </p>
                        </div>
                      </div>

                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <button
                            type="button"
                            aria-label={`Actions for ${project.name}`}
                            className="rounded-lg p-1.5 text-[var(--pf-text-muted)] hover:bg-[var(--pf-bg-secondary)] hover:text-[var(--pf-text-primary)] cursor-pointer"
                          >
                            <MoreHorizontal className="h-4 w-4" />
                          </button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end">
                          <DropdownMenuItem onSelect={() => setTaskDialogProjectId(project.id)}>
                            <CheckSquare className="h-3.5 w-3.5" />
                            <span>Add task</span>
                          </DropdownMenuItem>
                          <DropdownMenuItem onSelect={() => handleEdit(project)}>
                            <Edit3 className="h-3.5 w-3.5" />
                            <span>Edit project</span>
                          </DropdownMenuItem>
                          <DropdownMenuSeparator />
                          <DropdownMenuItem
                            onSelect={() => handleDelete(project)}
                            className="text-[var(--ph-error)]"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                            <span>Delete project</span>
                          </DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </div>

                    {activeTab === 'collab' && (
                      <div className="mt-4 flex items-center justify-between gap-2 text-xs">
                        {meta.collaborators.length > 0 ? (
                          <div className="flex min-w-0 items-center gap-2">
                            <div className="flex -space-x-1.5 shrink-0">
                              {meta.collaborators.slice(0, 4).map((member) => (
                                <span
                                  key={member.id}
                                  title={`${member.name} · ${member.role}`}
                                  className="flex h-6 w-6 items-center justify-center rounded-full border-2 border-white bg-[var(--ph-sky-soft)] text-[9.5px] font-bold text-[var(--ph-sky-ink)]"
                                >
                                  {getMemberInitials(member.name)}
                                </span>
                              ))}
                            </div>
                            <span className="truncate text-[var(--pf-text-secondary)]">
                              {meta.collaborators.length} member
                              {meta.collaborators.length === 1 ? '' : 's'}
                            </span>
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() => handleEdit(project)}
                            className="inline-flex items-center gap-1.5 font-medium text-[var(--ph-sky-ink)] hover:underline cursor-pointer"
                          >
                            <Users className="h-3.5 w-3.5" />
                            <span>Add members</span>
                          </button>
                        )}
                        <span className="shrink-0 font-mono text-xs text-[var(--pf-text-muted)] tabular-nums">
                          {pendingTasks} pending
                        </span>
                      </div>
                    )}
                  </div>

                  <div className="mt-4 space-y-3 border-t border-[var(--pf-border-default)] pt-4">
                    <div className="flex items-center justify-between">
                      <Badge variant={statusMeta.variant}>{statusMeta.label}</Badge>
                      <span className="font-mono text-xs font-semibold text-[var(--pf-text-primary)] tabular-nums">
                        {progress}%
                      </span>
                    </div>

                    <div className="h-2 w-full overflow-hidden rounded-full bg-[var(--pf-bg-secondary)]">
                      <div
                        className="h-full rounded-full transition-all duration-300"
                        style={{ width: `${progress}%`, backgroundColor: visual.barColor }}
                      />
                    </div>

                    <div className="flex items-center justify-between gap-2 text-xs text-[var(--pf-text-secondary)]">
                      <span
                        className={`inline-flex items-center gap-1.5 font-medium ${
                          isOverdue ? 'text-[var(--pf-text-heading)]' : ''
                        }`}
                      >
                        <Calendar className="h-3.5 w-3.5 shrink-0" />
                        {isOverdue ? 'Overdue' : 'Due'} {formatShortDate(project.targetDate)}
                      </span>
                      <span className="font-mono text-xs text-[var(--pf-text-muted)] tabular-nums">
                        {taskStats.completed}/{taskStats.total} tasks
                      </span>
                    </div>

                    {activeTab === 'collab' && (
                      <Link
                        to={`/projects/${project.id}`}
                        className="flex items-center justify-between rounded-lg border border-[var(--pf-border-medium)] bg-[var(--pf-bg-subtle)] px-3 py-2 text-[13px] font-semibold text-[var(--ph-sky-ink)] transition-colors hover:bg-[var(--pf-bg-hover)]"
                      >
                        <span>Open Workspace</span>
                        <ArrowUpRight className="h-4 w-4" />
                      </Link>
                    )}
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      ) : (
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Project</TableHead>
              {activeTab === 'collab' && <TableHead>Members</TableHead>}
              <TableHead>Status</TableHead>
              <TableHead>Priority</TableHead>
              <TableHead>Progress</TableHead>
              <TableHead>Deadline</TableHead>
              <TableHead className="text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {filteredProjects.map((project) => {
              const meta = getMeta(project);
              const progress = getProjectProgress(project.id);
              const statusMeta = PROJECT_STATUS_META[project.status];
              const priorityMeta = PRIORITY_META[project.priority];
              const visual = getProjectVisual(project.category, project.id);
              const Icon = visual.Icon;
              const isOverdue =
                project.status !== 'completed' &&
                project.status !== 'archived' &&
                isOverdueISO(project.targetDate);

              return (
                <TableRow key={project.id}>
                  <TableCell>
                    <div className="flex items-center gap-3">
                      <div
                        className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg"
                        style={{ backgroundColor: visual.softBg, color: visual.inkColor }}
                      >
                        <Icon className="h-4 w-4" />
                      </div>
                      <div>
                        <Link
                          to={`/projects/${project.id}`}
                          className="font-semibold text-[var(--pf-text-primary)] hover:text-[var(--pf-primary-hover)] transition-colors"
                        >
                          {project.name}
                        </Link>
                        <p className="text-xs text-[var(--pf-text-muted)]">{project.category}</p>
                      </div>
                    </div>
                  </TableCell>
                  {activeTab === 'collab' && (
                    <TableCell className="text-xs text-[var(--pf-text-secondary)]">
                      {meta.collaborators.length > 0 ? (
                        <div className="flex items-center gap-1.5">
                          <div className="flex -space-x-1.5">
                            {meta.collaborators.slice(0, 3).map((m) => (
                              <span
                                key={m.id}
                                title={`${m.name} (${m.role})`}
                                className="flex h-6 w-6 items-center justify-center rounded-full border-2 border-white bg-[var(--ph-sky-soft)] text-[9.5px] font-bold text-[var(--ph-sky-ink)]"
                              >
                                {getMemberInitials(m.name)}
                              </span>
                            ))}
                          </div>
                          <span className="font-mono text-xs tabular-nums">
                            {meta.collaborators.length}
                          </span>
                        </div>
                      ) : (
                        <span className="text-[var(--pf-text-muted)]">None</span>
                      )}
                    </TableCell>
                  )}
                  <TableCell>
                    <Badge variant={statusMeta.variant}>{statusMeta.label}</Badge>
                  </TableCell>
                  <TableCell>
                    <Badge variant={priorityMeta.variant}>{priorityMeta.label}</Badge>
                  </TableCell>
                  <TableCell>
                    <div className="flex w-28 items-center gap-2">
                      <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-[var(--pf-bg-secondary)]">
                        <div
                          className="h-full rounded-full"
                          style={{ width: `${progress}%`, backgroundColor: visual.barColor }}
                        />
                      </div>
                      <span className="font-mono text-xs tabular-nums text-[var(--pf-text-secondary)]">
                        {progress}%
                      </span>
                    </div>
                  </TableCell>
                  <TableCell
                    className={`font-mono text-xs tabular-nums ${
                      isOverdue
                        ? 'font-semibold text-[var(--pf-text-heading)]'
                        : 'text-[var(--pf-text-secondary)]'
                    }`}
                  >
                    {isOverdue ? `Overdue · ${formatShortDate(project.targetDate)}` : formatShortDate(project.targetDate)}
                  </TableCell>
                  <TableCell className="text-right">
                    <div className="inline-flex items-center gap-1">
                      {activeTab === 'collab' && (
                        <Button asChild variant="outline" size="sm">
                          <Link to={`/projects/${project.id}`}>
                            <span>Open</span>
                            <ArrowUpRight className="h-3.5 w-3.5" />
                          </Link>
                        </Button>
                      )}
                      <Button
                        variant="ghost"
                        size="icon"
                        aria-label={`Edit ${project.name}`}
                        onClick={() => handleEdit(project)}
                        className="h-8 w-8"
                      >
                        <Edit3 className="h-3.5 w-3.5" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        aria-label={`Delete ${project.name}`}
                        onClick={() => handleDelete(project)}
                        className="h-8 w-8 hover:text-[var(--ph-error)]"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      )}

      {/* Recent Team Activity (scoped to Collab Projects) */}
      {activeTab === 'collab' && teamActivity.length > 0 && (
        <Card>
          <CardHeader className="border-b border-[var(--pf-border-default)] pb-3.5">
            <div>
              <CardTitle>Recent Team Activity</CardTitle>
              <CardDescription>Latest updates across your collab workspaces</CardDescription>
            </div>
          </CardHeader>
          <CardContent className="pt-2">
            <div className="divide-y divide-[var(--pf-border-default)]">
              {teamActivity.map((item) => (
                <Link
                  key={`${item.projectId}-${item.id}`}
                  to={`/projects/${item.projectId}?section=activity`}
                  className="group flex items-start gap-3 py-3 transition-colors hover:bg-[var(--ph-bg-subtle)] -mx-2 px-2 rounded-lg"
                >
                  {item.member ? (
                    <CollabAvatar member={item.member} size="xs" className="mt-0.5 shrink-0" />
                  ) : (
                    <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[var(--ph-sky-soft)] text-[10px] font-bold text-[var(--ph-sky-ink)]">
                      {item.actorName.slice(0, 1).toUpperCase()}
                    </span>
                  )}
                  <div className="min-w-0 flex-1">
                    <p className="text-[13px] leading-relaxed text-[var(--pf-text-secondary)]">
                      <span className="font-semibold text-[var(--pf-text-primary)]">
                        {item.actorName}
                      </span>{' '}
                      {item.summary}{' '}
                      <span className="font-semibold text-[var(--pf-text-primary)] group-hover:text-[var(--ph-sky-ink)] transition-colors">
                        {item.target}
                      </span>
                    </p>
                    <p className="mt-0.5 text-xs text-[var(--pf-text-muted)]">
                      {item.projectName} · {item.timestamp}
                    </p>
                  </div>
                  <ChevronRight className="mt-1.5 h-4 w-4 shrink-0 text-[var(--pf-text-muted)] opacity-0 transition-opacity group-hover:opacity-100" />
                </Link>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      <ProjectFormDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        project={editingProject}
        defaultProjectType={activeTab}
        onSaved={(_proj, savedType) => {
          if (savedType !== activeTab) {
            setActiveTab(savedType);
          }
        }}
      />
      <TaskFormDialog
        open={Boolean(taskDialogProjectId)}
        onOpenChange={(open) => {
          if (!open) setTaskDialogProjectId(null);
        }}
        defaultProjectId={taskDialogProjectId}
      />
    </div>
  );
};
