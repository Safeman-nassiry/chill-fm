/* eslint-disable react-refresh/only-export-components */
import { createContext, useContext, useState, useEffect, useCallback, useRef, type ReactNode } from 'react';
import { audioService } from '@/services/audioService';
import { clickStation, getBestStreamUrl } from '@/services/radioApi';
import { HealthStorage, RecentStorage, SettingsStorage } from '@/storage/chromeStorage';
import { soundManager } from '@/services/soundManager';
import { DEFAULT_VOLUME, DEFAULT_NOISE_VOLUME } from '@/constants';
import { toCompactStation, type AudioEngineState, type CompactStation, type Station } from '@/types';

interface PlayerContextValue extends AudioEngineState {
  isLoading: boolean;
  recentStations: CompactStation[];
  queue: CompactStation[];
  setQueue: (stations: (Station | CompactStation)[]) => void;
  playStation: (station: Station | CompactStation, newQueue?: (Station | CompactStation)[]) => Promise<void>;
  togglePlay: (station?: Station | CompactStation, newQueue?: (Station | CompactStation)[]) => Promise<void>;
  pause: () => Promise<void>;
  resume: () => Promise<void>;
  stop: () => Promise<void>;
  nextStation: () => Promise<void>;
  previousStation: () => Promise<void>;
  setVolume: (volume: number) => Promise<void>;
  toggleMute: () => Promise<void>;
  toggleNoise: () => Promise<void>;
  setNoiseVolume: (volume: number) => Promise<void>;
  setSleepTimer: (minutes: number | null) => Promise<void>;
  clearError: () => void;
  clearRecent: () => Promise<void>;
}

const PlayerContext = createContext<PlayerContextValue | null>(null);

const INITIAL_STATE: AudioEngineState = {
  status: 'idle',
  isPlaying: false,
  isBuffering: false,
  currentUrl: null,
  currentStation: null,
  volume: DEFAULT_VOLUME,
  isMuted: false,
  noiseEnabled: false,
  noiseVolume: DEFAULT_NOISE_VOLUME,
  sleepTimerEnd: null,
  error: null,
};

export function PlayerProvider({ children }: { children: ReactNode }) {
  const [engineState, setEngineState] = useState<AudioEngineState>(INITIAL_STATE);
  const [recentStations, setRecentStations] = useState<CompactStation[]>([]);
  const [queue, setQueueState] = useState<CompactStation[]>([]);

  const queueRef = useRef<CompactStation[]>([]);
  const currentStationRef = useRef<CompactStation | null>(null);
  const playStartTimeRef = useRef<number | null>(null);
  const volumeRef = useRef(DEFAULT_VOLUME);
  const mutedRef = useRef(false);

  const setQueue = useCallback((stations: (Station | CompactStation)[]) => {
    const compact = stations.map(toCompactStation);
    queueRef.current = compact;
    setQueueState(compact);
  }, []);

  // Hydrate initial audio state, recent stations, and UI sound preference
  useEffect(() => {
    let mounted = true;
    audioService.setupMessageListener();

    Promise.all([
      audioService.getState(),
      RecentStorage.getAll(),
      SettingsStorage.getUiSounds(),
    ]).then(([state, recents, uiSounds]) => {
      if (!mounted) return;
      soundManager.setMuted(!uiSounds);
      setEngineState(state);
      currentStationRef.current = state.currentStation;
      volumeRef.current = state.volume;
      mutedRef.current = state.isMuted;
      setRecentStations(recents);
    });

    const unsubState = audioService.subscribe((newState) => {
      if (!mounted) return;
      setEngineState(newState);
      if (newState.currentStation) {
        currentStationRef.current = newState.currentStation;
      }
      volumeRef.current = newState.volume;
      mutedRef.current = newState.isMuted;

      if (newState.status === 'playing' && playStartTimeRef.current && currentStationRef.current) {
        const elapsed = Date.now() - playStartTimeRef.current;
        if (elapsed >= 2000) {
          HealthStorage.recordSuccess(currentStationRef.current.stationuuid, Math.max(elapsed, 10000)).catch(() => {});
          playStartTimeRef.current = null;
        }
      }
    });

    const unsubError = audioService.onError((errMsg, stationuuid) => {
      if (!mounted) return;
      setEngineState((prev) => ({
        ...prev,
        status: 'error',
        isPlaying: false,
        isBuffering: false,
        error: errMsg,
      }));
      soundManager.play('error');

      const uuid = stationuuid ?? currentStationRef.current?.stationuuid;
      if (uuid) {
        let reason: 'timeout' | 'audio_decode' | 'network' | 'unknown' = 'unknown';
        const lower = errMsg.toLowerCase();
        if (lower.includes('timeout') || lower.includes('abort')) reason = 'timeout';
        else if (lower.includes('decode') || lower.includes('unsupported')) reason = 'audio_decode';
        else if (lower.includes('network') || lower.includes('connection')) reason = 'network';
        HealthStorage.recordFailure(uuid, reason).catch(() => {});
      }
    });

    return () => {
      mounted = false;
      unsubState();
      unsubError();
    };
  }, []);

  const playStation = useCallback(
    async (station: Station | CompactStation, newQueue?: (Station | CompactStation)[]) => {
      const compact = toCompactStation(station);
      if (newQueue && newQueue.length > 0) {
        setQueue(newQueue);
      }

      currentStationRef.current = compact;
      playStartTimeRef.current = Date.now();
      setEngineState((prev) => ({
        ...prev,
        status: 'loading',
        isBuffering: true,
        currentStation: compact,
        currentUrl: getBestStreamUrl(compact),
        error: null,
      }));

      soundManager.play('play');

      const updatedRecents = await RecentStorage.add(compact);
      setRecentStations(updatedRecents);
      await SettingsStorage.setLastStation(compact);

      // Register click asynchronously (non-blocking)
      clickStation(compact.stationuuid).catch(() => {});

      try {
        await audioService.play(
          getBestStreamUrl(compact),
          compact,
          volumeRef.current,
          mutedRef.current
        );
      } catch (err) {
        const message = err instanceof Error ? err.message : 'Unable to start stream';
        setEngineState((prev) => ({
          ...prev,
          status: 'error',
          isPlaying: false,
          isBuffering: false,
          error: message,
        }));
        HealthStorage.recordFailure(compact.stationuuid, 'unknown').catch(() => {});
      }
    },
    [setQueue]
  );

  const pause = useCallback(async () => {
    soundManager.play('pause');
    await audioService.pause();
    setEngineState((prev) => ({
      ...prev,
      status: 'paused',
      isPlaying: false,
      isBuffering: false,
    }));
  }, []);

  const resume = useCallback(async () => {
    const station = currentStationRef.current;
    if (!station) return;
    soundManager.play('play');
    playStartTimeRef.current = Date.now();
    setEngineState((prev) => ({
      ...prev,
      status: 'loading',
      isBuffering: true,
      error: null,
    }));
    await audioService.resume(getBestStreamUrl(station), station);
  }, []);

  const stop = useCallback(async () => {
    await audioService.stop();
    setEngineState((prev) => ({
      ...prev,
      status: 'idle',
      isPlaying: false,
      isBuffering: false,
      error: null,
    }));
  }, []);

  const togglePlay = useCallback(
    async (station?: Station | CompactStation, newQueue?: (Station | CompactStation)[]) => {
      if (station) {
        if (
          (engineState.isPlaying || engineState.status === 'loading') &&
          engineState.currentStation?.stationuuid === station.stationuuid
        ) {
          await pause();
        } else {
          await playStation(station, newQueue);
        }
        return;
      }

      if (engineState.isPlaying || engineState.status === 'loading') {
        await pause();
      } else if (engineState.currentStation) {
        await resume();
      } else if (queueRef.current.length > 0) {
        await playStation(queueRef.current[0]);
      }
    },
    [engineState.isPlaying, engineState.status, engineState.currentStation, pause, playStation, resume]
  );

  const nextStation = useCallback(async () => {
    const list = queueRef.current;
    if (list.length === 0) return;
    const currentId = currentStationRef.current?.stationuuid;
    const idx = currentId ? list.findIndex((s) => s.stationuuid === currentId) : -1;
    const next = list[(idx + 1) % list.length];
    if (next) await playStation(next);
  }, [playStation]);

  const previousStation = useCallback(async () => {
    const list = queueRef.current;
    if (list.length === 0) return;
    const currentId = currentStationRef.current?.stationuuid;
    const idx = currentId ? list.findIndex((s) => s.stationuuid === currentId) : 0;
    const prev = list[(idx - 1 + list.length) % list.length];
    if (prev) await playStation(prev);
  }, [playStation]);

  // Listen for OS Media Session next/prev hardware keys
  useEffect(() => {
    return audioService.onMediaNavigation((dir) => {
      if (dir === 'next') nextStation();
      else previousStation();
    });
  }, [nextStation, previousStation]);

  const setVolume = useCallback(async (volume: number) => {
    const clamped = Math.max(0, Math.min(1, volume));
    volumeRef.current = clamped;
    setEngineState((prev) => ({
      ...prev,
      volume: clamped,
      isMuted: clamped > 0 ? false : prev.isMuted,
    }));
    await audioService.setVolume(clamped);
    await SettingsStorage.setVolume(clamped);
  }, []);

  const toggleMute = useCallback(async () => {
    const nextMuted = !mutedRef.current;
    mutedRef.current = nextMuted;
    setEngineState((prev) => ({ ...prev, isMuted: nextMuted }));
    if (nextMuted) await audioService.mute();
    else await audioService.unmute();
    await SettingsStorage.setMuted(nextMuted);
  }, []);

  const toggleNoise = useCallback(async () => {
    if (engineState.noiseEnabled) {
      await audioService.stopNoise();
      setEngineState((prev) => ({ ...prev, noiseEnabled: false }));
    } else {
      await audioService.playNoise(engineState.noiseVolume);
      setEngineState((prev) => ({ ...prev, noiseEnabled: true }));
    }
  }, [engineState.noiseEnabled, engineState.noiseVolume]);

  const setNoiseVolume = useCallback(async (volume: number) => {
    const clamped = Math.max(0, Math.min(1, volume));
    setEngineState((prev) => ({ ...prev, noiseVolume: clamped }));
    await audioService.setNoiseVolume(clamped);
    await SettingsStorage.setNoiseVolume(clamped);
  }, []);

  const setSleepTimer = useCallback(async (minutes: number | null) => {
    await audioService.setSleepTimer(minutes);
    setEngineState((prev) => ({
      ...prev,
      sleepTimerEnd: minutes ? Date.now() + minutes * 60 * 1000 : null,
    }));
  }, []);

  const clearError = useCallback(() => {
    setEngineState((prev) => ({
      ...prev,
      error: null,
      status: prev.isPlaying ? 'playing' : 'idle',
    }));
  }, []);

  const clearRecent = useCallback(async () => {
    await RecentStorage.clear();
    setRecentStations([]);
  }, []);

  const value: PlayerContextValue = {
    ...engineState,
    isLoading: engineState.status === 'loading' || engineState.status === 'buffering',
    recentStations,
    queue,
    setQueue,
    playStation,
    togglePlay,
    pause,
    resume,
    stop,
    nextStation,
    previousStation,
    setVolume,
    toggleMute,
    toggleNoise,
    setNoiseVolume,
    setSleepTimer,
    clearError,
    clearRecent,
  };

  return <PlayerContext.Provider value={value}>{children}</PlayerContext.Provider>;
}

export function usePlayerContext(): PlayerContextValue {
  const ctx = useContext(PlayerContext);
  if (!ctx) {
    throw new Error('usePlayerContext must be used within a PlayerProvider');
  }
  return ctx;
}
