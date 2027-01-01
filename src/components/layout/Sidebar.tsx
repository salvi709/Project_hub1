import React, { useEffect, useMemo, useState } from 'react';
import { NavLink, useLocation, useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'motion/react';
import {
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Layers,
  X,
} from 'lucide-react';
import { NAVIGATION_ITEMS, type NavItem, type NavSection } from '../../types/navigation';
import { useAuth } from '../../features/auth/AuthContext';
import { useTheme } from '../../features/theme/ThemeContext';
import { useProjectMeta } from '../../features/projects/projectMetaStore';
import { useWorkspace } from '../../features/workspace/WorkspaceContext';
import { prefetchRoute } from '../../lib/routePrefetch';
import { isTaskDone } from '../../lib/statusMeta';
import { cn } from '../../lib/utils';
import { BrandLogo } from '../ui/BrandLogo';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '../ui/DropdownMenu';
import { Tooltip, TooltipContent, TooltipTrigger } from '../ui/Tooltip';
import { NavIcon } from './NavIcon';

interface SidebarProps {
  collapsed: boolean;
  onToggleCollapse: () => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

const SECTION_TITLES: Record<NavSection, string> = {
  main: 'Main',
  account: 'Account',
};

export const Sidebar: React.FC<SidebarProps> = ({
  collapsed,
  onToggleCollapse,
  mobileOpen,
  onCloseMobile,
}) => {
  const { displayName, displayEmail, isGuestMode } = useAuth();
  const { theme } = useTheme();
  const { projects, tasks, getProjectById } = useWorkspace();
  const { getMeta } = useProjectMeta();
  const navigate = useNavigate();
  const location = useLocation();

  const isOnProjectsRoute =
    location.pathname === '/projects' || location.pathname.startsWith('/projects/');

  const [projectsExpanded, setProjectsExpanded] = useState<boolean>(isOnProjectsRoute);

  useEffect(() => {
    if (!mobileOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onCloseMobile();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [mobileOpen, onCloseMobile]);

  const activeProjectsCount = useMemo(
    () => projects.filter((p) => p.status === 'active').length,
    [projects]
  );
  const openTasksCount = useMemo(
    () => tasks.filter((t) => !isTaskDone(t.status)).length,
    [tasks]
  );

  const initials = useMemo(
    () =>
      displayName
        .split(' ')
        .map((p) => p[0])
        .join('')
        .slice(0, 2)
        .toUpperCase(),
    [displayName]
  );

  const sections: NavSection[] = ['main', 'account'];

  const projectMatch = location.pathname.match(/^\/projects\/([^/]+)$/);
  const activeDetailProject = projectMatch ? getProjectById(projectMatch[1]) : undefined;
  const activeDetailType = activeDetailProject ? getMeta(activeDetailProject).projectType : null;
  const activeTabParam = useMemo(() => {
    const params = new URLSearchParams(location.search);
    return params.get('tab') === 'collab' ? 'collab' : 'personal';
  }, [location.search]);

  const isChildActive = (itemId: string): boolean => {
    if (itemId === 'personal-projects') {
      return (
        (location.pathname === '/projects' && activeTabParam === 'personal') ||
        (Boolean(projectMatch) && activeDetailType !== 'collab')
      );
    }
    if (itemId === 'collab-projects') {
      return (
        (location.pathname === '/projects' && activeTabParam === 'collab') ||
        (Boolean(projectMatch) && activeDetailType === 'collab')
      );
    }
    return false;
  };

  const isNavItemActive = (item: NavItem): boolean => {
    if (item.children && item.children.length > 0) {
      return isOnProjectsRoute;
    }
    return location.pathname === item.path;
  };

  const renderProjectsGroup = (item: NavItem, isMobile: boolean, isCollapsed: boolean) => {
    const children = item.children ?? [];
    const groupActive = isNavItemActive(item);

    if (isCollapsed) {
      return (
        <DropdownMenu key={item.id}>
          <Tooltip delayDuration={120}>
            <TooltipTrigger asChild>
              <DropdownMenuTrigger asChild>
                <button
                  type="button"
                  aria-label={item.label}
                  className={cn(
                    'group relative flex w-full items-center justify-center rounded-lg px-2 py-2 text-sm font-medium transition-all duration-150 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--pf-sidebar-focus)]',
                    groupActive
                      ? 'bg-[var(--pf-sidebar-active)] text-[var(--pf-sidebar-text-active)] shadow-[var(--pf-shadow-xs)]'
                      : 'text-[var(--pf-sidebar-text)] hover:bg-[var(--pf-sidebar-hover)] hover:text-[var(--pf-sidebar-text-hover)]'
                  )}
                >
                  <span
                    className={cn(
                      'flex h-7 w-7 shrink-0 items-center justify-center rounded-md transition-transform duration-150 group-hover:scale-105',
                      groupActive
                        ? 'text-[var(--pf-sidebar-text-active)]'
                        : 'text-[var(--pf-sidebar-text-muted)] group-hover:text-[var(--pf-sidebar-text-hover)]'
                    )}
                  >
                    <NavIcon name={item.iconName} className="h-[18px] w-[18px]" />
                  </span>
                </button>
              </DropdownMenuTrigger>
            </TooltipTrigger>
            <TooltipContent side="right">{item.label}</TooltipContent>
          </Tooltip>
          <DropdownMenuContent side="right" align="start" className="w-52 ml-1">
            <DropdownMenuLabel className="text-xs text-[var(--pf-text-muted)]">
              Projects
            </DropdownMenuLabel>
            <DropdownMenuSeparator />
            {children.map((child) => {
              const active = isChildActive(child.id);
              return (
                <DropdownMenuItem
                  key={child.id}
                  onSelect={() => {
                    navigate(child.path);
                    onCloseMobile();
                  }}
                  className={cn(
                    'gap-2.5 text-sm',
                    active && 'bg-[var(--pf-bg-selected)] font-semibold text-[var(--pf-text-primary)]'
                  )}
                >
                  <NavIcon name={child.iconName} className="h-4 w-4" />
                  <span>{child.label}</span>
                </DropdownMenuItem>
              );
            })}
          </DropdownMenuContent>
        </DropdownMenu>
      );
    }

    return (
      <div key={item.id} className="space-y-1">
        <button
          type="button"
          onClick={() => setProjectsExpanded((prev) => !prev)}
          aria-expanded={projectsExpanded}
          className={cn(
            'group relative flex w-full items-center gap-3 rounded-lg px-2.5 py-2 text-sm font-medium transition-all duration-150 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--pf-sidebar-focus)]',
            groupActive && !projectsExpanded
              ? 'bg-[var(--pf-sidebar-active)] text-[var(--pf-sidebar-text-active)] font-semibold shadow-[var(--pf-shadow-xs)]'
              : groupActive
              ? 'text-[var(--pf-sidebar-text-hover)] font-semibold hover:bg-[var(--pf-sidebar-hover)]'
              : 'text-[var(--pf-sidebar-text)] hover:bg-[var(--pf-sidebar-hover)] hover:text-[var(--pf-sidebar-text-hover)] hover:translate-x-[1px]'
          )}
        >
          <span
            className={cn(
              'relative z-10 flex h-7 w-7 shrink-0 items-center justify-center rounded-md transition-transform duration-150 group-hover:scale-105',
              groupActive && !projectsExpanded
                ? 'text-[var(--pf-sidebar-text-active)]'
                : groupActive
                ? 'bg-[var(--pf-sidebar-hover)] text-[var(--pf-sidebar-text-hover)]'
                : 'text-[var(--pf-sidebar-text-muted)] group-hover:text-[var(--pf-sidebar-text-hover)]'
            )}
          >
            <NavIcon name={item.iconName} className="h-[18px] w-[18px]" />
          </span>
          <span className="relative z-10 flex-1 truncate whitespace-nowrap text-left">
            {item.label}
          </span>
          <ChevronDown
            className={cn(
              'h-4 w-4 shrink-0 transition-transform duration-150',
              groupActive && !projectsExpanded
                ? 'text-[var(--pf-sidebar-text-active)] opacity-80'
                : 'text-[var(--pf-sidebar-text-muted)]',
              projectsExpanded && 'rotate-180'
            )}
          />
        </button>

        <AnimatePresence initial={false}>
          {projectsExpanded && (
            <motion.div
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: 'auto', opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
              className="overflow-hidden"
            >
              <div className="ml-5 border-l border-[var(--pf-sidebar-surface-border)] pl-2.5 pt-0.5 pb-1 space-y-0.5">
                {children.map((child) => {
                  const childActive = isChildActive(child.id);
                  return (
                    <NavLink
                      key={child.id}
                      to={child.path}
                      onClick={onCloseMobile}
                      onMouseEnter={() => prefetchRoute(child.path)}
                      onFocus={() => prefetchRoute(child.path)}
                      className={cn(
                        'relative flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-[13.5px] font-medium transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--pf-sidebar-focus)]',
                        childActive
                          ? 'text-[var(--pf-sidebar-text-active)] font-semibold'
                          : 'text-[var(--pf-sidebar-text)] hover:bg-[var(--pf-sidebar-hover)] hover:text-[var(--pf-sidebar-text-hover)] hover:translate-x-[1px]'
                      )}
                    >
                      {childActive && (
                        <motion.span
                          layoutId={
                            isMobile ? 'sidebar-active-mobile' : 'sidebar-active-desktop'
                          }
                          transition={{ type: 'spring', stiffness: 460, damping: 36 }}
                          className="absolute inset-0 rounded-lg bg-[var(--pf-sidebar-active)] shadow-[var(--pf-shadow-xs)]"
                        />
                      )}
                      <NavIcon
                        name={child.iconName}
                        className={cn(
                          'relative z-10 h-4 w-4 shrink-0',
                          childActive
                            ? 'text-[var(--pf-sidebar-text-active)]'
                            : 'text-[var(--pf-sidebar-text-muted)]'
                        )}
                      />
                      <span className="relative z-10 truncate whitespace-nowrap">
                        {child.label}
                      </span>
                    </NavLink>
                  );
                })}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    );
  };

  const renderSidebarBody = (isMobile = false) => {
    const isCollapsed = collapsed && !isMobile;

    return (
      <div className="pf-sidebar-texture flex h-full flex-col border-r border-[var(--pf-sidebar-border)] text-[var(--pf-sidebar-text-hover)]">
        {/* Brand Header */}
        <div
          className={cn(
            'flex h-16 items-center px-4',
            isCollapsed ? 'justify-center px-2' : 'justify-between'
          )}
        >
          <NavLink
            to="/overview"
            onClick={onCloseMobile}
            className="flex items-center rounded-md transition-opacity duration-150 hover:opacity-85 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--pf-sidebar-focus)]"
          >
            <BrandLogo collapsed={isCollapsed} tone={theme === 'dark' ? 'dark' : 'light'} />
          </NavLink>

          {!isMobile && !isCollapsed && (
            <button
              type="button"
              onClick={onToggleCollapse}
              aria-label="Collapse sidebar"
              className="hidden lg:flex h-7 w-7 items-center justify-center rounded-lg text-[var(--pf-sidebar-text-muted)] hover:bg-[var(--pf-sidebar-hover)] hover:text-[var(--pf-sidebar-text-hover)] transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--pf-sidebar-focus)]"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
          )}

          {isMobile && (
            <button
              type="button"
              onClick={onCloseMobile}
              aria-label="Close navigation menu"
              className="flex h-8 w-8 items-center justify-center rounded-lg text-[var(--pf-sidebar-text-muted)] hover:bg-[var(--pf-sidebar-hover)] hover:text-[var(--pf-sidebar-text-hover)] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--pf-sidebar-focus)]"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>

        {/* Workspace Summary Chip */}
        {!isCollapsed && (
          <div className="px-3.5 pb-1">
            <div className="pf-card-sheen flex items-center gap-2.5 rounded-xl border border-[var(--pf-sidebar-surface-border)] bg-[var(--pf-sidebar-surface)] px-3 py-2.5 shadow-[var(--pf-shadow-xs)] transition-colors duration-200">
              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[var(--pf-sidebar-chip-bg)] text-[var(--pf-sidebar-chip-fg)]">
                <Layers className="h-4 w-4" />
              </div>
              <div className="min-w-0 flex-1">
                <p className="truncate font-display text-[13px] font-semibold text-[var(--pf-sidebar-text-hover)]">
                  {isGuestMode ? 'Guest Preview' : 'ProjectFlow'}
                </p>
                <p className="truncate text-xs text-[var(--pf-sidebar-text-muted)] tabular-nums">
                  {activeProjectsCount} active · {openTasksCount} open
                </p>
              </div>
            </div>
          </div>
        )}

        {/* Navigation Sections */}
        <nav
          aria-label="Primary navigation"
          className="flex-1 overflow-y-auto px-3 py-4 space-y-6"
        >
          {sections.map((section) => {
            const items = NAVIGATION_ITEMS.filter((i) => i.section === section);
            return (
              <div key={section}>
                {!isCollapsed && (
                  <p className="mb-2 px-2.5 text-[11px] font-semibold uppercase tracking-[0.07em] text-[var(--pf-sidebar-text-muted)]">
                    {SECTION_TITLES[section]}
                  </p>
                )}
                <div className="space-y-1">
                  {items.map((item) => {
                    if (item.children && item.children.length > 0) {
                      return renderProjectsGroup(item, isMobile, isCollapsed);
                    }

                    const active = isNavItemActive(item);
                    const navLink = (
                      <NavLink
                        key={item.id}
                        to={item.path}
                        end={item.path === '/overview'}
                        onClick={onCloseMobile}
                        onMouseEnter={() => prefetchRoute(item.path)}
                        onFocus={() => prefetchRoute(item.path)}
                        className={cn(
                          'group relative flex items-center gap-3 rounded-lg px-2.5 py-2 text-sm font-medium transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--pf-sidebar-focus)]',
                          isCollapsed && 'justify-center px-2',
                          active
                            ? 'text-[var(--pf-sidebar-text-active)] font-semibold'
                            : 'text-[var(--pf-sidebar-text)] hover:bg-[var(--pf-sidebar-hover)] hover:text-[var(--pf-sidebar-text-hover)] hover:translate-x-[1px]'
                        )}
                      >
                        {active && (
                          <motion.span
                            layoutId={
                              isMobile ? 'sidebar-active-mobile' : 'sidebar-active-desktop'
                            }
                            transition={{ type: 'spring', stiffness: 460, damping: 36 }}
                            className="absolute inset-0 rounded-lg bg-[var(--pf-sidebar-active)] shadow-[var(--pf-shadow-xs)]"
                          />
                        )}
                        <span
                          className={cn(
                            'relative z-10 flex h-7 w-7 shrink-0 items-center justify-center rounded-md transition-transform duration-150 group-hover:scale-105',
                            active
                              ? 'text-[var(--pf-sidebar-text-active)]'
                              : 'text-[var(--pf-sidebar-text-muted)] group-hover:text-[var(--pf-sidebar-text-hover)]'
                          )}
                        >
                          <NavIcon name={item.iconName} className="h-[18px] w-[18px]" />
                        </span>
                        {!isCollapsed && (
                          <span className="relative z-10 truncate whitespace-nowrap">
                            {item.label}
                          </span>
                        )}
                      </NavLink>
                    );

                    if (isCollapsed) {
                      return (
                        <Tooltip key={item.id} delayDuration={120}>
                          <TooltipTrigger asChild>{navLink}</TooltipTrigger>
                          <TooltipContent side="right">{item.label}</TooltipContent>
                        </Tooltip>
                      );
                    }

                    return navLink;
                  })}
                </div>
              </div>
            );
          })}
        </nav>

        {/* Expand Toggle when Collapsed */}
        {!isMobile && isCollapsed && (
          <div className="flex justify-center border-t border-[var(--pf-sidebar-border)] py-2.5">
            <button
              type="button"
              onClick={onToggleCollapse}
              aria-label="Expand sidebar"
              className="flex h-8 w-8 items-center justify-center rounded-lg text-[var(--pf-sidebar-text-muted)] hover:bg-[var(--pf-sidebar-hover)] hover:text-[var(--pf-sidebar-text-hover)] cursor-pointer transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--pf-sidebar-focus)]"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        )}

        {/* Compact Account Chip */}
        <div className="border-t border-[var(--pf-sidebar-border)] p-3">
          <NavLink
            to="/settings"
            onClick={onCloseMobile}
            title={isCollapsed ? displayName : undefined}
            className={cn(
              'flex w-full items-center gap-2.5 rounded-xl p-1.5 text-left transition-colors hover:bg-[var(--pf-sidebar-hover)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--pf-sidebar-focus)]',
              isCollapsed && 'justify-center'
            )}
          >
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-[var(--pf-sidebar-avatar-border)] bg-[var(--pf-sidebar-avatar-bg)] text-xs font-bold text-[var(--pf-sidebar-avatar-fg)]">
              {initials || 'PF'}
            </div>
            {!isCollapsed && (
              <div className="min-w-0 flex-1">
                <p className="truncate text-[13px] font-semibold text-[var(--pf-sidebar-text-hover)]">
                  {displayName}
                </p>
                <p className="truncate text-xs text-[var(--pf-sidebar-text-muted)]">
                  {displayEmail}
                </p>
              </div>
            )}
          </NavLink>
        </div>
      </div>
    );
  };

  return (
    <>
      <aside
        className={cn(
          'hidden lg:block shrink-0 transition-[width] duration-200 ease-[cubic-bezier(0.16,1,0.3,1)]',
          collapsed ? 'w-[72px]' : 'w-[256px]'
        )}
      >
        <div className="sticky top-0 h-screen">{renderSidebarBody(false)}</div>
      </aside>

      <AnimatePresence>
        {mobileOpen && (
          <div className="fixed inset-0 z-50 lg:hidden">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.16 }}
              className="fixed inset-0 bg-black/55 backdrop-blur-[2px]"
              onClick={onCloseMobile}
              aria-hidden="true"
            />
            <motion.aside
              initial={{ x: '-100%' }}
              animate={{ x: 0 }}
              exit={{ x: '-100%' }}
              transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
              className="fixed inset-y-0 left-0 z-50 w-64"
            >
              {renderSidebarBody(true)}
            </motion.aside>
          </div>
        )}
      </AnimatePresence>
    </>
  );
};
