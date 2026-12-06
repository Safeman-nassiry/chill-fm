export const APP_NAME = 'Chill FM';
export const APP_TAGLINE = 'Global Radio Studio';
export const APP_VERSION = '2.1.0';
export const APP_DESCRIPTION =
  'Stream 30,000+ live global radio stations in an atmospheric studio player with persistent audio, custom themes, and zero tracking.';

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
  THEME_PREFS: 'chill_fm_theme_prefs_v3',
  USER_PREFS: 'chill_fm_user_prefs_v1',
  LANGUAGE: 'chill_fm_language',
  UI_SOUNDS: 'chill_fm_ui_sounds_v1',
  NOISE_VOLUME: 'chill_fm_noise_volume',
} as const;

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

export const AUDIO_MESSAGE_TYPES = {
  PLAY: 'play',
  PAUSE: 'pause',
  RESUME: 'resume',
  STOP: 'stop',
  VOLUME: 'volume',
  MUTE: 'mute',
  UNMUTE: 'unmute',
  GET_STATE: 'get-state',
  STATE_UPDATE: 'state-update',
  AUDIO_ERROR: 'audio-error',
  PLAY_NOISE: 'play-noise',
  STOP_NOISE: 'stop-noise',
  SET_AMBIENT: 'set-ambient',
  NOISE_VOLUME: 'noise-volume',
  SET_SLEEP_TIMER: 'set-sleep-timer',
  MEDIA_NEXT: 'media-next',
  MEDIA_PREV: 'media-prev',
  PING: 'ping',
} as const;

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

// Real verified project links only — never placeholder/fake URLs
export const PROJECT_LINKS = {
  REPO: 'https://github.com/Safeman-nassiry/chill-fm',
  RELEASES: 'https://github.com/Safeman-nassiry/chill-fm/releases',
  BUG_REPORT: 'https://github.com/Safeman-nassiry/chill-fm/issues/new?template=bug_report.yml',
  FEATURE_REQUEST: 'https://github.com/Safeman-nassiry/chill-fm/issues/new?template=feature_request.yml',
  ISSUES: 'https://github.com/Safeman-nassiry/chill-fm/issues',
  PRIVACY: 'https://github.com/Safeman-nassiry/chill-fm/blob/main/docs/PRIVACY_POLICY.md',
  CONTRIBUTING: 'https://github.com/Safeman-nassiry/chill-fm/blob/main/CONTRIBUTING.md',
  LICENSE: 'https://github.com/Safeman-nassiry/chill-fm/blob/main/LICENSE',
  // Set to your live GitHub Sponsors / Ko-fi / BuyMeACoffee URL once enabled
  SPONSOR_URL: '' as string,
} as const;
