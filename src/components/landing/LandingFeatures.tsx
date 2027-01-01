import React from 'react';
import {
  Calendar,
  FileText,
  FolderKanban,
  GitBranch,
  Kanban,
  Users,
} from 'lucide-react';
import { SectionReveal } from '../ui/MotionPrimitives';

const MARQUEE_CAPABILITIES = [
  {
    number: '01',
    title: 'Unified Project Operating System',
    description:
      'Keep project timelines, task progress rollups, priority levels, and linked deliverables organized inside dedicated project workspaces.',
    detail: 'Automatic progress calculation · Target deadline tracking',
    icon: FolderKanban,
  },
  {
    number: '02',
    title: 'Dedicated Collab Workspaces',
    description:
      'Give every team project its own isolated hub with member roles, permission indicators, discussion channels, file folders, and team activity logs.',
    detail: '7 predefined roles · Channels, files & activity feed',
    icon: Users,
  },
];

const CORE_CAPABILITIES = [
  {
    number: '03',
    title: 'Kanban & GitHub Linking',
    description:
      'Drag tasks across board stages and connect GitHub repositories so branch context sits next to your roadmap.',
    icon: Kanban,
  },
  {
    number: '04',
    title: 'Calendar & Deadlines',
    description:
      'Inspect upcoming milestones and task due dates across Month, Week, and Day schedules.',
    icon: Calendar,
  },
  {
    number: '05',
    title: 'Notes & Resource Links',
    description:
      'Write project specs with live word counts, attach reference URLs, and link notes directly to projects.',
    icon: FileText,
  },
  {
    number: '06',
    title: 'Completion & Health Analytics',
    description:
      'Track completion rings, workload heatmaps, and weekly cadence charts from live workspace data.',
    icon: GitBranch,
  },
];

export const LandingFeatures: React.FC = () => {
  return (
    <section
      id="capabilities"
      className="relative scroll-mt-20 overflow-hidden border-y border-[#1E1E1E] bg-[#080808] py-20 sm:py-28"
    >
      {/* Whisper-subtle monochrome corner sheen */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-24 right-0 h-80 w-80 rounded-full opacity-40"
        style={{
          background: 'radial-gradient(circle, rgba(255,255,255,0.08) 0%, transparent 70%)',
        }}
      />

      <div className="relative z-10 mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        <SectionReveal className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
          <div className="max-w-2xl">
            <div className="inline-flex items-center gap-2 rounded-full border border-[#2A2A2A] bg-[#111111] px-3 py-1 text-[11px] font-medium tracking-[0.04em] text-[#D4D4D4]">
              <span className="h-1.5 w-1.5 rounded-full bg-white pf-live-dot" />
              <span>Made for Teams That Build.</span>
            </div>
            <p className="mt-3 text-xs font-semibold tracking-[0.06em] text-[#8C8C8C]">
              Core capabilities
            </p>
            <h2 className="mt-1.5 font-display text-2xl font-bold tracking-tight text-white sm:text-3xl">
              Purpose-built tools without feature bloat.
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-[#B8B8B8] sm:text-base">
              Every module in ProjectFlow shares the same data model—so completing a task updates your
              project progress, calendar schedule, and analytics immediately.
            </p>
          </div>
          <span className="hidden lg:inline-flex items-center gap-2 rounded-full border border-[#262626] bg-[#101010] px-3.5 py-1.5 font-mono text-[11px] text-[#A3A3A3]">
            6 unified modules
          </span>
        </SectionReveal>

        <div className="mt-10 grid grid-cols-1 gap-5 lg:grid-cols-2">
          {MARQUEE_CAPABILITIES.map((cap, index) => {
            const Icon = cap.icon;
            return (
              <SectionReveal key={cap.title} delay={index * 0.06}>
                <div className="pf-card-sheen group flex h-full flex-col justify-between rounded-2xl border border-[#262626] bg-[linear-gradient(155deg,#131313_0%,#0C0C0C_100%)] p-6 transition-all duration-200 hover:-translate-y-1 hover:border-[#4A4A4A] hover:shadow-[0_18px_48px_rgba(0,0,0,0.55)]">
                  <div>
                    <div className="flex items-center justify-between">
                      <div className="flex h-11 w-11 items-center justify-center rounded-xl border border-[#323232] bg-[#1A1A1A] text-white transition-all duration-200 group-hover:scale-105 group-hover:border-white/40 group-hover:bg-white group-hover:text-[#050505]">
                        <Icon className="h-5 w-5" />
                      </div>
                      <span className="font-mono text-xs font-semibold text-[#737373] tabular-nums transition-colors group-hover:text-[#D4D4D4]">
                        {cap.number}
                      </span>
                    </div>
                    <h3 className="mt-5 font-display text-lg font-semibold tracking-tight text-white">
                      {cap.title}
                    </h3>
                    <p className="mt-2 text-sm leading-relaxed text-[#B8B8B8]">
                      {cap.description}
                    </p>
                  </div>
                  <p className="mt-5 border-t border-[#222222] pt-3 text-xs font-medium text-[#8C8C8C] transition-colors group-hover:text-[#B8B8B8]">
                    {cap.detail}
                  </p>
                </div>
              </SectionReveal>
            );
          })}
        </div>

        <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {CORE_CAPABILITIES.map((feature, index) => {
            const Icon = feature.icon;
            return (
              <SectionReveal key={feature.title} delay={0.08 + index * 0.05}>
                <div className="pf-card-sheen group flex h-full flex-col rounded-xl border border-[#242424] bg-[linear-gradient(160deg,#121212_0%,#0C0C0C_100%)] p-5 transition-all duration-200 hover:-translate-y-1 hover:border-[#464646] hover:shadow-[0_14px_36px_rgba(0,0,0,0.45)]">
                  <div className="flex items-center justify-between">
                    <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-[#2E2E2E] bg-[#1A1A1A] text-white transition-all duration-200 group-hover:scale-105 group-hover:border-white/35 group-hover:bg-white group-hover:text-[#050505]">
                      <Icon className="h-5 w-5" />
                    </div>
                    <span className="font-mono text-[11px] font-medium text-[#737373] tabular-nums transition-colors group-hover:text-[#D4D4D4]">
                      {feature.number}
                    </span>
                  </div>
                  <h3 className="mt-4 font-display text-[15px] font-semibold tracking-tight text-white">
                    {feature.title}
                  </h3>
                  <p className="mt-2 text-xs leading-relaxed text-[#A3A3A3]">
                    {feature.description}
                  </p>
                </div>
              </SectionReveal>
            );
          })}
        </div>
      </div>
    </section>
  );
};
