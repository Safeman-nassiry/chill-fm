import fs from 'node:fs';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');
const rawDir = path.join(rootDir, 'store-assets', 'raw-captures');
const coversDir = path.join(rootDir, 'store-assets', 'covers');
const outShotsDir = path.join(rootDir, 'store-assets', 'screenshots');
fs.mkdirSync(outShotsDir, { recursive: true });

const CHROME_PATH = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';

function toDataUri(filePath) {
  const buf = fs.readFileSync(filePath);
  const ext = path.extname(filePath).toLowerCase();
  const mime = ext === '.svg' ? 'image/svg+xml' : ext === '.jpg' || ext === '.jpeg' ? 'image/jpeg' : 'image/png';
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
    } catch {}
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
  await new Promise((r) => setTimeout(r, 400));
  const { data } = await cdp.send('Page.captureScreenshot', {
    format: 'png',
    clip: { x: 0, y: 0, width, height, scale: 1 },
  });
  fs.writeFileSync(outputPath, Buffer.from(data, 'base64'));
  console.log(`Generated ${path.relative(rootDir, outputPath)} (${width}x${height})`);
}

function buildLifestyleSlide({ coverUri, iconUri, eyebrow, title, subtitle, popupUri, align = 'left' }) {
  const isLeft = align === 'left';
  return `<!DOCTYPE html>
<html><head><meta charset="utf-8"><style>
  * { box-sizing: border-box; margin: 0; padding: 0; }
  body {
    width: 1280px; height: 800px; overflow: hidden; position: relative;
    font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Inter, sans-serif;
    background: #0a0a0b; color: #ffffff;
  }
  .bg {
    position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover;
    filter: brightness(0.86) contrast(1.03);
  }
  .scrim {
    position: absolute; inset: 0;
    background: ${
      isLeft
        ? 'linear-gradient(90deg, rgba(8,8,10,0.82) 0%, rgba(8,8,10,0.45) 48%, rgba(8,8,10,0.18) 100%)'
        : 'linear-gradient(270deg, rgba(8,8,10,0.84) 0%, rgba(8,8,10,0.44) 48%, rgba(8,8,10,0.14) 100%)'
    };
  }
  .wrap {
    position: relative; z-index: 2; width: 100%; height: 100%;
    display: flex; align-items: center; justify-content: space-between;
    flex-direction: ${isLeft ? 'row' : 'row-reverse'};
    padding: 64px 76px;
  }
  .copy {
    max-width: 520px; display: flex; flex-direction: column; gap: 20px;
  }
  .brand { display: flex; align-items: center; gap: 12px; }
  .brand img { width: 40px; height: 40px; border-radius: 10px; }
  .brand span { font-size: 18px; font-weight: 700; letter-spacing: -0.3px; opacity: 0.95; }
  .eyebrow {
    font-size: 13px; font-weight: 600; letter-spacing: 2px; text-transform: uppercase;
    color: rgba(255,255,255,0.72);
  }
  h1 {
    font-size: 58px; font-weight: 800; line-height: 1.05; letter-spacing: -2px;
  }
  p {
    font-size: 20px; line-height: 1.48; color: rgba(255,255,255,0.82); font-weight: 400;
  }
  .popup {
    width: 344px; height: 476px; border-radius: 22px; overflow: hidden;
    box-shadow: 0 32px 90px rgba(0,0,0,0.55), 0 0 0 1px rgba(255,255,255,0.18);
    flex-shrink: 0;
  }
  .popup img { width: 100%; height: 100%; object-fit: cover; display: block; }
</style></head>
<body>
  <img class="bg" src="${coverUri}" />
  <div class="scrim"></div>
  <div class="wrap">
    <div class="copy">
      <div class="brand"><img src="${iconUri}" /><span>Chill FM</span></div>
      <div class="eyebrow">${eyebrow}</div>
      <h1>${title}</h1>
      <p>${subtitle}</p>
    </div>
    <div class="popup"><img src="${popupUri}" /></div>
  </div>
</body></html>`;
}

function buildEditorialSlide({ dark = false, iconUri, eyebrow, title, subtitle, images }) {
  const bg = dark ? '#0B0B0D' : '#F8F8FA';
  const fg = dark ? '#FFFFFF' : '#111111';
  const muted = dark ? 'rgba(255,255,255,0.64)' : '#6B7280';
  const border = dark ? 'rgba(255,255,255,0.14)' : 'rgba(17,17,17,0.08)';
  return `<!DOCTYPE html>
<html><head><meta charset="utf-8"><style>
  * { box-sizing: border-box; margin: 0; padding: 0; }
  body {
    width: 1280px; height: 800px; overflow: hidden;
    font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Inter, sans-serif;
    background: ${bg}; color: ${fg};
    display: flex; flex-direction: column; align-items: center; justify-content: space-between;
    padding: 52px 72px 56px;
  }
  .top { text-align: center; display: flex; flex-direction: column; align-items: center; gap: 12px; max-width: 760px; }
  .eyebrow {
    font-size: 12px; font-weight: 700; letter-spacing: 2.2px; text-transform: uppercase;
    color: ${muted};
  }
  h1 { font-size: 48px; font-weight: 800; letter-spacing: -1.6px; line-height: 1.08; }
  p { font-size: 19px; color: ${muted}; line-height: 1.45; }
  .shots { display: flex; align-items: center; justify-content: center; gap: 28px; }
  .card {
    width: ${images.length === 3 ? '316px' : '356px'};
    height: ${images.length === 3 ? '436px' : '492px'};
    border-radius: 20px; overflow: hidden;
    border: 1px solid ${border};
    box-shadow: 0 24px 64px ${dark ? 'rgba(0,0,0,0.55)' : 'rgba(17,17,17,0.12)'};
  }
  .card img { width: 100%; height: 100%; object-fit: cover; display: block; }
  .foot { display: flex; align-items: center; gap: 10px; opacity: 0.75; }
  .foot img { width: 24px; height: 24px; border-radius: 6px; }
  .foot span { font-size: 14px; font-weight: 600; }
</style></head>
<body>
  <div class="top">
    <div class="eyebrow">${eyebrow}</div>
    <h1>${title}</h1>
    <p>${subtitle}</p>
  </div>
  <div class="shots">
    ${images.map((src) => `<div class="card"><img src="${src}" /></div>`).join('')}
  </div>
  <div class="foot"><img src="${iconUri}" /><span>Chill FM · v1.1</span></div>
</body></html>`;
}

async function main() {
  const port = 9289;
  const userDataDir = path.join(process.env.TEMP || '.', `chill-fm-store-v11-${Date.now()}`);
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
    const coverDev = toDataUri(path.join(coversDir, 'cover-developer.jpg'));
    const coverOffice = toDataUri(path.join(coversDir, 'cover-office.jpg'));
    const shotWhite = toDataUri(path.join(rawDir, 'v11-tuner-white.png'));
    const shotCrimson = toDataUri(path.join(rawDir, 'v11-tuner-crimson.png'));
    const shotUltraviolet = toDataUri(path.join(rawDir, 'v11-tuner-ultraviolet.png'));
    const shotDiscover = toDataUri(path.join(rawDir, 'v11-discover-white.png'));
    const shotCountry = toDataUri(path.join(rawDir, 'v11-country.png'));
    const shotAppearance = toDataUri(path.join(rawDir, 'v11-appearance.png'));

    // 5 Chrome Web Store screenshots (1280x800)
    await renderHtml(
      cdp,
      buildLifestyleSlide({
        coverUri: coverDev,
        iconUri,
        eyebrow: 'Live Global Radio',
        title: 'Bring Back the Soul of Radio.',
        subtitle: 'Stay in flow while coding or working. 30,000+ live FM stations in one clean popup.',
        popupUri: shotWhite,
        align: 'left',
      }),
      1280,
      800,
      path.join(outShotsDir, '01-soul-of-radio.png')
    );

    await renderHtml(
      cdp,
      buildLifestyleSlide({
        coverUri: coverOffice,
        iconUri,
        eyebrow: 'Background Playback',
        title: 'Lean Back. Just Listen.',
        subtitle: 'Close the popup and keep listening. No tabs, no accounts, no noise.',
        popupUri: shotCrimson,
        align: 'right',
      }),
      1280,
      800,
      path.join(outShotsDir, '02-lean-back-listen.png')
    );

    await renderHtml(
      cdp,
      buildEditorialSlide({
        dark: false,
        iconUri,
        eyebrow: 'Pure White & 30 FPS Living Themes',
        title: 'Calm by Design.',
        subtitle: 'Pure White by default, plus 7 softly moving 30 FPS ambient themes.',
        images: [shotWhite, shotCrimson, shotUltraviolet],
      }),
      1280,
      800,
      path.join(outShotsDir, '03-living-themes.png')
    );

    await renderHtml(
      cdp,
      buildEditorialSlide({
        dark: false,
        iconUri,
        eyebrow: '120+ Countries',
        title: 'Pick a Country. Hear It Live.',
        subtitle: 'Tap any country to tune straight into its live airwaves.',
        images: [shotCountry, shotDiscover],
      }),
      1280,
      800,
      path.join(outShotsDir, '04-instant-countries.png')
    );

    await renderHtml(
      cdp,
      buildEditorialSlide({
        dark: true,
        iconUri,
        eyebrow: 'Minimal & Private',
        title: 'Zero Clutter. Zero Tracking.',
        subtitle: 'Sleep timer, soft rain & vinyl ambience, 5 languages, 100% local storage.',
        images: [shotAppearance, shotUltraviolet],
      }),
      1280,
      800,
      path.join(outShotsDir, '05-minimal-privacy.png')
    );

    // Promo Marquee (1400x560) — Developer Lifestyle Cover + Clean UI
    const marqueeHtml = `<!DOCTYPE html>
<html><head><meta charset="utf-8"><style>
  * { box-sizing: border-box; margin: 0; padding: 0; }
  body {
    width: 1400px; height: 560px; overflow: hidden; position: relative;
    font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Inter, sans-serif;
    background: #0b0b0d; color: #fff;
  }
  .bg { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; object-position: center 35%; filter: brightness(0.78); }
  .scrim { position: absolute; inset: 0; background: linear-gradient(90deg, rgba(10,10,12,0.88) 0%, rgba(10,10,12,0.52) 52%, rgba(10,10,12,0.22) 100%); }
  .wrap {
    position: relative; z-index: 2; width: 100%; height: 100%;
    display: flex; align-items: center; justify-content: space-between; padding: 48px 80px;
  }
  .left { max-width: 600px; display: flex; flex-direction: column; gap: 16px; }
  .brand { display: flex; align-items: center; gap: 14px; }
  .brand img { width: 48px; height: 48px; border-radius: 12px; }
  .brand span { font-size: 24px; font-weight: 800; letter-spacing: -0.5px; }
  h1 { font-size: 56px; font-weight: 800; line-height: 1.04; letter-spacing: -2px; }
  p { font-size: 20px; color: rgba(255,255,255,0.8); line-height: 1.45; }
  .cards { display: flex; align-items: center; gap: 20px; }
  .card {
    width: 244px; height: 338px; border-radius: 18px; overflow: hidden;
    box-shadow: 0 28px 70px rgba(0,0,0,0.55), 0 0 0 1px rgba(255,255,255,0.16);
  }
  .card img { width: 100%; height: 100%; object-fit: cover; display: block; }
</style></head>
<body>
  <img class="bg" src="${coverDev}" />
  <div class="scrim"></div>
  <div class="wrap">
    <div class="left">
      <div class="brand"><img src="${iconUri}" /><span>Chill FM</span></div>
      <h1>The Soul of Live Radio.</h1>
      <p>30,000+ live FM stations worldwide. Clean Pure White UI, 30 FPS living themes, zero tracking.</p>
    </div>
    <div class="cards">
      <div class="card"><img src="${shotWhite}" /></div>
      <div class="card"><img src="${shotCrimson}" /></div>
    </div>
  </div>
</body></html>`;

    await renderHtml(cdp, marqueeHtml, 1400, 560, path.join(rootDir, 'store-assets', 'promo-marquee-1400x560.png'));

    // Small Promo Tile (440x280)
    const smallPromoHtml = `<!DOCTYPE html>
<html><head><meta charset="utf-8"><style>
  * { box-sizing: border-box; margin: 0; padding: 0; }
  body {
    width: 440px; height: 280px; overflow: hidden; position: relative;
    font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Inter, sans-serif;
    background: #0b0b0d; color: #fff;
  }
  .bg { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; filter: brightness(0.62); }
  .scrim { position: absolute; inset: 0; background: linear-gradient(90deg, rgba(10,10,12,0.88) 0%, rgba(10,10,12,0.35) 100%); }
  .wrap {
    position: relative; z-index: 2; width: 100%; height: 100%;
    display: flex; align-items: center; justify-content: space-between; padding: 24px 26px;
  }
  .left { max-width: 224px; display: flex; flex-direction: column; gap: 10px; }
  .brand { display: flex; align-items: center; gap: 10px; }
  .brand img { width: 34px; height: 34px; border-radius: 9px; }
  .brand span { font-size: 18px; font-weight: 800; }
  h2 { font-size: 24px; font-weight: 800; line-height: 1.12; letter-spacing: -0.7px; }
  p { font-size: 12px; color: rgba(255,255,255,0.78); line-height: 1.4; }
  .card {
    width: 140px; height: 194px; border-radius: 12px; overflow: hidden;
    box-shadow: 0 14px 36px rgba(0,0,0,0.5), 0 0 0 1px rgba(255,255,255,0.18);
  }
  .card img { width: 100%; height: 100%; object-fit: cover; display: block; }
</style></head>
<body>
  <img class="bg" src="${coverOffice}" />
  <div class="scrim"></div>
  <div class="wrap">
    <div class="left">
      <div class="brand"><img src="${iconUri}" /><span>Chill FM</span></div>
      <h2>The Soul of Live Radio.</h2>
      <p>30,000+ live stations. Clean UI. Zero tracking.</p>
    </div>
    <div class="card"><img src="${shotWhite}" /></div>
  </div>
</body></html>`;

    await renderHtml(cdp, smallPromoHtml, 440, 280, path.join(rootDir, 'store-assets', 'promo-small-440x280.png'));

    cdp.close();
  } finally {
    proc.kill();
    setTimeout(() => {
      try { fs.rmSync(userDataDir, { recursive: true, force: true }); } catch {}
    }, 500);
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
