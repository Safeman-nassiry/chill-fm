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

export function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export function clamp(value: number, min: number, max: number): number {
  return Math.min(Math.max(value, min), max);
}
