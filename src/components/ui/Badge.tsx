import * as React from 'react';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '../../lib/utils';

const badgeVariants = cva(
  'inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-[11px] font-semibold whitespace-nowrap shrink-0',
  {
    variants: {
      variant: {
        neutral:
          'border-[var(--ph-border)] bg-[var(--ph-bg-secondary)] text-[var(--ph-text-secondary)]',
        accent:
          'border-[var(--ph-lavender-border)] bg-[var(--ph-lavender-soft)] text-[var(--ph-lavender-ink)]',
        peach:
          'border-[var(--ph-peach-border)] bg-[var(--ph-peach-soft)] text-[var(--ph-peach-ink)]',
        mint:
          'border-[var(--ph-mint-border)] bg-[var(--ph-mint-soft)] text-[var(--ph-mint-ink)]',
        sky:
          'border-[var(--ph-sky-border)] bg-[var(--ph-sky-soft)] text-[var(--ph-sky-ink)]',
        success:
          'border-[var(--ph-success-border)] bg-[var(--ph-success-soft)] text-[var(--ph-success-ink)]',
        warning:
          'border-[var(--ph-warning-border)] bg-[var(--ph-warning-soft)] text-[var(--ph-warning-ink)]',
        error:
          'border-[var(--ph-error-border)] bg-[var(--ph-error-soft)] text-[var(--ph-error-ink)]',
        info:
          'border-[var(--ph-info-border)] bg-[var(--ph-info-soft)] text-[var(--ph-info-ink)]',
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
