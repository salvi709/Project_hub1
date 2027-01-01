import type { LucideIcon } from 'lucide-react';
import {
  BookOpen,
  Code2,
  Compass,
  Cpu,
  Layers,
  Palette,
  Sparkles,
  Workflow,
} from 'lucide-react';

export type PastelTone = 'lavender' | 'sky' | 'peach' | 'mint';

export interface ProjectVisualTheme {
  tone: PastelTone;
  softBg: string;
  inkColor: string;
  barColor: string;
  surfaceTint: string;
  Icon: LucideIcon;
}

const TONE_MAP: Record<PastelTone, Omit<ProjectVisualTheme, 'tone' | 'Icon'>> = {
  lavender: {
    softBg: 'var(--pf-inverted-bg)',
    inkColor: 'var(--pf-inverted-text)',
    barColor: 'var(--cb-donut-1)',
    surfaceTint: 'var(--pf-bg-subtle)',
  },
  sky: {
    softBg: 'var(--pf-bg-secondary)',
    inkColor: 'var(--pf-text-heading)',
    barColor: 'var(--cb-donut-2)',
    surfaceTint: 'var(--pf-bg-subtle)',
  },
  peach: {
    softBg: 'var(--pf-bg-tertiary)',
    inkColor: 'var(--pf-text-heading)',
    barColor: 'var(--cb-donut-1)',
    surfaceTint: 'var(--pf-bg-subtle)',
  },
  mint: {
    softBg: 'var(--pf-bg-secondary)',
    inkColor: 'var(--pf-text-primary)',
    barColor: 'var(--cb-donut-2)',
    surfaceTint: 'var(--pf-bg-subtle)',
  },
};

const TONES: PastelTone[] = ['lavender', 'sky', 'peach', 'mint'];

export function getProjectVisual(
  category: string,
  id: string
): ProjectVisualTheme {
  const lower = category.toLowerCase();
  let tone: PastelTone | null = null;
  let Icon: LucideIcon = Layers;

  if (lower.includes('design') || lower.includes('ui') || lower.includes('brand')) {
    tone = 'peach';
    Icon = Palette;
  } else if (lower.includes('backend') || lower.includes('api') || lower.includes('infra')) {
    tone = 'sky';
    Icon = Cpu;
  } else if (lower.includes('web') || lower.includes('app') || lower.includes('mobile')) {
    tone = 'lavender';
    Icon = Code2;
  } else if (lower.includes('auto') || lower.includes('data') || lower.includes('sync')) {
    tone = 'mint';
    Icon = Workflow;
  } else if (lower.includes('doc') || lower.includes('note') || lower.includes('research')) {
    tone = 'sky';
    Icon = BookOpen;
  } else if (lower.includes('product') || lower.includes('launch')) {
    tone = 'peach';
    Icon = Compass;
  }

  if (!tone) {
    let hash = 0;
    for (let i = 0; i < id.length; i++) {
      hash = (hash * 31 + id.charCodeAt(i)) | 0;
    }
    tone = TONES[Math.abs(hash) % TONES.length];
    Icon = Sparkles;
  }

  return {
    tone,
    Icon,
    ...TONE_MAP[tone],
  };
}
