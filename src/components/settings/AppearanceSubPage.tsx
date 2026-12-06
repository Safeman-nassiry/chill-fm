import { Check, RotateCcw, Sparkles, Layers } from 'lucide-react';
import { useThemeContext } from '@/components/theme/ThemeProvider';
import { CUSTOM_ACCENT_SWATCHES, STUDIO_THEMES } from '@/constants/themes';
import { useI18n } from '@/i18n/I18nProvider';
import type { StudioThemeId } from '@/types';

const THEME_ORDER: StudioThemeId[] = [
  'nocturne',
  'emerald',
  'ultraviolet',
  'obsidian',
  'swiss',
  'concrete',
];

export function AppearanceSubPage() {
  const { t } = useI18n();
  const {
    prefs,
    setThemeId,
    setCustomAccent,
    setGrainEnabled,
    setGlassEnabled,
    resetTheme,
  } = useThemeContext();

  const currentTheme = STUDIO_THEMES[prefs.themeId] ?? STUDIO_THEMES.nocturne;
  const effectiveAccent = prefs.customAccent || currentTheme.defaultAccent;

  return (
    <div className="space-y-4">
      {/* Live Interactive Studio Preview */}
      <div className="space-y-1.5">
        <div className="flex items-center justify-between px-0.5">
          <span className="text-[11px] font-bold uppercase tracking-wider" style={{ color: 'var(--chill-text-muted)' }}>
            {t('livePreview')}
          </span>
          <button
            type="button"
            onClick={resetTheme}
            className="inline-flex items-center gap-1 text-[11px] font-semibold hover:underline"
            style={{ color: 'var(--chill-accent)' }}
          >
            <RotateCcw className="h-3 w-3" />
            {t('resetTheme')}
          </button>
        </div>

        <div
          className="relative overflow-hidden rounded-2xl p-3.5 border"
          style={{
            background: currentTheme.backdrop,
            borderColor: 'var(--chill-border-strong)',
          }}
        >
          <div className="glass-panel rounded-xl p-3 flex items-center justify-between gap-3">
            <div className="min-w-0">
              <div className="flex items-center gap-1.5 mb-0.5">
                <span
                  className="h-1.5 w-1.5 rounded-full"
                  style={{ backgroundColor: 'var(--chill-live)' }}
                />
                <span className="text-[9px] font-bold tracking-widest uppercase" style={{ color: 'var(--chill-live)' }}>
                  {currentTheme.name}
                </span>
              </div>
              <div className="text-xl font-extrabold tracking-tight tabular-nums" style={{ color: 'var(--chill-text)' }}>
                103.9{' '}
                <span className="text-[10px] font-bold" style={{ color: 'var(--chill-accent)' }}>
                  MHz
                </span>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <div className="h-6 w-[2px] rounded-full" style={{ backgroundColor: 'var(--chill-needle)' }} />
              <div
                className="flex h-9 w-9 items-center justify-center rounded-full text-xs font-bold shadow-studio-sm"
                style={{ backgroundColor: 'var(--chill-accent)', color: 'var(--chill-accent-fg)' }}
              >
                ▶
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* 6 Full Curated Studio Themes */}
      <div className="space-y-2">
        <h3 className="text-[11px] font-bold uppercase tracking-wider px-0.5" style={{ color: 'var(--chill-text-muted)' }}>
          {t('curatedThemes')}
        </h3>
        <div className="grid grid-cols-2 gap-2">
          {THEME_ORDER.map((id) => {
            const theme = STUDIO_THEMES[id];
            const active = prefs.themeId === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => setThemeId(id)}
                className="group relative flex flex-col overflow-hidden rounded-2xl border p-2.5 text-left transition-all active:scale-[0.98]"
                style={{
                  backgroundColor: 'var(--chill-surface)',
                  borderColor: active ? 'var(--chill-accent)' : 'var(--chill-border)',
                  boxShadow: active ? '0 0 0 1px var(--chill-accent)' : undefined,
                }}
              >
                {/* Miniature Atmospheric Swatch */}
                <div
                  className="mb-2 h-11 w-full rounded-xl p-2 flex items-end justify-between border"
                  style={{
                    background: theme.previewBg,
                    borderColor: theme.borderStrong,
                  }}
                >
                  <div className="flex items-center gap-1">
                    <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: theme.defaultAccent }} />
                    <span className="h-2 w-2 rounded-full" style={{ backgroundColor: theme.live }} />
                  </div>
                  <span
                    className="rounded-md px-1.5 py-0.5 text-[8px] font-bold uppercase"
                    style={{
                      backgroundColor: theme.mode === 'dark' ? 'rgba(0,0,0,0.45)' : 'rgba(255,255,255,0.75)',
                      color: theme.text,
                    }}
                  >
                    {theme.mode}
                  </span>
                </div>

                <div className="flex items-center justify-between gap-1">
                  <span className="text-xs font-bold truncate" style={{ color: 'var(--chill-text)' }}>
                    {theme.name}
                  </span>
                  {active && (
                    <span
                      className="flex h-4 w-4 shrink-0 items-center justify-center rounded-full"
                      style={{ backgroundColor: 'var(--chill-accent)', color: 'var(--chill-accent-fg)' }}
                    >
                      <Check className="h-2.5 w-2.5" strokeWidth={3} />
                    </span>
                  )}
                </div>
                <span className="mt-0.5 text-[10px] truncate" style={{ color: 'var(--chill-text-muted)' }}>
                  {theme.tagline}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Custom Accent Color Picker */}
      <div className="space-y-2">
        <div className="flex items-center justify-between px-0.5">
          <h3 className="text-[11px] font-bold uppercase tracking-wider" style={{ color: 'var(--chill-text-muted)' }}>
            {t('customAccentColor')}
          </h3>
          {prefs.customAccent && (
            <button
              type="button"
              onClick={() => setCustomAccent(null)}
              className="text-[10px] font-semibold hover:underline"
              style={{ color: 'var(--chill-accent)' }}
            >
              Auto
            </button>
          )}
        </div>

        <div className="glass-panel rounded-2xl p-2.5 flex items-center justify-between gap-1.5">
          {CUSTOM_ACCENT_SWATCHES.map((swatch) => {
            const active = effectiveAccent.toLowerCase() === swatch.hex.toLowerCase();
            return (
              <button
                key={swatch.hex}
                type="button"
                title={swatch.label}
                aria-label={swatch.label}
                onClick={() => setCustomAccent(swatch.hex)}
                className="flex h-7 w-7 items-center justify-center rounded-full transition-transform hover:scale-110"
                style={{
                  backgroundColor: swatch.hex,
                  boxShadow: active ? '0 0 0 2px var(--chill-bg), 0 0 0 4px var(--chill-text)' : undefined,
                }}
              >
                {active && <Check className="h-3.5 w-3.5 text-white drop-shadow" strokeWidth={3} />}
              </button>
            );
          })}

          <label
            title="Pick any custom color"
            className="relative flex h-7 w-7 cursor-pointer items-center justify-center rounded-full border text-[10px] font-bold overflow-hidden"
            style={{
              borderColor: 'var(--chill-border-strong)',
              background: 'conic-gradient(#ff6b6b, #ffd93d, #6bcb77, #4d96ff, #9d86ff, #ff6b6b)',
            }}
          >
            <input
              type="color"
              value={effectiveAccent}
              onChange={(e) => setCustomAccent(e.target.value)}
              aria-label="Custom accent hex color"
              className="absolute inset-0 opacity-0 cursor-pointer"
            />
          </label>
        </div>
      </div>

      {/* Surface Atmosphere Toggles */}
      <div className="space-y-2">
        <h3 className="text-[11px] font-bold uppercase tracking-wider px-0.5" style={{ color: 'var(--chill-text-muted)' }}>
          {t('visualEffects')}
        </h3>

        <button
          type="button"
          onClick={() => setGrainEnabled(!prefs.grainEnabled)}
          className="glass-panel flex w-full items-center justify-between rounded-2xl p-3 text-left"
        >
          <div className="flex items-center gap-2.5 min-w-0">
            <Sparkles className="h-4 w-4 shrink-0" style={{ color: 'var(--chill-accent)' }} />
            <div className="min-w-0">
              <div className="text-xs font-semibold" style={{ color: 'var(--chill-text)' }}>
                {t('analogGrain')}
              </div>
              <div className="text-[10px] truncate" style={{ color: 'var(--chill-text-muted)' }}>
                {t('analogGrainDesc')}
              </div>
            </div>
          </div>
          <TogglePill on={prefs.grainEnabled} />
        </button>

        <button
          type="button"
          onClick={() => setGlassEnabled(!prefs.glassEnabled)}
          className="glass-panel flex w-full items-center justify-between rounded-2xl p-3 text-left"
        >
          <div className="flex items-center gap-2.5 min-w-0">
            <Layers className="h-4 w-4 shrink-0" style={{ color: 'var(--chill-live)' }} />
            <div className="min-w-0">
              <div className="text-xs font-semibold" style={{ color: 'var(--chill-text)' }}>
                {t('frostedGlass')}
              </div>
              <div className="text-[10px] truncate" style={{ color: 'var(--chill-text-muted)' }}>
                {t('frostedGlassDesc')}
              </div>
            </div>
          </div>
          <TogglePill on={prefs.glassEnabled} />
        </button>
      </div>
    </div>
  );
}

export function TogglePill({ on }: { on: boolean }) {
  return (
    <span
      className="inline-flex h-5 w-9 shrink-0 items-center rounded-full p-0.5 transition-colors"
      style={{ backgroundColor: on ? 'var(--chill-accent)' : 'var(--chill-border-strong)' }}
    >
      <span
        className="h-4 w-4 rounded-full bg-white shadow-sm transition-transform"
        style={{ transform: on ? 'translateX(16px)' : 'translateX(0px)' }}
      />
    </span>
  );
}
