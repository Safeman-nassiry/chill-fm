import React from 'react';
import ReactDOM from 'react-dom/client';
import { DesktopWidgetApp } from './DesktopWidgetApp';
import '@/styles/globals.css';

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <DesktopWidgetApp />
  </React.StrictMode>
);
