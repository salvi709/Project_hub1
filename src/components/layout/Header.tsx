import React from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  ChevronDown,
  ChevronRight,
  Eye,
  GitBranch,
  Globe,
  LogIn,
  LogOut,
  Menu,
  Play,
  Search,
  Settings,
  User,
} from 'lucide-react';
import {
  flattenNavItems,
  NAVIGATION_ITEMS,
  SECONDARY_SEARCH_ITEMS,
} from '../../types/navigation';
import { useAuth } from '../../features/auth/AuthContext';
import { useProjectMeta } from '../../features/projects/projectMetaStore';
import { useWorkspace } from '../../features/workspace/WorkspaceContext';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '../ui/DropdownMenu';
import { NotificationsPopover } from './NotificationsPopover';
import { PWAInstallButton } from './PWAInstallButton';
import { ThemeToggle } from '../../features/theme/ThemeToggle';

interface HeaderProps {
  onOpenMobileMenu: () => void;
  onOpenSearch: () => void;
}

export const Header: React.FC<HeaderProps> = ({ onOpenMobileMenu, onOpenSearch }) => {
  const location = useLocation();
  const navigate = useNavigate();
  const { displayName, isPreviewMode, isGuestMode, exitGuestMode, signOut } = useAuth();
  const { getProjectById } = useWorkspace();
  const { getMeta } = useProjectMeta();

  const projectMatch = location.pathname.match(/^\/projects\/([^/]+)$/);
  const activeProject = projectMatch ? getProjectById(projectMatch[1]) : undefined;
  const activeProjectType = activeProject ? getMeta(activeProject).projectType : null;
  const tabParam = new URLSearchParams(location.search).get('tab');

  const allNavItems = [...flattenNavItems(NAVIGATION_ITEMS), ...SECONDARY_SEARCH_ITEMS];
  const activeNav =
    location.pathname === '/projects'
      ? allNavItems.find(
          (item) =>
            item.id === (tabParam === 'collab' ? 'collab-projects' : 'personal-projects')
        )
      : allNavItems.find((item) => item.path === location.pathname);

  const pageTitle = activeProject
    ? activeProject.name
    : projectMatch
    ? 'Project Detail'
    : activeNav?.label ?? 'Overview';

  const initials = displayName
    .split(' ')
    .map((part) => part[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  return (
    <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-4 border-b border-[var(--pf-header-border)] bg-[var(--pf-header-bg)] backdrop-blur-md px-4 shadow-[var(--pf-shadow-xs)] sm:px-6 lg:px-8">
      {/* Left: Mobile Menu + Breadcrumb / Title */}
      <div className="flex min-w-0 items-center gap-3">
        <button
          type="button"
          onClick={onOpenMobileMenu}
          aria-label="Open navigation menu"
          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-[var(--pf-border-medium)] bg-[var(--pf-bg-elevated)] text-[var(--pf-text-secondary)] hover:bg-[var(--pf-bg-hover)] hover:text-[var(--pf-text-primary)] lg:hidden cursor-pointer"
        >
          <Menu className="h-4 w-4" />
        </button>

        <div className="flex min-w-0 items-center gap-2">
          {projectMatch ? (
            <div className="flex min-w-0 items-center gap-1.5">
              <Link
                to={
                  activeProjectType === 'collab'
                    ? '/projects?tab=collab'
                    : '/projects?tab=personal'
                }
                className="text-xs font-medium text-[var(--pf-text-secondary)] hover:text-[var(--pf-primary)] transition-colors whitespace-nowrap"
              >
                {activeProjectType === 'collab' ? 'Collab Projects' : 'Personal Projects'}
              </Link>
              <ChevronRight className="h-3.5 w-3.5 shrink-0 text-[var(--pf-text-muted)]" />
              <h1 className="truncate font-display text-base sm:text-lg font-semibold tracking-tight text-[var(--pf-text-heading)]">
                {pageTitle}
              </h1>
            </div>
          ) : (
            <h1 className="truncate font-display text-base sm:text-lg font-semibold tracking-tight text-[var(--pf-text-heading)]">
              {pageTitle}
            </h1>
          )}
        </div>
      </div>

      {/* Right: Guest Preview, Search, PWA Install, Notifications, User */}
      <div className="flex items-center gap-2 sm:gap-2.5">
        {isGuestMode && (
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <button
                type="button"
                aria-label="Guest preview options"
                className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-[var(--pf-border-medium)] bg-[var(--pf-bg-page)] px-2.5 text-xs font-semibold text-[var(--pf-text-primary)] transition-colors hover:bg-[var(--pf-bg-active)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--pf-state-focus)] cursor-pointer whitespace-nowrap"
              >
                <Eye className="h-3.5 w-3.5 shrink-0" />
                <span className="hidden sm:inline">Guest Preview</span>
                <ChevronDown className="h-3 w-3 shrink-0 opacity-75" />
              </button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-60">
              <DropdownMenuLabel className="space-y-0.5">
                <div className="flex items-center gap-1.5 text-xs font-semibold text-[var(--pf-text-primary)]">
                  <Eye className="h-3.5 w-3.5" />
                  <span>Guest Preview Mode</span>
                </div>
                <p className="text-[11px] font-normal text-[var(--pf-text-muted)]">
                  Exploring isolated sample data. Changes clear when you exit.
                </p>
              </DropdownMenuLabel>
              <DropdownMenuSeparator />
              <DropdownMenuItem>
                <Play className="h-3.5 w-3.5 text-[var(--pf-primary)]" />
                <span>Continue Exploring</span>
              </DropdownMenuItem>
              <DropdownMenuItem
                onSelect={() => {
                  exitGuestMode();
                  navigate('/login');
                }}
              >
                <LogIn className="h-3.5 w-3.5 text-[var(--pf-primary)]" />
                <span>Sign In / Create Account</span>
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem
                onSelect={() => {
                  exitGuestMode();
                  navigate('/login');
                }}
              >
                <LogOut className="h-3.5 w-3.5" />
                <span>Exit Preview</span>
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        )}

        <PWAInstallButton compact />

        <ThemeToggle />

        <button
          type="button"
          onClick={onOpenSearch}
          className="flex h-9 items-center justify-between gap-2.5 rounded-lg border border-[var(--pf-border-medium)] bg-[var(--pf-bg-subtle)] px-3 text-xs text-[var(--pf-text-secondary)] transition-colors hover:border-[var(--pf-border-hover)] hover:bg-[var(--pf-bg-hover)] hover:text-[var(--pf-text-primary)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--pf-state-focus)] cursor-pointer sm:w-56"
        >
          <span className="flex items-center gap-2">
            <Search className="h-3.5 w-3.5 text-[var(--pf-text-muted)]" />
            <span className="hidden sm:inline">Search workspace...</span>
          </span>
          <kbd className="hidden sm:inline-block rounded border border-[var(--pf-border-default)] bg-[var(--pf-bg-elevated)] px-1.5 py-0.5 font-mono text-[10px] font-semibold text-[var(--pf-text-secondary)]">
            ⌘K
          </kbd>
        </button>

        <NotificationsPopover />

        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <button
              type="button"
              aria-label="Account menu"
              className="flex h-9 w-9 items-center justify-center rounded-lg border border-[var(--pf-inverted-bg)] bg-[var(--pf-inverted-bg)] text-xs font-bold text-[var(--pf-inverted-text)] transition-colors hover:bg-[var(--pf-inverted-bg-hover)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--pf-state-focus)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--pf-bg-page)] cursor-pointer"
            >
              {initials || 'PF'}
            </button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-52 max-w-[calc(100vw-2rem)]">
            <DropdownMenuLabel className="truncate text-[13px]">{displayName}</DropdownMenuLabel>
            <DropdownMenuSeparator />
            <DropdownMenuItem onSelect={() => navigate('/profile')} className="text-sm">
              <User className="h-4 w-4" />
              <span>Profile</span>
            </DropdownMenuItem>
            <DropdownMenuItem onSelect={() => navigate('/github')} className="text-sm">
              <GitBranch className="h-4 w-4" />
              <span>GitHub</span>
            </DropdownMenuItem>
            <DropdownMenuItem onSelect={() => navigate('/settings')} className="text-sm">
              <Settings className="h-4 w-4" />
              <span>Settings</span>
            </DropdownMenuItem>
            <DropdownMenuItem onSelect={() => navigate('/')} className="text-sm">
              <Globe className="h-4 w-4" />
              <span>Landing Page</span>
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem
              className="text-sm"
              onSelect={async () => {
                await signOut();
                navigate('/login');
              }}
            >
              <LogOut className="h-4 w-4" />
              <span>{isGuestMode || isPreviewMode ? 'Exit preview' : 'Sign Out'}</span>
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </header>
  );
};
