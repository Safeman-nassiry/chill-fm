import React from 'react';
import ReactDOM from 'react-dom/client';
import { QueryClientProvider } from '@tanstack/react-query';
import { queryClient } from '@/lib/queryClient';
import { I18nProvider } from '@/i18n/I18nProvider';
import { ThemeProvider } from '@/components/theme/ThemeProvider';
import { WidgetConfigProvider } from '@/context/WidgetConfigContext';
import { PlayerProvider } from '@/context/PlayerContext';
import { App } from './App';
import '@/styles/globals.css';

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <QueryClientProvider client={queryClient}>
      <I18nProvider>
        <ThemeProvider>
          <WidgetConfigProvider>
            <PlayerProvider>
              <App />
            </PlayerProvider>
          </WidgetConfigProvider>
        </ThemeProvider>
      </I18nProvider>
    </QueryClientProvider>
  </React.StrictMode>
);
