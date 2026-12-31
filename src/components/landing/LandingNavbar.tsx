import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { AnimatePresence, motion } from 'motion/react';
import { ArrowRight, Menu, X } from 'lucide-react';
import { prefetchRoute } from '../../lib/routePrefetch';
import { cn } from '../../lib/utils';
import { BrandLogo } from '../ui/BrandLogo';
import { Button } from '../ui/Button';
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
      if (window.scrollY < 160) {
        setActiveSection(null);
      }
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
        if (visible?.target?.id) {
          setActiveSection(visible.target.id);
        }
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
          ? 'border-b border-[var(--pf-border-default)] bg-white/92 shadow-[var(--pf-shadow-sm)] backdrop-blur-md'
          : 'border-b border-transparent bg-[var(--pf-bg-page)]/85 backdrop-blur-sm'
      )}
    >
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-8 px-4 sm:px-6 lg:px-8">
        {/* Zone 1: Brand Wordmark */}
        <a
          href="#top"
          onClick={(e) => {
            e.preventDefault();
            window.scrollTo({ top: 0, behavior: 'smooth' });
            setActiveSection(null);
            setMobileOpen(false);
          }}
          className="shrink-0 whitespace-nowrap focus-visible:outline-none"
        >
          <BrandLogo />
        </a>

        {/* Zone 2: Section Navigation */}
        <nav aria-label="Landing navigation" className="hidden md:flex items-center gap-7">
          {NAV_LINKS.map((item) => {
            const isActive = activeSection === item.href.slice(1);
            return (
              <a
                key={item.href}
                href={item.href}
                onClick={(e) => handleSectionClick(e, item.href)}
                className={cn(
                  'relative py-1 text-sm font-medium transition-colors whitespace-nowrap shrink-0 after:absolute after:bottom-0 after:left-0 after:h-[2px] after:rounded-full after:bg-[var(--pf-sidebar-accent-bg)] after:transition-all after:duration-200',
                  isActive
                    ? 'text-[var(--pf-text-primary)] after:w-full'
                    : 'text-[var(--pf-text-secondary)] hover:text-[var(--pf-text-primary)] after:w-0 hover:after:w-full'
                )}
              >
                {item.label}
              </a>
            );
          })}
        </nav>

        {/* Zone 3: Account & Primary CTA */}
        <div className="hidden md:flex items-center gap-3 shrink-0">
          <Link
            to={isAuthenticated ? '/overview' : '/login'}
            onMouseEnter={() => prefetchRoute(isAuthenticated ? '/overview' : '/login')}
            onFocus={() => prefetchRoute(isAuthenticated ? '/overview' : '/login')}
            className="px-3 py-2 text-sm font-medium text-[var(--pf-text-secondary)] transition-colors hover:text-[var(--pf-text-primary)] whitespace-nowrap shrink-0"
          >
            Sign In
          </Link>
          <Button asChild size="md">
            <Link
              to={getStartedPath}
              onMouseEnter={() => prefetchRoute(getStartedPath)}
              onFocus={() => prefetchRoute(getStartedPath)}
              className="whitespace-nowrap shrink-0"
            >
              <span>{isAuthenticated ? 'Open Workspace' : 'Get Started'}</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </Button>
        </div>

        {/* Mobile Toggle */}
        <button
          type="button"
          onClick={() => setMobileOpen((prev) => !prev)}
          aria-expanded={mobileOpen}
          aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
          className="flex h-11 w-11 items-center justify-center rounded-lg border border-[var(--pf-border-default)] bg-white text-[var(--pf-text-primary)] transition-colors hover:bg-[var(--pf-bg-hover)] md:hidden cursor-pointer"
        >
          {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>

      {/* Animated Mobile Drawer */}
      <AnimatePresence>
        {mobileOpen && (
          <motion.div
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.18, ease: PH_EASE }}
            className="border-b border-[var(--pf-border-default)] bg-white px-4 pb-5 pt-2 shadow-[var(--pf-shadow-md)] md:hidden"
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
                        ? 'bg-[var(--pf-bg-selected)] font-semibold text-[var(--pf-text-primary)]'
                        : 'text-[var(--pf-text-secondary)] hover:bg-[var(--pf-bg-hover)] hover:text-[var(--pf-text-primary)]'
                    )}
                  >
                    {item.label}
                  </a>
                );
              })}
            </nav>

            <div className="mt-4 flex flex-col gap-2.5 border-t border-[var(--pf-border-default)] pt-4">
              <Button asChild variant="outline" size="md" className="w-full">
                <Link
                  to={isAuthenticated ? '/overview' : '/login'}
                  onClick={() => setMobileOpen(false)}
                >
                  Sign In
                </Link>
              </Button>
              <Button asChild variant="primary" size="md" className="w-full">
                <Link to={getStartedPath} onClick={() => setMobileOpen(false)}>
                  <span>{isAuthenticated ? 'Open Workspace' : 'Get Started'}</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </Button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
};
