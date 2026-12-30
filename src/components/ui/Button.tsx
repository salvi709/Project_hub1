import * as React from 'react';
import { Slot } from '@radix-ui/react-slot';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '../../lib/utils';

const buttonVariants = cva(
  'inline-flex items-center justify-center gap-2 whitespace-nowrap shrink-0 rounded-lg text-sm font-medium transition-all duration-150 active:scale-[0.985] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ph-accent)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--ph-bg-primary)] disabled:pointer-events-none disabled:opacity-50 cursor-pointer',
  {
    variants: {
      variant: {
        primary:
          'bg-[var(--ph-accent)] text-[var(--ph-accent-foreground)] border border-[var(--ph-accent-hover)] hover:bg-[var(--ph-accent-hover)] active:bg-[var(--ph-accent-active)] font-semibold shadow-[var(--ph-shadow-sm)] hover:shadow-[var(--ph-shadow-md)]',
        secondary:
          'bg-[var(--ph-bg-secondary)] text-[var(--ph-text-primary)] border border-[var(--ph-border-strong)] hover:border-[var(--ph-border-hover)] hover:bg-[var(--ph-bg-hover)] font-medium',
        outline:
          'border border-[var(--ph-border-strong)] bg-[var(--ph-bg-card)] text-[var(--ph-text-primary)] hover:bg-[var(--ph-bg-hover)] hover:border-[var(--ph-accent-border)] font-medium shadow-[0_1px_1px_rgba(37,34,56,0.03)]',
        ghost:
          'bg-transparent text-[var(--ph-text-secondary)] hover:text-[var(--ph-text-primary)] hover:bg-[var(--ph-bg-secondary)] font-medium',
        subtle:
          'bg-[var(--ph-accent-soft)] text-[var(--ph-accent-text)] border border-[var(--ph-accent-border)] hover:bg-[#DDD4FC] font-semibold',
        destructive:
          'bg-[var(--ph-error)] text-white border border-[var(--ph-error-hover)] hover:bg-[var(--ph-error-hover)] font-semibold shadow-[var(--ph-shadow-sm)]',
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
