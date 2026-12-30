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
          'flex h-10 w-full rounded-lg border border-[var(--ph-border-strong)] bg-[var(--ph-bg-card)] px-3 py-2 text-sm text-[var(--ph-text-primary)] placeholder:text-[var(--ph-text-muted)] transition-colors hover:border-[var(--ph-border-hover)] focus-visible:outline-none focus-visible:border-[var(--ph-accent)] focus-visible:ring-2 focus-visible:ring-[var(--ph-accent)]/20 disabled:cursor-not-allowed disabled:bg-[var(--ph-bg-secondary)] disabled:opacity-60',
          className
        )}
        {...props}
      />
    );
  }
);
Input.displayName = 'Input';
