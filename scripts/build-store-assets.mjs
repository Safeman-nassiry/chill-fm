import fs from 'node:fs';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');
const rawDir = path.join(rootDir, 'store-assets', 'raw-captures');
const outShotsDir = path.join(rootDir, 'store-assets', 'screenshots');
fs.mkdirSync(outShotsDir, { recursive: true });

const CHROME_PATH = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';

function toDataUri(filePath) {
  const buf = fs.readFileSync(filePath);
  const ext = path.extname(filePath).toLowerCase();
  const mime = ext === '.svg' ? 'image/svg+xml' : 'image/png';
  return `data:${mime};base64,${buf.toString('base64')}`;
}

class CDP {
  constructor(wsUrl) {
    this.ws = new WebSocket(wsUrl);
    this.id = 0;
    this.pending = new Map();
    this.ws.addEventListener('message', (ev) => {
      const msg = JSON.parse(ev.data);
      if (msg.id && this.pending.has(msg.id)) {
        const { resolve, reject } = this.pending.get(msg.id);
        this.pending.delete(msg.id);
        if (msg.error) reject(new Error(msg.error.message));
        else resolve(msg.result);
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
  close() {
    this.ws.close();
  }
}

async function waitForPageWs(port) {
  const start = Date.now();
  while (Date.now() - start < 12000) {
    try {
      const res = await fetch(`http://127.0.0.1:${port}/json/list`);
      if (res.ok) {
        const pages = await res.json();
        const p = pages.find((x) => x.type === 'page' && x.webSocketDebuggerUrl);
        if (p) return p.webSocketDebuggerUrl;
      }
    } catch {
      // retry
    }
    await new Promise((r) => setTimeout(r, 150));
  }
  throw new Error('Chrome DevTools not ready');
}

async function renderHtml(cdp, html, width, height, outputPath) {
  await cdp.send('Emulation.setDeviceMetricsOverride', {
    width,
    height,
    deviceScaleFactor: 1,
    mobile: false,
  });
  await cdp.send('Page.setDocumentContent', {
    frameId: (await cdp.send('Page.getFrameTree')).frameTree.frame.id,
    html,
  });
  await new Promise((r) => setTimeout(r, 350));
  const { data } = await cdp.send('Page.captureScreenshot', {
    format: 'png',
    clip: { x: 0, y: 0, width, height, scale: 1 },
  });
  fs.writeFileSync(outputPath, Buffer.from(data, 'base64'));
  console.log(`Generated ${path.relative(rootDir, outputPath)} (${width}x${height})`);
}

function buildSlideHtml({ badge, title, highlight, subtitle, bullets, imgMain, imgSecondary, accent = '#FF7A2F', iconUri }) {
  return `<!DOCTYPE html>
<html>
<head><meta charset="utf-8"><style>
  * { box-sizing: border-box; margin: 0; padding: 0; }
  body {
    width: 1280px; height: 800px; overflow: hidden;
    font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Inter, sans-serif;
    background: radial-gradient(circle at 18% 20%, #1c2438 0%, #0b0e15 55%, #07090e 100%);
    color: #F8FAFC;
    position: relative;
    display: flex;
    align-items: center;
    padding: 64px 72px;
    gap: 56px;
  }
  .glow1 {
    position: absolute; top: -140px; right: 80px; width: 560px; height: 560px; border-radius: 50%;
    background: radial-gradient(circle, ${accent}33 0%, transparent 70%);
    filter: blur(40px); pointer-events: none;
  }
  .glow2 {
    position: absolute; bottom: -180px; left: -100px; width: 520px; height: 520px; border-radius: 50%;
    background: radial-gradient(circle, #2DD4BF22 0%, transparent 70%);
    filter: blur(40px); pointer-events: none;
  }
  .left {
    flex: 1; z-index: 2; display: flex; flex-direction: column; gap: 22px; max-width: 520px;
  }
  .brand-row {
    display: flex; align-items: center; gap: 14px;
  }
  .brand-row img { width: 48px; height: 48px; border-radius: 12px; }
  .brand-name { font-size: 24px; font-weight: 800; letter-spacing: -0.5px; }
  .brand-name span { color: ${accent}; }
  .pill {
    display: inline-flex; align-items: center; gap: 8px; align-self: flex-start;
    padding: 8px 16px; border-radius: 999px;
    background: rgba(255,255,255,0.06); border: 1px solid rgba(255,255,255,0.12);
    font-size: 13px; font-weight: 700; letter-spacing: 1px; text-transform: uppercase;
    color: #2DD4BF;
  }
  .pill .dot { width: 8px; height: 8px; border-radius: 50%; background: #2DD4BF; }
  h1 {
    font-size: 50px; font-weight: 800; line-height: 1.08; letter-spacing: -1.5px;
  }
  h1 span { color: ${accent}; }
  p.sub {
    font-size: 19px; line-height: 1.5; color: #94A3B8; font-weight: 500;
  }
  ul.feats {
    list-style: none; display: flex; flex-direction: column; gap: 12px; margin-top: 6px;
  }
  ul.feats li {
    display: flex; align-items: center; gap: 12px; font-size: 16px; color: #E2E8F0; font-weight: 600;
  }
  .check {
    width: 24px; height: 24px; border-radius: 999px;
    background: ${accent}25; border: 1px solid ${accent}66; color: ${accent};
    display: flex; align-items: center; justify-content: center; font-size: 13px; font-weight: 800;
  }
  .right {
    position: relative; z-index: 2; width: 590px; height: 672px;
    display: flex; align-items: center; justify-content: center;
  }
  .device {
    border-radius: 24px; overflow: hidden;
    border: 1.5px solid rgba(255,255,255,0.16);
    box-shadow: 0 30px 80px rgba(0,0,0,0.65), 0 0 0 1px rgba(255,255,255,0.06);
    background: #0B0E14;
  }
  .device.main {
    width: 396px; height: 540px; position: relative; z-index: 3;
    transform: translateX(${imgSecondary ? '-82px' : '0px'});
  }
  .device.secondary {
    width: 350px; height: 478px; position: absolute; right: 0; top: 108px; z-index: 2;
    opacity: 0.96;
    box-shadow: 0 24px 64px rgba(0,0,0,0.6);
  }
  .device img { width: 100%; height: 100%; object-fit: cover; display: block; }
</style></head>
<body>
  <div class="glow1"></div>
  <div class="glow2"></div>
  <div class="left">
    <div class="brand-row">
      <img src="${iconUri}" />
      <div class="brand-name">Chill <span>FM</span></div>
    </div>
    <div class="pill"><span class="dot"></span>${badge}</div>
    <h1>${title} <span>${highlight}</span></h1>
    <p class="sub">${subtitle}</p>
    <ul class="feats">
      ${bullets.map((b) => `<li><span class="check">✓</span><span>${b}</span></li>`).join('')}
    </ul>
  </div>
  <div class="right">
    <div class="device main"><img src="${imgMain}" /></div>
    ${imgSecondary ? `<div class="device secondary"><img src="${imgSecondary}" /></div>` : ''}
  </div>
</body>
</html>`;
}

async function main() {
  const port = 9266;
  const userDataDir = path.join(process.env.TEMP || '.', `chill-fm-store-${Date.now()}`);
  const proc = spawn(
    CHROME_PATH,
    [
      '--headless=new',
      `--remote-debugging-port=${port}`,
      `--user-data-dir=${userDataDir}`,
      '--no-first-run',
      '--no-default-browser-check',
      '--disable-gpu',
      '--disable-extensions',
      'about:blank',
    ],
    { stdio: 'ignore' }
  );

  try {
    const wsUrl = await waitForPageWs(port);
    const cdp = new CDP(wsUrl);
    await cdp.connect();
    await cdp.send('Page.enable');

    const iconUri = toDataUri(path.join(rootDir, 'brand', 'icon-512.png'));
    const shotTunerDark = toDataUri(path.join(rawDir, '01-tuner-nocturne-live.png'));
    const shotDiscover = toDataUri(path.join(rawDir, '02-discover-nocturne.png'));
    const shotSearch = toDataUri(path.join(rawDir, '03-search-nocturne.png'));
    const shotLibrary = toDataUri(path.join(rawDir, '04-library-nocturne.png'));
    const shotTunerEmerald = toDataUri(path.join(rawDir, '05-tuner-emerald.png'));
    const shotTunerLight = toDataUri(path.join(rawDir, '05-tuner-swiss-light.png'));
    const shotCountry = toDataUri(path.join(rawDir, '06-country-swiss.png'));
    const shotSettings = toDataUri(path.join(rawDir, '07-settings-hub.png'));
    const shotThemeStudio = toDataUri(path.join(rawDir, '08-theme-studio.png'));

    const slides = [
      {
        file: '01-studio-tuner.png',
        badge: 'Atmospheric Precision Studio',
        title: 'Live World Radio,',
        highlight: 'Zero Scroll.',
        subtitle: 'Drag the Swiss precision FM ruler, pin 5 one-tap presets, mix Rain/Vinyl ambience, and enjoy uninterrupted background playback.',
        bullets: [
          'Every control visible at once — zero scrolling needed',
          'Interactive draggable FM ruler & 5 quick preset slots',
          '3-mode Ambience mixer (Brown Noise, Rain, Warm Vinyl)',
        ],
        imgMain: shotTunerDark,
        imgSecondary: shotTunerLight,
        accent: '#4DA3FF',
      },
      {
        file: '02-global-discovery.png',
        badge: '120+ Countries & Moods',
        title: 'Discover Music',
        highlight: 'Across Every Border.',
        subtitle: 'Jump between Top Global, Trending, Lo-Fi, Jazz, Ambient, Classical, or browse 120+ countries with editorial clarity.',
        bullets: [
          'One-click Surprise Me global random station discovery',
          'Editorial country directory with live station counts',
          'Add your own custom MP3/AAC/OGG stream URLs',
        ],
        imgMain: shotDiscover,
        imgSecondary: shotCountry,
        accent: '#3CE0B2',
      },
      {
        file: '03-instant-search.png',
        badge: 'Smart Search & HD Filter',
        title: 'Find Any Station',
        highlight: 'In Milliseconds.',
        subtitle: 'Search over 30,000 community-verified broadcasts by name, country, or genre—with instant HD 128k+ filtering.',
        bullets: [
          'Debounced instant search with recent search history',
          'One-tap HD 128k+ high-bitrate stream filter',
          'Smart auto-skip & health scoring avoids dead streams',
        ],
        imgMain: shotSearch,
        imgSecondary: shotTunerEmerald,
        accent: '#3CE0B2',
      },
      {
        file: '04-library-and-miniplayer.png',
        badge: 'Instant Library',
        title: 'Favorites, Recents',
        highlight: '& Custom URLs.',
        subtitle: 'Save favorite stations locally with zero latency and control playback seamlessly from the floating frosted-glass mini-player.',
        bullets: [
          '3-segment Library: Favorites, Recent & Custom Streams',
          'Persistent background audio + OS hardware Media Keys',
          'Subtle LIVE toolbar badge while listening in background',
        ],
        imgMain: shotLibrary,
        imgSecondary: shotTunerDark,
        accent: '#4DA3FF',
      },
      {
        file: '05-themes-and-privacy.png',
        badge: 'Theme Studio & Privacy',
        title: '6 Studio Themes.',
        highlight: 'Zero Tracking.',
        subtitle: 'Personalize with 6 atmospheric themes, custom accent hex picker, film grain, frosted glass, and hierarchical settings.',
        bullets: [
          '6 full atmospheric themes + live preview & custom color',
          'Clean hierarchical Settings Hub in 5 languages (RTL Arabic)',
          'Minimal permissions — zero ads, zero analytics, 100% local',
        ],
        imgMain: shotThemeStudio,
        imgSecondary: shotSettings,
        accent: '#9D86FF',
      },
    ];

    for (const s of slides) {
      await renderHtml(
        cdp,
        buildSlideHtml({ ...s, iconUri }),
        1280,
        800,
        path.join(outShotsDir, s.file)
      );
    }

    // Small Promotional Tile (440x280)
    const smallPromoHtml = `<!DOCTYPE html>
<html><head><meta charset="utf-8"><style>
  * { box-sizing: border-box; margin: 0; padding: 0; }
  body {
    width: 440px; height: 280px; overflow: hidden;
    font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Inter, sans-serif;
    background: radial-gradient(circle at 22% 24%, #222d46 0%, #0d111a 60%, #07090f 100%);
    color: #F8FAFC;
    display: flex; align-items: center; justify-content: space-between;
    padding: 26px 28px; position: relative;
  }
  .glow {
    position: absolute; right: -40px; top: -40px; width: 220px; height: 220px; border-radius: 50%;
    background: radial-gradient(circle, rgba(255,122,47,0.32), transparent 70%); filter: blur(22px);
  }
  .left { position: relative; z-index: 2; max-width: 230px; display: flex; flex-direction: column; gap: 10px; }
  .logo { display: flex; align-items: center; gap: 10px; }
  .logo img { width: 42px; height: 42px; border-radius: 11px; }
  .logo-text { font-size: 22px; font-weight: 800; letter-spacing: -0.5px; }
  .logo-text span { color: #FF7A2F; }
  h2 { font-size: 20px; font-weight: 800; line-height: 1.18; letter-spacing: -0.5px; }
  p { font-size: 12px; color: #94A3B8; line-height: 1.4; font-weight: 500; }
  .badge {
    display: inline-flex; align-items: center; gap: 6px; align-self: flex-start;
    padding: 4px 10px; border-radius: 999px; background: rgba(45,212,191,0.14);
    color: #2DD4BF; font-size: 10px; font-weight: 800; letter-spacing: 0.8px;
  }
  .preview {
    position: relative; z-index: 2; width: 144px; height: 222px; border-radius: 14px; overflow: hidden;
    border: 1.5px solid rgba(255,255,255,0.18); box-shadow: 0 14px 36px rgba(0,0,0,0.55);
  }
  .preview img { width: 100%; height: 100%; object-fit: cover; }
</style></head>
<body>
  <div class="glow"></div>
  <div class="left">
    <div class="logo">
      <img src="${iconUri}" />
      <div class="logo-text">Chill <span>FM</span></div>
    </div>
    <div class="badge">● 30,000+ LIVE STATIONS</div>
    <h2>Global Internet Radio Studio</h2>
    <p>Background playback, dark & light themes, zero tracking.</p>
  </div>
  <div class="preview"><img src="${shotTunerDark}" /></div>
</body></html>`;

    await renderHtml(
      cdp,
      smallPromoHtml,
      440,
      280,
      path.join(rootDir, 'store-assets', 'promo-small-440x280.png')
    );

    // Marquee Promotional Tile (1400x560)
    const marqueeHtml = `<!DOCTYPE html>
<html><head><meta charset="utf-8"><style>
  * { box-sizing: border-box; margin: 0; padding: 0; }
  body {
    width: 1400px; height: 560px; overflow: hidden;
    font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Inter, sans-serif;
    background: radial-gradient(circle at 20% 20%, #202b44 0%, #0b0f18 58%, #07090e 100%);
    color: #F8FAFC;
    display: flex; align-items: center; justify-content: space-between;
    padding: 48px 80px; position: relative;
  }
  .glow1 {
    position: absolute; right: 200px; top: -120px; width: 520px; height: 520px; border-radius: 50%;
    background: radial-gradient(circle, rgba(255,122,47,0.28), transparent 68%); filter: blur(45px);
  }
  .glow2 {
    position: absolute; left: -120px; bottom: -160px; width: 460px; height: 460px; border-radius: 50%;
    background: radial-gradient(circle, rgba(45,212,191,0.20), transparent 68%); filter: blur(45px);
  }
  .left { position: relative; z-index: 2; max-width: 580px; display: flex; flex-direction: column; gap: 18px; }
  .brand { display: flex; align-items: center; gap: 16px; }
  .brand img { width: 64px; height: 64px; border-radius: 16px; }
  .brand-t { font-size: 36px; font-weight: 800; letter-spacing: -1px; }
  .brand-t span { color: #FF7A2F; }
  h1 { font-size: 52px; font-weight: 800; line-height: 1.08; letter-spacing: -1.6px; }
  h1 span { color: #FF7A2F; }
  p { font-size: 20px; color: #94A3B8; line-height: 1.45; }
  .chips { display: flex; gap: 10px; margin-top: 6px; }
  .chip {
    padding: 8px 16px; border-radius: 999px; font-size: 13px; font-weight: 700;
    background: rgba(255,255,255,0.06); border: 1px solid rgba(255,255,255,0.12); color: #E2E8F0;
  }
  .chip.live { background: rgba(45,212,191,0.14); border-color: rgba(45,212,191,0.35); color: #2DD4BF; }
  .gallery { position: relative; z-index: 2; display: flex; align-items: center; gap: 20px; }
  .shot {
    width: 220px; height: 338px; border-radius: 18px; overflow: hidden;
    border: 1.5px solid rgba(255,255,255,0.16); box-shadow: 0 24px 60px rgba(0,0,0,0.6);
  }
  .shot.center { width: 266px; height: 408px; border-color: rgba(255,122,47,0.4); }
  .shot img { width: 100%; height: 100%; object-fit: cover; }
</style></head>
<body>
  <div class="glow1"></div>
  <div class="glow2"></div>
  <div class="left">
    <div class="brand">
      <img src="${iconUri}" />
      <div class="brand-t">Chill <span>FM</span></div>
    </div>
    <h1>Global Internet Radio, <span>Reimagined.</span></h1>
    <p>30,000+ live broadcasts from 120+ countries with persistent background audio, Focus Noise, Sleep Timer, and zero tracking.</p>
    <div class="chips">
      <span class="chip live">● Live Worldwide</span>
      <span class="chip">Dark &amp; Light Modes</span>
      <span class="chip">Open Source · Zero Ads</span>
    </div>
  </div>
  <div class="gallery">
    <div class="shot"><img src="${shotTunerEmerald}" /></div>
    <div class="shot center"><img src="${shotTunerDark}" /></div>
    <div class="shot"><img src="${shotTunerLight}" /></div>
  </div>
</body></html>`;

    await renderHtml(
      cdp,
      marqueeHtml,
      1400,
      560,
      path.join(rootDir, 'store-assets', 'promo-marquee-1400x560.png')
    );

    cdp.close();
  } finally {
    proc.kill();
    setTimeout(() => {
      try {
        fs.rmSync(userDataDir, { recursive: true, force: true });
      } catch {}
    }, 500);
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
