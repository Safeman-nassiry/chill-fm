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
  Volume2,
  Link2,
  HeartHandshake,
  Check,
} from 'lucide-react';
import { useI18n, LANGUAGES } from '@/i18n/I18nProvider';
import { useThemeContext } from '@/components/theme/ThemeProvider';
import { STUDIO_THEMES } from '@/constants/themes';
import { APP_VERSION } from '@/constants';
import { LivingBackdrop } from '@/components/theme/LivingBackdrop';
import { AppearanceSubPage } from './AppearanceSubPage';
import { AudioSubPage } from './AudioSubPage';
import { DiscoverySubPage } from './DiscoverySubPage';
import { SupportAndAboutSubPage } from './SupportDonateAboutPages';

export type SettingsRoute = 'hub' | 'appearance' | 'language' | 'audio' | 'discovery' | 'support';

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
  const [route, setRoute] = useState<SettingsRoute>(initialRoute);

  useEffect(() => {
    if (isOpen) setRoute(initialRoute);
  }, [isOpen, initialRoute]);

  const currentTheme = STUDIO_THEMES[prefs.themeId] ?? STUDIO_THEMES.swiss;
  const currentLangLabel = LANGUAGES.find((l) => l.code === lang)?.label ?? 'English';
  const BackIcon = dir === 'rtl' ? ArrowRight : ArrowLeft;
  const ForwardChevron = dir === 'rtl' ? ChevronLeft : ChevronRight;

  const rows: {
    id: Exclude<SettingsRoute, 'hub'>;
    title: string;
    value?: string;
    icon: typeof Palette;
  }[] = [
    { id: 'appearance', title: t('secAppearance'), value: currentTheme.name, icon: Palette },
    { id: 'language', title: t('secLanguage'), value: currentLangLabel, icon: Languages },
    { id: 'audio', title: t('secAudio'), icon: Volume2 },
    { id: 'discovery', title: t('customStreams'), icon: Link2 },
    { id: 'support', title: t('secAbout'), value: `v${APP_VERSION}`, icon: HeartHandshake },
  ];

  const pageTitle =
    route === 'hub' ? t('settings') : rows.find((r) => r.id === route)?.title ?? t('settings');

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: 8 }}
          transition={{ duration: 0.16 }}
          role="dialog"
          aria-modal="true"
          aria-label={pageTitle}
          className="fixed inset-0 z-50 flex flex-col overflow-hidden"
          style={{ backgroundColor: 'var(--chill-bg)' }}
        >
          <LivingBackdrop themeId={prefs.themeId} />
          {/* Minimal Header */}
          <header
            className="relative z-10 flex h-[52px] shrink-0 items-center justify-between border-b px-6"
            style={{ borderColor: 'var(--chill-hairline)' }}
          >
            <div className="flex items-center gap-3 min-w-0">
              {route !== 'hub' && (
                <button
                  type="button"
                  onClick={() => setRoute('hub')}
                  aria-label={t('back')}
                  className="p-0.5 transition-opacity hover:opacity-55"
                  style={{ color: 'var(--chill-text)' }}
                >
                  <BackIcon className="h-[19px] w-[19px]" strokeWidth={1.7} />
                </button>
              )}
              <h2 className="truncate text-[15px] font-semibold" style={{ color: 'var(--chill-text)' }}>
                {pageTitle}
              </h2>
            </div>

            <button
              type="button"
              onClick={onClose}
              aria-label="Close"
              className="p-1 transition-opacity hover:opacity-55"
              style={{ color: 'var(--chill-text)' }}
            >
              <X className="h-[19px] w-[19px]" strokeWidth={1.65} />
            </button>
          </header>

          {/* Clean Sub-Page Body */}
          <div className="relative z-10 flex-1 overflow-y-auto px-6 pb-6 pt-2">
            <AnimatePresence mode="wait">
              <motion.div
                key={route}
                initial={{ opacity: 0, x: route === 'hub' ? -8 : 8 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: route === 'hub' ? 8 : -8 }}
                transition={{ duration: 0.14 }}
              >
                {route === 'hub' && (
                  <div>
                    {rows.map((row) => {
                      const Icon = row.icon;
                      return (
                        <button
                          key={row.id}
                          type="button"
                          onClick={() => setRoute(row.id)}
                          className="flex w-full items-center justify-between gap-3 border-b py-4 text-left transition-opacity hover:opacity-60"
                          style={{ borderColor: 'var(--chill-hairline)' }}
                        >
                          <div className="flex items-center gap-3.5 min-w-0">
                            <Icon
                              className="h-[19px] w-[19px] shrink-0"
                              strokeWidth={1.6}
                              style={{ color: 'var(--chill-text)' }}
                            />
                            <span className="truncate text-[14px] font-medium" style={{ color: 'var(--chill-text)' }}>
                              {row.title}
                            </span>
                          </div>

                          <div className="flex items-center gap-1.5 shrink-0">
                            {row.value && (
                              <span className="text-[12px]" style={{ color: 'var(--chill-text-muted)' }}>
                                {row.value}
                              </span>
                            )}
                            <ForwardChevron
                              className="h-4 w-4"
                              strokeWidth={1.6}
                              style={{ color: 'var(--chill-text-subtle)' }}
                            />
                          </div>
                        </button>
                      );
                    })}
                  </div>
                )}

                {route === 'appearance' && <AppearanceSubPage />}

                {route === 'language' && (
                  <div>
                    {LANGUAGES.map((l) => {
                      const active = lang === l.code;
                      return (
                        <button
                          key={l.code}
                          type="button"
                          onClick={() => setLang(l.code)}
                          className="flex w-full items-center justify-between border-b py-4 text-left transition-opacity hover:opacity-65"
                          style={{ borderColor: 'var(--chill-hairline)' }}
                        >
                          <span
                            className="text-[14px]"
                            style={{
                              color: 'var(--chill-text)',
                              fontWeight: active ? 600 : 400,
                            }}
                          >
                            {l.label}
                          </span>
                          {active && <Check className="h-4 w-4" strokeWidth={2} style={{ color: 'var(--chill-text)' }} />}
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

                {route === 'support' && <SupportAndAboutSubPage />}
              </motion.div>
            </AnimatePresence>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
