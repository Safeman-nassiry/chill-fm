import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  X,
  ArrowLeft,
  ArrowRight,
  ChevronRight,
  ChevronLeft,
  Palette,
  Languages,
  SlidersHorizontal,
  Compass,
  LifeBuoy,
  HeartHandshake,
  Info,
  Check,
} from 'lucide-react';
import { useI18n, LANGUAGES } from '@/i18n/I18nProvider';
import { useThemeContext } from '@/components/theme/ThemeProvider';
import { usePlayer } from '@/hooks/usePlayer';
import { STUDIO_THEMES } from '@/constants/themes';
import { APP_VERSION } from '@/constants';
import { AppearanceSubPage } from './AppearanceSubPage';
import { AudioSubPage } from './AudioSubPage';
import { DiscoverySubPage } from './DiscoverySubPage';
import { SupportSubPage, DonateSubPage, AboutSubPage } from './SupportDonateAboutPages';

export type SettingsRoute =
  | 'hub'
  | 'appearance'
  | 'language'
  | 'audio'
  | 'discovery'
  | 'support'
  | 'donate'
  | 'about';

interface SettingsDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  selectedCountry: string | null;
  onOpenCountryModal: () => void;
  initialRoute?: SettingsRoute;
}

export function SettingsDrawer({
  isOpen,
  onClose,
  selectedCountry,
  onOpenCountryModal,
  initialRoute = 'hub',
}: SettingsDrawerProps) {
  const { t, lang, setLang, dir } = useI18n();
  const { prefs } = useThemeContext();
  const { ambientType, customStations } = usePlayer();
  const [route, setRoute] = useState<SettingsRoute>(initialRoute);

  useEffect(() => {
    if (isOpen) setRoute(initialRoute);
  }, [isOpen, initialRoute]);

  const currentTheme = STUDIO_THEMES[prefs.themeId] ?? STUDIO_THEMES.nocturne;
  const currentLangLabel = LANGUAGES.find((l) => l.code === lang)?.label ?? 'English';
  const BackIcon = dir === 'rtl' ? ArrowRight : ArrowLeft;
  const ForwardChevron = dir === 'rtl' ? ChevronLeft : ChevronRight;

  const sections: {
    id: Exclude<SettingsRoute, 'hub'>;
    title: string;
    desc: string;
    icon: typeof Palette;
    badge?: string;
    tint: string;
  }[] = [
    {
      id: 'appearance',
      title: t('secAppearance'),
      desc: t('secAppearanceDesc'),
      icon: Palette,
      badge: currentTheme.name,
      tint: 'var(--chill-accent)',
    },
    {
      id: 'language',
      title: t('secLanguage'),
      desc: t('secLanguageDesc'),
      icon: Languages,
      badge: currentLangLabel,
      tint: 'var(--chill-live)',
    },
    {
      id: 'audio',
      title: t('secAudio'),
      desc: t('secAudioDesc'),
      icon: SlidersHorizontal,
      badge: ambientType !== 'off' ? t(`ambient${ambientType[0].toUpperCase()}${ambientType.slice(1)}`) : undefined,
      tint: 'var(--chill-accent)',
    },
    {
      id: 'discovery',
      title: t('secDiscovery'),
      desc: t('secDiscoveryDesc'),
      icon: Compass,
      badge: customStations.length > 0 ? `${customStations.length}` : selectedCountry ?? undefined,
      tint: 'var(--chill-live)',
    },
    {
      id: 'support',
      title: t('secSupport'),
      desc: t('secSupportDesc'),
      icon: LifeBuoy,
      tint: 'var(--chill-text-muted)',
    },
    {
      id: 'donate',
      title: t('secDonate'),
      desc: t('secDonateDesc'),
      icon: HeartHandshake,
      tint: 'var(--chill-danger)',
    },
    {
      id: 'about',
      title: t('secAbout'),
      desc: t('secAboutDesc'),
      icon: Info,
      badge: `v${APP_VERSION}`,
      tint: 'var(--chill-text-muted)',
    },
  ];

  const pageTitle =
    route === 'hub' ? t('settings') : sections.find((s) => s.id === route)?.title ?? t('settings');

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: 12 }}
          transition={{ duration: 0.18, ease: 'easeOut' }}
          role="dialog"
          aria-modal="true"
          aria-label={pageTitle}
          className="studio-canvas studio-grain fixed inset-0 z-50 flex flex-col overflow-hidden"
        >
          {/* Hierarchical Header */}
          <header
            className="relative z-10 flex items-center justify-between px-4 py-3 border-b shrink-0"
            style={{ borderColor: 'var(--chill-border)' }}
          >
            <div className="flex items-center gap-2 min-w-0">
              {route !== 'hub' && (
                <button
                  type="button"
                  onClick={() => setRoute('hub')}
                  aria-label={t('back')}
                  className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border transition-colors hover:bg-[var(--chill-surface-hover)]"
                  style={{
                    backgroundColor: 'var(--chill-surface)',
                    borderColor: 'var(--chill-border)',
                    color: 'var(--chill-text)',
                  }}
                >
                  <BackIcon className="h-4 w-4" />
                </button>
              )}
              <div className="min-w-0">
                <h2 className="truncate text-[15px] font-extrabold tracking-tight" style={{ color: 'var(--chill-text)' }}>
                  {pageTitle}
                </h2>
                {route === 'hub' && (
                  <p className="text-[11px] truncate" style={{ color: 'var(--chill-text-muted)' }}>
                    {t('settingsSubtitle')}
                  </p>
                )}
              </div>
            </div>

            <button
              type="button"
              onClick={onClose}
              aria-label="Close"
              className="glass-panel flex h-8 w-8 shrink-0 items-center justify-center rounded-full transition-colors hover:bg-[var(--chill-surface-hover)]"
              style={{ color: 'var(--chill-text-muted)' }}
            >
              <X className="h-4 w-4" />
            </button>
          </header>

          {/* Animated Sub-Page Viewport */}
          <div className="relative z-10 flex-1 overflow-y-auto px-4 py-3">
            <AnimatePresence mode="wait">
              <motion.div
                key={route}
                initial={{ opacity: 0, x: route === 'hub' ? -10 : 12 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: route === 'hub' ? 10 : -12 }}
                transition={{ duration: 0.16 }}
              >
                {route === 'hub' && (
                  <div className="space-y-2">
                    {sections.map((item) => {
                      const Icon = item.icon;
                      return (
                        <button
                          key={item.id}
                          type="button"
                          onClick={() => setRoute(item.id)}
                          className="glass-panel group flex w-full items-center gap-3 rounded-2xl p-3 text-left transition-all hover:bg-[var(--chill-surface-hover)] active:scale-[0.99]"
                        >
                          <div
                            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl"
                            style={{
                              backgroundColor: 'var(--chill-surface-soft)',
                              color: item.tint,
                            }}
                          >
                            <Icon className="h-[18px] w-[18px]" />
                          </div>

                          <div className="min-w-0 flex-1">
                            <div className="text-[13px] font-bold leading-snug" style={{ color: 'var(--chill-text)' }}>
                              {item.title}
                            </div>
                            <div className="truncate text-[11px]" style={{ color: 'var(--chill-text-muted)' }}>
                              {item.desc}
                            </div>
                          </div>

                          <div className="flex items-center gap-1.5 shrink-0">
                            {item.badge && (
                              <span
                                className="max-w-[92px] truncate rounded-full px-2 py-0.5 text-[10px] font-semibold"
                                style={{
                                  backgroundColor: 'var(--chill-surface-soft)',
                                  color: 'var(--chill-text-muted)',
                                }}
                              >
                                {item.badge}
                              </span>
                            )}
                            <ForwardChevron className="h-4 w-4 opacity-60 group-hover:opacity-100" style={{ color: 'var(--chill-text-muted)' }} />
                          </div>
                        </button>
                      );
                    })}
                  </div>
                )}

                {route === 'appearance' && <AppearanceSubPage />}

                {route === 'language' && (
                  <div className="space-y-2">
                    {LANGUAGES.map((l) => {
                      const active = lang === l.code;
                      return (
                        <button
                          key={l.code}
                          type="button"
                          onClick={() => setLang(l.code)}
                          className="glass-panel flex w-full items-center justify-between rounded-2xl p-3.5 text-left transition-all hover:bg-[var(--chill-surface-hover)]"
                          style={{
                            borderColor: active ? 'var(--chill-accent)' : undefined,
                            boxShadow: active ? '0 0 0 1px var(--chill-accent)' : undefined,
                          }}
                        >
                          <div>
                            <div className="text-sm font-bold" style={{ color: 'var(--chill-text)' }}>
                              {l.label}
                            </div>
                            <div className="text-[11px]" style={{ color: 'var(--chill-text-muted)' }}>
                              {l.nativeSub}
                            </div>
                          </div>
                          {active && (
                            <span
                              className="flex h-6 w-6 items-center justify-center rounded-full"
                              style={{ backgroundColor: 'var(--chill-accent)', color: 'var(--chill-accent-fg)' }}
                            >
                              <Check className="h-3.5 w-3.5" strokeWidth={3} />
                            </span>
                          )}
                        </button>
                      );
                    })}
                  </div>
                )}

                {route === 'audio' && <AudioSubPage />}

                {route === 'discovery' && (
                  <DiscoverySubPage
                    selectedCountry={selectedCountry}
                    onOpenCountryModal={onOpenCountryModal}
                  />
                )}

                {route === 'support' && <SupportSubPage />}
                {route === 'donate' && <DonateSubPage />}
                {route === 'about' && <AboutSubPage />}
              </motion.div>
            </AnimatePresence>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
