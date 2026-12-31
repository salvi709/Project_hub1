import * as React from 'react';
import { cn } from '../../lib/utils';

export const Separator: React.FC<{
  className?: string;
  orientation?: 'horizontal' | 'vertical';
}> = ({ className, orientation = 'horizontal' }) => (
  <div
    role="separator"
    aria-orientation={orientation}
    className={cn(
      'shrink-0 bg-[var(--pf-border-default)]',
      orientation === 'horizontal' ? 'h-px w-full' : 'h-full w-px',
      className
    )}
  />
);
