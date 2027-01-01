import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight, Eye } from 'lucide-react';
import { useAuth } from '../../features/auth/AuthContext';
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
          <div className="relative overflow-hidden rounded-3xl border border-[#2C2C2C] bg-[#0F0F0F] px-6 py-14 text-center sm:px-12 sm:py-18">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute left-1/2 top-0 h-56 w-[520px] -translate-x-1/2 -translate-y-1/2 rounded-full opacity-60"
              style={{
                background:
                  'radial-gradient(ellipse at center, rgba(255,255,255,0.14) 0%, transparent 70%)',
              }}
            />
            <div className="relative z-10">
              <p className="text-xs font-semibold tracking-[0.06em] text-[#A3A3A3]">
                Ready when you are
              </p>
              <h2 className="mx-auto mt-3 max-w-2xl font-display text-2xl font-bold tracking-tight text-white sm:text-4xl">
                Bring your projects, tasks, and code into one calm workspace.
              </h2>
              <p className="mx-auto mt-4 max-w-xl text-sm leading-relaxed text-[#B8B8B8] sm:text-base">
                Launch your workspace to plan personal milestones, collaborate inside team hubs, and
                keep daily momentum visible.
              </p>

              <div className="mt-9 flex flex-col items-center justify-center gap-3 sm:flex-row">
                <Link
                  to={getStartedPath}
                  className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-white px-7 text-sm font-semibold text-[#050505] transition-colors hover:bg-[#E5E5E5] sm:w-auto"
                >
                  <span>{isAuthenticated ? 'Open Workspace' : 'Get Started'}</span>
                  <ArrowRight className="h-4 w-4" />
                </Link>
                {!isAuthenticated && (
                  <button
                    type="button"
                    onClick={() => {
                      enterGuestMode();
                      navigate('/overview');
                    }}
                    className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-xl border border-[#3A3A3A] bg-[#161616] px-6 text-sm font-semibold text-white transition-colors hover:border-[#666666] hover:bg-[#222222] sm:w-auto cursor-pointer"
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
