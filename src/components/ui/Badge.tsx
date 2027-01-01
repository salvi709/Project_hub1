import * as React from 'react';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '../../lib/utils';

const badgeVariants = cva(
  'inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-[11px] font-semibold whitespace-nowrap shrink-0',
  {
    variants: {
      variant: {
        neutral: 'border-[var(--pf-border-default)] bg-[var(--pf-bg-secondary)] text-[var(--pf-text-secondary)]',
        accent: 'border-[var(--pf-inverted-bg)] bg-[var(--pf-inverted-bg)] text-[var(--pf-inverted-text)]',
        peach: 'border-[var(--pf-border-medium)] bg-[var(--pf-bg-tertiary)] text-[var(--pf-text-primary)]',
        mint: 'border-[var(--pf-border-strong)] bg-[var(--pf-bg-secondary)] text-[var(--pf-text-heading)]',
        sky: 'border-[var(--pf-border-medium)] bg-[var(--pf-bg-elevated)] text-[var(--pf-text-secondary)]',
        success: 'border-[var(--pf-inverted-bg)] bg-[var(--pf-inverted-bg)] text-[var(--pf-inverted-text)]',
        warning: 'border-[var(--pf-border-hover)] bg-[var(--pf-bg-secondary)] text-[var(--pf-text-heading)]',
        error: 'border-[var(--pf-text-heading)] bg-[var(--pf-bg-elevated)] text-[var(--pf-text-heading)]',
        info: 'border-[var(--pf-border-medium)] bg-[var(--pf-bg-subtle)] text-[var(--pf-text-secondary)]',
      },
    },
    defaultVariants: {
      variant: 'neutral',
    },
  }
);

export interface BadgeProps
  extends React.HTMLAttributes<HTMLSpanElement>,
    VariantProps<typeof badgeVariants> {}

export const Badge: React.FC<BadgeProps> = ({ className, variant, ...props }) => {
  return <span className={cn(badgeVariants({ variant }), className)} {...props} />;
};
