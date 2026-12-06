import { AUDIO_MESSAGE_TYPES, DEFAULT_VOLUME, DEFAULT_NOISE_VOLUME } from '@/constants';
import type { AmbientSoundType, AudioEngineState, CompactStation } from '@/types';

function isExtensionContext(): boolean {
  return typeof chrome !== 'undefined' && Boolean(chrome.runtime?.sendMessage);
}

const DEFAULT_STATE: AudioEngineState = {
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

class AudioService {
  private listeners: Set<(state: AudioEngineState) => void> = new Set();
  private errorListeners: Set<(error: string, stationuuid?: string | null) => void> = new Set();
  private mediaNavListeners: Set<(dir: 'next' | 'prev') => void> = new Set();
  private listenerRegistered = false;
  private fallbackAudio: HTMLAudioElement | null = null;
  private fallbackState: AudioEngineState = { ...DEFAULT_STATE };

  private async sendMessage(
    type: string,
    payload?: Record<string, unknown>
  ): Promise<Record<string, unknown>> {
    if (!isExtensionContext()) {
      return this.handleFallback(type, payload);
    }

    return new Promise((resolve, reject) => {
      chrome.runtime.sendMessage({ target: 'background', type, ...payload }, (response) => {
        if (chrome.runtime.lastError) {
          reject(new Error(chrome.runtime.lastError.message));
        } else if (response?.error) {
          reject(new Error(String(response.error)));
        } else {
          resolve((response as Record<string, unknown>) ?? {});
        }
      });
    });
  }

  private async handleFallback(
    type: string,
    payload?: Record<string, unknown>
  ): Promise<Record<string, unknown>> {
    if (!this.fallbackAudio) {
      this.fallbackAudio = new Audio();
      this.fallbackAudio.volume = this.fallbackState.volume;
    }
    const audio = this.fallbackAudio;

    switch (type) {
      case AUDIO_MESSAGE_TYPES.PLAY: {
        const url = String(payload?.url ?? '');
        const station = (payload?.station as CompactStation) ?? null;
        this.fallbackState = {
          ...this.fallbackState,
          status: 'loading',
          currentUrl: url,
          currentStation: station,
          error: null,
        };
        this.emitState(this.fallbackState);
        audio.src = url;
        audio
          .play()
          .then(() => {
            this.fallbackState = {
              ...this.fallbackState,
              status: 'playing',
              isPlaying: true,
              isBuffering: false,
            };
            this.emitState(this.fallbackState);
          })
          .catch((e) => {
            this.fallbackState = {
              ...this.fallbackState,
              status: 'error',
              isPlaying: false,
              isBuffering: false,
              error: String(e),
            };
            this.emitState(this.fallbackState);
          });
        return { success: true };
      }
      case AUDIO_MESSAGE_TYPES.PAUSE:
        audio.pause();
        this.fallbackState = { ...this.fallbackState, status: 'paused', isPlaying: false, isBuffering: false };
        this.emitState(this.fallbackState);
        return { success: true };
      case AUDIO_MESSAGE_TYPES.RESUME:
        if (this.fallbackState.currentUrl) {
          return this.handleFallback(AUDIO_MESSAGE_TYPES.PLAY, {
            url: this.fallbackState.currentUrl,
            station: this.fallbackState.currentStation,
          });
        }
        return { success: true };
      case AUDIO_MESSAGE_TYPES.STOP:
        audio.pause();
        audio.src = '';
        this.fallbackState = { ...this.fallbackState, status: 'idle', isPlaying: false, isBuffering: false };
        this.emitState(this.fallbackState);
        return { success: true };
      case AUDIO_MESSAGE_TYPES.VOLUME:
        audio.volume = Number(payload?.volume ?? DEFAULT_VOLUME);
        this.fallbackState = { ...this.fallbackState, volume: audio.volume, isMuted: false };
        this.emitState(this.fallbackState);
        return { success: true };
      case AUDIO_MESSAGE_TYPES.MUTE:
        audio.muted = true;
        this.fallbackState = { ...this.fallbackState, isMuted: true };
        this.emitState(this.fallbackState);
        return { success: true };
      case AUDIO_MESSAGE_TYPES.UNMUTE:
        audio.muted = false;
        this.fallbackState = { ...this.fallbackState, isMuted: false };
        this.emitState(this.fallbackState);
        return { success: true };
      case AUDIO_MESSAGE_TYPES.SET_AMBIENT: {
        const mode = (payload?.mode as AmbientSoundType) ?? 'off';
        this.fallbackState = { ...this.fallbackState, ambientType: mode, noiseEnabled: mode !== 'off' };
        this.emitState(this.fallbackState);
        return { success: true };
      }
      case AUDIO_MESSAGE_TYPES.GET_STATE:
        return this.fallbackState as unknown as Record<string, unknown>;
      default:
        return { success: true };
    }
  }

  private emitState(state: AudioEngineState): void {
    this.listeners.forEach((cb) => cb(state));
  }

  async play(url: string, station: CompactStation, volume?: number, isMuted?: boolean): Promise<void> {
    await this.sendMessage(AUDIO_MESSAGE_TYPES.PLAY, { url, station, volume, isMuted });
  }

  async pause(): Promise<void> {
    await this.sendMessage(AUDIO_MESSAGE_TYPES.PAUSE);
  }

  async resume(url?: string, station?: CompactStation | null): Promise<void> {
    await this.sendMessage(AUDIO_MESSAGE_TYPES.RESUME, { url, station: station ?? undefined });
  }

  async stop(): Promise<void> {
    await this.sendMessage(AUDIO_MESSAGE_TYPES.STOP);
  }

  async setVolume(volume: number): Promise<void> {
    await this.sendMessage(AUDIO_MESSAGE_TYPES.VOLUME, { volume });
  }

  async mute(): Promise<void> {
    await this.sendMessage(AUDIO_MESSAGE_TYPES.MUTE);
  }

  async unmute(): Promise<void> {
    await this.sendMessage(AUDIO_MESSAGE_TYPES.UNMUTE);
  }

  async setAmbient(mode: AmbientSoundType, volume?: number): Promise<void> {
    await this.sendMessage(AUDIO_MESSAGE_TYPES.SET_AMBIENT, { mode, volume });
  }

  async setNoiseVolume(volume: number): Promise<void> {
    await this.sendMessage(AUDIO_MESSAGE_TYPES.NOISE_VOLUME, { volume });
  }

  async setSleepTimer(minutes: number | null): Promise<void> {
    await this.sendMessage(AUDIO_MESSAGE_TYPES.SET_SLEEP_TIMER, { minutes });
  }

  async getState(): Promise<AudioEngineState> {
    try {
      const response = await this.sendMessage(AUDIO_MESSAGE_TYPES.GET_STATE);
      return {
        status: (response.status as AudioEngineState['status']) ?? 'idle',
        isPlaying: Boolean(response.isPlaying),
        isBuffering: Boolean(response.isBuffering),
        currentUrl: (response.currentUrl as string) ?? null,
        currentStation: (response.currentStation as CompactStation) ?? null,
        volume: typeof response.volume === 'number' ? response.volume : DEFAULT_VOLUME,
        isMuted: Boolean(response.isMuted),
        ambientType: (response.ambientType as AmbientSoundType) ?? (response.noiseEnabled ? 'brown' : 'off'),
        noiseEnabled: Boolean(response.noiseEnabled),
        noiseVolume:
          typeof response.noiseVolume === 'number' ? response.noiseVolume : DEFAULT_NOISE_VOLUME,
        sleepTimerEnd: typeof response.sleepTimerEnd === 'number' ? response.sleepTimerEnd : null,
        error: (response.error as string) ?? null,
      };
    } catch {
      return { ...DEFAULT_STATE };
    }
  }

  subscribe(callback: (state: AudioEngineState) => void): () => void {
    this.setupMessageListener();
    this.listeners.add(callback);
    return () => this.listeners.delete(callback);
  }

  onError(callback: (error: string, stationuuid?: string | null) => void): () => void {
    this.setupMessageListener();
    this.errorListeners.add(callback);
    return () => this.errorListeners.delete(callback);
  }

  onMediaNavigation(callback: (dir: 'next' | 'prev') => void): () => void {
    this.setupMessageListener();
    this.mediaNavListeners.add(callback);
    return () => this.mediaNavListeners.delete(callback);
  }

  setupMessageListener(): void {
    if (this.listenerRegistered || !isExtensionContext()) return;
    this.listenerRegistered = true;

    chrome.runtime.onMessage.addListener((message) => {
      if (!message || message.target !== 'popup') return;

      if (message.type === AUDIO_MESSAGE_TYPES.STATE_UPDATE && message.state) {
        this.emitState(message.state as AudioEngineState);
      } else if (message.type === AUDIO_MESSAGE_TYPES.AUDIO_ERROR) {
        const errMsg = String(message.error ?? 'Stream playback failed');
        this.errorListeners.forEach((cb) => cb(errMsg, message.stationuuid ?? null));
      } else if (message.type === AUDIO_MESSAGE_TYPES.MEDIA_NEXT) {
        this.mediaNavListeners.forEach((cb) => cb('next'));
      } else if (message.type === AUDIO_MESSAGE_TYPES.MEDIA_PREV) {
        this.mediaNavListeners.forEach((cb) => cb('prev'));
      }
    });
  }
}

export const audioService = new AudioService();
