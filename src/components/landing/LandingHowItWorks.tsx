import React from 'react';
import { motion } from 'motion/react';
import { FolderPlus, LineChart, UserCheck } from 'lucide-react';
import { PH_EASE, SectionReveal } from '../ui/MotionPrimitives';

const STEPS = [
  {
    number: '01',
    title: 'Set up your workspace',
    description:
      'Sign in or launch Guest Preview instantly—with Supabase authentication and profile settings ready whenever you want cloud sync.',
    icon: UserCheck,
  },
  {
    number: '02',
    title: 'Structure projects & tasks',
    description:
      'Create projects with target dates, break work into tasks and subtasks, link GitHub repositories, and store architecture notes.',
    icon: FolderPlus,
  },
  {
    number: '03',
    title: 'Ship on a steady cadence',
    description:
      'Move tasks across Kanban stages, review upcoming deadlines on the calendar, and monitor real momentum in Analytics.',
    icon: LineChart,
  },
];

export const LandingHowItWorks: React.FC = () => {
  return (
    <section id="workflow" className="scroll-mt-20 bg-[#050505] py-20 sm:py-28">
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        <SectionReveal className="mx-auto max-w-2xl text-center">
          <div className="inline-flex items-center gap-2 rounded-full border border-[#2A2A2A] bg-[#111111] px-3 py-1 text-[11px] font-medium tracking-[0.04em] text-[#D4D4D4]">
            <span className="h-1.5 w-1.5 rounded-full bg-white pf-live-dot" />
            <span>Stay Organized. Move Faster.</span>
          </div>
          <p className="mt-3 text-xs font-semibold tracking-[0.06em] text-[#8C8C8C]">Workflow</p>
          <h2 className="mt-1.5 font-display text-2xl font-bold tracking-tight text-white sm:text-3xl">
            From setup to shipped milestones in three steps.
          </h2>
          <p className="mt-3 text-sm leading-relaxed text-[#B8B8B8] sm:text-base">
            Start cleanly without heavy onboarding overhead and build momentum day by day.
          </p>
        </SectionReveal>

        <div className="relative mt-12 grid grid-cols-1 gap-6 md:grid-cols-3">
          <motion.div
            aria-hidden="true"
            initial={{ scaleX: 0 }}
            whileInView={{ scaleX: 1 }}
            viewport={{ once: true, amount: 0.4 }}
            transition={{ duration: 0.55, ease: PH_EASE }}
            className="pointer-events-none absolute top-11 left-[16%] right-[16%] hidden h-px origin-left border-t border-dashed border-[#3A3A3A] md:block"
          />

          {STEPS.map((step, idx) => {
            const Icon = step.icon;
            return (
              <SectionReveal key={step.number} delay={idx * 0.08}>
                <div className="pf-card-sheen group relative flex h-full flex-col rounded-2xl border border-[#262626] bg-[linear-gradient(160deg,#121212_0%,#0B0B0B_100%)] p-6 transition-all duration-200 hover:-translate-y-1 hover:border-[#4A4A4A] hover:shadow-[0_16px_42px_rgba(0,0,0,0.45)]">
                  <div className="flex items-center justify-between">
                    <div className="relative z-10 flex h-11 w-11 items-center justify-center rounded-xl border border-[#303030] bg-[#1A1A1A] text-white transition-all duration-200 group-hover:scale-105 group-hover:border-white/40 group-hover:bg-white group-hover:text-[#050505]">
                      <Icon className="h-5 w-5" />
                    </div>
                    <span className="rounded-md border border-[#282828] bg-[#141414] px-2 py-0.5 font-mono text-[11px] font-semibold text-[#8C8C8C] tabular-nums transition-colors group-hover:border-[#404040] group-hover:text-white">
                      Step {step.number}
                    </span>
                  </div>

                  <h3 className="mt-5 font-display text-lg font-semibold tracking-tight text-white">
                    {step.title}
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-[#A3A3A3]">
                    {step.description}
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
