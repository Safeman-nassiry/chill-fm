import type { ClassValue } from 'clsx';
import { clsx } from 'clsx';
import { twMerge } from 'tailwind-merge';

export function cn(...inputs: ClassValue[]): string {
  return twMerge(clsx(inputs));
}

export function generateStationFrequency(stationUuid: string): string {
  let hash = 0;
  for (let i = 0; i < stationUuid.length; i++) {
    const char = stationUuid.charCodeAt(i);
    hash = (hash << 5) - hash + char;
    hash = hash & hash;
  }
  const minFreq = 88.1;
  const maxFreq = 107.9;
  const normalized = (Math.abs(hash) % 1000) / 1000;
  const freq = minFreq + normalized * (maxFreq - minFreq);
  return freq.toFixed(1);
}

export function frequencyToDialPercent(freqStr: string): number {
  const num = parseFloat(freqStr);
  if (Number.isNaN(num)) return 50;
  return clamp(((num - 87.5) / (108.0 - 87.5)) * 100, 4, 96);
}

export function countryCodeToFlag(countryCode?: string | null): string {
  if (!countryCode || countryCode.length !== 2) return '🌍';
  const code = countryCode.toUpperCase();
  if (!/^[A-Z]{2}$/.test(code)) return '🌍';
  const codePoints = [...code].map((c) => 0x1f1e6 + c.charCodeAt(0) - 65);
  return String.fromCodePoint(...codePoints);
}

export function parseStationTags(tags?: string | null, max = 3): string[] {
  if (!tags) return [];
  return tags
    .split(',')
    .map((t) => t.trim())
    .filter((t) => t.length >= 2 && t.length <= 22)
    .slice(0, max);
}

export function formatRemainingTime(targetTimestamp: number | null): string | null {
  if (!targetTimestamp) return null;
  const diffMs = targetTimestamp - Date.now();
  if (diffMs <= 0) return null;
  const totalSec = Math.ceil(diffMs / 1000);
  const mins = Math.floor(totalSec / 60);
  const secs = totalSec % 60;
  return `${mins}:${secs.toString().padStart(2, '0')}`;
}

export function debounce<Args extends unknown[]>(
  fn: (...args: Args) => void,
  delay: number
): (...args: Args) => void {
  let timeoutId: ReturnType<typeof setTimeout>;
  return (...args: Args) => {
    clearTimeout(timeoutId);
    timeoutId = setTimeout(() => fn(...args), delay);
  };
}

export function truncateText(text: string, maxLength: number): string {
  if (text.length <= maxLength) return text;
  return text.slice(0, maxLength).trimEnd() + '…';
}

export function getInitials(name: string): string {
  const words = name
    .replace(/[^a-zA-Z0-9\u0600-\u06FF\s]/g, ' ')
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (words.length === 0) return 'FM';
  if (words.length === 1) return words[0].slice(0, 2).toUpperCase();
  return (words[0][0] + words[1][0]).toUpperCase();
}

const STUDIO_GRADIENTS = [
  ['#FF7A2F', '#C2410C'],
  ['#2DD4BF', '#0F766E'],
  ['#818CF8', '#4338CA'],
  ['#F472B6', '#BE185D'],
  ['#34D399', '#047857'],
  ['#38BDF8', '#0369A1'],
  ['#FBBF24', '#B45309'],
  ['#A78BFA', '#6D28D9'],
];

export function getStationColorPair(seed: string): [string, string] {
  let hash = 0;
  for (let i = 0; i < seed.length; i++) {
    hash = seed.charCodeAt(i) + ((hash << 5) - hash);
  }
  const index = Math.abs(hash) % STUDIO_GRADIENTS.length;
  const pair = STUDIO_GRADIENTS[index];
  return [pair[0], pair[1]];
}

export function generateGradientFromString(str: string): string {
  const [c1, c2] = getStationColorPair(str);
  return `linear-gradient(135deg, ${c1}, ${c2})`;
}

export function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export function clamp(value: number, min: number, max: number): number {
  return Math.min(Math.max(value, min), max);
}
