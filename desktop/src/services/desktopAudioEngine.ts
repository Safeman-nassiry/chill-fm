import { DEFAULT_VOLUME, DEFAULT_NOISE_VOLUME } from '@/constants';
import type {
  AmbientSoundType,
  AudioEngineState,
  CompactStation,
  PlaybackStatus,
} from '@/types';

type StateListener = (state: AudioEngineState) => void;
type ErrorListener = (error: string, stationuuid: string | null) => void;
type MediaNavListener = (direction: 'next' | 'prev') => void;

/**
 * Direct low-latency Desktop Audio Engine:
 * - HTML5 Audio element with automatic network reconnect
 * - 3-Mode Web Audio Focus Ambience Synthesizer (Brown Noise / Soft Rain / Warm Vinyl)
 * - Gentle fade-out Sleep Timer
 * - Native OS MediaSession hardware keys (Play/Pause/Next/Previous)
 */
class DesktopAudioEngine {
  private audioElement: HTMLAudioElement | null = null;
  private currentUrl: string | null = null;
  private currentStation: CompactStation | null = null;
  private currentStatus: PlaybackStatus = 'idle';
  private lastError: string | null = null;
  private desiredVolume = DEFAULT_VOLUME;
  private desiredMuted = false;
  private shouldBePlaying = false;
  private reconnectAttempts = 0;
  private reconnectTimer: ReturnType<typeof setTimeout> | null = null;

  // Ambience Synthesizer
  private audioContext: AudioContext | null = null;
  private noiseSource: AudioBufferSourceNode | null = null;
  private noiseFilter: BiquadFilterNode | null = null;
  private noiseGain: GainNode | null = null;
  private ambientType: AmbientSoundType = 'off';
  private noiseVolume = DEFAULT_NOISE_VOLUME;

  // Sleep Timer
  private sleepTimerEnd: number | null = null;
  private sleepTimeoutId: ReturnType<typeof setTimeout> | null = null;

  // Listeners
  private stateListeners = new Set<StateListener>();
  private errorListeners = new Set<ErrorListener>();
  private mediaNavListeners = new Set<MediaNavListener>();
  private networkListenersBound = false;

  constructor() {
    this.bindNetworkListeners();
  }

  private bindNetworkListeners(): void {
    if (this.networkListenersBound || typeof window === 'undefined') return;
    this.networkListenersBound = true;

    window.addEventListener('online', () => {
      if (this.shouldBePlaying && this.currentUrl && this.currentStatus !== 'playing') {
        this.reconnectAttempts = 0;
        this.play(this.currentUrl, this.currentStation ?? undefined, undefined, undefined, true);
      }
    });

    window.addEventListener('offline', () => {
      if (this.shouldBePlaying) {
        this.currentStatus = 'buffering';
        this.emitState();
      }
    });
  }

  getState(): AudioEngineState {
    const audio = this.audioElement;
    return {
      status: this.currentStatus,
      isPlaying: this.currentStatus === 'playing' || this.currentStatus === 'buffering',
      isBuffering: this.currentStatus === 'buffering' || this.currentStatus === 'loading',
      currentUrl: this.currentUrl,
      currentStation: this.currentStation,
      volume: audio ? audio.volume : this.desiredVolume,
      isMuted: audio ? audio.muted : this.desiredMuted,
      ambientType: this.ambientType,
      noiseEnabled: this.ambientType !== 'off',
      noiseVolume: this.noiseVolume,
      sleepTimerEnd: this.sleepTimerEnd,
      error: this.lastError,
    };
  }

  hydrateDefaults(params: {
    volume?: number;
    isMuted?: boolean;
    noiseVolume?: number;
    lastStation?: CompactStation | null;
  }): void {
    if (typeof params.volume === 'number') {
      this.desiredVolume = Math.max(0, Math.min(1, params.volume));
      if (this.audioElement) this.audioElement.volume = this.desiredVolume;
    }
    if (typeof params.isMuted === 'boolean') {
      this.desiredMuted = params.isMuted;
      if (this.audioElement) this.audioElement.muted = this.desiredMuted;
    }
    if (typeof params.noiseVolume === 'number') {
      this.noiseVolume = Math.max(0, Math.min(1, params.noiseVolume));
    }
    if (params.lastStation && !this.currentStation) {
      this.currentStation = params.lastStation;
      this.currentUrl = params.lastStation.url_resolved || params.lastStation.url;
    }
    this.emitState();
  }

  subscribe(listener: StateListener): () => void {
    this.stateListeners.add(listener);
    return () => this.stateListeners.delete(listener);
  }

  onError(listener: ErrorListener): () => void {
    this.errorListeners.add(listener);
    return () => this.errorListeners.delete(listener);
  }

  onMediaNavigation(listener: MediaNavListener): () => void {
    this.mediaNavListeners.add(listener);
    return () => this.mediaNavListeners.delete(listener);
  }

  private emitState(): void {
    const state = this.getState();
    this.stateListeners.forEach((fn) => fn(state));
  }

  private emitError(message: string): void {
    this.lastError = message;
    this.currentStatus = 'error';
    this.emitState();
    const uuid = this.currentStation?.stationuuid ?? null;
    this.errorListeners.forEach((fn) => fn(message, uuid));
  }

  private updateMediaSession(): void {
    if (typeof navigator === 'undefined' || !('mediaSession' in navigator) || !this.currentStation) {
      return;
    }

    try {
      navigator.mediaSession.metadata = new MediaMetadata({
        title: this.currentStation.name,
        artist: this.currentStation.country
          ? `${this.currentStation.country} • Live Radio`
          : 'Chill FM Live Radio',
        album: 'Chill FM Desktop',
      });

      navigator.mediaSession.playbackState =
        this.currentStatus === 'playing' || this.currentStatus === 'buffering'
          ? 'playing'
          : 'paused';

      navigator.mediaSession.setActionHandler('play', () => {
        this.resume();
      });
      navigator.mediaSession.setActionHandler('pause', () => {
        this.pause();
      });
      navigator.mediaSession.setActionHandler('stop', () => {
        this.stop();
      });
      navigator.mediaSession.setActionHandler('nexttrack', () => {
        this.mediaNavListeners.forEach((fn) => fn('next'));
      });
      navigator.mediaSession.setActionHandler('previoustrack', () => {
        this.mediaNavListeners.forEach((fn) => fn('prev'));
      });
    } catch {
      // Ignore unsupported OS mediaSession action errors
    }
  }

  private clearReconnectTimer(): void {
    if (this.reconnectTimer) {
      clearTimeout(this.reconnectTimer);
      this.reconnectTimer = null;
    }
  }

  private scheduleReconnect(): void {
    if (!this.shouldBePlaying || !this.currentUrl) return;
    if (!navigator.onLine) {
      this.currentStatus = 'buffering';
      this.emitState();
      return;
    }
    if (this.reconnectAttempts >= 2) {
      this.shouldBePlaying = false;
      this.emitError('Stream connection lost. Try another station or retry.');
      return;
    }
    this.reconnectAttempts++;
    this.currentStatus = 'buffering';
    this.emitState();
    this.clearReconnectTimer();
    this.reconnectTimer = setTimeout(() => {
      if (this.shouldBePlaying && this.currentUrl) {
        this.play(this.currentUrl, this.currentStation ?? undefined, undefined, undefined, true);
      }
    }, 1400 * this.reconnectAttempts);
  }

  private getAudio(): HTMLAudioElement {
    if (!this.audioElement) {
      const audio = new Audio();
      audio.preload = 'none';
      audio.volume = this.desiredVolume;
      audio.muted = this.desiredMuted;

      audio.addEventListener('playing', () => {
        this.reconnectAttempts = 0;
        this.clearReconnectTimer();
        this.lastError = null;
        this.currentStatus = 'playing';
        this.updateMediaSession();
        this.emitState();
      });

      audio.addEventListener('waiting', () => {
        if (this.shouldBePlaying) {
          this.currentStatus = 'buffering';
          this.emitState();
        }
      });

      audio.addEventListener('stalled', () => {
        if (this.shouldBePlaying) {
          this.currentStatus = 'buffering';
          this.emitState();
        }
      });

      audio.addEventListener('pause', () => {
        if (!this.shouldBePlaying && this.currentStatus !== 'idle' && this.currentStatus !== 'error') {
          this.currentStatus = 'paused';
          this.updateMediaSession();
          this.emitState();
        }
      });

      audio.addEventListener('ended', () => {
        if (this.shouldBePlaying) this.scheduleReconnect();
      });

      audio.addEventListener('error', () => {
        if (!this.shouldBePlaying) return;
        const mediaErr = audio.error;
        let reason = 'Unable to play this station stream.';
        if (mediaErr) {
          if (mediaErr.code === MediaError.MEDIA_ERR_NETWORK) {
            reason = 'Network error while loading stream.';
            if (this.reconnectAttempts < 2 && navigator.onLine) {
              this.scheduleReconnect();
              return;
            }
          } else if (mediaErr.code === MediaError.MEDIA_ERR_DECODE) {
            reason = 'Audio decode error — unsupported stream format.';
          } else if (mediaErr.code === MediaError.MEDIA_ERR_SRC_NOT_SUPPORTED) {
            reason = 'Stream format unsupported or station is offline.';
          }
        }
        this.shouldBePlaying = false;
        this.emitError(reason);
      });

      this.audioElement = audio;
    }
    return this.audioElement;
  }

  async play(
    url: string,
    station?: CompactStation,
    volume?: number,
    isMuted?: boolean,
    isReconnect = false
  ): Promise<void> {
    if (typeof volume === 'number') {
      this.desiredVolume = Math.max(0, Math.min(1, volume));
    }
    if (typeof isMuted === 'boolean') {
      this.desiredMuted = isMuted;
    }

    const audio = this.getAudio();
    audio.volume = this.desiredVolume;
    audio.muted = this.desiredMuted;

    this.clearReconnectTimer();
    this.shouldBePlaying = true;
    this.lastError = null;
    if (!isReconnect) this.reconnectAttempts = 0;
    if (station) this.currentStation = station;

    this.currentStatus = 'loading';
    this.currentUrl = url;
    this.emitState();

    try {
      audio.pause();
      const targetSrc = isReconnect
        ? `${url}${url.includes('?') ? '&' : '?'}_cb=${Date.now()}`
        : url;
      audio.src = targetSrc;
      audio.load();
      await audio.play();
      this.currentStatus = 'playing';
      this.updateMediaSession();
      this.emitState();
    } catch (error) {
      if (!this.shouldBePlaying) return;
      const errMessage = error instanceof Error ? error.message : String(error);
      if (errMessage.includes('AbortError') || errMessage.includes('interrupted by a new load')) {
        return;
      }
      this.shouldBePlaying = false;
      this.emitError(errMessage);
    }
  }

  pause(): void {
    this.shouldBePlaying = false;
    this.clearReconnectTimer();
    const audio = this.getAudio();
    audio.pause();
    audio.removeAttribute('src');
    audio.load();
    this.currentStatus = 'paused';
    this.updateMediaSession();
    this.emitState();
  }

  resume(url?: string, station?: CompactStation): void {
    const targetUrl = url || this.currentUrl || station?.url_resolved || station?.url;
    if (station) this.currentStation = station;
    if (targetUrl) {
      this.play(targetUrl, this.currentStation ?? undefined);
    }
  }

  stop(): void {
    this.shouldBePlaying = false;
    this.clearReconnectTimer();
    this.clearSleepTimer();
    const audio = this.getAudio();
    audio.pause();
    audio.removeAttribute('src');
    audio.load();
    this.currentStatus = 'idle';
    this.lastError = null;
    this.updateMediaSession();
    this.emitState();
  }

  setVolume(volume: number): void {
    this.desiredVolume = Math.max(0, Math.min(1, volume));
    const audio = this.getAudio();
    audio.volume = this.desiredVolume;
    if (this.desiredVolume > 0 && audio.muted) {
      this.desiredMuted = false;
      audio.muted = false;
    }
    this.emitState();
  }

  mute(): void {
    this.desiredMuted = true;
    const audio = this.getAudio();
    audio.muted = true;
    this.emitState();
  }

  unmute(): void {
    this.desiredMuted = false;
    const audio = this.getAudio();
    audio.muted = false;
    this.emitState();
  }

  // ─── 3-Mode Focus Ambient Soundscape Synthesizer ───────────────────────

  private getAudioContext(): AudioContext {
    if (!this.audioContext) {
      this.audioContext = new AudioContext();
    }
    return this.audioContext;
  }

  private createSoundscapeBuffer(
    ctx: AudioContext,
    mode: Exclude<AmbientSoundType, 'off'>
  ): AudioBuffer {
    const sampleRate = ctx.sampleRate;
    const duration = 6;
    const size = sampleRate * duration;
    const buffer = ctx.createBuffer(1, size, sampleRate);
    const data = buffer.getChannelData(0);

    if (mode === 'brown') {
      let lastOut = 0;
      for (let i = 0; i < size; i++) {
        const white = Math.random() * 2 - 1;
        lastOut = (lastOut + 0.02 * white) / 1.02;
        data[i] = Math.max(-1, Math.min(1, lastOut * 3.1));
      }
    } else if (mode === 'rain') {
      let b0 = 0,
        b1 = 0,
        b2 = 0,
        b3 = 0,
        b4 = 0,
        b5 = 0,
        b6 = 0;
      for (let i = 0; i < size; i++) {
        const white = Math.random() * 2 - 1;
        b0 = 0.99886 * b0 + white * 0.0555179;
        b1 = 0.99332 * b1 + white * 0.0750759;
        b2 = 0.969 * b2 + white * 0.153852;
        b3 = 0.8665 * b3 + white * 0.3104856;
        b4 = 0.55 * b4 + white * 0.5329522;
        b5 = -0.7616 * b5 - white * 0.016898;
        const pink = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362) * 0.05;
        b6 = white * 0.115926;
        const drop = Math.random() < 0.0005 ? (Math.random() - 0.5) * 0.35 : 0;
        data[i] = Math.max(-1, Math.min(1, pink + drop));
      }
    } else {
      let lp = 0;
      for (let i = 0; i < size; i++) {
        const white = Math.random() * 2 - 1;
        lp = lp * 0.94 + white * 0.06;
        const crackle = Math.random() < 0.00045 ? (Math.random() * 2 - 1) * 0.52 : 0;
        data[i] = Math.max(-1, Math.min(1, lp * 0.45 + crackle));
      }
    }

    return buffer;
  }

  private stopAmbientInternal(broadcast = true): void {
    if (this.noiseSource) {
      try {
        const ctx = this.getAudioContext();
        if (this.noiseGain) {
          this.noiseGain.gain.setValueAtTime(this.noiseGain.gain.value, ctx.currentTime);
          this.noiseGain.gain.linearRampToValueAtTime(0, ctx.currentTime + 0.22);
        }
        this.noiseSource.stop(ctx.currentTime + 0.25);
      } catch {
        // Already stopped
      }
      this.noiseSource = null;
      this.noiseFilter = null;
      this.noiseGain = null;
    }
    this.ambientType = 'off';
    if (broadcast) this.emitState();
  }

  async setAmbient(mode: AmbientSoundType, vol?: number): Promise<void> {
    if (typeof vol === 'number') {
      this.noiseVolume = Math.max(0, Math.min(1, vol));
    }
    if (mode === 'off') {
      this.stopAmbientInternal(true);
      return;
    }

    const ctx = this.getAudioContext();
    if (ctx.state === 'suspended') {
      await ctx.resume();
    }
    this.stopAmbientInternal(false);

    this.noiseSource = ctx.createBufferSource();
    this.noiseSource.buffer = this.createSoundscapeBuffer(ctx, mode);
    this.noiseSource.loop = true;

    this.noiseFilter = ctx.createBiquadFilter();
    if (mode === 'rain') {
      this.noiseFilter.type = 'lowpass';
      this.noiseFilter.frequency.value = 1850;
    } else if (mode === 'vinyl') {
      this.noiseFilter.type = 'bandpass';
      this.noiseFilter.frequency.value = 2100;
      this.noiseFilter.Q.value = 0.6;
    } else {
      this.noiseFilter.type = 'lowpass';
      this.noiseFilter.frequency.value = 650;
    }

    this.noiseGain = ctx.createGain();
    const targetGain = this.noiseVolume * (mode === 'vinyl' ? 0.55 : 0.44);
    this.noiseGain.gain.setValueAtTime(0, ctx.currentTime);
    this.noiseGain.gain.linearRampToValueAtTime(targetGain, ctx.currentTime + 0.35);

    this.noiseSource.connect(this.noiseFilter);
    this.noiseFilter.connect(this.noiseGain);
    this.noiseGain.connect(ctx.destination);
    this.noiseSource.start();

    this.ambientType = mode;
    this.emitState();
  }

  setNoiseVolume(vol: number): void {
    this.noiseVolume = Math.max(0, Math.min(1, vol));
    if (this.noiseGain && this.audioContext) {
      const mult = this.ambientType === 'vinyl' ? 0.55 : 0.44;
      this.noiseGain.gain.setTargetAtTime(this.noiseVolume * mult, this.audioContext.currentTime, 0.08);
    }
    this.emitState();
  }

  // ─── Sleep Timer with Gentle Fade-Out ──────────────────────────────────

  private clearSleepTimer(): void {
    if (this.sleepTimeoutId) {
      clearTimeout(this.sleepTimeoutId);
      this.sleepTimeoutId = null;
    }
    this.sleepTimerEnd = null;
  }

  setSleepTimer(minutes: number | null): void {
    this.clearSleepTimer();
    if (minutes && minutes > 0) {
      const ms = minutes * 60 * 1000;
      this.sleepTimerEnd = Date.now() + ms;
      this.sleepTimeoutId = setTimeout(() => {
        const audio = this.getAudio();
        const startVol = audio.volume;
        const steps = 15;
        let step = 0;
        const fadeInterval = setInterval(() => {
          step++;
          audio.volume = Math.max(0, startVol * (1 - step / steps));
          if (step >= steps) {
            clearInterval(fadeInterval);
            this.pause();
            this.stopAmbientInternal(false);
            audio.volume = this.desiredVolume;
            this.clearSleepTimer();
            this.emitState();
          }
        }, 200);
      }, ms);
    }
    this.emitState();
  }
}

export const desktopAudioEngine = new DesktopAudioEngine();
