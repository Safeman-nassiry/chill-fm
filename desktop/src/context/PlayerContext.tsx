import { createContext, useContext, useState, useEffect, useCallback, useRef, type ReactNode } from 'react';
import { desktopAudioEngine } from '@/services/desktopAudioEngine';
import { clickStation, getBestStreamUrl } from '@/services/radioApi';
import { tauriBridge } from '@/services/tauriBridge';
import {
  CustomStationsStorage,
  DEFAULT_USER_PREFS,
  HealthStorage,
  PresetsStorage,
  RecentStorage,
  SettingsStorage,
} from '@/storage/desktopStorage';
import { soundManager } from '@/services/soundManager';
import { DEFAULT_VOLUME, DEFAULT_NOISE_VOLUME, PRESET_SLOT_COUNT } from '@/constants';
import { generateStationFrequency } from '@/utils';
import {
  toCompactStation,
  type AmbientSoundType,
  type AudioEngineState,
  type CompactStation,
  type PlaybackSnapshot,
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

function toPlaybackSnapshot(state: AudioEngineState): PlaybackSnapshot {
  const mappedStatus: PlaybackSnapshot['status'] =
    state.status === 'buffering' ? 'loading' : state.status;
  const station = state.currentStation;
  return {
    status: mappedStatus,
    stationUuid: station?.stationuuid ?? null,
    stationName: station?.name ?? 'Chill FM',
    country: station?.country || 'Global',
    frequency: station ? generateStationFrequency(station.stationuuid) : '98.4',
    volume: state.volume,
    isMuted: state.isMuted,
  };
}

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
  const engineStateRef = useRef<AudioEngineState>(INITIAL_STATE);

  const pushSnapshotToRust = useCallback((state: AudioEngineState) => {
    tauriBridge.updatePlaybackSnapshot(toPlaybackSnapshot(state)).catch(() => {});
  }, []);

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
      const nextState: AudioEngineState = {
        ...engineStateRef.current,
        status: 'loading',
        isBuffering: true,
        currentStation: compact,
        currentUrl: getBestStreamUrl(compact),
        error: null,
      };
      engineStateRef.current = nextState;
      setEngineState(nextState);
      pushSnapshotToRust(nextState);

      soundManager.play('play');

      const updatedRecents = await RecentStorage.add(compact);
      setRecentStations(updatedRecents);
      await SettingsStorage.setLastStation(compact);

      if (!compact.isCustom) {
        clickStation(compact.stationuuid).catch(() => {});
      }

      try {
        await desktopAudioEngine.play(
          getBestStreamUrl(compact),
          compact,
          volumeRef.current,
          mutedRef.current
        );
      } catch (err) {
        const message = err instanceof Error ? err.message : 'Unable to start stream';
        const errState: AudioEngineState = {
          ...engineStateRef.current,
          status: 'error',
          isPlaying: false,
          isBuffering: false,
          error: message,
        };
        engineStateRef.current = errState;
        setEngineState(errState);
        pushSnapshotToRust(errState);
        if (!compact.isCustom) {
          HealthStorage.recordFailure(compact.stationuuid, 'unknown').catch(() => {});
        }
      }
    },
    [setQueue, pushSnapshotToRust]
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

  const pause = useCallback(async () => {
    soundManager.play('pause');
    desktopAudioEngine.pause();
  }, []);

  const resume = useCallback(async () => {
    const station = currentStationRef.current;
    if (!station) return;
    soundManager.play('play');
    playStartTimeRef.current = Date.now();
    desktopAudioEngine.resume(getBestStreamUrl(station), station);
  }, []);

  const stop = useCallback(async () => {
    desktopAudioEngine.stop();
  }, []);

  const togglePlay = useCallback(
    async (station?: Station | CompactStation, newQueue?: (Station | CompactStation)[]) => {
      const state = engineStateRef.current;
      if (station) {
        if (
          (state.isPlaying || state.status === 'loading') &&
          state.currentStation?.stationuuid === station.stationuuid
        ) {
          await pause();
        } else {
          await playStation(station, newQueue);
        }
        return;
      }

      if (state.isPlaying || state.status === 'loading') {
        await pause();
      } else if (state.currentStation) {
        await resume();
      } else if (queueRef.current.length > 0) {
        await playStation(queueRef.current[0]);
      }
    },
    [pause, playStation, resume]
  );

  // Hydrate initial persisted audio settings, last station, recents, presets, custom stations & prefs
  useEffect(() => {
    let mounted = true;

    Promise.all([
      SettingsStorage.getVolume(),
      SettingsStorage.getMuted(),
      SettingsStorage.getNoiseVolume(),
      SettingsStorage.getLastStation(),
      RecentStorage.getAll(),
      PresetsStorage.getAll(),
      CustomStationsStorage.getAll(),
      SettingsStorage.getUserPrefs(),
    ]).then(([vol, muted, noiseVol, lastStation, recents, savedPresets, savedCustom, savedPrefs]) => {
      if (!mounted) return;
      soundManager.setMuted(!savedPrefs.uiSounds);
      volumeRef.current = vol;
      mutedRef.current = muted;
      currentStationRef.current = lastStation;

      desktopAudioEngine.hydrateDefaults({
        volume: vol,
        isMuted: muted,
        noiseVolume: noiseVol,
        lastStation,
      });

      const hydratedState = desktopAudioEngine.getState();
      engineStateRef.current = hydratedState;
      setEngineState(hydratedState);
      pushSnapshotToRust(hydratedState);

      setRecentStations(recents);
      setPresets(savedPresets);
      setCustomStations(savedCustom);
      setUserPrefs(savedPrefs);
      userPrefsRef.current = savedPrefs;
    });

    const unsubState = desktopAudioEngine.subscribe((newState) => {
      if (!mounted) return;
      engineStateRef.current = newState;
      setEngineState(newState);
      if (newState.currentStation) {
        currentStationRef.current = newState.currentStation;
      }
      volumeRef.current = newState.volume;
      mutedRef.current = newState.isMuted;
      pushSnapshotToRust(newState);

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

    const unsubError = desktopAudioEngine.onError((errMsg, stationuuid) => {
      if (!mounted) return;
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

      if (
        userPrefsRef.current.autoSkipBroken &&
        !isCustom &&
        uuid &&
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
  }, [nextStation, pushSnapshotToRust]);

  // Listen to OS MediaSession Next/Prev keys
  useEffect(() => {
    return desktopAudioEngine.onMediaNavigation((dir) => {
      if (dir === 'next') nextStation();
      else previousStation();
    });
  }, [nextStation, previousStation]);

  // Listen to Floating Widget & System Tray remote commands (chillfm://remote-command)
  useEffect(() => {
    let active = true;
    let unlisten: (() => void) | null = null;

    tauriBridge
      .onRemoteCommand((cmd) => {
        if (!active) return;
        if (cmd === 'toggle-play') {
          togglePlay();
        } else if (cmd === 'next') {
          nextStation();
        } else if (cmd === 'prev') {
          previousStation();
        }
      })
      .then((fn) => {
        if (active) unlisten = fn;
        else fn();
      })
      .catch(() => {});

    return () => {
      active = false;
      unlisten?.();
    };
  }, [togglePlay, nextStation, previousStation]);

  const setVolume = useCallback(async (volume: number) => {
    const clamped = Math.max(0, Math.min(1, volume));
    volumeRef.current = clamped;
    desktopAudioEngine.setVolume(clamped);
    await SettingsStorage.setVolume(clamped);
  }, []);

  const toggleMute = useCallback(async () => {
    const nextMuted = !mutedRef.current;
    mutedRef.current = nextMuted;
    if (nextMuted) desktopAudioEngine.mute();
    else desktopAudioEngine.unmute();
    await SettingsStorage.setMuted(nextMuted);
  }, []);

  const setAmbientType = useCallback(async (mode: AmbientSoundType) => {
    await desktopAudioEngine.setAmbient(mode, engineStateRef.current.noiseVolume);
  }, []);

  const cycleAmbient = useCallback(async () => {
    const order: AmbientSoundType[] = ['off', 'brown', 'rain', 'vinyl'];
    const idx = order.indexOf(engineStateRef.current.ambientType);
    const next = order[(idx + 1) % order.length];
    await setAmbientType(next);
  }, [setAmbientType]);

  const setNoiseVolume = useCallback(async (volume: number) => {
    const clamped = Math.max(0, Math.min(1, volume));
    desktopAudioEngine.setNoiseVolume(clamped);
    await SettingsStorage.setNoiseVolume(clamped);
  }, []);

  const setSleepTimer = useCallback(async (minutes: number | null) => {
    desktopAudioEngine.setSleepTimer(minutes);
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
