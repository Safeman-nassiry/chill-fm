import { useState, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Globe, Search, X, Check, Loader2 } from 'lucide-react';
import { useI18n } from '@/i18n/I18nProvider';
import { countryCodeToFlag } from '@/utils';
import type { Country } from '@/types';

interface CountryModalProps {
  isOpen: boolean;
  onClose: () => void;
  countries: Country[];
  isLoading: boolean;
  selectedCountry: string | null;
  onSelect: (country: string | null) => void;
}

export function CountryModal({
  isOpen,
  onClose,
  countries,
  isLoading,
  selectedCountry,
  onSelect,
}: CountryModalProps) {
  const { t } = useI18n();
  const [search, setSearch] = useState('');

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return countries.slice(0, 120);
    return countries.filter((c) => c.name.toLowerCase().includes(q)).slice(0, 120);
  }, [countries, search]);

  const handleChoose = (name: string | null) => {
    onSelect(name);
    setSearch('');
    onClose();
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 bg-black/60 backdrop-blur-[3px]"
          />

          <motion.div
            initial={{ opacity: 0, y: 16, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 16, scale: 0.97 }}
            transition={{ duration: 0.18 }}
            role="dialog"
            aria-modal="true"
            aria-label={t('selectCountry')}
            className="studio-canvas relative z-10 flex h-[86%] w-full flex-col rounded-3xl border shadow-studio overflow-hidden"
            style={{ borderColor: 'var(--chill-border-strong)' }}
          >
            <div
              className="flex items-center justify-between px-4 py-3.5 border-b"
              style={{ borderColor: 'var(--chill-border)' }}
            >
              <h2 className="text-base font-extrabold tracking-tight" style={{ color: 'var(--chill-text)' }}>
                {t('selectCountry')}
              </h2>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close"
                className="glass-panel flex h-8 w-8 items-center justify-center rounded-full hover:bg-[var(--chill-surface-hover)]"
                style={{ color: 'var(--chill-text-muted)' }}
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="px-4 py-2.5">
              <div className="relative">
                <Search
                  className="pointer-events-none absolute left-3 top-1/2 z-10 h-4 w-4 -translate-y-1/2"
                  style={{ color: 'var(--chill-text-muted)' }}
                />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder={t('searchCountries')}
                  autoFocus
                  className="glass-panel w-full rounded-2xl py-2.5 pl-9 pr-3 text-xs font-medium focus:outline-none"
                  style={{ color: 'var(--chill-text)' }}
                />
              </div>
            </div>

            {/* Editorial Swiss Country List inspired by Reference #6 */}
            <div className="flex-1 overflow-y-auto px-4 pb-4 space-y-1">
              <button
                type="button"
                onClick={() => handleChoose(null)}
                className="flex w-full items-center justify-between rounded-2xl px-3.5 py-2.5 text-left text-xs font-bold transition-colors mb-2"
                style={
                  selectedCountry === null
                    ? { backgroundColor: 'var(--chill-accent)', color: 'var(--chill-accent-fg)' }
                    : { backgroundColor: 'var(--chill-surface)', color: 'var(--chill-text)' }
                }
              >
                <span className="inline-flex items-center gap-2">
                  <Globe className="h-4 w-4" />
                  {t('allCountriesLong')}
                </span>
                {selectedCountry === null && <Check className="h-4 w-4" />}
              </button>

              {isLoading ? (
                <div className="flex justify-center py-8">
                  <Loader2 className="h-5 w-5 animate-spin" style={{ color: 'var(--chill-accent)' }} />
                </div>
              ) : filtered.length === 0 ? (
                <p className="py-6 text-center text-xs" style={{ color: 'var(--chill-text-muted)' }}>
                  {t('noCountriesFound')}
                </p>
              ) : (
                filtered.map((country) => {
                  const active = selectedCountry === country.name;
                  return (
                    <button
                      key={`${country.iso_3166_1}-${country.name}`}
                      type="button"
                      onClick={() => handleChoose(country.name)}
                      className="flex w-full items-baseline justify-between gap-2 rounded-2xl px-3 py-2 text-left transition-colors hover:bg-[var(--chill-surface-hover)]"
                      style={
                        active
                          ? { backgroundColor: 'var(--chill-accent-soft)', color: 'var(--chill-accent)' }
                          : { color: 'var(--chill-text)' }
                      }
                    >
                      <span className="flex items-baseline gap-2 min-w-0">
                        <span className="text-xs opacity-75 shrink-0">{countryCodeToFlag(country.iso_3166_1)}</span>
                        <span className="truncate text-[16px] font-bold tracking-tight">
                          {country.name}
                        </span>
                      </span>
                      <span
                        className="shrink-0 text-[11px] font-semibold tabular-nums"
                        style={{ color: active ? 'var(--chill-accent)' : 'var(--chill-text-muted)' }}
                      >
                        ({country.stationcount.toLocaleString()})
                      </span>
                    </button>
                  );
                })
              )}
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
