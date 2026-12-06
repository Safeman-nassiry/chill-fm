import { AUDIO_MESSAGE_TYPES, STORAGE_KEYS, DEFAULT_VOLUME, DEFAULT_NOISE_VOLUME } from '@/constants';
import type { CompactStation } from '@/types';

let creatingOffscreen: Promise<void> | null = null;
const OFFSCREEN_PATH = 'offscreen.html';

async function hasOffscreenDocument(): Promise<boolean> {
  if (!chrome.runtime.getContexts) return false;
  const contexts = await chrome.runtime.getContexts({
    contextTypes: [chrome.runtime.ContextType.OFFSCREEN_DOCUMENT],
    documentUrls: [chrome.runtime.getURL(OFFSCREEN_PATH)],
  });
  return contexts.length > 0;
}

async function setupOffscreenDocument(): Promise<void> {
  if (await hasOffscreenDocument()) return;

  if (creatingOffscreen) {
    await creatingOffscreen;
    return;
  }

  creatingOffscreen = chrome.offscreen
    .createDocument({
      url: OFFSCREEN_PATH,
      reasons: [chrome.offscreen.Reason.AUDIO_PLAYBACK],
      justification: 'Stream live internet radio audio continuously while popup is closed.',
    })
    .finally(() => {
      creatingOffscreen = null;
    });

  await creatingOffscreen;
}

async function sendToOffscreen(message: Record<string, unknown>): Promise<Record<string, unknown>> {
  await setupOffscreenDocument();
  return (await chrome.runtime.sendMessage({ target: 'offscreen', ...message })) ?? {};
}

async function updateActionBadge(isPlaying: boolean, stationName?: string): Promise<void> {
  try {
    if (isPlaying) {
      await chrome.action.setBadgeText({ text: 'LIVE' });
      await chrome.action.setBadgeBackgroundColor({ color: '#FF7A2F' });
      if (chrome.action.setBadgeTextColor) {
        await chrome.action.setBadgeTextColor({ color: '#FFFFFF' });
      }
      if (stationName) {
        await chrome.action.setTitle({ title: `Chill FM — Playing: ${stationName}` });
      }
    } else {
      await chrome.action.setBadgeText({ text: '' });
      await chrome.action.setTitle({ title: 'Chill FM — Global Internet Radio' });
    }
  } catch {
    // Ignore badge update errors
  }
}

async function getIdleFallbackState() {
  const stored = await chrome.storage.local.get([
    STORAGE_KEYS.LAST_STATION,
    STORAGE_KEYS.VOLUME,
    STORAGE_KEYS.MUTED,
    STORAGE_KEYS.NOISE_VOLUME,
  ]);
  const lastStation = (stored[STORAGE_KEYS.LAST_STATION] as CompactStation | undefined) ?? null;
  return {
    status: 'idle',
    isPlaying: false,
    isBuffering: false,
    currentUrl: lastStation?.url_resolved ?? null,
    currentStation: lastStation,
    volume: typeof stored[STORAGE_KEYS.VOLUME] === 'number' ? stored[STORAGE_KEYS.VOLUME] : DEFAULT_VOLUME,
    isMuted: Boolean(stored[STORAGE_KEYS.MUTED]),
    ambientType: 'off',
    noiseEnabled: false,
    noiseVolume:
      typeof stored[STORAGE_KEYS.NOISE_VOLUME] === 'number'
        ? stored[STORAGE_KEYS.NOISE_VOLUME]
        : DEFAULT_NOISE_VOLUME,
    sleepTimerEnd: null,
    error: null,
  };
}

chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
  if (!message || message.target !== 'background') {
    return false;
  }

  const handleAsync = async () => {
    try {
      switch (message.type) {
        case AUDIO_MESSAGE_TYPES.PING:
          sendResponse({ ok: true });
          break;
        case AUDIO_MESSAGE_TYPES.STATE_UPDATE:
          await updateActionBadge(Boolean(message.isPlaying), message.currentStation?.name);
          sendResponse({ ok: true });
          break;
        case AUDIO_MESSAGE_TYPES.PLAY: {
          const station = message.station as CompactStation | undefined;
          if (station) {
            await chrome.storage.local.set({ [STORAGE_KEYS.LAST_STATION]: station });
          }
          const resp = await sendToOffscreen({
            type: AUDIO_MESSAGE_TYPES.PLAY,
            url: message.url,
            station,
            volume: message.volume,
            isMuted: message.isMuted,
          });
          sendResponse(resp);
          break;
        }
        case AUDIO_MESSAGE_TYPES.PAUSE:
          if (await hasOffscreenDocument()) {
            await sendToOffscreen({ type: AUDIO_MESSAGE_TYPES.PAUSE });
          }
          await updateActionBadge(false);
          sendResponse({ success: true });
          break;
        case AUDIO_MESSAGE_TYPES.RESUME: {
          const resp = await sendToOffscreen({
            type: AUDIO_MESSAGE_TYPES.RESUME,
            station: message.station,
            url: message.url,
          });
          sendResponse(resp);
          break;
        }
        case AUDIO_MESSAGE_TYPES.STOP:
          if (await hasOffscreenDocument()) {
            await sendToOffscreen({ type: AUDIO_MESSAGE_TYPES.STOP });
          }
          await updateActionBadge(false);
          sendResponse({ success: true });
          break;
        case AUDIO_MESSAGE_TYPES.VOLUME:
          await chrome.storage.local.set({ [STORAGE_KEYS.VOLUME]: message.volume });
          if (await hasOffscreenDocument()) {
            await sendToOffscreen({ type: AUDIO_MESSAGE_TYPES.VOLUME, volume: message.volume });
          }
          sendResponse({ success: true });
          break;
        case AUDIO_MESSAGE_TYPES.MUTE:
          await chrome.storage.local.set({ [STORAGE_KEYS.MUTED]: true });
          if (await hasOffscreenDocument()) {
            await sendToOffscreen({ type: AUDIO_MESSAGE_TYPES.MUTE });
          }
          sendResponse({ success: true });
          break;
        case AUDIO_MESSAGE_TYPES.UNMUTE:
          await chrome.storage.local.set({ [STORAGE_KEYS.MUTED]: false });
          if (await hasOffscreenDocument()) {
            await sendToOffscreen({ type: AUDIO_MESSAGE_TYPES.UNMUTE });
          }
          sendResponse({ success: true });
          break;
        case AUDIO_MESSAGE_TYPES.GET_STATE:
          if (await hasOffscreenDocument()) {
            const state = await chrome.runtime.sendMessage({
              target: 'offscreen',
              type: AUDIO_MESSAGE_TYPES.GET_STATE,
            });
            sendResponse(state);
          } else {
            sendResponse(await getIdleFallbackState());
          }
          break;
        case AUDIO_MESSAGE_TYPES.PLAY_NOISE:
          await sendToOffscreen({ type: AUDIO_MESSAGE_TYPES.PLAY_NOISE, volume: message.volume });
          sendResponse({ success: true });
          break;
        case AUDIO_MESSAGE_TYPES.STOP_NOISE:
          if (await hasOffscreenDocument()) {
            await sendToOffscreen({ type: AUDIO_MESSAGE_TYPES.STOP_NOISE });
          }
          sendResponse({ success: true });
          break;
        case AUDIO_MESSAGE_TYPES.SET_AMBIENT:
          if (message.mode !== 'off' || (await hasOffscreenDocument())) {
            await sendToOffscreen({
              type: AUDIO_MESSAGE_TYPES.SET_AMBIENT,
              mode: message.mode,
              volume: message.volume,
            });
          }
          sendResponse({ success: true });
          break;
        case AUDIO_MESSAGE_TYPES.NOISE_VOLUME:
          await chrome.storage.local.set({ [STORAGE_KEYS.NOISE_VOLUME]: message.volume });
          if (await hasOffscreenDocument()) {
            await sendToOffscreen({ type: AUDIO_MESSAGE_TYPES.NOISE_VOLUME, volume: message.volume });
          }
          sendResponse({ success: true });
          break;
        case AUDIO_MESSAGE_TYPES.SET_SLEEP_TIMER:
          if (message.minutes !== null || (await hasOffscreenDocument())) {
            await sendToOffscreen({
              type: AUDIO_MESSAGE_TYPES.SET_SLEEP_TIMER,
              minutes: message.minutes,
            });
          }
          sendResponse({ success: true });
          break;
        default:
          sendResponse({ error: `Unknown message type: ${String(message.type)}` });
      }
    } catch (error) {
      console.error('Background service worker error:', error);
      sendResponse({ error: error instanceof Error ? error.message : String(error) });
    }
  };

  handleAsync();
  return true;
});

chrome.runtime.onInstalled.addListener(() => {
  updateActionBadge(false);
});

chrome.runtime.onStartup.addListener(() => {
  updateActionBadge(false);
});
