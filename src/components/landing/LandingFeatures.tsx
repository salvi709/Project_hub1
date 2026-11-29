import React from 'react';
import {
  BarChart3,
  Calendar,
  FileText,
  FolderKanban,
  GitBranch,
  Kanban,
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
    bg: '#EEE8FF',
    ink: '#6545C4',
    accent: '#9272E8',
  },
  {
    number: '02',
    title: 'Kanban Stages & Subtask Execution',
    description:
      'Drag tasks across To Do, In Progress, Completed, and On Hold columns or switch cleanly into a sortable list with inline subtask checklists.',
    detail: 'Drag-and-drop board · List view & subtask rollups',
    icon: Kanban,
    bg: '#DDF5E9',
    ink: '#277554',
    accent: '#46A77C',
  },
];

const CORE_CAPABILITIES = [
  {
    number: '03',
    title: 'GitHub Repository Linking',
    description:
      'Connect repositories to active projects so branch context and commit previews sit right next to your roadmap.',
    icon: GitBranch,
    bg: '#FFE8DC',
    ink: '#B35A30',
    accent: '#E58A5E',
  },
  {
    number: '04',
    title: 'Calendar & Deadlines',
    description:
      'Inspect upcoming milestones and task due dates across Month, Week, and Day schedules.',
    icon: Calendar,
    bg: '#E2F0FF',
    ink: '#2A67A8',
    accent: '#4D8CE8',
  },
  {
    number: '05',
    title: 'Notes & Resource Links',
    description:
      'Write project specs with live word counts, attach reference URLs, and link notes directly to projects.',
    icon: FileText,
    bg: '#FFE8DC',
    ink: '#B35A30',
    accent: '#E58A5E',
  },
  {
    number: '06',
    title: 'Live Completion Analytics',
    description:
      'Track completion rings, weekly task cadence, and stage distribution derived from real workspace records.',
    icon: BarChart3,
    bg: '#EEE8FF',
    ink: '#6545C4',
    accent: '#9272E8',
  },
];

export const LandingFeatures: React.FC = () => {
  return (
    <section
      id="capabilities"
      className="scroll-mt-20 border-y border-[var(--ph-border)] bg-white py-16 sm:py-24"
    >
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        <SectionReveal className="max-w-2xl">
          <p className="text-xs font-semibold tracking-wide text-[var(--ph-accent-text)]">
            Core capabilities
          </p>
          <h2 className="mt-2 font-display text-2xl font-bold tracking-tight text-[var(--ph-text-primary)] sm:text-3xl">
            Purpose-built tools without feature bloat.
          </h2>
          <p className="mt-3 text-sm leading-relaxed text-[var(--ph-text-secondary)] sm:text-base">
            Every module in ProjectHub shares the same data model—so completing a task updates your
            project progress, calendar schedule, and analytics immediately.
          </p>
        </SectionReveal>

        {/* Top Marquee Bento Row */}
        <div className="mt-10 grid grid-cols-1 gap-5 lg:grid-cols-2">
          {MARQUEE_CAPABILITIES.map((cap, index) => {
            const Icon = cap.icon;
            return (
              <SectionReveal key={cap.title} delay={index * 0.05}>
                <div className="group relative flex h-full flex-col justify-between overflow-hidden rounded-2xl border border-[var(--ph-border)] bg-[var(--ph-bg-primary)]/45 p-6 transition-all duration-150 hover:-translate-y-0.5 hover:border-[var(--ph-border-hover)] hover:bg-white hover:shadow-[var(--ph-shadow-md)]">
                  <div
                    aria-hidden="true"
                    className="absolute inset-x-0 top-0 h-1 opacity-85 transition-opacity group-hover:opacity-100"
                    style={{ backgroundColor: cap.accent }}
                  />
                  <div>
                    <div className="flex items-center justify-between">
                      <div
                        className="flex h-11 w-11 items-center justify-center rounded-xl transition-transform duration-150 group-hover:scale-105"
                        style={{ backgroundColor: cap.bg, color: cap.ink }}
                      >
                        <Icon className="h-5 w-5" />
                      </div>
                      <span className="font-mono text-xs font-semibold text-[var(--ph-text-muted)] tabular-nums">
                        {cap.number}
                      </span>
                    </div>
                    <h3 className="mt-5 font-display text-lg font-semibold tracking-tight text-[var(--ph-text-primary)]">
                      {cap.title}
                    </h3>
                    <p className="mt-2 text-sm leading-relaxed text-[var(--ph-text-secondary)]">
                      {cap.description}
                    </p>
                  </div>
                  <p className="mt-5 border-t border-[var(--ph-border)] pt-3 text-xs font-medium text-[var(--ph-text-muted)]">
                    {cap.detail}
                  </p>
                </div>
              </SectionReveal>
            );
          })}
        </div>

        {/* Bottom 4-Column Capability Row */}
        <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {CORE_CAPABILITIES.map((feature, index) => {
            const Icon = feature.icon;
            return (
              <SectionReveal key={feature.title} delay={0.08 + index * 0.03}>
                <div className="group relative flex h-full flex-col overflow-hidden rounded-xl border border-[var(--ph-border)] bg-[var(--ph-bg-primary)]/45 p-5 transition-all duration-150 hover:-translate-y-0.5 hover:border-[var(--ph-border-hover)] hover:bg-white hover:shadow-[var(--ph-shadow-md)]">
                  <div
                    aria-hidden="true"
                    className="absolute inset-x-0 top-0 h-1 opacity-80 transition-opacity group-hover:opacity-100"
                    style={{ backgroundColor: feature.accent }}
                  />
                  <div className="flex items-center justify-between">
                    <div
                      className="flex h-10 w-10 items-center justify-center rounded-xl transition-transform duration-150 group-hover:scale-105"
                      style={{ backgroundColor: feature.bg, color: feature.ink }}
                    >
                      <Icon className="h-5 w-5" />
                    </div>
                    <span className="font-mono text-[11px] font-medium text-[var(--ph-text-muted)] tabular-nums">
                      {feature.number}
                    </span>
                  </div>
                  <h3 className="mt-4 font-display text-[15px] font-semibold tracking-tight text-[var(--ph-text-primary)]">
                    {feature.title}
                  </h3>
                  <p className="mt-2 text-xs leading-relaxed text-[var(--ph-text-secondary)]">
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
