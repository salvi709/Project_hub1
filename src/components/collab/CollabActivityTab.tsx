import React, { useMemo, useState } from 'react';
import {
  Activity,
  CalendarClock,
  CheckCircle2,
  Edit3,
  FileUp,
  MessageSquare,
  PlusCircle,
  Search,
  ShieldCheck,
  UserPlus,
  Users,
} from 'lucide-react';
import type { CollabActivityType, CollabWorkspaceData } from '../../features/collab/types';
import { Input } from '../ui/Input';
import { Select } from '../ui/Select';
import { CollabAvatar } from './CollabAvatar';

interface CollabActivityTabProps {
  data: CollabWorkspaceData;
}

const ACTIVITY_META: Record<
  CollabActivityType,
  {
    label: string;
    bg: string;
    ink: string;
    Icon: React.ComponentType<{ className?: string }>;
  }
> = {
  member_joined: { label: 'Member Joined', bg: '#F5F5F5', ink: '#262626', Icon: UserPlus },
  role_changed: { label: 'Role Changed', bg: '#F5F5F5', ink: '#111111', Icon: ShieldCheck },
  task_created: { label: 'Task Created', bg: '#F5F5F5', ink: '#262626', Icon: PlusCircle },
  task_assigned: { label: 'Task Assigned', bg: '#F5F5F5', ink: '#262626', Icon: Users },
  task_completed: { label: 'Task Completed', bg: '#F5F5F5', ink: '#111111', Icon: CheckCircle2 },
  deadline_updated: { label: 'Deadline Updated', bg: '#F5F5F5', ink: '#404040', Icon: CalendarClock },
  file_uploaded: { label: 'File Uploaded', bg: '#F5F5F5', ink: '#111111', Icon: FileUp },
  discussion_posted: { label: 'Discussion', bg: '#F5F5F5', ink: '#262626', Icon: MessageSquare },
  project_updated: { label: 'Project Updated', bg: '#F5F5F5', ink: '#404040', Icon: Edit3 },
};

const FILTER_OPTIONS: { value: 'all' | CollabActivityType; label: string }[] = [
  { value: 'all', label: 'All events' },
  { value: 'member_joined', label: 'Member joined' },
  { value: 'role_changed', label: 'Role changed' },
  { value: 'task_created', label: 'Task created' },
  { value: 'task_assigned', label: 'Task assigned' },
  { value: 'task_completed', label: 'Task completed' },
  { value: 'deadline_updated', label: 'Deadline updated' },
  { value: 'file_uploaded', label: 'File uploaded' },
  { value: 'discussion_posted', label: 'Discussion posted' },
  { value: 'project_updated', label: 'Project updated' },
];

export const CollabActivityTab: React.FC<CollabActivityTabProps> = ({ data }) => {
  const [typeFilter, setTypeFilter] = useState<'all' | CollabActivityType>('all');
  const [search, setSearch] = useState('');

  const membersById = useMemo(
    () => new Map(data.members.map((m) => [m.id, m])),
    [data.members]
  );

  const filteredEvents = useMemo(() => {
    const q = search.trim().toLowerCase();
    return data.activity.filter((ev) => {
      if (typeFilter !== 'all' && ev.type !== typeFilter) return false;
      if (q) {
        return (
          ev.actorName.toLowerCase().includes(q) ||
          ev.summary.toLowerCase().includes(q) ||
          ev.target.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [data.activity, typeFilter, search]);

  return (
    <div className="space-y-4">
      {/* Toolbar */}
      <div className="flex flex-col gap-3 rounded-xl border border-[var(--pf-border-default)] bg-[var(--pf-bg-elevated)] p-3 shadow-[var(--pf-shadow-sm)] sm:flex-row sm:items-center sm:justify-between">
        <div className="relative flex-1 max-w-md">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[var(--pf-text-muted)]" />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search team activity, members, or items..."
            className="h-9 pl-8 text-xs"
          />
        </div>

        <div className="flex items-center gap-2">
          <Select
            aria-label="Filter activity by event type"
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value as 'all' | CollabActivityType)}
            className="h-9 w-44 text-xs"
          >
            {FILTER_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </Select>
          <span className="shrink-0 font-mono text-[11px] text-[var(--pf-text-muted)] tabular-nums">
            {filteredEvents.length} events
          </span>
        </div>
      </div>

      {/* Quick Filter Pills */}
      <div className="flex flex-wrap gap-1.5">
        {FILTER_OPTIONS.slice(0, 6).map((opt) => {
          const active = typeFilter === opt.value;
          return (
            <button
              key={opt.value}
              type="button"
              onClick={() => setTypeFilter(opt.value)}
              className={`rounded-lg border px-2.5 py-1 text-[11px] font-medium transition-colors cursor-pointer ${
                active
                  ? 'border-[var(--pf-primary)] bg-[var(--pf-bg-selected)] text-[var(--pf-text-primary)]'
                  : 'border-[var(--pf-border-default)] bg-[var(--pf-bg-elevated)] text-[var(--pf-text-secondary)] hover:border-[var(--pf-border-hover)] hover:text-[var(--pf-text-primary)]'
              }`}
            >
              {opt.label}
            </button>
          );
        })}
      </div>

      {/* Timeline */}
      <div className="rounded-2xl border border-[var(--pf-border-default)] bg-[var(--pf-bg-elevated)] p-5 shadow-[var(--pf-shadow-sm)]">
        {filteredEvents.length === 0 ? (
          <div className="py-12 text-center">
            <Activity className="mx-auto h-7 w-7 text-[var(--pf-text-muted)]" />
            <p className="mt-2 font-display text-sm font-semibold text-[var(--pf-text-primary)]">
              No matching activity
            </p>
            <p className="mt-1 text-xs text-[var(--pf-text-secondary)]">
              Try clearing your filter or take an action inside this workspace to log new events.
            </p>
          </div>
        ) : (
          <ol className="divide-y divide-[var(--pf-border-default)]">
            {filteredEvents.map((ev) => {
              const meta = ACTIVITY_META[ev.type] ?? ACTIVITY_META.project_updated;
              const Icon = meta.Icon;
              const actor = membersById.get(ev.actorId);

              return (
                <li
                  key={ev.id}
                  className="flex flex-col gap-3 py-3.5 first:pt-0 last:pb-0 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="flex min-w-0 items-start gap-3">
                    {actor ? (
                      <CollabAvatar member={actor} size="sm" />
                    ) : (
                      <span
                        className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full"
                        style={{ backgroundColor: meta.bg, color: meta.ink }}
                      >
                        <Icon className="h-4 w-4" />
                      </span>
                    )}

                    <div className="min-w-0">
                      <p className="text-xs leading-relaxed text-[var(--pf-text-secondary)]">
                        <span className="font-semibold text-[var(--pf-text-primary)]">
                          {ev.actorName}
                        </span>{' '}
                        {ev.summary}{' '}
                        <span className="font-semibold text-[var(--pf-text-primary)]">
                          {ev.target}
                        </span>
                      </p>
                      <p className="mt-0.5 text-[11px] text-[var(--pf-text-muted)]">
                        {ev.timestamp}
                      </p>
                    </div>
                  </div>

                  <span
                    className="inline-flex shrink-0 items-center gap-1.5 self-start rounded-md px-2.5 py-1 text-[10px] font-semibold sm:self-center"
                    style={{ backgroundColor: meta.bg, color: meta.ink }}
                  >
                    <Icon className="h-3 w-3" />
                    <span>{meta.label}</span>
                  </span>
                </li>
              );
            })}
          </ol>
        )}
      </div>
    </div>
  );
};
