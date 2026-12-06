/* eslint-disable react-refresh/only-export-components */
import { createContext, useContext, useState, useEffect, useCallback, useRef, type ReactNode } from 'react';
import { audioService } from '@/services/audioService';
import { clickStation, getBestStreamUrl } from '@/services/radioApi';
import {
  CustomStationsStorage,
  DEFAULT_USER_PREFS,
  HealthStorage,
  PresetsStorage,
  RecentStorage,
  SettingsStorage,
} from '@/storage/chromeStorage';
import { soundManager } from '@/services/soundManager';
import { DEFAULT_VOLUME, DEFAULT_NOISE_VOLUME, PRESET_SLOT_COUNT } from '@/constants';
import {
  toCompactStation,
  type AmbientSoundType,
  type AudioEngineState,
  type CompactStation,
  type Station,
  type UserPreferences,
} from '@/types';

interface PlayerContextValue extends AudioEngineState {
  isLoading: boolean;
  recentStations: CompactStation[];
  presets: (CompactStation | null)[];
  customStations: CompactStation[];
  userPrefs: UserPreferences;
  queue: CompactStation[];
  setQueue: (stations: (Station | CompactStation)[]) => void;
  playStation: (station: Station | CompactStation, newQueue?: (Station | CompactStation)[]) => Promise<void>;
  togglePlay: (station?: Station | CompactStation, newQueue?: (Station | CompactStation)[]) => Promise<void>;
  pause: () => Promise<void>;
  resume: () => Promise<void>;
  stop: () => Promise<void>;
  nextStation: () => Promise<void>;
  previousStation: () => Promise<void>;
  tuneByRatio: (ratio: number) => Promise<void>;
  setVolume: (volume: number) => Promise<void>;
  toggleMute: () => Promise<void>;
  setAmbientType: (mode: AmbientSoundType) => Promise<void>;
  cycleAmbient: () => Promise<void>;
  setNoiseVolume: (volume: number) => Promise<void>;
  setSleepTimer: (minutes: number | null) => Promise<void>;
  pinPreset: (index: number, station?: CompactStation | null) => Promise<void>;
  playPreset: (index: number) => Promise<void>;
  addCustomStation: (input: { name: string; url: string; tags?: string; country?: string }) => Promise<void>;
  removeCustomStation: (stationuuid: string) => Promise<void>;
  updateUserPrefs: (patch: Partial<UserPreferences>) => Promise<void>;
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
  ambientType: 'off',
  noiseEnabled: false,
  noiseVolume: DEFAULT_NOISE_VOLUME,
  sleepTimerEnd: null,
  error: null,
};

export function PlayerProvider({ children }: { children: ReactNode }) {
  const [engineState, setEngineState] = useState<AudioEngineState>(INITIAL_STATE);
  const [recentStations, setRecentStations] = useState<CompactStation[]>([]);
  const [presets, setPresets] = useState<(CompactStation | null)[]>(Array(PRESET_SLOT_COUNT).fill(null));
  const [customStations, setCustomStations] = useState<CompactStation[]>([]);
  const [userPrefs, setUserPrefs] = useState<UserPreferences>(DEFAULT_USER_PREFS);
  const [queue, setQueueState] = useState<CompactStation[]>([]);

  const queueRef = useRef<CompactStation[]>([]);
  const currentStationRef = useRef<CompactStation | null>(null);
  const playStartTimeRef = useRef<number | null>(null);
  const volumeRef = useRef(DEFAULT_VOLUME);
  const mutedRef = useRef(false);
  const userPrefsRef = useRef<UserPreferences>(DEFAULT_USER_PREFS);
  const autoSkipCountRef = useRef(0);

  const setQueue = useCallback((stations: (Station | CompactStation)[]) => {
    const compact = stations.map(toCompactStation);
    queueRef.current = compact;
    setQueueState(compact);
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

      if (!compact.isCustom) {
        clickStation(compact.stationuuid).catch(() => {});
      }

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
        if (!compact.isCustom) {
          HealthStorage.recordFailure(compact.stationuuid, 'unknown').catch(() => {});
        }
      }
    },
    [setQueue]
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

  const tuneByRatio = useCallback(
    async (ratio: number) => {
      const list = queueRef.current;
      if (list.length === 0) return;
      const clamped = Math.max(0, Math.min(0.9999, ratio));
      const idx = Math.floor(clamped * Math.min(list.length, 40));
      const picked = list[idx];
      if (picked && picked.stationuuid !== currentStationRef.current?.stationuuid) {
        await playStation(picked);
      }
    },
    [playStation]
  );

  // Hydrate initial audio state, recents, presets, custom stations & user preferences
  useEffect(() => {
    let mounted = true;
    audioService.setupMessageListener();

    Promise.all([
      audioService.getState(),
      RecentStorage.getAll(),
      PresetsStorage.getAll(),
      CustomStationsStorage.getAll(),
      SettingsStorage.getUserPrefs(),
    ]).then(([state, recents, savedPresets, savedCustom, savedPrefs]) => {
      if (!mounted) return;
      soundManager.setMuted(!savedPrefs.uiSounds);
      setEngineState(state);
      currentStationRef.current = state.currentStation;
      volumeRef.current = state.volume;
      mutedRef.current = state.isMuted;
      setRecentStations(recents);
      setPresets(savedPresets);
      setCustomStations(savedCustom);
      setUserPrefs(savedPrefs);
      userPrefsRef.current = savedPrefs;
    });

    const unsubState = audioService.subscribe((newState) => {
      if (!mounted) return;
      setEngineState(newState);
      if (newState.currentStation) {
        currentStationRef.current = newState.currentStation;
      }
      volumeRef.current = newState.volume;
      mutedRef.current = newState.isMuted;

      if (newState.status === 'playing') {
        autoSkipCountRef.current = 0;
        if (playStartTimeRef.current && currentStationRef.current && !currentStationRef.current.isCustom) {
          const elapsed = Date.now() - playStartTimeRef.current;
          if (elapsed >= 2000) {
            HealthStorage.recordSuccess(currentStationRef.current.stationuuid, Math.max(elapsed, 10000)).catch(() => {});
            playStartTimeRef.current = null;
          }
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
      const isCustom = currentStationRef.current?.isCustom;
      if (uuid && !isCustom) {
        let reason: 'timeout' | 'audio_decode' | 'network' | 'unknown' = 'unknown';
        const lower = errMsg.toLowerCase();
        if (lower.includes('timeout') || lower.includes('abort')) reason = 'timeout';
        else if (lower.includes('decode') || lower.includes('unsupported')) reason = 'audio_decode';
        else if (lower.includes('network') || lower.includes('connection')) reason = 'network';
        HealthStorage.recordFailure(uuid, reason).catch(() => {});
      }

      // Smart Auto-Skip if enabled and not an intentional QA/custom station test
      if (
        userPrefsRef.current.autoSkipBroken &&
        !isCustom &&
        uuid &&
        !uuid.startsWith('qa-') &&
        queueRef.current.length > 1 &&
        autoSkipCountRef.current < 2
      ) {
        autoSkipCountRef.current++;
        setTimeout(() => {
          if (mounted) nextStation();
        }, 1400);
      }
    });

    return () => {
      mounted = false;
      unsubState();
      unsubError();
    };
  }, [nextStation]);

  useEffect(() => {
    return audioService.onMediaNavigation((dir) => {
      if (dir === 'next') nextStation();
      else previousStation();
    });
  }, [nextStation, previousStation]);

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

  const setAmbientType = useCallback(
    async (mode: AmbientSoundType) => {
      setEngineState((prev) => ({ ...prev, ambientType: mode, noiseEnabled: mode !== 'off' }));
      await audioService.setAmbient(mode, engineState.noiseVolume);
    },
    [engineState.noiseVolume]
  );

  const cycleAmbient = useCallback(async () => {
    const order: AmbientSoundType[] = ['off', 'brown', 'rain', 'vinyl'];
    const idx = order.indexOf(engineState.ambientType);
    const next = order[(idx + 1) % order.length];
    await setAmbientType(next);
  }, [engineState.ambientType, setAmbientType]);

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

  const pinPreset = useCallback(async (index: number, station?: CompactStation | null) => {
    const target = station === undefined ? currentStationRef.current : station;
    const updated = await PresetsStorage.setSlot(index, target ?? null);
    setPresets(updated);
    soundManager.play(target ? 'favoriteAdd' : 'favoriteRemove');
  }, []);

  const playPreset = useCallback(
    async (index: number) => {
      const slot = presets[index];
      if (slot) {
        await playStation(slot);
      } else if (currentStationRef.current) {
        await pinPreset(index, currentStationRef.current);
      }
    },
    [presets, playStation, pinPreset]
  );

  const addCustomStation = useCallback(
    async (input: { name: string; url: string; tags?: string; country?: string }) => {
      const updated = await CustomStationsStorage.add(input);
      setCustomStations(updated);
    },
    []
  );

  const removeCustomStation = useCallback(async (stationuuid: string) => {
    const updated = await CustomStationsStorage.remove(stationuuid);
    setCustomStations(updated);
  }, []);

  const updateUserPrefs = useCallback(async (patch: Partial<UserPreferences>) => {
    const next = { ...userPrefsRef.current, ...patch };
    userPrefsRef.current = next;
    setUserPrefs(next);
    soundManager.setMuted(!next.uiSounds);
    await SettingsStorage.setUserPrefs(next);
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
    presets,
    customStations,
    userPrefs,
    queue,
    setQueue,
    playStation,
    togglePlay,
    pause,
    resume,
    stop,
    nextStation,
    previousStation,
    tuneByRatio,
    setVolume,
    toggleMute,
    setAmbientType,
    cycleAmbient,
    setNoiseVolume,
    setSleepTimer,
    pinPreset,
    playPreset,
    addCustomStation,
    removeCustomStation,
    updateUserPrefs,
    clearError,
    clearRecent,
  };

  return <PlayerContext.Provider value={value}>{children}</PlayerContext.Provider>;
}

export function usePlayerContext(): PlayerContextValue {
  const ctx = useContext(PlayerContext);
  if (!ctx) throw new Error('usePlayerContext must be used within a PlayerProvider');
  return ctx;
}
