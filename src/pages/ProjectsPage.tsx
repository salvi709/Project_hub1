import React, { useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  ArrowUpRight,
  Calendar,
  CheckCircle2,
  CheckSquare,
  Clock,
  Edit3,
  FolderKanban,
  GitBranch,
  LayoutGrid,
  List,
  MoreHorizontal,
  Plus,
  Search,
  Trash2,
  User,
  Users,
} from 'lucide-react';
import type { PriorityLevel, ProjectStatus } from '../types/database';
import type { WorkspaceProject } from '../types/domain';
import { formatShortDate, isOverdueISO } from '../lib/date';
import { getProjectVisual } from '../lib/projectVisuals';
import { PRIORITY_META, PROJECT_STATUS_META } from '../lib/statusMeta';
import { useAuth } from '../features/auth/AuthContext';
import { removeCollabWorkspaceForProject } from '../features/collab/collabStore';
import { type ProjectType, useProjectMeta } from '../features/projects/projectMetaStore';
import { useWorkspace } from '../features/workspace/WorkspaceContext';
import { ProjectFormDialog } from '../components/projects/ProjectFormDialog';
import { TaskFormDialog } from '../components/tasks/TaskFormDialog';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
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
  const { projects, getProjectProgress, getProjectTaskStats, deleteProject } = useWorkspace();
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

  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingProject, setEditingProject] = useState<WorkspaceProject | null>(null);
  const [taskDialogProjectId, setTaskDialogProjectId] = useState<string | null>(null);

  // Strictly separate Personal Projects and Collab Projects — never mixed anywhere here
  const { personalProjects, collabProjects } = useMemo(() => {
    const personal: WorkspaceProject[] = [];
    const collab: WorkspaceProject[] = [];
    for (const p of projects) {
      const meta = getMeta(p);
      if (meta.projectType === 'collab') {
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
    const withRepo = tabProjects.filter((p) => Boolean(p.githubRepo)).length;
    return { total: tabProjects.length, active, completed, overdue, withRepo };
  }, [tabProjects]);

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
      description: `${project.name} was removed from your workspace.`,
    });
  };

  return (
    <div className="space-y-6">
      {/* Header with Clean Personal / Collab Separation */}
      <section
        className={`rounded-2xl border border-[var(--ph-border)] p-5 shadow-[var(--ph-shadow-sm)] sm:p-6 transition-colors duration-200 ${
          activeTab === 'personal'
            ? 'bg-[linear-gradient(120deg,#EEE8FF_0%,#FFFFFF_55%,#F7F5FF_100%)]'
            : 'bg-[linear-gradient(120deg,#E2F0FF_0%,#FFFFFF_55%,#EEE8FF_100%)]'
        }`}
      >
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <h2 className="font-display text-2xl font-bold tracking-tight text-[var(--ph-text-primary)]">
              {activeTab === 'personal' ? 'Personal Projects' : 'Collab Projects'}
            </h2>
            <p className="mt-1 max-w-xl text-sm text-[var(--ph-text-secondary)]">
              {activeTab === 'personal'
                ? 'Projects owned and managed individually by you, including imported personal repositories.'
                : 'Shared projects you collaborate on with friends or teammates, including imported collab repositories.'}
            </p>
          </div>
          <Button size="md" onClick={handleCreate} className="shrink-0">
            <Plus className="h-4 w-4" />
            <span>Create Project</span>
          </Button>
        </div>

        {/* Dedicated Category Switcher */}
        <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
          <div
            role="tablist"
            aria-label="Project sections"
            className="inline-flex w-full rounded-xl border border-[var(--ph-border)] bg-white/90 p-1 shadow-[var(--ph-shadow-sm)] sm:w-auto"
          >
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'personal'}
              onClick={() => setActiveTab('personal')}
              className={`flex flex-1 items-center justify-center gap-2 rounded-lg px-4 py-2 text-xs font-semibold transition-all whitespace-nowrap cursor-pointer sm:flex-none ${
                activeTab === 'personal'
                  ? 'bg-[var(--ph-accent)] text-white shadow-[var(--ph-shadow-sm)]'
                  : 'text-[var(--ph-text-secondary)] hover:bg-[var(--ph-bg-hover)] hover:text-[var(--ph-text-primary)]'
              }`}
            >
              <User className="h-3.5 w-3.5 shrink-0" />
              <span>Personal Projects</span>
              <span
                className={`font-mono text-[11px] tabular-nums ${
                  activeTab === 'personal' ? 'text-white/90' : 'text-[var(--ph-text-muted)]'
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
              className={`flex flex-1 items-center justify-center gap-2 rounded-lg px-4 py-2 text-xs font-semibold transition-all whitespace-nowrap cursor-pointer sm:flex-none ${
                activeTab === 'collab'
                  ? 'bg-[#4D8CE8] text-white shadow-[var(--ph-shadow-sm)]'
                  : 'text-[var(--ph-text-secondary)] hover:bg-[var(--ph-bg-hover)] hover:text-[var(--ph-text-primary)]'
              }`}
            >
              <Users className="h-3.5 w-3.5 shrink-0" />
              <span>Collab Projects</span>
              <span
                className={`font-mono text-[11px] tabular-nums ${
                  activeTab === 'collab' ? 'text-white/90' : 'text-[var(--ph-text-muted)]'
                }`}
              >
                {collabProjects.length}
              </span>
            </button>
          </div>

          <Button asChild variant="outline" size="sm" className="bg-white/90 hover:bg-white">
            <Link to="/github">
              <GitBranch className="h-3.5 w-3.5 text-[var(--ph-accent)]" />
              <span>Import from GitHub</span>
            </Link>
          </Button>
        </div>

        {/* Summary Strip Scoped to Active Category Only */}
        <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-4">
          <div className="flex items-center gap-3 rounded-xl border border-[var(--ph-border)] bg-white/90 px-4 py-3">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#EEE8FF] text-[#6545C4]">
              {activeTab === 'personal' ? (
                <User className="h-4 w-4" />
              ) : (
                <Users className="h-4 w-4" />
              )}
            </div>
            <div className="min-w-0">
              <p className="truncate text-[11px] font-medium text-[var(--ph-text-secondary)]">
                {activeTab === 'personal' ? 'Personal Total' : 'Collab Total'}
              </p>
              <p className="font-display text-lg font-bold text-[var(--ph-text-primary)] tabular-nums">
                {summary.total}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-3 rounded-xl border border-[var(--ph-border)] bg-white/90 px-4 py-3">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#E2F0FF] text-[#2A67A8]">
              <FolderKanban className="h-4 w-4" />
            </div>
            <div className="min-w-0">
              <p className="truncate text-[11px] font-medium text-[var(--ph-text-secondary)]">
                Active
              </p>
              <p className="font-display text-lg font-bold text-[var(--ph-text-primary)] tabular-nums">
                {summary.active}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-3 rounded-xl border border-[var(--ph-border)] bg-white/90 px-4 py-3">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#DDF5E9] text-[#277554]">
              <CheckCircle2 className="h-4 w-4" />
            </div>
            <div className="min-w-0">
              <p className="truncate text-[11px] font-medium text-[var(--ph-text-secondary)]">
                Completed
              </p>
              <p className="font-display text-lg font-bold text-[var(--ph-text-primary)] tabular-nums">
                {summary.completed}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-3 rounded-xl border border-[var(--ph-border)] bg-white/90 px-4 py-3">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#FFE8DC] text-[#B35A30]">
              <Clock className="h-4 w-4" />
            </div>
            <div className="min-w-0">
              <p className="truncate text-[11px] font-medium text-[var(--ph-text-secondary)]">
                Overdue
              </p>
              <p className="font-display text-lg font-bold text-[var(--ph-text-primary)] tabular-nums">
                {summary.overdue}
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Filters Toolbar */}
      <div className="flex flex-col gap-3 rounded-xl border border-[var(--ph-border)] bg-white p-3 shadow-[var(--ph-shadow-sm)] lg:flex-row lg:items-center lg:justify-between">
        <div className="relative flex-1 max-w-md">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[var(--ph-text-muted)]" />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={
              activeTab === 'collab'
                ? 'Search collab projects or collaborators...'
                : 'Search personal projects...'
            }
            className="pl-8"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="w-36">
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

          <div className="w-36">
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

          {(search.trim() !== '' || statusFilter !== 'all' || priorityFilter !== 'all') && (
            <button
              type="button"
              onClick={() => {
                setSearch('');
                setStatusFilter('all');
                setPriorityFilter('all');
              }}
              className="px-2 py-1 text-xs font-medium text-[var(--ph-accent-text)] hover:underline cursor-pointer"
            >
              Reset ({filteredProjects.length}/{tabProjects.length})
            </button>
          )}

          <div className="inline-flex rounded-lg border border-[var(--ph-border)] bg-[var(--ph-bg-secondary)] p-0.5">
            <button
              type="button"
              onClick={() => setViewMode('grid')}
              aria-label="Grid view"
              className={`rounded-md p-1.5 transition-colors cursor-pointer ${
                viewMode === 'grid'
                  ? 'bg-white text-[var(--ph-text-primary)] shadow-[var(--ph-shadow-sm)]'
                  : 'text-[var(--ph-text-secondary)] hover:text-[var(--ph-text-primary)]'
              }`}
            >
              <LayoutGrid className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={() => setViewMode('list')}
              aria-label="List view"
              className={`rounded-md p-1.5 transition-colors cursor-pointer ${
                viewMode === 'list'
                  ? 'bg-white text-[var(--ph-text-primary)] shadow-[var(--ph-shadow-sm)]'
                  : 'text-[var(--ph-text-secondary)] hover:text-[var(--ph-text-primary)]'
              }`}
            >
              <List className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </div>

      {/* Grid / List for Active Section Only */}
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
                ? 'No personal projects yet'
                : 'No collab projects yet'
              : 'No matching projects'
          }
          description={
            tabProjects.length === 0
              ? activeTab === 'personal'
                ? 'Create a personal project or import a personal GitHub repository to track your solo work.'
                : 'Create a collaborative project with teammates or import a shared repository into Collab Projects.'
              : 'Adjust your search query or filters to view projects in this section.'
          }
          action={
            tabProjects.length === 0 ? (
              <Button size="sm" onClick={handleCreate}>
                <Plus className="h-3.5 w-3.5" />
                {activeTab === 'personal' ? 'Create Personal Project' : 'Create Collab Project'}
              </Button>
            ) : (
              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  setSearch('');
                  setStatusFilter('all');
                  setPriorityFilter('all');
                }}
              >
                Reset filters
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
            const priorityMeta = PRIORITY_META[project.priority];
            const visual = getProjectVisual(project.category, project.id);
            const Icon = visual.Icon;
            const taskStats = getProjectTaskStats(project.id);
            const isOverdue =
              project.status !== 'completed' &&
              project.status !== 'archived' &&
              isOverdueISO(project.targetDate);

            return (
              <article
                key={project.id}
                className="group flex flex-col justify-between overflow-hidden rounded-xl border border-[var(--ph-border)] bg-white shadow-[var(--ph-shadow-sm)] transition-all duration-150 hover:-translate-y-0.5 hover:border-[var(--ph-border-hover)] hover:shadow-[var(--ph-shadow-md)]"
              >
                <div className="h-1.5 w-full" style={{ backgroundColor: visual.softBg }}>
                  <div
                    className="h-full transition-all duration-300"
                    style={{ width: `${progress}%`, backgroundColor: visual.barColor }}
                  />
                </div>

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
                          <p className="truncate text-[11px] font-medium text-[var(--ph-text-secondary)]">
                            {project.category} · {priorityMeta.label} priority
                          </p>
                          <Link
                            to={`/projects/${project.id}`}
                            className="mt-0.5 inline-flex max-w-full items-center gap-1 font-display text-base font-semibold tracking-tight text-[var(--ph-text-primary)] group-hover:text-[var(--ph-accent-hover)] transition-colors"
                          >
                            <span className="truncate">{project.name}</span>
                            <ArrowUpRight className="h-3.5 w-3.5 shrink-0 opacity-0 transition-opacity group-hover:opacity-100" />
                          </Link>
                        </div>
                      </div>

                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <button
                            type="button"
                            aria-label={`Actions for ${project.name}`}
                            className="rounded-lg p-1.5 text-[var(--ph-text-muted)] hover:bg-[var(--ph-bg-secondary)] hover:text-[var(--ph-text-primary)] cursor-pointer"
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

                    <p className="mt-3 line-clamp-2 text-xs leading-relaxed text-[var(--ph-text-secondary)]">
                      {project.description || 'No project description provided.'}
                    </p>

                    {/* Collaborators row for Collab projects */}
                    {activeTab === 'collab' && (
                      <div className="mt-3.5 flex items-center justify-between gap-2 rounded-lg bg-[#F5FAFF] px-2.5 py-2 text-[11px]">
                        {meta.collaborators.length > 0 ? (
                          <>
                            <div className="flex min-w-0 items-center gap-2">
                              <div className="flex -space-x-1.5 shrink-0">
                                {meta.collaborators.slice(0, 3).map((member) => (
                                  <span
                                    key={member.id}
                                    title={`${member.name} · ${member.role}`}
                                    className="flex h-6 w-6 items-center justify-center rounded-full border-2 border-white bg-[var(--ph-sky-soft)] text-[9px] font-bold text-[var(--ph-sky-ink)]"
                                  >
                                    {getMemberInitials(member.name)}
                                  </span>
                                ))}
                              </div>
                              <span className="truncate text-[var(--ph-text-secondary)]">
                                {meta.collaborators.map((c) => c.name.split(' ')[0]).join(', ')}
                              </span>
                            </div>
                            <span className="shrink-0 font-mono text-[10px] font-medium text-[var(--ph-sky-ink)] tabular-nums">
                              {meta.collaborators.length} member
                              {meta.collaborators.length === 1 ? '' : 's'}
                            </span>
                          </>
                        ) : (
                          <button
                            type="button"
                            onClick={() => handleEdit(project)}
                            className="inline-flex items-center gap-1.5 font-medium text-[var(--ph-sky-ink)] hover:underline cursor-pointer"
                          >
                            <Users className="h-3 w-3" />
                            <span>Add collaborators</span>
                          </button>
                        )}
                      </div>
                    )}
                  </div>

                  <div className="mt-5 space-y-3 border-t border-[var(--ph-border)] pt-4">
                    <div className="flex items-center justify-between">
                      <Badge variant={statusMeta.variant}>{statusMeta.label}</Badge>
                      <span className="font-mono text-xs font-semibold text-[var(--ph-text-primary)] tabular-nums">
                        {progress}% complete
                      </span>
                    </div>

                    <div className="h-2 w-full overflow-hidden rounded-full bg-[var(--ph-bg-secondary)]">
                      <div
                        className="h-full rounded-full transition-all duration-300"
                        style={{ width: `${progress}%`, backgroundColor: visual.barColor }}
                      />
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-[var(--ph-text-secondary)]">
                      <span
                        className={`inline-flex items-center gap-1.5 font-medium ${
                          isOverdue ? 'text-[#B53D3D]' : ''
                        }`}
                      >
                        <Calendar className="h-3.5 w-3.5 shrink-0" />
                        {isOverdue ? 'Overdue' : 'Due'} {formatShortDate(project.targetDate)}
                        <span className="text-[var(--ph-text-muted)] tabular-nums">
                          · {taskStats.completed}/{taskStats.total} tasks
                        </span>
                      </span>

                      {project.githubRepo && (
                        <span className="inline-flex items-center gap-1 font-mono text-[10px] text-[var(--ph-text-primary)]">
                          <GitBranch className="h-3 w-3 text-[var(--ph-accent)]" />
                          {project.githubRepo.split('/')[1] ?? project.githubRepo}
                        </span>
                      )}
                    </div>

                    {activeTab === 'collab' && (
                      <Link
                        to={`/projects/${project.id}`}
                        className="flex items-center justify-between rounded-lg border border-[#C5DDF9] bg-[#F5FAFF] px-3 py-2 text-xs font-semibold text-[var(--ph-sky-ink)] transition-colors hover:bg-[#E7F2FF]"
                      >
                        <span>Open Workspace</span>
                        <ArrowUpRight className="h-3.5 w-3.5" />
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
              {activeTab === 'collab' && <TableHead>Collaborators</TableHead>}
              <TableHead>Status</TableHead>
              <TableHead>Priority</TableHead>
              <TableHead>Progress</TableHead>
              <TableHead>Deadline</TableHead>
              <TableHead>Repository</TableHead>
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
                          className="font-semibold text-[var(--ph-text-primary)] hover:text-[var(--ph-accent-hover)] transition-colors"
                        >
                          {project.name}
                        </Link>
                        <p className="text-[11px] text-[var(--ph-text-muted)]">
                          {project.category} · Started {formatShortDate(meta.startDate)}
                        </p>
                      </div>
                    </div>
                  </TableCell>
                  {activeTab === 'collab' && (
                    <TableCell className="text-xs text-[var(--ph-text-secondary)]">
                      {meta.collaborators.length > 0 ? (
                        <div className="flex items-center gap-1.5">
                          <div className="flex -space-x-1.5">
                            {meta.collaborators.slice(0, 3).map((m) => (
                              <span
                                key={m.id}
                                title={`${m.name} (${m.role})`}
                                className="flex h-6 w-6 items-center justify-center rounded-full border-2 border-white bg-[var(--ph-sky-soft)] text-[9px] font-bold text-[var(--ph-sky-ink)]"
                              >
                                {getMemberInitials(m.name)}
                              </span>
                            ))}
                          </div>
                          <span className="font-mono text-[11px] tabular-nums">
                            {meta.collaborators.length}
                          </span>
                        </div>
                      ) : (
                        <span className="text-[var(--ph-text-muted)]">None</span>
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
                    <div className="flex w-32 items-center gap-2.5">
                      <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-[var(--ph-bg-secondary)]">
                        <div
                          className="h-full rounded-full"
                          style={{ width: `${progress}%`, backgroundColor: visual.barColor }}
                        />
                      </div>
                      <span className="font-mono text-xs tabular-nums text-[var(--ph-text-secondary)]">
                        {progress}%
                      </span>
                    </div>
                  </TableCell>
                  <TableCell
                    className={`font-mono text-xs tabular-nums ${
                      isOverdue
                        ? 'font-semibold text-[#B53D3D]'
                        : 'text-[var(--ph-text-secondary)]'
                    }`}
                  >
                    {isOverdue
                      ? `Overdue · ${formatShortDate(project.targetDate)}`
                      : formatShortDate(project.targetDate)}
                  </TableCell>
                  <TableCell className="font-mono text-xs text-[var(--ph-text-muted)]">
                    {project.githubRepo || '—'}
                  </TableCell>
                  <TableCell className="text-right">
                    <div className="inline-flex items-center gap-1">
                      {activeTab === 'collab' && (
                        <Button asChild variant="outline" size="sm" className="h-8 text-[11px]">
                          <Link to={`/projects/${project.id}`}>
                            <span>Open Workspace</span>
                            <ArrowUpRight className="h-3 w-3" />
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
