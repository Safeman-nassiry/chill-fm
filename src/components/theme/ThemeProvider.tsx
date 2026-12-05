/* eslint-disable react-refresh/only-export-components */
import { createContext, useContext, useState, useEffect, useCallback, type ReactNode } from 'react';
import { applyThemeTokens, resolveAppearance } from '@/constants/themes';
import { SettingsStorage } from '@/storage/chromeStorage';
import type { AccentId, AppearanceMode } from '@/types';

interface ThemeContextValue {
  appearance: AppearanceMode;
  resolvedTheme: 'dark' | 'light';
  accent: AccentId;
  setAppearance: (mode: AppearanceMode) => Promise<void>;
  toggleQuickTheme: () => Promise<void>;
  setAccent: (accent: AccentId) => Promise<void>;
}

const ThemeContext = createContext<ThemeContextValue | null>(null);

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [appearance, setAppearanceState] = useState<AppearanceMode>('dark');
  const [accent, setAccentState] = useState<AccentId>('amber');
  const [resolvedTheme, setResolvedTheme] = useState<'dark' | 'light'>('dark');

  useEffect(() => {
    Promise.all([SettingsStorage.getAppearance(), SettingsStorage.getAccent()]).then(
      ([savedAppearance, savedAccent]) => {
        setAppearanceState(savedAppearance);
        setAccentState(savedAccent);
        const resolved = resolveAppearance(savedAppearance);
        setResolvedTheme(resolved);
        applyThemeTokens(resolved, savedAccent);
      }
    );
  }, []);

  useEffect(() => {
    const resolved = resolveAppearance(appearance);
    setResolvedTheme(resolved);
    applyThemeTokens(resolved, accent);

    if (appearance !== 'system' || !window.matchMedia) return;
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    const onChange = () => {
      const next = mq.matches ? 'dark' : 'light';
      setResolvedTheme(next);
      applyThemeTokens(next, accent);
    };
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, [appearance, accent]);

  const setAppearance = useCallback(async (mode: AppearanceMode) => {
    setAppearanceState(mode);
    await SettingsStorage.setAppearance(mode);
  }, []);

  const toggleQuickTheme = useCallback(async () => {
    const next: AppearanceMode = resolvedTheme === 'dark' ? 'light' : 'dark';
    setAppearanceState(next);
    await SettingsStorage.setAppearance(next);
  }, [resolvedTheme]);

  const setAccent = useCallback(async (nextAccent: AccentId) => {
    setAccentState(nextAccent);
    await SettingsStorage.setAccent(nextAccent);
  }, []);

  return (
    <ThemeContext.Provider
      value={{
        appearance,
        resolvedTheme,
        accent,
        setAppearance,
        toggleQuickTheme,
        setAccent,
      }}
    >
      {children}
    </ThemeContext.Provider>
  );
}

export function useThemeContext() {
  const ctx = useContext(ThemeContext);
  if (!ctx) throw new Error('useThemeContext must be used inside ThemeProvider');
  return ctx;
}
