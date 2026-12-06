import { createContext, useContext, useState, useEffect, useCallback, type ReactNode } from 'react';
import { applyStudioTheme, DEFAULT_THEME_PREFS, resolveStudioTheme } from '@/constants/themes';
import { SettingsStorage } from '@/storage/desktopStorage';
import type { StudioThemeId, ThemePreferences } from '@/types';

interface ThemeContextValue {
  prefs: ThemePreferences;
  resolvedMode: 'dark' | 'light';
  setThemeId: (id: StudioThemeId) => Promise<void>;
  toggleQuickDarkLight: () => Promise<void>;
  resetTheme: () => Promise<void>;
}

const ThemeContext = createContext<ThemeContextValue | null>(null);

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [prefs, setPrefs] = useState<ThemePreferences>(DEFAULT_THEME_PREFS);

  useEffect(() => {
    SettingsStorage.getThemePrefs().then((saved) => {
      setPrefs(saved);
      applyStudioTheme(saved);
    });
  }, []);

  useEffect(() => {
    applyStudioTheme(prefs);
  }, [prefs]);

  const persist = useCallback(async (next: ThemePreferences) => {
    setPrefs(next);
    await SettingsStorage.setThemePrefs(next);
  }, []);

  const setThemeId = useCallback(
    async (themeId: StudioThemeId) => {
      await persist({ ...prefs, themeId });
    },
    [prefs, persist]
  );

  const toggleQuickDarkLight = useCallback(async () => {
    const current = resolveStudioTheme(prefs.themeId, 'daylight');
    const nextId: StudioThemeId = current.mode === 'light' ? 'obsidian' : 'daylight';
    await persist({ ...prefs, themeId: nextId });
  }, [prefs, persist]);

  const resetTheme = useCallback(async () => {
    await persist(DEFAULT_THEME_PREFS);
  }, [persist]);

  const resolvedMode = resolveStudioTheme(prefs.themeId, 'daylight').mode;

  return (
    <ThemeContext.Provider
      value={{
        prefs,
        resolvedMode,
        setThemeId,
        toggleQuickDarkLight,
        resetTheme,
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
