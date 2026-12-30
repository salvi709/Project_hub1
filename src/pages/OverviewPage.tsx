import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, User, Users } from 'lucide-react';
import { isOverdueISO, isTodayISO } from '../lib/date';
import { isTaskDone } from '../lib/statusMeta';
import { useProjectMeta } from '../features/projects/projectMetaStore';
import { useWorkspace } from '../features/workspace/WorkspaceContext';
import { RecentActivitySection } from '../components/dashboard/RecentActivitySection';
import { RecentProjectsSection } from '../components/dashboard/RecentProjectsSection';
import { UpcomingTasksSection } from '../components/dashboard/UpcomingTasksSection';
import { WeeklyProductivityChart } from '../components/dashboard/WeeklyProductivityChart';
import { WelcomeSection } from '../components/dashboard/WelcomeSection';
import { ProjectFormDialog } from '../components/projects/ProjectFormDialog';
import { TaskFormDialog } from '../components/tasks/TaskFormDialog';

export const OverviewPage: React.FC = () => {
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
      },
      collab: {
        total: collab.length,
        active: collab.filter((p) => p.status === 'active').length,
        avgProgress: avgProgress(collab),
        collaborators: collabCollaborators,
      },
    };
  }, [projects, getMeta, getProjectProgress]);

  return (
    <div className="space-y-6">
      <WelcomeSection
        {...metrics}
        onNewProject={() => setProjectDialogOpen(true)}
        onNewTask={() => setTaskDialogOpen(true)}
      />

      {/* Personal vs Collab Quick Entry */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <Link
          to="/projects?tab=personal"
          className="group relative overflow-hidden rounded-2xl border border-[var(--ph-border)] bg-white p-5 shadow-[var(--ph-shadow-sm)] transition-all duration-150 hover:-translate-y-0.5 hover:border-[var(--ph-border-hover)] hover:shadow-[var(--ph-shadow-md)]"
        >
          <span
            aria-hidden="true"
            className="absolute inset-x-0 top-0 h-1 bg-[var(--ph-accent)] opacity-80 transition-opacity group-hover:opacity-100"
          />
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[var(--ph-lavender-soft)] text-[var(--ph-lavender-ink)]">
                <User className="h-5 w-5" />
              </div>
              <div>
                <h3 className="font-display text-base font-bold text-[var(--ph-text-primary)] group-hover:text-[var(--ph-accent-hover)] transition-colors">
                  Personal Projects
                </h3>
                <p className="text-[13px] text-[var(--ph-text-secondary)] tabular-nums">
                  {splitStats.personal.active} active · {splitStats.personal.total} total ·{' '}
                  {splitStats.personal.avgProgress}% avg
                </p>
              </div>
            </div>
            <ArrowRight className="h-4 w-4 shrink-0 text-[var(--ph-text-muted)] transition-transform duration-150 group-hover:translate-x-0.5 group-hover:text-[var(--ph-accent-hover)]" />
          </div>
          <div className="mt-4 h-1.5 w-full overflow-hidden rounded-full bg-[var(--ph-bg-secondary)]">
            <div
              className="h-full rounded-full bg-[var(--ph-accent)] transition-all duration-300"
              style={{ width: `${splitStats.personal.avgProgress}%` }}
            />
          </div>
        </Link>

        <Link
          to="/projects?tab=collab"
          className="group relative overflow-hidden rounded-2xl border border-[var(--ph-border)] bg-white p-5 shadow-[var(--ph-shadow-sm)] transition-all duration-150 hover:-translate-y-0.5 hover:border-[var(--ph-border-hover)] hover:shadow-[var(--ph-shadow-md)]"
        >
          <span
            aria-hidden="true"
            className="absolute inset-x-0 top-0 h-1 bg-[var(--ph-sky-solid)] opacity-90 transition-opacity group-hover:opacity-100"
          />
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[var(--ph-sky-soft)] text-[var(--ph-sky-ink)]">
                <Users className="h-5 w-5" />
              </div>
              <div>
                <h3 className="font-display text-base font-bold text-[var(--ph-text-primary)] group-hover:text-[var(--ph-sky-ink)] transition-colors">
                  Collab Projects
                </h3>
                <p className="text-[13px] text-[var(--ph-text-secondary)] tabular-nums">
                  {splitStats.collab.active} active · {splitStats.collab.collaborators} members ·{' '}
                  {splitStats.collab.avgProgress}% avg
                </p>
              </div>
            </div>
            <ArrowRight className="h-4 w-4 shrink-0 text-[var(--ph-text-muted)] transition-transform duration-150 group-hover:translate-x-0.5 group-hover:text-[var(--ph-sky-ink)]" />
          </div>
          <div className="mt-4 h-1.5 w-full overflow-hidden rounded-full bg-[var(--ph-bg-secondary)]">
            <div
              className="h-full rounded-full bg-[var(--ph-sky-solid)] transition-all duration-300"
              style={{ width: `${splitStats.collab.avgProgress}%` }}
            />
          </div>
        </Link>
      </div>

      {/* Primary Focus Row */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 items-stretch">
        <div className="lg:col-span-7">
          <RecentProjectsSection onNewProject={() => setProjectDialogOpen(true)} />
        </div>
        <div className="lg:col-span-5">
          <UpcomingTasksSection onNewTask={() => setTaskDialogOpen(true)} />
        </div>
      </div>

      {/* Secondary Context Row */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 items-stretch">
        <div className="lg:col-span-6">
          <RecentActivitySection />
        </div>
        <div className="lg:col-span-6">
          <WeeklyProductivityChart />
        </div>
      </div>

      <ProjectFormDialog open={projectDialogOpen} onOpenChange={setProjectDialogOpen} />
      <TaskFormDialog open={taskDialogOpen} onOpenChange={setTaskDialogOpen} />
    </div>
  );
};
