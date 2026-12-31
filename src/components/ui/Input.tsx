import * as React from 'react';
import { cn } from '../../lib/utils';

export type InputProps = React.InputHTMLAttributes<HTMLInputElement>;

export const Input = React.forwardRef<HTMLInputElement, InputProps>(
  ({ className, type = 'text', ...props }, ref) => {
    return (
      <input
        type={type}
        ref={ref}
        className={cn(
          'flex h-10 w-full rounded-lg border border-[var(--pf-input-border)] bg-[var(--pf-input-bg)] px-3 py-2 text-sm text-[var(--pf-text-primary)] placeholder:text-[var(--pf-text-muted)] transition-colors hover:border-[var(--pf-input-border-hover)] focus-visible:outline-none focus-visible:border-[var(--pf-input-border-focus)] focus-visible:ring-2 focus-visible:ring-[var(--pf-state-focus)]/10 disabled:cursor-not-allowed disabled:bg-[var(--pf-bg-secondary)] disabled:opacity-60',
          className
        )}
        {...props}
      />
    );
  }
);
Input.displayName = 'Input';
