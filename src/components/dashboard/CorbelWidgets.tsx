import React, { useEffect, useId, useMemo, useRef, useState } from 'react';
import {
  AnimatePresence,
  animate,
  motion,
  useMotionValue,
  useReducedMotion,
  useTransform,
} from 'motion/react';
import { ArrowDownRight, ArrowRight, ArrowUpRight, Info, Minus } from 'lucide-react';
import { cn } from '../../lib/utils';

export const EASE_CORBEL: [number, number, number, number] = [0.16, 1, 0.3, 1];

/* ───────────────────────────────────────────────────────────────────────────
 * Surface & Motion Primitives
 * ─────────────────────────────────────────────────────────────────────────── */

export const DashboardCard: React.FC<
  React.HTMLAttributes<HTMLDivElement> & { delay?: number; noAnimate?: boolean }
> = ({ className, children, delay = 0, noAnimate = false, ...props }) => {
  const prefersReduced = useReducedMotion();
  if (noAnimate || prefersReduced) {
    return (
      <div className={cn('cb-pane p-5', className)} {...props}>
        {children}
      </div>
    );
  }
  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.42, delay, ease: EASE_CORBEL }}
      className={cn('cb-pane p-5', className)}
    >
      {children}
    </motion.div>
  );
};

export const RiseTitle: React.FC<{
  children: React.ReactNode;
  className?: string;
  as?: 'h1' | 'h2' | 'h3';
}> = ({ children, className, as: Tag = 'h1' }) => {
  const prefersReduced = useReducedMotion();
  if (prefersReduced) {
    return <Tag className={className}>{children}</Tag>;
  }
  return (
    <span className="inline-block overflow-hidden align-top">
      <motion.span
        initial={{ y: '100%', opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ duration: 0.5, ease: EASE_CORBEL }}
        className="inline-block"
      >
        <Tag className={className}>{children}</Tag>
      </motion.span>
    </span>
  );
};

export const AnimatedCount: React.FC<{
  value: number;
  suffix?: string;
  prefix?: string;
  decimals?: number;
  className?: string;
}> = ({ value, suffix = '', prefix = '', decimals = 0, className }) => {
  const prefersReduced = useReducedMotion();
  const motionValue = useMotionValue(prefersReduced ? value : 0);
  const rounded = useTransform(motionValue, (latest) =>
    decimals > 0 ? latest.toFixed(decimals) : Math.round(latest).toLocaleString()
  );
  const [display, setDisplay] = useState<string>(
    decimals > 0 ? value.toFixed(decimals) : Math.round(value).toLocaleString()
  );

  useEffect(() => {
    const unsub = rounded.on('change', (v) => setDisplay(v));
    if (prefersReduced) {
      motionValue.set(value);
      setDisplay(decimals > 0 ? value.toFixed(decimals) : Math.round(value).toLocaleString());
      return unsub;
    }
    const controls = animate(motionValue, value, {
      duration: 0.65,
      ease: EASE_CORBEL,
    });
    return () => {
      unsub();
      controls.stop();
    };
  }, [value, decimals, motionValue, rounded, prefersReduced]);

  return (
    <span className={cn('tabular-nums', className)}>
      {prefix}
      {display}
      {suffix}
    </span>
  );
};

/* ───────────────────────────────────────────────────────────────────────────
 * Segmented Control (with sliding monochrome pill + keyboard arrow nav)
 * ─────────────────────────────────────────────────────────────────────────── */

export interface SegmentedOption<T extends string> {
  value: T;
  label: string;
  count?: number;
}

export function SegmentedControl<T extends string>({
  options,
  value,
  onChange,
  layoutId,
  className,
  size = 'md',
  ariaLabel,
}: {
  options: SegmentedOption<T>[];
  value: T;
  onChange: (next: T) => void;
  layoutId?: string;
  className?: string;
  size?: 'sm' | 'md';
  ariaLabel?: string;
}) {
  const generatedId = useId();
  const pillId = layoutId ?? `cb-seg-${generatedId}`;

  const handleKeyDown = (e: React.KeyboardEvent, idx: number) => {
    if (e.key === 'ArrowRight') {
      e.preventDefault();
      onChange(options[(idx + 1) % options.length].value);
    } else if (e.key === 'ArrowLeft') {
      e.preventDefault();
      onChange(options[(idx - 1 + options.length) % options.length].value);
    }
  };

  return (
    <div
      role="tablist"
      aria-label={ariaLabel}
      className={cn(
        'inline-flex items-center gap-0.5 rounded-xl border border-[var(--cb-pane-border)] bg-[var(--cb-seg-bg)] p-1',
        className
      )}
    >
      {options.map((opt, idx) => {
        const active = opt.value === value;
        return (
          <button
            key={opt.value}
            type="button"
            role="tab"
            aria-selected={active}
            tabIndex={active ? 0 : -1}
            onClick={() => onChange(opt.value)}
            onKeyDown={(e) => handleKeyDown(e, idx)}
            className={cn(
              'relative inline-flex items-center gap-1.5 rounded-lg font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--pf-state-focus)]',
              size === 'sm' ? 'px-2.5 py-1 text-[11.5px]' : 'px-3.5 py-1.5 text-xs',
              active
                ? 'text-[var(--cb-seg-pill-fg)]'
                : 'text-[var(--cb-seg-fg)] hover:text-[var(--pf-text-heading)]'
            )}
          >
            {active && (
              <motion.span
                layoutId={pillId}
                transition={{ duration: 0.24, ease: EASE_CORBEL }}
                className="absolute inset-0 rounded-lg bg-[var(--cb-seg-pill)] shadow-[0_1px_3px_rgba(0,0,0,0.12)]"
              />
            )}
            <span className="relative z-10">{opt.label}</span>
            {typeof opt.count === 'number' && (
              <span
                className={cn(
                  'relative z-10 font-mono text-[10.5px] tabular-nums',
                  active ? 'opacity-70' : 'opacity-60'
                )}
              >
                {opt.count}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}

/* ───────────────────────────────────────────────────────────────────────────
 * KPI Tile with 4 contrasting monochrome tones + micro-charts
 * ─────────────────────────────────────────────────────────────────────────── */

export type KpiTone = 'a' | 'b' | 'c' | 'd';
export type KpiChartKind = 'bars' | 'spark' | 'ring' | 'eq';

export interface CorbelKpiTileProps {
  label: string;
  value: number;
  suffix?: string;
  prefix?: string;
  delta?: string;
  trend?: 'up' | 'down' | 'neutral';
  hint?: string;
  actionLabel?: string;
  onAction?: () => void;
  tone: KpiTone;
  chart: KpiChartKind;
  series?: number[];
  ringPct?: number;
  delay?: number;
}

const MiniBars: React.FC<{ series: number[]; fg: string; muted: string }> = ({
  series,
  fg,
  muted,
}) => {
  const safe = series.length > 0 ? series : [2, 4, 3, 5];
  const max = Math.max(...safe, 1);
  return (
    <div className="flex h-12 items-end gap-1.5" aria-hidden="true">
      {safe.map((val, i) => {
        const pct = Math.max(18, Math.round((val / max) * 100));
        const isLast = i === safe.length - 1;
        return (
          <motion.span
            key={i}
            initial={{ scaleY: 0 }}
            animate={{ scaleY: 1 }}
            transition={{ duration: 0.45, delay: 0.1 + i * 0.06, ease: EASE_CORBEL }}
            style={{
              height: `${pct}%`,
              backgroundColor: isLast ? fg : muted,
              opacity: isLast ? 1 : 0.42,
              transformOrigin: 'bottom',
            }}
            className="w-2.5 rounded-t-[3px] rounded-b-[1px]"
          />
        );
      })}
    </div>
  );
};

const MiniSparkline: React.FC<{ series: number[]; fg: string }> = ({ series, fg }) => {
  const safe = series.length >= 2 ? series : [1, 2, 1, 3, 2, 4];
  const max = Math.max(...safe, 1);
  const min = Math.min(...safe, 0);
  const span = Math.max(max - min, 1);
  const w = 78;
  const h = 40;
  const pts = safe.map((v, i) => ({
    x: (i / (safe.length - 1)) * (w - 6) + 3,
    y: h - 5 - ((v - min) / span) * (h - 10),
  }));
  const d = pts.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join(' ');
  const last = pts[pts.length - 1];

  return (
    <svg width={w} height={h} viewBox={`0 0 ${w} ${h}`} className="overflow-visible" aria-hidden="true">
      <motion.path
        d={d}
        fill="none"
        stroke={fg}
        strokeWidth={2}
        strokeLinecap="round"
        strokeLinejoin="round"
        initial={{ pathLength: 0, opacity: 0.3 }}
        animate={{ pathLength: 1, opacity: 1 }}
        transition={{ duration: 0.75, ease: EASE_CORBEL }}
      />
      <motion.circle
        cx={last.x}
        cy={last.y}
        r={3.2}
        fill={fg}
        initial={{ scale: 0 }}
        animate={{ scale: 1 }}
        transition={{ duration: 0.25, delay: 0.6, ease: EASE_CORBEL }}
      />
    </svg>
  );
};

const MiniRing: React.FC<{ pct: number; fg: string; track: string }> = ({ pct, fg, track }) => {
  const clamped = Math.max(0, Math.min(100, pct));
  const r = 19;
  const c = 2 * Math.PI * r;
  const offset = c - (clamped / 100) * c;

  return (
    <svg width={48} height={48} viewBox="0 0 48 48" aria-hidden="true" className="-rotate-90">
      <circle cx={24} cy={24} r={r} fill="none" stroke={track} strokeWidth={4.5} />
      <motion.circle
        cx={24}
        cy={24}
        r={r}
        fill="none"
        stroke={fg}
        strokeWidth={4.5}
        strokeLinecap="round"
        strokeDasharray={c}
        initial={{ strokeDashoffset: c }}
        animate={{ strokeDashoffset: offset }}
        transition={{ duration: 0.75, ease: EASE_CORBEL }}
      />
    </svg>
  );
};

const MiniEqualizer: React.FC<{ series: number[]; fg: string; muted: string }> = ({
  series,
  fg,
  muted,
}) => {
  const safe = series.length >= 3 ? series : [2, 5, 3, 4, 2];
  const max = Math.max(...safe, 1);
  return (
    <div className="flex h-11 items-center gap-1" aria-hidden="true">
      {safe.map((val, i) => {
        const pct = Math.max(20, Math.round((val / max) * 100));
        return (
          <motion.span
            key={i}
            initial={{ scaleY: 0.2 }}
            animate={{ scaleY: 1 }}
            transition={{ duration: 0.42, delay: 0.12 + i * 0.05, ease: EASE_CORBEL }}
            style={{
              height: `${pct}%`,
              backgroundColor: val === max ? fg : muted,
              opacity: val === max ? 1 : 0.45,
            }}
            className="w-1.5 rounded-full"
          />
        );
      })}
    </div>
  );
};

export const CorbelKpiTile: React.FC<CorbelKpiTileProps> = ({
  label,
  value,
  suffix = '',
  prefix = '',
  delta,
  trend = 'neutral',
  hint,
  actionLabel,
  onAction,
  tone,
  chart,
  series = [],
  ringPct = 0,
  delay = 0,
}) => {
  const [showHint, setShowHint] = useState(false);

  const vars = {
    bg: `var(--cb-tile-${tone}-bg)`,
    fg: `var(--cb-tile-${tone}-fg)`,
    muted: `var(--cb-tile-${tone}-muted)`,
    line: `var(--cb-tile-${tone}-line)`,
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.42, delay, ease: EASE_CORBEL }}
      whileHover={{ y: -2 }}
      style={{
        backgroundColor: vars.bg,
        color: vars.fg,
        borderColor: vars.line,
      }}
      className="group relative flex flex-col justify-between rounded-[20px] border p-5 shadow-[var(--cb-pane-shadow)] transition-shadow duration-200 hover:shadow-[var(--pf-card-shadow-hover)]"
    >
      {/* Subtle monochrome gradient texture layer (does not clip info tooltip) */}
      <span
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 rounded-[20px] overflow-hidden"
      >
        <span
          className="absolute inset-0 opacity-60 transition-opacity duration-300 group-hover:opacity-100"
          style={{
            backgroundImage:
              tone === 'a'
                ? 'radial-gradient(120% 80% at 100% 0%, rgba(160,160,160,0.18) 0%, transparent 62%)'
                : 'radial-gradient(120% 80% at 100% 0%, rgba(128,128,128,0.12) 0%, transparent 62%)',
          }}
        />
        <span
          className="absolute inset-0 opacity-[0.055]"
          style={{
            backgroundImage: 'radial-gradient(circle at 1px 1px, currentColor 0.75px, transparent 0)',
            backgroundSize: '20px 20px',
          }}
        />
      </span>
      {/* Top Row: Label + Info Hint */}
      <div className="flex items-center justify-between gap-2">
        <span
          style={{ color: vars.muted }}
          className="text-[12.5px] font-medium tracking-[-0.005em] truncate"
        >
          {label}
        </span>
        {hint && (
          <div className="relative shrink-0">
            <button
              type="button"
              aria-label={`Info: ${label}`}
              onMouseEnter={() => setShowHint(true)}
              onMouseLeave={() => setShowHint(false)}
              onFocus={() => setShowHint(true)}
              onBlur={() => setShowHint(false)}
              style={{ color: vars.muted }}
              className="flex h-6 w-6 items-center justify-center rounded-full opacity-75 hover:opacity-100 transition-opacity cursor-pointer"
            >
              <Info className="h-3.5 w-3.5" />
            </button>
            <AnimatePresence>
              {showHint && (
                <motion.div
                  initial={{ opacity: 0, y: 4, scale: 0.96 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: 2, scale: 0.97 }}
                  transition={{ duration: 0.14 }}
                  className="pointer-events-none absolute right-0 top-7 z-30 w-48 rounded-lg border border-[var(--cb-tooltip-border)] bg-[var(--cb-tooltip-bg)] px-2.5 py-1.5 text-[11px] leading-snug text-[var(--cb-tooltip-fg)] shadow-lg"
                >
                  {hint}
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        )}
      </div>

      {/* Main Value + Micro-chart */}
      <div className="mt-4 flex items-end justify-between gap-3">
        <div className="min-w-0">
          <div className="font-display text-[32px] font-bold leading-none tracking-[-0.03em]">
            <AnimatedCount value={value} prefix={prefix} suffix={suffix} />
          </div>
          {delta && (
            <div
              style={{ color: vars.muted }}
              className="mt-2 inline-flex items-center gap-1 text-[11.5px] font-medium tabular-nums"
            >
              {trend === 'up' ? (
                <ArrowUpRight className="h-3.5 w-3.5 shrink-0" style={{ color: vars.fg }} />
              ) : trend === 'down' ? (
                <ArrowDownRight className="h-3.5 w-3.5 shrink-0" style={{ color: vars.fg }} />
              ) : (
                <Minus className="h-3 w-3 shrink-0" />
              )}
              <span>{delta}</span>
            </div>
          )}
        </div>

        <div className="shrink-0">
          {chart === 'bars' && <MiniBars series={series} fg={vars.fg} muted={vars.muted} />}
          {chart === 'spark' && <MiniSparkline series={series} fg={vars.fg} />}
          {chart === 'ring' && (
            <MiniRing pct={ringPct} fg={vars.fg} track={vars.line} />
          )}
          {chart === 'eq' && <MiniEqualizer series={series} fg={vars.fg} muted={vars.muted} />}
        </div>
      </div>

      {/* Optional Dashed Footer Action */}
      {actionLabel && onAction && (
        <button
          type="button"
          onClick={onAction}
          style={{ borderColor: vars.line, color: vars.fg }}
          className="group mt-4 flex w-full items-center justify-between border-t border-dashed pt-3 text-[12px] font-semibold opacity-85 transition-opacity hover:opacity-100 cursor-pointer"
        >
          <span>{actionLabel}</span>
          <ArrowRight className="h-3.5 w-3.5 transition-transform duration-150 group-hover:translate-x-0.5" />
        </button>
      )}
    </motion.div>
  );
};

/* ───────────────────────────────────────────────────────────────────────────
 * Animated Radial Health / Momentum Gauge Card (31 ticks + arc + knob)
 * ─────────────────────────────────────────────────────────────────────────── */

export const HealthGauge: React.FC<{
  title: string;
  score: number;
  statusLabel: string;
  summary: string;
  stats?: { label: string; value: string }[];
  actionLabel?: string;
  onAction?: () => void;
  delay?: number;
}> = ({ title, score, statusLabel, summary, stats = [], actionLabel, onAction, delay = 0.08 }) => {
  const clamped = Math.max(0, Math.min(100, Math.round(score)));
  const tickCount = 31;
  const cx = 120;
  const cy = 118;
  const startAngle = -205;
  const endAngle = 25;
  const sweep = endAngle - startAngle; // 230 deg
  const arcRadius = 82;
  const tickInner = 94;
  const tickOuter = 104;

  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const polar = (r: number, deg: number) => ({
    x: cx + r * Math.cos(toRad(deg)),
    y: cy + r * Math.sin(toRad(deg)),
  });

  const arcStart = polar(arcRadius, startAngle);
  const arcEndFull = polar(arcRadius, endAngle);
  const fullArcD = `M ${arcStart.x} ${arcStart.y} A ${arcRadius} ${arcRadius} 0 1 1 ${arcEndFull.x} ${arcEndFull.y}`;

  const activeAngle = startAngle + (clamped / 100) * sweep;
  const knobPos = polar(arcRadius, activeAngle);
  const activeTicks = Math.round((clamped / 100) * tickCount);

  return (
    <motion.div
      initial={{ opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.46, delay, ease: EASE_CORBEL }}
      style={{
        background: 'linear-gradient(160deg, var(--cb-gauge-bg) 0%, var(--cb-gauge-bg-2) 100%)',
        color: 'var(--cb-gauge-fg)',
        borderColor: 'var(--cb-gauge-track)',
      }}
      className="relative flex h-full flex-col justify-between overflow-hidden rounded-[20px] border p-5 shadow-[var(--cb-pane-shadow)]"
    >
      {/* Subtle breathing ambient glow texture */}
      <span
        aria-hidden="true"
        className="pf-texture-breathe pointer-events-none absolute -right-12 -top-12 h-44 w-44 rounded-full"
        style={{
          background: 'radial-gradient(circle, rgba(255,255,255,0.12) 0%, transparent 70%)',
        }}
      />
      <div className="relative z-10 flex items-start justify-between gap-3">
        <div>
          <h3 className="font-display text-[15px] font-semibold tracking-tight text-white">
            {title}
          </h3>
          <p className="mt-0.5 text-xs" style={{ color: 'var(--cb-gauge-muted)' }}>
            {statusLabel}
          </p>
        </div>
        <span
          style={{
            color: 'var(--cb-gauge-fg)',
            borderColor: 'var(--cb-gauge-track)',
          }}
          className="rounded-md border px-2 py-0.5 font-mono text-[11px] font-semibold tabular-nums"
        >
          {clamped}/100
        </span>
      </div>

      {/* Radial Gauge SVG */}
      <div className="relative mx-auto my-2 flex w-full max-w-[248px] flex-col items-center">
        <svg viewBox="0 0 240 162" className="w-full overflow-visible" role="img" aria-label={`${title}: ${clamped} out of 100`}>
          {/* Tick ring */}
          {Array.from({ length: tickCount }).map((_, i) => {
            const angle = startAngle + (i / (tickCount - 1)) * sweep;
            const p1 = polar(tickInner, angle);
            const p2 = polar(tickOuter, angle);
            const on = i < activeTicks;
            return (
              <motion.line
                key={i}
                x1={p1.x}
                y1={p1.y}
                x2={p2.x}
                y2={p2.y}
                stroke={on ? 'var(--cb-gauge-tick-on)' : 'var(--cb-gauge-tick)'}
                strokeWidth={on ? 2.2 : 1.4}
                strokeLinecap="round"
                initial={{ opacity: 0.25 }}
                animate={{ opacity: on ? 1 : 0.45 }}
                transition={{ duration: 0.25, delay: on ? 0.08 + i * 0.015 : 0 }}
              />
            );
          })}

          {/* Track arc */}
          <path
            d={fullArcD}
            fill="none"
            stroke="var(--cb-gauge-track)"
            strokeWidth={7}
            strokeLinecap="round"
          />

          {/* Active arc */}
          <motion.path
            d={fullArcD}
            fill="none"
            stroke="var(--cb-gauge-arc)"
            strokeWidth={7}
            strokeLinecap="round"
            initial={{ pathLength: 0 }}
            animate={{ pathLength: clamped / 100 }}
            transition={{ duration: 0.85, ease: EASE_CORBEL }}
          />

          {/* Knob indicator */}
          <motion.circle
            cx={knobPos.x}
            cy={knobPos.y}
            r={6}
            fill="#FFFFFF"
            stroke="#111111"
            strokeWidth={2.5}
            initial={{ scale: 0, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ duration: 0.28, delay: 0.65, ease: EASE_CORBEL }}
          />
        </svg>

        {/* Score center */}
        <div className="pointer-events-none -mt-[78px] text-center">
          <div className="font-display text-[42px] font-bold leading-none tracking-[-0.04em] text-white">
            <AnimatedCount value={clamped} />
          </div>
          <p className="mt-1 text-[11px] font-medium" style={{ color: 'var(--cb-gauge-muted)' }}>
            momentum index
          </p>
        </div>
      </div>

      {/* Bottom Summary & Stats */}
      <div className="mt-6 space-y-3">
        <p className="text-xs leading-relaxed" style={{ color: 'var(--cb-gauge-muted)' }}>
          {summary}
        </p>

        {stats.length > 0 && (
          <div
            className="grid grid-cols-2 gap-3 border-t border-dashed pt-3"
            style={{ borderColor: 'var(--cb-gauge-track)' }}
          >
            {stats.map((s) => (
              <div key={s.label}>
                <div className="font-display text-base font-bold text-white tabular-nums">
                  {s.value}
                </div>
                <div className="text-[11px]" style={{ color: 'var(--cb-gauge-muted)' }}>
                  {s.label}
                </div>
              </div>
            ))}
          </div>
        )}

        {actionLabel && onAction && (
          <button
            type="button"
            onClick={onAction}
            className="group mt-1 inline-flex w-full items-center justify-between rounded-xl border border-[#333333] bg-white px-3.5 py-2 text-xs font-semibold text-[#0A0A0A] transition-colors hover:bg-[#E5E5E5] cursor-pointer"
          >
            <span>{actionLabel}</span>
            <ArrowRight className="h-3.5 w-3.5 transition-transform duration-150 group-hover:translate-x-0.5" />
          </button>
        )}
      </div>
    </motion.div>
  );
};

/* ───────────────────────────────────────────────────────────────────────────
 * Hatched Bar Chart with Gliding Solid Lens & Floating Tooltip
 * ─────────────────────────────────────────────────────────────────────────── */

export interface BarDatum {
  key: string;
  label: string;
  value: number;
  detail?: string;
}

export const HatchedBarChart: React.FC<{
  title: string;
  subtitle?: string;
  data: BarDatum[];
  unit?: string;
  headerRight?: React.ReactNode;
  emptyText?: string;
  delay?: number;
}> = ({ title, subtitle, data, unit = 'tasks', headerRight, emptyText = 'No activity recorded yet.', delay = 0.1 }) => {
  const [activeIdx, setActiveIdx] = useState<number>(() => {
    if (data.length === 0) return 0;
    let best = 0;
    data.forEach((d, i) => {
      if (d.value >= data[best].value) best = i;
    });
    return best;
  });
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (data.length === 0) return;
    if (activeIdx >= data.length) {
      setActiveIdx(data.length - 1);
    }
  }, [data.length, activeIdx]);

  const maxVal = useMemo(() => Math.max(...data.map((d) => d.value), 1), [data]);
  const avgVal = useMemo(() => {
    if (data.length === 0) return 0;
    return data.reduce((acc, d) => acc + d.value, 0) / data.length;
  }, [data]);
  const avgPct = Math.min(92, Math.max(8, (avgVal / maxVal) * 100));
  const active = data[activeIdx];

  return (
    <DashboardCard delay={delay} className="flex h-full flex-col justify-between">
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h3 className="font-display text-[15px] font-semibold tracking-tight text-[var(--pf-text-heading)]">
            {title}
          </h3>
          {subtitle && (
            <p className="mt-0.5 text-xs text-[var(--pf-text-muted)]">{subtitle}</p>
          )}
        </div>
        {headerRight && <div className="shrink-0">{headerRight}</div>}
      </div>

      {/* Chart Area */}
      {data.length === 0 ? (
        <div className="flex h-56 items-center justify-center rounded-xl border border-dashed border-[var(--cb-pane-border)] text-xs text-[var(--pf-text-muted)]">
          {emptyText}
        </div>
      ) : (
        <div ref={containerRef} className="relative mt-6 pt-12">
          {/* Active Floating Readout Header (keeps layout crisp without clipping!) */}
          {active && (
            <div className="absolute left-0 right-0 top-0 flex items-center justify-between gap-2">
              <div className="inline-flex items-center gap-2 rounded-lg border border-[var(--cb-tooltip-border)] bg-[var(--cb-tooltip-bg)] px-2.5 py-1 text-xs text-[var(--cb-tooltip-fg)] shadow-sm">
                <span className="font-semibold">{active.label}</span>
                <span className="opacity-50">·</span>
                <span className="font-mono font-bold tabular-nums">
                  {active.value} {unit}
                </span>
                {active.detail && (
                  <>
                    <span className="hidden sm:inline opacity-50">·</span>
                    <span className="hidden sm:inline text-[11px]" style={{ color: 'var(--cb-tooltip-muted)' }}>
                      {active.detail}
                    </span>
                  </>
                )}
              </div>
              <span className="font-mono text-[11px] text-[var(--pf-text-muted)] tabular-nums">
                avg {avgVal.toFixed(1)}
              </span>
            </div>
          )}

          {/* Plot */}
          <div className="relative h-52 w-full">
            {/* Subtle horizontal gridlines */}
            {[25, 50, 75, 100].map((pct) => (
              <div
                key={pct}
                aria-hidden="true"
                style={{ bottom: `${pct}%` }}
                className="pointer-events-none absolute inset-x-0 border-t border-[var(--cb-chart-grid)]/70"
              />
            ))}

            {/* Dashed Average Reference Line */}
            <div
              aria-hidden="true"
              style={{ bottom: `${avgPct}%` }}
              className="pointer-events-none absolute inset-x-0 z-10 border-t border-dashed border-[var(--cb-avg-line)]"
            />

            {/* Hatched Columns */}
            <div className="relative z-20 flex h-full items-end justify-between gap-2 sm:gap-3">
              {data.map((item, idx) => {
                const heightPct = item.value === 0 ? 6 : Math.max(10, (item.value / maxVal) * 100);
                const isActive = idx === activeIdx;
                return (
                  <button
                    key={item.key}
                    type="button"
                    onMouseEnter={() => setActiveIdx(idx)}
                    onFocus={() => setActiveIdx(idx)}
                    onClick={() => setActiveIdx(idx)}
                    aria-label={`${item.label}: ${item.value} ${unit}`}
                    className="group relative flex h-full flex-1 flex-col items-center justify-end cursor-pointer focus-visible:outline-none"
                  >
                    <motion.div
                      initial={{ scaleY: 0 }}
                      animate={{ scaleY: 1 }}
                      transition={{
                        duration: 0.5,
                        delay: 0.08 + idx * 0.035,
                        ease: EASE_CORBEL,
                      }}
                      style={{ height: `${heightPct}%`, transformOrigin: 'bottom' }}
                      className={cn(
                        'relative w-full max-w-[46px] overflow-hidden rounded-t-[10px] rounded-b-[4px] border transition-all duration-200',
                        isActive
                          ? 'cb-lens border-transparent shadow-md'
                          : 'cb-hatch border-[var(--cb-pane-border)] hover:border-[var(--pf-border-hover)]'
                      )}
                    >
                      {isActive && (
                        <motion.span
                          layoutId={`lens-${title.replace(/\s+/g, '-')}`}
                          transition={{ duration: 0.28, ease: EASE_CORBEL }}
                          className="absolute inset-0 cb-lens"
                        />
                      )}
                    </motion.div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* X-Axis Labels */}
          <div className="mt-2.5 flex items-center justify-between gap-2 sm:gap-3 border-t border-[var(--cb-chart-grid)] pt-2">
            {data.map((item, idx) => {
              const isActive = idx === activeIdx;
              return (
                <button
                  key={item.key}
                  type="button"
                  onClick={() => setActiveIdx(idx)}
                  className={cn(
                    'flex-1 truncate text-center text-[11px] transition-colors cursor-pointer tabular-nums',
                    isActive
                      ? 'font-bold text-[var(--pf-text-heading)]'
                      : 'font-medium text-[var(--pf-text-muted)] hover:text-[var(--pf-text-primary)]'
                  )}
                >
                  {item.label}
                </button>
              );
            })}
          </div>
        </div>
      )}
    </DashboardCard>
  );
};

/* ───────────────────────────────────────────────────────────────────────────
 * Activity Heatmap (4 rows × 7 days, 5-step strict monochrome ramp)
 * ─────────────────────────────────────────────────────────────────────────── */

export interface HeatmapRow {
  label: string;
  values: number[];
}

export const ActivityHeatmap: React.FC<{
  title: string;
  subtitle?: string;
  cols: string[];
  rows: HeatmapRow[];
  unit?: string;
  delay?: number;
}> = ({ title, subtitle, cols, rows, unit = 'items', delay = 0.14 }) => {
  const [hovered, setHovered] = useState<{ r: number; c: number; val: number } | null>(null);

  const maxVal = useMemo(() => {
    let m = 1;
    rows.forEach((row) => row.values.forEach((v) => {
      if (v > m) m = v;
    }));
    return m;
  }, [rows]);

  const levelFor = (val: number): number => {
    if (val <= 0) return 0;
    const ratio = val / maxVal;
    if (ratio <= 0.25) return 1;
    if (ratio <= 0.5) return 2;
    if (ratio <= 0.78) return 3;
    return 4;
  };

  return (
    <DashboardCard delay={delay} className="flex h-full flex-col justify-between">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h3 className="font-display text-[15px] font-semibold tracking-tight text-[var(--pf-text-heading)]">
            {title}
          </h3>
          {subtitle && (
            <p className="mt-0.5 text-xs text-[var(--pf-text-muted)]">{subtitle}</p>
          )}
        </div>

        {/* Intensity Legend */}
        <div className="flex items-center gap-1.5 text-[11px] text-[var(--pf-text-muted)]">
          <span>Low</span>
          {[0, 1, 2, 3, 4].map((lvl) => (
            <span
              key={lvl}
              style={{ backgroundColor: `var(--cb-heat-${lvl})` }}
              className="h-2.5 w-2.5 rounded-[3px] border border-[var(--cb-pane-border)]/60"
            />
          ))}
          <span>High</span>
        </div>
      </div>

      {/* Matrix */}
      <div className="mt-5 overflow-x-auto pb-1">
        <div className="min-w-[360px]">
          <div className="grid gap-1.5" style={{ gridTemplateColumns: `88px repeat(${cols.length}, minmax(0, 1fr))` }}>
            <div />
            {cols.map((col) => (
              <div
                key={col}
                className="text-center text-[11px] font-medium text-[var(--pf-text-muted)]"
              >
                {col}
              </div>
            ))}

            {rows.map((row, rIdx) => (
              <React.Fragment key={row.label}>
                <div className="flex items-center pr-2 text-xs font-medium text-[var(--pf-text-secondary)] truncate">
                  {row.label}
                </div>
                {cols.map((col, cIdx) => {
                  const val = row.values[cIdx] ?? 0;
                  const lvl = levelFor(val);
                  const isHovered = hovered?.r === rIdx && hovered?.c === cIdx;
                  return (
                    <motion.button
                      key={`${row.label}-${col}`}
                      type="button"
                      onMouseEnter={() => setHovered({ r: rIdx, c: cIdx, val })}
                      onMouseLeave={() => setHovered(null)}
                      onFocus={() => setHovered({ r: rIdx, c: cIdx, val })}
                      onBlur={() => setHovered(null)}
                      aria-label={`${row.label} on ${col}: ${val} ${unit}`}
                      initial={{ opacity: 0, scale: 0.85 }}
                      animate={{ opacity: 1, scale: isHovered ? 1.07 : 1 }}
                      transition={{ duration: 0.22, delay: isHovered ? 0 : 0.04 + (rIdx * 7 + cIdx) * 0.01 }}
                      style={{ backgroundColor: `var(--cb-heat-${lvl})` }}
                      className={cn(
                        'h-9 w-full rounded-lg border transition-shadow cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--pf-state-focus)]',
                        isHovered
                          ? 'border-[var(--pf-text-heading)] shadow-sm'
                          : 'border-[var(--cb-pane-border)]/40'
                      )}
                    />
                  );
                })}
              </React.Fragment>
            ))}
          </div>
        </div>
      </div>

      {/* Live readout bar */}
      <div className="mt-3 flex items-center justify-between border-t border-dashed border-[var(--cb-pane-border)] pt-2.5 text-xs text-[var(--pf-text-muted)]">
        {hovered ? (
          <span className="text-[var(--pf-text-primary)] font-medium">
            {rows[hovered.r].label} · {cols[hovered.c]} —{' '}
            <strong className="font-mono tabular-nums">{hovered.val}</strong> {unit}
          </span>
        ) : (
          <span>Hover or focus any cell to inspect distribution</span>
        )}
      </div>
    </DashboardCard>
  );
};

/* ───────────────────────────────────────────────────────────────────────────
 * Interactive Segmented Donut Chart (Monochrome)
 * ─────────────────────────────────────────────────────────────────────────── */

export interface DonutSegment {
  key: string;
  label: string;
  value: number;
}

export const DistributionDonut: React.FC<{
  title: string;
  subtitle?: string;
  segments: DonutSegment[];
  delay?: number;
}> = ({ title, subtitle, segments, delay = 0.16 }) => {
  const [activeKey, setActiveKey] = useState<string | null>(null);
  const total = useMemo(() => segments.reduce((acc, s) => acc + s.value, 0), [segments]);
  const r = 56;
  const strokeW = 16;
  const c = 2 * Math.PI * r;
  const gap = segments.filter((s) => s.value > 0).length > 1 ? 6 : 0;

  const arcs = useMemo(() => {
    return segments.reduce<
      Array<
        DonutSegment & {
          color: string;
          share: number;
          pct: number;
          dashLen: number;
          startOffset: number;
          rawLen: number;
        }
      >
    >((acc, seg, i) => {
      const share = total > 0 ? seg.value / total : 0;
      const rawLen = share * c;
      const dashLen = seg.value > 0 ? Math.max(4, rawLen - gap) : 0;
      const prev = acc[acc.length - 1];
      const startOffset = prev ? prev.startOffset + prev.rawLen : 0;
      acc.push({
        ...seg,
        color: `var(--cb-donut-${(i % 4) + 1})`,
        share,
        pct: Math.round(share * 100),
        dashLen,
        startOffset,
        rawLen,
      });
      return acc;
    }, []);
  }, [segments, total, c, gap]);

  const activeSeg = arcs.find((a) => a.key === activeKey);
  const centerPct = activeSeg ? activeSeg.pct : total > 0 ? (arcs[0]?.pct ?? 0) : 0;
  const centerLabel = activeSeg ? activeSeg.label : total > 0 ? arcs[0]?.label ?? 'Total' : 'No data';

  return (
    <DashboardCard delay={delay} className="flex h-full flex-col justify-between">
      <div>
        <h3 className="font-display text-[15px] font-semibold tracking-tight text-[var(--pf-text-heading)]">
          {title}
        </h3>
        {subtitle && (
          <p className="mt-0.5 text-xs text-[var(--pf-text-muted)]">{subtitle}</p>
        )}
      </div>

      <div className="mt-5 flex flex-col items-center gap-5 sm:flex-row sm:items-center sm:justify-between">
        {/* Donut SVG */}
        <div className="relative h-36 w-36 shrink-0">
          <svg viewBox="0 0 148 148" className="h-full w-full -rotate-90" role="img" aria-label={title}>
            <circle cx={74} cy={74} r={r} fill="none" stroke="var(--cb-track)" strokeWidth={strokeW} />
            {arcs.map((arc, i) => {
              if (arc.value <= 0) return null;
              const isDim = activeKey !== null && activeKey !== arc.key;
              return (
                <motion.circle
                  key={arc.key}
                  cx={74}
                  cy={74}
                  r={r}
                  fill="none"
                  stroke={arc.color}
                  strokeWidth={activeKey === arc.key ? strokeW + 3 : strokeW}
                  strokeLinecap="butt"
                  strokeDasharray={`${arc.dashLen} ${c}`}
                  strokeDashoffset={-arc.startOffset}
                  initial={{ opacity: 0 }}
                  animate={{ opacity: isDim ? 0.25 : 1 }}
                  transition={{ duration: 0.25, delay: i * 0.04 }}
                  className="cursor-pointer transition-[stroke-width]"
                  onMouseEnter={() => setActiveKey(arc.key)}
                  onMouseLeave={() => setActiveKey(null)}
                  onClick={() => setActiveKey((prev) => (prev === arc.key ? null : arc.key))}
                />
              );
            })}
          </svg>
          <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">
            <span className="font-display text-2xl font-bold leading-none text-[var(--pf-text-heading)] tabular-nums">
              {centerPct}%
            </span>
            <span className="mt-1 max-w-[82px] truncate text-[10.5px] font-medium text-[var(--pf-text-muted)]">
              {centerLabel}
            </span>
          </div>
        </div>

        {/* Interactive Legend */}
        <div className="w-full min-w-0 flex-1 space-y-1.5">
          {arcs.map((arc) => {
            const isActive = activeKey === arc.key;
            return (
              <button
                key={arc.key}
                type="button"
                onMouseEnter={() => setActiveKey(arc.key)}
                onMouseLeave={() => setActiveKey(null)}
                onClick={() => setActiveKey((prev) => (prev === arc.key ? null : arc.key))}
                className={cn(
                  'flex w-full items-center justify-between gap-2 rounded-lg px-2.5 py-1.5 text-left text-xs transition-colors cursor-pointer',
                  isActive
                    ? 'bg-[var(--pf-bg-secondary)] text-[var(--pf-text-heading)]'
                    : 'text-[var(--pf-text-secondary)] hover:bg-[var(--pf-bg-hover)]'
                )}
              >
                <span className="flex min-w-0 items-center gap-2">
                  <span
                    style={{ backgroundColor: arc.color }}
                    className="h-2.5 w-2.5 shrink-0 rounded-[3px] border border-[var(--cb-pane-border)]"
                  />
                  <span className="truncate font-medium">{arc.label}</span>
                </span>
                <span className="shrink-0 font-mono text-[11px] font-semibold tabular-nums text-[var(--pf-text-heading)]">
                  {arc.value}{' '}
                  <span className="font-normal text-[var(--pf-text-muted)]">({arc.pct}%)</span>
                </span>
              </button>
            );
          })}
        </div>
      </div>
    </DashboardCard>
  );
};
