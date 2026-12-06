import { useState, useEffect, useCallback } from 'react';
import { useQuery } from '@tanstack/react-query';
import { getCountries } from '@/services/radioApi';
import { SettingsStorage } from '@/storage/desktopStorage';
import { CACHE_TTL } from '@/constants';

export function useCountry() {
  const [selectedCountry, setSelectedCountry] = useState<string | null>(null);

  useEffect(() => {
    SettingsStorage.getCountry().then((country) => {
      setSelectedCountry(country);
    });
  }, []);

  const countriesQuery = useQuery({
    queryKey: ['countries'],
    queryFn: getCountries,
    staleTime: CACHE_TTL.COUNTRIES,
  });

  const selectCountry = useCallback(async (country: string | null) => {
    setSelectedCountry(country);
    await SettingsStorage.setCountry(country);
  }, []);

  return {
    selectedCountry,
    selectCountry,
    countries: countriesQuery.data ?? [],
    isLoading: countriesQuery.isLoading,
    isError: countriesQuery.isError,
    refetch: countriesQuery.refetch,
  };
}
