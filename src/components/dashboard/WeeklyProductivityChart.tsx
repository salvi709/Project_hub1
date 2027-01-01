import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, BarChart3 } from 'lucide-react';
import { offsetISODate } from '../../lib/date';
import { isTaskDone } from '../../lib/statusMeta';
import { useWorkspace } from '../../features/workspace/WorkspaceContext';
import { Button } from '../ui/Button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../ui/Card';
import { EmptyState } from '../ui/EmptyState';

export const WeeklyProductivityChart: React.FC = React.memo(() => {
  const { tasks } = useWorkspace();
  const [hoveredIndex, setHoveredIndex] = useState<number | null>(null);

  const days = useMemo(() => {
    const buckets: {
      label: string;
      fullLabel: string;
      iso: string;
      completed: number;
      active: number;
    }[] = [];
    for (let offset = -3; offset <= 3; offset++) {
      const iso = offsetISODate(offset);
      const [y, m, d] = iso.split('-').map(Number);
      const date = new Date(y, m - 1, d);
      const label =
        offset === 0
          ? 'Today'
          : date.toLocaleDateString('en-US', { weekday: 'short' });
      const fullLabel = date.toLocaleDateString('en-US', {
        weekday: 'short',
        month: 'short',
        day: 'numeric',
      });

      const matching = tasks.filter((t) => t.dueDate === iso);
      const completed = matching.filter((t) => isTaskDone(t.status)).length;
      const active = matching.filter((t) => !isTaskDone(t.status)).length;
      buckets.push({ label, fullLabel, iso, completed, active });
    }
    return buckets;
  }, [tasks]);

  const maxCount = Math.max(1, ...days.map((d) => d.completed + d.active));
  const totalScheduled = days.reduce((acc, d) => acc + d.completed + d.active, 0);
  const totalCompleted = days.reduce((acc, d) => acc + d.completed, 0);
  const ratio =
    totalScheduled === 0 ? 0 : Math.round((totalCompleted / totalScheduled) * 100);

  return (
    <Card className="flex h-full flex-col justify-between">
      <CardHeader className="border-b border-[var(--pf-border-default)] pb-4">
        <div>
          <CardTitle>Weekly Productivity</CardTitle>
          <CardDescription>
            {totalCompleted} of {totalScheduled} done this week
          </CardDescription>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="hidden sm:flex items-center gap-3 mr-1 text-[11px] font-medium text-[var(--pf-text-secondary)]">
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-xs bg-[var(--cb-donut-1)]" />
              Done
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-xs bg-[var(--cb-donut-3)]" />
              Open
            </span>
          </div>
          <span className="rounded-lg bg-[var(--pf-bg-secondary)] px-2.5 py-1 font-mono text-xs font-semibold text-[var(--pf-text-heading)] tabular-nums">
            {ratio}%
          </span>
          <Button asChild variant="ghost" size="sm" className="group">
            <Link to="/analytics">
              Analytics
              <ArrowRight className="h-3.5 w-3.5 transition-transform duration-150 group-hover:translate-x-0.5" />
            </Link>
          </Button>
        </div>
      </CardHeader>

      <CardContent className="flex flex-1 flex-col justify-end pt-5">
        {tasks.length === 0 ? (
          <EmptyState
            icon={<BarChart3 className="h-5 w-5" />}
            title="No tasks scheduled."
            description="Add due dates to see your weekly pace."
          />
        ) : (
          <div className="relative grid grid-cols-7 gap-2.5 pt-3 sm:gap-3">
            {/* Subtle horizontal reference guides */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-0 top-3 h-36 flex flex-col justify-between py-2"
            >
              <span className="border-t border-dashed border-[var(--pf-border-default)]/80" />
              <span className="border-t border-dashed border-[var(--pf-border-default)]/65" />
              <span className="border-t border-dashed border-[var(--pf-border-default)]/80" />
            </div>

            {days.map((day, index) => {
              const completedHeight = Math.round((day.completed / maxCount) * 116);
              const activeHeight = Math.round((day.active / maxCount) * 116);
              const isHovered = hoveredIndex === index;
              const isToday = day.label === 'Today';

              return (
                <div
                  key={day.iso}
                  tabIndex={0}
                  aria-label={`${day.fullLabel}: ${day.completed} completed, ${day.active} scheduled`}
                  onMouseEnter={() => setHoveredIndex(index)}
                  onMouseLeave={() => setHoveredIndex(null)}
                  onFocus={() => setHoveredIndex(index)}
                  onBlur={() => setHoveredIndex(null)}
                  className="relative z-10 flex flex-col items-center gap-2 rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--pf-primary)]"
                >
                  {isHovered && (
                    <div className="pointer-events-none absolute -top-10 z-20 whitespace-nowrap rounded-lg border border-[var(--pf-border-default)] bg-[var(--pf-bg-elevated)] px-2.5 py-1 font-mono text-[10px] font-medium text-[var(--pf-text-primary)] shadow-[var(--pf-shadow-md)]">
                      {day.fullLabel} · {day.completed} done · {day.active} open
                    </div>
                  )}

                  <div
                    className={`flex h-36 w-full items-end justify-center gap-1.5 rounded-xl px-1.5 pb-2 transition-colors ${
                      isToday
                        ? 'bg-[var(--pf-bg-selected)] ring-1 ring-[var(--ph-lavender-border)]'
                        : 'bg-[var(--ph-bg-subtle)] hover:bg-[var(--pf-bg-secondary)]'
                    }`}
                  >
                    <div
                      className="w-3.5 rounded-sm bg-[var(--cb-donut-1)] transition-all duration-300 ease-out"
                      style={{
                        height: `${day.completed > 0 ? Math.max(14, completedHeight) : 5}px`,
                        opacity: day.completed > 0 ? 1 : 0.2,
                      }}
                    />
                    <div
                      className="w-3.5 rounded-sm bg-[var(--cb-donut-3)] transition-all duration-300 ease-out"
                      style={{
                        height: `${day.active > 0 ? Math.max(14, activeHeight) : 5}px`,
                        opacity: day.active > 0 ? 1 : 0.2,
                      }}
                    />
                  </div>

                  <span
                    className={`text-[11px] font-medium ${
                      isToday
                        ? 'font-bold text-[var(--pf-primary-hover)]'
                        : 'text-[var(--pf-text-secondary)]'
                    }`}
                  >
                    {day.label}
                  </span>
                </div>
              );
            })}
          </div>
        )}
      </CardContent>
    </Card>
  );
});
WeeklyProductivityChart.displayName = 'WeeklyProductivityChart';
