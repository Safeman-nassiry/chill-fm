import { invoke } from '@tauri-apps/api/core';
import { listen, type UnlistenFn } from '@tauri-apps/api/event';
import {
  DEFAULT_PLAYBACK_SNAPSHOT,
  DEFAULT_WIDGET_CONFIG,
  STORAGE_KEYS,
  TAURI_EVENTS,
} from '@/constants';
import type { PlaybackSnapshot, RemoteCommand, WidgetCommand, WidgetConfig } from '@/types';

export function isTauri(): boolean {
  return typeof window !== 'undefined' && '__TAURI_INTERNALS__' in window;
}

// Lightweight BroadcastChannel fallback when running in a standard browser preview
const PREVIEW_CHANNEL_NAME = 'chillfm-desktop-preview-v1';
const PREVIEW_SNAPSHOT_KEY = 'chill_fm_preview_playback_snapshot';

type PreviewMessage =
  | { type: 'playback-updated'; payload: PlaybackSnapshot }
  | { type: 'widget-config-updated'; payload: WidgetConfig }
  | { type: 'remote-command'; payload: RemoteCommand };

function getPreviewChannel(): BroadcastChannel | null {
  if (typeof window === 'undefined' || typeof BroadcastChannel === 'undefined') return null;
  try {
    return new BroadcastChannel(PREVIEW_CHANNEL_NAME);
  } catch {
    return null;
  }
}

function postPreviewMessage(msg: PreviewMessage): void {
  const ch = getPreviewChannel();
  if (!ch) return;
  try {
    ch.postMessage(msg);
  } finally {
    ch.close();
  }
}

function fallbackValidateStreamUrl(rawUrl: string): string {
  const trimmed = rawUrl.trim();
  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    throw new Error('Please enter a valid http:// or https:// stream URL.');
  }
  if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
    throw new Error('Only http:// and https:// stream URLs are supported.');
  }
  const host = parsed.hostname.toLowerCase();
  if (
    host === 'localhost' ||
    host === '127.0.0.1' ||
    host === '::1' ||
    host === '0.0.0.0' ||
    host.endsWith('.local') ||
    /^10\./.test(host) ||
    /^192\.168\./.test(host) ||
    /^172\.(1[6-9]|2\d|3[0-1])\./.test(host) ||
    /^169\.254\./.test(host)
  ) {
    throw new Error('Local or private network stream URLs are blocked for security.');
  }
  return parsed.toString();
}

export const tauriBridge = {
  isTauri,

  // ─── Persistent Storage Commands ───────────────────────────────────────
  async storageGet(key: string): Promise<string | null> {
    if (isTauri()) {
      return invoke<string | null>('storage_get', { key });
    }
    return window.localStorage.getItem(key);
  },

  async storageSet(key: string, value: string): Promise<void> {
    if (isTauri()) {
      await invoke<void>('storage_set', { key, value });
      return;
    }
    window.localStorage.setItem(key, value);
  },

  async storageRemove(key: string): Promise<void> {
    if (isTauri()) {
      await invoke<void>('storage_remove', { key });
      return;
    }
    window.localStorage.removeItem(key);
  },

  // ─── Stream Security Guard ─────────────────────────────────────────────
  async validateStreamUrl(url: string): Promise<string> {
    if (isTauri()) {
      return invoke<string>('validate_stream_url', { url });
    }
    return fallbackValidateStreamUrl(url);
  },

  // ─── Playback Snapshot & Widget Commands ───────────────────────────────
  async getPlaybackSnapshot(): Promise<PlaybackSnapshot> {
    if (isTauri()) {
      return invoke<PlaybackSnapshot>('get_playback_snapshot');
    }
    try {
      const raw = window.localStorage.getItem(PREVIEW_SNAPSHOT_KEY);
      if (raw) return { ...DEFAULT_PLAYBACK_SNAPSHOT, ...(JSON.parse(raw) as Partial<PlaybackSnapshot>) };
    } catch {
      // ignore
    }
    return { ...DEFAULT_PLAYBACK_SNAPSHOT };
  },

  async updatePlaybackSnapshot(snapshot: PlaybackSnapshot): Promise<void> {
    if (isTauri()) {
      await invoke<void>('update_playback_snapshot', { snapshot });
      return;
    }
    try {
      window.localStorage.setItem(PREVIEW_SNAPSHOT_KEY, JSON.stringify(snapshot));
    } catch {
      // ignore
    }
    postPreviewMessage({ type: 'playback-updated', payload: snapshot });
  },

  async sendWidgetCommand(command: WidgetCommand): Promise<void> {
    if (isTauri()) {
      await invoke<void>('send_widget_command', { command });
      return;
    }
    if (command !== 'open-main') {
      postPreviewMessage({ type: 'remote-command', payload: command });
    }
  },

  // ─── Widget Configuration Commands ─────────────────────────────────────
  async getWidgetConfig(): Promise<WidgetConfig> {
    if (isTauri()) {
      return invoke<WidgetConfig>('get_widget_config');
    }
    try {
      const raw = window.localStorage.getItem(STORAGE_KEYS.WIDGET_CONFIG);
      if (raw) {
        return { ...DEFAULT_WIDGET_CONFIG, ...(JSON.parse(raw) as Partial<WidgetConfig>) };
      }
    } catch {
      // ignore
    }
    return { ...DEFAULT_WIDGET_CONFIG };
  },

  async setWidgetConfig(config: WidgetConfig): Promise<WidgetConfig> {
    if (isTauri()) {
      return invoke<WidgetConfig>('set_widget_config', { config });
    }
    try {
      window.localStorage.setItem(STORAGE_KEYS.WIDGET_CONFIG, JSON.stringify(config));
    } catch {
      // ignore
    }
    postPreviewMessage({ type: 'widget-config-updated', payload: config });
    return config;
  },

  async toggleWidget(): Promise<boolean> {
    if (isTauri()) {
      return invoke<boolean>('toggle_widget');
    }
    const current = await this.getWidgetConfig();
    const next = { ...current, enabled: !current.enabled };
    await this.setWidgetConfig(next);
    return next.enabled;
  },

  // ─── Main Window Controls ──────────────────────────────────────────────
  async showMainWindow(): Promise<void> {
    if (isTauri()) {
      await invoke<void>('show_main_window');
    }
  },

  async hideMainWindow(): Promise<void> {
    if (isTauri()) {
      await invoke<void>('hide_main_window');
    }
  },

  async minimizeMainWindow(): Promise<void> {
    if (isTauri()) {
      await invoke<void>('minimize_main_window');
    }
  },

  // ─── Event Listeners ───────────────────────────────────────────────────
  async onPlaybackUpdated(handler: (snapshot: PlaybackSnapshot) => void): Promise<UnlistenFn> {
    if (isTauri()) {
      return listen<PlaybackSnapshot>(TAURI_EVENTS.PLAYBACK_UPDATED, (event) => {
        handler(event.payload);
      });
    }
    const ch = getPreviewChannel();
    if (!ch) return () => {};
    const onMsg = (ev: MessageEvent<PreviewMessage>) => {
      if (ev.data?.type === 'playback-updated') handler(ev.data.payload);
    };
    ch.addEventListener('message', onMsg);
    return () => {
      ch.removeEventListener('message', onMsg);
      ch.close();
    };
  },

  async onWidgetConfigUpdated(handler: (config: WidgetConfig) => void): Promise<UnlistenFn> {
    if (isTauri()) {
      return listen<WidgetConfig>(TAURI_EVENTS.WIDGET_CONFIG_UPDATED, (event) => {
        handler(event.payload);
      });
    }
    const ch = getPreviewChannel();
    if (!ch) return () => {};
    const onMsg = (ev: MessageEvent<PreviewMessage>) => {
      if (ev.data?.type === 'widget-config-updated') handler(ev.data.payload);
    };
    ch.addEventListener('message', onMsg);
    return () => {
      ch.removeEventListener('message', onMsg);
      ch.close();
    };
  },

  async onRemoteCommand(handler: (command: RemoteCommand) => void): Promise<UnlistenFn> {
    if (isTauri()) {
      return listen<RemoteCommand>(TAURI_EVENTS.REMOTE_COMMAND, (event) => {
        handler(event.payload);
      });
    }
    const ch = getPreviewChannel();
    if (!ch) return () => {};
    const onMsg = (ev: MessageEvent<PreviewMessage>) => {
      if (ev.data?.type === 'remote-command') handler(ev.data.payload);
    };
    ch.addEventListener('message', onMsg);
    return () => {
      ch.removeEventListener('message', onMsg);
      ch.close();
    };
  },
};
