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
  addedAt: number;
}

export type FavoriteStation = CompactStation;

export interface Country {
  name: string;
  iso_3166_1: string;
  stationcount: number;
}

export type PlaybackStatus = 'idle' | 'loading' | 'buffering' | 'playing' | 'paused' | 'error';

export interface AudioEngineState {
  status: PlaybackStatus;
  isPlaying: boolean;
  isBuffering: boolean;
  currentUrl: string | null;
  currentStation: CompactStation | null;
  volume: number;
  isMuted: boolean;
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

export type AppearanceMode = 'dark' | 'light' | 'system';
export type AccentId = 'amber' | 'teal' | 'violet' | 'rose' | 'emerald';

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
    addedAt: 'addedAt' in station ? station.addedAt : Date.now(),
  };
}

export function compactToStation(compact: CompactStation): Station {
  return {
    changeuuid: compact.stationuuid,
    stationuuid: compact.stationuuid,
    serveruuid: '',
    name: compact.name,
    url: compact.url,
    url_resolved: compact.url_resolved || compact.url,
    homepage: compact.homepage || '',
    favicon: compact.favicon || '',
    tags: compact.tags || '',
    country: compact.country || '',
    countrycode: compact.countrycode || '',
    iso_3166_2: null,
    state: '',
    language: '',
    languagecodes: '',
    votes: compact.votes ?? 0,
    lastchangetime: '',
    lastchangetime_iso8601: '',
    codec: compact.codec || '',
    bitrate: compact.bitrate || 0,
    hls: 0,
    lastcheckok: 1,
    lastchecktime: '',
    lastchecktime_iso8601: '',
    lastcheckoktime: '',
    lastcheckoktime_iso8601: '',
    lastlocalchecktime: '',
    lastlocalchecktime_iso8601: '',
    clicktimestamp: '',
    clicktimestamp_iso8601: '',
    clickcount: compact.clickcount ?? 0,
    clicktrend: 0,
    ssl_error: 0,
    geo_lat: null,
    geo_long: null,
    has_extended_info: false,
  };
}
