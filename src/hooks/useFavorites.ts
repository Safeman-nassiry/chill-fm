import { useState, useEffect, useCallback, useRef } from 'react';
import { FavoritesStorage } from '@/storage/chromeStorage';
import { STORAGE_KEYS } from '@/constants';
import { toCompactStation, type CompactStation, type FavoriteStation, type Station } from '@/types';

type FavoritesListener = (favorites: FavoriteStation[]) => void;

class FavoritesStateManager {
  private listeners: Set<FavoritesListener> = new Set();
  private currentFavorites: FavoriteStation[] = [];
  private isInitialized = false;
  private initPromise: Promise<void> | null = null;

  private async init() {
    if (this.isInitialized) return;
    if (this.initPromise) return this.initPromise;

    this.initPromise = (async () => {
      const data = await FavoritesStorage.getAll();
      this.currentFavorites = data;
      this.isInitialized = true;
      this.initPromise = null;
    })();

    return this.initPromise;
  }

  subscribe(listener: FavoritesListener): () => void {
    this.init().then(() => listener(this.currentFavorites));
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  private notify() {
    const snapshot = [...this.currentFavorites];
    this.listeners.forEach((listener) => listener(snapshot));
  }

  async add(station: Station | CompactStation): Promise<void> {
    await this.init();
    if (this.currentFavorites.some((f) => f.stationuuid === station.stationuuid)) return;
    const favorite = toCompactStation(station);
    this.currentFavorites = [favorite, ...this.currentFavorites];
    this.notify();
    await FavoritesStorage.add(favorite);
  }

  async remove(stationuuid: string): Promise<void> {
    await this.init();
    this.currentFavorites = this.currentFavorites.filter((f) => f.stationuuid !== stationuuid);
    this.notify();
    await FavoritesStorage.remove(stationuuid);
  }

  async toggle(station: Station | CompactStation): Promise<boolean> {
    await this.init();
    const exists = this.currentFavorites.some((f) => f.stationuuid === station.stationuuid);
    if (exists) {
      await this.remove(station.stationuuid);
      return false;
    }
    await this.add(station);
    return true;
  }

  isFavorite(stationuuid: string): boolean {
    return this.currentFavorites.some((f) => f.stationuuid === stationuuid);
  }

  async syncFromStorage() {
    const data = await FavoritesStorage.getAll();
    this.currentFavorites = data;
    this.notify();
  }
}

export const favoritesManager = new FavoritesStateManager();

export function useFavorites() {
  const [favorites, setFavorites] = useState<FavoriteStation[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const isMountedRef = useRef(true);

  useEffect(() => {
    isMountedRef.current = true;

    const unsubscribe = favoritesManager.subscribe((data) => {
      if (isMountedRef.current) {
        setFavorites(data);
        setIsLoading(false);
      }
    });

    const storageListener = (changes: Record<string, chrome.storage.StorageChange>) => {
      if (changes[STORAGE_KEYS.FAVORITES]) {
        favoritesManager.syncFromStorage();
      }
    };

    if (typeof chrome !== 'undefined' && chrome.storage?.onChanged) {
      chrome.storage.onChanged.addListener(storageListener);
    }

    return () => {
      isMountedRef.current = false;
      unsubscribe();
      if (typeof chrome !== 'undefined' && chrome.storage?.onChanged) {
        chrome.storage.onChanged.removeListener(storageListener);
      }
    };
  }, []);

  const isFavorite = useCallback(
    (stationuuid: string) => favorites.some((f) => f.stationuuid === stationuuid),
    [favorites]
  );

  const toggleFavorite = useCallback(async (station: Station | CompactStation) => {
    return favoritesManager.toggle(station);
  }, []);

  return {
    favorites,
    isLoading,
    isFavorite,
    toggleFavorite,
  };
}
