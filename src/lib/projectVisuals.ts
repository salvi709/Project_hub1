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
    softBg: '#E8E1FF',
    inkColor: '#4F3AA8',
    barColor: '#6854C7',
    surfaceTint: '#F7F5FC',
  },
  sky: {
    softBg: '#DCEBFF',
    inkColor: '#1F5796',
    barColor: '#3975B9',
    surfaceTint: '#F1F6FE',
  },
  peach: {
    softBg: '#FDE0CF',
    inkColor: '#9A411A',
    barColor: '#C96234',
    surfaceTint: '#FDF4EE',
  },
  mint: {
    softBg: '#D3F0E2',
    inkColor: '#1A6342',
    barColor: '#27865B',
    surfaceTint: '#EFF9F4',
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
