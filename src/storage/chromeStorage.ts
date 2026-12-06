import {
  STORAGE_KEYS,
  HEALTH,
  DEFAULT_VOLUME,
  DEFAULT_NOISE_VOLUME,
  MAX_FAVORITES,
  MAX_RECENT_STATIONS,
  PRESET_SLOT_COUNT,
} from '@/constants';
import { DEFAULT_THEME_PREFS, STUDIO_THEMES } from '@/constants/themes';
import type {
  Station,
  CompactStation,
  FavoriteStation,
  StationHealth,
  FailureReason,
  ThemePreferences,
  UserPreferences,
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

export class PresetsStorage {
  static async getAll(): Promise<(CompactStation | null)[]> {
    const data = await LocalStorageAdapter.get<(CompactStation | null)[]>(STORAGE_KEYS.PRESETS);
    const slots: (CompactStation | null)[] = Array(PRESET_SLOT_COUNT).fill(null);
    if (Array.isArray(data)) {
      for (let i = 0; i < PRESET_SLOT_COUNT; i++) {
        slots[i] = data[i] ?? null;
      }
    }
    return slots;
  }

  static async setSlot(index: number, station: CompactStation | null): Promise<(CompactStation | null)[]> {
    const slots = await this.getAll();
    if (index >= 0 && index < PRESET_SLOT_COUNT) {
      slots[index] = station ? toCompactStation(station) : null;
      await LocalStorageAdapter.set(STORAGE_KEYS.PRESETS, slots);
    }
    return slots;
  }
}

export class CustomStationsStorage {
  static async getAll(): Promise<CompactStation[]> {
    const data = await LocalStorageAdapter.get<CompactStation[]>(STORAGE_KEYS.CUSTOM_STATIONS);
    return Array.isArray(data) ? data : [];
  }

  static async add(input: { name: string; url: string; tags?: string; country?: string }): Promise<CompactStation[]> {
    const existing = await this.getAll();
    const cleanUrl = input.url.trim();
    const station: CompactStation = {
      stationuuid: `custom-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      name: input.name.trim(),
      url: cleanUrl,
      url_resolved: cleanUrl,
      country: input.country?.trim() || 'Custom Stream',
      countrycode: '',
      codec: 'STREAM',
      bitrate: 0,
      favicon: '',
      tags: input.tags?.trim() || 'custom',
      isCustom: true,
      addedAt: Date.now(),
    };
    const updated = [station, ...existing].slice(0, 50);
    await LocalStorageAdapter.set(STORAGE_KEYS.CUSTOM_STATIONS, updated);
    return updated;
  }

  static async remove(stationuuid: string): Promise<CompactStation[]> {
    const existing = await this.getAll();
    const updated = existing.filter((s) => s.stationuuid !== stationuuid);
    await LocalStorageAdapter.set(STORAGE_KEYS.CUSTOM_STATIONS, updated);
    return updated;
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
    const entries = Array.from(map.values())
      .sort(
        (a, b) =>
          Math.max(b.lastSuccess ?? 0, b.lastFailure ?? 0) -
          Math.max(a.lastSuccess ?? 0, a.lastFailure ?? 0)
      )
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

export const DEFAULT_USER_PREFS: UserPreferences = {
  autoSkipBroken: true,
  preferHd: false,
  defaultSleepMinutes: null,
  uiSounds: true,
};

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

  static async getThemePrefs(): Promise<ThemePreferences> {
    const saved = await LocalStorageAdapter.get<Partial<ThemePreferences>>(STORAGE_KEYS.THEME_PREFS);
    if (!saved) return { ...DEFAULT_THEME_PREFS };
    const validTheme = saved.themeId && saved.themeId in STUDIO_THEMES ? saved.themeId : DEFAULT_THEME_PREFS.themeId;
    return {
      themeId: validTheme,
      customAccent: typeof saved.customAccent === 'string' ? saved.customAccent : null,
      grainEnabled: typeof saved.grainEnabled === 'boolean' ? saved.grainEnabled : true,
      glassEnabled: typeof saved.glassEnabled === 'boolean' ? saved.glassEnabled : true,
    };
  }

  static async setThemePrefs(prefs: ThemePreferences): Promise<void> {
    await LocalStorageAdapter.set(STORAGE_KEYS.THEME_PREFS, prefs);
  }

  static async getUserPrefs(): Promise<UserPreferences> {
    const saved = await LocalStorageAdapter.get<Partial<UserPreferences>>(STORAGE_KEYS.USER_PREFS);
    return {
      autoSkipBroken: typeof saved?.autoSkipBroken === 'boolean' ? saved.autoSkipBroken : DEFAULT_USER_PREFS.autoSkipBroken,
      preferHd: typeof saved?.preferHd === 'boolean' ? saved.preferHd : DEFAULT_USER_PREFS.preferHd,
      defaultSleepMinutes:
        typeof saved?.defaultSleepMinutes === 'number' ? saved.defaultSleepMinutes : null,
      uiSounds: typeof saved?.uiSounds === 'boolean' ? saved.uiSounds : DEFAULT_USER_PREFS.uiSounds,
    };
  }

  static async setUserPrefs(prefs: UserPreferences): Promise<void> {
    await LocalStorageAdapter.set(STORAGE_KEYS.USER_PREFS, prefs);
  }

  static async getLanguage(): Promise<LanguageCode> {
    const data = await LocalStorageAdapter.get<LanguageCode>(STORAGE_KEYS.LANGUAGE);
    const valid: LanguageCode[] = ['en', 'ar', 'fr', 'es', 'de'];
    return data && valid.includes(data) ? data : 'en';
  }

  static async setLanguage(lang: LanguageCode): Promise<void> {
    await LocalStorageAdapter.set(STORAGE_KEYS.LANGUAGE, lang);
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
