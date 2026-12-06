// ─── Sound Effects Manager ───────────────────────────────────────────
// Lightweight, preloaded UI sounds for premium interactions
// No external dependencies — uses Web Audio API

export type SoundType = 'play' | 'pause' | 'favoriteAdd' | 'favoriteRemove' | 'success' | 'error' | 'scan';

interface SoundConfig {
  frequency: number;
  duration: number;
  type: OscillatorType;
  volume: number;
  harmonics?: number[];
}

const SOUND_CONFIGS: Record<SoundType, SoundConfig> = {
  play: {
    frequency: 880,
    duration: 0.08,
    type: 'sine',
    volume: 0.12,
    harmonics: [880, 1320],
  },
  pause: {
    frequency: 660,
    duration: 0.06,
    type: 'sine',
    volume: 0.1,
    harmonics: [660, 990],
  },
  favoriteAdd: {
    frequency: 1047,
    duration: 0.1,
    type: 'sine',
    volume: 0.1,
    harmonics: [1047, 1568, 2093],
  },
  favoriteRemove: {
    frequency: 523,
    duration: 0.08,
    type: 'sine',
    volume: 0.08,
    harmonics: [523, 784],
  },
  success: {
    frequency: 1175,
    duration: 0.12,
    type: 'sine',
    volume: 0.1,
    harmonics: [1175, 1760, 2349],
  },
  error: {
    frequency: 220,
    duration: 0.15,
    type: 'triangle',
    volume: 0.08,
    harmonics: [220, 165],
  },
  scan: {
    frequency: 440,
    duration: 0.18,
    type: 'sawtooth',
    volume: 0.06,
    harmonics: [440, 660, 880],
  },
};

class SoundManager {
  private audioCtx: AudioContext | null = null;
  private isMuted = false;
  private playingSounds = new Set<OscillatorNode>();

  private getContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.audioCtx) {
      try {
        this.audioCtx = new (window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext)();
      } catch {
        return null;
      }
    }
    if (this.audioCtx.state === 'suspended') {
      this.audioCtx.resume().catch(() => {});
    }
    return this.audioCtx;
  }

  play(type: SoundType): void {
    if (this.isMuted) return;

    const ctx = this.getContext();
    if (!ctx) return;

    const config = SOUND_CONFIGS[type];
    const now = ctx.currentTime;

    // Stop any existing sounds of the same type to prevent overlap
    this.playingSounds.forEach((osc) => {
      try {
        osc.stop(now);
      } catch {
        // Already stopped
      }
    });
    this.playingSounds.clear();

    // Create master gain for this sound
    const masterGain = ctx.createGain();
    masterGain.gain.setValueAtTime(0, now);
    masterGain.gain.linearRampToValueAtTime(config.volume, now + 0.005);
    masterGain.gain.exponentialRampToValueAtTime(0.001, now + config.duration);
    masterGain.connect(ctx.destination);

    // Play harmonics for richer sound
    const frequencies = config.harmonics || [config.frequency];
    frequencies.forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();

      osc.type = config.type;
      osc.frequency.setValueAtTime(freq, now);

      // Slight detune for warmth
      osc.detune.setValueAtTime((i - 1) * 3, now);

      // Each harmonic has decreasing volume
      const harmonicVolume = 1 / (i + 1);
      gain.gain.setValueAtTime(harmonicVolume, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + config.duration * (1 + i * 0.1));

      osc.connect(gain);
      gain.connect(masterGain);

      osc.start(now);
      osc.stop(now + config.duration + 0.05);

      this.playingSounds.add(osc);
      osc.addEventListener('ended', () => {
        this.playingSounds.delete(osc);
      });
    });

    // Auto-cleanup
    setTimeout(() => {
      this.playingSounds.clear();
    }, config.duration * 1000 + 100);
  }

  setMuted(muted: boolean): void {
    this.isMuted = muted;
  }

  getMuted(): boolean {
    return this.isMuted;
  }
}

export const soundManager = new SoundManager();
