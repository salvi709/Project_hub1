import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'motion/react';
import { CheckSquare, ChevronRight, FileText, FolderKanban, History } from 'lucide-react';
import { useWorkspace } from '../../features/workspace/WorkspaceContext';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../ui/Card';
import { EmptyState } from '../ui/EmptyState';

export const RecentActivitySection: React.FC = React.memo(() => {
  const { activity } = useWorkspace();
  const [filter, setFilter] = useState<'all' | 'project' | 'task' | 'note'>('all');

  const items = useMemo(() => {
    const base =
      filter === 'all' ? activity : activity.filter((item) => item.category === filter);
    return base.slice(0, 5);
  }, [activity, filter]);

  const getVisual = (category: 'project' | 'task' | 'note') => {
    switch (category) {
      case 'project':
        return {
          icon: <FolderKanban className="h-3.5 w-3.5" />,
          bg: 'var(--pf-bg-secondary)',
          ink: 'var(--pf-text-heading)',
        };
      case 'task':
        return {
          icon: <CheckSquare className="h-3.5 w-3.5" />,
          bg: 'var(--pf-bg-secondary)',
          ink: 'var(--pf-text-heading)',
        };
      case 'note':
        return {
          icon: <FileText className="h-3.5 w-3.5" />,
          bg: 'var(--pf-bg-secondary)',
          ink: 'var(--pf-text-secondary)',
        };
    }
  };

  const getDestination = (category: 'project' | 'task' | 'note') => {
    switch (category) {
      case 'project':
        return '/projects';
      case 'task':
        return '/tasks';
      case 'note':
        return '/notes';
    }
  };

  return (
    <Card className="flex h-full flex-col">
      <CardHeader className="flex-col gap-3 border-b border-[var(--pf-border-default)] pb-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <CardTitle>Recent Activity</CardTitle>
          <CardDescription>Latest updates</CardDescription>
        </div>

        <div className="inline-flex rounded-lg border border-[var(--pf-border-default)] bg-[var(--pf-bg-secondary)] p-0.5">
          {(['all', 'task', 'project', 'note'] as const).map((tab) => {
            const active = filter === tab;
            return (
              <button
                key={tab}
                type="button"
                onClick={() => setFilter(tab)}
                className={`relative rounded-md px-2.5 py-1 text-[11px] font-medium capitalize transition-colors cursor-pointer ${
                  active
                    ? 'text-[var(--pf-text-primary)]'
                    : 'text-[var(--pf-text-secondary)] hover:text-[var(--pf-text-primary)]'
                }`}
              >
                {active && (
                  <motion.span
                    layoutId="activity-filter-pill"
                    transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
                    className="absolute inset-0 rounded-md bg-[var(--pf-bg-elevated)] shadow-[var(--pf-shadow-xs)]"
                  />
                )}
                <span className="relative z-10">{tab}</span>
              </button>
            );
          })}
        </div>
      </CardHeader>

      <CardContent className="flex-1 pt-4">
        {items.length === 0 ? (
          <EmptyState
            icon={<History className="h-5 w-5" />}
            title="No activity yet."
            description="Updates will appear here."
          />
        ) : (
          <div className="space-y-1.5">
            {items.map((item) => {
              const v = getVisual(item.category);
              return (
                <Link
                  key={item.id}
                  to={getDestination(item.category)}
                  className="group flex items-start gap-3 rounded-xl px-2.5 py-2 transition-colors hover:bg-[var(--ph-bg-subtle)]"
                >
                  <div
                    className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg"
                    style={{ backgroundColor: v.bg, color: v.ink }}
                  >
                    {v.icon}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-[13px] leading-relaxed text-[var(--pf-text-secondary)]">
                      <span className="font-semibold text-[var(--pf-text-primary)]">
                        {item.actor}
                      </span>{' '}
                      {item.action}{' '}
                      <span className="font-semibold text-[var(--pf-text-primary)] group-hover:text-[var(--pf-primary-hover)] transition-colors">
                        {item.target}
                      </span>
                    </p>
                    <p className="mt-0.5 text-xs text-[var(--pf-text-muted)]">
                      {item.context} · {item.timestamp}
                    </p>
                  </div>
                  <ChevronRight className="mt-2 h-3.5 w-3.5 shrink-0 text-[var(--pf-text-muted)] opacity-0 transition-opacity group-hover:opacity-100" />
                </Link>
              );
            })}
          </div>
        )}
      </CardContent>
    </Card>
  );
});
RecentActivitySection.displayName = 'RecentActivitySection';
