import React, { Suspense, lazy, useMemo } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  Activity,
  ArrowLeft,
  Calendar,
  CheckSquare,
  Eye,
  FolderOpen,
  LayoutDashboard,
  MessageSquare,
  Settings,
  Users,
} from 'lucide-react';
import { formatFullDate } from '../../lib/date';
import { getProjectVisual } from '../../lib/projectVisuals';
import { isTaskDone, PRIORITY_META, PROJECT_STATUS_META } from '../../lib/statusMeta';
import type { WorkspaceProject } from '../../types/domain';
import { useAuth } from '../../features/auth/AuthContext';
import { useCollabWorkspace } from '../../features/collab/collabStore';
import type { CollabAccentPreset, CollabSection } from '../../features/collab/types';
import type { ProjectFrontendMeta } from '../../features/projects/projectMetaStore';
import { Badge } from '../ui/Badge';
import { Button } from '../ui/Button';
import { CollabAvatarGroup } from './CollabAvatar';

const CollabOverviewTab = lazy(() =>
  import('./CollabOverviewTab').then((m) => ({ default: m.CollabOverviewTab }))
);
const CollabTasksTab = lazy(() =>
  import('./CollabTasksTab').then((m) => ({ default: m.CollabTasksTab }))
);
const CollabMembersTab = lazy(() =>
  import('./CollabMembersTab').then((m) => ({ default: m.CollabMembersTab }))
);
const CollabDiscussionsTab = lazy(() =>
  import('./CollabDiscussionsTab').then((m) => ({ default: m.CollabDiscussionsTab }))
);
const CollabFilesTab = lazy(() =>
  import('./CollabFilesTab').then((m) => ({ default: m.CollabFilesTab }))
);
const CollabActivityTab = lazy(() =>
  import('./CollabActivityTab').then((m) => ({ default: m.CollabActivityTab }))
);
const CollabSettingsTab = lazy(() =>
  import('./CollabSettingsTab').then((m) => ({ default: m.CollabSettingsTab }))
);

interface CollabWorkspaceProps {
  project: WorkspaceProject;
  meta: ProjectFrontendMeta;
}

const VALID_SECTIONS: CollabSection[] = [
  'overview',
  'tasks',
  'members',
  'discussions',
  'files',
  'activity',
  'settings',
];

const HEADER_GRADIENTS: Record<CollabAccentPreset, string> = {
  lavender: '#FAFAFA',
  sky: '#FAFAFA',
  mint: '#FAFAFA',
  peach: '#F5F5F5',
};

const ACTIVE_PILL_STYLES: Record<CollabAccentPreset, string> = {
  lavender: 'bg-[var(--pf-inverted-bg)] text-[var(--pf-inverted-text)] shadow-[var(--pf-shadow-sm)]',
  sky: 'bg-[var(--ph-sky-solid)] text-white shadow-[var(--pf-shadow-sm)]',
  mint: 'bg-[var(--ph-mint-solid)] text-white shadow-[var(--pf-shadow-sm)]',
  peach: 'bg-[var(--ph-peach-solid)] text-white shadow-[var(--pf-shadow-sm)]',
};

export const CollabWorkspace: React.FC<CollabWorkspaceProps> = ({ project, meta }) => {
  const { isGuestMode } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();

  const { data, updateWorkspace, resetWorkspace, deleteWorkspaceData } = useCollabWorkspace(
    project,
    meta.collaborators,
    isGuestMode
  );

  const rawSection = searchParams.get('section') as CollabSection | null;
  const activeSection: CollabSection =
    rawSection && VALID_SECTIONS.includes(rawSection) ? rawSection : 'overview';

  const setActiveSection = (section: CollabSection) => {
    const next = new URLSearchParams(searchParams);
    next.set('section', section);
    setSearchParams(next, { replace: true });
  };

  const visual = getProjectVisual(project.category, project.id);
  const ProjectIcon = visual.Icon;
  const statusMeta = PROJECT_STATUS_META[project.status];
  const priorityMeta = PRIORITY_META[project.priority];

  const accent = data.settings.accentPreset ?? 'lavender';

  const progressPct = useMemo(() => {
    if (data.tasks.length === 0) return project.status === 'completed' ? 100 : 0;
    const done = data.tasks.filter((t) => isTaskDone(t.status)).length;
    return Math.round((done / data.tasks.length) * 100);
  }, [data.tasks, project.status]);

  const navItems: {
    id: CollabSection;
    label: string;
    Icon: React.ComponentType<{ className?: string }>;
    count?: number;
  }[] = [
    { id: 'overview', label: 'Overview', Icon: LayoutDashboard },
    { id: 'tasks', label: 'Tasks', Icon: CheckSquare, count: data.tasks.length },
    { id: 'members', label: 'Members', Icon: Users, count: data.members.length },
    { id: 'discussions', label: 'Discussions', Icon: MessageSquare, count: data.messages.length },
    { id: 'files', label: 'Files', Icon: FolderOpen, count: data.files.length },
    { id: 'activity', label: 'Activity', Icon: Activity, count: data.activity.length },
    { id: 'settings', label: 'Settings', Icon: Settings },
  ];

  return (
    <div className="space-y-5">
      {/* Dedicated Collab Workspace Header */}
      <section
        className="rounded-2xl border border-[var(--pf-border-medium)] p-5 shadow-[var(--pf-shadow-sm)] sm:p-6"
        style={{ background: HEADER_GRADIENTS[accent] }}
      >
        <div className="flex flex-col gap-5 lg:flex-row lg:items-start lg:justify-between">
          <div className="flex items-start gap-4">
            <div
              className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-[var(--pf-bg-elevated)] shadow-[var(--pf-shadow-sm)]"
              style={{ color: visual.inkColor }}
            >
              <ProjectIcon className="h-6 w-6" />
            </div>

            <div className="min-w-0 space-y-2">
              <div className="flex flex-wrap items-center gap-2">
                <Link
                  to="/projects?tab=collab"
                  className="inline-flex items-center gap-1 rounded-md border border-[var(--pf-border-default)] bg-[var(--pf-bg-elevated)] px-2.5 py-1 text-xs font-semibold text-[var(--ph-sky-ink)] shadow-[var(--pf-shadow-sm)] hover:bg-[var(--ph-bg-subtle)] transition-colors"
                >
                  <ArrowLeft className="h-3.5 w-3.5" />
                  <span>Collab Projects</span>
                </Link>
                <Badge variant={statusMeta.variant}>{statusMeta.label}</Badge>
                <Badge variant={priorityMeta.variant}>{priorityMeta.label}</Badge>
                {isGuestMode && (
                  <span className="inline-flex items-center gap-1 rounded-md border border-[var(--ph-lavender-border)] bg-[var(--pf-bg-selected)] px-2 py-0.5 text-xs font-semibold text-[var(--pf-text-primary)]">
                    <Eye className="h-3 w-3" />
                    <span>Guest</span>
                  </span>
                )}
              </div>

              <h2 className="font-display text-2xl font-bold tracking-tight text-[var(--pf-text-primary)]">
                {project.name}
              </h2>
              {project.description && (
                <p className="max-w-2xl text-sm leading-relaxed text-[var(--pf-text-secondary)]">
                  {project.description}
                </p>
              )}

              <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[13px] text-[var(--pf-text-secondary)]">
                <span className="inline-flex items-center gap-1.5">
                  <Calendar className="h-3.5 w-3.5 text-[var(--pf-text-muted)]" />
                  Due {formatFullDate(project.targetDate)}
                </span>
                <span className="text-[var(--pf-text-muted)]">·</span>
                <span>{project.category}</span>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3 shrink-0 lg:flex-col lg:items-end">
            <div className="flex items-center gap-2.5 rounded-xl border border-[var(--pf-border-default)] bg-[var(--pf-bg-elevated)]/90 px-3 py-2 shadow-[var(--pf-shadow-sm)]">
              <CollabAvatarGroup members={data.members} max={4} size="xs" />
              <div className="text-left">
                <p className="font-mono text-xs font-bold text-[var(--pf-text-primary)] tabular-nums leading-none">
                  {data.members.length} members
                </p>
                <p className="mt-0.5 font-mono text-[10px] text-[var(--pf-text-muted)] tabular-nums leading-none">
                  {progressPct}% done
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => setActiveSection('members')}
                className="bg-[var(--pf-bg-elevated)]/90 hover:bg-[var(--pf-bg-elevated)]"
              >
                <Users className="h-3.5 w-3.5" />
                <span>Team</span>
              </Button>
              <Button size="sm" onClick={() => setActiveSection('tasks')}>
                <CheckSquare className="h-3.5 w-3.5" />
                <span>Tasks</span>
              </Button>
            </div>
          </div>
        </div>

        {/* Scrollable Dedicated Workspace Navigation */}
        <nav
          aria-label="Collab workspace sections"
          className="mt-5 -mx-1 flex items-center gap-1.5 overflow-x-auto px-1 pb-1"
        >
          {navItems.map((item) => {
            const active = activeSection === item.id;
            const Icon = item.Icon;
            return (
              <button
                key={item.id}
                type="button"
                aria-current={active ? 'page' : undefined}
                onClick={() => setActiveSection(item.id)}
                className={`inline-flex shrink-0 items-center gap-1.5 rounded-xl px-3.5 py-2 text-[13px] font-semibold transition-all whitespace-nowrap cursor-pointer ${
                  active
                    ? ACTIVE_PILL_STYLES[accent]
                    : 'border border-[var(--pf-border-medium)] bg-[var(--pf-bg-elevated)] text-[var(--pf-text-secondary)] hover:bg-[var(--ph-bg-subtle)] hover:text-[var(--pf-text-primary)]'
                }`}
              >
                <Icon className="h-4 w-4 shrink-0" />
                <span>{item.label}</span>
                {typeof item.count === 'number' && (
                  <span
                    className={`font-mono text-[11px] tabular-nums ${
                      active ? 'text-white/90' : 'text-[var(--pf-text-muted)]'
                    }`}
                  >
                    {item.count}
                  </span>
                )}
              </button>
            );
          })}
        </nav>
      </section>

      {/* Active Workspace Section */}
      <Suspense
        fallback={
          <div className="space-y-4 animate-pulse" aria-busy="true" aria-label="Loading workspace section">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <div className="h-24 rounded-2xl border border-[var(--pf-border-default)] bg-[var(--pf-bg-elevated)]" />
              <div className="h-24 rounded-2xl border border-[var(--pf-border-default)] bg-[var(--pf-bg-elevated)]" />
              <div className="h-24 rounded-2xl border border-[var(--pf-border-default)] bg-[var(--pf-bg-elevated)]" />
            </div>
            <div className="h-64 rounded-2xl border border-[var(--pf-border-default)] bg-[var(--pf-bg-elevated)]" />
          </div>
        }
      >
        {activeSection === 'overview' && (
          <CollabOverviewTab
            project={project}
            data={data}
            onNavigateSection={setActiveSection}
          />
        )}
        {activeSection === 'tasks' && (
          <CollabTasksTab data={data} updateWorkspace={updateWorkspace} />
        )}
        {activeSection === 'members' && (
          <CollabMembersTab data={data} updateWorkspace={updateWorkspace} />
        )}
        {activeSection === 'discussions' && (
          <CollabDiscussionsTab data={data} updateWorkspace={updateWorkspace} />
        )}
        {activeSection === 'files' && (
          <CollabFilesTab data={data} updateWorkspace={updateWorkspace} />
        )}
        {activeSection === 'activity' && <CollabActivityTab data={data} />}
        {activeSection === 'settings' && (
          <CollabSettingsTab
            project={project}
            data={data}
            updateWorkspace={updateWorkspace}
            resetWorkspace={resetWorkspace}
            deleteWorkspaceData={deleteWorkspaceData}
            onNavigateSection={setActiveSection}
          />
        )}
      </Suspense>
    </div>
  );
};
