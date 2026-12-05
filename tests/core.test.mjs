import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');

function readPngDimensions(filePath) {
  const buf = fs.readFileSync(filePath);
  assert.equal(buf.toString('ascii', 1, 4), 'PNG', `${filePath} must be a valid PNG`);
  return {
    width: buf.readUInt32BE(16),
    height: buf.readUInt32BE(20),
  };
}

test('Manifest V3 complies with Chrome Web Store security & least-privilege rules', () => {
  const manifestPath = path.join(rootDir, 'public', 'manifest.json');
  const pkgPath = path.join(rootDir, 'package.json');
  const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
  const pkg = JSON.parse(fs.readFileSync(pkgPath, 'utf8'));

  assert.equal(manifest.manifest_version, 3);
  assert.equal(manifest.version, pkg.version, 'manifest.json and package.json versions must match');
  assert.ok(manifest.name.length <= 45, 'Chrome Web Store name must be <= 45 characters');
  assert.ok(manifest.description.length <= 132, 'Chrome Web Store short description must be <= 132 characters');

  // Minimal permissions only
  assert.deepEqual(manifest.permissions.sort(), ['offscreen', 'storage']);

  // No overly broad host permissions
  for (const host of manifest.host_permissions ?? []) {
    assert.notEqual(host, '<all_urls>');
    assert.notEqual(host, 'https://*/');
    assert.notEqual(host, 'http://*/');
    assert.notEqual(host, '*://*/*');
  }

  // Offscreen document must not be exposed as web_accessible_resources
  assert.equal(manifest.web_accessible_resources, undefined);

  // Strict MV3 CSP
  assert.match(manifest.content_security_policy.extension_pages, /script-src 'self'/);
});

test('All required Chrome extension PNG icons exist with exact pixel dimensions', () => {
  const expected = [
    { file: 'icon-16.png', size: 16 },
    { file: 'icon-32.png', size: 32 },
    { file: 'icon-48.png', size: 48 },
    { file: 'icon-128.png', size: 128 },
    { file: 'icon-512.png', size: 512 },
  ];

  for (const { file, size } of expected) {
    const fullPath = path.join(rootDir, 'public', 'icons', file);
    assert.ok(fs.existsSync(fullPath), `Missing icon: ${file}`);
    const dims = readPngDimensions(fullPath);
    assert.equal(dims.width, size, `${file} width should be ${size}`);
    assert.equal(dims.height, size, `${file} height should be ${size}`);
  }
});

test('Production build dist/ is self-contained with zero external font links or source maps', () => {
  const distDir = path.join(rootDir, 'dist');
  assert.ok(fs.existsSync(distDir), 'dist/ directory must exist after build');

  const requiredFiles = [
    'manifest.json',
    'popup.html',
    'offscreen.html',
    'background.js',
    'offscreen.js',
    'popup.js',
    'icons/icon-16.png',
    'icons/icon-32.png',
    'icons/icon-48.png',
    'icons/icon-128.png',
  ];

  for (const rel of requiredFiles) {
    assert.ok(fs.existsSync(path.join(distDir, rel)), `Missing dist/${rel}`);
  }

  const popupHtml = fs.readFileSync(path.join(distDir, 'popup.html'), 'utf8');
  assert.doesNotMatch(popupHtml, /fonts\.googleapis\.com/i, 'Popup must not depend on external Google Fonts');

  // Verify no .map source maps leaked into production bundle
  const walk = (dir) => {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) walk(full);
      else assert.ok(!entry.name.endsWith('.map'), `Unexpected production source map: ${full}`);
    }
  };
  walk(distDir);
});

test('Audio offscreen engine does not set crossOrigin=anonymous (prevents Shoutcast/Icecast CORS blocks)', () => {
  const offscreenSrc = fs
    .readFileSync(path.join(rootDir, 'src', 'offscreen', 'offscreen.ts'), 'utf8')
    .replace(/\/\/.*$/gm, '');
  assert.doesNotMatch(offscreenSrc, /\.crossOrigin\s*=/);
  assert.match(offscreenSrc, /navigator\.mediaSession/);
});

test('Storage layer uses chrome.storage.local rather than quota-limited chrome.storage.sync', () => {
  const storageSrc = fs.readFileSync(path.join(rootDir, 'src', 'storage', 'chromeStorage.ts'), 'utf8');
  assert.match(storageSrc, /chrome\.storage\.local\.set/);
  assert.doesNotMatch(storageSrc, /chrome\.storage\.sync\.set/);
});
