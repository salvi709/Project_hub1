import * as React from 'react';
import { Slot } from '@radix-ui/react-slot';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '../../lib/utils';

const buttonVariants = cva(
  'inline-flex items-center justify-center gap-2 whitespace-nowrap shrink-0 rounded-lg text-sm font-medium transition-all duration-150 active:scale-[0.985] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--pf-state-focus)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--pf-bg-page)] disabled:pointer-events-none disabled:opacity-45 cursor-pointer',
  {
    variants: {
      variant: {
        primary:
          'bg-[var(--pf-button-primary-bg)] text-[var(--pf-button-primary-text)] border border-[var(--pf-button-primary-bg)] hover:bg-[var(--pf-button-primary-hover)] hover:border-[var(--pf-button-primary-hover)] font-semibold shadow-[var(--pf-shadow-xs)] hover:shadow-[var(--pf-shadow-sm)]',
        secondary:
          'bg-[var(--pf-button-secondary-bg)] text-[var(--pf-button-secondary-text)] border border-[var(--pf-border-strong)] hover:border-[var(--pf-border-hover)] hover:bg-[var(--pf-button-secondary-hover)] font-medium shadow-[var(--pf-shadow-xs)]',
        outline:
          'bg-transparent text-[var(--pf-text-primary)] border border-[var(--pf-border-strong)] hover:bg-[var(--pf-bg-hover)] hover:border-[var(--pf-border-hover)] font-medium shadow-[var(--pf-shadow-xs)]',
        ghost:
          'bg-transparent text-[var(--pf-text-secondary)] hover:text-[var(--pf-text-primary)] hover:bg-[var(--pf-button-ghost-hover)] font-medium',
        subtle:
          'bg-[var(--pf-bg-secondary)] text-[var(--pf-text-primary)] border border-[var(--pf-border-default)] hover:bg-[var(--pf-bg-active)] hover:border-[var(--pf-border-medium)] font-semibold',
        destructive:
          'bg-[var(--pf-bg-elevated)] text-[var(--pf-text-heading)] border border-[var(--pf-text-heading)] hover:bg-[var(--pf-inverted-bg)] hover:text-[var(--pf-inverted-text)] font-semibold shadow-[var(--pf-shadow-xs)]',
      },
      size: {
        sm: 'h-8.5 px-3 text-[13px]',
        md: 'h-10 px-4 py-2 text-sm',
        lg: 'h-11 px-5 text-sm',
        icon: 'h-9 w-9 p-0',
      },
    },
    defaultVariants: {
      variant: 'primary',
      size: 'md',
    },
  }
);

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {
  asChild?: boolean;
}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, asChild = false, ...props }, ref) => {
    const Comp = asChild ? Slot : 'button';
    return (
      <Comp
        ref={ref}
        className={cn(buttonVariants({ variant, size, className }))}
        {...props}
      />
    );
  }
);
Button.displayName = 'Button';
