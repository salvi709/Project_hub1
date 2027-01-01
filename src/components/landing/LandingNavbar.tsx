import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { AnimatePresence, motion } from 'motion/react';
import { ArrowRight, Menu, X } from 'lucide-react';
import { prefetchRoute } from '../../lib/routePrefetch';
import { cn } from '../../lib/utils';
import { BrandLogo } from '../ui/BrandLogo';
import { PH_EASE } from '../ui/MotionPrimitives';

interface LandingNavbarProps {
  getStartedPath: string;
  isAuthenticated: boolean;
}

const NAV_LINKS = [
  { label: 'Platform', href: '#platform' },
  { label: 'Capabilities', href: '#capabilities' },
  { label: 'Workflow', href: '#workflow' },
  { label: 'Architecture', href: '#architecture' },
];

export const LandingNavbar: React.FC<LandingNavbarProps> = ({
  getStartedPath,
  isAuthenticated,
}) => {
  const [scrolled, setScrolled] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [activeSection, setActiveSection] = useState<string | null>(null);

  useEffect(() => {
    const onScroll = () => {
      setScrolled(window.scrollY > 14);
      if (window.scrollY < 160) setActiveSection(null);
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    if (typeof IntersectionObserver === 'undefined') return;
    const ids = NAV_LINKS.map((l) => l.href.slice(1));
    const elements = ids
      .map((id) => document.getElementById(id))
      .filter((el): el is HTMLElement => Boolean(el));
    if (elements.length === 0) return;

    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((entry) => entry.isIntersecting)
          .sort((a, b) => b.intersectionRatio - a.intersectionRatio)[0];
        if (visible?.target?.id) setActiveSection(visible.target.id);
      },
      { rootMargin: '-25% 0px -55% 0px', threshold: [0.1, 0.35, 0.6] }
    );

    elements.forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (!mobileOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMobileOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [mobileOpen]);

  const handleSectionClick = (e: React.MouseEvent<HTMLAnchorElement>, href: string) => {
    if (!href.startsWith('#')) return;
    const id = href.slice(1);
    const target = document.getElementById(id);
    if (target) {
      e.preventDefault();
      setMobileOpen(false);
      setActiveSection(id);
      target.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  return (
    <header
      className={cn(
        'sticky top-0 z-40 transition-all duration-200',
        scrolled
          ? 'border-b border-[#242424] bg-[#050505]/90 backdrop-blur-md'
          : 'border-b border-transparent bg-[#050505]/70 backdrop-blur-sm'
      )}
    >
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-8 px-4 sm:px-6 lg:px-8">
        <a
          href="#top"
          onClick={(e) => {
            e.preventDefault();
            window.scrollTo({ top: 0, behavior: 'smooth' });
            setActiveSection(null);
            setMobileOpen(false);
          }}
          className="shrink-0 whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/60 rounded-md"
        >
          <BrandLogo tone="dark" />
        </a>

        <nav aria-label="Landing navigation" className="hidden md:flex items-center gap-7">
          {NAV_LINKS.map((item) => {
            const isActive = activeSection === item.href.slice(1);
            return (
              <a
                key={item.href}
                href={item.href}
                onClick={(e) => handleSectionClick(e, item.href)}
                className={cn(
                  'relative py-1 text-sm font-medium transition-colors whitespace-nowrap shrink-0 after:absolute after:bottom-0 after:left-0 after:h-[1.5px] after:rounded-full after:bg-white after:transition-all after:duration-200',
                  isActive
                    ? 'text-white after:w-full'
                    : 'text-[#A3A3A3] hover:text-white after:w-0 hover:after:w-full'
                )}
              >
                {item.label}
              </a>
            );
          })}
        </nav>

        <div className="hidden md:flex items-center gap-3 shrink-0">
          <Link
            to={isAuthenticated ? '/overview' : '/login'}
            onMouseEnter={() => prefetchRoute(isAuthenticated ? '/overview' : '/login')}
            onFocus={() => prefetchRoute(isAuthenticated ? '/overview' : '/login')}
            className="px-3 py-2 text-sm font-medium text-[#B8B8B8] transition-colors hover:text-white whitespace-nowrap shrink-0"
          >
            Sign In
          </Link>
          <Link
            to={getStartedPath}
            onMouseEnter={() => prefetchRoute(getStartedPath)}
            onFocus={() => prefetchRoute(getStartedPath)}
            className="inline-flex h-10 items-center gap-2 rounded-lg bg-white px-4 text-sm font-semibold text-[#050505] transition-colors hover:bg-[#E5E5E5] whitespace-nowrap shrink-0"
          >
            <span>{isAuthenticated ? 'Open Workspace' : 'Get Started'}</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        <button
          type="button"
          onClick={() => setMobileOpen((prev) => !prev)}
          aria-expanded={mobileOpen}
          aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
          className="flex h-10 w-10 items-center justify-center rounded-lg border border-[#2C2C2C] bg-[#111111] text-white transition-colors hover:bg-[#1E1E1E] md:hidden cursor-pointer"
        >
          {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>

      <AnimatePresence>
        {mobileOpen && (
          <motion.div
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.18, ease: PH_EASE }}
            className="border-b border-[#242424] bg-[#0A0A0A] px-4 pb-5 pt-2 md:hidden"
          >
            <nav aria-label="Mobile landing navigation" className="flex flex-col space-y-1">
              {NAV_LINKS.map((item) => {
                const isActive = activeSection === item.href.slice(1);
                return (
                  <a
                    key={item.href}
                    href={item.href}
                    onClick={(e) => handleSectionClick(e, item.href)}
                    className={cn(
                      'rounded-lg px-3 py-2.5 text-sm font-medium transition-colors',
                      isActive
                        ? 'bg-[#1F1F1F] font-semibold text-white'
                        : 'text-[#B8B8B8] hover:bg-[#171717] hover:text-white'
                    )}
                  >
                    {item.label}
                  </a>
                );
              })}
            </nav>

            <div className="mt-4 flex flex-col gap-2.5 border-t border-[#242424] pt-4">
              <Link
                to={isAuthenticated ? '/overview' : '/login'}
                onClick={() => setMobileOpen(false)}
                className="flex h-11 w-full items-center justify-center rounded-lg border border-[#363636] bg-[#111111] text-sm font-semibold text-white transition-colors hover:bg-[#1C1C1C]"
              >
                Sign In
              </Link>
              <Link
                to={getStartedPath}
                onClick={() => setMobileOpen(false)}
                className="flex h-11 w-full items-center justify-center gap-2 rounded-lg bg-white text-sm font-semibold text-[#050505] transition-colors hover:bg-[#E5E5E5]"
              >
                <span>{isAuthenticated ? 'Open Workspace' : 'Get Started'}</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
};
