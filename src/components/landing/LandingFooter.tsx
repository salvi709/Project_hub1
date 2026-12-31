import React from 'react';
import { Link } from 'react-router-dom';
import { BrandLogo } from '../ui/BrandLogo';

interface LandingFooterProps {
  getStartedPath: string;
  isAuthenticated: boolean;
}

export const LandingFooter: React.FC<LandingFooterProps> = ({
  getStartedPath,
  isAuthenticated,
}) => {
  const currentYear = new Date().getFullYear();

  const scrollToSection = (e: React.MouseEvent<HTMLAnchorElement>, id: string) => {
    const el = document.getElementById(id);
    if (el) {
      e.preventDefault();
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  return (
    <footer className="border-t border-[var(--pf-border-default)] bg-white">
      <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 lg:px-8 lg:py-16">
        <div className="grid grid-cols-1 gap-10 sm:grid-cols-2 lg:grid-cols-12">
          {/* Brand Column */}
          <div className="lg:col-span-5">
            <BrandLogo />
            <p className="mt-3 max-w-xs text-xs leading-relaxed text-[var(--pf-text-secondary)]">
              Your projects, tasks, code links, and deadlines — unified in one calm workspace.
            </p>
          </div>

          {/* Product Column */}
          <div className="lg:col-span-3">
            <p className="text-xs font-semibold text-[var(--pf-text-primary)]">
              Product
            </p>
            <ul className="mt-3.5 space-y-2.5 text-xs">
              <li>
                <a
                  href="#capabilities"
                  onClick={(e) => scrollToSection(e, 'capabilities')}
                  className="text-[var(--pf-text-secondary)] transition-colors hover:text-[var(--pf-text-primary)]"
                >
                  Capabilities
                </a>
              </li>
              <li>
                <Link
                  to="/projects?tab=personal"
                  className="text-[var(--pf-text-secondary)] transition-colors hover:text-[var(--pf-text-primary)]"
                >
                  Personal Projects
                </Link>
              </li>
              <li>
                <Link
                  to="/projects?tab=collab"
                  className="text-[var(--pf-text-secondary)] transition-colors hover:text-[var(--pf-text-primary)]"
                >
                  Collab Workspaces
                </Link>
              </li>
              <li>
                <Link
                  to="/tasks"
                  className="text-[var(--pf-text-secondary)] transition-colors hover:text-[var(--pf-text-primary)]"
                >
                  Task Management
                </Link>
              </li>
              <li>
                <Link
                  to="/github"
                  className="text-[var(--pf-text-secondary)] transition-colors hover:text-[var(--pf-text-primary)]"
                >
                  GitHub Integration
                </Link>
              </li>
            </ul>
          </div>

          {/* Resources Column */}
          <div className="lg:col-span-2">
            <p className="text-xs font-semibold text-[var(--pf-text-primary)]">
              Explore
            </p>
            <ul className="mt-3.5 space-y-2.5 text-xs">
              <li>
                <a
                  href="#platform"
                  onClick={(e) => scrollToSection(e, 'platform')}
                  className="text-[var(--pf-text-secondary)] transition-colors hover:text-[var(--pf-text-primary)]"
                >
                  Platform Preview
                </a>
              </li>
              <li>
                <a
                  href="#workflow"
                  onClick={(e) => scrollToSection(e, 'workflow')}
                  className="text-[var(--pf-text-secondary)] transition-colors hover:text-[var(--pf-text-primary)]"
                >
                  Workflow
                </a>
              </li>
              <li>
                <a
                  href="#architecture"
                  onClick={(e) => scrollToSection(e, 'architecture')}
                  className="text-[var(--pf-text-secondary)] transition-colors hover:text-[var(--pf-text-primary)]"
                >
                  Architecture
                </a>
              </li>
            </ul>
          </div>

          {/* Account Column */}
          <div className="lg:col-span-2">
            <p className="text-xs font-semibold text-[var(--pf-text-primary)]">
              Account
            </p>
            <ul className="mt-3.5 space-y-2.5 text-xs">
              <li>
                <Link
                  to={isAuthenticated ? '/overview' : '/login'}
                  className="text-[var(--pf-text-secondary)] transition-colors hover:text-[var(--pf-text-primary)]"
                >
                  Sign In
                </Link>
              </li>
              <li>
                <Link
                  to={getStartedPath}
                  className="font-medium text-[var(--pf-sidebar-accent-text)] transition-colors hover:text-[var(--pf-sidebar-accent-bg-hover)]"
                >
                  {isAuthenticated ? 'Open Workspace' : 'Get Started'}
                </Link>
              </li>
            </ul>
          </div>
        </div>

        {/* Bottom Bar */}
        <div className="mt-10 flex flex-col items-start justify-between gap-3 border-t border-[var(--pf-border-default)] pt-6 text-xs text-[var(--pf-text-muted)] sm:flex-row sm:items-center">
          <p>&copy; {currentYear} ProjectFlow. All rights reserved.</p>
          <p>Fresh Lavender workspace for personal &amp; collaborative projects.</p>
        </div>
      </div>
    </footer>
  );
};
