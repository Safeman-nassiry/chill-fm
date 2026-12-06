import { useQuery } from '@tanstack/react-query';
import {
  getTopStations,
  getStationsByCountry,
  getStationsByTag,
  getTrendingStations,
  getRandomStations,
} from '@/services/radioApi';
import { HealthStorage } from '@/storage/desktopStorage';
import type { Station } from '@/types';

const STATION_KEYS = {
  top: ['stations', 'top'] as const,
  trending: ['stations', 'trending'] as const,
  random: ['stations', 'random'] as const,
  tag: (tag: string) => ['stations', 'tag', tag] as const,
  country: (country: string) => ['stations', 'country', country] as const,
};

async function applyHealthRanking(rawStations: Station[]): Promise<Station[]> {
  const healthMap = await HealthStorage.getHealthMap(rawStations);
  const unblocked = rawStations.filter((s) => {
    const h = healthMap.get(s.stationuuid);
    if (!h) return true;
    return !(h.blockedUntil && Date.now() < h.blockedUntil);
  });

  return [...unblocked].sort((a, b) => {
    const healthA = healthMap.get(a.stationuuid)?.health ?? 100;
    const healthB = healthMap.get(b.stationuuid)?.health ?? 100;
    if (healthB !== healthA) return healthB - healthA;
    const aHttps = a.url_resolved.startsWith('https://') ? 1 : 0;
    const bHttps = b.url_resolved.startsWith('https://') ? 1 : 0;
    if (bHttps !== aHttps) return bHttps - aHttps;
    if (b.votes !== a.votes) return b.votes - a.votes;
    return b.bitrate - a.bitrate;
  });
}

export function useStations(country?: string | null) {
  const query = useQuery({
    queryKey: country ? STATION_KEYS.country(country) : STATION_KEYS.top,
    queryFn: async () => {
      const raw = country ? await getStationsByCountry(country) : await getTopStations();
      return applyHealthRanking(raw);
    },
    staleTime: 5 * 60 * 1000,
  });

  return {
    stations: query.data ?? [],
    isLoading: query.isLoading,
    isError: query.isError,
    error: query.error,
    refetch: query.refetch,
  };
}

export function useTagStations(tag: string | null) {
  const query = useQuery({
    queryKey: STATION_KEYS.tag(tag ?? ''),
    queryFn: async () => {
      if (!tag) return [];
      const raw = await getStationsByTag(tag);
      return applyHealthRanking(raw);
    },
    enabled: Boolean(tag),
    staleTime: 5 * 60 * 1000,
  });

  return {
    stations: query.data ?? [],
    isLoading: query.isLoading,
    isError: query.isError,
    refetch: query.refetch,
  };
}

export function useTrendingStations() {
  const query = useQuery({
    queryKey: STATION_KEYS.trending,
    queryFn: async () => {
      const raw = await getTrendingStations();
      return applyHealthRanking(raw);
    },
    staleTime: 5 * 60 * 1000,
  });

  return {
    stations: query.data ?? [],
    isLoading: query.isLoading,
    isError: query.isError,
    refetch: query.refetch,
  };
}

export function useRandomStations() {
  const query = useQuery({
    queryKey: STATION_KEYS.random,
    queryFn: () => getRandomStations(24),
    staleTime: 60 * 1000,
  });

  return {
    stations: query.data ?? [],
    isLoading: query.isLoading,
    isError: query.isError,
    refetch: query.refetch,
  };
}
