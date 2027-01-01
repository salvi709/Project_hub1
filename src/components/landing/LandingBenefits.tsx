import React, { useState } from 'react';
import { Check, Layers } from 'lucide-react';
import systemArchitectureImg from '../../assets/images/landing_system_architecture_1795983226185.jpg';
import { SectionReveal } from '../ui/MotionPrimitives';

const ARCHITECTURE_POINTS = [
  {
    title: 'One unified workspace',
    detail: 'Projects, tasks, calendar dates, GitHub links, and notes share one cohesive model.',
  },
  {
    title: 'Clear project visibility',
    detail: 'See active priorities, completion percentages, and due dates at a glance.',
  },
  {
    title: 'Flexible execution views',
    detail: 'Switch smoothly between Kanban boards, sortable tables, and subtask checklists.',
  },
  {
    title: 'Deadline-first scheduling',
    detail: 'Review due-today priorities alongside Month, Week, and Day calendar horizons.',
  },
  {
    title: 'Code context alongside roadmaps',
    detail: 'Link GitHub repositories directly to deliverables so specs and branches stay connected.',
  },
  {
    title: 'Adaptive light & dark monochrome',
    detail: 'Pure black-and-white precision inside the app — switch seamlessly anytime.',
  },
];

export const LandingBenefits: React.FC = () => {
  const [archImgError, setArchImgError] = useState(false);

  return (
    <section
      id="architecture"
      className="scroll-mt-20 border-t border-[#1E1E1E] bg-[#080808] py-20 sm:py-28"
    >
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        <SectionReveal className="max-w-2xl">
          <p className="text-xs font-semibold tracking-[0.06em] text-[#A3A3A3]">
            System architecture
          </p>
          <h2 className="mt-2 font-display text-2xl font-bold tracking-tight text-white sm:text-3xl">
            Less scattered work. More meaningful progress.
          </h2>
          <p className="mt-3 text-sm leading-relaxed text-[#B8B8B8] sm:text-base">
            Most builders split work across disconnected checklists, calendars, code tabs, and
            notebooks. ProjectFlow layers them into one structured system.
          </p>
        </SectionReveal>

        <div className="mt-10 grid grid-cols-1 items-stretch gap-8 lg:grid-cols-12">
          <SectionReveal className="lg:col-span-6">
            <div className="relative flex h-full min-h-[340px] flex-col justify-between overflow-hidden rounded-2xl border border-[#242424] bg-[#101010]">
              <div className="relative flex-1 overflow-hidden bg-[#141414]">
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
                    className="h-full w-full object-cover grayscale contrast-115 invert opacity-90"
                  />
                ) : (
                  <div className="flex h-full min-h-[260px] items-center justify-center">
                    <Layers className="h-14 w-14 text-white/25" />
                  </div>
                )}
              </div>
              <div className="border-t border-[#222222] bg-[#0D0D0D] px-5 py-4">
                <p className="font-display text-sm font-semibold text-white">
                  Connected Workspace Layers
                </p>
                <p className="mt-1 text-xs text-[#A3A3A3]">
                  Projects · Tasks &amp; Subtasks · Calendar · GitHub · Notes &amp; Analytics
                </p>
              </div>
            </div>
          </SectionReveal>

          <SectionReveal delay={0.05} className="lg:col-span-6">
            <div className="flex h-full flex-col justify-between divide-y divide-[#222222] rounded-2xl border border-[#242424] bg-[#0E0E0E] px-6 py-2">
              {ARCHITECTURE_POINTS.map((point) => (
                <div key={point.title} className="flex items-start gap-3.5 py-4">
                  <div className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-[#303030] bg-[#1A1A1A] text-white">
                    <Check className="h-3.5 w-3.5" />
                  </div>
                  <div>
                    <h3 className="font-display text-sm font-semibold text-white">{point.title}</h3>
                    <p className="mt-1 text-xs leading-relaxed text-[#A3A3A3]">{point.detail}</p>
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
