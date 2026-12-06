import type { StudioThemeId, ThemePreferences } from '@/types';

export interface StudioThemeDefinition {
  id: StudioThemeId;
  name: string;
  tagline: string;
  mode: 'dark' | 'light';
  /** Full canvas atmospheric backdrop gradient */
  backdrop: string;
  /** Preview swatch gradient for theme gallery */
  previewBg: string;
  bg: string;
  surface: string;
  surfaceSolid: string;
  surfaceHover: string;
  surfaceSoft: string;
  dockBg: string;
  border: string;
  borderStrong: string;
  text: string;
  textMuted: string;
  textSubtle: string;
  defaultAccent: string;
  accentFg: string;
  live: string;
  liveSoft: string;
  danger: string;
  dangerSoft: string;
  needle: string;
}

export const STUDIO_THEMES: Record<StudioThemeId, StudioThemeDefinition> = {
  nocturne: {
    id: 'nocturne',
    name: 'Nocturne Slate',
    tagline: 'Deep midnight ocean mist & frosted glass',
    mode: 'dark',
    backdrop:
      'radial-gradient(ellipse 115% 75% at 15% 18%, rgba(46, 110, 165, 0.42) 0%, rgba(16, 40, 68, 0.30) 42%, transparent 74%), radial-gradient(ellipse 90% 80% at 88% 85%, rgba(28, 76, 118, 0.36) 0%, transparent 66%), linear-gradient(155deg, #060A11 0%, #0A1422 50%, #05080F 100%)',
    previewBg: 'linear-gradient(145deg, #1E4970 0%, #0B1626 55%, #05080F 100%)',
    bg: '#060A11',
    surface: 'rgba(18, 28, 44, 0.64)',
    surfaceSolid: '#111A29',
    surfaceHover: 'rgba(30, 46, 72, 0.72)',
    surfaceSoft: 'rgba(255, 255, 255, 0.06)',
    dockBg: 'rgba(12, 19, 31, 0.80)',
    border: 'rgba(180, 212, 245, 0.11)',
    borderStrong: 'rgba(180, 212, 245, 0.20)',
    text: '#F3F7FC',
    textMuted: '#99AFC7',
    textSubtle: '#647B96',
    defaultAccent: '#4DA3FF',
    accentFg: '#061221',
    live: '#34E0C8',
    liveSoft: 'rgba(52, 224, 200, 0.16)',
    danger: '#FF6B81',
    dangerSoft: 'rgba(255, 107, 129, 0.16)',
    needle: '#FF7A3D',
  },
  emerald: {
    id: 'emerald',
    name: 'Emerald Aura',
    tagline: 'Deep forest glow fading into velvet black',
    mode: 'dark',
    backdrop:
      'radial-gradient(ellipse 120% 62% at 50% 0%, rgba(34, 124, 102, 0.56) 0%, rgba(17, 68, 56, 0.28) 46%, transparent 76%), linear-gradient(180deg, #091B17 0%, #050908 60%, #040606 100%)',
    previewBg: 'linear-gradient(160deg, #1F725D 0%, #0B251F 52%, #050807 100%)',
    bg: '#050807',
    surface: 'rgba(20, 34, 30, 0.62)',
    surfaceSolid: '#101C19',
    surfaceHover: 'rgba(30, 52, 46, 0.72)',
    surfaceSoft: 'rgba(255, 255, 255, 0.06)',
    dockBg: 'rgba(12, 20, 18, 0.82)',
    border: 'rgba(155, 232, 210, 0.11)',
    borderStrong: 'rgba(155, 232, 210, 0.20)',
    text: '#F2FAF7',
    textMuted: '#93B5AA',
    textSubtle: '#5D7D73',
    defaultAccent: '#3CE0B2',
    accentFg: '#041A13',
    live: '#4ADE80',
    liveSoft: 'rgba(74, 222, 128, 0.16)',
    danger: '#FB7185',
    dangerSoft: 'rgba(251, 113, 133, 0.16)',
    needle: '#3CE0B2',
  },
  ultraviolet: {
    id: 'ultraviolet',
    name: 'Ultraviolet Glass',
    tagline: 'Luminous cosmic indigo & frosted twilight',
    mode: 'dark',
    backdrop:
      'radial-gradient(ellipse 110% 72% at 24% 8%, rgba(112, 86, 238, 0.48) 0%, rgba(56, 40, 136, 0.28) 48%, transparent 76%), radial-gradient(ellipse 85% 65% at 85% 92%, rgba(96, 62, 214, 0.32) 0%, transparent 65%), linear-gradient(165deg, #100C26 0%, #090717 55%, #060510 100%)',
    previewBg: 'linear-gradient(145deg, #6A52E5 0%, #261B63 52%, #0A0718 100%)',
    bg: '#090717',
    surface: 'rgba(34, 27, 72, 0.56)',
    surfaceSolid: '#181333',
    surfaceHover: 'rgba(54, 44, 108, 0.66)',
    surfaceSoft: 'rgba(255, 255, 255, 0.07)',
    dockBg: 'rgba(22, 17, 48, 0.78)',
    border: 'rgba(202, 192, 255, 0.14)',
    borderStrong: 'rgba(202, 192, 255, 0.24)',
    text: '#F6F4FF',
    textMuted: '#ACA6D1',
    textSubtle: '#746D9E',
    defaultAccent: '#9D86FF',
    accentFg: '#0E0924',
    live: '#5EEAD4',
    liveSoft: 'rgba(94, 234, 212, 0.16)',
    danger: '#FB7185',
    dangerSoft: 'rgba(251, 113, 133, 0.16)',
    needle: '#C084FC',
  },
  obsidian: {
    id: 'obsidian',
    name: 'Warm Obsidian',
    tagline: 'Studio charcoal & signature signal amber',
    mode: 'dark',
    backdrop:
      'radial-gradient(ellipse 100% 62% at 50% -6%, rgba(255, 122, 47, 0.24) 0%, rgba(120, 56, 22, 0.10) 48%, transparent 75%), linear-gradient(180deg, #101217 0%, #090B0F 100%)',
    previewBg: 'linear-gradient(145deg, #3A2316 0%, #16181F 52%, #090B0F 100%)',
    bg: '#090B0F',
    surface: 'rgba(24, 27, 35, 0.74)',
    surfaceSolid: '#151821',
    surfaceHover: 'rgba(36, 41, 53, 0.84)',
    surfaceSoft: 'rgba(255, 255, 255, 0.06)',
    dockBg: 'rgba(17, 20, 27, 0.84)',
    border: 'rgba(255, 255, 255, 0.09)',
    borderStrong: 'rgba(255, 255, 255, 0.16)',
    text: '#F6F7FA',
    textMuted: '#99A2B3',
    textSubtle: '#656E80',
    defaultAccent: '#FF7A2F',
    accentFg: '#FFFFFF',
    live: '#2DD4BF',
    liveSoft: 'rgba(45, 212, 191, 0.15)',
    danger: '#FB7185',
    dangerSoft: 'rgba(251, 113, 133, 0.15)',
    needle: '#FF7A2F',
  },
  swiss: {
    id: 'swiss',
    name: 'Swiss Studio',
    tagline: 'Architectural alabaster & vermilion needle',
    mode: 'light',
    backdrop:
      'radial-gradient(ellipse 100% 55% at 50% 0%, rgba(255, 255, 255, 0.9) 0%, transparent 70%), linear-gradient(180deg, #F7F7F5 0%, #EFEFEC 100%)',
    previewBg: 'linear-gradient(145deg, #FFFFFF 0%, #F1F1EE 65%, #E5E5E0 100%)',
    bg: '#F4F4F1',
    surface: 'rgba(255, 255, 255, 0.88)',
    surfaceSolid: '#FFFFFF',
    surfaceHover: 'rgba(242, 242, 238, 0.95)',
    surfaceSoft: 'rgba(17, 18, 20, 0.055)',
    dockBg: 'rgba(255, 255, 255, 0.88)',
    border: 'rgba(17, 18, 20, 0.09)',
    borderStrong: 'rgba(17, 18, 20, 0.16)',
    text: '#111214',
    textMuted: '#5B606A',
    textSubtle: '#8E94A0',
    defaultAccent: '#E04328',
    accentFg: '#FFFFFF',
    live: '#0F9D8A',
    liveSoft: 'rgba(15, 157, 138, 0.12)',
    danger: '#DC2626',
    dangerSoft: 'rgba(220, 38, 38, 0.10)',
    needle: '#E04328',
  },
  concrete: {
    id: 'concrete',
    name: 'Tactile Mist',
    tagline: 'Soft matte titanium & calm graphite ink',
    mode: 'light',
    backdrop:
      'radial-gradient(ellipse 100% 60% at 20% 0%, rgba(255, 255, 255, 0.72) 0%, transparent 65%), linear-gradient(180deg, #EAEBE8 0%, #DFE2DE 100%)',
    previewBg: 'linear-gradient(145deg, #F3F4F1 0%, #E3E5E1 65%, #D5D8D3 100%)',
    bg: '#E6E8E4',
    surface: 'rgba(249, 250, 248, 0.84)',
    surfaceSolid: '#F8F9F7',
    surfaceHover: 'rgba(235, 237, 233, 0.92)',
    surfaceSoft: 'rgba(20, 24, 22, 0.06)',
    dockBg: 'rgba(248, 249, 247, 0.86)',
    border: 'rgba(20, 24, 22, 0.10)',
    borderStrong: 'rgba(20, 24, 22, 0.18)',
    text: '#161917',
    textMuted: '#555E59',
    textSubtle: '#848E88',
    defaultAccent: '#1D6F63',
    accentFg: '#FFFFFF',
    live: '#0D9488',
    liveSoft: 'rgba(13, 148, 136, 0.13)',
    danger: '#E11D48',
    dangerSoft: 'rgba(225, 29, 72, 0.10)',
    needle: '#E05A1E',
  },
};

export const CUSTOM_ACCENT_SWATCHES = [
  { label: 'Signal Amber', hex: '#FF7A2F' },
  { label: 'Vermilion Red', hex: '#E54832' },
  { label: 'Electric Sky', hex: '#4DA3FF' },
  { label: 'Emerald Mint', hex: '#3CE0B2' },
  { label: 'Ultraviolet', hex: '#9D86FF' },
  { label: 'Vinyl Rose', hex: '#FB7185' },
  { label: 'Gold Brass', hex: '#F5B841' },
  { label: 'Ink Black', hex: '#141518' },
] as const;

export const DEFAULT_THEME_PREFS: ThemePreferences = {
  themeId: 'nocturne',
  customAccent: null,
  grainEnabled: true,
  glassEnabled: true,
};

function hexToRgb(hex: string): { r: number; g: number; b: number } | null {
  const clean = hex.replace('#', '').trim();
  if (!/^[0-9a-fA-F]{6}$/.test(clean)) return null;
  return {
    r: parseInt(clean.slice(0, 2), 16),
    g: parseInt(clean.slice(2, 4), 16),
    b: parseInt(clean.slice(4, 6), 16),
  };
}

function getReadableForeground(hex: string): string {
  const rgb = hexToRgb(hex);
  if (!rgb) return '#FFFFFF';
  const luminance = (0.299 * rgb.r + 0.587 * rgb.g + 0.114 * rgb.b) / 255;
  return luminance > 0.62 ? '#0B0E14' : '#FFFFFF';
}

export function applyStudioTheme(prefs: ThemePreferences): void {
  const theme = STUDIO_THEMES[prefs.themeId] ?? STUDIO_THEMES.nocturne;
  const accent = prefs.customAccent || theme.defaultAccent;
  const rgb = hexToRgb(accent) ?? { r: 77, g: 163, b: 255 };
  const accentFg = prefs.customAccent ? getReadableForeground(accent) : theme.accentFg;
  const needle = prefs.customAccent || theme.needle;

  const root = document.documentElement;
  root.dataset.theme = theme.mode;
  root.dataset.studioTheme = theme.id;
  root.dataset.grain = prefs.grainEnabled ? 'on' : 'off';
  root.dataset.glass = prefs.glassEnabled ? 'on' : 'off';

  root.style.setProperty('--chill-backdrop', theme.backdrop);
  root.style.setProperty('--chill-bg', theme.bg);
  root.style.setProperty('--chill-surface', prefs.glassEnabled ? theme.surface : theme.surfaceSolid);
  root.style.setProperty('--chill-surface-solid', theme.surfaceSolid);
  root.style.setProperty('--chill-surface-hover', theme.surfaceHover);
  root.style.setProperty('--chill-surface-soft', theme.surfaceSoft);
  root.style.setProperty('--chill-dock-bg', prefs.glassEnabled ? theme.dockBg : theme.surfaceSolid);
  root.style.setProperty('--chill-border', theme.border);
  root.style.setProperty('--chill-border-strong', theme.borderStrong);
  root.style.setProperty('--chill-text', theme.text);
  root.style.setProperty('--chill-text-muted', theme.textMuted);
  root.style.setProperty('--chill-text-subtle', theme.textSubtle);
  root.style.setProperty('--chill-accent', accent);
  root.style.setProperty('--chill-accent-soft', `rgba(${rgb.r}, ${rgb.g}, ${rgb.b}, ${theme.mode === 'dark' ? 0.18 : 0.13})`);
  root.style.setProperty('--chill-accent-glow', `rgba(${rgb.r}, ${rgb.g}, ${rgb.b}, ${theme.mode === 'dark' ? 0.36 : 0.24})`);
  root.style.setProperty('--chill-accent-fg', accentFg);
  root.style.setProperty('--chill-needle', needle);
  root.style.setProperty('--chill-live', theme.live);
  root.style.setProperty('--chill-live-soft', theme.liveSoft);
  root.style.setProperty('--chill-danger', theme.danger);
  root.style.setProperty('--chill-danger-soft', theme.dangerSoft);
}
