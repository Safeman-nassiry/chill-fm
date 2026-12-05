import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  X,
  Moon,
  Sun,
  Monitor,
  Languages,
  ShieldCheck,
  Keyboard,
  Volume2,
  ExternalLink,
  RefreshCw,
  Info,
} from 'lucide-react';
import { useThemeContext } from '@/components/theme/ThemeProvider';
import { ACCENT_PALETTES } from '@/constants/themes';
import { useI18n, LANGUAGES } from '@/i18n/I18nProvider';
import { BlockedStorage, SettingsStorage } from '@/storage/chromeStorage';
import { soundManager } from '@/services/soundManager';
import { APP_NAME, APP_VERSION, GITHUB_ISSUES_URL } from '@/constants';
import type { AccentId, AppearanceMode } from '@/types';

interface SettingsDrawerProps {
  isOpen: boolean;
  onClose: () => void;
}

export function SettingsDrawer({ isOpen, onClose }: SettingsDrawerProps) {
  const { t, lang, setLang } = useI18n();
  const { appearance, setAppearance, accent, setAccent, resolvedTheme } = useThemeContext();
  const [uiSounds, setUiSounds] = useState(true);
  const [blockedCount, setBlockedCount] = useState(0);

  useEffect(() => {
    if (!isOpen) return;
    SettingsStorage.getUiSounds().then(setUiSounds);
    BlockedStorage.getBlocked().then((ids) => setBlockedCount(ids.length));
  }, [isOpen]);

  const handleToggleSounds = async () => {
    const next = !uiSounds;
    setUiSounds(next);
    soundManager.setMuted(!next);
    await SettingsStorage.setUiSounds(next);
    if (next) soundManager.play('play');
  };

  const handleUnblockAll = async () => {
    await BlockedStorage.unblockAll();
    setBlockedCount(0);
  };

  const appearanceOptions: { id: AppearanceMode; label: string; icon: typeof Moon }[] = [
    { id: 'dark', label: t('dark'), icon: Moon },
    { id: 'light', label: t('light'), icon: Sun },
    { id: 'system', label: t('system'), icon: Monitor },
  ];

  const shortcuts = [
    { key: 'Space', label: `${t('play')} / ${t('pause')}` },
    { key: 'Shift + → / ←', label: `${t('nextStation')} / ${t('previousStation')}` },
    { key: '↑ / ↓', label: 'Volume' },
    { key: 'M', label: `${t('mute')} / ${t('unmute')}` },
    { key: 'Ctrl + K', label: t('search') },
  ];

  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-50">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 bg-black/55 backdrop-blur-[2px]"
          />

          <motion.aside
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ type: 'spring', stiffness: 420, damping: 34 }}
            role="dialog"
            aria-modal="true"
            aria-label={t('settings')}
            className="fixed right-0 top-0 bottom-0 z-10 flex w-[88%] max-w-[330px] flex-col border-l shadow-studio"
            style={{
              backgroundColor: 'var(--chill-bg)',
              borderColor: 'var(--chill-border-strong)',
            }}
          >
            {/* Header */}
            <div
              className="flex items-center justify-between px-4 py-3 border-b shrink-0"
              style={{ borderColor: 'var(--chill-border)' }}
            >
              <h2 className="text-sm font-bold" style={{ color: 'var(--chill-text)' }}>
                {t('settings')}
              </h2>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close"
                className="flex h-7 w-7 items-center justify-center rounded-full hover:bg-[var(--chill-surface-hover)]"
                style={{ color: 'var(--chill-text-muted)' }}
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Body */}
            <div className="flex-1 overflow-y-auto p-4 space-y-5">
              {/* Appearance */}
              <section className="space-y-2">
                <h3
                  className="text-[11px] font-bold uppercase tracking-wider"
                  style={{ color: 'var(--chill-text-muted)' }}
                >
                  {t('appearance')}
                </h3>
                <div
                  className="grid grid-cols-3 gap-1 rounded-xl p-1 border"
                  style={{
                    backgroundColor: 'var(--chill-surface)',
                    borderColor: 'var(--chill-border)',
                  }}
                >
                  {appearanceOptions.map((opt) => {
                    const Icon = opt.icon;
                    const active = appearance === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => setAppearance(opt.id)}
                        className="flex items-center justify-center gap-1.5 rounded-lg py-1.5 text-xs font-semibold transition-all"
                        style={
                          active
                            ? { backgroundColor: 'var(--chill-accent)', color: 'var(--chill-accent-fg)' }
                            : { color: 'var(--chill-text-muted)' }
                        }
                      >
                        <Icon className="h-3.5 w-3.5" />
                        {opt.label}
                      </button>
                    );
                  })}
                </div>
              </section>

              {/* Studio Accent */}
              <section className="space-y-2">
                <h3
                  className="text-[11px] font-bold uppercase tracking-wider"
                  style={{ color: 'var(--chill-text-muted)' }}
                >
                  {t('accentColor')}
                </h3>
                <div className="flex items-center justify-between gap-2">
                  {(Object.keys(ACCENT_PALETTES) as AccentId[]).map((id) => {
                    const palette = ACCENT_PALETTES[id];
                    const swatch = resolvedTheme === 'dark' ? palette.dark : palette.light;
                    const active = accent === id;
                    return (
                      <button
                        key={id}
                        type="button"
                        onClick={() => setAccent(id)}
                        title={palette.label}
                        aria-label={palette.label}
                        className="flex h-10 flex-1 items-center justify-center rounded-xl border transition-transform active:scale-95"
                        style={{
                          backgroundColor: 'var(--chill-surface)',
                          borderColor: active ? swatch : 'var(--chill-border)',
                          boxShadow: active ? `0 0 0 1px ${swatch}` : undefined,
                        }}
                      >
                        <span className="h-5 w-5 rounded-full" style={{ backgroundColor: swatch }} />
                      </button>
                    );
                  })}
                </div>
              </section>

              {/* Language */}
              <section className="space-y-2">
                <h3
                  className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider"
                  style={{ color: 'var(--chill-text-muted)' }}
                >
                  <Languages className="h-3.5 w-3.5" />
                  {t('language')}
                </h3>
                <div className="flex flex-wrap gap-1.5">
                  {LANGUAGES.map((l) => (
                    <button
                      key={l.code}
                      type="button"
                      onClick={() => setLang(l.code)}
                      className="rounded-xl px-3 py-1.5 text-xs font-semibold border transition-colors"
                      style={
                        lang === l.code
                          ? {
                              backgroundColor: 'var(--chill-accent)',
                              borderColor: 'var(--chill-accent)',
                              color: 'var(--chill-accent-fg)',
                            }
                          : {
                              backgroundColor: 'var(--chill-surface)',
                              borderColor: 'var(--chill-border)',
                              color: 'var(--chill-text)',
                            }
                      }
                    >
                      {l.label}
                    </button>
                  ))}
                </div>
              </section>

              {/* UI Sounds + Blocked Stations */}
              <section className="space-y-2">
                <button
                  type="button"
                  onClick={handleToggleSounds}
                  className="flex w-full items-center justify-between rounded-2xl p-3 border text-left"
                  style={{
                    backgroundColor: 'var(--chill-surface)',
                    borderColor: 'var(--chill-border)',
                  }}
                >
                  <div className="flex items-center gap-2.5">
                    <Volume2 className="h-4 w-4" style={{ color: 'var(--chill-accent)' }} />
                    <div>
                      <div className="text-xs font-semibold" style={{ color: 'var(--chill-text)' }}>
                        {t('uiSounds')}
                      </div>
                      <div className="text-[10px]" style={{ color: 'var(--chill-text-muted)' }}>
                        {t('uiSoundsDesc')}
                      </div>
                    </div>
                  </div>
                  <span
                    className="inline-flex h-5 w-9 items-center rounded-full p-0.5 transition-colors"
                    style={{
                      backgroundColor: uiSounds ? 'var(--chill-accent)' : 'var(--chill-border-strong)',
                    }}
                  >
                    <span
                      className="h-4 w-4 rounded-full bg-white transition-transform"
                      style={{ transform: uiSounds ? 'translateX(16px)' : 'translateX(0px)' }}
                    />
                  </span>
                </button>

                <div
                  className="flex items-center justify-between rounded-2xl p-3 border"
                  style={{
                    backgroundColor: 'var(--chill-surface)',
                    borderColor: 'var(--chill-border)',
                  }}
                >
                  <div>
                    <div className="text-xs font-semibold" style={{ color: 'var(--chill-text)' }}>
                      {t('blockedStations')} ({blockedCount})
                    </div>
                    <div className="text-[10px]" style={{ color: 'var(--chill-text-muted)' }}>
                      {blockedCount === 0 ? t('noBlockedStations') : t('blockedStationsDesc')}
                    </div>
                  </div>
                  {blockedCount > 0 && (
                    <button
                      type="button"
                      onClick={handleUnblockAll}
                      className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-[11px] font-semibold"
                      style={{
                        backgroundColor: 'var(--chill-accent-soft)',
                        color: 'var(--chill-accent)',
                      }}
                    >
                      <RefreshCw className="h-3 w-3" />
                      {t('unblockAll')}
                    </button>
                  )}
                </div>
              </section>

              {/* Keyboard Shortcuts */}
              <section className="space-y-2">
                <h3
                  className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider"
                  style={{ color: 'var(--chill-text-muted)' }}
                >
                  <Keyboard className="h-3.5 w-3.5" />
                  {t('shortcuts')}
                </h3>
                <div
                  className="rounded-2xl p-3 border space-y-1.5"
                  style={{
                    backgroundColor: 'var(--chill-surface)',
                    borderColor: 'var(--chill-border)',
                  }}
                >
                  {shortcuts.map((s) => (
                    <div key={s.key} className="flex items-center justify-between text-[11px]">
                      <span style={{ color: 'var(--chill-text-muted)' }}>{s.label}</span>
                      <kbd
                        className="rounded-md px-1.5 py-0.5 font-mono text-[10px] font-semibold"
                        style={{
                          backgroundColor: 'var(--chill-surface-soft)',
                          color: 'var(--chill-text)',
                        }}
                      >
                        {s.key}
                      </kbd>
                    </div>
                  ))}
                </div>
              </section>

              {/* Privacy & About */}
              <section
                className="rounded-2xl p-3.5 border space-y-2"
                style={{
                  backgroundColor: 'var(--chill-surface)',
                  borderColor: 'var(--chill-border)',
                }}
              >
                <div className="flex items-center gap-2">
                  <ShieldCheck className="h-4 w-4 shrink-0" style={{ color: 'var(--chill-live)' }} />
                  <span className="text-xs font-bold" style={{ color: 'var(--chill-text)' }}>
                    {t('privacyHeadline')}
                  </span>
                </div>
                <p className="text-[11px] leading-relaxed" style={{ color: 'var(--chill-text-muted)' }}>
                  {t('privacyText1')} {t('privacyText2')}
                </p>
                <p className="text-[11px] leading-relaxed" style={{ color: 'var(--chill-text-subtle)' }}>
                  {t('privacyText3')}
                </p>

                <div
                  className="pt-2 mt-2 border-t flex items-center justify-between"
                  style={{ borderColor: 'var(--chill-border)' }}
                >
                  <span className="inline-flex items-center gap-1 text-[11px] font-semibold" style={{ color: 'var(--chill-text-muted)' }}>
                    <Info className="h-3.5 w-3.5" />
                    {APP_NAME} v{APP_VERSION}
                  </span>
                  <a
                    href={GITHUB_ISSUES_URL}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 text-[11px] font-semibold hover:underline"
                    style={{ color: 'var(--chill-accent)' }}
                  >
                    <span>GitHub</span>
                    <ExternalLink className="h-3 w-3" />
                  </a>
                </div>
              </section>
            </div>
          </motion.aside>
        </div>
      )}
    </AnimatePresence>
  );
}
