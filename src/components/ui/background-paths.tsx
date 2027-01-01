import React, { useMemo } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import { cn } from '../../lib/utils';
import { Button } from './Button';

export interface FloatingPathsProps {
  position: number;
  className?: string;
  strokeClassName?: string;
  pathCount?: number;
  maxOpacity?: number;
}

/**
 * Unmistakable monochrome sweeping Bézier ribbons adapted from @kokonutd/background-paths.
 * Renders a crisp static vector mesh inside a strictly isolated GPU compositor layer so
 * hovering text, buttons, or sticky navbars never triggers SVG re-rasterization or flicker.
 */
export const FloatingPaths: React.FC<FloatingPathsProps> = ({
  position,
  className,
  strokeClassName = 'text-white',
  pathCount = 32,
  maxOpacity = 0.36,
}) => {
  const paths = useMemo(
    () =>
      Array.from({ length: pathCount }, (_, i) => {
        const ratio = i / Math.max(1, pathCount - 1);
        const shift = i * 5 * position;
        const isAccent = i % 6 === 2;
        return {
          id: i,
          d: `M-${380 - shift} -${189 + i * 6}C-${380 - shift} -${189 + i * 6} -${
            312 - shift
          } ${216 - i * 6} ${152 - shift} ${343 - i * 6}C${616 - shift} ${470 - i * 6} ${
            684 - shift
          } ${875 - i * 6} ${684 - shift} ${875 - i * 6}`,
          width: isAccent ? 0.9 + ratio * 1.05 : 0.55 + ratio * 0.9,
          opacity: isAccent
            ? Math.min(0.56, 0.14 + ratio * (maxOpacity + 0.1))
            : 0.06 + ratio * maxOpacity,
        };
      }),
    [position, pathCount, maxOpacity]
  );

  return (
    <div
      aria-hidden="true"
      className={cn('pointer-events-none absolute inset-0 overflow-hidden', className)}
      style={{ transform: 'translateZ(0)', contain: 'layout paint style' }}
    >
      <svg
        className={cn('block h-full w-full', strokeClassName)}
        viewBox="0 0 696 316"
        fill="none"
        preserveAspectRatio="xMidYMid slice"
        shapeRendering="geometricPrecision"
      >
        <title>Background Paths</title>
        {paths.map((path) => (
          <path
            key={path.id}
            d={path.d}
            stroke="currentColor"
            strokeWidth={path.width}
            strokeOpacity={path.opacity}
          />
        ))}
      </svg>
    </div>
  );
};

export interface BackgroundPathsProps {
  title?: string;
  ctaLabel?: string;
  onCtaClick?: () => void;
  className?: string;
}

/**
 * Standalone monochrome BackgroundPaths component matching @kokonutd/background-paths API.
 */
export const BackgroundPaths: React.FC<BackgroundPathsProps> = ({
  title = 'Background Paths',
  ctaLabel = 'Discover Excellence',
  onCtaClick,
  className,
}) => {
  const prefersReduced = useReducedMotion();
  const words = title.split(' ');

  return (
    <div
      className={cn(
        'relative flex min-h-screen w-full items-center justify-center overflow-hidden bg-[#050505] text-white',
        className
      )}
    >
      <div
        className="pointer-events-none absolute inset-0"
        style={{ transform: 'translateZ(0)', contain: 'layout paint style' }}
      >
        <FloatingPaths position={1} pathCount={32} maxOpacity={0.34} />
        <FloatingPaths position={-1} pathCount={32} maxOpacity={0.28} />
      </div>

      <div
        className="relative z-10 isolate container mx-auto px-4 text-center md:px-6"
        style={{ transform: 'translateZ(0)' }}
      >
        <motion.div
          initial={prefersReduced ? false : { opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.75, ease: [0.16, 1, 0.3, 1] }}
          className="mx-auto max-w-4xl"
        >
          <h1 className="mb-8 font-display text-5xl font-bold tracking-tighter text-white sm:text-7xl md:text-8xl">
            {words.map((word, wordIndex) => (
              <span key={wordIndex} className="mr-4 inline-block last:mr-0">
                {word.split('').map((letter, letterIndex) => (
                  <motion.span
                    key={`${wordIndex}-${letterIndex}`}
                    initial={prefersReduced ? false : { y: 48, opacity: 0 }}
                    animate={{ y: 0, opacity: 1 }}
                    transition={{
                      delay: wordIndex * 0.09 + letterIndex * 0.025,
                      type: 'spring',
                      stiffness: 160,
                      damping: 25,
                    }}
                    className={
                      wordIndex === words.length - 1 && words.length > 1
                        ? 'inline-block text-[#B8B8B8]'
                        : 'inline-block text-white'
                    }
                  >
                    {letter}
                  </motion.span>
                ))}
              </span>
            ))}
          </h1>

          <div className="group inline-block overflow-hidden rounded-2xl border border-white/20 p-px transition-colors duration-200 hover:border-white/40">
            <Button
              variant="ghost"
              onClick={onCtaClick}
              className="rounded-[1.05rem] bg-[#0A0A0A] px-8 py-6 text-lg font-semibold text-white transition-transform duration-200 group-hover:-translate-y-0.5 hover:bg-[#141414]"
            >
              <span className="opacity-95 transition-opacity group-hover:opacity-100">
                {ctaLabel}
              </span>
              <span className="ml-3 opacity-75 transition-transform duration-200 group-hover:translate-x-1.5 group-hover:opacity-100">
                →
              </span>
            </Button>
          </div>
        </motion.div>
      </div>
    </div>
  );
};
