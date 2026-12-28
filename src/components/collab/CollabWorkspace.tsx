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
  lavender: 'linear-gradient(120deg, #EEE8FF 0%, #FFFFFF 58%, #F7F5FF 100%)',
  sky: 'linear-gradient(120deg, #E2F0FF 0%, #FFFFFF 58%, #F2F7FF 100%)',
  mint: 'linear-gradient(120deg, #DDF5E9 0%, #FFFFFF 58%, #F4FCF8 100%)',
  peach: 'linear-gradient(120deg, #FFE8DC 0%, #FFFFFF 58%, #FFF7F2 100%)',
};

const ACTIVE_PILL_STYLES: Record<CollabAccentPreset, string> = {
  lavender: 'bg-[var(--ph-accent)] text-white shadow-[var(--ph-shadow-sm)]',
  sky: 'bg-[#4D8CE8] text-white shadow-[var(--ph-shadow-sm)]',
  mint: 'bg-[#3BA174] text-white shadow-[var(--ph-shadow-sm)]',
  peach: 'bg-[#DE7D53] text-white shadow-[var(--ph-shadow-sm)]',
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
    { id: 'files', label: 'Files & Documents', Icon: FolderOpen, count: data.files.length },
    { id: 'activity', label: 'Activity', Icon: Activity, count: data.activity.length },
    { id: 'settings', label: 'Settings', Icon: Settings },
  ];

  return (
    <div className="space-y-5">
      {/* Dedicated Collab Workspace Header */}
      <section
        className="rounded-2xl border border-[var(--ph-border)] p-5 shadow-[var(--ph-shadow-sm)] sm:p-6"
        style={{ background: HEADER_GRADIENTS[accent] }}
      >
        <div className="flex flex-col gap-5 lg:flex-row lg:items-start lg:justify-between">
          <div className="flex items-start gap-4">
            <div
              className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-white shadow-[var(--ph-shadow-sm)]"
              style={{ color: visual.inkColor }}
            >
              <ProjectIcon className="h-6 w-6" />
            </div>

            <div className="min-w-0 space-y-2">
              <div className="flex flex-wrap items-center gap-2">
                <Link
                  to="/projects?tab=collab"
                  className="inline-flex items-center gap-1 rounded-md bg-white/90 px-2 py-0.5 text-[11px] font-semibold text-[var(--ph-sky-ink)] shadow-[var(--ph-shadow-sm)] hover:bg-white transition-colors"
                >
                  <ArrowLeft className="h-3 w-3" />
                  <span>Collab Projects</span>
                </Link>
                <span className="inline-flex items-center gap-1 rounded-md bg-[var(--ph-sky-soft)] px-2 py-0.5 text-[11px] font-semibold text-[var(--ph-sky-ink)]">
                  <Users className="h-3 w-3" />
                  <span>Dedicated Workspace</span>
                </span>
                <Badge variant={statusMeta.variant}>{statusMeta.label}</Badge>
                <Badge variant={priorityMeta.variant}>{priorityMeta.label} priority</Badge>
                {isGuestMode && (
                  <span className="inline-flex items-center gap-1 rounded-md bg-[var(--ph-lavender-soft)] px-2 py-0.5 text-[11px] font-semibold text-[var(--ph-lavender-ink)]">
                    <Eye className="h-3 w-3" />
                    <span>Guest Preview</span>
                  </span>
                )}
              </div>

              <h2 className="font-display text-2xl font-bold tracking-tight text-[var(--ph-text-primary)]">
                {project.name}
              </h2>
              <p className="max-w-2xl text-sm leading-relaxed text-[var(--ph-text-secondary)]">
                {project.description || 'Collaborative workspace for team planning, discussions, and files.'}
              </p>

              <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 pt-1 text-xs text-[var(--ph-text-secondary)]">
                <span className="inline-flex items-center gap-1.5">
                  <Calendar className="h-3.5 w-3.5 text-[var(--ph-text-muted)]" />
                  Deadline: {formatFullDate(project.targetDate)}
                </span>
                <span className="text-[var(--ph-text-muted)]">·</span>
                <span>{project.category}</span>
                <span className="text-[var(--ph-text-muted)]">·</span>
                <span className="text-[11px] text-[var(--ph-text-muted)]">
                  Frontend preview · Isolated workspace state
                </span>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3 shrink-0 lg:flex-col lg:items-end">
            <div className="flex items-center gap-2.5 rounded-xl border border-[var(--ph-border)] bg-white/90 px-3 py-2 shadow-[var(--ph-shadow-sm)]">
              <CollabAvatarGroup members={data.members} max={4} size="xs" />
              <div className="text-left">
                <p className="font-mono text-xs font-bold text-[var(--ph-text-primary)] tabular-nums leading-none">
                  {data.members.length} members
                </p>
                <p className="mt-0.5 font-mono text-[10px] text-[var(--ph-text-muted)] tabular-nums leading-none">
                  {progressPct}% done
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => setActiveSection('members')}
                className="bg-white/90 hover:bg-white"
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
                className={`inline-flex shrink-0 items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold transition-all whitespace-nowrap cursor-pointer ${
                  active
                    ? ACTIVE_PILL_STYLES[accent]
                    : 'border border-[var(--ph-border)] bg-white/85 text-[var(--ph-text-secondary)] hover:bg-white hover:text-[var(--ph-text-primary)]'
                }`}
              >
                <Icon className="h-3.5 w-3.5 shrink-0" />
                <span>{item.label}</span>
                {typeof item.count === 'number' && (
                  <span
                    className={`font-mono text-[10px] tabular-nums ${
                      active ? 'text-white/90' : 'text-[var(--ph-text-muted)]'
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
              <div className="h-24 rounded-2xl border border-[var(--ph-border)] bg-[var(--ph-bg-card)]" />
              <div className="h-24 rounded-2xl border border-[var(--ph-border)] bg-[var(--ph-bg-card)]" />
              <div className="h-24 rounded-2xl border border-[var(--ph-border)] bg-[var(--ph-bg-card)]" />
            </div>
            <div className="h-64 rounded-2xl border border-[var(--ph-border)] bg-[var(--ph-bg-card)]" />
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
