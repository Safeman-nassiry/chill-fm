import fs from 'node:fs';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');

const CHROME_PATHS = [
  'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
  'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe',
  path.join(process.env.LOCALAPPDATA || '', 'Google', 'Chrome', 'Application', 'chrome.exe'),
];

function findChrome() {
  for (const p of CHROME_PATHS) {
    if (p && fs.existsSync(p)) return p;
  }
  throw new Error('Google Chrome executable not found.');
}

async function waitForDebugger(port, timeoutMs = 10000) {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    try {
      const res = await fetch(`http://127.0.0.1:${port}/json/list`);
      if (res.ok) {
        const pages = await res.json();
        const page = pages.find((p) => p.type === 'page' && p.webSocketDebuggerUrl);
        if (page) return page.webSocketDebuggerUrl;
      }
    } catch {
      // retry
    }
    await new Promise((r) => setTimeout(r, 150));
  }
  throw new Error('Timed out waiting for Chrome DevTools Protocol.');
}

class CDPClient {
  constructor(wsUrl) {
    this.ws = new WebSocket(wsUrl);
    this.id = 0;
    this.pending = new Map();
    this.ws.addEventListener('message', (event) => {
      const msg = JSON.parse(event.data);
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
    await new Promise((resolve, reject) => {
      this.ws.addEventListener('open', resolve, { once: true });
      this.ws.addEventListener('error', reject, { once: true });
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

async function renderSvgToPng(cdp, svgContent, width, height, outputPath) {
  await cdp.send('Emulation.setDeviceMetricsOverride', {
    width,
    height,
    deviceScaleFactor: 1,
    mobile: false,
  });
  await cdp.send('Emulation.setDefaultBackgroundColorOverride', {
    color: { r: 0, g: 0, b: 0, a: 0 },
  });

  const html = `<!DOCTYPE html>
<html>
<head><meta charset="utf-8"><style>
  html, body { margin: 0; padding: 0; width: ${width}px; height: ${height}px; overflow: hidden; background: transparent; }
  svg { display: block; width: ${width}px; height: ${height}px; }
</style></head>
<body>${svgContent}</body>
</html>`;

  const dataUrl = 'data:text/html;charset=utf-8,' + encodeURIComponent(html);
  await cdp.send('Page.navigate', { url: dataUrl });
  await new Promise((r) => setTimeout(r, 250));

  const { data } = await cdp.send('Page.captureScreenshot', {
    format: 'png',
    omitBackground: true,
    clip: { x: 0, y: 0, width, height, scale: 1 },
  });

  fs.mkdirSync(path.dirname(outputPath), { recursive: true });
  fs.writeFileSync(outputPath, Buffer.from(data, 'base64'));
  console.log(`Rendered ${path.relative(rootDir, outputPath)} (${width}x${height})`);
}

async function main() {
  const chromePath = findChrome();
  const port = 9244;
  const userDataDir = path.join(process.env.TEMP || '.', `chill-fm-icon-render-${Date.now()}`);

  const proc = spawn(
    chromePath,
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
    const wsUrl = await waitForDebugger(port);
    const cdp = new CDPClient(wsUrl);
    await cdp.connect();
    await cdp.send('Page.enable');

    const masterSvg = fs.readFileSync(path.join(rootDir, 'brand', 'icon-master.svg'), 'utf8');
    const toolbarSvg = fs.readFileSync(path.join(rootDir, 'brand', 'icon-toolbar.svg'), 'utf8');

    // Copy master SVG to public/icons/icon-128.svg
    fs.writeFileSync(path.join(rootDir, 'public', 'icons', 'icon-128.svg'), masterSvg, 'utf8');

    // Toolbar sizes (tight padding, bold geometry)
    await renderSvgToPng(cdp, toolbarSvg, 16, 16, path.join(rootDir, 'public', 'icons', 'icon-16.png'));
    await renderSvgToPng(cdp, toolbarSvg, 32, 32, path.join(rootDir, 'public', 'icons', 'icon-32.png'));
    await renderSvgToPng(cdp, toolbarSvg, 48, 48, path.join(rootDir, 'public', 'icons', 'icon-48.png'));

    // Chrome Web Store 128px icon (16px transparent safe margin around 96px badge)
    await renderSvgToPng(cdp, masterSvg, 128, 128, path.join(rootDir, 'public', 'icons', 'icon-128.png'));

    // High-res 512px icon for Media Session & brand showcase
    await renderSvgToPng(cdp, masterSvg, 512, 512, path.join(rootDir, 'brand', 'icon-512.png'));
    await renderSvgToPng(cdp, masterSvg, 512, 512, path.join(rootDir, 'public', 'icons', 'icon-512.png'));

    // Sync Tauri desktop icons (Windows .ico, macOS .icns, Linux/Tray PNGs)
    const desktopIconsDir = path.join(rootDir, 'desktop', 'src-tauri', 'icons');
    if (fs.existsSync(desktopIconsDir)) {
      const png32Path = path.join(desktopIconsDir, '32x32.png');
      const png128Path = path.join(desktopIconsDir, '128x128.png');
      const png256Path = path.join(desktopIconsDir, '128x128@2x.png');
      const png512Path = path.join(desktopIconsDir, 'icon.png');
      await renderSvgToPng(cdp, toolbarSvg, 32, 32, png32Path);
      await renderSvgToPng(cdp, masterSvg, 128, 128, png128Path);
      await renderSvgToPng(cdp, masterSvg, 256, 256, png256Path);
      await renderSvgToPng(cdp, masterSvg, 512, 512, png512Path);

      // Build valid multi-resolution PNG-in-ICO (32, 128, 256)
      const icoFrames = [
        { size: 32, data: fs.readFileSync(png32Path) },
        { size: 128, data: fs.readFileSync(png128Path) },
        { size: 0, data: fs.readFileSync(png256Path) }, // 0 == 256px per ICO spec
      ];
      const icoHeader = Buffer.alloc(6);
      icoHeader.writeUInt16LE(0, 0);
      icoHeader.writeUInt16LE(1, 2);
      icoHeader.writeUInt16LE(icoFrames.length, 4);
      let dataOffset = 6 + icoFrames.length * 16;
      const icoEntries = [];
      for (const frame of icoFrames) {
        const entry = Buffer.alloc(16);
        entry.writeUInt8(frame.size, 0);
        entry.writeUInt8(frame.size, 1);
        entry.writeUInt8(0, 2);
        entry.writeUInt8(0, 3);
        entry.writeUInt16LE(1, 4);
        entry.writeUInt16LE(32, 6);
        entry.writeUInt32LE(frame.data.length, 8);
        entry.writeUInt32LE(dataOffset, 12);
        dataOffset += frame.data.length;
        icoEntries.push(entry);
      }
      fs.writeFileSync(
        path.join(desktopIconsDir, 'icon.ico'),
        Buffer.concat([icoHeader, ...icoEntries, ...icoFrames.map((f) => f.data)])
      );
      console.log('Generated desktop/src-tauri/icons/icon.ico');

      // Build valid Apple ICNS container (ic07=128, ic08=256, ic09=512)
      const icnsChunks = [
        { type: 'ic07', data: fs.readFileSync(png128Path) },
        { type: 'ic08', data: fs.readFileSync(png256Path) },
        { type: 'ic09', data: fs.readFileSync(png512Path) },
      ].map(({ type, data }) => {
        const chunkHead = Buffer.alloc(8);
        chunkHead.write(type, 0, 4, 'ascii');
        chunkHead.writeUInt32BE(8 + data.length, 4);
        return Buffer.concat([chunkHead, data]);
      });
      const totalIcnsLen = 8 + icnsChunks.reduce((sum, b) => sum + b.length, 0);
      const icnsHead = Buffer.alloc(8);
      icnsHead.write('icns', 0, 4, 'ascii');
      icnsHead.writeUInt32BE(totalIcnsLen, 4);
      fs.writeFileSync(path.join(desktopIconsDir, 'icon.icns'), Buffer.concat([icnsHead, ...icnsChunks]));
      console.log('Generated desktop/src-tauri/icons/icon.icns');
    }

    // Remove stale icon-preview.png if present
    const oldPreview = path.join(rootDir, 'public', 'icons', 'icon-preview.png');
    if (fs.existsSync(oldPreview)) fs.unlinkSync(oldPreview);

    // Render light & dark toolbar comparison sheet for visual QA
    const previewHtml = `<!DOCTYPE html>
<html><head><meta charset="utf-8"><style>
  body { margin: 0; font-family: 'Segoe UI', system-ui, sans-serif; display: flex; flex-direction: column; width: 640px; height: 320px; overflow: hidden; }
  .row { flex: 1; display: flex; align-items: center; justify-content: space-around; padding: 20px; }
  .dark { background: #1e2028; color: #e2e8f0; }
  .light { background: #f3f4f6; color: #1e293b; }
  .item { display: flex; flex-direction: column; align-items: center; gap: 8px; font-size: 12px; font-weight: 600; }
  .box { display: flex; align-items: center; justify-content: center; }
</style></head><body>
  <div class="row dark">
    <div class="item"><div class="box" style="width:16px;height:16px">${toolbarSvg.replace('width="128" height="128"', 'width="16" height="16"')}</div><span>16px Dark</span></div>
    <div class="item"><div class="box" style="width:32px;height:32px">${toolbarSvg.replace('width="128" height="128"', 'width="32" height="32"')}</div><span>32px Dark</span></div>
    <div class="item"><div class="box" style="width:48px;height:48px">${toolbarSvg.replace('width="128" height="128"', 'width="48" height="48"')}</div><span>48px Dark</span></div>
    <div class="item"><div class="box" style="width:108px;height:108px">${masterSvg.replace('width="512" height="512"', 'width="108" height="108"')}</div><span>128px Store</span></div>
  </div>
  <div class="row light">
    <div class="item"><div class="box" style="width:16px;height:16px">${toolbarSvg.replace('width="128" height="128"', 'width="16" height="16"')}</div><span>16px Light</span></div>
    <div class="item"><div class="box" style="width:32px;height:32px">${toolbarSvg.replace('width="128" height="128"', 'width="32" height="32"')}</div><span>32px Light</span></div>
    <div class="item"><div class="box" style="width:48px;height:48px">${toolbarSvg.replace('width="128" height="128"', 'width="48" height="48"')}</div><span>48px Light</span></div>
    <div class="item"><div class="box" style="width:108px;height:108px">${masterSvg.replace('width="512" height="512"', 'width="108" height="108"')}</div><span>128px Store</span></div>
  </div>
</body></html>`;

    await cdp.send('Emulation.setDeviceMetricsOverride', { width: 640, height: 320, deviceScaleFactor: 2, mobile: false });
    await cdp.send('Emulation.setDefaultBackgroundColorOverride', { color: { r: 255, g: 255, b: 255, a: 1 } });
    await cdp.send('Page.navigate', { url: 'data:text/html;charset=utf-8,' + encodeURIComponent(previewHtml) });
    await new Promise((r) => setTimeout(r, 300));
    const sheet = await cdp.send('Page.captureScreenshot', { format: 'png' });
    fs.writeFileSync(path.join(rootDir, 'brand', 'icon-comparison-sheet.png'), Buffer.from(sheet.data, 'base64'));
    console.log('Rendered brand/icon-comparison-sheet.png');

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
