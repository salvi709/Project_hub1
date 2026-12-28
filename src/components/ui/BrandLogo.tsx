import React from 'react';
import { cn } from '../../lib/utils';

interface BrandLogoProps {
  collapsed?: boolean;
  className?: string;
}

export const BrandLogo: React.FC<BrandLogoProps> = ({ collapsed = false, className }) => {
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
        <rect width="64" height="64" rx="16" fill="#9272E8" />
        <rect x="14" y="16" width="36" height="9" rx="4.5" fill="#FFFFFF" />
        <rect x="14" y="29" width="26" height="8" rx="4" fill="#EEE8FF" />
        <rect x="14" y="41" width="16" height="8" rx="4" fill="#FFFFFF" fillOpacity="0.92" />
        <circle cx="43.5" cy="41.5" r="6.5" fill="#DDF5E9" />
      </svg>
      {!collapsed && (
        <span className="font-display text-[16px] font-bold tracking-tight text-[var(--ph-text-primary)] whitespace-nowrap shrink-0">
          ProjectFlow
        </span>
      )}
    </div>
  );
};
