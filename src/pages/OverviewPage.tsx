import React, { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Download, FolderPlus, Plus } from 'lucide-react';
import { isOverdueISO, isTodayISO, offsetISODate } from '../lib/date';
import { isTaskDone } from '../lib/statusMeta';
import { useAuth } from '../features/auth/AuthContext';
import { useProjectMeta } from '../features/projects/projectMetaStore';
import { useWorkspace } from '../features/workspace/WorkspaceContext';
import {
  ActivityHeatmap,
  CorbelKpiTile,
  DistributionDonut,
  HatchedBarChart,
  HealthGauge,
  RiseTitle,
  SegmentedControl,
  type BarDatum,
  type DonutSegment,
  type HeatmapRow,
} from '../components/dashboard/CorbelWidgets';
import { RecentProjectsSection } from '../components/dashboard/RecentProjectsSection';
import { UpcomingTasksSection } from '../components/dashboard/UpcomingTasksSection';
import { RecentActivitySection } from '../components/dashboard/RecentActivitySection';
import { ProjectFormDialog } from '../components/projects/ProjectFormDialog';
import { TaskFormDialog } from '../components/tasks/TaskFormDialog';
import { Button } from '../components/ui/Button';
import { useToast } from '../components/ui/ToastProvider';

type ScopeFilter = 'all' | 'personal' | 'collab';
type ChartMode = 'cadence' | 'status';

const DAY_LABELS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

function getWeekdayIdx(isoDate: string): number {
  const parts = isoDate.split('-').map(Number);
  if (parts.length !== 3 || parts.some((n) => Number.isNaN(n))) return 0;
  const d = new Date(parts[0], parts[1] - 1, parts[2]);
  const jsDay = d.getDay(); // 0=Sun..6=Sat
  return jsDay === 0 ? 6 : jsDay - 1;
}

export const OverviewPage: React.FC = () => {
  const { projects, tasks } = useWorkspace();
  const { getMeta } = useProjectMeta();
  const { displayName, isGuestMode } = useAuth();
  const { toast } = useToast();
  const navigate = useNavigate();

  const [scope, setScope] = useState<ScopeFilter>('all');
  const [chartMode, setChartMode] = useState<ChartMode>('cadence');
  const [newProjectOpen, setNewProjectOpen] = useState(false);
  const [newTaskOpen, setNewTaskOpen] = useState(false);

  const firstName = useMemo(() => {
    const clean = (displayName || 'there').trim().split(' ')[0];
    return clean || 'there';
  }, [displayName]);

  const greeting = useMemo(() => {
    const hr = new Date().getHours();
    if (hr < 12) return 'Good morning';
    if (hr < 18) return 'Good afternoon';
    return 'Good evening';
  }, []);

  const scopedProjects = useMemo(() => {
    if (scope === 'all') return projects;
    return projects.filter((p) => getMeta(p).projectType === scope);
  }, [projects, scope, getMeta]);

  const scopedProjectIds = useMemo(
    () => new Set(scopedProjects.map((p) => p.id)),
    [scopedProjects]
  );

  const scopedTasks = useMemo(() => {
    if (scope === 'all') return tasks;
    return tasks.filter((t) => {
      if (!t.projectId) return scope === 'personal';
      return scopedProjectIds.has(t.projectId);
    });
  }, [tasks, scope, scopedProjectIds]);

  const scopeCounts = useMemo(() => {
    const personal = projects.filter((p) => getMeta(p).projectType === 'personal').length;
    const collab = projects.filter((p) => getMeta(p).projectType === 'collab').length;
    return { all: projects.length, personal, collab };
  }, [projects, getMeta]);

  const stats = useMemo(() => {
    const totalProjects = scopedProjects.length;
    const activeProjects = scopedProjects.filter((p) => p.status === 'active').length;
    const planningProjects = scopedProjects.filter((p) => p.status === 'planning').length;
    const completedProjects = scopedProjects.filter((p) => p.status === 'completed').length;

    const totalTasks = scopedTasks.length;
    const completedTasks = scopedTasks.filter((t) => isTaskDone(t.status)).length;
    const inProgressTasks = scopedTasks.filter((t) => t.status === 'in_progress').length;
    const reviewTasks = scopedTasks.filter((t) => t.status === 'review').length;
    const todoTasks = scopedTasks.filter((t) => t.status === 'todo').length;
    const openTasks = totalTasks - completedTasks;

    const overdueCount = scopedTasks.filter(
      (t) => !isTaskDone(t.status) && isOverdueISO(t.dueDate)
    ).length;
    const dueTodayCount = scopedTasks.filter(
      (t) => !isTaskDone(t.status) && isTodayISO(t.dueDate)
    ).length;
    const urgentCount = scopedTasks.filter(
      (t) => !isTaskDone(t.status) && (t.priority === 'urgent' || t.priority === 'high')
    ).length;

    const completionRate = totalTasks > 0 ? Math.round((completedTasks / totalTasks) * 100) : 0;
    const onTimeRate =
      openTasks > 0
        ? Math.max(0, Math.round(((openTasks - overdueCount) / openTasks) * 100))
        : 100;

    // Momentum / Health Score (0-100) computed from real workspace ratios
    const baseScore = Math.round(completionRate * 0.52 + onTimeRate * 0.36 + (activeProjects > 0 ? 12 : 6));
    const healthScore = totalTasks === 0 && totalProjects === 0 ? 50 : Math.min(100, Math.max(12, baseScore));

    const priorityDist = [
      scopedTasks.filter((t) => t.priority === 'low').length,
      scopedTasks.filter((t) => t.priority === 'medium').length,
      scopedTasks.filter((t) => t.priority === 'high').length,
      scopedTasks.filter((t) => t.priority === 'urgent').length,
      overdueCount,
    ];

    return {
      totalProjects,
      activeProjects,
      planningProjects,
      completedProjects,
      totalTasks,
      completedTasks,
      inProgressTasks,
      reviewTasks,
      todoTasks,
      openTasks,
      overdueCount,
      dueTodayCount,
      urgentCount,
      completionRate,
      onTimeRate,
      healthScore,
      priorityDist,
    };
  }, [scopedProjects, scopedTasks]);

  const cadenceChartData = useMemo<BarDatum[]>(() => {
    if (chartMode === 'status') {
      return [
        { key: 'todo', label: 'To Do', value: stats.todoTasks, detail: 'Queued work' },
        { key: 'in_progress', label: 'In Progress', value: stats.inProgressTasks, detail: 'Active focus' },
        { key: 'review', label: 'In Review', value: stats.reviewTasks, detail: 'Awaiting sign-off' },
        { key: 'done', label: 'Done', value: stats.completedTasks, detail: 'Shipped items' },
        { key: 'overdue', label: 'Overdue', value: stats.overdueCount, detail: 'Needs attention' },
      ];
    }

    // 7-day rolling schedule + activity window
    const dayCounts = [0, 0, 0, 0, 0, 0, 0];
    const doneCounts = [0, 0, 0, 0, 0, 0, 0];
    scopedTasks.forEach((task) => {
      const idx = getWeekdayIdx(task.dueDate);
      dayCounts[idx] += 1;
      if (isTaskDone(task.status)) doneCounts[idx] += 1;
    });

    return DAY_LABELS.map((day, idx) => ({
      key: day.toLowerCase(),
      label: day,
      value: dayCounts[idx],
      detail: `${doneCounts[idx]} done`,
    }));
  }, [chartMode, scopedTasks, stats]);

  const heatmapRows = useMemo<HeatmapRow[]>(() => {
    const priorities: { key: 'urgent' | 'high' | 'medium' | 'low'; label: string }[] = [
      { key: 'urgent', label: 'Urgent' },
      { key: 'high', label: 'High' },
      { key: 'medium', label: 'Medium' },
      { key: 'low', label: 'Low' },
    ];
    return priorities.map((p) => {
      const vals = [0, 0, 0, 0, 0, 0, 0];
      scopedTasks
        .filter((t) => t.priority === p.key)
        .forEach((t) => {
          vals[getWeekdayIdx(t.dueDate)] += 1;
        });
      return { label: p.label, values: vals };
    });
  }, [scopedTasks]);

  const donutSegments = useMemo<DonutSegment[]>(
    () => [
      { key: 'done', label: 'Completed', value: stats.completedTasks },
      { key: 'in_progress', label: 'In Progress', value: stats.inProgressTasks },
      { key: 'review', label: 'In Review', value: stats.reviewTasks },
      { key: 'todo', label: 'To Do', value: stats.todoTasks },
    ],
    [stats]
  );

  const projectBars = useMemo(
    () => [
      Math.max(1, stats.planningProjects),
      Math.max(1, stats.completedProjects),
      Math.max(1, stats.activeProjects),
      Math.max(1, stats.totalProjects),
    ],
    [stats]
  );

  const weeklySpark = useMemo(() => {
    const arr = [0, 0, 0, 0, 0, 0, 0];
    scopedTasks.forEach((t) => {
      if (isTaskDone(t.status)) arr[getWeekdayIdx(t.dueDate)] += 1;
    });
    const hasData = arr.some((v) => v > 0);
    return hasData ? arr : [0, 1, 1, 2, 1, 2, Math.max(2, stats.completedTasks)];
  }, [scopedTasks, stats.completedTasks]);

  const healthLabel =
    stats.healthScore >= 80
      ? 'Strong momentum'
      : stats.healthScore >= 60
      ? 'Steady progress'
      : 'Needs focus';

  const healthSummary =
    stats.overdueCount > 0
      ? `${stats.overdueCount} overdue item${stats.overdueCount === 1 ? '' : 's'} affecting schedule pace. Clearing ${stats.dueTodayCount > 0 ? `${stats.dueTodayCount} due today` : 'high-priority work'} boosts your score.`
      : stats.openTasks > 0
      ? `All ${stats.openTasks} open tasks are on track with zero overdue items across your ${scope === 'all' ? 'workspace' : `${scope} projects`}.`
      : 'Everything in this view is wrapped up. Plan your next milestone whenever ready.';

  const handleExportCsv = () => {
    const headers = ['Task', 'Project', 'Status', 'Priority', 'Due Date'];
    const projMap = new Map(projects.map((p) => [p.id, p.name]));
    const rows = scopedTasks.map((t) => [
      `"${t.title.replace(/"/g, '""')}"`,
      `"${(t.projectId ? projMap.get(t.projectId) ?? 'Project' : 'Personal').replace(/"/g, '""')}"`,
      t.status,
      t.priority,
      t.dueDate,
    ]);
    const csv = [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `projectflow-overview-${scope}-${offsetISODate(0)}.csv`;
    link.click();
    URL.revokeObjectURL(url);
    toast({ title: 'Report exported', description: `Downloaded ${scopedTasks.length} tasks as CSV.`, variant: 'success' });
  };

  return (
    <div className="space-y-6">
      {/* Corbel-Style Top Command Bar */}
      <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div className="space-y-1.5">
          <p className="text-xs font-medium text-[var(--pf-text-muted)]">
            {isGuestMode ? 'Guest Preview' : 'Workspace Overview'}
            <span className="mx-1.5" aria-hidden="true">·</span>
            <span className="tabular-nums">{stats.openTasks} open tasks</span>
            {stats.dueTodayCount > 0 && (
              <>
                <span className="mx-1.5" aria-hidden="true">·</span>
                <span className="tabular-nums text-[var(--pf-text-heading)] font-semibold">
                  {stats.dueTodayCount} due today
                </span>
              </>
            )}
          </p>
          <RiseTitle className="font-display text-2xl sm:text-3xl font-bold tracking-[-0.03em] text-[var(--pf-text-heading)]">
            {greeting}, {firstName}
          </RiseTitle>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <SegmentedControl<ScopeFilter>
            ariaLabel="Filter overview scope"
            layoutId="overview-scope-pill"
            value={scope}
            onChange={setScope}
            options={[
              { value: 'all', label: 'All', count: scopeCounts.all },
              { value: 'personal', label: 'Personal', count: scopeCounts.personal },
              { value: 'collab', label: 'Collab', count: scopeCounts.collab },
            ]}
          />

          <Button variant="secondary" size="sm" onClick={handleExportCsv}>
            <Download className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Export CSV</span>
          </Button>

          <Button variant="secondary" size="sm" onClick={() => setNewTaskOpen(true)}>
            <Plus className="h-3.5 w-3.5" />
            <span>Add Task</span>
          </Button>

          <Button variant="primary" size="sm" onClick={() => setNewProjectOpen(true)}>
            <FolderPlus className="h-3.5 w-3.5" />
            <span>New Project</span>
          </Button>
        </div>
      </div>

      {/* Row 1: 4 Contrasting Monochrome KPI Tiles */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <CorbelKpiTile
          tone="a"
          chart="bars"
          label="Active Projects"
          value={stats.activeProjects}
          delta={`${stats.totalProjects} total in view`}
          trend="up"
          hint="Projects currently marked active within the selected scope."
          series={projectBars}
          actionLabel="Open projects"
          onAction={() => navigate(scope === 'collab' ? '/projects?tab=collab' : '/projects')}
          delay={0}
        />
        <CorbelKpiTile
          tone="b"
          chart="spark"
          label="Completed Tasks"
          value={stats.completedTasks}
          delta={`${stats.openTasks} remaining open`}
          trend={stats.completedTasks > 0 ? 'up' : 'neutral'}
          hint="Tasks finished across the selected project scope."
          series={weeklySpark}
          actionLabel="View tasks"
          onAction={() => navigate('/tasks')}
          delay={0.05}
        />
        <CorbelKpiTile
          tone="c"
          chart="ring"
          label="Completion Rate"
          value={stats.completionRate}
          suffix="%"
          delta={`${stats.inProgressTasks} in progress`}
          trend={stats.completionRate >= 50 ? 'up' : 'neutral'}
          hint="Percentage of scoped tasks marked complete."
          ringPct={stats.completionRate}
          actionLabel="Open analytics"
          onAction={() => navigate('/analytics')}
          delay={0.1}
        />
        <CorbelKpiTile
          tone="d"
          chart="eq"
          label="Due Soon & Overdue"
          value={stats.overdueCount + stats.dueTodayCount}
          delta={`${stats.urgentCount} high priority`}
          trend={stats.overdueCount > 0 ? 'down' : 'neutral'}
          hint="Open tasks that are past due or scheduled for today."
          series={stats.priorityDist}
          actionLabel="Review schedule"
          onAction={() => navigate('/calendar')}
          delay={0.15}
        />
      </div>

      {/* Row 2: Radial Health Gauge (4 cols) + Hatched Task Velocity Chart (8 cols) */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <div className="lg:col-span-4">
          <HealthGauge
            title="Workspace Health"
            score={stats.healthScore}
            statusLabel={healthLabel}
            summary={healthSummary}
            stats={[
              { label: 'On-time ratio', value: `${stats.onTimeRate}%` },
              { label: 'Active tracks', value: String(stats.activeProjects) },
            ]}
            actionLabel="Manage tasks"
            onAction={() => navigate('/tasks')}
            delay={0.08}
          />
        </div>

        <div className="lg:col-span-8">
          <HatchedBarChart
            title={chartMode === 'cadence' ? 'Weekly Schedule Load' : 'Tasks by Workflow Stage'}
            subtitle={
              chartMode === 'cadence'
                ? 'Task deadlines distributed across Monday – Sunday'
                : 'Current task volume across every board stage'
            }
            data={cadenceChartData}
            unit="tasks"
            headerRight={
              <SegmentedControl<ChartMode>
                size="sm"
                ariaLabel="Switch chart view"
                layoutId="overview-chart-mode"
                value={chartMode}
                onChange={setChartMode}
                options={[
                  { value: 'cadence', label: 'Weekly' },
                  { value: 'status', label: 'By Status' },
                ]}
              />
            }
            delay={0.12}
          />
        </div>
      </div>

      {/* Row 3: Priority Heatmap (7 cols) + Status Distribution Donut (5 cols) */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <div className="lg:col-span-7">
          <ActivityHeatmap
            title="Workload Density"
            subtitle="Task priority mapped across days of the week"
            cols={DAY_LABELS}
            rows={heatmapRows}
            unit="tasks"
            delay={0.16}
          />
        </div>

        <div className="lg:col-span-5">
          <DistributionDonut
            title="Task Distribution"
            subtitle="Share of tasks across statuses"
            segments={donutSegments}
            delay={0.2}
          />
        </div>
      </div>

      {/* Row 4: Real Workspace Operational Lists */}
      <div className="grid grid-cols-1 gap-5 xl:grid-cols-12">
        <div className="xl:col-span-7">
          <RecentProjectsSection onNewProject={() => setNewProjectOpen(true)} />
        </div>
        <div className="xl:col-span-5">
          <UpcomingTasksSection onNewTask={() => setNewTaskOpen(true)} />
        </div>
      </div>

      <div>
        <RecentActivitySection />
      </div>

      <ProjectFormDialog open={newProjectOpen} onOpenChange={setNewProjectOpen} />
      <TaskFormDialog open={newTaskOpen} onOpenChange={setNewTaskOpen} />
    </div>
  );
};
