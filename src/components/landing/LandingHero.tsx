import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'motion/react';
import {
  ArrowRight,
  Calendar,
  Check,
  CheckCircle2,
  Clock,
  Eye,
  FolderKanban,
  GitBranch,
  Hash,
  Kanban,
  Layers,
  LayoutDashboard,
  Users,
} from 'lucide-react';
import { useAuth } from '../../features/auth/AuthContext';
import { Button } from '../ui/Button';
import { PH_EASE } from '../ui/MotionPrimitives';

interface LandingHeroProps {
  getStartedPath: string;
}

type HeroOsView = 'overview' | 'kanban' | 'schedule' | 'collab';

const OS_VIEWS: { id: HeroOsView; label: string; icon: React.ComponentType<{ className?: string }> }[] =
  [
    { id: 'overview', label: 'Overview', icon: LayoutDashboard },
    { id: 'kanban', label: 'Kanban', icon: Kanban },
    { id: 'collab', label: 'Collab', icon: Users },
    { id: 'schedule', label: 'Schedule', icon: Calendar },
  ];

const HERO_COLLAB_MEMBERS = [
  { initials: 'RS', name: 'Riya Sharma', role: 'Backend', bg: '#F5F5F5', ink: '#262626' },
  { initials: 'AM', name: 'Arjun Mehta', role: 'Reviewer', bg: '#F5F5F5', ink: '#111111' },
  { initials: 'AP', name: 'Ananya Patel', role: 'Design Lead', bg: '#F5F5F5', ink: '#404040' },
  { initials: 'KV', name: 'Kabir Verma', role: 'Frontend', bg: '#F5F5F5', ink: '#111111' },
];

const HERO_COLLAB_MESSAGES = [
  {
    sender: 'Riya',
    channel: 'development',
    time: '10:14 AM',
    text: 'Rate limiter middleware tests are green — ready for review before the release tag.',
    bg: '#F5F5F5',
    ink: '#262626',
    initials: 'RS',
  },
  {
    sender: 'Ananya',
    channel: 'design',
    time: '10:28 AM',
    text: 'Uploaded updated spacing tokens to Design References for the Collab Workspace view.',
    bg: '#F5F5F5',
    ink: '#404040',
    initials: 'AP',
  },
];

const PREVIEW_PROJECTS = [
  {
    name: 'ProjectFlow Core',
    category: 'Product · High priority',
    progress: 78,
    tasksLabel: '7/9 tasks',
    repo: 'project_hub',
    bar: '#111111',
    soft: '#F5F5F5',
  },
  {
    name: 'Edge API Gateway',
    category: 'Backend · Urgent',
    progress: 54,
    tasksLabel: '4/7 tasks',
    repo: 'edge-gateway',
    bar: '#404040',
    soft: '#F5F5F5',
  },
];

const INITIAL_TODAY_TASKS = [
  {
    id: 'hero-t1',
    title: 'Finalize milestone timeline',
    project: 'ProjectFlow Core',
    priority: 'High',
    bg: '#F5F5F5',
    done: false,
  },
  {
    id: 'hero-t2',
    title: 'Review API gateway rate limits',
    project: 'Edge API Gateway',
    priority: 'Urgent',
    bg: '#F5F5F5',
    done: false,
  },
  {
    id: 'hero-t3',
    title: 'Ship release checklist notes',
    project: 'Design System',
    priority: 'Medium',
    bg: '#F5F5F5',
    done: true,
  },
];

const INITIAL_BOARD_TASKS: {
  id: string;
  title: string;
  project: string;
  stage: 'todo' | 'in_progress' | 'completed';
}[] = [
  { id: 'b1', title: 'Document Supabase RLS rules', project: 'ProjectFlow Core', stage: 'todo' },
  { id: 'b2', title: 'Verify webhook retry backoff', project: 'Edge API Gateway', stage: 'todo' },
  {
    id: 'b3',
    title: 'Polish weekly productivity chart',
    project: 'ProjectFlow Core',
    stage: 'in_progress',
  },
  { id: 'b4', title: 'Sync GitHub branch metadata', project: 'Edge API Gateway', stage: 'in_progress' },
  { id: 'b5', title: 'Lock Fresh Lavender color tokens', project: 'Design System', stage: 'completed' },
];

const CAPSULE_DAYS = [
  { day: 'Mon', done: 24, open: 16 },
  { day: 'Tue', done: 32, open: 12 },
  { day: 'Wed', done: 20, open: 24 },
  { day: 'Thu', done: 36, open: 10 },
  { day: 'Fri', done: 28, open: 14 },
];

const SCHEDULE_ITEMS = [
  { date: 'Today', title: 'Finalize milestone timeline', project: 'ProjectFlow Core', kind: 'Task', tint: '#F5F5F5', ink: '#111111' },
  { date: 'Tomorrow', title: 'Edge API Gateway beta milestone', project: 'Release 1.4', kind: 'Milestone', tint: '#F5F5F5', ink: '#111111' },
  { date: 'Thu', title: 'Architecture notes & spec review', project: 'Design System', kind: 'Note', tint: '#F5F5F5', ink: '#404040' },
  { date: 'Fri', title: 'Repository branch cleanup', project: 'salvi709/project_hub', kind: 'GitHub', tint: '#F5F5F5', ink: '#262626' },
];

export const LandingHero: React.FC<LandingHeroProps> = ({ getStartedPath }) => {
  const navigate = useNavigate();
  const { enterGuestMode } = useAuth();
  const [osView, setOsView] = useState<HeroOsView>('overview');
  const [activeNavLabel, setActiveNavLabel] = useState<string>('Overview');
  const [previewTasks, setPreviewTasks] = useState(INITIAL_TODAY_TASKS);
  const [boardTasks, setBoardTasks] = useState(INITIAL_BOARD_TASKS);

  const handleTryGuestPreview = () => {
    enterGuestMode();
    navigate('/overview');
  };

  const togglePreviewTask = (id: string) => {
    setPreviewTasks((prev) => prev.map((t) => (t.id === id ? { ...t, done: !t.done } : t)));
  };

  const advanceBoardTask = (id: string) => {
    setBoardTasks((prev) =>
      prev.map((item) => {
        if (item.id !== id) return item;
        const nextStage =
          item.stage === 'todo'
            ? 'in_progress'
            : item.stage === 'in_progress'
              ? 'completed'
              : 'todo';
        return { ...item, stage: nextStage };
      })
    );
  };

  const completedDelta =
    previewTasks.filter((t) => t.done).length -
    INITIAL_TODAY_TASKS.filter((t) => t.done).length;

  const previewMetrics = [
    { label: 'Projects', value: 4, icon: Layers, bg: '#F5F5F5', ink: '#111111' },
    { label: 'Active', value: 2, icon: FolderKanban, bg: '#F5F5F5', ink: '#262626' },
    {
      label: 'Completed',
      value: 12 + completedDelta,
      icon: CheckCircle2,
      bg: '#F5F5F5',
      ink: '#111111',
    },
    {
      label: 'Upcoming',
      value: 5 - completedDelta,
      icon: Clock,
      bg: '#F5F5F5',
      ink: '#404040',
    },
  ];

  const handleExplorePlatform = (e: React.MouseEvent<HTMLAnchorElement>) => {
    const target = document.getElementById('platform');
    if (target) {
      e.preventDefault();
      target.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  return (
    <section
      id="top"
      className="relative overflow-hidden border-b border-[var(--pf-border-medium)] bg-[var(--pf-sidebar-bg)] pt-12 pb-16 sm:pt-16 sm:pb-24"
    >
      {/* Subtle architectural hairline grid */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 opacity-[0.45]"
        style={{
          backgroundImage:
            'linear-gradient(to right, rgba(0, 0, 0, 0.04) 1px, transparent 1px), linear-gradient(to bottom, rgba(0, 0, 0, 0.04) 1px, transparent 1px)',
          backgroundSize: '44px 44px',
          maskImage: 'radial-gradient(ellipse 80% 70% at 50% 25%, #000 45%, transparent 100%)',
        }}
      />

      <div className="relative mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        {/* Centered Editorial Hero Copy */}
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.24, ease: PH_EASE }}
          className="mx-auto max-w-3xl text-center"
        >
          <p className="text-sm font-medium text-[var(--pf-sidebar-accent-text)]">
            Personal &amp; team project operating system
          </p>

          <h1
            className="mt-3 font-display font-bold tracking-tight text-[var(--pf-text-primary)]"
            style={{ fontSize: 'clamp(2.35rem, 4.5vw, 3.75rem)', lineHeight: 1.07 }}
          >
            Your projects, tasks, and code in one calm operating system.
          </h1>

          <p className="mx-auto mt-5 max-w-2xl text-base leading-relaxed text-[var(--pf-text-secondary)] sm:text-[17px]">
            Plan personal milestones, coordinate inside dedicated Collab Workspaces, move work
            across Kanban stages, and link GitHub repositories from one organized interface.
          </p>

          <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
            <Button asChild size="lg" className="h-11 w-full px-6 text-sm sm:w-auto">
              <Link to={getStartedPath}>
                <span>Get Started</span>
                <ArrowRight className="h-4 w-4" />
              </Link>
            </Button>
            <Button
              asChild
              variant="outline"
              size="lg"
              className="h-11 w-full bg-white/90 px-6 text-sm hover:bg-white sm:w-auto"
            >
              <a href="#platform" onClick={handleExplorePlatform}>
                Explore the OS
              </a>
            </Button>
          </div>

          <button
            type="button"
            onClick={handleTryGuestPreview}
            className="mt-4 inline-flex items-center gap-1.5 text-xs font-medium text-[var(--pf-text-secondary)] transition-colors hover:text-[var(--pf-sidebar-accent-bg-hover)] cursor-pointer"
          >
            <Eye className="h-3.5 w-3.5 text-[var(--pf-sidebar-accent-bg)]" />
            <span>Try Guest Preview with sample data</span>
            <ArrowRight className="h-3 w-3 opacity-75" />
          </button>
        </motion.div>

        {/* Interactive ProjectFlow OS Deck */}
        <motion.div
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.28, delay: 0.08, ease: PH_EASE }}
          className="mx-auto mt-12 max-w-5xl"
        >
          <div className="overflow-hidden rounded-2xl border border-[var(--pf-border-default)] bg-white shadow-[0_22px_54px_rgba(0, 0, 0, 0.08),0_4px_16px_rgba(146,114,232,0.08)]">
            {/* OS Window Chrome with Interactive Mode Switcher */}
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--pf-border-default)] bg-[#FAFAFA] px-4 py-2.5">
              <div className="flex items-center gap-3">
                <span className="font-mono text-[11px] font-medium text-[var(--pf-text-primary)]">
                  ProjectFlow OS
                </span>
                <span className="hidden sm:inline text-[var(--pf-text-muted)]">/</span>
                <span className="hidden sm:inline text-[11px] text-[var(--pf-text-muted)]">
                  Interactive sample workspace
                </span>
              </div>

              <div
                role="tablist"
                aria-label="Hero workspace view mode"
                className="inline-flex items-center rounded-lg border border-[var(--pf-border-default)] bg-[var(--pf-bg-secondary)] p-0.5"
              >
                {OS_VIEWS.map((view) => {
                  const Icon = view.icon;
                  const active = osView === view.id;
                  return (
                    <button
                      key={view.id}
                      type="button"
                      role="tab"
                      aria-selected={active}
                      onClick={() => {
                        setOsView(view.id);
                        setActiveNavLabel(
                          view.id === 'overview'
                            ? 'Overview'
                            : view.id === 'kanban'
                            ? 'Tasks Board'
                            : view.id === 'collab'
                            ? 'Collab Space'
                            : 'Calendar'
                        );
                      }}
                      className={`relative inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-[11px] font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                        active
                          ? 'text-[var(--pf-text-primary)]'
                          : 'text-[var(--pf-text-secondary)] hover:text-[var(--pf-text-primary)]'
                      }`}
                    >
                      {active && (
                        <motion.span
                          layoutId="hero-os-tab"
                          transition={{ duration: 0.18, ease: PH_EASE }}
                          className="absolute inset-0 rounded-md bg-white shadow-[var(--pf-shadow-sm)]"
                        />
                      )}
                      <span className="relative z-10 inline-flex items-center gap-1.5">
                        <Icon className="h-3 w-3 text-[var(--pf-sidebar-accent-text)]" />
                        {view.label}
                      </span>
                    </button>
                  );
                })}
              </div>

              <span className="hidden md:inline text-[11px] font-medium text-[var(--pf-sidebar-accent-text)]">
                {osView === 'overview'
                  ? 'Click a task to check it off'
                  : osView === 'kanban'
                    ? 'Click a card to advance stage'
                    : osView === 'collab'
                      ? 'Team roles, channels & files'
                      : 'Weekly deadline timeline'}
              </span>
            </div>

            {/* Simulated App Frame */}
            <div className="grid grid-cols-1 bg-[var(--pf-bg-page)] md:grid-cols-12">
              {/* Mini Sidebar */}
              <div className="hidden border-r border-[var(--pf-border-default)] bg-white p-4 md:col-span-3 md:flex md:flex-col md:justify-between">
                <div className="space-y-4">
                  <div className="rounded-xl border border-[var(--pf-border-default)] bg-[#FAFAFA] px-3 py-2.5">
                    <p className="font-display text-xs font-semibold text-[var(--pf-text-primary)]">
                      Personal Workspace
                    </p>
                    <p className="text-[11px] text-[var(--pf-text-muted)]">
                      2 active · 12 completed
                    </p>
                  </div>
                  <div className="space-y-1 text-xs">
                    {[
                      { label: 'Overview', view: 'overview' as HeroOsView },
                      { label: 'My Projects', view: 'overview' as HeroOsView },
                      { label: 'Collab Space', view: 'collab' as HeroOsView },
                      { label: 'Tasks Board', view: 'kanban' as HeroOsView },
                      { label: 'Calendar', view: 'schedule' as HeroOsView },
                      { label: 'GitHub', view: 'overview' as HeroOsView },
                    ].map((item) => {
                      const isActive = activeNavLabel === item.label;
                      return (
                        <button
                          key={item.label}
                          type="button"
                          onClick={() => {
                            setOsView(item.view);
                            setActiveNavLabel(item.label);
                          }}
                          className={`flex w-full items-center rounded-lg px-2.5 py-2 text-left font-medium transition-colors cursor-pointer ${
                            isActive
                              ? 'bg-[var(--pf-bg-selected)] font-semibold text-[var(--pf-text-primary)]'
                              : 'text-[var(--pf-text-secondary)] hover:bg-[var(--pf-bg-hover)] hover:text-[var(--pf-text-primary)]'
                          }`}
                        >
                          {item.label}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Mini 5-day Cadence Strip */}
                <div className="rounded-xl border border-[var(--pf-border-default)] bg-[#FAFAFA] p-3">
                  <p className="text-[10px] font-semibold text-[var(--pf-text-secondary)]">
                    Weekly Cadence
                  </p>
                  <div className="mt-2 grid grid-cols-5 gap-1.5">
                    {CAPSULE_DAYS.map((d) => (
                      <div key={d.day} className="flex flex-col items-center gap-1">
                        <div className="flex h-11 w-full items-end justify-center gap-0.5 rounded-md bg-white p-1">
                          <div
                            className="w-1.5 rounded-full bg-[var(--pf-sidebar-accent-bg)]"
                            style={{ height: `${d.done}px` }}
                          />
                          <div
                            className="w-1.5 rounded-full bg-[#404040]"
                            style={{ height: `${d.open}px` }}
                          />
                        </div>
                        <span className="text-[9px] text-[var(--pf-text-muted)]">{d.day}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              {/* Dynamic OS Canvas */}
              <div className="p-4 sm:p-5 md:col-span-9">
                <AnimatePresence mode="wait">
                  {osView === 'overview' && (
                    <motion.div
                      key="hero-overview"
                      initial={{ opacity: 0, y: 6 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -4 }}
                      transition={{ duration: 0.16, ease: PH_EASE }}
                      className="space-y-4"
                    >
                      {/* Compact Metrics Strip */}
                      <div className="grid grid-cols-2 gap-2.5 rounded-xl border border-[var(--pf-border-default)] bg-white p-2.5 sm:grid-cols-4">
                        {previewMetrics.map((m) => {
                          const Icon = m.icon;
                          return (
                            <div
                              key={m.label}
                              className="flex items-center gap-2.5 rounded-lg px-2 py-1"
                            >
                              <div
                                className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg"
                                style={{ backgroundColor: m.bg, color: m.ink }}
                              >
                                <Icon className="h-4 w-4" />
                              </div>
                              <div>
                                <p className="text-[10px] font-medium text-[var(--pf-text-secondary)]">
                                  {m.label}
                                </p>
                                <p className="font-display text-sm font-bold text-[var(--pf-text-primary)] tabular-nums">
                                  {m.value}
                                </p>
                              </div>
                            </div>
                          );
                        })}
                      </div>

                      {/* Two-Column Preview Body */}
                      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
                        {/* Active Projects */}
                        <div className="rounded-xl border border-[var(--pf-border-default)] bg-white p-4 lg:col-span-7">
                          <div className="flex items-center justify-between border-b border-[var(--pf-border-default)] pb-2.5">
                            <span className="font-display text-xs font-bold text-[var(--pf-text-primary)]">
                              Active Projects
                            </span>
                            <span className="text-[11px] text-[var(--pf-text-muted)]">
                              2 running
                            </span>
                          </div>
                          <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
                            {PREVIEW_PROJECTS.map((proj) => (
                              <div
                                key={proj.name}
                                className="rounded-xl border border-[var(--pf-border-default)] bg-white p-3"
                              >
                                <p className="text-[10px] font-medium text-[var(--pf-text-secondary)]">
                                  {proj.category}
                                </p>
                                <p className="mt-1 font-display text-sm font-semibold text-[var(--pf-text-primary)]">
                                  {proj.name}
                                </p>
                                <div className="mt-3 flex items-center justify-between text-[11px]">
                                  <span className="text-[var(--pf-text-secondary)]">
                                    {proj.tasksLabel}
                                  </span>
                                  <span className="font-mono font-semibold text-[var(--pf-text-primary)] tabular-nums">
                                    {proj.progress}%
                                  </span>
                                </div>
                                <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-[var(--pf-bg-secondary)]">
                                  <div
                                    className="h-full rounded-full"
                                    style={{ width: `${proj.progress}%`, backgroundColor: proj.bar }}
                                  />
                                </div>
                                <div className="mt-2.5 flex items-center justify-between text-[10px] text-[var(--pf-text-muted)]">
                                  <span className="inline-flex items-center gap-1">
                                    <Calendar className="h-3 w-3" />
                                    This week
                                  </span>
                                  <span className="inline-flex items-center gap-1 font-mono">
                                    <GitBranch className="h-3 w-3" />
                                    {proj.repo}
                                  </span>
                                </div>
                              </div>
                            ))}
                          </div>
                        </div>

                        {/* Interactive Today's Priorities */}
                        <div className="rounded-xl border border-[var(--pf-border-default)] bg-white p-4 lg:col-span-5">
                          <div className="flex items-center justify-between border-b border-[var(--pf-border-default)] pb-2.5">
                            <span className="font-display text-xs font-bold text-[var(--pf-text-primary)]">
                              Today&apos;s Priorities
                            </span>
                            {previewTasks.filter((t) => !t.done).length === 0 ? (
                              <button
                                type="button"
                                onClick={() => setPreviewTasks(INITIAL_TODAY_TASKS)}
                                className="text-[11px] font-semibold text-[var(--pf-sidebar-accent-text)] hover:underline cursor-pointer"
                              >
                                All caught up · Reset
                              </button>
                            ) : (
                              <span className="text-[11px] font-medium text-[var(--pf-sidebar-accent-text)] tabular-nums">
                                {previewTasks.filter((t) => !t.done).length} remaining
                              </span>
                            )}
                          </div>
                          <div className="mt-2.5 h-1 w-full overflow-hidden rounded-full bg-[var(--pf-bg-secondary)]">
                            <div
                              className="h-full rounded-full bg-[var(--pf-sidebar-accent-bg)] transition-all duration-300 ease-out"
                              style={{
                                width: `${Math.round(
                                  (previewTasks.filter((t) => t.done).length /
                                    previewTasks.length) *
                                    100
                                )}%`,
                              }}
                            />
                          </div>
                          <div className="mt-3 space-y-2">
                            {previewTasks.map((task) => (
                              <button
                                key={task.id}
                                type="button"
                                onClick={() => togglePreviewTask(task.id)}
                                className="flex w-full items-center justify-between gap-2.5 rounded-lg p-2.5 text-left transition-transform duration-150 hover:-translate-y-0.5 cursor-pointer"
                                style={{ backgroundColor: task.bg }}
                              >
                                <div className="flex min-w-0 items-center gap-2.5">
                                  <span
                                    className={`flex h-4 w-4 shrink-0 items-center justify-center rounded border transition-colors ${
                                      task.done
                                        ? 'border-[var(--pf-sidebar-accent-bg)] bg-[var(--pf-sidebar-accent-bg)] text-white'
                                        : 'border-[#000000]/20 bg-white'
                                    }`}
                                  >
                                    {task.done && <Check className="h-2.5 w-2.5" />}
                                  </span>
                                  <div className="min-w-0">
                                    <p
                                      className={`truncate text-xs font-semibold ${
                                        task.done
                                          ? 'line-through text-[var(--pf-text-muted)]'
                                          : 'text-[var(--pf-text-primary)]'
                                      }`}
                                    >
                                      {task.title}
                                    </p>
                                    <p className="truncate text-[10px] text-[var(--pf-text-secondary)]">
                                      {task.project}
                                    </p>
                                  </div>
                                </div>
                                <span className="shrink-0 font-mono text-[10px] font-medium text-[var(--pf-text-secondary)]">
                                  {task.priority}
                                </span>
                              </button>
                            ))}
                          </div>
                        </div>
                      </div>
                    </motion.div>
                  )}

                  {osView === 'kanban' && (
                    <motion.div
                      key="hero-kanban"
                      initial={{ opacity: 0, y: 6 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -4 }}
                      transition={{ duration: 0.16, ease: PH_EASE }}
                      className="grid grid-cols-1 gap-3 sm:grid-cols-3"
                    >
                      {(
                        [
                          {
                            stage: 'todo' as const,
                            title: 'To Do',
                            surface: '#FAFAFA',
                            head: '#F5F5F5',
                            ink: '#111111',
                          },
                          {
                            stage: 'in_progress' as const,
                            title: 'In Progress',
                            surface: '#FAFAFA',
                            head: '#F5F5F5',
                            ink: '#262626',
                          },
                          {
                            stage: 'completed' as const,
                            title: 'Completed',
                            surface: '#FAFAFA',
                            head: '#F5F5F5',
                            ink: '#111111',
                          },
                        ] as const
                      ).map((col) => {
                        const items = boardTasks.filter((t) => t.stage === col.stage);
                        return (
                          <div
                            key={col.stage}
                            className="rounded-xl border border-[var(--pf-border-default)] p-3"
                            style={{ backgroundColor: col.surface }}
                          >
                            <div
                              className="mb-2.5 flex items-center justify-between rounded-lg px-2.5 py-1.5"
                              style={{ backgroundColor: col.head, color: col.ink }}
                            >
                              <span className="font-display text-xs font-bold">{col.title}</span>
                              <span className="font-mono text-[11px] font-semibold tabular-nums">
                                {items.length}
                              </span>
                            </div>
                            <div className="space-y-2">
                              {items.map((item) => (
                                <button
                                  key={item.id}
                                  type="button"
                                  onClick={() => advanceBoardTask(item.id)}
                                  className="w-full rounded-lg border border-[var(--pf-border-default)] bg-white p-2.5 text-left shadow-[var(--pf-shadow-sm)] transition-transform duration-150 hover:-translate-y-0.5 cursor-pointer"
                                >
                                  <p
                                    className={`font-display text-xs font-semibold ${
                                      item.stage === 'completed'
                                        ? 'line-through text-[var(--pf-text-muted)]'
                                        : 'text-[var(--pf-text-primary)]'
                                    }`}
                                  >
                                    {item.title}
                                  </p>
                                  <p className="mt-1 text-[10px] text-[var(--pf-text-secondary)]">
                                    {item.project} · Tap to move
                                  </p>
                                </button>
                              ))}
                            </div>
                          </div>
                        );
                      })}
                    </motion.div>
                  )}

                  {osView === 'collab' && (
                    <motion.div
                      key="hero-collab"
                      initial={{ opacity: 0, y: 6 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -4 }}
                      transition={{ duration: 0.16, ease: PH_EASE }}
                      className="grid grid-cols-1 gap-4 lg:grid-cols-12"
                    >
                      <div className="rounded-xl border border-[var(--pf-border-default)] bg-white p-4 lg:col-span-5">
                        <div className="flex items-center justify-between border-b border-[var(--pf-border-default)] pb-2.5">
                          <span className="font-display text-xs font-bold text-[var(--pf-text-primary)]">
                            Edge API Gateway · Team
                          </span>
                          <span className="font-mono text-[10px] font-medium text-[var(--ph-sky-ink)] tabular-nums">
                            {HERO_COLLAB_MEMBERS.length} members
                          </span>
                        </div>
                        <div className="mt-3 space-y-2.5">
                          {HERO_COLLAB_MEMBERS.map((member) => (
                            <div
                              key={member.name}
                              className="flex items-center justify-between gap-2.5 text-xs"
                            >
                              <div className="flex min-w-0 items-center gap-2.5">
                                <span
                                  className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full font-display text-[10px] font-bold"
                                  style={{ backgroundColor: member.bg, color: member.ink }}
                                >
                                  {member.initials}
                                </span>
                                <span className="truncate font-medium text-[var(--pf-text-primary)]">
                                  {member.name}
                                </span>
                              </div>
                              <span className="shrink-0 text-[11px] text-[var(--pf-text-secondary)]">
                                {member.role}
                              </span>
                            </div>
                          ))}
                        </div>
                      </div>

                      <div className="rounded-xl border border-[var(--pf-border-default)] bg-white p-4 lg:col-span-7">
                        <div className="flex items-center justify-between border-b border-[var(--pf-border-default)] pb-2.5">
                          <span className="font-display text-xs font-bold text-[var(--pf-text-primary)]">
                            Team Discussions
                          </span>
                          <span className="inline-flex items-center gap-1 text-[11px] text-[var(--pf-text-muted)]">
                            <Hash className="h-3 w-3" />
                            6 channels
                          </span>
                        </div>
                        <div className="mt-3 space-y-3">
                          {HERO_COLLAB_MESSAGES.map((msg) => (
                            <div
                              key={msg.time}
                              className="flex items-start gap-2.5 rounded-lg bg-[#FAFAFA] p-3"
                            >
                              <span
                                className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full font-display text-[10px] font-bold"
                                style={{ backgroundColor: msg.bg, color: msg.ink }}
                              >
                                {msg.initials}
                              </span>
                              <div className="min-w-0 flex-1">
                                <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px]">
                                  <span className="font-semibold text-[var(--pf-text-primary)]">
                                    {msg.sender}
                                  </span>
                                  <span className="font-mono text-[10px] text-[var(--pf-text-primary)]">
                                    #{msg.channel}
                                  </span>
                                  <span className="text-[var(--pf-text-muted)]">· {msg.time}</span>
                                </div>
                                <p className="mt-1 text-xs leading-relaxed text-[var(--pf-text-secondary)]">
                                  {msg.text}
                                </p>
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    </motion.div>
                  )}

                  {osView === 'schedule' && (
                    <motion.div
                      key="hero-schedule"
                      initial={{ opacity: 0, y: 6 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -4 }}
                      transition={{ duration: 0.16, ease: PH_EASE }}
                      className="rounded-xl border border-[var(--pf-border-default)] bg-white p-4"
                    >
                      <div className="flex items-center justify-between border-b border-[var(--pf-border-default)] pb-3">
                        <div>
                          <p className="font-display text-sm font-bold text-[var(--pf-text-primary)]">
                            This Week&apos;s Deliverables
                          </p>
                          <p className="text-[11px] text-[var(--pf-text-secondary)]">
                            Tasks, project milestones, and linked notes synchronized by date
                          </p>
                        </div>
                        <Calendar className="h-4 w-4 text-[var(--pf-sidebar-accent-bg)]" />
                      </div>
                      <div className="mt-3 divide-y divide-[var(--pf-border-default)]">
                        {SCHEDULE_ITEMS.map((item) => (
                          <div
                            key={item.title}
                            className="flex items-center justify-between gap-3 py-3 text-xs"
                          >
                            <div className="min-w-0">
                              <p className="truncate font-semibold text-[var(--pf-text-primary)]">
                                {item.title}
                              </p>
                              <p className="truncate text-[11px] text-[var(--pf-text-secondary)]">
                                {item.project} · {item.kind}
                              </p>
                            </div>
                            <span
                              className="shrink-0 rounded-md px-2.5 py-1 font-mono text-[11px] font-semibold"
                              style={{ backgroundColor: item.tint, color: item.ink }}
                            >
                              {item.date}
                            </span>
                          </div>
                        ))}
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            </div>
          </div>
        </motion.div>
      </div>
    </section>
  );
};
