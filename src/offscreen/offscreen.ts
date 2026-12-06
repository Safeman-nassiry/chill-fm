import { AUDIO_MESSAGE_TYPES, DEFAULT_VOLUME, DEFAULT_NOISE_VOLUME } from '@/constants';
import type { CompactStation, PlaybackStatus, AudioEngineState, AmbientSoundType } from '@/types';

let audioElement: HTMLAudioElement | null = null;
let currentUrl: string | null = null;
let currentStation: CompactStation | null = null;
let currentStatus: PlaybackStatus = 'idle';
let lastError: string | null = null;
let desiredVolume = DEFAULT_VOLUME;
let desiredMuted = false;
let shouldBePlaying = false;
let reconnectAttempts = 0;
let reconnectTimer: ReturnType<typeof setTimeout> | null = null;

// 3-Mode Focus Soundscape Synthesizer (Brown Noise / Gentle Rain / Warm Vinyl)
let audioContext: AudioContext | null = null;
let noiseSource: AudioBufferSourceNode | null = null;
let noiseFilter: BiquadFilterNode | null = null;
let noiseGain: GainNode | null = null;
let ambientType: AmbientSoundType = 'off';
let noiseVolume = DEFAULT_NOISE_VOLUME;

// Sleep Timer
let sleepTimerEnd: number | null = null;
let sleepTimeoutId: ReturnType<typeof setTimeout> | null = null;

function buildState(): AudioEngineState {
  const audio = audioElement;
  return {
    status: currentStatus,
    isPlaying: currentStatus === 'playing' || currentStatus === 'buffering',
    isBuffering: currentStatus === 'buffering' || currentStatus === 'loading',
    currentUrl,
    currentStation,
    volume: audio ? audio.volume : desiredVolume,
    isMuted: audio ? audio.muted : desiredMuted,
    ambientType,
    noiseEnabled: ambientType !== 'off',
    noiseVolume,
    sleepTimerEnd,
    error: lastError,
  };
}

function broadcastState(): void {
  const state = buildState();
  chrome.runtime
    .sendMessage({
      target: 'popup',
      type: AUDIO_MESSAGE_TYPES.STATE_UPDATE,
      state,
    })
    .catch(() => {});

  chrome.runtime
    .sendMessage({
      target: 'background',
      type: AUDIO_MESSAGE_TYPES.STATE_UPDATE,
      isPlaying: state.isPlaying,
      currentStation: state.currentStation,
    })
    .catch(() => {});
}

function broadcastError(message: string): void {
  lastError = message;
  currentStatus = 'error';
  broadcastState();
  chrome.runtime
    .sendMessage({
      target: 'popup',
      type: AUDIO_MESSAGE_TYPES.AUDIO_ERROR,
      error: message,
      stationuuid: currentStation?.stationuuid ?? null,
    })
    .catch(() => {});
}

function updateMediaSession(): void {
  if (!('mediaSession' in navigator) || !currentStation) return;

  const fallbackIcon = chrome.runtime.getURL('icons/icon-512.png');
  const artwork: MediaImage[] = [];
  if (currentStation.favicon && /^https?:\/\//i.test(currentStation.favicon)) {
    artwork.push({ src: currentStation.favicon, sizes: '256x256' });
  }
  artwork.push({ src: fallbackIcon, sizes: '512x512', type: 'image/png' });

  try {
    navigator.mediaSession.metadata = new MediaMetadata({
      title: currentStation.name,
      artist: currentStation.country ? `${currentStation.country} • Live Radio` : 'Chill FM Live Radio',
      album: 'Chill FM',
      artwork,
    });

    navigator.mediaSession.playbackState =
      currentStatus === 'playing' || currentStatus === 'buffering' ? 'playing' : 'paused';

    navigator.mediaSession.setActionHandler('play', () => resumeAudio());
    navigator.mediaSession.setActionHandler('pause', () => pauseAudio());
    navigator.mediaSession.setActionHandler('stop', () => stopAudio());
    navigator.mediaSession.setActionHandler('nexttrack', () => {
      chrome.runtime.sendMessage({ target: 'popup', type: AUDIO_MESSAGE_TYPES.MEDIA_NEXT }).catch(() => {});
    });
    navigator.mediaSession.setActionHandler('previoustrack', () => {
      chrome.runtime.sendMessage({ target: 'popup', type: AUDIO_MESSAGE_TYPES.MEDIA_PREV }).catch(() => {});
    });
  } catch {
    // Ignore unsupported platform errors
  }
}

function clearReconnectTimer(): void {
  if (reconnectTimer) {
    clearTimeout(reconnectTimer);
    reconnectTimer = null;
  }
}

function scheduleReconnect(): void {
  if (!shouldBePlaying || !currentUrl) return;
  if (!navigator.onLine) {
    currentStatus = 'buffering';
    broadcastState();
    return;
  }
  if (reconnectAttempts >= 2) {
    shouldBePlaying = false;
    broadcastError('Stream connection lost. Try another station or retry.');
    return;
  }
  reconnectAttempts++;
  currentStatus = 'buffering';
  broadcastState();
  clearReconnectTimer();
  reconnectTimer = setTimeout(() => {
    if (shouldBePlaying && currentUrl) {
      playAudio(currentUrl, currentStation ?? undefined, true);
    }
  }, 1400 * reconnectAttempts);
}

function getAudio(): HTMLAudioElement {
  if (!audioElement) {
    audioElement = new Audio();
    audioElement.preload = 'none';
    audioElement.volume = desiredVolume;
    audioElement.muted = desiredMuted;

    audioElement.addEventListener('playing', () => {
      reconnectAttempts = 0;
      clearReconnectTimer();
      lastError = null;
      currentStatus = 'playing';
      updateMediaSession();
      broadcastState();
    });

    audioElement.addEventListener('waiting', () => {
      if (shouldBePlaying) {
        currentStatus = 'buffering';
        broadcastState();
      }
    });

    audioElement.addEventListener('stalled', () => {
      if (shouldBePlaying) {
        currentStatus = 'buffering';
        broadcastState();
      }
    });

    audioElement.addEventListener('pause', () => {
      if (!shouldBePlaying && currentStatus !== 'idle' && currentStatus !== 'error') {
        currentStatus = 'paused';
        updateMediaSession();
        broadcastState();
      }
    });

    audioElement.addEventListener('ended', () => {
      if (shouldBePlaying) scheduleReconnect();
    });

    audioElement.addEventListener('error', () => {
      if (!shouldBePlaying) return;
      const mediaErr = audioElement?.error;
      let reason = 'Unable to play this station stream.';
      if (mediaErr) {
        if (mediaErr.code === MediaError.MEDIA_ERR_NETWORK) {
          reason = 'Network error while loading stream.';
          if (reconnectAttempts < 2 && navigator.onLine) {
            scheduleReconnect();
            return;
          }
        } else if (mediaErr.code === MediaError.MEDIA_ERR_DECODE) {
          reason = 'Audio decode error — unsupported stream format.';
        } else if (mediaErr.code === MediaError.MEDIA_ERR_SRC_NOT_SUPPORTED) {
          reason = 'Stream format unsupported or station is offline.';
        }
      }
      shouldBePlaying = false;
      broadcastError(reason);
    });
  }
  return audioElement;
}

async function playAudio(
  url: string,
  station?: CompactStation,
  isReconnect = false
): Promise<void> {
  const audio = getAudio();
  clearReconnectTimer();
  shouldBePlaying = true;
  lastError = null;
  if (!isReconnect) reconnectAttempts = 0;
  if (station) currentStation = station;

  currentStatus = 'loading';
  currentUrl = url;
  broadcastState();

  try {
    audio.pause();
    const targetSrc = isReconnect
      ? `${url}${url.includes('?') ? '&' : '?'}_cb=${Date.now()}`
      : url;
    audio.src = targetSrc;
    audio.load();
    await audio.play();
    currentStatus = 'playing';
    updateMediaSession();
    broadcastState();
  } catch (error) {
    if (!shouldBePlaying) return;
    const errMessage = error instanceof Error ? error.message : String(error);
    if (errMessage.includes('AbortError') || errMessage.includes('interrupted by a new load')) {
      return;
    }
    shouldBePlaying = false;
    broadcastError(errMessage);
  }
}

function pauseAudio(): void {
  shouldBePlaying = false;
  clearReconnectTimer();
  const audio = getAudio();
  audio.pause();
  audio.removeAttribute('src');
  audio.load();
  currentStatus = 'paused';
  updateMediaSession();
  broadcastState();
}

function resumeAudio(url?: string, station?: CompactStation): void {
  const targetUrl = url || currentUrl || station?.url_resolved || station?.url;
  if (station) currentStation = station;
  if (targetUrl) {
    playAudio(targetUrl, currentStation ?? undefined);
  }
}

function stopAudio(): void {
  shouldBePlaying = false;
  clearReconnectTimer();
  clearSleepTimer();
  const audio = getAudio();
  audio.pause();
  audio.removeAttribute('src');
  audio.load();
  currentStatus = 'idle';
  lastError = null;
  updateMediaSession();
  broadcastState();
}

function setVolume(volume: number): void {
  desiredVolume = Math.max(0, Math.min(1, volume));
  const audio = getAudio();
  audio.volume = desiredVolume;
  if (desiredVolume > 0 && audio.muted) {
    desiredMuted = false;
    audio.muted = false;
  }
  broadcastState();
}

function muteAudio(): void {
  desiredMuted = true;
  const audio = getAudio();
  audio.muted = true;
  broadcastState();
}

function unmuteAudio(): void {
  desiredMuted = false;
  const audio = getAudio();
  audio.muted = false;
  broadcastState();
}

// ─── 3-Mode Focus Ambient Soundscape Synthesizer ─────────────────────────

function getAudioContext(): AudioContext {
  if (!audioContext) {
    audioContext = new AudioContext();
  }
  return audioContext;
}

function createSoundscapeBuffer(ctx: AudioContext, mode: Exclude<AmbientSoundType, 'off'>): AudioBuffer {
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
    // Soft pink-weighted rainfall with subtle droplet modulation
    let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
    for (let i = 0; i < size; i++) {
      const white = Math.random() * 2 - 1;
      b0 = 0.99886 * b0 + white * 0.0555179;
      b1 = 0.99332 * b1 + white * 0.0750759;
      b2 = 0.96900 * b2 + white * 0.1538520;
      b3 = 0.86650 * b3 + white * 0.3104856;
      b4 = 0.55000 * b4 + white * 0.5329522;
      b5 = -0.7616 * b5 - white * 0.0168980;
      const pink = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362) * 0.05;
      b6 = white * 0.115926;
      const drop = Math.random() < 0.0005 ? (Math.random() - 0.5) * 0.35 : 0;
      data[i] = Math.max(-1, Math.min(1, pink + drop));
    }
  } else {
    // Cozy warm vinyl surface hiss + gentle analog micro-crackles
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

function stopAmbientInternal(broadcast = true): void {
  if (noiseSource) {
    try {
      const ctx = getAudioContext();
      if (noiseGain) {
        noiseGain.gain.setValueAtTime(noiseGain.gain.value, ctx.currentTime);
        noiseGain.gain.linearRampToValueAtTime(0, ctx.currentTime + 0.22);
      }
      noiseSource.stop(ctx.currentTime + 0.25);
    } catch {
      // Already stopped
    }
    noiseSource = null;
    noiseFilter = null;
    noiseGain = null;
  }
  ambientType = 'off';
  if (broadcast) broadcastState();
}

async function setAmbientMode(mode: AmbientSoundType, vol?: number): Promise<void> {
  if (typeof vol === 'number') {
    noiseVolume = Math.max(0, Math.min(1, vol));
  }
  if (mode === 'off') {
    stopAmbientInternal(true);
    return;
  }

  const ctx = getAudioContext();
  if (ctx.state === 'suspended') {
    await ctx.resume();
  }
  stopAmbientInternal(false);

  noiseSource = ctx.createBufferSource();
  noiseSource.buffer = createSoundscapeBuffer(ctx, mode);
  noiseSource.loop = true;

  noiseFilter = ctx.createBiquadFilter();
  if (mode === 'rain') {
    noiseFilter.type = 'lowpass';
    noiseFilter.frequency.value = 1850;
  } else if (mode === 'vinyl') {
    noiseFilter.type = 'bandpass';
    noiseFilter.frequency.value = 2100;
    noiseFilter.Q.value = 0.6;
  } else {
    noiseFilter.type = 'lowpass';
    noiseFilter.frequency.value = 650;
  }

  noiseGain = ctx.createGain();
  const targetGain = noiseVolume * (mode === 'vinyl' ? 0.55 : 0.44);
  noiseGain.gain.setValueAtTime(0, ctx.currentTime);
  noiseGain.gain.linearRampToValueAtTime(targetGain, ctx.currentTime + 0.35);

  noiseSource.connect(noiseFilter);
  noiseFilter.connect(noiseGain);
  noiseGain.connect(ctx.destination);
  noiseSource.start();

  ambientType = mode;
  broadcastState();
}

function setNoiseVolume(vol: number): void {
  noiseVolume = Math.max(0, Math.min(1, vol));
  if (noiseGain && audioContext) {
    const mult = ambientType === 'vinyl' ? 0.55 : 0.44;
    noiseGain.gain.setTargetAtTime(noiseVolume * mult, audioContext.currentTime, 0.08);
  }
  broadcastState();
}

// ─── Sleep Timer with Gentle Fade-Out ────────────────────────────────────

function clearSleepTimer(): void {
  if (sleepTimeoutId) {
    clearTimeout(sleepTimeoutId);
    sleepTimeoutId = null;
  }
  sleepTimerEnd = null;
}

function setSleepTimer(minutes: number | null): void {
  clearSleepTimer();
  if (minutes && minutes > 0) {
    const ms = minutes * 60 * 1000;
    sleepTimerEnd = Date.now() + ms;
    sleepTimeoutId = setTimeout(() => {
      const audio = getAudio();
      const startVol = audio.volume;
      const steps = 15;
      let step = 0;
      const fadeInterval = setInterval(() => {
        step++;
        audio.volume = Math.max(0, startVol * (1 - step / steps));
        if (step >= steps) {
          clearInterval(fadeInterval);
          pauseAudio();
          stopAmbientInternal(false);
          audio.volume = desiredVolume;
          clearSleepTimer();
          broadcastState();
        }
      }, 200);
    }, ms);
  }
  broadcastState();
}

window.addEventListener('online', () => {
  if (shouldBePlaying && currentUrl && currentStatus !== 'playing') {
    reconnectAttempts = 0;
    playAudio(currentUrl, currentStation ?? undefined, true);
  }
});

window.addEventListener('offline', () => {
  if (shouldBePlaying) {
    currentStatus = 'buffering';
    broadcastState();
  }
});

chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
  if (!message || message.target !== 'offscreen') {
    return false;
  }

  try {
    switch (message.type) {
      case AUDIO_MESSAGE_TYPES.PLAY:
        if (typeof message.volume === 'number') desiredVolume = message.volume;
        if (typeof message.isMuted === 'boolean') desiredMuted = message.isMuted;
        if (message.url) playAudio(message.url, message.station);
        sendResponse({ success: true });
        break;
      case AUDIO_MESSAGE_TYPES.PAUSE:
        pauseAudio();
        sendResponse({ success: true });
        break;
      case AUDIO_MESSAGE_TYPES.RESUME:
        resumeAudio(message.url, message.station);
        sendResponse({ success: true });
        break;
      case AUDIO_MESSAGE_TYPES.STOP:
        stopAudio();
        sendResponse({ success: true });
        break;
      case AUDIO_MESSAGE_TYPES.VOLUME:
        if (typeof message.volume === 'number') setVolume(message.volume);
        sendResponse({ success: true });
        break;
      case AUDIO_MESSAGE_TYPES.MUTE:
        muteAudio();
        sendResponse({ success: true });
        break;
      case AUDIO_MESSAGE_TYPES.UNMUTE:
        unmuteAudio();
        sendResponse({ success: true });
        break;
      case AUDIO_MESSAGE_TYPES.GET_STATE:
        sendResponse(buildState());
        break;
      case AUDIO_MESSAGE_TYPES.PLAY_NOISE:
        setAmbientMode('brown', message.volume);
        sendResponse({ success: true });
        break;
      case AUDIO_MESSAGE_TYPES.STOP_NOISE:
        stopAmbientInternal(true);
        sendResponse({ success: true });
        break;
      case AUDIO_MESSAGE_TYPES.SET_AMBIENT:
        setAmbientMode((message.mode as AmbientSoundType) ?? 'off', message.volume);
        sendResponse({ success: true });
        break;
      case AUDIO_MESSAGE_TYPES.NOISE_VOLUME:
        if (typeof message.volume === 'number') setNoiseVolume(message.volume);
        sendResponse({ success: true });
        break;
      case AUDIO_MESSAGE_TYPES.SET_SLEEP_TIMER:
        setSleepTimer(typeof message.minutes === 'number' ? message.minutes : null);
        sendResponse({ success: true });
        break;
      default:
        sendResponse({ error: `Unknown offscreen message type: ${String(message.type)}` });
    }
  } catch (error) {
    console.error('Offscreen audio engine error:', error);
    sendResponse({ error: error instanceof Error ? error.message : String(error) });
  }

  return true;
});

setInterval(() => {
  if (shouldBePlaying || ambientType !== 'off') {
    chrome.runtime.sendMessage({ target: 'background', type: AUDIO_MESSAGE_TYPES.PING }).catch(() => {});
  }
}, 25000);
