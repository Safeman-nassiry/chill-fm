import { API_MIRRORS, API_TIMEOUT, API_RETRY_DELAY } from '@/constants';
import type { Station, Country, SearchFilters } from '@/types';
import { sleep } from '@/utils';

export class ApiError extends Error {
  constructor(
    message: string,
    public status?: number
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

let preferredMirrorIndex = 0;

async function fetchWithTimeout(
  url: string,
  options: RequestInit,
  timeout: number
): Promise<Response> {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), timeout);

  try {
    return await fetch(url, {
      ...options,
      signal: controller.signal,
    });
  } finally {
    clearTimeout(timeoutId);
  }
}

/**
 * Fetch across Radio Browser mirrors with automatic failover and sticky healthy mirror selection.
 */
async function fetchFromMirrors(path: string, options: RequestInit = {}): Promise<Response> {
  let lastError: Error | undefined;
  const mirrorOrder = [
    ...API_MIRRORS.slice(preferredMirrorIndex),
    ...API_MIRRORS.slice(0, preferredMirrorIndex),
  ];

  for (let i = 0; i < mirrorOrder.length; i++) {
    const base = mirrorOrder[i];
    const url = `${base}${path.startsWith('/') ? path : `/${path}`}`;
    try {
      const response = await fetchWithTimeout(url, options, API_TIMEOUT);
      if (response.ok) {
        const idx = API_MIRRORS.indexOf(base);
        if (idx >= 0) preferredMirrorIndex = idx;
        return response;
      }
      lastError = new ApiError(`HTTP ${response.status}: ${response.statusText}`, response.status);
    } catch (error) {
      lastError = error instanceof Error ? error : new Error(String(error));
    }

    if (i < mirrorOrder.length - 1) {
      await sleep(API_RETRY_DELAY);
    }
  }

  throw lastError ?? new ApiError('Unable to reach Radio Browser directory servers');
}

/**
 * Filter playable stations, deduplicate by resolved stream URL, and prioritize healthy HTTPS streams.
 */
export function filterAndNormalizeStations(stations: Station[]): Station[] {
  const seenUrls = new Set<string>();
  const valid: Station[] = [];

  for (const station of stations) {
    const streamUrl = (station.url_resolved || station.url || '').trim();
    if (!streamUrl) continue;
    if (!/^https?:\/\//i.test(streamUrl)) continue;
    // Skip playlist files (.pls/.m3u/.m3u8 HLS) that native HTMLAudioElement cannot decode reliably in Chrome
    if (station.hls === 1 || /\.(m3u8|pls)(\?|$)/i.test(streamUrl)) continue;
    if (!station.name || station.name.trim().length === 0) continue;

    const normalizedKey = streamUrl.toLowerCase();
    if (seenUrls.has(normalizedKey)) continue;
    seenUrls.add(normalizedKey);

    valid.push({
      ...station,
      name: station.name.trim().replace(/\s+/g, ' '),
      url_resolved: streamUrl,
    });
  }

  // Prefer HTTPS + lastcheckok === 1 first for instant, reliable playback
  return valid.sort((a, b) => {
    const aHttps = a.url_resolved.startsWith('https://') ? 1 : 0;
    const bHttps = b.url_resolved.startsWith('https://') ? 1 : 0;
    if (bHttps !== aHttps) return bHttps - aHttps;
    if (b.lastcheckok !== a.lastcheckok) return b.lastcheckok - a.lastcheckok;
    return b.votes - a.votes;
  });
}

export async function getTopStations(limit: number = 120): Promise<Station[]> {
  const response = await fetchFromMirrors(
    `/stations/search?limit=${limit}&hidebroken=true&order=votes&reverse=true&is_https=true`
  );
  const stations: Station[] = await response.json();
  return filterAndNormalizeStations(stations);
}

export async function getTrendingStations(limit: number = 80): Promise<Station[]> {
  const response = await fetchFromMirrors(
    `/stations/search?limit=${limit}&hidebroken=true&order=clicktrend&reverse=true&is_https=true`
  );
  const stations: Station[] = await response.json();
  return filterAndNormalizeStations(stations);
}

export async function getStationsByTag(tag: string, limit: number = 80): Promise<Station[]> {
  const params = new URLSearchParams({
    tag: tag.toLowerCase(),
    limit: String(limit),
    hidebroken: 'true',
    order: 'votes',
    reverse: 'true',
  });
  const response = await fetchFromMirrors(`/stations/search?${params.toString()}`);
  const stations: Station[] = await response.json();
  return filterAndNormalizeStations(stations);
}

export async function searchStations(filters: SearchFilters): Promise<Station[]> {
  const params = new URLSearchParams();
  if (filters.name) params.append('name', filters.name);
  if (filters.country) params.append('country', filters.country);
  if (filters.language) params.append('language', filters.language);
  if (filters.tag) params.append('tag', filters.tag);
  if (filters.bitrateMin) params.append('bitrateMin', String(filters.bitrateMin));
  params.append('limit', String(filters.limit ?? 80));
  params.append('hidebroken', 'true');
  params.append('order', 'votes');
  params.append('reverse', 'true');

  const response = await fetchFromMirrors(`/stations/search?${params.toString()}`);
  const stations: Station[] = await response.json();
  return filterAndNormalizeStations(stations);
}

export async function getStationsByCountry(country: string, limit: number = 120): Promise<Station[]> {
  const params = new URLSearchParams({
    country,
    limit: String(limit),
    hidebroken: 'true',
    order: 'votes',
    reverse: 'true',
  });
  const response = await fetchFromMirrors(`/stations/search?${params.toString()}`);
  const stations: Station[] = await response.json();
  return filterAndNormalizeStations(stations);
}

export async function getCountries(): Promise<Country[]> {
  const response = await fetchFromMirrors('/countries?order=stationcount&reverse=true&hidebroken=true');
  const raw: Country[] = await response.json();
  return raw.filter((c) => c.name && c.stationcount > 0 && c.iso_3166_1);
}

export async function getRandomStations(limit: number = 30): Promise<Station[]> {
  const response = await fetchFromMirrors(
    `/stations/search?limit=${limit}&hidebroken=true&order=random&is_https=true`
  );
  const stations: Station[] = await response.json();
  return filterAndNormalizeStations(stations);
}

export async function getStationByUuid(stationuuid: string): Promise<Station | null> {
  try {
    const response = await fetchFromMirrors(`/stations/byuuid/${encodeURIComponent(stationuuid)}`);
    const stations: Station[] = await response.json();
    return stations[0] || null;
  } catch {
    return null;
  }
}

export async function clickStation(stationuuid: string): Promise<void> {
  try {
    await fetchFromMirrors(`/url/${encodeURIComponent(stationuuid)}`);
  } catch {
    // Non-critical community click counter
  }
}

export function getBestStreamUrl(station: Pick<Station, 'url_resolved' | 'url'>): string {
  return station.url_resolved || station.url;
}
