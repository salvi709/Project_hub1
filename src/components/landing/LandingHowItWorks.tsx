import React from 'react';
import { motion } from 'motion/react';
import { FolderPlus, LineChart, UserCheck } from 'lucide-react';
import { PH_EASE, SectionReveal } from '../ui/MotionPrimitives';

const STEPS = [
  {
    number: '01',
    title: 'Set up your workspace',
    description:
      'Sign in or open your local workspace immediately—with Supabase authentication and profile settings ready whenever you want cloud sync.',
    icon: UserCheck,
    bg: '#F5F5F5',
    ink: '#111111',
  },
  {
    number: '02',
    title: 'Structure projects & tasks',
    description:
      'Create projects with target dates, break work into tasks and subtasks, link GitHub repositories, and store architecture notes.',
    icon: FolderPlus,
    bg: '#F5F5F5',
    ink: '#262626',
  },
  {
    number: '03',
    title: 'Ship on a steady cadence',
    description:
      'Move tasks across Kanban stages, review upcoming deadlines on the calendar, and monitor real completion rings in Analytics.',
    icon: LineChart,
    bg: '#F5F5F5',
    ink: '#111111',
  },
];

export const LandingHowItWorks: React.FC = () => {
  return (
    <section id="workflow" className="scroll-mt-20 py-16 sm:py-24">
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        <SectionReveal className="mx-auto max-w-2xl text-center">
          <p className="text-xs font-semibold tracking-wide text-[var(--pf-sidebar-accent-text)]">
            Workflow
          </p>
          <h2 className="mt-2 font-display text-2xl font-bold tracking-tight text-[var(--pf-text-primary)] sm:text-3xl">
            From setup to shipped milestones in three steps.
          </h2>
          <p className="mt-3 text-sm leading-relaxed text-[var(--pf-text-secondary)] sm:text-base">
            Start cleanly without heavy onboarding overhead and build momentum day by day.
          </p>
        </SectionReveal>

        <div className="relative mt-12 grid grid-cols-1 gap-6 md:grid-cols-3">
          {/* Animated Desktop Connecting Line */}
          <motion.div
            aria-hidden="true"
            initial={{ scaleX: 0 }}
            whileInView={{ scaleX: 1 }}
            viewport={{ once: true, amount: 0.4 }}
            transition={{ duration: 0.45, ease: PH_EASE }}
            className="pointer-events-none absolute top-11 left-[16%] right-[16%] hidden h-px origin-left border-t border-dashed border-[var(--pf-border-hover)] md:block"
          />

          {STEPS.map((step, idx) => {
            const Icon = step.icon;
            return (
              <SectionReveal key={step.number} delay={idx * 0.06}>
                <div className="relative flex h-full flex-col rounded-2xl border border-[var(--pf-border-default)] bg-white p-6 shadow-[var(--pf-shadow-sm)] transition-all duration-150 hover:-translate-y-0.5 hover:border-[var(--pf-border-hover)] hover:shadow-[var(--pf-shadow-md)]">
                  <div className="flex items-center justify-between">
                    <div
                      className="relative z-10 flex h-11 w-11 items-center justify-center rounded-xl"
                      style={{ backgroundColor: step.bg, color: step.ink }}
                    >
                      <Icon className="h-5 w-5" />
                    </div>
                    <span className="font-mono text-xs font-semibold text-[var(--pf-text-muted)] tabular-nums">
                      Step {step.number}
                    </span>
                  </div>

                  <h3 className="mt-5 font-display text-lg font-semibold tracking-tight text-[var(--pf-text-primary)]">
                    {step.title}
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-[var(--pf-text-secondary)]">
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
