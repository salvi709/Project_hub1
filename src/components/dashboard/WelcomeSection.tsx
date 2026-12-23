import React from 'react';
import { Link } from 'react-router-dom';
import {
  CheckCircle2,
  Clock,
  FolderKanban,
  FolderPlus,
  Layers,
  Plus,
} from 'lucide-react';
import { formatTodayBanner, getGreeting } from '../../lib/date';
import { useAuth } from '../../features/auth/AuthContext';
import { Button } from '../ui/Button';

interface WelcomeSectionProps {
  totalProjects: number;
  activeProjects: number;
  completedTasks: number;
  pendingTasks: number;
  dueTodayCount: number;
  onNewProject: () => void;
  onNewTask: () => void;
}

export const WelcomeSection: React.FC<WelcomeSectionProps> = ({
  totalProjects,
  activeProjects,
  completedTasks,
  pendingTasks,
  dueTodayCount,
  onNewProject,
  onNewTask,
}) => {
  const { displayName, isPreviewMode, isGuestMode } = useAuth();
  const firstName =
    displayName === 'Workspace Preview' || displayName === 'Guest Explorer'
      ? 'there'
      : displayName.split(' ')[0] || 'there';

  const completionPct =
    completedTasks + pendingTasks === 0
      ? 0
      : Math.round((completedTasks / (completedTasks + pendingTasks)) * 100);

  const overviewItems = [
    {
      label: 'Total Projects',
      value: totalProjects,
      sub: 'In workspace',
      to: '/projects',
      icon: Layers,
      bg: '#EEE8FF',
      ink: '#6545C4',
    },
    {
      label: 'Active Projects',
      value: activeProjects,
      sub: 'Currently running',
      to: '/projects',
      icon: FolderKanban,
      bg: '#E2F0FF',
      ink: '#2A67A8',
    },
    {
      label: 'Completed Tasks',
      value: completedTasks,
      sub: `${completionPct}% done`,
      to: '/tasks',
      icon: CheckCircle2,
      bg: '#DDF5E9',
      ink: '#277554',
    },
    {
      label: 'Pending Tasks',
      value: pendingTasks,
      sub: dueTodayCount > 0 ? `${dueTodayCount} due today` : 'All caught up',
      to: '/tasks',
      icon: Clock,
      bg: '#FFE8DC',
      ink: '#B35A30',
    },
  ];

  const ringRadius = 15;
  const ringCircumference = 2 * Math.PI * ringRadius;
  const ringOffset = ringCircumference * (1 - completionPct / 100);

  return (
    <section className="relative overflow-hidden rounded-2xl border border-[var(--ph-border)] bg-[linear-gradient(125deg,#EEE8FF_0%,#FFFFFF_52%,#FFE8DC_100%)] p-5 shadow-[var(--ph-shadow-sm)] sm:p-6">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -right-20 -top-24 h-64 w-64 rounded-full bg-[radial-gradient(circle,rgba(146,114,232,0.16)_0%,transparent_70%)]"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-24 left-1/3 h-56 w-56 rounded-full bg-[radial-gradient(circle,rgba(77,140,232,0.1)_0%,transparent_70%)]"
      />
      <div className="relative flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <p className="text-xs font-medium text-[var(--ph-text-secondary)]">
            {formatTodayBanner()}
            {isGuestMode
              ? ' · Guest Preview'
              : isPreviewMode
              ? ' · Local Preview Workspace'
              : ''}
          </p>
          <h2 className="mt-1.5 font-display text-2xl font-bold tracking-tight text-[var(--ph-text-primary)] sm:text-[28px]">
            {getGreeting()}, {firstName}
          </h2>
          <p className="mt-1 max-w-xl text-sm text-[var(--ph-text-secondary)]">
            {dueTodayCount > 0
              ? `You have ${dueTodayCount} priority task${dueTodayCount === 1 ? '' : 's'} scheduled today across ${activeProjects} active project${activeProjects === 1 ? '' : 's'}.`
              : `Your schedule is clear for today · ${activeProjects} active project${activeProjects === 1 ? '' : 's'} progressing smoothly.`}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <Button
            variant="outline"
            size="md"
            onClick={onNewProject}
            className="bg-white/90 hover:bg-white"
          >
            <FolderPlus className="h-4 w-4 text-[var(--ph-accent)]" />
            <span>Quick Create Project</span>
          </Button>
          <Button variant="primary" size="md" onClick={onNewTask}>
            <Plus className="h-4 w-4" />
            <span>Add Task</span>
          </Button>
        </div>
      </div>

      {/* Compact Balanced Overview Strip */}
      <div className="relative mt-6 grid grid-cols-2 gap-3 rounded-xl border border-[var(--ph-border)] bg-white/92 p-3 backdrop-blur-sm sm:grid-cols-4 sm:divide-x sm:divide-[var(--ph-border)] sm:gap-0 sm:p-0">
        {overviewItems.map((item) => {
          const Icon = item.icon;
          const isCompletedCard = item.label === 'Completed Tasks';
          return (
            <Link
              key={item.label}
              to={item.to}
              className="group flex items-center gap-3 rounded-lg px-2 py-1.5 transition-colors hover:bg-[var(--ph-bg-hover)]/75 sm:rounded-none sm:first:rounded-l-xl sm:last:rounded-r-xl sm:px-4 sm:py-3.5"
            >
              {isCompletedCard ? (
                <div className="relative flex h-9 w-9 shrink-0 items-center justify-center transition-transform duration-150 group-hover:scale-105">
                  <svg className="h-9 w-9 -rotate-90" viewBox="0 0 38 38" aria-hidden="true">
                    <circle cx="19" cy="19" r={ringRadius} fill="none" stroke="#DDF5E9" strokeWidth="3.5" />
                    <circle
                      cx="19"
                      cy="19"
                      r={ringRadius}
                      fill="none"
                      stroke="#277554"
                      strokeWidth="3.5"
                      strokeLinecap="round"
                      strokeDasharray={ringCircumference}
                      strokeDashoffset={ringOffset}
                      className="transition-all duration-300"
                    />
                  </svg>
                  <span className="absolute font-mono text-[9px] font-bold text-[#277554] tabular-nums">
                    {completionPct}%
                  </span>
                </div>
              ) : (
                <div
                  className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg transition-transform duration-150 group-hover:scale-105"
                  style={{ backgroundColor: item.bg, color: item.ink }}
                >
                  <Icon className="h-4 w-4" />
                </div>
              )}
              <div className="min-w-0">
                <p className="text-[11px] font-medium text-[var(--ph-text-secondary)] truncate">
                  {item.label}
                </p>
                <div className="flex items-baseline gap-1.5">
                  <span className="font-display text-lg font-bold text-[var(--ph-text-primary)] tabular-nums">
                    {item.value}
                  </span>
                  <span className="hidden xl:inline truncate text-[11px] text-[var(--ph-text-muted)]">
                    {item.sub}
                  </span>
                </div>
              </div>
            </Link>
          );
        })}
      </div>
    </section>
  );
};
