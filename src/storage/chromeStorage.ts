import {
  STORAGE_KEYS,
  HEALTH,
  DEFAULT_VOLUME,
  DEFAULT_NOISE_VOLUME,
  MAX_FAVORITES,
  MAX_RECENT_STATIONS,
} from '@/constants';
import type {
  Station,
  CompactStation,
  FavoriteStation,
  StationHealth,
  FailureReason,
  AppearanceMode,
  AccentId,
} from '@/types';
import { toCompactStation } from '@/types';
import type { LanguageCode } from '@/i18n/I18nProvider';

function hasChromeStorage(): boolean {
  return typeof chrome !== 'undefined' && Boolean(chrome.storage?.local);
}

export class LocalStorageAdapter {
  static async get<T>(key: string): Promise<T | null> {
    try {
      if (hasChromeStorage()) {
        const result = await chrome.storage.local.get(key);
        return (result[key] as T) ?? null;
      }
      const raw = window.localStorage.getItem(key);
      return raw ? (JSON.parse(raw) as T) : null;
    } catch (error) {
      console.error(`Storage get error for key ${key}:`, error);
      return null;
    }
  }

  static async set<T>(key: string, value: T): Promise<void> {
    try {
      if (hasChromeStorage()) {
        await chrome.storage.local.set({ [key]: value });
      } else {
        window.localStorage.setItem(key, JSON.stringify(value));
      }
    } catch (error) {
      console.error(`Storage set error for key ${key}:`, error);
    }
  }

  static async remove(key: string): Promise<void> {
    try {
      if (hasChromeStorage()) {
        await chrome.storage.local.remove(key);
      } else {
        window.localStorage.removeItem(key);
      }
    } catch (error) {
      console.error(`Storage remove error for key ${key}:`, error);
    }
  }
}

export class FavoritesStorage {
  private static migrated = false;

  private static async migrateLegacySync(): Promise<void> {
    if (this.migrated || !hasChromeStorage() || !chrome.storage.sync) return;
    this.migrated = true;
    try {
      const localExisting = await LocalStorageAdapter.get<FavoriteStation[]>(STORAGE_KEYS.FAVORITES);
      if (localExisting && localExisting.length > 0) return;

      const syncData = await chrome.storage.sync.get('chill_fm_favorites_v2');
      const legacy = syncData['chill_fm_favorites_v2'] as FavoriteStation[] | undefined;
      if (Array.isArray(legacy) && legacy.length > 0) {
        await LocalStorageAdapter.set(STORAGE_KEYS.FAVORITES, legacy.slice(0, MAX_FAVORITES));
      }
    } catch {
      // Non-critical migration
    }
  }

  static async getAll(): Promise<FavoriteStation[]> {
    await this.migrateLegacySync();
    const data = await LocalStorageAdapter.get<FavoriteStation[]>(STORAGE_KEYS.FAVORITES);
    return Array.isArray(data) ? data : [];
  }

  static async add(station: Station | CompactStation): Promise<FavoriteStation[]> {
    const favorites = await this.getAll();
    const existing = favorites.find((f) => f.stationuuid === station.stationuuid);
    if (existing) return favorites;

    const favorite = toCompactStation(station);
    const updated = [favorite, ...favorites].slice(0, MAX_FAVORITES);
    await LocalStorageAdapter.set(STORAGE_KEYS.FAVORITES, updated);
    return updated;
  }

  static async remove(stationuuid: string): Promise<FavoriteStation[]> {
    const favorites = await this.getAll();
    const filtered = favorites.filter((f) => f.stationuuid !== stationuuid);
    await LocalStorageAdapter.set(STORAGE_KEYS.FAVORITES, filtered);
    return filtered;
  }

  static async isFavorite(stationuuid: string): Promise<boolean> {
    const favorites = await this.getAll();
    return favorites.some((f) => f.stationuuid === stationuuid);
  }

  static async toggle(station: Station | CompactStation): Promise<boolean> {
    const isFav = await this.isFavorite(station.stationuuid);
    if (isFav) {
      await this.remove(station.stationuuid);
      return false;
    }
    await this.add(station);
    return true;
  }
}

export class RecentStorage {
  static async getAll(): Promise<CompactStation[]> {
    const data = await LocalStorageAdapter.get<CompactStation[]>(STORAGE_KEYS.RECENT);
    return Array.isArray(data) ? data : [];
  }

  static async add(station: Station | CompactStation): Promise<CompactStation[]> {
    const recent = await this.getAll();
    const filtered = recent.filter((s) => s.stationuuid !== station.stationuuid);
    const entry = { ...toCompactStation(station), addedAt: Date.now() };
    const updated = [entry, ...filtered].slice(0, MAX_RECENT_STATIONS);
    await LocalStorageAdapter.set(STORAGE_KEYS.RECENT, updated);
    return updated;
  }

  static async clear(): Promise<void> {
    await LocalStorageAdapter.set(STORAGE_KEYS.RECENT, []);
  }
}

export class RecentSearchStorage {
  static async getAll(): Promise<string[]> {
    const data = await LocalStorageAdapter.get<string[]>(STORAGE_KEYS.RECENT_SEARCHES);
    return Array.isArray(data) ? data : [];
  }

  static async add(term: string): Promise<string[]> {
    const cleaned = term.trim();
    if (cleaned.length < 2) return this.getAll();
    const existing = await this.getAll();
    const updated = [cleaned, ...existing.filter((q) => q.toLowerCase() !== cleaned.toLowerCase())].slice(0, 8);
    await LocalStorageAdapter.set(STORAGE_KEYS.RECENT_SEARCHES, updated);
    return updated;
  }

  static async clear(): Promise<void> {
    await LocalStorageAdapter.set(STORAGE_KEYS.RECENT_SEARCHES, []);
  }
}

export class HealthStorage {
  private static async getAllMap(): Promise<Map<string, StationHealth>> {
    const data = await LocalStorageAdapter.get<Record<string, StationHealth>>(STORAGE_KEYS.HEALTH);
    const map = new Map<string, StationHealth>();
    if (data && typeof data === 'object') {
      Object.values(data).forEach((h) => {
        if (h?.stationuuid) map.set(h.stationuuid, h);
      });
    }
    return map;
  }

  private static async saveMap(map: Map<string, StationHealth>): Promise<void> {
    // Keep the most recently updated 500 records to bound storage cleanly
    const entries = Array.from(map.values())
      .sort((a, b) => Math.max(b.lastSuccess ?? 0, b.lastFailure ?? 0) - Math.max(a.lastSuccess ?? 0, a.lastFailure ?? 0))
      .slice(0, 500);
    const record: Record<string, StationHealth> = {};
    entries.forEach((h) => {
      record[h.stationuuid] = h;
    });
    await LocalStorageAdapter.set(STORAGE_KEYS.HEALTH, record);
  }

  private static createDefault(stationuuid: string): StationHealth {
    return {
      stationuuid,
      health: HEALTH.DEFAULT,
      successCount: 0,
      failCount: 0,
      consecutiveFails: 0,
      lastSuccess: null,
      lastFailure: null,
      blockedUntil: null,
      totalPlayTime: 0,
    };
  }

  static async getBlockedIds(): Promise<string[]> {
    const map = await this.getAllMap();
    const now = Date.now();
    const blocked: string[] = [];
    map.forEach((h) => {
      if (h.blockedUntil && now < h.blockedUntil) {
        blocked.push(h.stationuuid);
      }
    });
    return blocked;
  }

  static async unblockAll(): Promise<void> {
    const map = await this.getAllMap();
    map.forEach((h) => {
      h.blockedUntil = null;
      h.consecutiveFails = 0;
      if (h.health < HEALTH.BLOCK_THRESHOLD) h.health = 70;
    });
    await this.saveMap(map);
  }

  static async unblockExpired(): Promise<void> {
    const map = await this.getAllMap();
    let changed = false;
    const now = Date.now();
    map.forEach((h) => {
      if (h.blockedUntil && now >= h.blockedUntil) {
        h.blockedUntil = null;
        h.consecutiveFails = 0;
        changed = true;
      }
    });
    if (changed) await this.saveMap(map);
  }

  static async recordSuccess(stationuuid: string, playTimeMs: number): Promise<void> {
    const map = await this.getAllMap();
    const h = map.get(stationuuid) ?? this.createDefault(stationuuid);
    h.successCount++;
    h.consecutiveFails = 0;
    h.lastSuccess = Date.now();
    h.totalPlayTime += playTimeMs;
    if (playTimeMs >= 30000) {
      h.health = Math.min(HEALTH.MAX, h.health + HEALTH.REWARDS.PLAY_30S);
    } else if (playTimeMs >= 10000) {
      h.health = Math.min(HEALTH.MAX, h.health + HEALTH.REWARDS.PLAY_10S);
    }
    if (h.blockedUntil && h.health >= HEALTH.BLOCK_THRESHOLD) {
      h.blockedUntil = null;
    }
    map.set(stationuuid, h);
    await this.saveMap(map);
  }

  static async recordFailure(stationuuid: string, reason: FailureReason): Promise<void> {
    const map = await this.getAllMap();
    const h = map.get(stationuuid) ?? this.createDefault(stationuuid);
    h.failCount++;
    h.consecutiveFails++;
    h.lastFailure = Date.now();

    switch (reason) {
      case 'timeout':
        h.health = Math.max(HEALTH.MIN, h.health + HEALTH.PENALTIES.TIMEOUT);
        break;
      case 'audio_decode':
        h.health = Math.max(HEALTH.MIN, h.health + HEALTH.PENALTIES.AUDIO_DECODE);
        break;
      case 'network':
        h.health = Math.max(HEALTH.MIN, h.health + HEALTH.PENALTIES.NETWORK);
        break;
      default:
        h.health = Math.max(HEALTH.MIN, h.health + HEALTH.PENALTIES.UNKNOWN);
    }

    const shouldBlock =
      h.health < HEALTH.BLOCK_THRESHOLD || h.consecutiveFails >= HEALTH.CONSECUTIVE_FAIL_THRESHOLD;
    if (shouldBlock && !h.blockedUntil) {
      h.blockedUntil = Date.now() + HEALTH.BLOCK_DURATION_MS;
    }

    map.set(stationuuid, h);
    await this.saveMap(map);
  }

  static async getHealthMap(stations: Station[]): Promise<Map<string, StationHealth>> {
    await this.unblockExpired();
    const map = await this.getAllMap();
    const result = new Map<string, StationHealth>();
    stations.forEach((s) => {
      result.set(s.stationuuid, map.get(s.stationuuid) ?? this.createDefault(s.stationuuid));
    });
    return result;
  }
}

export class SettingsStorage {
  static async getCountry(): Promise<string | null> {
    return LocalStorageAdapter.get<string>(STORAGE_KEYS.COUNTRY);
  }

  static async setCountry(country: string | null): Promise<void> {
    if (country === null) {
      await LocalStorageAdapter.remove(STORAGE_KEYS.COUNTRY);
    } else {
      await LocalStorageAdapter.set(STORAGE_KEYS.COUNTRY, country);
    }
  }

  static async getVolume(): Promise<number> {
    const data = await LocalStorageAdapter.get<number>(STORAGE_KEYS.VOLUME);
    return typeof data === 'number' ? data : DEFAULT_VOLUME;
  }

  static async setVolume(volume: number): Promise<void> {
    await LocalStorageAdapter.set(STORAGE_KEYS.VOLUME, Math.max(0, Math.min(1, volume)));
  }

  static async getMuted(): Promise<boolean> {
    const data = await LocalStorageAdapter.get<boolean>(STORAGE_KEYS.MUTED);
    return Boolean(data);
  }

  static async setMuted(muted: boolean): Promise<void> {
    await LocalStorageAdapter.set(STORAGE_KEYS.MUTED, muted);
  }

  static async getNoiseVolume(): Promise<number> {
    const data = await LocalStorageAdapter.get<number>(STORAGE_KEYS.NOISE_VOLUME);
    return typeof data === 'number' ? data : DEFAULT_NOISE_VOLUME;
  }

  static async setNoiseVolume(volume: number): Promise<void> {
    await LocalStorageAdapter.set(STORAGE_KEYS.NOISE_VOLUME, Math.max(0, Math.min(1, volume)));
  }

  static async getAppearance(): Promise<AppearanceMode> {
    const data = await LocalStorageAdapter.get<AppearanceMode>(STORAGE_KEYS.APPEARANCE);
    return data === 'light' || data === 'dark' || data === 'system' ? data : 'dark';
  }

  static async setAppearance(mode: AppearanceMode): Promise<void> {
    await LocalStorageAdapter.set(STORAGE_KEYS.APPEARANCE, mode);
  }

  static async getAccent(): Promise<AccentId> {
    const data = await LocalStorageAdapter.get<AccentId>(STORAGE_KEYS.ACCENT);
    const valid: AccentId[] = ['amber', 'teal', 'violet', 'rose', 'emerald'];
    return data && valid.includes(data) ? data : 'amber';
  }

  static async setAccent(accent: AccentId): Promise<void> {
    await LocalStorageAdapter.set(STORAGE_KEYS.ACCENT, accent);
  }

  static async getLanguage(): Promise<LanguageCode> {
    const data = await LocalStorageAdapter.get<LanguageCode>(STORAGE_KEYS.LANGUAGE);
    const valid: LanguageCode[] = ['en', 'ar', 'fr', 'es', 'de'];
    return data && valid.includes(data) ? data : 'en';
  }

  static async setLanguage(lang: LanguageCode): Promise<void> {
    await LocalStorageAdapter.set(STORAGE_KEYS.LANGUAGE, lang);
  }

  static async getUiSounds(): Promise<boolean> {
    const data = await LocalStorageAdapter.get<boolean>(STORAGE_KEYS.UI_SOUNDS);
    return data === null ? true : Boolean(data);
  }

  static async setUiSounds(enabled: boolean): Promise<void> {
    await LocalStorageAdapter.set(STORAGE_KEYS.UI_SOUNDS, enabled);
  }

  static async getLastStation(): Promise<CompactStation | null> {
    return LocalStorageAdapter.get<CompactStation>(STORAGE_KEYS.LAST_STATION);
  }

  static async setLastStation(station: CompactStation | null): Promise<void> {
    if (!station) {
      await LocalStorageAdapter.remove(STORAGE_KEYS.LAST_STATION);
    } else {
      await LocalStorageAdapter.set(STORAGE_KEYS.LAST_STATION, station);
    }
  }
}

export class BlockedStorage {
  static async getBlocked(): Promise<string[]> {
    return HealthStorage.getBlockedIds();
  }

  static async unblockAll(): Promise<void> {
    await HealthStorage.unblockAll();
  }
}
