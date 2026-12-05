import type { AccentId, AppearanceMode } from '@/types';

export interface AccentPalette {
  id: AccentId;
  label: string;
  dark: string;
  darkHover: string;
  darkSoft: string;
  darkGlow: string;
  light: string;
  lightHover: string;
  lightSoft: string;
  lightGlow: string;
}

export const ACCENT_PALETTES: Record<AccentId, AccentPalette> = {
  amber: {
    id: 'amber',
    label: 'Signal Amber',
    dark: '#FF7A2F',
    darkHover: '#FF9052',
    darkSoft: 'rgba(255, 122, 47, 0.16)',
    darkGlow: 'rgba(255, 122, 47, 0.34)',
    light: '#E05A1E',
    lightHover: '#C94B14',
    lightSoft: 'rgba(224, 90, 30, 0.12)',
    lightGlow: 'rgba(224, 90, 30, 0.24)',
  },
  teal: {
    id: 'teal',
    label: 'Horizon Teal',
    dark: '#2DD4BF',
    darkHover: '#5EEAD4',
    darkSoft: 'rgba(45, 212, 191, 0.16)',
    darkGlow: 'rgba(45, 212, 191, 0.30)',
    light: '#0D9488',
    lightHover: '#0F766E',
    lightSoft: 'rgba(13, 148, 136, 0.12)',
    lightGlow: 'rgba(13, 148, 136, 0.24)',
  },
  violet: {
    id: 'violet',
    label: 'Midnight Synth',
    dark: '#A78BFA',
    darkHover: '#C4B5FD',
    darkSoft: 'rgba(167, 139, 250, 0.16)',
    darkGlow: 'rgba(167, 139, 250, 0.32)',
    light: '#7C3AED',
    lightHover: '#6D28D9',
    lightSoft: 'rgba(124, 58, 237, 0.12)',
    lightGlow: 'rgba(124, 58, 237, 0.24)',
  },
  rose: {
    id: 'rose',
    label: 'Vinyl Rose',
    dark: '#FB7185',
    darkHover: '#FDA4AF',
    darkSoft: 'rgba(251, 113, 133, 0.16)',
    darkGlow: 'rgba(251, 113, 133, 0.32)',
    light: '#E11D48',
    lightHover: '#BE123C',
    lightSoft: 'rgba(225, 29, 72, 0.12)',
    lightGlow: 'rgba(225, 29, 72, 0.24)',
  },
  emerald: {
    id: 'emerald',
    label: 'Forest Lo-Fi',
    dark: '#34D399',
    darkHover: '#6EE7B7',
    darkSoft: 'rgba(52, 211, 153, 0.16)',
    darkGlow: 'rgba(52, 211, 153, 0.30)',
    light: '#059669',
    lightHover: '#047857',
    lightSoft: 'rgba(5, 150, 105, 0.12)',
    lightGlow: 'rgba(5, 150, 105, 0.24)',
  },
};

export interface SurfaceTokens {
  bg: string;
  surface: string;
  surfaceHover: string;
  surfaceSoft: string;
  border: string;
  borderStrong: string;
  text: string;
  textMuted: string;
  textSubtle: string;
  live: string;
  liveSoft: string;
  danger: string;
  dangerSoft: string;
}

export const SURFACE_TOKENS: Record<'dark' | 'light', SurfaceTokens> = {
  dark: {
    bg: '#0B0E14',
    surface: '#131823',
    surfaceHover: '#1B2232',
    surfaceSoft: '#171D2A',
    border: 'rgba(255, 255, 255, 0.08)',
    borderStrong: 'rgba(255, 255, 255, 0.15)',
    text: '#F4F6FA',
    textMuted: '#94A0B8',
    textSubtle: '#5F6B84',
    live: '#2DD4BF',
    liveSoft: 'rgba(45, 212, 191, 0.15)',
    danger: '#FB7185',
    dangerSoft: 'rgba(251, 113, 133, 0.15)',
  },
  light: {
    bg: '#F8F6F2',
    surface: '#FFFFFF',
    surfaceHover: '#F2EFE9',
    surfaceSoft: '#EFECE5',
    border: 'rgba(20, 24, 33, 0.09)',
    borderStrong: 'rgba(20, 24, 33, 0.16)',
    text: '#141821',
    textMuted: '#5B6475',
    textSubtle: '#8C95A6',
    live: '#0D9488',
    liveSoft: 'rgba(13, 148, 136, 0.12)',
    danger: '#E11D48',
    dangerSoft: 'rgba(225, 29, 72, 0.10)',
  },
};

export function resolveAppearance(mode: AppearanceMode): 'dark' | 'light' {
  if (mode === 'system') {
    if (typeof window !== 'undefined' && window.matchMedia) {
      return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
    }
    return 'dark';
  }
  return mode;
}

export function applyThemeTokens(resolved: 'dark' | 'light', accentId: AccentId): void {
  const surface = SURFACE_TOKENS[resolved];
  const accent = ACCENT_PALETTES[accentId] ?? ACCENT_PALETTES.amber;
  const root = document.documentElement;

  root.dataset.theme = resolved;
  root.style.setProperty('--chill-bg', surface.bg);
  root.style.setProperty('--chill-surface', surface.surface);
  root.style.setProperty('--chill-surface-hover', surface.surfaceHover);
  root.style.setProperty('--chill-surface-soft', surface.surfaceSoft);
  root.style.setProperty('--chill-border', surface.border);
  root.style.setProperty('--chill-border-strong', surface.borderStrong);
  root.style.setProperty('--chill-text', surface.text);
  root.style.setProperty('--chill-text-muted', surface.textMuted);
  root.style.setProperty('--chill-text-subtle', surface.textSubtle);
  root.style.setProperty('--chill-live', surface.live);
  root.style.setProperty('--chill-live-soft', surface.liveSoft);
  root.style.setProperty('--chill-danger', surface.danger);
  root.style.setProperty('--chill-danger-soft', surface.dangerSoft);

  if (resolved === 'dark') {
    root.style.setProperty('--chill-accent', accent.dark);
    root.style.setProperty('--chill-accent-hover', accent.darkHover);
    root.style.setProperty('--chill-accent-soft', accent.darkSoft);
    root.style.setProperty('--chill-accent-glow', accent.darkGlow);
    root.style.setProperty('--chill-accent-fg', accentId === 'teal' || accentId === 'emerald' ? '#091114' : '#FFFFFF');
  } else {
    root.style.setProperty('--chill-accent', accent.light);
    root.style.setProperty('--chill-accent-hover', accent.lightHover);
    root.style.setProperty('--chill-accent-soft', accent.lightSoft);
    root.style.setProperty('--chill-accent-glow', accent.lightGlow);
    root.style.setProperty('--chill-accent-fg', '#FFFFFF');
  }
}
