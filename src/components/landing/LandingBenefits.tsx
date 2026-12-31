import React, { useState } from 'react';
import { Check, Layers } from 'lucide-react';
import systemArchitectureImg from '../../assets/images/landing_system_architecture_1795983226185.jpg';
import { SectionReveal } from '../ui/MotionPrimitives';

const ARCHITECTURE_POINTS = [
  {
    title: 'One unified workspace',
    detail: 'Projects, tasks, calendar dates, GitHub links, and notes share one cohesive model.',
    bg: '#F5F5F5',
    ink: '#111111',
  },
  {
    title: 'Clear project visibility',
    detail: 'See active priorities, completion percentages, and due dates at a glance.',
    bg: '#F5F5F5',
    ink: '#262626',
  },
  {
    title: 'Flexible execution views',
    detail: 'Switch smoothly between Kanban boards, sortable tables, and subtask checklists.',
    bg: '#F5F5F5',
    ink: '#111111',
  },
  {
    title: 'Deadline-first scheduling',
    detail: 'Review due-today priorities alongside Month, Week, and Day calendar horizons.',
    bg: '#F5F5F5',
    ink: '#404040',
  },
  {
    title: 'Code context alongside roadmaps',
    detail: 'Link GitHub repositories directly to deliverables so specs and branches stay connected.',
    bg: '#F5F5F5',
    ink: '#262626',
  },
  {
    title: 'Calm Fresh Lavender surfaces',
    detail: 'Designed for sustained daily clarity with crisp typography and zero dark clutter.',
    bg: '#F5F5F5',
    ink: '#111111',
  },
];

export const LandingBenefits: React.FC = () => {
  const [archImgError, setArchImgError] = useState(false);

  return (
    <section
      id="architecture"
      className="scroll-mt-20 border-t border-[var(--pf-border-default)] bg-white py-16 sm:py-24"
    >
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        <SectionReveal className="max-w-2xl">
          <p className="text-xs font-semibold tracking-wide text-[var(--pf-sidebar-accent-text)]">
            System architecture
          </p>
          <h2 className="mt-2 font-display text-2xl font-bold tracking-tight text-[var(--pf-text-primary)] sm:text-3xl">
            Less scattered work. More meaningful progress.
          </h2>
          <p className="mt-3 text-sm leading-relaxed text-[var(--pf-text-secondary)] sm:text-base">
            Most builders split work across disconnected checklists, calendars, code tabs, and
            notebooks. ProjectFlow layers them into one structured system.
          </p>
        </SectionReveal>

        <div className="mt-10 grid grid-cols-1 items-stretch gap-8 lg:grid-cols-12">
          {/* Left Architectural Visual */}
          <SectionReveal className="lg:col-span-6">
            <div className="relative flex h-full min-h-[340px] flex-col justify-between overflow-hidden rounded-2xl border border-[var(--pf-border-default)] bg-[linear-gradient(145deg,#FAFAFA_0%,#FFFFFF_55%,#F5F5F5_100%)] shadow-[var(--pf-shadow-sm)]">
              <div className="relative flex-1 overflow-hidden">
                {!archImgError ? (
                  <img
                    src={systemArchitectureImg}
                    alt="Isometric layered architectural diagram representing connected ProjectFlow workspace modules"
                    width={960}
                    height={717}
                    loading="lazy"
                    decoding="async"
                    referrerPolicy="no-referrer"
                    onError={() => setArchImgError(true)}
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <div className="flex h-full min-h-[260px] items-center justify-center">
                    <Layers className="h-14 w-14 text-[var(--pf-sidebar-accent-bg)]/40" />
                  </div>
                )}
              </div>
              <div className="border-t border-[var(--pf-border-default)] bg-white px-5 py-4">
                <p className="font-display text-sm font-semibold text-[var(--pf-text-primary)]">
                  Connected Workspace Layers
                </p>
                <p className="mt-1 text-xs text-[var(--pf-text-secondary)]">
                  Projects · Tasks &amp; Subtasks · Calendar · GitHub · Notes &amp; Analytics
                </p>
              </div>
            </div>
          </SectionReveal>

          {/* Right Hairline-Divided Principles List */}
          <SectionReveal delay={0.05} className="lg:col-span-6">
            <div className="flex h-full flex-col justify-between divide-y divide-[var(--pf-border-default)] rounded-2xl border border-[var(--pf-border-default)] bg-[var(--pf-bg-page)]/40 px-6 py-2">
              {ARCHITECTURE_POINTS.map((point) => (
                <div key={point.title} className="flex items-start gap-3.5 py-4">
                  <div
                    className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg"
                    style={{ backgroundColor: point.bg, color: point.ink }}
                  >
                    <Check className="h-3.5 w-3.5" />
                  </div>
                  <div>
                    <h3 className="font-display text-sm font-semibold text-[var(--pf-text-primary)]">
                      {point.title}
                    </h3>
                    <p className="mt-1 text-xs leading-relaxed text-[var(--pf-text-secondary)]">
                      {point.detail}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </SectionReveal>
        </div>
      </div>
    </section>
  );
};
