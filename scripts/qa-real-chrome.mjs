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
const POPUP_W = 440;
const POPUP_H = 600;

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

async function openPopupTarget(browserCdp, port, extId, width = POPUP_W, height = POPUP_H) {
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

async function capture(pageCdp, filename, width = POPUP_W, height = POPUP_H) {
  await pageCdp.send('Emulation.setDeviceMetricsOverride', {
    width,
    height,
    deviceScaleFactor: 2,
    mobile: false,
  });
  await sleep(320);
  const { data } = await pageCdp.send('Page.captureScreenshot', {
    format: 'png',
    clip: { x: 0, y: 0, width, height, scale: 1 },
  });
  const out = path.join(shotDir, filename);
  fs.writeFileSync(out, Buffer.from(data, 'base64'));
  return out;
}

async function main() {
  const port = 9256;
  const userDataDir = path.join(process.env.TEMP || '.', `chill-fm-qa21-${Date.now()}`);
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

    // T1: Load unpacked extension
    const loaded = await browserCdp.send('Extensions.loadUnpacked', { path: distDir });
    extId = loaded.id;
    await sleep(900);
    const targets = await listTargets(port);
    const sw = targets.find((t) => t.url?.includes(extId));
    record(
      'T1',
      'Install unpacked MV3 v2.1 extension in real Chrome',
      Boolean(extId),
      `Extension ID: ${extId}, Chrome: ${versionInfo.Browser}, SW active: ${Boolean(sw)}`
    );

    // T2: Zero-scroll Primary Tuner Geometry Check at 440x600
    const { pageCdp, targetId } = await openPopupTarget(browserCdp, port, extId, POPUP_W, POPUP_H);
    await sleep(1600);

    const zeroScrollAudit = await pageCdp.eval(`(() => {
      const vh = window.innerHeight;
      const vw = window.innerWidth;
      const docOverflowY = document.documentElement.scrollHeight > document.documentElement.clientHeight;
      const docOverflowX = document.documentElement.scrollWidth > document.documentElement.clientWidth;
      const main = document.querySelector('main');
      const mainOverflowY = main ? main.scrollHeight > main.clientHeight : true;
      const checkBox = (sel) => {
        const el = document.querySelector(sel);
        if (!el) return { found: false, inView: false, bottom: -1 };
        const r = el.getBoundingClientRect();
        return { found: true, inView: r.top >= 0 && r.bottom <= vh && r.left >= 0 && r.right <= vw, bottom: Math.round(r.bottom) };
      };
      return {
        vw, vh, docOverflowY, docOverflowX, mainOverflowY,
        theme: document.documentElement.dataset.studioTheme,
        ruler: checkBox('[role="slider"]'),
        playBtn: checkBox('button[aria-label="Play"], button[aria-label="Pause"]'),
        volumeSlider: checkBox('input[aria-label="Volume"]'),
        nav: checkBox('nav[role="tablist"]'),
      };
    })()`);

    const allControlsInView =
      !zeroScrollAudit.docOverflowY &&
      !zeroScrollAudit.docOverflowX &&
      !zeroScrollAudit.mainOverflowY &&
      zeroScrollAudit.ruler.inView &&
      zeroScrollAudit.playBtn.inView &&
      zeroScrollAudit.volumeSlider.inView &&
      zeroScrollAudit.nav.inView;

    const uncaught = pageCdp.events.filter((e) => e.method === 'Runtime.exceptionThrown');
    uncaught.forEach((e) => consoleErrors.push(e.params?.exceptionDetails?.text));

    record(
      'T2',
      'Zero-scroll 440x600 primary player geometry & all controls visible',
      allControlsInView && uncaught.length === 0,
      `Viewport=${zeroScrollAudit.vw}x${zeroScrollAudit.vh}, DocOverflowY=${zeroScrollAudit.docOverflowY}, MainOverflowY=${zeroScrollAudit.mainOverflowY}, VolumeBottom=${zeroScrollAudit.volumeSlider.bottom}px, NavBottom=${zeroScrollAudit.nav.bottom}px, Theme=${zeroScrollAudit.theme}`
    );

    // T3: Discover + Swiss Country Modal
    await pageCdp.eval(`document.querySelectorAll('[role="tab"]')[1].click()`);
    await sleep(2800);
    const discoverCount = await pageCdp.eval(`document.querySelectorAll('[role="button"]').length`);
    await capture(pageCdp, '02-discover-nocturne.png');

    await pageCdp.eval(`document.querySelector('button[aria-label="Select country"]').click()`);
    await sleep(1400);
    const countryButtons = await pageCdp.eval(`document.querySelectorAll('[role="dialog"] button').length`);
    await capture(pageCdp, '06-country-swiss.png');
    await pageCdp.eval(`document.querySelector('[role="dialog"] button[aria-label="Close"]').click()`);
    await sleep(300);

    record(
      'T3',
      'Station discovery & editorial Country directory',
      discoverCount >= 5 && countryButtons >= 20,
      `TopStations=${discoverCount}, CountryButtons=${countryButtons}`
    );

    // T4: Search & HD filter
    await pageCdp.eval(`document.querySelectorAll('[role="tab"]')[2].click()`);
    await sleep(400);
    await pageCdp.eval(`(() => {
      const input = document.querySelector('input[type="text"]');
      const setter = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value').set;
      setter.call(input, 'jazz');
      input.dispatchEvent(new Event('input', { bubbles: true }));
    })()`);
    await sleep(2500);
    const searchCount = await pageCdp.eval(`document.querySelectorAll('[role="button"]').length`);
    await capture(pageCdp, '03-search-nocturne.png');
    record('T4', 'Live debounced search ("jazz")', searchCount >= 1, `Results=${searchCount}`);

    // T5: Play REAL live radio stream
    await pageCdp.eval(`document.querySelectorAll('[role="tab"]')[1].click()`);
    await sleep(600);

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
      if (offscreenTarget) {
        audioPlayState = await pageCdp.eval(`new Promise((resolve) => {
          chrome.runtime.sendMessage({ target: 'background', type: 'get-state' }, resolve);
        })`);
        if (audioPlayState?.status === 'playing') break;
      }
    }

    await pageCdp.eval(`document.querySelectorAll('[role="tab"]')[0].click()`);
    await sleep(700);
    // Pin current station to Preset Slot 1
    await pageCdp.eval(`(() => {
      const btn = Array.from(document.querySelectorAll('button')).find(b => b.title?.includes('Pin current station to P1'));
      if (btn) btn.click();
    })()`);
    await sleep(300);
    await capture(pageCdp, '01-tuner-nocturne-live.png');

    record(
      'T5',
      'Live radio playback & Offscreen Document activation',
      Boolean(offscreenTarget) && audioPlayState?.status === 'playing',
      `Station="${playingStationName}", Status=${audioPlayState?.status}, OffscreenActive=${Boolean(offscreenTarget)}`
    );

    // T6: Background playback survives popup close + rehydration
    await browserCdp.send('Target.closeTarget', { targetId });
    pageCdp.close();
    await sleep(3200);

    const targetsAfterClose = await listTargets(port);
    const offscreenAlive = targetsAfterClose.some((t) =>
      t.url?.includes(`chrome-extension://${extId}/offscreen.html`)
    );
    const reopened = await openPopupTarget(browserCdp, port, extId, POPUP_W, POPUP_H);
    const page2 = reopened.pageCdp;
    await sleep(800);
    const hydrated = await page2.eval(`new Promise((resolve) => {
      chrome.runtime.sendMessage({ target: 'background', type: 'get-state' }, resolve);
    })`);
    record(
      'T6',
      'Background playback persists after popup closes & rehydrates',
      offscreenAlive && hydrated?.status === 'playing',
      `OffscreenAlive=${offscreenAlive}, Status=${hydrated?.status}, Station="${hydrated?.currentStation?.name}"`
    );

    // T7: Hierarchical Settings Hub & Dedicated Sub-Pages + Theme Studio Live Switching!
    await page2.eval(`document.querySelector('button[aria-label="Open settings"]').click()`);
    await sleep(500);
    await capture(page2, '07-settings-hub.png');
    const hubSections = await page2.eval(`document.querySelectorAll('[role="dialog"] button').length`);

    // Navigate into Appearance & Themes sub-page
    await page2.eval(`(() => {
      const btn = Array.from(document.querySelectorAll('[role="dialog"] button')).find(b => b.textContent?.includes('Appearance & Themes'));
      if (btn) btn.click();
    })()`);
    await sleep(500);
    await capture(page2, '08-theme-studio.png');

    // Switch to Emerald Aura theme & capture live tuner
    await page2.eval(`(() => {
      const btn = Array.from(document.querySelectorAll('[role="dialog"] button')).find(b => b.textContent?.includes('Emerald Aura'));
      if (btn) btn.click();
    })()`);
    await sleep(350);
    const emeraldApplied = await page2.eval(`document.documentElement.dataset.studioTheme === 'emerald'`);

    // Go Back to Settings Hub, test Support the Project sub-page, then test Arabic RTL Language!
    await page2.eval(`document.querySelector('[role="dialog"] button[aria-label="Back"]').click()`);
    await sleep(350);
    await page2.eval(`(() => {
      const btn = Array.from(document.querySelectorAll('[role="dialog"] button')).find(b => b.textContent?.includes('Support the Project'));
      if (btn) btn.click();
    })()`);
    await sleep(450);
    const donateHasGithub = await page2.eval(`document.body.innerText.includes('Star Chill FM on GitHub')`);
    await capture(page2, '09-support-project.png');

    // Back -> Language -> test Arabic RTL -> restore English
    await page2.eval(`document.querySelector('[role="dialog"] button[aria-label="Back"]').click()`);
    await sleep(300);
    await page2.eval(`(() => {
      const btn = Array.from(document.querySelectorAll('[role="dialog"] button')).find(b => b.textContent?.includes('Language'));
      if (btn) btn.click();
    })()`);
    await sleep(350);
    await page2.eval(`(() => {
      const btn = Array.from(document.querySelectorAll('[role="dialog"] button')).find(b => b.textContent?.includes('العربية'));
      if (btn) btn.click();
    })()`);
    await sleep(350);
    const rtlVerified = await page2.eval(`document.documentElement.dir === 'rtl'`);
    await page2.eval(`(() => {
      const btn = Array.from(document.querySelectorAll('[role="dialog"] button')).find(b => b.textContent?.includes('English'));
      if (btn) btn.click();
    })()`);
    await sleep(300);

    // Close Settings and capture Emerald Aura Tuner!
    await page2.eval(`document.querySelector('[role="dialog"] button[aria-label="Close"]').click()`);
    await sleep(450);
    await capture(page2, '05-tuner-emerald.png');

    // Also capture Swiss Studio Light mode!
    await page2.eval(`document.querySelector('button[aria-label="Switch light or dark theme"]').click()`);
    await sleep(450);
    const swissApplied = await page2.eval(`document.documentElement.dataset.studioTheme === 'swiss' && document.documentElement.dataset.theme === 'light'`);
    await capture(page2, '05-tuner-swiss-light.png');

    record(
      'T7',
      'Hierarchical Settings Hub, Theme Studio, Support Page & RTL Arabic',
      hubSections >= 7 && emeraldApplied && donateHasGithub && rtlVerified && swissApplied,
      `HubButtons=${hubSections}, EmeraldTheme=${emeraldApplied}, SupportPage=${donateHasGithub}, ArabicRTL=${rtlVerified}, SwissLight=${swissApplied}`
    );

    // T8: Favorites + 3-segment Library + 3-Mode Ambience + Sleep Timer
    await page2.eval(`document.querySelector('button[aria-label="Save to favorites"]')?.click()`);
    await sleep(400);
    // Cycle Ambience to Brown Noise -> Soft Rain
    await page2.eval(`(() => {
      const btn = Array.from(document.querySelectorAll('button')).find(b => b.textContent?.includes('Ambience'));
      if (btn) { btn.click(); setTimeout(() => btn.click(), 200); }
    })()`);
    await sleep(600);
    const ambientState = await page2.eval(`new Promise((resolve) => {
      chrome.runtime.sendMessage({ target: 'background', type: 'get-state' }, resolve);
    })`);
    // Switch to Library & capture
    await page2.eval(`document.querySelector('button[aria-label="Switch light or dark theme"]').click()`);
    await sleep(300);
    await page2.eval(`document.querySelectorAll('[role="tab"]')[3].click()`);
    await sleep(500);
    const favCount = await page2.eval(`document.querySelectorAll('[role="button"]').length`);
    await capture(page2, '04-library-nocturne.png');

    record(
      'T8',
      'Favorites instant Library & 3-mode Web Audio Ambience mixer',
      favCount >= 1 && ambientState?.ambientType === 'rain',
      `FavoritesInLibrary=${favCount}, AmbientMode=${ambientState?.ambientType}`
    );

    // T9: Offline & Online Recovery
    await page2.send('Network.emulateNetworkConditions', {
      offline: true,
      latency: 0,
      downloadThroughput: 0,
      uploadThroughput: 0,
    });
    await page2.eval(`window.dispatchEvent(new Event('offline'))`);
    await sleep(350);
    const offlineShown = await page2.eval(`document.body.innerText.includes('Offline')`);
    await page2.send('Network.emulateNetworkConditions', {
      offline: false,
      latency: 0,
      downloadThroughput: -1,
      uploadThroughput: -1,
    });
    await page2.eval(`window.dispatchEvent(new Event('online'))`);
    await sleep(350);
    const offlineCleared = await page2.eval(`!document.body.innerText.includes('Waiting for network')`);
    record('T9', 'Offline banner detection & online recovery', offlineShown && offlineCleared, `Offline=${offlineShown}, Recovered=${offlineCleared}`);

    // T10: Memory & Browser Restart Persistence (set Swiss theme before restart)
    await page2.eval(`document.querySelectorAll('[role="tab"]')[0].click()`);
    await sleep(300);
    await page2.eval(`document.querySelector('button[aria-label="Switch light or dark theme"]').click()`);
    await sleep(400);
    const { metrics } = await page2.send('Performance.getMetrics');
    const jsHeapMb = ((metrics.find((m) => m.name === 'JSHeapUsedSize')?.value ?? 0) / 1024 / 1024).toFixed(2);
    const domNodes = metrics.find((m) => m.name === 'Nodes')?.value ?? 0;

    page2.close();
    browserCdp.close();
    proc.kill();
    await sleep(1400);

    proc = launchChrome(port, userDataDir);
    const restartVer = await waitForBrowserWs(port);
    browserCdp = new CDP(restartVer.webSocketDebuggerUrl);
    await browserCdp.connect();
    const reloaded = await browserCdp.send('Extensions.loadUnpacked', { path: distDir });
    extId = reloaded.id;
    await sleep(900);

    const afterRestart = await openPopupTarget(browserCdp, port, extId, POPUP_W, POPUP_H);
    await sleep(900);
    const persisted = await afterRestart.pageCdp.eval(`new Promise((resolve) => {
      chrome.storage.local.get(['chill_fm_favorites_v2', 'chill_fm_theme_prefs_v3', 'chill_fm_presets_v1'], (res) => {
        resolve({
          theme: document.documentElement.dataset.studioTheme,
          savedThemeId: res.chill_fm_theme_prefs_v3?.themeId,
          favorites: (res.chill_fm_favorites_v2 || []).length,
          preset1: res.chill_fm_presets_v1?.[0]?.name || null,
        });
      });
    })`);
    afterRestart.pageCdp.close();

    record(
      'T10',
      'Full browser restart persistence (Theme, Favorites, Preset P1) & Memory',
      persisted.theme === 'swiss' && persisted.favorites >= 1 && Boolean(persisted.preset1) && parseFloat(jsHeapMb) < 60,
      `Theme=${persisted.theme}, Favorites=${persisted.favorites}, Preset1="${persisted.preset1}", JSHeap=${jsHeapMb}MB, DOMNodes=${domNodes}`
    );

    const summary = {
      timestamp: new Date().toISOString(),
      version: '2.1.0',
      chromeVersion: versionInfo.Browser,
      popupDimensions: `${POPUP_W}x${POPUP_H}`,
      passed: results.filter((r) => r.passed).length,
      failed: results.filter((r) => !r.passed).length,
      total: results.length,
      consoleErrors,
      results,
    };
    fs.writeFileSync(path.join(rootDir, 'docs', 'qa-results.json'), JSON.stringify(summary, null, 2));
    console.log(`\nQA v2.1 COMPLETE: ${summary.passed}/${summary.total} passed.`);
    if (summary.failed > 0) process.exitCode = 1;
  } finally {
    if (browserCdp) browserCdp.close();
    if (proc) proc.kill();
    setTimeout(() => {
      try {
        fs.rmSync(userDataDir, { recursive: true, force: true });
      } catch {}
    }, 1000);
  }
}

main().catch((err) => {
  console.error('QA runner fatal error:', err);
  process.exit(1);
});
