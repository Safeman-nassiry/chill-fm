import type { StudioThemeId, ThemePreferences } from '@/types';

export interface AuroraOrb {
  /** RGB string e.g. '29, 99, 237' */
  rgb: string;
  /** Peak opacity 0..1 */
  alpha: number;
  /** Base position as 0..1 of canvas width/height */
  x: number;
  y: number;
  /** Radius relative to max(width, height) */
  radius: number;
  /** Drift amplitude as fraction of width/height */
  ampX: number;
  ampY: number;
  /** Angular frequency in radians/sec (smooth visible ~6-9s cycle at 30 FPS) */
  speedX: number;
  speedY: number;
  phase: number;
}

export interface StudioThemeDefinition {
  id: StudioThemeId;
  name: string;
  category: 'minimal' | 'living';
  mode: 'light' | 'dark';
  bg: string;
  bgSubtle: string;
  hairline: string;
  text: string;
  textMuted: string;
  textSubtle: string;
  accent: string;
  accentFg: string;
  live: string;
  heart: string;
  swatchGradient: string;
  aurora?: {
    baseHex: string;
    orbs: AuroraOrb[];
  };
}

export const STUDIO_THEMES: Record<StudioThemeId, StudioThemeDefinition> = {
  // ─── Minimal Clean Solids ─────────────────────────────────────────────
  swiss: {
    id: 'swiss',
    name: 'Pure White',
    category: 'minimal',
    mode: 'light',
    bg: '#FFFFFF',
    bgSubtle: '#F5F5F7',
    hairline: '#ECECEF',
    text: '#0F0F10',
    textMuted: '#76767C',
    textSubtle: '#B4B4BA',
    accent: '#0F0F10',
    accentFg: '#FFFFFF',
    live: '#16A34A',
    heart: '#FF3040',
    swatchGradient: 'linear-gradient(135deg, #FFFFFF 0%, #F2F2F5 100%)',
  },
  concrete: {
    id: 'concrete',
    name: 'Warm Paper',
    category: 'minimal',
    mode: 'light',
    bg: '#FAF9F6',
    bgSubtle: '#F0EDE7',
    hairline: '#E8E4DC',
    text: '#161513',
    textMuted: '#7A756C',
    textSubtle: '#B8B2A8',
    accent: '#161513',
    accentFg: '#FAF9F6',
    live: '#15803D',
    heart: '#E11D48',
    swatchGradient: 'linear-gradient(135deg, #FAF9F6 0%, #EAE5DC 100%)',
  },
  obsidian: {
    id: 'obsidian',
    name: 'Pure Black',
    category: 'minimal',
    mode: 'dark',
    bg: '#08080A',
    bgSubtle: '#151518',
    hairline: 'rgba(255, 255, 255, 0.09)',
    text: '#F7F7F8',
    textMuted: '#8E8E95',
    textSubtle: '#585860',
    accent: '#FFFFFF',
    accentFg: '#08080A',
    live: '#30D158',
    heart: '#FF375F',
    swatchGradient: 'linear-gradient(135deg, #18181B 0%, #050506 100%)',
  },

  // ─── Living 30 FPS Calm Gradient Themes ───────────────────────────────
  'electric-blue': {
    id: 'electric-blue',
    name: 'Electric Blue',
    category: 'living',
    mode: 'dark',
    bg: '#040B1C',
    bgSubtle: 'rgba(255, 255, 255, 0.08)',
    hairline: 'rgba(147, 197, 253, 0.18)',
    text: '#FFFFFF',
    textMuted: 'rgba(219, 234, 254, 0.78)',
    textSubtle: 'rgba(186, 220, 255, 0.50)',
    accent: '#FFFFFF',
    accentFg: '#061538',
    live: '#4ADE80',
    heart: '#FF5C8A',
    swatchGradient: 'linear-gradient(155deg, #040B1C 8%, #0B2A6F 44%, #1D63ED 76%, #38BDF8 100%)',
    aurora: {
      baseHex: '#040B1C',
      orbs: [
        { rgb: '29, 99, 237', alpha: 0.94, x: 0.38, y: 0.78, radius: 0.68, ampX: 0.36, ampY: 0.22, speedX: 0.74, speedY: 0.56, phase: 0.0 },
        { rgb: '11, 42, 111', alpha: 0.92, x: 0.64, y: 0.62, radius: 0.72, ampX: 0.34, ampY: 0.24, speedX: 0.58, speedY: 0.72, phase: 2.1 },
        { rgb: '56, 189, 248', alpha: 0.64, x: 0.54, y: 0.86, radius: 0.48, ampX: 0.42, ampY: 0.2, speedX: 0.92, speedY: 0.64, phase: 4.2 },
      ],
    },
  },
  crimson: {
    id: 'crimson',
    name: 'Crimson Velvet',
    category: 'living',
    mode: 'dark',
    bg: '#050507',
    bgSubtle: 'rgba(255, 255, 255, 0.06)',
    hairline: 'rgba(255, 255, 255, 0.11)',
    text: '#FFFFFF',
    textMuted: 'rgba(255, 232, 232, 0.72)',
    textSubtle: 'rgba(255, 210, 210, 0.44)',
    accent: '#FFFFFF',
    accentFg: '#090607',
    live: '#4ADE80',
    heart: '#FF453A',
    swatchGradient: 'linear-gradient(175deg, #050608 18%, #63080D 62%, #C91316 92%)',
    aurora: {
      baseHex: '#040507',
      orbs: [
        { rgb: '214, 18, 22', alpha: 0.92, x: 0.42, y: 0.84, radius: 0.62, ampX: 0.36, ampY: 0.18, speedX: 0.72, speedY: 0.54, phase: 0.0 },
        { rgb: '128, 6, 22', alpha: 0.84, x: 0.58, y: 0.78, radius: 0.64, ampX: 0.34, ampY: 0.2, speedX: 0.58, speedY: 0.76, phase: 2.2 },
        { rgb: '255, 72, 42', alpha: 0.52, x: 0.5, y: 0.9, radius: 0.44, ampX: 0.4, ampY: 0.16, speedX: 0.92, speedY: 0.62, phase: 4.1 },
      ],
    },
  },
  ultraviolet: {
    id: 'ultraviolet',
    name: 'Ultraviolet Haze',
    category: 'living',
    mode: 'dark',
    bg: '#040407',
    bgSubtle: 'rgba(255, 255, 255, 0.07)',
    hairline: 'rgba(255, 255, 255, 0.12)',
    text: '#FFFFFF',
    textMuted: 'rgba(235, 226, 255, 0.74)',
    textSubtle: 'rgba(220, 204, 255, 0.44)',
    accent: '#FFFFFF',
    accentFg: '#0B0718',
    live: '#5EEAD4',
    heart: '#FB7185',
    swatchGradient: 'linear-gradient(170deg, #040406 20%, #38149B 64%, #B56BFF 98%)',
    aurora: {
      baseHex: '#030306',
      orbs: [
        { rgb: '162, 84, 255', alpha: 0.9, x: 0.55, y: 0.86, radius: 0.62, ampX: 0.36, ampY: 0.18, speedX: 0.7, speedY: 0.52, phase: 0.4 },
        { rgb: '68, 22, 206', alpha: 0.86, x: 0.42, y: 0.78, radius: 0.64, ampX: 0.34, ampY: 0.2, speedX: 0.56, speedY: 0.74, phase: 2.5 },
        { rgb: '226, 132, 255', alpha: 0.54, x: 0.5, y: 0.92, radius: 0.42, ampX: 0.4, ampY: 0.15, speedX: 0.88, speedY: 0.6, phase: 4.5 },
      ],
    },
  },
  ocean: {
    id: 'ocean',
    name: 'Midnight Ocean',
    category: 'living',
    mode: 'dark',
    bg: '#04070D',
    bgSubtle: 'rgba(255, 255, 255, 0.06)',
    hairline: 'rgba(255, 255, 255, 0.11)',
    text: '#FFFFFF',
    textMuted: 'rgba(216, 236, 255, 0.72)',
    textSubtle: 'rgba(190, 220, 250, 0.44)',
    accent: '#FFFFFF',
    accentFg: '#06111F',
    live: '#34E0C8',
    heart: '#FF5E7E',
    swatchGradient: 'linear-gradient(170deg, #03060B 20%, #0E3E78 66%, #299BFF 98%)',
    aurora: {
      baseHex: '#03060B',
      orbs: [
        { rgb: '24, 136, 255', alpha: 0.88, x: 0.54, y: 0.86, radius: 0.62, ampX: 0.36, ampY: 0.18, speedX: 0.68, speedY: 0.52, phase: 0.8 },
        { rgb: '10, 62, 156', alpha: 0.86, x: 0.42, y: 0.78, radius: 0.64, ampX: 0.34, ampY: 0.2, speedX: 0.55, speedY: 0.72, phase: 2.9 },
        { rgb: '54, 218, 245', alpha: 0.48, x: 0.5, y: 0.92, radius: 0.42, ampX: 0.4, ampY: 0.15, speedX: 0.86, speedY: 0.62, phase: 4.8 },
      ],
    },
  },
  emerald: {
    id: 'emerald',
    name: 'Emerald Aurora',
    category: 'living',
    mode: 'dark',
    bg: '#040907',
    bgSubtle: 'rgba(255, 255, 255, 0.06)',
    hairline: 'rgba(255, 255, 255, 0.11)',
    text: '#FFFFFF',
    textMuted: 'rgba(214, 245, 234, 0.72)',
    textSubtle: 'rgba(184, 232, 214, 0.44)',
    accent: '#FFFFFF',
    accentFg: '#051711',
    live: '#4ADE80',
    heart: '#FB7185',
    swatchGradient: 'linear-gradient(170deg, #030806 20%, #0E5E48 64%, #26D99C 98%)',
    aurora: {
      baseHex: '#030806',
      orbs: [
        { rgb: '24, 206, 144', alpha: 0.84, x: 0.45, y: 0.86, radius: 0.62, ampX: 0.36, ampY: 0.18, speedX: 0.68, speedY: 0.54, phase: 0.3 },
        { rgb: '10, 108, 82', alpha: 0.86, x: 0.58, y: 0.78, radius: 0.64, ampX: 0.34, ampY: 0.2, speedX: 0.56, speedY: 0.74, phase: 2.6 },
        { rgb: '94, 234, 212', alpha: 0.44, x: 0.5, y: 0.92, radius: 0.42, ampX: 0.38, ampY: 0.15, speedX: 0.86, speedY: 0.6, phase: 4.6 },
      ],
    },
  },
  amber: {
    id: 'amber',
    name: 'Sunset Amber',
    category: 'living',
    mode: 'dark',
    bg: '#080504',
    bgSubtle: 'rgba(255, 255, 255, 0.06)',
    hairline: 'rgba(255, 255, 255, 0.11)',
    text: '#FFFFFF',
    textMuted: 'rgba(255, 234, 214, 0.74)',
    textSubtle: 'rgba(255, 212, 180, 0.44)',
    accent: '#FFFFFF',
    accentFg: '#160B05',
    live: '#34D399',
    heart: '#FF5A5F',
    swatchGradient: 'linear-gradient(170deg, #070504 20%, #9E380B 66%, #FF8B2E 98%)',
    aurora: {
      baseHex: '#060403',
      orbs: [
        { rgb: '248, 114, 24', alpha: 0.88, x: 0.44, y: 0.86, radius: 0.62, ampX: 0.36, ampY: 0.18, speedX: 0.7, speedY: 0.54, phase: 1.0 },
        { rgb: '176, 40, 12', alpha: 0.84, x: 0.58, y: 0.8, radius: 0.64, ampX: 0.34, ampY: 0.2, speedX: 0.56, speedY: 0.72, phase: 3.1 },
        { rgb: '255, 190, 74', alpha: 0.48, x: 0.5, y: 0.92, radius: 0.42, ampX: 0.4, ampY: 0.15, speedX: 0.9, speedY: 0.62, phase: 5.0 },
      ],
    },
  },
  rose: {
    id: 'rose',
    name: 'Velvet Rose',
    category: 'living',
    mode: 'dark',
    bg: '#070407',
    bgSubtle: 'rgba(255, 255, 255, 0.06)',
    hairline: 'rgba(255, 255, 255, 0.11)',
    text: '#FFFFFF',
    textMuted: 'rgba(255, 224, 238, 0.74)',
    textSubtle: 'rgba(255, 198, 224, 0.46)',
    accent: '#FFFFFF',
    accentFg: '#170710',
    live: '#5EEAD4',
    heart: '#FF4D79',
    swatchGradient: 'linear-gradient(170deg, #060406 20%, #8C1450 65%, #F2559B 98%)',
    aurora: {
      baseHex: '#060306',
      orbs: [
        { rgb: '236, 62, 142', alpha: 0.88, x: 0.54, y: 0.86, radius: 0.62, ampX: 0.36, ampY: 0.18, speedX: 0.7, speedY: 0.55, phase: 0.6 },
        { rgb: '138, 16, 92', alpha: 0.86, x: 0.42, y: 0.8, radius: 0.64, ampX: 0.34, ampY: 0.2, speedX: 0.58, speedY: 0.74, phase: 2.8 },
        { rgb: '255, 142, 198', alpha: 0.48, x: 0.5, y: 0.92, radius: 0.42, ampX: 0.4, ampY: 0.15, speedX: 0.88, speedY: 0.6, phase: 4.7 },
      ],
    },
  },
  daylight: {
    id: 'daylight',
    name: 'Daylight Mist',
    category: 'living',
    mode: 'light',
    bg: '#FFFFFF',
    bgSubtle: 'rgba(15, 15, 16, 0.045)',
    hairline: 'rgba(15, 15, 16, 0.08)',
    text: '#0F0F10',
    textMuted: '#64646C',
    textSubtle: '#A4A4AE',
    accent: '#0F0F10',
    accentFg: '#FFFFFF',
    live: '#16A34A',
    heart: '#FF3040',
    swatchGradient: 'linear-gradient(170deg, #FFFFFF 22%, #D4E6FF 66%, #EBCBFF 98%)',
    aurora: {
      baseHex: '#FFFFFF',
      orbs: [
        { rgb: '126, 186, 255', alpha: 0.62, x: 0.42, y: 0.86, radius: 0.64, ampX: 0.36, ampY: 0.18, speedX: 0.66, speedY: 0.52, phase: 0.2 },
        { rgb: '208, 158, 255', alpha: 0.58, x: 0.58, y: 0.84, radius: 0.64, ampX: 0.34, ampY: 0.2, speedX: 0.54, speedY: 0.72, phase: 2.4 },
        { rgb: '255, 188, 162', alpha: 0.48, x: 0.5, y: 0.92, radius: 0.46, ampX: 0.38, ampY: 0.15, speedX: 0.84, speedY: 0.58, phase: 4.4 },
      ],
    },
  },
};

export const MINIMAL_THEME_IDS: StudioThemeId[] = ['swiss', 'concrete', 'obsidian'];

export const LIVING_THEME_IDS: StudioThemeId[] = [
  'daylight',
  'electric-blue',
  'crimson',
  'ultraviolet',
  'ocean',
  'emerald',
  'amber',
  'rose',
];

export const DEFAULT_THEME_PREFS: ThemePreferences = {
  themeId: 'daylight',
  customAccent: null,
  grainEnabled: false,
  glassEnabled: false,
};

export function resolveStudioTheme(themeId: string | null | undefined, fallback: StudioThemeId = 'daylight'): StudioThemeDefinition {
  if (themeId && themeId in STUDIO_THEMES) {
    return STUDIO_THEMES[themeId as StudioThemeId];
  }
  return STUDIO_THEMES[fallback];
}

export function applyStudioTheme(prefs: ThemePreferences): void {
  const theme = resolveStudioTheme(prefs.themeId, 'daylight');

  const root = document.documentElement;
  root.dataset.theme = theme.mode;
  root.dataset.studioTheme = theme.id;

  root.style.setProperty('--chill-bg', theme.bg);
  root.style.setProperty('--chill-bg-subtle', theme.bgSubtle);
  root.style.setProperty('--chill-hairline', theme.hairline);
  root.style.setProperty('--chill-text', theme.text);
  root.style.setProperty('--chill-text-muted', theme.textMuted);
  root.style.setProperty('--chill-text-subtle', theme.textSubtle);
  root.style.setProperty('--chill-accent', theme.accent);
  root.style.setProperty('--chill-accent-fg', theme.accentFg);
  root.style.setProperty('--chill-live', theme.live);
  root.style.setProperty('--chill-heart', theme.heart);
}
