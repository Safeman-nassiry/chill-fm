export interface Station {
  changeuuid: string;
  stationuuid: string;
  serveruuid: string;
  name: string;
  url: string;
  url_resolved: string;
  homepage: string;
  favicon: string;
  tags: string;
  country: string;
  countrycode: string;
  iso_3166_2: string | null;
  state: string;
  language: string;
  languagecodes: string;
  votes: number;
  lastchangetime: string;
  lastchangetime_iso8601: string;
  codec: string;
  bitrate: number;
  hls: number;
  lastcheckok: number;
  lastchecktime: string;
  lastchecktime_iso8601: string;
  lastcheckoktime: string;
  lastcheckoktime_iso8601: string;
  lastlocalchecktime: string;
  lastlocalchecktime_iso8601: string;
  clicktimestamp: string;
  clicktimestamp_iso8601: string;
  clickcount: number;
  clicktrend: number;
  ssl_error: number;
  geo_lat: number | null;
  geo_long: number | null;
  has_extended_info: boolean;
}

export interface CompactStation {
  stationuuid: string;
  name: string;
  url: string;
  url_resolved: string;
  country: string;
  countrycode: string;
  codec: string;
  bitrate: number;
  favicon: string;
  tags: string;
  homepage?: string;
  votes?: number;
  clickcount?: number;
  isCustom?: boolean;
  addedAt: number;
}

export type FavoriteStation = CompactStation;

export interface Country {
  name: string;
  iso_3166_1: string;
  stationcount: number;
}

export type PlaybackStatus = 'idle' | 'loading' | 'buffering' | 'playing' | 'paused' | 'error';

export type AmbientSoundType = 'off' | 'brown' | 'rain' | 'vinyl';

export interface AudioEngineState {
  status: PlaybackStatus;
  isPlaying: boolean;
  isBuffering: boolean;
  currentUrl: string | null;
  currentStation: CompactStation | null;
  volume: number;
  isMuted: boolean;
  ambientType: AmbientSoundType;
  noiseEnabled: boolean;
  noiseVolume: number;
  sleepTimerEnd: number | null;
  error: string | null;
}

export interface SearchFilters {
  name?: string;
  country?: string;
  language?: string;
  tag?: string;
  bitrateMin?: number;
  limit?: number;
}

export type StudioThemeId =
  | 'swiss'
  | 'concrete'
  | 'obsidian'
  | 'electric-blue'
  | 'crimson'
  | 'ultraviolet'
  | 'ocean'
  | 'emerald'
  | 'amber'
  | 'rose'
  | 'daylight';

export interface ThemePreferences {
  themeId: StudioThemeId;
  customAccent: string | null;
  grainEnabled: boolean;
  glassEnabled: boolean;
}

export interface UserPreferences {
  autoSkipBroken: boolean;
  preferHd: boolean;
  defaultSleepMinutes: number | null;
  uiSounds: boolean;
}

export type NavTab = 'tuner' | 'discover' | 'search' | 'library';

export interface StationHealth {
  stationuuid: string;
  health: number;
  successCount: number;
  failCount: number;
  consecutiveFails: number;
  lastSuccess: number | null;
  lastFailure: number | null;
  blockedUntil: number | null;
  totalPlayTime: number;
}

export type FailureReason = 'timeout' | 'audio_decode' | 'network' | 'unknown';

// ─── Tauri v2 Shared IPC Contract Types ──────────────────────────────────

export interface PlaybackSnapshot {
  status: 'idle' | 'loading' | 'playing' | 'paused' | 'error';
  stationUuid: string | null;
  stationName: string;
  country: string;
  frequency: string;
  volume: number;
  isMuted: boolean;
}

export type WidgetPosition = 'top-left' | 'top-center' | 'top-right';

export interface WidgetConfig {
  enabled: boolean;
  alwaysOnTop: boolean;
  position: WidgetPosition;
  themeId: string;
  compact: boolean;
}

export type WidgetCommand = 'toggle-play' | 'next' | 'prev' | 'open-main';
export type RemoteCommand = 'toggle-play' | 'next' | 'prev';

export function toCompactStation(station: Station | CompactStation): CompactStation {
  return {
    stationuuid: station.stationuuid,
    name: station.name,
    url: station.url,
    url_resolved: station.url_resolved || station.url,
    country: station.country || '',
    countrycode: station.countrycode || '',
    codec: station.codec || '',
    bitrate: station.bitrate || 0,
    favicon: station.favicon || '',
    tags: station.tags || '',
    homepage: station.homepage || '',
    votes: station.votes ?? 0,
    clickcount: station.clickcount ?? 0,
    isCustom: 'isCustom' in station ? station.isCustom : false,
    addedAt: 'addedAt' in station ? station.addedAt : Date.now(),
  };
}
