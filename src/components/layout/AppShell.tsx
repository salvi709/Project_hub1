import React, { Suspense, lazy, useEffect, useState } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import { AnimatePresence, motion } from 'motion/react';
import { ErrorBoundary } from '../ui/ErrorBoundary';
import { PageLoadingSkeleton } from '../ui/MotionPrimitives';
import { useWorkspace } from '../../features/workspace/WorkspaceContext';
import { Header } from './Header';
import { OfflineBanner } from './OfflineBanner';
import { Sidebar } from './Sidebar';
import { WorkspaceStatusBanner } from './WorkspaceStatusBanner';

const SearchCommandModal = lazy(() =>
  import('./SearchCommandModal').then((m) => ({ default: m.SearchCommandModal }))
);
const ProjectFlowAssistant = lazy(() =>
  import('../assistant/ProjectFlowAssistant').then((m) => ({
    default: m.ProjectFlowAssistant,
  }))
);

const SIDEBAR_STORAGE_KEY = 'projecthub-sidebar-collapsed';

export const AppShell: React.FC = () => {
  const [sidebarCollapsed, setSidebarCollapsed] = useState<boolean>(() => {
    try {
      return window.localStorage.getItem(SIDEBAR_STORAGE_KEY) === 'true';
    } catch {
      return false;
    }
  });
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchMounted, setSearchMounted] = useState(false);
  const location = useLocation();
  const { isLoading: isWorkspaceLoading } = useWorkspace();

  useEffect(() => {
    setMobileMenuOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setSearchMounted(true);
        setSearchOpen((prev) => !prev);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  const openSearch = () => {
    setSearchMounted(true);
    setSearchOpen(true);
  };

  const handleToggleCollapse = () => {
    setSidebarCollapsed((prev) => {
      const next = !prev;
      try {
        window.localStorage.setItem(SIDEBAR_STORAGE_KEY, String(next));
      } catch {
        // ignore storage errors
      }
      return next;
    });
  };

  return (
    <div className="flex min-h-screen bg-[var(--pf-bg-page)] text-[var(--pf-text-primary)]">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-lg focus:bg-[var(--pf-inverted-bg)] focus:px-3.5 focus:py-2 focus:text-xs focus:font-semibold focus:text-[var(--pf-inverted-text)] focus:shadow-[var(--pf-shadow-md)]"
      >
        Skip to main content
      </a>

      <Sidebar
        collapsed={sidebarCollapsed}
        onToggleCollapse={handleToggleCollapse}
        mobileOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
      />

      <div className="flex min-w-0 flex-1 flex-col">
        <Header
          onOpenMobileMenu={() => setMobileMenuOpen(true)}
          onOpenSearch={openSearch}
        />

        <main
          id="main-content"
          tabIndex={-1}
          className="mx-auto w-full max-w-[1360px] flex-1 px-4 pt-6 pb-20 outline-none sm:px-6 lg:px-8 lg:pt-7 lg:pb-20"
        >
          <AnimatePresence mode="wait">
            <motion.div
              key={location.pathname}
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -2 }}
              transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
            >
              <ErrorBoundary variant="page" resetKey={location.pathname}>
                <WorkspaceStatusBanner />
                {isWorkspaceLoading && location.pathname !== '/settings' ? (
                  <PageLoadingSkeleton />
                ) : (
                  <Outlet />
                )}
              </ErrorBoundary>
            </motion.div>
          </AnimatePresence>
        </main>
      </div>

      {searchMounted && (
        <Suspense fallback={null}>
          <SearchCommandModal open={searchOpen} onOpenChange={setSearchOpen} />
        </Suspense>
      )}
      <OfflineBanner />
      <Suspense fallback={null}>
        <ProjectFlowAssistant />
      </Suspense>
    </div>
  );
};
