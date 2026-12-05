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
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-3">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 bg-black/60 backdrop-blur-[2px]"
          />

          <motion.div
            initial={{ opacity: 0, y: 20, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 20, scale: 0.97 }}
            transition={{ duration: 0.18 }}
            role="dialog"
            aria-modal="true"
            aria-label={t('selectCountry')}
            className="relative z-10 flex max-h-[82%] w-full flex-col rounded-2xl border shadow-studio overflow-hidden"
            style={{
              backgroundColor: 'var(--chill-bg)',
              borderColor: 'var(--chill-border-strong)',
            }}
          >
            <div
              className="flex items-center justify-between px-4 py-3 border-b"
              style={{ borderColor: 'var(--chill-border)' }}
            >
              <h2 className="text-sm font-bold" style={{ color: 'var(--chill-text)' }}>
                {t('selectCountry')}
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

            <div className="p-3 pb-2">
              <div className="relative">
                <Search
                  className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2"
                  style={{ color: 'var(--chill-text-muted)' }}
                />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder={t('searchCountries')}
                  autoFocus
                  className="w-full rounded-xl py-2 pl-9 pr-3 text-xs border focus:outline-none"
                  style={{
                    backgroundColor: 'var(--chill-surface)',
                    borderColor: 'var(--chill-border-strong)',
                    color: 'var(--chill-text)',
                  }}
                />
              </div>
            </div>

            <div className="flex-1 overflow-y-auto px-3 pb-3 space-y-1">
              <button
                type="button"
                onClick={() => handleChoose(null)}
                className="flex w-full items-center justify-between rounded-xl px-3 py-2.5 text-left text-xs font-semibold transition-colors"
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
                      className="flex w-full items-center justify-between rounded-xl px-3 py-2 text-left text-xs transition-colors hover:bg-[var(--chill-surface-hover)]"
                      style={
                        active
                          ? { backgroundColor: 'var(--chill-accent)', color: 'var(--chill-accent-fg)' }
                          : { color: 'var(--chill-text)' }
                      }
                    >
                      <span className="flex items-center gap-2 min-w-0">
                        <span className="text-sm">{countryCodeToFlag(country.iso_3166_1)}</span>
                        <span className="truncate font-medium">{country.name}</span>
                      </span>
                      <span className="shrink-0 text-[11px] tabular-nums opacity-75">
                        {country.stationcount.toLocaleString()}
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
