import React, { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Calendar, FolderKanban, Plus } from 'lucide-react';
import { formatShortDate } from '../../lib/date';
import { getProjectVisual } from '../../lib/projectVisuals';
import { PROJECT_STATUS_META } from '../../lib/statusMeta';
import { useProjectMeta } from '../../features/projects/projectMetaStore';
import { useWorkspace } from '../../features/workspace/WorkspaceContext';
import { Badge } from '../ui/Badge';
import { Button } from '../ui/Button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../ui/Card';
import { EmptyState } from '../ui/EmptyState';

interface RecentProjectsSectionProps {
  onNewProject: () => void;
}

export const RecentProjectsSection: React.FC<RecentProjectsSectionProps> = React.memo(({
  onNewProject,
}) => {
  const { projects, getProjectProgress, getProjectTaskStats } = useWorkspace();
  const { getMeta } = useProjectMeta();

  const activeProjects = useMemo(
    () =>
      projects
        .filter((p) => p.status === 'active' || p.status === 'planning')
        .sort((a, b) => a.targetDate.localeCompare(b.targetDate))
        .slice(0, 4),
    [projects]
  );

  return (
    <Card className="h-full flex flex-col">
      <CardHeader className="border-b border-[var(--pf-border-default)] pb-4">
        <div>
          <CardTitle>Active Projects</CardTitle>
          <CardDescription>Projects currently in progress</CardDescription>
        </div>
        <Button asChild variant="ghost" size="sm" className="group">
          <Link to="/projects">
            View all
            <ArrowRight className="h-3.5 w-3.5 transition-transform duration-150 group-hover:translate-x-0.5" />
          </Link>
        </Button>
      </CardHeader>

      <CardContent className="flex-1 pt-4">
        {projects.length === 0 ? (
          <EmptyState
            icon={<FolderKanban className="h-5 w-5" />}
            title="No projects yet."
            description="Create your first project."
            action={
              <Button size="sm" onClick={onNewProject}>
                <Plus className="h-3.5 w-3.5" />
                New Project
              </Button>
            }
          />
        ) : activeProjects.length === 0 ? (
          <EmptyState
            icon={<FolderKanban className="h-5 w-5" />}
            title="No active projects."
            description="Start a new project anytime."
            action={
              <Button size="sm" onClick={onNewProject}>
                <Plus className="h-3.5 w-3.5" />
                New Project
              </Button>
            }
          />
        ) : (
          <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
            {activeProjects.map((project) => {
              const progress = getProjectProgress(project.id);
              const statusMeta = PROJECT_STATUS_META[project.status];
              const visual = getProjectVisual(project.category, project.id);
              const Icon = visual.Icon;
              const { total: totalTasks, completed: doneTasks } = getProjectTaskStats(project.id);
              const pMeta = getMeta(project);

              return (
                <Link
                  key={project.id}
                  to={`/projects/${project.id}`}
                  className="group flex flex-col justify-between rounded-xl border border-[var(--pf-border-default)] bg-[var(--pf-bg-elevated)] p-4 transition-all duration-150 hover:-translate-y-0.5 hover:border-[var(--pf-border-hover)] hover:shadow-[var(--pf-shadow-md)]"
                >
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <div
                        className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg"
                        style={{ backgroundColor: visual.softBg, color: visual.inkColor }}
                      >
                        <Icon className="h-4 w-4" />
                      </div>
                      <Badge variant={statusMeta.variant}>{statusMeta.label}</Badge>
                    </div>

                    <p className="mt-3 text-[11px] font-medium text-[var(--pf-text-muted)]">
                      {pMeta.projectType === 'collab' ? 'Collab' : 'Personal'}
                    </p>
                    <h4 className="mt-0.5 truncate font-display text-[15px] font-semibold text-[var(--pf-text-primary)] group-hover:text-[var(--pf-sidebar-accent-bg-hover)] transition-colors">
                      {project.name}
                    </h4>
                  </div>

                  <div className="mt-4 space-y-2 pt-3 border-t border-[var(--pf-border-default)]">
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-[var(--pf-text-secondary)] tabular-nums">
                        {doneTasks}/{totalTasks} tasks
                      </span>
                      <span className="font-mono font-semibold text-[var(--pf-text-primary)] tabular-nums">
                        {progress}%
                      </span>
                    </div>

                    <div className="h-1.5 w-full overflow-hidden rounded-full bg-[var(--pf-bg-secondary)]">
                      <div
                        className="h-full rounded-full transition-all duration-300 ease-out"
                        style={{ width: `${progress}%`, backgroundColor: visual.barColor }}
                      />
                    </div>

                    <div className="flex items-center gap-1.5 text-xs text-[var(--pf-text-muted)]">
                      <Calendar className="h-3.5 w-3.5 shrink-0" />
                      <span>Due {formatShortDate(project.targetDate)}</span>
                    </div>
                  </div>
                </Link>
              );
            })}
          </div>
        )}
      </CardContent>
    </Card>
  );
});
RecentProjectsSection.displayName = 'RecentProjectsSection';
