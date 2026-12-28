import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, BarChart3, ChevronRight, User, Users } from 'lucide-react';
import { isOverdueISO, isTodayISO } from '../lib/date';
import { isTaskDone } from '../lib/statusMeta';
import { useAuth } from '../features/auth/AuthContext';
import { getCollabWorkspaceForProject } from '../features/collab/collabStore';
import { useProjectMeta } from '../features/projects/projectMetaStore';
import { useWorkspace } from '../features/workspace/WorkspaceContext';
import { CollabAvatar } from '../components/collab/CollabAvatar';
import { RecentActivitySection } from '../components/dashboard/RecentActivitySection';
import { RecentProjectsSection } from '../components/dashboard/RecentProjectsSection';
import { UpcomingTasksSection } from '../components/dashboard/UpcomingTasksSection';
import { WeeklyProductivityChart } from '../components/dashboard/WeeklyProductivityChart';
import { WelcomeSection } from '../components/dashboard/WelcomeSection';
import { ProjectFormDialog } from '../components/projects/ProjectFormDialog';
import { TaskFormDialog } from '../components/tasks/TaskFormDialog';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../components/ui/Card';

export const OverviewPage: React.FC = () => {
  const { isGuestMode } = useAuth();
  const { projects, tasks, getProjectProgress } = useWorkspace();
  const { getMeta } = useProjectMeta();
  const [projectDialogOpen, setProjectDialogOpen] = useState(false);
  const [taskDialogOpen, setTaskDialogOpen] = useState(false);

  const metrics = useMemo(() => {
    const activeProjects = projects.filter((p) => p.status === 'active').length;
    const completedTasks = tasks.filter((t) => isTaskDone(t.status)).length;
    const pendingTasks = tasks.length - completedTasks;
    const dueTodayCount = tasks.filter(
      (t) => !isTaskDone(t.status) && (isTodayISO(t.dueDate) || isOverdueISO(t.dueDate))
    ).length;

    return {
      totalProjects: projects.length,
      activeProjects,
      completedTasks,
      pendingTasks,
      dueTodayCount,
    };
  }, [projects, tasks]);

  const splitStats = useMemo(() => {
    const personal = projects.filter((p) => getMeta(p).projectType === 'personal');
    const collab = projects.filter((p) => getMeta(p).projectType === 'collab');

    const avgProgress = (list: typeof projects) => {
      if (list.length === 0) return 0;
      const sum = list.reduce((acc, p) => acc + getProjectProgress(p.id), 0);
      return Math.round(sum / list.length);
    };

    const collabCollaborators = collab.reduce(
      (sum, p) => sum + getMeta(p).collaborators.length,
      0
    );

    return {
      personal: {
        total: personal.length,
        active: personal.filter((p) => p.status === 'active').length,
        avgProgress: avgProgress(personal),
        repos: personal.filter((p) => Boolean(p.githubRepo)).length,
      },
      collab: {
        total: collab.length,
        active: collab.filter((p) => p.status === 'active').length,
        avgProgress: avgProgress(collab),
        repos: collab.filter((p) => Boolean(p.githubRepo)).length,
        collaborators: collabCollaborators,
      },
    };
  }, [projects, getMeta, getProjectProgress]);

  const teamActivity = useMemo(() => {
    const collabProjects = projects.filter((p) => getMeta(p).projectType === 'collab');
    return collabProjects
      .flatMap((project) => {
        const ws = getCollabWorkspaceForProject(project, getMeta(project).collaborators, isGuestMode);
        return ws.activity.slice(0, 2).map((evt) => ({
          ...evt,
          projectId: project.id,
          projectName: project.name,
          member: ws.members.find((m) => m.id === evt.actorId),
        }));
      })
      .slice(0, 4);
  }, [projects, getMeta, isGuestMode]);

  return (
    <div className="space-y-6">
      <WelcomeSection
        {...metrics}
        onNewProject={() => setProjectDialogOpen(true)}
        onNewTask={() => setTaskDialogOpen(true)}
      />

      {/* Personal vs Collab Project Overview */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <Link
          to="/projects?tab=personal"
          className="group relative overflow-hidden rounded-2xl border border-[var(--ph-border)] bg-white p-5 shadow-[var(--ph-shadow-sm)] transition-all duration-150 hover:-translate-y-0.5 hover:border-[var(--ph-border-hover)] hover:shadow-[var(--ph-shadow-md)]"
        >
          <span
            aria-hidden="true"
            className="absolute inset-x-0 top-0 h-1 bg-[var(--ph-accent)] opacity-80 transition-opacity group-hover:opacity-100"
          />
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[var(--ph-lavender-soft)] text-[var(--ph-lavender-ink)] transition-transform duration-150 group-hover:scale-105">
                <User className="h-5 w-5" />
              </div>
              <div>
                <h3 className="font-display text-base font-bold text-[var(--ph-text-primary)] group-hover:text-[var(--ph-accent-hover)] transition-colors">
                  Personal Projects
                </h3>
                <p className="text-xs text-[var(--ph-text-secondary)]">
                  Solo work &amp; personal repositories
                </p>
              </div>
            </div>
            <ArrowRight className="h-4 w-4 shrink-0 text-[var(--ph-text-muted)] transition-transform duration-150 group-hover:translate-x-0.5 group-hover:text-[var(--ph-accent-hover)]" />
          </div>

          <div className="mt-4 flex flex-wrap items-center gap-x-3.5 gap-y-1 text-xs text-[var(--ph-text-secondary)] tabular-nums">
            <span>
              <strong className="font-display text-base font-bold text-[var(--ph-text-primary)]">
                {splitStats.personal.total}
              </strong>{' '}
              total
            </span>
            <span aria-hidden="true" className="text-[var(--ph-border-hover)]">·</span>
            <span>{splitStats.personal.active} active</span>
            <span aria-hidden="true" className="text-[var(--ph-border-hover)]">·</span>
            <span>{splitStats.personal.repos} linked repos</span>
          </div>

          <div className="mt-3 space-y-1">
            <div className="flex items-center justify-between text-[11px] text-[var(--ph-text-muted)]">
              <span>Average progress</span>
              <span className="font-mono font-semibold text-[var(--ph-text-primary)] tabular-nums">
                {splitStats.personal.avgProgress}%
              </span>
            </div>
            <div className="h-1.5 w-full overflow-hidden rounded-full bg-[var(--ph-bg-secondary)]">
              <div
                className="h-full rounded-full bg-[var(--ph-accent)] transition-all duration-300"
                style={{ width: `${splitStats.personal.avgProgress}%` }}
              />
            </div>
          </div>
        </Link>

        <Link
          to="/projects?tab=collab"
          className="group relative overflow-hidden rounded-2xl border border-[var(--ph-border)] bg-white p-5 shadow-[var(--ph-shadow-sm)] transition-all duration-150 hover:-translate-y-0.5 hover:border-[var(--ph-border-hover)] hover:shadow-[var(--ph-shadow-md)]"
        >
          <span
            aria-hidden="true"
            className="absolute inset-x-0 top-0 h-1 bg-[#4D8CE8] opacity-80 transition-opacity group-hover:opacity-100"
          />
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[var(--ph-sky-soft)] text-[var(--ph-sky-ink)] transition-transform duration-150 group-hover:scale-105">
                <Users className="h-5 w-5" />
              </div>
              <div>
                <h3 className="font-display text-base font-bold text-[var(--ph-text-primary)] group-hover:text-[var(--ph-sky-ink)] transition-colors">
                  Collab Workspaces
                </h3>
                <p className="text-xs text-[var(--ph-text-secondary)]">
                  Team roles, discussions &amp; shared files
                </p>
              </div>
            </div>
            <ArrowRight className="h-4 w-4 shrink-0 text-[var(--ph-text-muted)] transition-transform duration-150 group-hover:translate-x-0.5 group-hover:text-[var(--ph-sky-ink)]" />
          </div>

          <div className="mt-4 flex flex-wrap items-center gap-x-3.5 gap-y-1 text-xs text-[var(--ph-text-secondary)] tabular-nums">
            <span>
              <strong className="font-display text-base font-bold text-[var(--ph-text-primary)]">
                {splitStats.collab.total}
              </strong>{' '}
              total
            </span>
            <span aria-hidden="true" className="text-[var(--ph-border-hover)]">·</span>
            <span>{splitStats.collab.active} active</span>
            <span aria-hidden="true" className="text-[var(--ph-border-hover)]">·</span>
            <span>{splitStats.collab.collaborators} collaborators</span>
          </div>

          <div className="mt-3 space-y-1">
            <div className="flex items-center justify-between text-[11px] text-[var(--ph-text-muted)]">
              <span>Average progress</span>
              <span className="font-mono font-semibold text-[var(--ph-text-primary)] tabular-nums">
                {splitStats.collab.avgProgress}%
              </span>
            </div>
            <div className="h-1.5 w-full overflow-hidden rounded-full bg-[var(--ph-bg-secondary)]">
              <div
                className="h-full rounded-full bg-[#4D8CE8] transition-all duration-300"
                style={{ width: `${splitStats.collab.avgProgress}%` }}
              />
            </div>
          </div>
        </Link>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 items-stretch">
        <div className="lg:col-span-7">
          <RecentProjectsSection onNewProject={() => setProjectDialogOpen(true)} />
        </div>
        <div className="lg:col-span-5">
          <UpcomingTasksSection onNewTask={() => setTaskDialogOpen(true)} />
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 items-stretch">
        <div className="lg:col-span-7">
          <WeeklyProductivityChart />
        </div>
        <div className="lg:col-span-5">
          <RecentActivitySection />
        </div>
      </div>

      {/* Team Activity & Analytics Quick Link */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 items-stretch">
        <div className="lg:col-span-8">
          <Card className="h-full">
            <CardHeader className="border-b border-[var(--ph-border)] pb-3.5">
              <div className="flex items-center gap-2.5">
                <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[var(--ph-sky-soft)] text-[var(--ph-sky-ink)]">
                  <Users className="h-4 w-4" />
                </span>
                <div>
                  <CardTitle>Team Activity</CardTitle>
                  <CardDescription>Latest updates inside your Collab Workspaces</CardDescription>
                </div>
              </div>
              <Link
                to="/projects?tab=collab"
                className="text-xs font-medium text-[var(--ph-sky-ink)] hover:underline whitespace-nowrap"
              >
                All collab
              </Link>
            </CardHeader>
            <CardContent className="pt-3">
              {teamActivity.length === 0 ? (
                <p className="py-6 text-center text-xs text-[var(--ph-text-muted)]">
                  Create a Collab Project to see team updates, discussions, and file activity here.
                </p>
              ) : (
                <div className="divide-y divide-[var(--ph-border)]">
                  {teamActivity.map((item) => (
                    <Link
                      key={`${item.projectId}-${item.id}`}
                      to={`/projects/${item.projectId}?section=activity`}
                      className="group flex items-start gap-3 py-2.5 transition-colors hover:bg-[#FAF8FF] -mx-2 px-2 rounded-lg"
                    >
                      {item.member ? (
                        <CollabAvatar member={item.member} size="xs" className="mt-0.5 shrink-0" />
                      ) : (
                        <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[var(--ph-sky-soft)] text-[10px] font-bold text-[var(--ph-sky-ink)]">
                          {item.actorName.slice(0, 1).toUpperCase()}
                        </span>
                      )}
                      <div className="min-w-0 flex-1">
                        <p className="text-xs leading-relaxed text-[var(--ph-text-secondary)]">
                          <span className="font-semibold text-[var(--ph-text-primary)]">
                            {item.actorName}
                          </span>{' '}
                          {item.summary}{' '}
                          <span className="font-semibold text-[var(--ph-text-primary)] group-hover:text-[var(--ph-sky-ink)] transition-colors">
                            {item.target}
                          </span>
                        </p>
                        <p className="mt-0.5 text-[11px] text-[var(--ph-text-muted)]">
                          {item.projectName} · {item.timestamp}
                        </p>
                      </div>
                      <ChevronRight className="mt-1.5 h-3.5 w-3.5 shrink-0 text-[var(--ph-text-muted)] opacity-0 transition-opacity group-hover:opacity-100" />
                    </Link>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        <div className="lg:col-span-4">
          <Link
            to="/analytics"
            className="group flex h-full flex-col justify-between rounded-2xl border border-[var(--ph-border)] bg-[linear-gradient(145deg,#EEE8FF_0%,#FFFFFF_55%,#DDF5E9_100%)] p-5 shadow-[var(--ph-shadow-sm)] transition-all duration-150 hover:-translate-y-0.5 hover:border-[var(--ph-border-hover)] hover:shadow-[var(--ph-shadow-md)]"
          >
            <div>
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-white text-[var(--ph-lavender-ink)] shadow-[var(--ph-shadow-sm)] transition-transform duration-150 group-hover:scale-105">
                <BarChart3 className="h-5 w-5" />
              </div>
              <h3 className="mt-4 font-display text-base font-bold text-[var(--ph-text-primary)]">
                Workspace Analytics
              </h3>
              <p className="mt-1.5 text-xs leading-relaxed text-[var(--ph-text-secondary)]">
                Review completion ratios, task status distribution, priority balance, and weekly
                momentum across your projects.
              </p>
            </div>
            <div className="mt-5 inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--ph-lavender-ink)]">
              <span>Open Analytics</span>
              <ArrowRight className="h-3.5 w-3.5 transition-transform duration-150 group-hover:translate-x-0.5" />
            </div>
          </Link>
        </div>
      </div>

      <ProjectFormDialog open={projectDialogOpen} onOpenChange={setProjectDialogOpen} />
      <TaskFormDialog open={taskDialogOpen} onOpenChange={setTaskDialogOpen} />
    </div>
  );
};
