import { useState, useCallback, useEffect } from 'react';
import { useQuery } from '@tanstack/react-query';
import { searchStations } from '@/services/radioApi';
import { HealthStorage, RecentSearchStorage } from '@/storage/chromeStorage';
import { debounce } from '@/utils';
import type { Station } from '@/types';

const DEBOUNCE_MS = 280;

export interface ActiveSearchOptions {
  tag?: string | null;
  country?: string | null;
  hdOnly?: boolean;
}

export function useSearch(options: ActiveSearchOptions = {}) {
  const [query, setQuery] = useState('');
  const [debouncedQuery, setDebouncedQuery] = useState('');
  const [recentSearches, setRecentSearches] = useState<string[]>([]);

  useEffect(() => {
    RecentSearchStorage.getAll().then(setRecentSearches);
  }, []);

  // eslint-disable-next-line react-hooks/exhaustive-deps
  const debouncedSetQuery = useCallback(
    debounce((value: string) => setDebouncedQuery(value.trim()), DEBOUNCE_MS),
    []
  );

  const handleQueryChange = useCallback(
    (value: string) => {
      setQuery(value);
      debouncedSetQuery(value);
    },
    [debouncedSetQuery]
  );

  const commitSearchTerm = useCallback(async (term: string) => {
    const updated = await RecentSearchStorage.add(term);
    setRecentSearches(updated);
  }, []);

  const clearRecentSearches = useCallback(async () => {
    await RecentSearchStorage.clear();
    setRecentSearches([]);
  }, []);

  const hasFilter = Boolean(debouncedQuery.length >= 2 || options.tag || options.country);

  const searchQuery = useQuery({
    queryKey: ['search', debouncedQuery, options.tag ?? '', options.country ?? '', Boolean(options.hdOnly)],
    queryFn: async (): Promise<Station[]> => {
      const raw = await searchStations({
        name: debouncedQuery.length >= 2 ? debouncedQuery : undefined,
        tag: options.tag ?? undefined,
        country: options.country ?? undefined,
        bitrateMin: options.hdOnly ? 128 : undefined,
        limit: 60,
      });
      const healthMap = await HealthStorage.getHealthMap(raw);
      return raw
        .filter((s) => {
          const h = healthMap.get(s.stationuuid);
          return !(h?.blockedUntil && Date.now() < h.blockedUntil);
        })
        .sort((a, b) => {
          const ha = healthMap.get(a.stationuuid)?.health ?? 100;
          const hb = healthMap.get(b.stationuuid)?.health ?? 100;
          if (hb !== ha) return hb - ha;
          return b.votes - a.votes;
        });
    },
    enabled: hasFilter,
    staleTime: 2 * 60 * 1000,
  });

  return {
    query,
    debouncedQuery,
    setQuery: handleQueryChange,
    recentSearches,
    commitSearchTerm,
    clearRecentSearches,
    results: searchQuery.data ?? [],
    isLoading: searchQuery.isLoading,
    isError: searchQuery.isError,
    refetch: searchQuery.refetch,
    hasFilter,
  };
}
