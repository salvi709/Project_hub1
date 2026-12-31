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
      label: 'Active Projects',
      value: activeProjects,
      sub: `${totalProjects} total`,
      to: '/projects',
      icon: FolderKanban,
      bg: '#F5F5F5',
      ink: '#262626',
    },
    {
      label: 'Open Tasks',
      value: pendingTasks,
      sub: dueTodayCount > 0 ? `${dueTodayCount} due soon` : 'On track',
      to: '/tasks',
      icon: Clock,
      bg: '#F5F5F5',
      ink: '#404040',
    },
    {
      label: 'Completed',
      value: completedTasks,
      sub: `${completionPct}% done`,
      to: '/tasks',
      icon: CheckCircle2,
      bg: '#F5F5F5',
      ink: '#262626',
    },
    {
      label: 'All Projects',
      value: totalProjects,
      sub: 'Personal & collab',
      to: '/projects',
      icon: Layers,
      bg: '#F5F5F5',
      ink: '#111111',
    },
  ];

  const ringRadius = 15;
  const ringCircumference = 2 * Math.PI * ringRadius;
  const ringOffset = ringCircumference * (1 - completionPct / 100);

  return (
    <section className="relative overflow-hidden rounded-2xl border border-[var(--pf-border-medium)] bg-[var(--pf-sidebar-bg)] p-5 shadow-[var(--pf-shadow-sm)] sm:p-6">
      <div className="relative flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <p className="text-xs font-medium text-[var(--pf-text-secondary)]">
            {formatTodayBanner()}
            {isGuestMode ? ' · Guest Preview' : isPreviewMode ? ' · Local Preview' : ''}
          </p>
          <h2 className="mt-1 font-display text-2xl font-bold tracking-tight text-[var(--pf-text-primary)] sm:text-[30px]">
            {getGreeting()}, {firstName}
          </h2>
          <p className="mt-1 max-w-xl text-sm text-[var(--pf-text-secondary)]">
            {dueTodayCount > 0
              ? `${dueTodayCount} task${dueTodayCount === 1 ? '' : 's'} need attention across ${activeProjects} active project${activeProjects === 1 ? '' : 's'}.`
              : `${activeProjects} active project${activeProjects === 1 ? '' : 's'} on track today.`}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <Button
            variant="outline"
            size="md"
            onClick={onNewProject}
            className="bg-white hover:bg-[var(--ph-bg-subtle)]"
          >
            <FolderPlus className="h-4 w-4 text-[var(--pf-sidebar-accent-bg)]" />
            <span>New Project</span>
          </Button>
          <Button variant="primary" size="md" onClick={onNewTask}>
            <Plus className="h-4 w-4" />
            <span>Add Task</span>
          </Button>
        </div>
      </div>

      {/* Balanced Overview Strip */}
      <div className="relative mt-5 grid grid-cols-2 gap-3 rounded-xl border border-[var(--pf-border-medium)] bg-white p-3 shadow-[var(--pf-shadow-sm)] sm:grid-cols-4 sm:divide-x sm:divide-[var(--pf-border-default)] sm:gap-0 sm:p-0">
        {overviewItems.map((item) => {
          const Icon = item.icon;
          const isCompletedCard = item.label === 'Completed';
          return (
            <Link
              key={item.label}
              to={item.to}
              className="group flex items-center gap-3 rounded-lg px-2 py-2 transition-colors hover:bg-[var(--ph-bg-subtle)] sm:rounded-none sm:first:rounded-l-xl sm:last:rounded-r-xl sm:px-4 sm:py-3.5"
            >
              {isCompletedCard ? (
                <div className="relative flex h-10 w-10 shrink-0 items-center justify-center transition-transform duration-150 group-hover:scale-105">
                  <svg className="h-10 w-10 -rotate-90" viewBox="0 0 38 38" aria-hidden="true">
                    <circle cx="19" cy="19" r={ringRadius} fill="none" stroke="#F5F5F5" strokeWidth="3.5" />
                    <circle
                      cx="19"
                      cy="19"
                      r={ringRadius}
                      fill="none"
                      stroke="#262626"
                      strokeWidth="3.5"
                      strokeLinecap="round"
                      strokeDasharray={ringCircumference}
                      strokeDashoffset={ringOffset}
                      className="transition-all duration-300"
                    />
                  </svg>
                  <span className="absolute font-mono text-[9.5px] font-bold text-[#111111] tabular-nums">
                    {completionPct}%
                  </span>
                </div>
              ) : (
                <div
                  className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg transition-transform duration-150 group-hover:scale-105"
                  style={{ backgroundColor: item.bg, color: item.ink }}
                >
                  <Icon className="h-[18px] w-[18px]" />
                </div>
              )}
              <div className="min-w-0">
                <p className="text-xs font-medium text-[var(--pf-text-secondary)] truncate">
                  {item.label}
                </p>
                <div className="flex items-baseline gap-1.5">
                  <span className="font-display text-xl font-bold text-[var(--pf-text-primary)] tabular-nums">
                    {item.value}
                  </span>
                  <span className="hidden xl:inline truncate text-[11px] text-[var(--pf-text-muted)]">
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
