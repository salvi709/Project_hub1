import React, { useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  AnimatePresence,
  motion,
  useReducedMotion,
  useScroll,
  useTransform,
} from 'motion/react';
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
  Sparkles,
  Users,
} from 'lucide-react';
import { useAuth } from '../../features/auth/AuthContext';
import { FloatingPaths } from '../ui/background-paths';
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
  { initials: 'RS', name: 'Riya Sharma', role: 'Backend' },
  { initials: 'AM', name: 'Arjun Mehta', role: 'Reviewer' },
  { initials: 'AP', name: 'Ananya Patel', role: 'Design Lead' },
  { initials: 'KV', name: 'Kabir Verma', role: 'Frontend' },
];

const HERO_COLLAB_MESSAGES = [
  {
    sender: 'Riya',
    channel: 'development',
    time: '10:14 AM',
    text: 'Rate limiter middleware tests are green — ready for review before the release tag.',
    initials: 'RS',
  },
  {
    sender: 'Ananya',
    channel: 'design',
    time: '10:28 AM',
    text: 'Uploaded updated monochrome tokens to Design References for the Collab Workspace view.',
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
  },
  {
    name: 'Edge API Gateway',
    category: 'Backend · Urgent',
    progress: 54,
    tasksLabel: '4/7 tasks',
    repo: 'edge-gateway',
  },
];

const INITIAL_TODAY_TASKS = [
  { id: 'hero-t1', title: 'Finalize milestone timeline', project: 'ProjectFlow Core', priority: 'High', done: false },
  { id: 'hero-t2', title: 'Review API gateway rate limits', project: 'Edge API Gateway', priority: 'Urgent', done: false },
  { id: 'hero-t3', title: 'Ship release checklist notes', project: 'Design System', priority: 'Medium', done: true },
];

const INITIAL_BOARD_TASKS: {
  id: string;
  title: string;
  project: string;
  stage: 'todo' | 'in_progress' | 'completed';
}[] = [
  { id: 'b1', title: 'Document Supabase RLS rules', project: 'ProjectFlow Core', stage: 'todo' },
  { id: 'b2', title: 'Verify webhook retry backoff', project: 'Edge API Gateway', stage: 'todo' },
  { id: 'b3', title: 'Polish weekly productivity chart', project: 'ProjectFlow Core', stage: 'in_progress' },
  { id: 'b4', title: 'Sync GitHub branch metadata', project: 'Edge API Gateway', stage: 'in_progress' },
  { id: 'b5', title: 'Lock monochrome color tokens', project: 'Design System', stage: 'completed' },
];

const CAPSULE_DAYS = [
  { day: 'Mon', done: 24, open: 16 },
  { day: 'Tue', done: 32, open: 12 },
  { day: 'Wed', done: 20, open: 24 },
  { day: 'Thu', done: 36, open: 10 },
  { day: 'Fri', done: 28, open: 14 },
];

const SCHEDULE_ITEMS = [
  { date: 'Today', title: 'Finalize milestone timeline', project: 'ProjectFlow Core', kind: 'Task' },
  { date: 'Tomorrow', title: 'Edge API Gateway beta milestone', project: 'Release 1.4', kind: 'Milestone' },
  { date: 'Thu', title: 'Architecture notes & spec review', project: 'Design System', kind: 'Note' },
  { date: 'Fri', title: 'Repository branch cleanup', project: 'salvi709/project_hub', kind: 'GitHub' },
];

export const LandingHero: React.FC<LandingHeroProps> = ({ getStartedPath }) => {
  const navigate = useNavigate();
  const { enterGuestMode } = useAuth();
  const prefersReduced = useReducedMotion();
  const sectionRef = useRef<HTMLElement>(null);

  const { scrollYProgress } = useScroll({
    target: sectionRef,
    offset: ['start start', 'end start'],
  });
  const tagLeftY = useTransform(scrollYProgress, [0, 1], [0, -36]);
  const tagRightY = useTransform(scrollYProgress, [0, 1], [0, -24]);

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
    { label: 'Projects', value: 4, icon: Layers },
    { label: 'Active', value: 2, icon: FolderKanban },
    { label: 'Completed', value: 12 + completedDelta, icon: CheckCircle2 },
    { label: 'Upcoming', value: 5 - completedDelta, icon: Clock },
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
      ref={sectionRef}
      id="top"
      className="relative isolate overflow-hidden border-b border-[#1E1E1E] bg-[#050505] pt-14 pb-20 sm:pt-20 sm:pb-28"
    >
      {/* Signature Monochrome Background Paths (@kokonutd/background-paths) — isolated GPU-animated layers */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 overflow-hidden"
        style={{ transform: 'translateZ(0)', contain: 'layout paint style' }}
      >
        <FloatingPaths position={1} pathCount={32} maxOpacity={0.38} />
        <FloatingPaths position={-1} pathCount={32} maxOpacity={0.3} />
        {!prefersReduced && (
          <div className="pf-light-sweep absolute inset-y-0 -left-1/2 w-full bg-[linear-gradient(108deg,transparent_36%,rgba(255,255,255,0.085)_50%,transparent_64%)]" />
        )}
      </div>

      {/* Soft center-only dark scrim so headline stays razor sharp while side/top ribbons shine */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{
          transform: 'translateZ(0)',
          background:
            'radial-gradient(ellipse 46% 36% at 50% 24%, rgba(5,5,5,0.72) 0%, rgba(5,5,5,0.28) 58%, transparent 100%)',
        }}
      />

      {/* Subtle bottom fade into next section */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 bottom-0 h-32 bg-gradient-to-t from-[#050505] to-transparent"
        style={{ transform: 'translateZ(0)' }}
      />

      <div
        className="relative z-10 isolate mx-auto max-w-6xl px-4 sm:px-6 lg:px-8"
        style={{ transform: 'translateZ(0)' }}
      >
        {/* Subtle floating monochrome marketing tags (scroll parallax + GPU-only CSS float) */}
        <motion.div
          style={prefersReduced ? undefined : { y: tagLeftY }}
          className="pointer-events-none absolute left-4 top-20 hidden lg:block"
        >
          <div className="pf-float-up inline-flex items-center gap-2 rounded-full border border-[#2C2C2C] bg-[#0D0D0D] px-3.5 py-1.5 text-[11px] font-medium text-[#D4D4D4] shadow-[0_8px_24px_rgba(0,0,0,0.45)]">
            <span className="h-1.5 w-1.5 rounded-full bg-white pf-live-dot" />
            <span>Built for Better Collaboration</span>
          </div>
        </motion.div>

        <motion.div
          style={prefersReduced ? undefined : { y: tagRightY }}
          className="pointer-events-none absolute right-4 top-32 hidden lg:block"
        >
          <div className="pf-float-down inline-flex items-center gap-2 rounded-full border border-[#2C2C2C] bg-[#0D0D0D] px-3.5 py-1.5 text-[11px] font-medium text-[#D4D4D4] shadow-[0_8px_24px_rgba(0,0,0,0.45)]">
            <Sparkles className="h-3 w-3 text-white/80" />
            <span>Stay Organized. Move Faster.</span>
          </div>
        </motion.div>

        {/* Centered Editorial Hero Copy */}
        <motion.div
          initial={prefersReduced ? false : { opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45, ease: PH_EASE }}
          className="mx-auto max-w-3xl text-center"
        >
          {/* Marketing pill badge */}
          <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-[#2E2E2E] bg-[#111111] px-3.5 py-1.5 text-[11px] font-medium tracking-[0.04em] text-[#D4D4D4]">
            <span className="h-1.5 w-1.5 rounded-full bg-white pf-live-dot" />
            <span>Your Workspace. Your Flow.</span>
            <span className="text-[#525252]" aria-hidden="true">|</span>
            <span className="text-[#8C8C8C]">Project Operating System</span>
          </div>

          {/* Signature @kokonutd/background-paths letter-by-letter spring headline (solid crisp ink — zero clip-text flicker) */}
          <h1
            className="font-display font-bold tracking-[-0.04em] text-white"
            style={{ fontSize: 'clamp(3rem, 7vw, 5.2rem)', lineHeight: 1.02 }}
          >
            {['ProjectFlow', 'OS'].map((word, wordIndex) => (
              <span key={word} className="mr-3.5 inline-block last:mr-0 sm:mr-5">
                {word.split('').map((letter, letterIndex) => (
                  <motion.span
                    key={`${wordIndex}-${letterIndex}`}
                    initial={prefersReduced ? false : { y: 42, opacity: 0 }}
                    animate={{ y: 0, opacity: 1 }}
                    transition={{
                      delay: wordIndex * 0.12 + letterIndex * 0.024,
                      type: 'spring',
                      stiffness: 170,
                      damping: 25,
                    }}
                    className={
                      wordIndex === 1 ? 'inline-block text-[#B0B0B0]' : 'inline-block text-white'
                    }
                  >
                    {letter}
                  </motion.span>
                ))}
              </span>
            ))}
          </h1>

          <p className="mx-auto mt-4 max-w-2xl font-display text-lg font-medium tracking-tight text-white/90 sm:text-2xl">
            Your projects, tasks, and code in one sharp workspace.
          </p>

          <p className="mx-auto mt-3.5 max-w-xl text-sm leading-relaxed text-[#B8B8B8] sm:text-base">
            Plan personal milestones, coordinate inside dedicated Collab Workspaces, move work
            across Kanban stages, and link GitHub repositories with zero visual noise.
          </p>

          <div className="mt-9 flex flex-col items-center justify-center gap-3 sm:flex-row">
            <Link
              to={getStartedPath}
              className="group inline-flex h-12 w-full items-center justify-center gap-2 rounded-xl border border-white/25 bg-white px-7 text-sm font-semibold text-[#050505] transition-[transform,background-color] duration-200 hover:-translate-y-0.5 hover:bg-[#EAEAEA] active:scale-[0.985] sm:w-auto"
            >
              <span>Get Started</span>
              <ArrowRight className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-1" />
            </Link>
            <a
              href="#platform"
              onClick={handleExplorePlatform}
              className="inline-flex h-12 w-full items-center justify-center rounded-xl border border-[#363636] bg-[#111111] px-7 text-sm font-semibold text-white transition-[transform,background-color,border-color] duration-200 hover:-translate-y-0.5 hover:border-[#666666] hover:bg-[#1A1A1A] active:scale-[0.985] sm:w-auto"
            >
              Explore the OS
            </a>
          </div>

          <div className="mt-5 flex flex-wrap items-center justify-center gap-x-5 gap-y-2">
            <button
              type="button"
              onClick={handleTryGuestPreview}
              className="group inline-flex items-center gap-1.5 text-xs font-medium text-[#A3A3A3] transition-colors hover:text-white cursor-pointer"
            >
              <Eye className="h-3.5 w-3.5" />
              <span>Preview live workspace as Guest</span>
              <ArrowRight className="h-3 w-3 opacity-75 transition-transform duration-200 group-hover:translate-x-0.5" />
            </button>
            <span className="hidden sm:inline text-[#303030]" aria-hidden="true">·</span>
            <span className="text-[11px] font-medium text-[#737373]">
              Less Chaos. More Progress.
            </span>
          </div>
        </motion.div>

        {/* Interactive Dark Monochrome ProjectFlow OS Deck */}
        <motion.div
          initial={prefersReduced ? false : { opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.52, delay: 0.1, ease: PH_EASE }}
          className="mx-auto mt-14 max-w-5xl"
        >
          <div className="relative overflow-hidden rounded-2xl border border-[#2C2C2C] bg-[#0D0D0D] shadow-[0_32px_90px_rgba(0,0,0,0.85)] transition-colors duration-300 hover:border-[#3D3D3D]">
            {/* Subtle top shimmer hairline */}
            <div aria-hidden="true" className="relative h-px w-full overflow-hidden bg-[#242424]">
              <div className="pf-shimmer-line h-full w-1/3 bg-gradient-to-r from-transparent via-white/70 to-transparent" />
            </div>

            {/* OS Window Chrome */}
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#222222] bg-[#0A0A0A] px-4 py-3">
              <div className="flex items-center gap-2.5 text-[11px]">
                <span className="font-mono font-semibold text-white">ProjectFlow OS</span>
                <span className="hidden sm:inline text-[#525252]">/</span>
                <span className="hidden sm:inline text-[#8C8C8C]">Interactive preview</span>
              </div>

              <div
                role="tablist"
                aria-label="Hero workspace view mode"
                className="inline-flex items-center rounded-lg border border-[#262626] bg-[#141414] p-0.5"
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
                        active ? 'text-[#050505]' : 'text-[#A3A3A3] hover:text-white'
                      }`}
                    >
                      {active && (
                        <motion.span
                          layoutId="hero-os-tab"
                          transition={{ duration: 0.22, ease: PH_EASE }}
                          className="absolute inset-0 rounded-md bg-white"
                        />
                      )}
                      <span className="relative z-10 inline-flex items-center gap-1.5">
                        <Icon className="h-3 w-3" />
                        {view.label}
                      </span>
                    </button>
                  );
                })}
              </div>

              <span className="hidden md:inline text-[11px] text-[#8C8C8C]">
                {osView === 'overview'
                  ? 'Click a task to check it off'
                  : osView === 'kanban'
                  ? 'Click a card to advance stage'
                  : osView === 'collab'
                  ? 'Team roles, channels & files'
                  : 'Weekly deadline timeline'}
              </span>
            </div>

            {/* Simulated Dark App Frame */}
            <div className="grid grid-cols-1 bg-[#080808] md:grid-cols-12">
              {/* Mini Sidebar */}
              <div className="hidden border-r border-[#1F1F1F] bg-[#050505] p-4 md:col-span-3 md:flex md:flex-col md:justify-between">
                <div className="space-y-4">
                  <div className="rounded-xl border border-[#262626] bg-[#111111] px-3 py-2.5">
                    <p className="font-display text-xs font-semibold text-white">
                      Personal Workspace
                    </p>
                    <p className="text-[11px] text-[#8C8C8C]">2 active · 12 completed</p>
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
                              ? 'bg-white font-semibold text-[#050505]'
                              : 'text-[#A3A3A3] hover:bg-[#161616] hover:text-white'
                          }`}
                        >
                          {item.label}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Mini 5-day Cadence Strip */}
                <div className="rounded-xl border border-[#262626] bg-[#111111] p-3">
                  <p className="text-[10px] font-semibold text-[#D4D4D4]">Weekly Cadence</p>
                  <div className="mt-2 grid grid-cols-5 gap-1.5">
                    {CAPSULE_DAYS.map((d) => (
                      <div key={d.day} className="flex flex-col items-center gap-1">
                        <div className="flex h-11 w-full items-end justify-center gap-0.5 rounded-md bg-[#1C1C1C] p-1">
                          <div className="w-1.5 rounded-sm bg-white" style={{ height: `${d.done}px` }} />
                          <div className="w-1.5 rounded-sm bg-[#595959]" style={{ height: `${d.open}px` }} />
                        </div>
                        <span className="text-[9px] text-[#8C8C8C]">{d.day}</span>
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
                      transition={{ duration: 0.18, ease: PH_EASE }}
                      className="space-y-4"
                    >
                      <div className="grid grid-cols-2 gap-2.5 rounded-xl border border-[#222222] bg-[#111111] p-2.5 sm:grid-cols-4">
                        {previewMetrics.map((m) => {
                          const Icon = m.icon;
                          return (
                            <div key={m.label} className="flex items-center gap-2.5 rounded-lg px-2 py-1">
                              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#1F1F1F] text-white">
                                <Icon className="h-4 w-4" />
                              </div>
                              <div>
                                <p className="text-[10px] font-medium text-[#8C8C8C]">{m.label}</p>
                                <p className="font-display text-sm font-bold text-white tabular-nums">
                                  {m.value}
                                </p>
                              </div>
                            </div>
                          );
                        })}
                      </div>

                      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
                        <div className="rounded-xl border border-[#222222] bg-[#111111] p-4 lg:col-span-7">
                          <div className="flex items-center justify-between border-b border-[#222222] pb-2.5">
                            <span className="font-display text-xs font-bold text-white">Active Projects</span>
                            <span className="text-[11px] text-[#8C8C8C]">2 running</span>
                          </div>
                          <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
                            {PREVIEW_PROJECTS.map((proj) => (
                              <div
                                key={proj.name}
                                className="rounded-xl border border-[#262626] bg-[#171717] p-3"
                              >
                                <p className="text-[10px] font-medium text-[#A3A3A3]">{proj.category}</p>
                                <p className="mt-1 font-display text-sm font-semibold text-white">
                                  {proj.name}
                                </p>
                                <div className="mt-3 flex items-center justify-between text-[11px]">
                                  <span className="text-[#A3A3A3]">{proj.tasksLabel}</span>
                                  <span className="font-mono font-semibold text-white tabular-nums">
                                    {proj.progress}%
                                  </span>
                                </div>
                                <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-[#2A2A2A]">
                                  <div
                                    className="h-full rounded-full bg-white"
                                    style={{ width: `${proj.progress}%` }}
                                  />
                                </div>
                                <div className="mt-2.5 flex items-center justify-between text-[10px] text-[#8C8C8C]">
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

                        <div className="rounded-xl border border-[#222222] bg-[#111111] p-4 lg:col-span-5">
                          <div className="flex items-center justify-between border-b border-[#222222] pb-2.5">
                            <span className="font-display text-xs font-bold text-white">
                              Today&apos;s Priorities
                            </span>
                            {previewTasks.filter((t) => !t.done).length === 0 ? (
                              <button
                                type="button"
                                onClick={() => setPreviewTasks(INITIAL_TODAY_TASKS)}
                                className="text-[11px] font-semibold text-white hover:underline cursor-pointer"
                              >
                                All caught up · Reset
                              </button>
                            ) : (
                              <span className="text-[11px] font-medium text-[#A3A3A3] tabular-nums">
                                {previewTasks.filter((t) => !t.done).length} remaining
                              </span>
                            )}
                          </div>
                          <div className="mt-2.5 h-1 w-full overflow-hidden rounded-full bg-[#262626]">
                            <div
                              className="h-full rounded-full bg-white transition-all duration-300 ease-out"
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
                                className="flex w-full items-center justify-between gap-2.5 rounded-lg border border-[#262626] bg-[#171717] p-2.5 text-left transition-colors hover:border-[#404040] cursor-pointer"
                              >
                                <div className="flex min-w-0 items-center gap-2.5">
                                  <span
                                    className={`flex h-4 w-4 shrink-0 items-center justify-center rounded border transition-colors ${
                                      task.done
                                        ? 'border-white bg-white text-[#050505]'
                                        : 'border-[#525252] bg-transparent'
                                    }`}
                                  >
                                    {task.done && <Check className="h-2.5 w-2.5" />}
                                  </span>
                                  <div className="min-w-0">
                                    <p
                                      className={`truncate text-xs font-semibold ${
                                        task.done ? 'line-through text-[#737373]' : 'text-white'
                                      }`}
                                    >
                                      {task.title}
                                    </p>
                                    <p className="truncate text-[10px] text-[#8C8C8C]">{task.project}</p>
                                  </div>
                                </div>
                                <span className="shrink-0 font-mono text-[10px] font-medium text-[#A3A3A3]">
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
                      transition={{ duration: 0.18, ease: PH_EASE }}
                      className="grid grid-cols-1 gap-3 sm:grid-cols-3"
                    >
                      {(
                        [
                          { stage: 'todo' as const, title: 'To Do' },
                          { stage: 'in_progress' as const, title: 'In Progress' },
                          { stage: 'completed' as const, title: 'Completed' },
                        ] as const
                      ).map((col) => {
                        const items = boardTasks.filter((t) => t.stage === col.stage);
                        return (
                          <div
                            key={col.stage}
                            className="rounded-xl border border-[#222222] bg-[#111111] p-3"
                          >
                            <div className="mb-2.5 flex items-center justify-between rounded-lg bg-[#1A1A1A] px-2.5 py-1.5 text-white">
                              <span className="font-display text-xs font-bold">{col.title}</span>
                              <span className="font-mono text-[11px] font-semibold tabular-nums text-[#A3A3A3]">
                                {items.length}
                              </span>
                            </div>
                            <div className="space-y-2">
                              {items.map((item) => (
                                <button
                                  key={item.id}
                                  type="button"
                                  onClick={() => advanceBoardTask(item.id)}
                                  className="w-full rounded-lg border border-[#262626] bg-[#171717] p-2.5 text-left transition-colors hover:border-[#4A4A4A] cursor-pointer"
                                >
                                  <p
                                    className={`font-display text-xs font-semibold ${
                                      item.stage === 'completed'
                                        ? 'line-through text-[#737373]'
                                        : 'text-white'
                                    }`}
                                  >
                                    {item.title}
                                  </p>
                                  <p className="mt-1 text-[10px] text-[#8C8C8C]">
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
                      transition={{ duration: 0.18, ease: PH_EASE }}
                      className="grid grid-cols-1 gap-4 lg:grid-cols-12"
                    >
                      <div className="rounded-xl border border-[#222222] bg-[#111111] p-4 lg:col-span-5">
                        <div className="flex items-center justify-between border-b border-[#222222] pb-2.5">
                          <span className="font-display text-xs font-bold text-white">
                            Edge API Gateway · Team
                          </span>
                          <span className="font-mono text-[10px] font-medium text-[#A3A3A3] tabular-nums">
                            {HERO_COLLAB_MEMBERS.length} members
                          </span>
                        </div>
                        <div className="mt-3 space-y-2.5">
                          {HERO_COLLAB_MEMBERS.map((member) => (
                            <div key={member.name} className="flex items-center justify-between gap-2.5 text-xs">
                              <div className="flex min-w-0 items-center gap-2.5">
                                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-[#333333] bg-[#1F1F1F] font-display text-[10px] font-bold text-white">
                                  {member.initials}
                                </span>
                                <span className="truncate font-medium text-white">{member.name}</span>
                              </div>
                              <span className="shrink-0 text-[11px] text-[#8C8C8C]">{member.role}</span>
                            </div>
                          ))}
                        </div>
                      </div>

                      <div className="rounded-xl border border-[#222222] bg-[#111111] p-4 lg:col-span-7">
                        <div className="flex items-center justify-between border-b border-[#222222] pb-2.5">
                          <span className="font-display text-xs font-bold text-white">Team Discussions</span>
                          <span className="inline-flex items-center gap-1 text-[11px] text-[#8C8C8C]">
                            <Hash className="h-3 w-3" />6 channels
                          </span>
                        </div>
                        <div className="mt-3 space-y-3">
                          {HERO_COLLAB_MESSAGES.map((msg) => (
                            <div
                              key={msg.time}
                              className="flex items-start gap-2.5 rounded-lg border border-[#262626] bg-[#171717] p-3"
                            >
                              <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-[#333333] bg-[#242424] font-display text-[10px] font-bold text-white">
                                {msg.initials}
                              </span>
                              <div className="min-w-0 flex-1">
                                <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px]">
                                  <span className="font-semibold text-white">{msg.sender}</span>
                                  <span className="font-mono text-[10px] text-[#B8B8B8]">#{msg.channel}</span>
                                  <span className="text-[#737373]">· {msg.time}</span>
                                </div>
                                <p className="mt-1 text-xs leading-relaxed text-[#B8B8B8]">{msg.text}</p>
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
                      transition={{ duration: 0.18, ease: PH_EASE }}
                      className="rounded-xl border border-[#222222] bg-[#111111] p-4"
                    >
                      <div className="flex items-center justify-between border-b border-[#222222] pb-3">
                        <div>
                          <p className="font-display text-sm font-bold text-white">
                            This Week&apos;s Deliverables
                          </p>
                          <p className="text-[11px] text-[#8C8C8C]">
                            Tasks, project milestones, and linked notes synchronized by date
                          </p>
                        </div>
                        <Calendar className="h-4 w-4 text-white" />
                      </div>
                      <div className="mt-3 divide-y divide-[#222222]">
                        {SCHEDULE_ITEMS.map((item) => (
                          <div key={item.title} className="flex items-center justify-between gap-3 py-3 text-xs">
                            <div className="min-w-0">
                              <p className="truncate font-semibold text-white">{item.title}</p>
                              <p className="truncate text-[11px] text-[#8C8C8C]">
                                {item.project} · {item.kind}
                              </p>
                            </div>
                            <span className="shrink-0 rounded-md border border-[#303030] bg-[#1A1A1A] px-2.5 py-1 font-mono text-[11px] font-semibold text-white">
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
