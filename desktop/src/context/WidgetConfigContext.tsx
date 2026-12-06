import { createContext, useContext, useState, useEffect, useCallback, type ReactNode } from 'react';
import { DEFAULT_WIDGET_CONFIG } from '@/constants';
import { tauriBridge } from '@/services/tauriBridge';
import type { WidgetConfig } from '@/types';

interface WidgetConfigContextValue {
  config: WidgetConfig;
  updateConfig: (patch: Partial<WidgetConfig>) => Promise<void>;
  toggleWidget: () => Promise<void>;
}

const WidgetConfigContext = createContext<WidgetConfigContextValue | null>(null);

export function WidgetConfigProvider({ children }: { children: ReactNode }) {
  const [config, setConfig] = useState<WidgetConfig>(DEFAULT_WIDGET_CONFIG);

  useEffect(() => {
    let active = true;
    let unlisten: (() => void) | null = null;

    tauriBridge
      .getWidgetConfig()
      .then((saved) => {
        if (active && saved) setConfig(saved);
      })
      .catch(() => {});

    tauriBridge
      .onWidgetConfigUpdated((updated) => {
        if (active && updated) setConfig(updated);
      })
      .then((fn) => {
        if (active) unlisten = fn;
        else fn();
      })
      .catch(() => {});

    return () => {
      active = false;
      unlisten?.();
    };
  }, []);

  const updateConfig = useCallback(
    async (patch: Partial<WidgetConfig>) => {
      const next: WidgetConfig = { ...config, ...patch };
      setConfig(next);
      try {
        const persisted = await tauriBridge.setWidgetConfig(next);
        if (persisted) setConfig(persisted);
      } catch {
        // Keep optimistic state if bridge unavailable
      }
    },
    [config]
  );

  const toggleWidget = useCallback(async () => {
    try {
      const enabled = await tauriBridge.toggleWidget();
      setConfig((prev) => ({ ...prev, enabled }));
    } catch {
      setConfig((prev) => ({ ...prev, enabled: !prev.enabled }));
    }
  }, []);

  return (
    <WidgetConfigContext.Provider value={{ config, updateConfig, toggleWidget }}>
      {children}
    </WidgetConfigContext.Provider>
  );
}

export function useWidgetConfig() {
  const ctx = useContext(WidgetConfigContext);
  if (!ctx) throw new Error('useWidgetConfig must be used within WidgetConfigProvider');
  return ctx;
}
