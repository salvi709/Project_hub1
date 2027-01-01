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
    <footer className="border-t border-[#1E1E1E] bg-[#050505]">
      <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 lg:px-8 lg:py-16">
        <div className="grid grid-cols-1 gap-10 sm:grid-cols-2 lg:grid-cols-12">
          <div className="lg:col-span-5">
            <BrandLogo tone="dark" />
            <p className="mt-3 max-w-xs text-xs leading-relaxed text-[#A3A3A3]">
              Your projects, tasks, code links, and deadlines — unified in one calm monochrome workspace.
            </p>
          </div>

          <div className="lg:col-span-3">
            <p className="text-xs font-semibold text-white">Product</p>
            <ul className="mt-3.5 space-y-2.5 text-xs">
              <li>
                <a
                  href="#capabilities"
                  onClick={(e) => scrollToSection(e, 'capabilities')}
                  className="text-[#A3A3A3] transition-colors hover:text-white"
                >
                  Capabilities
                </a>
              </li>
              <li>
                <Link to="/projects?tab=personal" className="text-[#A3A3A3] transition-colors hover:text-white">
                  Personal Projects
                </Link>
              </li>
              <li>
                <Link to="/projects?tab=collab" className="text-[#A3A3A3] transition-colors hover:text-white">
                  Collab Workspaces
                </Link>
              </li>
              <li>
                <Link to="/tasks" className="text-[#A3A3A3] transition-colors hover:text-white">
                  Task Management
                </Link>
              </li>
              <li>
                <Link to="/github" className="text-[#A3A3A3] transition-colors hover:text-white">
                  GitHub Integration
                </Link>
              </li>
            </ul>
          </div>

          <div className="lg:col-span-2">
            <p className="text-xs font-semibold text-white">Explore</p>
            <ul className="mt-3.5 space-y-2.5 text-xs">
              <li>
                <a
                  href="#platform"
                  onClick={(e) => scrollToSection(e, 'platform')}
                  className="text-[#A3A3A3] transition-colors hover:text-white"
                >
                  Platform Preview
                </a>
              </li>
              <li>
                <a
                  href="#workflow"
                  onClick={(e) => scrollToSection(e, 'workflow')}
                  className="text-[#A3A3A3] transition-colors hover:text-white"
                >
                  Workflow
                </a>
              </li>
              <li>
                <a
                  href="#architecture"
                  onClick={(e) => scrollToSection(e, 'architecture')}
                  className="text-[#A3A3A3] transition-colors hover:text-white"
                >
                  Architecture
                </a>
              </li>
            </ul>
          </div>

          <div className="lg:col-span-2">
            <p className="text-xs font-semibold text-white">Account</p>
            <ul className="mt-3.5 space-y-2.5 text-xs">
              <li>
                <Link
                  to={isAuthenticated ? '/overview' : '/login'}
                  className="text-[#A3A3A3] transition-colors hover:text-white"
                >
                  Sign In
                </Link>
              </li>
              <li>
                <Link
                  to={getStartedPath}
                  className="font-semibold text-white transition-colors hover:text-[#D4D4D4]"
                >
                  {isAuthenticated ? 'Open Workspace' : 'Get Started'}
                </Link>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-10 flex flex-col items-start justify-between gap-3 border-t border-[#1E1E1E] pt-6 text-xs text-[#808080] sm:flex-row sm:items-center">
          <p>&copy; {currentYear} ProjectFlow. All rights reserved.</p>
          <p>Monochrome workspace for personal &amp; collaborative projects.</p>
        </div>
      </div>
    </footer>
  );
};
