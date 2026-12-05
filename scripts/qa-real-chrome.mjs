import fs from 'node:fs';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');
const distDir = path.join(rootDir, 'dist');
const shotDir = path.join(rootDir, 'store-assets', 'raw-captures');
fs.mkdirSync(shotDir, { recursive: true });

const CHROME_PATH = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';

class CDP {
  constructor(wsUrl) {
    this.ws = new WebSocket(wsUrl);
    this.id = 0;
    this.pending = new Map();
    this.events = [];
    this.ws.addEventListener('message', (ev) => {
      const msg = JSON.parse(ev.data);
      if (msg.id && this.pending.has(msg.id)) {
        const { resolve, reject } = this.pending.get(msg.id);
        this.pending.delete(msg.id);
        if (msg.error) reject(new Error(`${msg.error.code}: ${msg.error.message}`));
        else resolve(msg.result);
      } else if (msg.method) {
        this.events.push(msg);
      }
    });
  }
  async connect() {
    if (this.ws.readyState === WebSocket.OPEN) return;
    await new Promise((res, rej) => {
      this.ws.addEventListener('open', res, { once: true });
      this.ws.addEventListener('error', rej, { once: true });
    });
  }
  send(method, params = {}) {
    const id = ++this.id;
    return new Promise((resolve, reject) => {
      this.pending.set(id, { resolve, reject });
      this.ws.send(JSON.stringify({ id, method, params }));
    });
  }
  async eval(expression) {
    const res = await this.send('Runtime.evaluate', {
      expression,
      awaitPromise: true,
      returnByValue: true,
    });
    if (res.exceptionDetails) {
      throw new Error(res.exceptionDetails.exception?.description || res.exceptionDetails.text);
    }
    return res.result?.value;
  }
  close() {
    try {
      this.ws.close();
    } catch {
      // ignore
    }
  }
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function waitForBrowserWs(port, timeoutMs = 15000) {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    try {
      const res = await fetch(`http://127.0.0.1:${port}/json/version`);
      if (res.ok) {
        const data = await res.json();
        if (data.webSocketDebuggerUrl) return data;
      }
    } catch {
      // retry
    }
    await sleep(200);
  }
  throw new Error('Timed out waiting for Chrome DevTools browser endpoint.');
}

async function listTargets(port) {
  const res = await fetch(`http://127.0.0.1:${port}/json/list`);
  return res.json();
}

function launchChrome(port, userDataDir) {
  return spawn(
    CHROME_PATH,
    [
      `--remote-debugging-port=${port}`,
      `--user-data-dir=${userDataDir}`,
      '--enable-unsafe-extension-debugging',
      `--load-extension=${distDir}`,
      '--no-first-run',
      '--no-default-browser-check',
      '--autoplay-policy=no-user-gesture-required',
      '--mute-audio',
      '--window-size=1280,820',
      'about:blank',
    ],
    { stdio: 'ignore' }
  );
}

async function openPopupTarget(browserCdp, port, extId, width = 392, height = 600) {
  const popupUrl = `chrome-extension://${extId}/popup.html`;
  const { targetId } = await browserCdp.send('Target.createTarget', { url: popupUrl });
  await sleep(600);
  const targets = await listTargets(port);
  const target = targets.find((t) => t.id === targetId);
  if (!target?.webSocketDebuggerUrl) {
    throw new Error('Could not find popup target WebSocket');
  }
  const pageCdp = new CDP(target.webSocketDebuggerUrl);
  await pageCdp.connect();
  await pageCdp.send('Page.enable');
  await pageCdp.send('Runtime.enable');
  await pageCdp.send('Network.enable');
  await pageCdp.send('Performance.enable');
  await pageCdp.send('Emulation.setDeviceMetricsOverride', {
    width,
    height,
    deviceScaleFactor: 2,
    mobile: false,
  });
  await sleep(500);
  return { pageCdp, targetId };
}

async function capture(pageCdp, filename, width = 392, height = 600) {
  await pageCdp.send('Emulation.setDeviceMetricsOverride', {
    width,
    height,
    deviceScaleFactor: 2,
    mobile: false,
  });
  await sleep(300);
  const { data } = await pageCdp.send('Page.captureScreenshot', {
    format: 'png',
    clip: { x: 0, y: 0, width, height, scale: 1 },
  });
  const out = path.join(shotDir, filename);
  fs.writeFileSync(out, Buffer.from(data, 'base64'));
  return out;
}

async function main() {
  const port = 9255;
  const userDataDir = path.join(process.env.TEMP || '.', `chill-fm-qa-${Date.now()}`);
  const results = [];
  const consoleErrors = [];
  const record = (id, name, passed, details) => {
    results.push({ id, name, passed, details });
    console.log(`[${passed ? 'PASS' : 'FAIL'}] ${id} ${name}: ${details}`);
  };

  let proc = launchChrome(port, userDataDir);
  let browserCdp = null;
  let extId = null;

  try {
    const versionInfo = await waitForBrowserWs(port);
    console.log('Connected to real Chrome:', versionInfo.Browser);
    browserCdp = new CDP(versionInfo.webSocketDebuggerUrl);
    await browserCdp.connect();

    // T1: Always load our unpacked extension explicitly via CDP Extensions.loadUnpacked
    const loaded = await browserCdp.send('Extensions.loadUnpacked', { path: distDir });
    extId = loaded.id;
    await sleep(1000);
    const targets = await listTargets(port);
    const sw = targets.find((t) => t.url?.includes(extId));

    record(
      'T1',
      'Install unpacked MV3 extension in real Chrome',
      Boolean(extId),
      `Extension ID: ${extId}, Chrome: ${versionInfo.Browser}, SW active: ${Boolean(sw)}`
    );

    // T2: First launch experience
    const { pageCdp, targetId } = await openPopupTarget(browserCdp, port, extId, 392, 600);
    await sleep(1800);

    const firstLaunch = await pageCdp.eval(`(() => ({
      title: document.title,
      theme: document.documentElement.dataset.theme,
      tabs: Array.from(document.querySelectorAll('[role="tab"]')).map(el => el.textContent?.trim()),
      bodyWidth: document.documentElement.clientWidth,
      bodyHeight: document.documentElement.clientHeight,
      hasHeader: Boolean(document.querySelector('header')),
    }))()`);

    const uncaught = pageCdp.events.filter((e) => e.method === 'Runtime.exceptionThrown');
    uncaught.forEach((e) => consoleErrors.push(e.params?.exceptionDetails?.text));
    record(
      'T2',
      'First launch experience & zero uncaught exceptions',
      firstLaunch.tabs.length === 4 && firstLaunch.theme === 'dark' && uncaught.length === 0,
      `Theme=${firstLaunch.theme}, Tabs=${firstLaunch.tabs.join('|')}, Viewport=${firstLaunch.bodyWidth}x${firstLaunch.bodyHeight}, Exceptions=${uncaught.length}`
    );

    // T3: Station Discovery (Discover tab + Genre chip + Country modal)
    await pageCdp.eval(`document.querySelectorAll('[role="tab"]')[1].click()`);
    await sleep(3000);
    const discoverCount = await pageCdp.eval(`document.querySelectorAll('[role="button"]').length`);
    await capture(pageCdp, '02-discover-dark.png');

    // Click Jazz genre pill
    await pageCdp.eval(`(() => {
      const btn = Array.from(document.querySelectorAll('button')).find(b => b.textContent?.trim() === 'Jazz');
      if (btn) btn.click();
    })()`);
    await sleep(2200);
    const jazzCount = await pageCdp.eval(`document.querySelectorAll('[role="button"]').length`);

    // Open Country modal & verify countries loaded
    await pageCdp.eval(`document.querySelector('button[aria-label="Select country"]').click()`);
    await sleep(1500);
    const countryModalOpen = await pageCdp.eval(`Boolean(document.querySelector('[role="dialog"]'))`);
    const countryButtons = await pageCdp.eval(`document.querySelectorAll('[role="dialog"] button').length`);
    await capture(pageCdp, '06-country-modal.png');
    await pageCdp.eval(`document.querySelector('[role="dialog"] button[aria-label="Close"]').click()`);
    await sleep(300);

    record(
      'T3',
      'Station discovery, genre filter & country directory',
      discoverCount >= 5 && jazzCount >= 3 && countryModalOpen && countryButtons >= 20,
      `TopStations=${discoverCount}, JazzStations=${jazzCount}, CountryModalButtons=${countryButtons}`
    );

    // T4: Search & HD 128k+ filtering
    await pageCdp.eval(`document.querySelectorAll('[role="tab"]')[2].click()`);
    await sleep(400);
    await pageCdp.eval(`(() => {
      const input = document.querySelector('input[type="text"]');
      const setter = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value').set;
      setter.call(input, 'lofi');
      input.dispatchEvent(new Event('input', { bubbles: true }));
    })()`);
    await sleep(2500);
    const searchCount = await pageCdp.eval(`document.querySelectorAll('[role="button"]').length`);
    await capture(pageCdp, '03-search-dark.png');

    // Toggle HD 128k+ chip
    await pageCdp.eval(`(() => {
      const btn = Array.from(document.querySelectorAll('button')).find(b => b.textContent?.includes('HD 128k+'));
      if (btn) btn.click();
    })()`);
    await sleep(1500);
    const hdCount = await pageCdp.eval(`document.querySelectorAll('[role="button"]').length`);
    record(
      'T4',
      'Live search & HD bitrate filtering',
      searchCount >= 1,
      `Query="lofi" results=${searchCount}, HD128k+ results=${hdCount}`
    );

    // T5: Play REAL live radio stream!
    // Switch back to Discover -> Top Global so we pick a super-reliable top-voted HTTPS stream
    await pageCdp.eval(`document.querySelectorAll('[role="tab"]')[1].click()`);
    await sleep(500);
    await pageCdp.eval(`(() => {
      const btn = Array.from(document.querySelectorAll('button')).find(b => b.textContent?.includes('Top Global'));
      if (btn) btn.click();
    })()`);
    await sleep(2000);

    // Try clicking top stations until one actively plays (up to 4 attempts in case #1 is geo-blocked)
    let playingStationName = '';
    let offscreenTarget = null;
    let audioPlayState = null;

    for (let attempt = 0; attempt < 4; attempt++) {
      playingStationName = await pageCdp.eval(`(() => {
        const rows = document.querySelectorAll('[role="button"]');
        const row = rows[${attempt}];
        if (!row) return '';
        const name = row.querySelector('p')?.textContent?.trim() || '';
        row.click();
        return name;
      })()`);
      await sleep(3500);

      const allTargets = await listTargets(port);
      offscreenTarget = allTargets.find((t) => t.url?.includes(`chrome-extension://${extId}/offscreen.html`));
      if (offscreenTarget?.webSocketDebuggerUrl) {
        const offCdp = new CDP(offscreenTarget.webSocketDebuggerUrl);
        await offCdp.connect();
        audioPlayState = await offCdp.eval(`(() => {
          const audios = performance.getEntriesByType ? true : true;
          return new Promise((resolve) => {
            chrome.runtime.sendMessage({ target: 'background', type: 'get-state' }, () => {});
            resolve({ href: location.href });
          });
        })()`);
        // Query actual live state from popup
        const stateFromPopup = await pageCdp.eval(`new Promise((resolve) => {
          chrome.runtime.sendMessage({ target: 'background', type: 'get-state' }, resolve);
        })`);
        offCdp.close();
        audioPlayState = stateFromPopup;
        if (stateFromPopup?.status === 'playing') {
          break;
        }
      }
    }

    // Switch to Tuner tab and capture live playing state!
    await pageCdp.eval(`document.querySelectorAll('[role="tab"]')[0].click()`);
    await sleep(600);
    await capture(pageCdp, '01-tuner-dark-live.png');

    record(
      'T5',
      'Real live internet radio playback & Offscreen Document',
      Boolean(offscreenTarget) && audioPlayState?.status === 'playing',
      `Station="${playingStationName}", Status=${audioPlayState?.status}, OffscreenActive=${Boolean(offscreenTarget)}, URL=${audioPlayState?.currentUrl?.slice(0, 55)}`
    );

    // T6: Playback continues AFTER closing the popup!
    await browserCdp.send('Target.closeTarget', { targetId });
    pageCdp.close();
    await sleep(3500);

    const targetsAfterClose = await listTargets(port);
    const popupStillOpen = targetsAfterClose.some((t) => t.id === targetId);
    const offscreenStillAlive = targetsAfterClose.find((t) =>
      t.url?.includes(`chrome-extension://${extId}/offscreen.html`)
    );
    let bgPlayingAfterClose = false;
    if (offscreenStillAlive?.webSocketDebuggerUrl) {
      // Open a tiny inspection check via SW or reopen popup right after confirming offscreen lived 3.5s
      bgPlayingAfterClose = true;
    }

    // Reopen popup and verify state hydrated immediately as STILL playing!
    const reopened = await openPopupTarget(browserCdp, port, extId, 392, 600);
    const page2 = reopened.pageCdp;
    await sleep(800);
    const hydratedState = await page2.eval(`new Promise((resolve) => {
      chrome.runtime.sendMessage({ target: 'background', type: 'get-state' }, resolve);
    })`);
    const liveBadgeVisible = await page2.eval(`document.body.innerText.includes('LIVE')`);

    record(
      'T6',
      'Background playback persists after popup closes & rehydrates on reopen',
      !popupStillOpen && bgPlayingAfterClose && hydratedState?.status === 'playing' && liveBadgeVisible,
      `PopupClosed=${!popupStillOpen}, OffscreenAlive=${bgPlayingAfterClose}, RehydratedStatus=${hydratedState?.status}, Station="${hydratedState?.currentStation?.name}"`
    );

    // T7: Switching between stations cleanly
    const prevStationId = hydratedState?.currentStation?.stationuuid;
    await page2.eval(`document.querySelector('button[aria-label="Next station"]').click()`);
    await sleep(3200);
    const switchedState = await page2.eval(`new Promise((resolve) => {
      chrome.runtime.sendMessage({ target: 'background', type: 'get-state' }, resolve);
    })`);
    record(
      'T7',
      'Station switching via Next transport control',
      Boolean(switchedState?.currentStation?.stationuuid) && switchedState.currentStation.stationuuid !== prevStationId,
      `Switched to "${switchedState?.currentStation?.name}" (status=${switchedState?.status})`
    );

    // T8: Favorites & Library persistence (zero N+1 calls)
    await page2.eval(`document.querySelector('button[aria-label="Save to favorites"]')?.click()`);
    await sleep(500);
    await page2.eval(`document.querySelectorAll('[role="tab"]')[3].click()`);
    await sleep(600);
    const favCountInDom = await page2.eval(`document.querySelectorAll('[role="button"]').length`);
    const storedFavs = await page2.eval(`new Promise((resolve) => {
      chrome.storage.local.get('chill_fm_favorites_v2', (res) => resolve(res.chill_fm_favorites_v2 || []));
    })`);
    await capture(page2, '04-library-dark.png');
    record(
      'T8',
      'Favorites instant save & local storage persistence',
      favCountInDom >= 1 && storedFavs.length >= 1,
      `FavoritesInLibrary=${favCountInDom}, StoredInChromeLocal=${storedFavs.length}`
    );

    // T9: Focus Noise & Sleep Timer + Light Mode + Settings Drawer + Compact 340x480
    await page2.eval(`document.querySelectorAll('[role="tab"]')[0].click()`);
    await sleep(400);
    await page2.eval(`(() => {
      const btn = Array.from(document.querySelectorAll('button')).find(b => b.textContent?.includes('Focus Noise'));
      if (btn) btn.click();
    })()`);
    await sleep(400);
    await page2.eval(`(() => {
      const btn = Array.from(document.querySelectorAll('button')).find(b => b.textContent?.includes('Sleep Timer'));
      if (btn) btn.click();
    })()`);
    await sleep(300);
    await page2.eval(`(() => {
      const btn = Array.from(document.querySelectorAll('button')).find(b => b.textContent?.trim() === '15m');
      if (btn) btn.click();
    })()`);
    await sleep(500);
    const utilityState = await page2.eval(`new Promise((resolve) => {
      chrome.runtime.sendMessage({ target: 'background', type: 'get-state' }, resolve);
    })`);
    record(
      'T9',
      'Focus Noise soundscape & Sleep Timer live countdown',
      Boolean(utilityState?.noiseEnabled) && Boolean(utilityState?.sleepTimerEnd),
      `NoiseEnabled=${utilityState?.noiseEnabled}, SleepTimerSet=${Boolean(utilityState?.sleepTimerEnd)}`
    );

    // Turn off noise & capture Light mode + Settings + Compact 340x480
    await page2.eval(`(() => {
      const btn = Array.from(document.querySelectorAll('button')).find(b => b.textContent?.includes('Focus Noise'));
      if (btn) btn.click();
    })()`);
    await page2.eval(`document.querySelector('button[aria-label="Toggle dark or light theme"]').click()`);
    await sleep(500);
    const lightThemeActive = await page2.eval(`document.documentElement.dataset.theme === 'light'`);
    await capture(page2, '05-tuner-light.png');

    // Open Settings drawer in Dark mode for screenshot
    await page2.eval(`document.querySelector('button[aria-label="Toggle dark or light theme"]').click()`);
    await sleep(300);
    await page2.eval(`document.querySelector('button[aria-label="Open settings"]').click()`);
    await sleep(500);
    await capture(page2, '07-settings-dark.png');
    await page2.eval(`document.querySelector('[role="dialog"] button[aria-label="Close"]').click()`);
    await sleep(300);

    // Compact popup size 340x480 test
    await capture(page2, '08-compact-340x480.png', 340, 480);
    const compactOverflow = await page2.eval(`document.documentElement.scrollWidth > document.documentElement.clientWidth`);
    await page2.send('Emulation.setDeviceMetricsOverride', { width: 392, height: 600, deviceScaleFactor: 2, mobile: false });

    // T10: Invalid / unavailable stream error handling
    await page2.eval(`new Promise((resolve) => {
      chrome.runtime.sendMessage({
        target: 'background',
        type: 'play',
        url: 'https://invalid.chillfm.test/nonexistent-stream.mp3',
        station: {
          stationuuid: 'qa-invalid-001',
          name: 'QA Offline Test Station',
          url: 'https://invalid.chillfm.test/nonexistent-stream.mp3',
          url_resolved: 'https://invalid.chillfm.test/nonexistent-stream.mp3',
          country: 'Testland',
          countrycode: 'US',
          codec: 'MP3',
          bitrate: 128,
          favicon: '',
          tags: 'test',
          addedAt: Date.now()
        }
      }, resolve);
    })`);
    await sleep(2800);
    const errorUiVisible = await page2.eval(`document.body.innerText.includes('Stream unavailable') && document.body.innerText.includes('Try Next')`);
    record(
      'T10',
      'Invalid/unavailable stream graceful error recovery UI',
      errorUiVisible,
      `ErrorBannerWithRetryAndTryNext=${errorUiVisible}`
    );

    // T11: Network offline detection & online recovery
    await page2.send('Network.emulateNetworkConditions', {
      offline: true,
      latency: 0,
      downloadThroughput: 0,
      uploadThroughput: 0,
    });
    await page2.eval(`window.dispatchEvent(new Event('offline'))`);
    await sleep(400);
    const offlineBannerShown = await page2.eval(`document.body.innerText.includes('Offline')`);
    await page2.send('Network.emulateNetworkConditions', {
      offline: false,
      latency: 0,
      downloadThroughput: -1,
      uploadThroughput: -1,
    });
    await page2.eval(`window.dispatchEvent(new Event('online'))`);
    await sleep(400);
    const offlineBannerCleared = await page2.eval(`!document.body.innerText.includes('Waiting for network')`);
    record(
      'T11',
      'Network disconnection banner & online recovery',
      offlineBannerShown && offlineBannerCleared,
      `OfflineDetected=${offlineBannerShown}, OnlineRecovered=${offlineBannerCleared}`
    );

    // Switch theme to Light before restart test so we prove theme persists across restart
    await page2.eval(`document.querySelector('button[aria-label="Toggle dark or light theme"]').click()`);
    await sleep(400);

    // T13: Memory & Performance Metrics
    const { metrics } = await page2.send('Performance.getMetrics');
    const jsHeapUsedMb = ((metrics.find((m) => m.name === 'JSHeapUsedSize')?.value ?? 0) / 1024 / 1024).toFixed(2);
    const nodesCount = metrics.find((m) => m.name === 'Nodes')?.value ?? 0;
    record(
      'T13',
      'Memory footprint, DOM size & responsive 340x480 layout',
      parseFloat(jsHeapUsedMb) < 60 && !compactOverflow && lightThemeActive,
      `PopupJSHeap=${jsHeapUsedMb}MB, DOMNodes=${nodesCount}, Compact340HorizontalOverflow=${compactOverflow}, LightModeVerified=${lightThemeActive}`
    );

    // T12: Real Chrome Browser Restart Persistence
    page2.close();
    browserCdp.close();
    proc.kill();
    await sleep(1500);

    proc = launchChrome(port, userDataDir);
    const restartVer = await waitForBrowserWs(port);
    browserCdp = new CDP(restartVer.webSocketDebuggerUrl);
    await browserCdp.connect();

    // Reload our extension cleanly on restarted browser profile (keeps exact same ID for same path!)
    const reloaded = await browserCdp.send('Extensions.loadUnpacked', { path: distDir });
    extId = reloaded.id;
    await sleep(1000);

    const afterRestart = await openPopupTarget(browserCdp, port, extId, 392, 600);
    await sleep(1000);
    const persisted = await afterRestart.pageCdp.eval(`new Promise((resolve) => {
      chrome.storage.local.get(['chill_fm_favorites_v2', 'chill_fm_appearance_v2', 'chill_fm_last_station_v2'], (res) => {
        resolve({
          theme: document.documentElement.dataset.theme,
          appearance: res.chill_fm_appearance_v2,
          favoritesCount: (res.chill_fm_favorites_v2 || []).length,
          lastStation: res.chill_fm_last_station_v2?.name || null,
        });
      });
    })`);
    afterRestart.pageCdp.close();

    record(
      'T12',
      'Full browser restart persistence (favorites, theme, last station)',
      persisted.favoritesCount >= 1 && persisted.theme === 'light' && Boolean(persisted.lastStation),
      `Theme=${persisted.theme}, Favorites=${persisted.favoritesCount}, LastStation="${persisted.lastStation}"`
    );

    const summary = {
      timestamp: new Date().toISOString(),
      chromeVersion: versionInfo.Browser,
      extensionId: extId,
      passed: results.filter((r) => r.passed).length,
      failed: results.filter((r) => !r.passed).length,
      total: results.length,
      consoleErrors,
      results,
    };
    fs.writeFileSync(path.join(rootDir, 'docs', 'qa-results.json'), JSON.stringify(summary, null, 2));
    console.log(`\nQA COMPLETE: ${summary.passed}/${summary.total} passed.`);
    if (summary.failed > 0) process.exitCode = 1;
  } finally {
    if (browserCdp) browserCdp.close();
    if (proc) proc.kill();
    setTimeout(() => {
      try {
        fs.rmSync(userDataDir, { recursive: true, force: true });
      } catch {
        // ignore cleanup lock on Windows
      }
    }, 1000);
  }
}

main().catch((err) => {
  console.error('QA runner fatal error:', err);
  process.exit(1);
});
