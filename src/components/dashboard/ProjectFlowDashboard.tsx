import React, { useMemo, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  ArrowRight,
  ArrowUp,
  TrendingUp,
  TrendingDown,
  Activity,
  CheckCircle,
  Clock,
  AlertCircle,
  Users,
  Folder,
  Calendar,
  BarChart3,
} from 'lucide-react';
import { useWorkspace } from '../../features/workspace/WorkspaceContext';
import { useProjectMeta } from '../../features/projects/projectMetaStore';
import { isTaskDone } from '../../lib/statusMeta';
import { isOverdueISO, isTodayISO } from '../../lib/date';

// Animation variants
const EXPO = [0.16, 1, 0.3, 1] as const;
const IN_OUT = [0.65, 0, 0.35, 1] as const;

interface StatCardProps {
  title: string;
  value: number | string;
  change?: number;
  changeLabel?: string;
  icon: React.ElementType;
  delay?: number;
}

const StatCard: React.FC<StatCardProps> = ({
  title,
  value,
  change,
  changeLabel,
  icon: Icon,
  delay = 0,
}) => {
  const isPositive = change !== undefined && change >= 0;

  return (
    <motion.div
      initial={{ opacity: 0, y: 20, scale: 0.985 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ duration: 0.7, ease: EXPO, delay }}
      className="relative overflow-hidden rounded-2xl border border-[var(--pf-border-default)] bg-[var(--pf-card-bg)] p-6 shadow-[var(--pf-shadow-sm)] transition-all duration-300 hover:-translate-y-1 hover:shadow-[var(--pf-shadow-md)]"
    >
      {/* Subtle gradient background */}
      <div className="absolute inset-0 bg-gradient-to-br from-[var(--pf-bg-subtle)] to-transparent opacity-50" />
      
      <div className="relative">
        <div className="flex items-center justify-between mb-4">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[var(--pf-bg-secondary)] text-[var(--pf-text-primary)]">
            <Icon className="h-5 w-5" strokeWidth={2} />
          </div>
          
          {change !== undefined && (
            <div
              className={`flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-semibold ${
                isPositive
                  ? 'bg-[var(--pf-status-success-bg)] text-[var(--pf-status-success)]'
                  : 'bg-[var(--pf-status-error-bg)] text-[var(--pf-status-error)]'
              }`}
            >
              {isPositive ? (
                <TrendingUp className="h-3 w-3" strokeWidth={2.5} />
              ) : (
                <TrendingDown className="h-3 w-3" strokeWidth={2.5} />
              )}
              {Math.abs(change)}%
            </div>
          )}
        </div>

        <div className="space-y-1">
          <h3 className="text-sm font-medium text-[var(--pf-text-secondary)]">
            {title}
          </h3>
          <p className="text-3xl font-bold tracking-tight text-[var(--pf-text-primary)]">
            {value}
          </p>
          {changeLabel && (
            <p className="text-xs text-[var(--pf-text-muted)]">{changeLabel}</p>
          )}
        </div>
      </div>
    </motion.div>
  );
};

interface ProgressRingProps {
  progress: number;
  size?: number;
  strokeWidth?: number;
  delay?: number;
}

const ProgressRing: React.FC<ProgressRingProps> = ({
  progress,
  size = 120,
  strokeWidth = 8,
  delay = 0,
}) => {
  const radius = (size - strokeWidth) / 2;
  const circumference = radius * 2 * Math.PI;
  const offset = circumference - (progress / 100) * circumference;

  return (
    <div className="relative inline-flex items-center justify-center">
      <svg width={size} height={size} className="-rotate-90">
        {/* Background circle */}
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="var(--pf-border-default)"
          strokeWidth={strokeWidth}
        />
        {/* Progress circle */}
        <motion.circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="var(--pf-text-primary)"
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          strokeDasharray={circumference}
          initial={{ strokeDashoffset: circumference }}
          animate={{ strokeDashoffset: offset }}
          transition={{ duration: 1.4, ease: IN_OUT, delay }}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="text-2xl font-bold text-[var(--pf-text-primary)]">
          {Math.round(progress)}%
        </span>
        <span className="text-xs text-[var(--pf-text-muted)]">Complete</span>
      </div>
    </div>
  );
};

interface ActivityItemProps {
  type: 'project' | 'task' | 'member';
  title: string;
  description: string;
  time: string;
  delay?: number;
}

const ActivityItem: React.FC<ActivityItemProps> = ({
  type,
  title,
  description,
  time,
  delay = 0,
}) => {
  const getIcon = () => {
    switch (type) {
      case 'project':
        return <Folder className="h-4 w-4" />;
      case 'task':
        return <CheckCircle className="h-4 w-4" />;
      case 'member':
        return <Users className="h-4 w-4" />;
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0, x: -10 }}
      animate={{ opacity: 1, x: 0 }}
      transition={{ duration: 0.5, delay }}
      className="flex items-start gap-3 rounded-lg border border-[var(--pf-border-subtle)] bg-[var(--pf-bg-hover)] p-3 transition-colors hover:border-[var(--pf-border-default)] hover:bg-[var(--pf-bg-secondary)]"
    >
      <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[var(--pf-bg-elevated)] text-[var(--pf-text-primary)]">
        {getIcon()}
      </div>
      <div className="min-w-0 flex-1">
        <p className="text-sm font-medium text-[var(--pf-text-primary)]">
          {title}
        </p>
        <p className="text-xs text-[var(--pf-text-muted)]">{description}</p>
        <p className="mt-1 text-xs text-[var(--pf-text-muted)]">{time}</p>
      </div>
    </motion.div>
  );
};

export const ProjectFlowDashboard: React.FC = () => {
  const { projects, tasks } = useWorkspace();
  const { getMeta } = useProjectMeta();

  const stats = useMemo(() => {
    const totalProjects = projects.length;
    const activeProjects = projects.filter((p) => p.status === 'active').length;
    const completedProjects = projects.filter((p) => p.status === 'done').length;

    const totalTasks = tasks.length;
    const completedTasks = tasks.filter((t) => isTaskDone(t.status)).length;
    const overdueTasks = tasks.filter(
      (t) => !isTaskDone(t.status) && isOverdueISO(t.dueDate)
    ).length;
    const todayTasks = tasks.filter(
      (t) => !isTaskDone(t.status) && isTodayISO(t.dueDate)
    ).length;

    const avgProgress =
      totalProjects > 0
        ? Math.round(
            projects.reduce((sum, p) => {
              const projectTasks = tasks.filter((t) => t.projectId === p.id);
              const done = projectTasks.filter((t) => isTaskDone(t.status)).length;
              return sum + (projectTasks.length > 0 ? (done / projectTasks.length) * 100 : 0);
            }, 0) / totalProjects
          )
        : 0;

    const totalCollaborators = new Set(
      projects.flatMap((p) => getMeta(p).collaborators)
    ).size;

    return {
      totalProjects,
      activeProjects,
      completedProjects,
      totalTasks,
      completedTasks,
      overdueTasks,
      todayTasks,
      avgProgress,
      totalCollaborators,
    };
  }, [projects, tasks, getMeta]);

  const recentActivity = useMemo(() => {
    // Mock recent activity - in a real app this would come from a log
    return [
      {
        type: 'project' as const,
        title: 'New Project Created',
        description: 'Marketing Campaign Q1',
        time: '2 hours ago',
      },
      {
        type: 'task' as const,
        title: 'Task Completed',
        description: 'Review dashboard mockups',
        time: '4 hours ago',
      },
      {
        type: 'member' as const,
        title: 'Collaborator Added',
        description: 'Sarah joined Product Launch',
        time: '1 day ago',
      },
    ];
  }, []);

  return (
    <div className="space-y-6">
      {/* Welcome Section */}
      <motion.div
        initial={{ opacity: 0, y: -10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.7, ease: EXPO }}
        className="mb-8"
      >
        <h1 className="mb-2 text-4xl font-bold tracking-tight text-[var(--pf-text-primary)]">
          Dashboard Overview
        </h1>
        <p className="text-lg text-[var(--pf-text-secondary)]">
          Track your projects, tasks, and team performance
        </p>
      </motion.div>

      {/* Primary Stats Grid */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-4">
        <StatCard
          title="Active Projects"
          value={stats.activeProjects}
          change={12}
          changeLabel="vs last week"
          icon={Folder}
          delay={0.1}
        />
        <StatCard
          title="Tasks Completed"
          value={stats.completedTasks}
          change={8}
          changeLabel={`${stats.totalTasks - stats.completedTasks} remaining`}
          icon={CheckCircle}
          delay={0.2}
        />
        <StatCard
          title="Due Today"
          value={stats.todayTasks}
          change={-15}
          changeLabel={`${stats.overdueTasks} overdue`}
          icon={Clock}
          delay={0.3}
        />
        <StatCard
          title="Team Members"
          value={stats.totalCollaborators}
          change={5}
          changeLabel="across all projects"
          icon={Users}
          delay={0.4}
        />
      </div>

      {/* Main Content Grid */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Progress Overview */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.7, ease: EXPO, delay: 0.5 }}
          className="lg:col-span-5 rounded-2xl border border-[var(--pf-border-default)] bg-[var(--pf-card-bg)] p-6 shadow-[var(--pf-shadow-sm)]"
        >
          <h2 className="mb-6 text-xl font-bold text-[var(--pf-text-primary)]">
            Overall Progress
          </h2>
          <div className="flex flex-col items-center space-y-6">
            <ProgressRing progress={stats.avgProgress} delay={0.6} />
            <div className="grid w-full grid-cols-2 gap-4 text-center">
              <div className="rounded-xl bg-[var(--pf-bg-secondary)] p-4">
                <p className="text-2xl font-bold text-[var(--pf-text-primary)]">
                  {stats.completedProjects}
                </p>
                <p className="text-sm text-[var(--pf-text-muted)]">Completed</p>
              </div>
              <div className="rounded-xl bg-[var(--pf-bg-secondary)] p-4">
                <p className="text-2xl font-bold text-[var(--pf-text-primary)]">
                  {stats.activeProjects}
                </p>
                <p className="text-sm text-[var(--pf-text-muted)]">In Progress</p>
              </div>
            </div>
          </div>
        </motion.div>

        {/* Recent Activity */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.7, ease: EXPO, delay: 0.6 }}
          className="lg:col-span-7 rounded-2xl border border-[var(--pf-border-default)] bg-[var(--pf-card-bg)] p-6 shadow-[var(--pf-shadow-sm)]"
        >
          <div className="mb-6 flex items-center justify-between">
            <h2 className="text-xl font-bold text-[var(--pf-text-primary)]">
              Recent Activity
            </h2>
            <Activity className="h-5 w-5 text-[var(--pf-text-muted)]" />
          </div>
          <div className="space-y-3">
            {recentActivity.map((item, index) => (
              <ActivityItem
                key={index}
                {...item}
                delay={0.7 + index * 0.1}
              />
            ))}
          </div>
        </motion.div>
      </div>

      {/* Quick Stats Bar */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.7, ease: EXPO, delay: 0.9 }}
        className="grid grid-cols-1 gap-4 md:grid-cols-3"
      >
        <div className="flex items-center gap-4 rounded-xl border border-[var(--pf-border-default)] bg-[var(--pf-card-bg)] p-4">
          <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-[var(--pf-status-info-bg)]">
            <BarChart3 className="h-6 w-6 text-[var(--pf-status-info)]" />
          </div>
          <div>
            <p className="text-sm text-[var(--pf-text-muted)]">Completion Rate</p>
            <p className="text-2xl font-bold text-[var(--pf-text-primary)]">
              {Math.round((stats.completedTasks / (stats.totalTasks || 1)) * 100)}%
            </p>
          </div>
        </div>

        <div className="flex items-center gap-4 rounded-xl border border-[var(--pf-border-default)] bg-[var(--pf-card-bg)] p-4">
          <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-[var(--pf-status-warning-bg)]">
            <AlertCircle className="h-6 w-6 text-[var(--pf-status-warning)]" />
          </div>
          <div>
            <p className="text-sm text-[var(--pf-text-muted)]">Needs Attention</p>
            <p className="text-2xl font-bold text-[var(--pf-text-primary)]">
              {stats.overdueTasks}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-4 rounded-xl border border-[var(--pf-border-default)] bg-[var(--pf-card-bg)] p-4">
          <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-[var(--pf-status-success-bg)]">
            <Calendar className="h-6 w-6 text-[var(--pf-status-success)]" />
          </div>
          <div>
            <p className="text-sm text-[var(--pf-text-muted)]">This Week</p>
            <p className="text-2xl font-bold text-[var(--pf-text-primary)]">
              {stats.todayTasks}
            </p>
          </div>
        </div>
      </motion.div>
    </div>
  );
};
