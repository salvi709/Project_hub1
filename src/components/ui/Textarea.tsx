import * as React from 'react';
import { cn } from '../../lib/utils';

export type TextareaProps = React.TextareaHTMLAttributes<HTMLTextAreaElement>;

export const Textarea = React.forwardRef<HTMLTextAreaElement, TextareaProps>(
  ({ className, ...props }, ref) => {
    return (
      <textarea
        ref={ref}
        className={cn(
          'flex min-h-[88px] w-full rounded-lg border border-[var(--pf-border-medium)] bg-[var(--pf-bg-elevated)] px-3 py-2 text-sm text-[var(--pf-text-primary)] placeholder:text-[var(--pf-text-muted)] transition-colors hover:border-[var(--pf-border-hover)] focus-visible:outline-none focus-visible:border-[var(--pf-sidebar-accent-bg)] focus-visible:ring-2 focus-visible:ring-[var(--pf-sidebar-accent-bg)]/20 disabled:cursor-not-allowed disabled:bg-[var(--pf-bg-secondary)] disabled:opacity-60',
          className
        )}
        {...props}
      />
    );
  }
);
Textarea.displayName = 'Textarea';
