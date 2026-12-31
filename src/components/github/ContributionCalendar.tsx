import React, { useMemo, useState } from 'react';
import type { PreviewContributionDay } from '../../features/github/mockGitHubData';
import { formatFullDate } from '../../lib/date';

interface ContributionCalendarProps {
  days: PreviewContributionDay[];
  isPreview?: boolean;
}

const LEVEL_COLORS: Record<0 | 1 | 2 | 3 | 4, string> = {
  0: '#F5F5F5',
  1: '#D4D4D4',
  2: '#737373',
  3: '#111111',
  4: '#000000',
};

const WEEKDAY_LABELS = ['', 'Mon', '', 'Wed', '', 'Fri', ''];

export const ContributionCalendar: React.FC<ContributionCalendarProps> = ({
  days,
  isPreview = true,
}) => {
  const [hoveredDay, setHoveredDay] = useState<PreviewContributionDay | null>(null);

  const { weeks, monthHeaders, totalContributions, activeDays, longestStreak } = useMemo(() => {
    const grouped: PreviewContributionDay[][] = [];
    for (let i = 0; i < days.length; i += 7) {
      grouped.push(days.slice(i, i + 7));
    }

    const headers: { label: string; col: number }[] = [];
    let lastMonth = -1;
    grouped.forEach((week, colIndex) => {
      const firstInWeek = week[0];
      if (!firstInWeek) return;
      const month = new Date(`${firstInWeek.date}T12:00:00`).getMonth();
      if (month !== lastMonth) {
        headers.push({
          label: new Date(`${firstInWeek.date}T12:00:00`).toLocaleDateString('en-US', {
            month: 'short',
          }),
          col: colIndex,
        });
        lastMonth = month;
      }
    });

    let total = 0;
    let active = 0;
    let maxStreak = 0;
    let running = 0;
    for (const d of days) {
      total += d.count;
      if (d.count > 0) {
        active += 1;
        running += 1;
        if (running > maxStreak) maxStreak = running;
      } else {
        running = 0;
      }
    }

    return {
      weeks: grouped,
      monthHeaders: headers,
      totalContributions: total,
      activeDays: active,
      longestStreak: maxStreak,
    };
  }, [days]);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-[var(--pf-text-secondary)]">
          <span>
            <strong className="font-mono font-semibold text-[var(--pf-text-primary)] tabular-nums">
              {totalContributions}
            </strong>{' '}
            contributions in the last 6 months
          </span>
          <span aria-hidden="true" className="text-[var(--pf-border-hover)]">
            ·
          </span>
          <span>
            <strong className="font-mono font-semibold text-[var(--pf-text-primary)] tabular-nums">
              {activeDays}
            </strong>{' '}
            active days
          </span>
          <span aria-hidden="true" className="text-[var(--pf-border-hover)]">
            ·
          </span>
          <span>
            Longest streak:{' '}
            <strong className="font-mono font-semibold text-[var(--pf-text-primary)] tabular-nums">
              {longestStreak}d
            </strong>
          </span>
        </div>

        {isPreview && (
          <span className="text-[11px] font-medium text-[var(--pf-text-muted)]">
            Sample preview · connect GitHub for live history
          </span>
        )}
      </div>

      <div className="overflow-x-auto pb-1">
        <div className="inline-flex flex-col gap-1.5 min-w-max">
          {/* Month labels */}
          <div className="flex items-center pl-8">
            <div className="relative h-4" style={{ width: `${weeks.length * 16}px` }}>
              {monthHeaders.map((m) => (
                <span
                  key={`${m.label}-${m.col}`}
                  className="absolute top-0 text-[10px] font-medium text-[var(--pf-text-muted)] whitespace-nowrap"
                  style={{ left: `${m.col * 16}px` }}
                >
                  {m.label}
                </span>
              ))}
            </div>
          </div>

          <div className="flex gap-1.5">
            {/* Weekday labels */}
            <div className="flex w-6 flex-col justify-between py-[1px] text-right text-[10px] font-medium text-[var(--pf-text-muted)]">
              {WEEKDAY_LABELS.map((label, idx) => (
                <span key={idx} className="h-[13px] leading-[13px]">
                  {label}
                </span>
              ))}
            </div>

            {/* Contribution grid */}
            <div
              className="flex gap-[3px]"
              role="img"
              aria-label={`Contribution calendar showing ${totalContributions} contributions across ${activeDays} active days`}
            >
              {weeks.map((week, wIdx) => (
                <div key={wIdx} className="flex flex-col gap-[3px]">
                  {week.map((day) => {
                    const isHovered = hoveredDay?.date === day.date;
                    return (
                      <button
                        key={day.date}
                        type="button"
                        onMouseEnter={() => setHoveredDay(day)}
                        onFocus={() => setHoveredDay(day)}
                        onMouseLeave={() => setHoveredDay(null)}
                        onBlur={() => setHoveredDay(null)}
                        aria-label={`${day.count} contributions on ${formatFullDate(day.date)}`}
                        className="h-[13px] w-[13px] rounded-[3px] transition-transform duration-100 hover:scale-125 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--pf-sidebar-accent-bg)] cursor-pointer"
                        style={{
                          backgroundColor: LEVEL_COLORS[day.level],
                          boxShadow: isHovered ? '0 0 0 1px #000000' : undefined,
                        }}
                      />
                    );
                  })}
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Footer: Hovered Day Details + Legend */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--pf-border-default)] pt-3 text-[11px] text-[var(--pf-text-muted)]">
        <span className="min-h-[16px]">
          {hoveredDay ? (
            <span className="text-[var(--pf-text-primary)]">
              <strong className="font-mono tabular-nums">{hoveredDay.count}</strong>{' '}
              {hoveredDay.count === 1 ? 'contribution' : 'contributions'} on{' '}
              {formatFullDate(hoveredDay.date)}
            </span>
          ) : (
            'Hover or focus any square to inspect daily activity.'
          )}
        </span>

        <div className="flex items-center gap-1.5">
          <span>Less</span>
          {([0, 1, 2, 3, 4] as const).map((lvl) => (
            <span
              key={lvl}
              className="h-[11px] w-[11px] rounded-[3px]"
              style={{ backgroundColor: LEVEL_COLORS[lvl] }}
              aria-hidden="true"
            />
          ))}
          <span>More</span>
        </div>
      </div>
    </div>
  );
};
