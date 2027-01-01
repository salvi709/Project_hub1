import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight, Eye } from 'lucide-react';
import { useAuth } from '../../features/auth/AuthContext';
import { FloatingPaths } from '../ui/background-paths';
import { SectionReveal } from '../ui/MotionPrimitives';

interface LandingFinalCtaProps {
  getStartedPath: string;
  isAuthenticated: boolean;
}

export const LandingFinalCta: React.FC<LandingFinalCtaProps> = ({
  getStartedPath,
  isAuthenticated,
}) => {
  const navigate = useNavigate();
  const { enterGuestMode } = useAuth();

  return (
    <section className="bg-[#050505] py-20 sm:py-28">
      <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8">
        <SectionReveal>
          <div className="relative overflow-hidden rounded-3xl border border-[#2C2C2C] bg-[#0B0B0B] px-6 py-14 text-center shadow-[0_24px_70px_rgba(0,0,0,0.65)] sm:px-12 sm:py-18">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 opacity-65"
              style={{ transform: 'translateZ(0)', contain: 'layout paint style' }}
            >
              <FloatingPaths position={1} pathCount={20} maxOpacity={0.28} />
            </div>
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0"
              style={{
                background:
                  'radial-gradient(ellipse 68% 62% at 50% 48%, transparent 0%, rgba(11,11,11,0.55) 65%, #0B0B0B 100%)',
              }}
            />

            <div
              aria-hidden="true"
              className="pointer-events-none absolute left-1/2 top-0 h-56 w-[520px] -translate-x-1/2 -translate-y-1/2 rounded-full opacity-55"
              style={{
                background:
                  'radial-gradient(ellipse at center, rgba(255,255,255,0.14) 0%, transparent 70%)',
              }}
            />

            <div className="relative z-10">
              <div className="inline-flex items-center gap-2 rounded-full border border-[#303030] bg-[#141414] px-3.5 py-1 text-[11px] font-medium tracking-[0.04em] text-[#D4D4D4]">
                <span className="h-1.5 w-1.5 rounded-full bg-white pf-live-dot" />
                <span>Your Workspace. Your Flow.</span>
              </div>
              <p className="mt-3 text-xs font-semibold tracking-[0.06em] text-[#8C8C8C]">
                Ready when you are
              </p>
              <h2 className="mx-auto mt-2 max-w-2xl font-display text-2xl font-bold tracking-tight text-white sm:text-4xl">
                Bring your projects, tasks, and code into one calm workspace.
              </h2>
              <p className="mx-auto mt-4 max-w-xl text-sm leading-relaxed text-[#B8B8B8] sm:text-base">
                Launch your workspace to plan personal milestones, collaborate inside team hubs, and
                keep daily momentum visible.
              </p>

              <div className="mt-9 flex flex-col items-center justify-center gap-3 sm:flex-row">
                <div className="group relative inline-flex w-full rounded-[13px] bg-gradient-to-b from-white/35 via-white/15 to-white/5 p-px transition-all duration-300 hover:from-white/55 hover:to-white/15 sm:w-auto">
                  <Link
                    to={getStartedPath}
                    className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-white px-7 text-sm font-semibold text-[#050505] transition-all duration-200 group-hover:-translate-y-0.5 hover:bg-[#EFEFEF] sm:w-auto"
                  >
                    <span>{isAuthenticated ? 'Open Workspace' : 'Get Started'}</span>
                    <ArrowRight className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-1" />
                  </Link>
                </div>
                {!isAuthenticated && (
                  <button
                    type="button"
                    onClick={() => {
                      enterGuestMode();
                      navigate('/overview');
                    }}
                    className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-xl border border-[#3A3A3A] bg-[#161616] px-6 text-sm font-semibold text-white transition-colors duration-200 hover:border-[#666666] hover:bg-[#222222] sm:w-auto cursor-pointer"
                  >
                    <Eye className="h-4 w-4" />
                    <span>Preview as Guest</span>
                  </button>
                )}
              </div>

              <Link
                to={isAuthenticated ? '/overview' : '/login'}
                className="mt-6 inline-block text-xs font-medium text-[#A3A3A3] transition-colors hover:text-white"
              >
                Already have an account?{' '}
                <span className="text-white underline underline-offset-4">Sign In</span>
              </Link>
            </div>
          </div>
        </SectionReveal>
      </div>
    </section>
  );
};
