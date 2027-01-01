import React from 'react';
import { Moon, Sun } from 'lucide-react';
import { useTheme } from './ThemeContext';
import { cn } from '../../lib/utils';

interface ThemeToggleProps {
  className?: string;
  showLabel?: boolean;
}

export const ThemeToggle: React.FC<ThemeToggleProps> = ({ className, showLabel = false }) => {
  const { theme, toggleTheme } = useTheme();
  const isDark = theme === 'dark';

  return (
    <button
      type="button"
      onClick={(e) => toggleTheme(e.currentTarget)}
      aria-label={`Switch to ${isDark ? 'light' : 'dark'} mode`}
      title={`Switch to ${isDark ? 'light' : 'dark'} mode`}
      className={cn(
        'inline-flex h-9 items-center justify-center gap-2 rounded-lg border border-[var(--pf-border-medium)] bg-[var(--pf-bg-elevated)] px-2.5 text-xs font-semibold text-[var(--pf-text-primary)] transition-colors hover:border-[var(--pf-border-hover)] hover:bg-[var(--pf-bg-hover)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--pf-state-focus)] cursor-pointer whitespace-nowrap shrink-0',
        !showLabel && 'w-9 px-0',
        className
      )}
    >
      {isDark ? (
        <>
          <Sun className="h-4 w-4 shrink-0" />
          {showLabel && <span>Light</span>}
        </>
      ) : (
        <>
          <Moon className="h-4 w-4 shrink-0" />
          {showLabel && <span>Dark</span>}
        </>
      )}
    </button>
  );
};
