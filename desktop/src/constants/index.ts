import type { PlaybackSnapshot, WidgetConfig } from '@/types';

export const APP_NAME = 'Chill FM Desktop';
export const APP_TAGLINE = 'The Soul of Live Radio';
export const APP_VERSION = '1.1.0';
export const APP_DESCRIPTION =
  'Bring back the soul of radio. Stream 30,000+ live FM stations worldwide in a clean, minimal desktop app with zero tracking.';

export const API_MIRRORS = [
  'https://de1.api.radio-browser.info/json',
  'https://fi1.api.radio-browser.info/json',
  'https://at1.api.radio-browser.info/json',
  'https://nl1.api.radio-browser.info/json',
] as const;

export const API_BASE_URL = API_MIRRORS[0];
export const API_TIMEOUT = 10000;
export const API_RETRY_ATTEMPTS = 2;
export const API_RETRY_DELAY = 600;

export const STORAGE_KEYS = {
  FAVORITES: 'chill_fm_favorites_v2',
  RECENT: 'chill_fm_recent_v2',
  PRESETS: 'chill_fm_presets_v1',
  CUSTOM_STATIONS: 'chill_fm_custom_stations_v1',
  RECENT_SEARCHES: 'chill_fm_recent_searches_v1',
  HEALTH: 'chill_fm_health_v1',
  LAST_STATION: 'chill_fm_last_station_v2',
  COUNTRY: 'chill_fm_country',
  VOLUME: 'chill_fm_volume',
  MUTED: 'chill_fm_muted',
  THEME_PREFS: 'chill_fm_theme_prefs_v4',
  USER_PREFS: 'chill_fm_user_prefs_v1',
  LANGUAGE: 'chill_fm_language',
  UI_SOUNDS: 'chill_fm_ui_sounds_v1',
  NOISE_VOLUME: 'chill_fm_noise_volume',
  WIDGET_CONFIG: 'chill_fm_widget_config_v1',
} as const;

export const TAURI_EVENTS = {
  PLAYBACK_UPDATED: 'chillfm://playback-updated',
  WIDGET_CONFIG_UPDATED: 'chillfm://widget-config-updated',
  REMOTE_COMMAND: 'chillfm://remote-command',
} as const;

export const DEFAULT_WIDGET_CONFIG: WidgetConfig = {
  enabled: true,
  alwaysOnTop: true,
  position: 'top-center',
  themeId: 'electric-blue',
  compact: false,
};

export const DEFAULT_PLAYBACK_SNAPSHOT: PlaybackSnapshot = {
  status: 'idle',
  stationUuid: null,
  stationName: 'Chill FM',
  country: 'Global',
  frequency: '98.4',
  volume: 0.75,
  isMuted: false,
};

export const CACHE_TTL = {
  STATIONS: 5 * 60 * 1000,
  COUNTRIES: 24 * 60 * 60 * 1000,
  TAGS: 24 * 60 * 60 * 1000,
} as const;

export const MAX_RECENT_STATIONS = 25;
export const MAX_FAVORITES = 200;
export const PRESET_SLOT_COUNT = 5;
export const DEFAULT_VOLUME = 0.75;
export const DEFAULT_NOISE_VOLUME = 0.3;

export const MOOD_GENRES = [
  { id: 'lofi', label: 'Lo-Fi', tag: 'lofi' },
  { id: 'chill', label: 'Chillout', tag: 'chillout' },
  { id: 'jazz', label: 'Jazz', tag: 'jazz' },
  { id: 'ambient', label: 'Ambient', tag: 'ambient' },
  { id: 'classical', label: 'Classical', tag: 'classical' },
  { id: 'electronic', label: 'Electronic', tag: 'electronic' },
  { id: 'indie', label: 'Indie', tag: 'indie' },
  { id: 'pop', label: 'Pop', tag: 'pop' },
  { id: 'rock', label: 'Rock', tag: 'rock' },
  { id: 'soul', label: 'Soul & R&B', tag: 'soul' },
  { id: 'house', label: 'Deep House', tag: 'house' },
  { id: 'news', label: 'News & Talk', tag: 'news' },
] as const;

export const SLEEP_TIMER_OPTIONS = [
  { label: 'Off', minutes: null },
  { label: '15m', minutes: 15 },
  { label: '30m', minutes: 30 },
  { label: '45m', minutes: 45 },
  { label: '60m', minutes: 60 },
  { label: '90m', minutes: 90 },
] as const;

export const AMBIENT_MODES = [
  { id: 'off', labelKey: 'ambientOff' },
  { id: 'brown', labelKey: 'ambientBrown' },
  { id: 'rain', labelKey: 'ambientRain' },
  { id: 'vinyl', labelKey: 'ambientVinyl' },
] as const;

export const HEALTH = {
  MAX: 100,
  MIN: 0,
  DEFAULT: 100,
  BLOCK_THRESHOLD: 20,
  CONSECUTIVE_FAIL_THRESHOLD: 3,
  BLOCK_DURATION_MS: 3 * 24 * 60 * 60 * 1000,
  REWARDS: {
    PLAY_30S: 3,
    PLAY_10S: 1,
  },
  PENALTIES: {
    TIMEOUT: -20,
    AUDIO_DECODE: -25,
    NETWORK: -15,
    UNKNOWN: -10,
  },
} as const;

export const PROJECT_LINKS = {
  REPO: 'https://github.com/Safeman-nassiry/chill-fm',
  RELEASES: 'https://github.com/Safeman-nassiry/chill-fm/releases',
  BUG_REPORT: 'https://github.com/Safeman-nassiry/chill-fm/issues/new?template=bug_report.yml',
  FEATURE_REQUEST: 'https://github.com/Safeman-nassiry/chill-fm/issues/new?template=feature_request.yml',
  ISSUES: 'https://github.com/Safeman-nassiry/chill-fm/issues',
  PRIVACY: 'https://github.com/Safeman-nassiry/chill-fm/blob/main/docs/PRIVACY_POLICY.md',
  CONTRIBUTING: 'https://github.com/Safeman-nassiry/chill-fm/blob/main/CONTRIBUTING.md',
  LICENSE: 'https://github.com/Safeman-nassiry/chill-fm/blob/main/LICENSE',
} as const;
