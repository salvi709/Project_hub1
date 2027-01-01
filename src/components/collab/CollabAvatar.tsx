import React from 'react';
import { cn } from '../../lib/utils';
import type { CollabMember, CollabMemberStatus } from '../../features/collab/types';

export function getCollabInitials(name: string): string {
  const clean = name.replace(/\(.*?\)/g, '').trim();
  return (
    clean
      .split(/\s+/)
      .filter(Boolean)
      .map((part) => part[0])
      .join('')
      .slice(0, 2)
      .toUpperCase() || 'PF'
  );
}

const STATUS_DOT_CLASS: Record<CollabMemberStatus, string> = {
  online: 'bg-[var(--pf-inverted-bg)]',
  away: 'bg-[var(--pf-card-bg)] border-[1.5px] border-[var(--pf-inverted-bg)]',
  busy: 'bg-[var(--pf-text-secondary)]',
  offline: 'bg-[var(--pf-text-muted)]',
};

export const STATUS_LABEL: Record<CollabMemberStatus, string> = {
  online: 'Online',
  away: 'Away',
  busy: 'Busy',
  offline: 'Offline',
};

interface CollabAvatarProps {
  member: Pick<CollabMember, 'name' | 'avatarBg' | 'avatarInk' | 'status'>;
  size?: 'xs' | 'sm' | 'md' | 'lg';
  showStatus?: boolean;
  className?: string;
}

const SIZE_CLASSES = {
  xs: 'h-6 w-6 text-[9px]',
  sm: 'h-8 w-8 text-[11px]',
  md: 'h-10 w-10 text-xs',
  lg: 'h-12 w-12 text-sm',
};

const DOT_CLASSES = {
  xs: 'h-2 w-2 ring-1',
  sm: 'h-2.5 w-2.5 ring-2',
  md: 'h-2.5 w-2.5 ring-2',
  lg: 'h-3 w-3 ring-2',
};

export const CollabAvatar: React.FC<CollabAvatarProps> = ({
  member,
  size = 'sm',
  showStatus = false,
  className,
}) => {
  return (
    <span className={cn('relative inline-flex shrink-0', className)}>
      <span
        className={cn(
          'flex items-center justify-center rounded-full font-display font-bold select-none',
          SIZE_CLASSES[size]
        )}
        style={{ backgroundColor: member.avatarBg, color: member.avatarInk }}
        title={member.name}
      >
        {getCollabInitials(member.name)}
      </span>
      {showStatus && (
        <span
          aria-label={STATUS_LABEL[member.status]}
          className={cn(
            'absolute -bottom-0.5 -right-0.5 rounded-full ring-[var(--pf-card-bg)]',
            DOT_CLASSES[size],
            STATUS_DOT_CLASS[member.status]
          )}
        />
      )}
    </span>
  );
};

interface CollabAvatarGroupProps {
  members: CollabMember[];
  max?: number;
  size?: 'xs' | 'sm';
}

export const CollabAvatarGroup: React.FC<CollabAvatarGroupProps> = ({
  members,
  max = 4,
  size = 'xs',
}) => {
  const visible = members.slice(0, max);
  const remaining = members.length - visible.length;

  return (
    <div className="flex items-center -space-x-2">
      {visible.map((m) => (
        <CollabAvatar
          key={m.id}
          member={m}
          size={size}
          className="rounded-full ring-2 ring-[var(--pf-card-bg)]"
        />
      ))}
      {remaining > 0 && (
        <span
          className={cn(
            'flex items-center justify-center rounded-full bg-[var(--pf-bg-selected)] font-mono font-bold text-[var(--pf-text-primary)] ring-2 ring-[var(--pf-card-bg)] tabular-nums',
            size === 'xs' ? 'h-6 min-w-[24px] px-1 text-[9px]' : 'h-8 min-w-[32px] px-1.5 text-[10px]'
          )}
        >
          +{remaining}
        </span>
      )}
    </div>
  );
};
