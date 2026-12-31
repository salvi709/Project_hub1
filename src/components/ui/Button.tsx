import * as React from 'react';
import { Slot } from '@radix-ui/react-slot';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '../../lib/utils';

const buttonVariants = cva(
  'inline-flex items-center justify-center gap-2 whitespace-nowrap shrink-0 rounded-lg text-sm font-medium transition-all duration-[var(--pf-transition-base)] active:scale-[0.985] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--pf-state-focus)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--pf-bg-primary)] disabled:pointer-events-none disabled:opacity-50 cursor-pointer',
  {
    variants: {
      variant: {
        primary:
          'bg-[var(--pf-button-primary-bg)] text-[var(--pf-button-primary-text)] border border-[var(--pf-primary-hover)] hover:bg-[var(--pf-button-primary-hover)] active:bg-[var(--pf-primary-active)] font-semibold shadow-[var(--pf-shadow-sm)] hover:shadow-[var(--pf-shadow-md)]',
        secondary:
          'bg-[var(--pf-button-secondary-bg)] text-[var(--pf-button-secondary-text)] border border-[var(--pf-border-strong)] hover:border-[var(--pf-border-hover)] hover:bg-[var(--pf-button-secondary-hover)] font-medium',
        outline:
          'border border-[var(--pf-border-strong)] bg-[var(--pf-card-bg)] text-[var(--pf-text-primary)] hover:bg-[var(--pf-bg-hover)] hover:border-[var(--pf-border-hover)] font-medium shadow-[var(--pf-shadow-xs)]',
        ghost:
          'bg-transparent text-[var(--pf-text-secondary)] hover:text-[var(--pf-text-primary)] hover:bg-[var(--pf-button-ghost-hover)] font-medium',
        subtle:
          'bg-[var(--pf-bg-secondary)] text-[var(--pf-text-primary)] border border-[var(--pf-border-subtle)] hover:bg-[var(--pf-bg-active)] font-semibold',
        destructive:
          'bg-[var(--pf-status-error)] text-[var(--pf-primary-foreground)] border border-[var(--pf-status-error)] hover:opacity-90 font-semibold shadow-[var(--pf-shadow-sm)]',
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
