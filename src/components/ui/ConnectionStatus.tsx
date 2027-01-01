import React from 'react';
import {
  AlertCircle,
  CheckCircle2,
  CircleDashed,
  Clock,
  Loader2,
} from 'lucide-react';
import { cn } from '../../lib/utils';

export type ConnectionState =
  | 'connected'
  | 'not_connected'
  | 'connecting'
  | 'failed'
  | 'coming_soon';

interface StateConfig {
  label: string;
  bg: string;
  text: string;
  border: string;
  Icon: React.ComponentType<{ className?: string }>;
  spin?: boolean;
}

const CONNECTION_STATE_CONFIG: Record<ConnectionState, StateConfig> = {
  connected: {
    label: 'Connected',
    bg: 'bg-[var(--ph-success-soft)]',
    text: 'text-[var(--ph-success-ink)]',
    border: 'border-[var(--ph-success-border)]',
    Icon: CheckCircle2,
  },
  not_connected: {
    label: 'Not Connected',
    bg: 'bg-[var(--pf-bg-secondary)]',
    text: 'text-[var(--pf-text-secondary)]',
    border: 'border-[var(--pf-border-medium)]',
    Icon: CircleDashed,
  },
  connecting: {
    label: 'Connecting',
    bg: 'bg-[var(--ph-info-soft)]',
    text: 'text-[var(--ph-info-ink)]',
    border: 'border-[var(--ph-info-border)]',
    Icon: Loader2,
    spin: true,
  },
  failed: {
    label: 'Connection Failed',
    bg: 'bg-[var(--ph-error-soft)]',
    text: 'text-[var(--ph-error-ink)]',
    border: 'border-[var(--ph-error-border)]',
    Icon: AlertCircle,
  },
  coming_soon: {
    label: 'Coming Soon',
    bg: 'bg-[var(--pf-bg-selected)]',
    text: 'text-[var(--pf-text-primary)]',
    border: 'border-[var(--ph-lavender-border)]',
    Icon: Clock,
  },
};

export interface ConnectionStatusProps {
  state: ConnectionState;
  label?: string;
  className?: string;
}

/**
 * Reusable indicator for external integration and authentication provider states.
 * Always pairs an explicit icon and text label (never hue alone).
 */
export const ConnectionStatus: React.FC<ConnectionStatusProps> = ({
  state,
  label,
  className,
}) => {
  const cfg = CONNECTION_STATE_CONFIG[state];
  const Icon = cfg.Icon;

  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded-md border px-2 py-0.5 text-[11px] font-medium whitespace-nowrap shrink-0',
        cfg.bg,
        cfg.text,
        cfg.border,
        className
      )}
    >
      <Icon className={cn('h-3 w-3 shrink-0', cfg.spin && 'animate-spin')} />
      <span>{label ?? cfg.label}</span>
    </span>
  );
};

export interface IntegrationCardProps {
  icon: React.ReactNode;
  iconBg?: string;
  title: string;
  subtitle: string;
  description: string;
  state: ConnectionState;
  stateLabel?: string;
  footnote?: string;
  action?: React.ReactNode;
  className?: string;
}

export const IntegrationCard: React.FC<IntegrationCardProps> = ({
  icon,
  iconBg = 'bg-[var(--pf-bg-secondary)]',
  title,
  subtitle,
  description,
  state,
  stateLabel,
  footnote,
  action,
  className,
}) => {
  return (
    <div
      className={cn(
        'flex flex-col gap-4 rounded-xl border border-[var(--pf-border-default)] bg-[var(--pf-bg-elevated)] p-4 transition-colors hover:border-[var(--pf-border-hover)] sm:flex-row sm:items-start sm:justify-between',
        className
      )}
    >
      <div className="flex min-w-0 items-start gap-3.5">
        <div
          className={cn(
            'flex h-10 w-10 shrink-0 items-center justify-center rounded-xl',
            iconBg
          )}
        >
          {icon}
        </div>
        <div className="min-w-0 space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <h4 className="font-display text-sm font-semibold text-[var(--pf-text-primary)]">
              {title}
            </h4>
            <ConnectionStatus state={state} label={stateLabel} />
          </div>
          <p className="text-[11px] font-medium text-[var(--pf-text-muted)]">{subtitle}</p>
          <p className="max-w-xl text-xs leading-relaxed text-[var(--pf-text-secondary)]">
            {description}
          </p>
          {footnote && (
            <p className="pt-0.5 text-[11px] text-[var(--pf-text-muted)]">{footnote}</p>
          )}
        </div>
      </div>

      {action && <div className="flex shrink-0 items-center sm:pt-0.5">{action}</div>}
    </div>
  );
};
