import * as React from 'react';
import { ChevronDown } from 'lucide-react';
import { cn } from '../../lib/utils';

export type SelectProps = React.SelectHTMLAttributes<HTMLSelectElement>;

export const Select = React.forwardRef<HTMLSelectElement, SelectProps>(
  ({ className, children, ...props }, ref) => {
    return (
      <div className="relative">
        <select
          ref={ref}
          className={cn(
            'h-10 w-full appearance-none rounded-lg border border-[var(--pf-border-medium)] bg-[var(--pf-bg-elevated)] pl-3 pr-8 text-sm text-[var(--pf-text-primary)] transition-colors hover:border-[var(--pf-border-hover)] focus-visible:outline-none focus-visible:border-[var(--pf-sidebar-accent-bg)] focus-visible:ring-2 focus-visible:ring-[var(--pf-sidebar-accent-bg)]/20 disabled:cursor-not-allowed disabled:bg-[var(--pf-bg-secondary)] disabled:opacity-60 cursor-pointer',
            className
          )}
          {...props}
        >
          {children}
        </select>
        <ChevronDown className="pointer-events-none absolute right-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[var(--pf-text-secondary)]" />
      </div>
    );
  }
);
Select.displayName = 'Select';
