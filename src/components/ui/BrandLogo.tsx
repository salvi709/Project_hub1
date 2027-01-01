import React from 'react';
import { cn } from '../../lib/utils';

interface BrandLogoProps {
  collapsed?: boolean;
  tone?: 'light' | 'dark';
  className?: string;
}

export const BrandLogo: React.FC<BrandLogoProps> = ({
  collapsed = false,
  tone = 'light',
  className,
}) => {
  const isDarkSurface = tone === 'dark';

  return (
    <div className={cn('flex items-center gap-2.5 select-none', className)}>
      <svg
        width="28"
        height="28"
        viewBox="0 0 64 64"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="shrink-0"
        aria-hidden="true"
      >
        <rect width="64" height="64" rx="16" fill={isDarkSurface ? '#FFFFFF' : '#111111'} />
        <rect
          x="14"
          y="16"
          width="36"
          height="9"
          rx="4.5"
          fill={isDarkSurface ? '#111111' : '#FFFFFF'}
        />
        <rect
          x="14"
          y="29"
          width="26"
          height="8"
          rx="4"
          fill={isDarkSurface ? '#525252' : '#D4D4D4'}
        />
        <rect
          x="14"
          y="41"
          width="16"
          height="8"
          rx="4"
          fill={isDarkSurface ? '#111111' : '#FFFFFF'}
        />
        <circle cx="43.5" cy="41.5" r="6.5" fill={isDarkSurface ? '#737373' : '#A3A3A3'} />
      </svg>
      {!collapsed && (
        <span
          className={cn(
            'font-display text-[16px] font-bold tracking-tight whitespace-nowrap shrink-0',
            isDarkSurface ? 'text-white' : 'text-[var(--pf-text-heading)]'
          )}
        >
          ProjectFlow
        </span>
      )}
    </div>
  );
};
