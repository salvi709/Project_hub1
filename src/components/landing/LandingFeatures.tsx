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
      className="scroll-mt-20 border-y border-[#1E1E1E] bg-[#080808] py-20 sm:py-28"
    >
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        <SectionReveal className="max-w-2xl">
          <p className="text-xs font-semibold tracking-[0.06em] text-[#A3A3A3]">
            Core capabilities
          </p>
          <h2 className="mt-2 font-display text-2xl font-bold tracking-tight text-white sm:text-3xl">
            Purpose-built tools without feature bloat.
          </h2>
          <p className="mt-3 text-sm leading-relaxed text-[#B8B8B8] sm:text-base">
            Every module in ProjectFlow shares the same data model—so completing a task updates your
            project progress, calendar schedule, and analytics immediately.
          </p>
        </SectionReveal>

        <div className="mt-10 grid grid-cols-1 gap-5 lg:grid-cols-2">
          {MARQUEE_CAPABILITIES.map((cap, index) => {
            const Icon = cap.icon;
            return (
              <SectionReveal key={cap.title} delay={index * 0.06}>
                <div className="group flex h-full flex-col justify-between rounded-2xl border border-[#242424] bg-[#101010] p-6 transition-all duration-200 hover:-translate-y-0.5 hover:border-[#404040] hover:bg-[#141414]">
                  <div>
                    <div className="flex items-center justify-between">
                      <div className="flex h-11 w-11 items-center justify-center rounded-xl border border-[#303030] bg-[#1A1A1A] text-white transition-transform duration-150 group-hover:scale-105">
                        <Icon className="h-5 w-5" />
                      </div>
                      <span className="font-mono text-xs font-semibold text-[#737373] tabular-nums">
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
                  <p className="mt-5 border-t border-[#222222] pt-3 text-xs font-medium text-[#8C8C8C]">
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
              <SectionReveal key={feature.title} delay={0.08 + index * 0.04}>
                <div className="group flex h-full flex-col rounded-xl border border-[#242424] bg-[#101010] p-5 transition-all duration-200 hover:-translate-y-0.5 hover:border-[#404040] hover:bg-[#141414]">
                  <div className="flex items-center justify-between">
                    <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-[#2E2E2E] bg-[#1A1A1A] text-white transition-transform duration-150 group-hover:scale-105">
                      <Icon className="h-5 w-5" />
                    </div>
                    <span className="font-mono text-[11px] font-medium text-[#737373] tabular-nums">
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
