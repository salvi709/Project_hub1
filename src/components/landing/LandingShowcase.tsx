import React, { useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  BarChart3,
  Calendar,
  Check,
  FileText,
  FolderKanban,
  GitBranch,
  Kanban,
} from 'lucide-react';
import workspaceStudioImg from '../../assets/images/landing_workspace_studio_1795983227183.jpg';
import { PH_EASE, SectionReveal } from '../ui/MotionPrimitives';

type PlatformTab = 'projects' | 'kanban' | 'github' | 'calendar';

const PLATFORM_TABS: {
  id: PlatformTab;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}[] = [
  { id: 'projects', label: 'Projects & Roadmaps', icon: FolderKanban },
  { id: 'kanban', label: 'Kanban & Subtasks', icon: Kanban },
  { id: 'github', label: 'GitHub & Notes', icon: GitBranch },
  { id: 'calendar', label: 'Calendar & Cadence', icon: Calendar },
];

const INITIAL_SUBTASKS = [
  { id: 'sub-1', label: 'Define workspace layout tokens', done: true },
  { id: 'sub-2', label: 'Connect project progress rollups', done: true },
  { id: 'sub-3', label: 'Verify mobile Kanban stage transitions', done: false },
];

const SAMPLE_REPOS = [
  {
    name: 'salvi709/project_hub',
    branch: 'main',
    linkedProject: 'ProjectFlow Core',
    commits: 'feat: unify workspace sidebar and overview strip',
  },
  {
    name: 'salvi709/edge-gateway',
    branch: 'release/v1.4',
    linkedProject: 'Edge API Gateway',
    commits: 'fix: tighten token bucket burst handling',
  },
];

export const LandingShowcase: React.FC = () => {
  const [activeTab, setActiveTab] = useState<PlatformTab>('projects');
  const [subtasks, setSubtasks] = useState(INITIAL_SUBTASKS);
  const [selectedProjectIdx, setSelectedProjectIdx] = useState(0);
  const [selectedRepoIdx, setSelectedRepoIdx] = useState(0);
  const [hoveredCalIdx, setHoveredCalIdx] = useState<number | null>(null);
  const [studioImgError, setStudioImgError] = useState(false);

  const toggleSubtask = (id: string) => {
    setSubtasks((prev) => prev.map((s) => (s.id === id ? { ...s, done: !s.done } : s)));
  };

  const completedSubtasks = subtasks.filter((s) => s.done).length;
  const subtaskPct = Math.round((completedSubtasks / subtasks.length) * 100);

  return (
    <section id="platform" className="scroll-mt-20 py-16 sm:py-24">
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        <SectionReveal>
          <div className="flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
            <div className="max-w-2xl">
              <p className="text-xs font-semibold tracking-wide text-[var(--ph-accent-text)]">
                Inside the operating system
              </p>
              <h2 className="mt-2 font-display text-2xl font-bold tracking-tight text-[var(--ph-text-primary)] sm:text-3xl">
                Every workflow unified in one clear surface.
              </h2>
              <p className="mt-3 text-sm leading-relaxed text-[var(--ph-text-secondary)] sm:text-base">
                Switch modules below to see how ProjectFlow connects project roadmaps, checklists,
                repository links, and schedule views without visual clutter.
              </p>
            </div>

            {/* Interactive Module Switcher */}
            <div
              role="tablist"
              aria-label="Platform module tabs"
              className="inline-flex w-full overflow-x-auto rounded-xl border border-[var(--ph-border)] bg-[var(--ph-bg-secondary)] p-1 lg:w-auto"
            >
              {PLATFORM_TABS.map((tab) => {
                const Icon = tab.icon;
                const active = activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => setActiveTab(tab.id)}
                    className={`relative inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                      active
                        ? 'text-[var(--ph-text-primary)]'
                        : 'text-[var(--ph-text-secondary)] hover:text-[var(--ph-text-primary)]'
                    }`}
                  >
                    {active && (
                      <motion.span
                        layoutId="platform-showcase-tab"
                        transition={{ duration: 0.18, ease: PH_EASE }}
                        className="absolute inset-0 rounded-lg bg-white shadow-[var(--ph-shadow-sm)]"
                      />
                    )}
                    <span className="relative z-10 inline-flex items-center gap-1.5">
                      <Icon className="h-3.5 w-3.5 text-[var(--ph-accent-text)]" />
                      <span>{tab.label}</span>
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </SectionReveal>

        {/* Asymmetric 2-Column Bento Split */}
        <SectionReveal delay={0.05} className="mt-8">
          <div className="grid grid-cols-1 items-stretch gap-5 lg:grid-cols-12">
            {/* Left Interactive Module Canvas */}
            <div className="flex flex-col justify-between rounded-2xl border border-[var(--ph-border)] bg-white p-5 shadow-[var(--ph-shadow-md)] sm:p-6 lg:col-span-7">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--ph-border)] pb-3 text-xs">
                <span className="font-display font-semibold text-[var(--ph-text-primary)]">
                  Interactive Workspace Module
                </span>
                <span className="text-[var(--ph-text-muted)]">
                  Sample workspace data
                </span>
              </div>

              <div className="mt-5 flex-1">
                <AnimatePresence mode="wait">
                  {activeTab === 'projects' && (
                    <motion.div
                      key="tab-projects"
                      initial={{ opacity: 0, y: 6 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -4 }}
                      transition={{ duration: 0.16, ease: PH_EASE }}
                      className="space-y-3.5"
                    >
                      {[
                        {
                          name: 'ProjectFlow Web App',
                          meta: 'Product · Linked to salvi709/project_hub',
                          nextStep: 'Next: Finalize milestone timeline · 7/9 tasks complete',
                          pct: 78,
                          bar: '#9272E8',
                          tint: '#EEE8FF',
                          ink: '#6545C4',
                          status: 'Active',
                        },
                        {
                          name: 'Edge API Gateway',
                          meta: 'Infrastructure · Target date in 5 days',
                          nextStep: 'Next: Verify webhook retry backoff · 4/7 tasks complete',
                          pct: 54,
                          bar: '#4D8CE8',
                          tint: '#E2F0FF',
                          ink: '#2A67A8',
                          status: 'In Progress',
                        },
                        {
                          name: 'Editorial Design System',
                          meta: 'Design · All milestone deliverables complete',
                          nextStep: 'Completed: Fresh Lavender color & type tokens shipped',
                          pct: 100,
                          bar: '#46A77C',
                          tint: '#DDF5E9',
                          ink: '#277554',
                          status: 'Completed',
                        },
                      ].map((item, idx) => {
                        const isSelected = selectedProjectIdx === idx;
                        return (
                          <button
                            key={item.name}
                            type="button"
                            onClick={() => setSelectedProjectIdx(idx)}
                            className={`w-full rounded-xl border p-4 text-left transition-all cursor-pointer ${
                              isSelected
                                ? 'border-[var(--ph-accent)] bg-[#FAF8FF] shadow-[var(--ph-shadow-sm)]'
                                : 'border-[var(--ph-border)] bg-white hover:border-[var(--ph-border-hover)] hover:bg-[#FAF8FF]'
                            }`}
                          >
                            <div className="flex items-center justify-between gap-3">
                              <div className="min-w-0">
                                <p className="font-display text-sm font-semibold text-[var(--ph-text-primary)]">
                                  {item.name}
                                </p>
                                <p className="mt-0.5 truncate text-xs text-[var(--ph-text-secondary)]">
                                  {item.meta}
                                </p>
                              </div>
                              <span
                                className="shrink-0 rounded-md px-2.5 py-1 text-[11px] font-semibold"
                                style={{ backgroundColor: item.tint, color: item.ink }}
                              >
                                {item.status}
                              </span>
                            </div>
                            <div className="mt-3 flex items-center gap-3">
                              <div className="h-2 flex-1 overflow-hidden rounded-full bg-[var(--ph-bg-secondary)]">
                                <div
                                  className="h-full rounded-full transition-all duration-300"
                                  style={{ width: `${item.pct}%`, backgroundColor: item.bar }}
                                />
                              </div>
                              <span className="font-mono text-xs font-semibold text-[var(--ph-text-primary)] tabular-nums">
                                {item.pct}%
                              </span>
                            </div>
                            {isSelected && (
                              <p className="mt-2.5 border-t border-[var(--ph-border)] pt-2 text-[11px] font-medium text-[var(--ph-accent-text)]">
                                {item.nextStep}
                              </p>
                            )}
                          </button>
                        );
                      })}
                    </motion.div>
                  )}

                  {activeTab === 'kanban' && (
                    <motion.div
                      key="tab-kanban"
                      initial={{ opacity: 0, y: 6 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -4 }}
                      transition={{ duration: 0.16, ease: PH_EASE }}
                      className="space-y-4"
                    >
                      <div className="rounded-xl border border-[var(--ph-border)] bg-[#FAF8FF] p-4">
                        <div className="flex items-center justify-between gap-2">
                          <div>
                            <p className="text-xs font-medium text-[var(--ph-accent-text)]">
                              Interactive checklist preview
                            </p>
                            <h3 className="mt-0.5 font-display text-base font-semibold text-[var(--ph-text-primary)]">
                              Ship ProjectFlow Landing Redesign
                            </h3>
                          </div>
                          <span className="font-mono text-sm font-bold text-[var(--ph-text-primary)] tabular-nums">
                            {subtaskPct}%
                          </span>
                        </div>
                        <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-white">
                          <div
                            className="h-full rounded-full bg-[var(--ph-accent)] transition-all duration-300 ease-out"
                            style={{ width: `${subtaskPct}%` }}
                          />
                        </div>
                        <div className="mt-4 space-y-2">
                          {subtasks.map((sub) => (
                            <button
                              key={sub.id}
                              type="button"
                              onClick={() => toggleSubtask(sub.id)}
                              className="flex w-full items-center gap-3 rounded-lg border border-[var(--ph-border)] bg-white px-3.5 py-2.5 text-left text-xs transition-colors hover:border-[var(--ph-border-hover)] cursor-pointer"
                            >
                              <span
                                className={`flex h-4 w-4 shrink-0 items-center justify-center rounded border transition-colors ${
                                  sub.done
                                    ? 'border-[var(--ph-accent)] bg-[var(--ph-accent)] text-white'
                                    : 'border-[var(--ph-border-hover)]'
                                }`}
                              >
                                {sub.done && <Check className="h-2.5 w-2.5" />}
                              </span>
                              <span
                                className={
                                  sub.done
                                    ? 'line-through text-[var(--ph-text-muted)]'
                                    : 'font-medium text-[var(--ph-text-primary)]'
                                }
                              >
                                {sub.label}
                              </span>
                            </button>
                          ))}
                        </div>
                      </div>

                      <div className="grid grid-cols-3 gap-2.5 text-xs">
                        {[
                          { label: 'To Do', count: 4, bg: '#EEE8FF', ink: '#6545C4' },
                          { label: 'In Progress', count: 3, bg: '#E2F0FF', ink: '#2A67A8' },
                          { label: 'Completed', count: 9 + (completedSubtasks === 3 ? 1 : 0), bg: '#DDF5E9', ink: '#277554' },
                        ].map((stage) => (
                          <div
                            key={stage.label}
                            className="flex items-center justify-between rounded-xl px-3.5 py-2.5"
                            style={{ backgroundColor: stage.bg, color: stage.ink }}
                          >
                            <span className="font-semibold">{stage.label}</span>
                            <span className="font-mono font-bold tabular-nums">{stage.count}</span>
                          </div>
                        ))}
                      </div>
                    </motion.div>
                  )}

                  {activeTab === 'github' && (
                    <motion.div
                      key="tab-github"
                      initial={{ opacity: 0, y: 6 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -4 }}
                      transition={{ duration: 0.16, ease: PH_EASE }}
                      className="space-y-4"
                    >
                      <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                        {SAMPLE_REPOS.map((repo, idx) => {
                          const selected = selectedRepoIdx === idx;
                          return (
                            <button
                              key={repo.name}
                              type="button"
                              onClick={() => setSelectedRepoIdx(idx)}
                              className={`rounded-xl border p-3.5 text-left transition-all cursor-pointer ${
                                selected
                                  ? 'border-[var(--ph-accent)] bg-[var(--ph-lavender-soft)]/50 shadow-[var(--ph-shadow-sm)]'
                                  : 'border-[var(--ph-border)] bg-white hover:border-[var(--ph-border-hover)]'
                              }`}
                            >
                              <p className="font-mono text-xs font-bold text-[var(--ph-text-primary)]">
                                {repo.name}
                              </p>
                              <p className="mt-1 text-[11px] text-[var(--ph-text-secondary)]">
                                Linked to {repo.linkedProject}
                              </p>
                            </button>
                          );
                        })}
                      </div>

                      <div className="rounded-xl border border-[var(--ph-border)] bg-[#FAF8FF] p-4 space-y-2.5">
                        <div className="flex items-center justify-between text-xs">
                          <span className="font-semibold text-[var(--ph-text-primary)]">
                            {SAMPLE_REPOS[selectedRepoIdx].name}
                          </span>
                          <span className="font-mono text-[11px] text-[var(--ph-lavender-ink)]">
                            {SAMPLE_REPOS[selectedRepoIdx].branch}
                          </span>
                        </div>
                        <p className="font-mono text-xs text-[var(--ph-text-secondary)]">
                          Latest commit: {SAMPLE_REPOS[selectedRepoIdx].commits}
                        </p>
                        <div className="flex items-center gap-2 pt-1 text-[11px] text-[var(--ph-text-muted)]">
                          <FileText className="h-3.5 w-3.5 text-[var(--ph-accent)]" />
                          <span>Architecture notes and spec URLs linked inside the same project view.</span>
                        </div>
                      </div>
                    </motion.div>
                  )}

                  {activeTab === 'calendar' && (
                    <motion.div
                      key="tab-calendar"
                      initial={{ opacity: 0, y: 6 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -4 }}
                      transition={{ duration: 0.16, ease: PH_EASE }}
                      className="space-y-4"
                    >
                      <div className="rounded-xl border border-[var(--ph-border)] bg-[#FAF8FF] p-4">
                        <div className="flex items-center justify-between">
                          <span className="font-display text-sm font-semibold text-[var(--ph-text-primary)]">
                            7-Day Completion Rhythm
                          </span>
                          <BarChart3 className="h-4 w-4 text-[var(--ph-accent)]" />
                        </div>
                        <div className="mt-4 grid grid-cols-7 gap-2">
                          {[
                            { d: 'Mon', h1: 38, h2: 18, done: 4, open: 2 },
                            { d: 'Tue', h1: 48, h2: 24, done: 5, open: 3 },
                            { d: 'Wed', h1: 28, h2: 32, done: 3, open: 4 },
                            { d: 'Today', h1: 54, h2: 20, done: 6, open: 2 },
                            { d: 'Fri', h1: 34, h2: 26, done: 4, open: 3 },
                            { d: 'Sat', h1: 18, h2: 12, done: 2, open: 1 },
                            { d: 'Sun', h1: 12, h2: 10, done: 1, open: 1 },
                          ].map((col, idx) => (
                            <div
                              key={col.d}
                              tabIndex={0}
                              onMouseEnter={() => setHoveredCalIdx(idx)}
                              onMouseLeave={() => setHoveredCalIdx(null)}
                              onFocus={() => setHoveredCalIdx(idx)}
                              onBlur={() => setHoveredCalIdx(null)}
                              className="relative flex flex-col items-center gap-1.5 focus-visible:outline-none"
                            >
                              {hoveredCalIdx === idx && (
                                <div className="pointer-events-none absolute -top-8 z-10 whitespace-nowrap rounded-md border border-[var(--ph-border)] bg-white px-2 py-0.5 font-mono text-[10px] font-medium text-[var(--ph-text-primary)] shadow-[var(--ph-shadow-sm)]">
                                  {col.done} done · {col.open} open
                                </div>
                              )}
                              <div className="flex h-20 w-full items-end justify-center gap-1 rounded-lg bg-white p-1.5 transition-colors hover:bg-[var(--ph-lavender-soft)]/40">
                                <div
                                  className="w-2 rounded-full bg-[var(--ph-accent)]"
                                  style={{ height: `${col.h1}px` }}
                                />
                                <div
                                  className="w-2 rounded-full bg-[#B9D9FC]"
                                  style={{ height: `${col.h2}px` }}
                                />
                              </div>
                              <span
                                className={`text-[10px] font-medium ${
                                  col.d === 'Today'
                                    ? 'font-semibold text-[var(--ph-accent-hover)]'
                                    : 'text-[var(--ph-text-secondary)]'
                                }`}
                              >
                                {col.d}
                              </span>
                            </div>
                          ))}
                        </div>
                      </div>
                      <p className="text-xs text-[var(--ph-text-secondary)]">
                        Switch seamlessly between Month, Week, and Day calendar views to keep every
                        milestone deadline visible.
                      </p>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            </div>

            {/* Right Editorial Studio Card */}
            <div className="relative flex min-h-[340px] flex-col justify-end overflow-hidden rounded-2xl border border-[var(--ph-border)] bg-[linear-gradient(145deg,#EEE8FF_0%,#F7F5FF_55%,#FFE8DC_100%)] shadow-[var(--ph-shadow-md)] lg:col-span-5 lg:h-full">
              {!studioImgError ? (
                <img
                  src={workspaceStudioImg}
                  alt="Minimalist sunlit workspace desk with laptop and open project notebook"
                  width={960}
                  height={536}
                  loading="lazy"
                  decoding="async"
                  referrerPolicy="no-referrer"
                  onError={() => setStudioImgError(true)}
                  className="absolute inset-0 h-full w-full object-cover"
                />
              ) : (
                <div className="absolute inset-0 flex items-center justify-center">
                  <FolderKanban className="h-14 w-14 text-[var(--ph-accent)]/40" />
                </div>
              )}

              <div
                aria-hidden="true"
                className="absolute inset-0 bg-gradient-to-t from-[#29243A]/85 via-[#29243A]/30 to-transparent"
              />

              <div className="relative z-10 p-6 text-white">
                <p className="text-xs font-medium text-[#EEE8FF]">
                  Built for calm focus
                </p>
                <h3 className="mt-1.5 font-display text-xl font-bold tracking-tight">
                  From raw idea to shipped release without scattered tabs.
                </h3>
                <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-white/85">
                  <span>Projects &amp; Kanban</span>
                  <span aria-hidden="true">·</span>
                  <span>Calendar Views</span>
                  <span aria-hidden="true">·</span>
                  <span>GitHub + Notes</span>
                </div>
              </div>
            </div>
          </div>
        </SectionReveal>
      </div>
    </section>
  );
};
