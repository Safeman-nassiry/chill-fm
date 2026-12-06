<div align="center">

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="brand/logo-dark.svg" />
  <source media="(prefers-color-scheme: light)" srcset="brand/logo-light.svg" />
  <img alt="Chill FM" src="brand/logo-dark.svg" width="240" />
</picture>

### Bring back the soul of radio.

30,000+ live FM stations worldwide in a calm, minimal Chrome extension. No tabs. No accounts. Zero tracking.

[![Version](https://img.shields.io/badge/Release-v1.1-111111?style=flat-square)](https://github.com/Safeman-nassiry/chill-fm/releases)
[![Manifest V3](https://img.shields.io/badge/Chrome-Manifest%20V3-374151?style=flat-square)](public/manifest.json)
[![License: MIT](https://img.shields.io/badge/License-MIT-6B7280?style=flat-square)](LICENSE)

<br />

<img src="store-assets/promo-marquee-1400x560.png" alt="Chill FM — The Soul of Live Radio" width="100%" />

</div>

---

## Made for Flow & Calm

<table>
  <tr>
    <td width="50%">
      <img src="store-assets/screenshots/01-soul-of-radio.png" alt="Developer listening to Chill FM while coding" />
      <p align="center"><strong>Stay in flow.</strong> Live radio right from your toolbar while you code or write.</p>
    </td>
    <td width="50%">
      <img src="store-assets/screenshots/02-lean-back-listen.png" alt="Office worker leaning back listening to Chill FM" />
      <p align="center"><strong>Lean back. Just listen.</strong> Close the popup and keep the music playing.</p>
    </td>
  </tr>
</table>

<p align="center">
  <img src="store-assets/screenshots/03-living-themes.png" alt="Pure White and 30 FPS Living Themes" width="100%" />
</p>

---

## Highlights

- **Pure Minimalist UI** — Crisp Pure White default, bold FM frequency display, icon-only navigation, zero visual clutter.
- **30 FPS Living Themes** — 7 softly animated ambient color themes (*Crimson Velvet*, *Ultraviolet Haze*, *Midnight Ocean*, *Emerald Aurora*, *Sunset Amber*, *Velvet Rose*, *Daylight Mist*) plus 3 static minimal themes.
- **Instant Country Tuning** — Pick any of 120+ countries to immediately tune in and play live.
- **Background Audio** — Keeps playing after closing the popup via Chrome MV3 Offscreen Audio + native hardware media keys.
- **Ambience & Sleep Timer** — Layer soft *Brown Noise*, *Rain*, or *Warm Vinyl*, or set a gentle fade-out sleep timer.
- **Private by Default** — Only `storage` and `offscreen` permissions. Zero ads, zero analytics, 100% local storage.

---

## Desktop App (Windows · macOS · Linux)

Built natively in **Rust + Tauri v2** (`~3.5 MB`), featuring a floating **Top-of-Desktop Animated Widget** (30 FPS Electric Blue by default, customizable in Settings), System Tray playback, and hardened SSRF/storage security.

- Download installers from [Releases](https://github.com/Safeman-nassiry/chill-fm/releases), or build locally:
  ```bash
  cd desktop && npm install && npm run tauri:build
  ```

---

## Android App (Low-Data · Home Widgets)

Native **Kotlin + Jetpack Compose + Media3** Android app with **Data Saver Mode** (AAC+/low-bitrate prioritization, GZIP disk caching, zero station images, tight cellular buffers), **30 FPS Daylight Mist** & 10 extra themes, zero-data procedural ambience, and **2 Home Screen Widgets** (4×1 Capsule & 4×2 Studio Card).

- Download `chill-fm-v1.1.0-android.apk` directly from [Releases](https://github.com/Safeman-nassiry/chill-fm/releases).

---

## Install Locally (Chrome)

1. Download `chill-fm-v1.1.0-chrome-web-store.zip` from [Releases](https://github.com/Safeman-nassiry/chill-fm/releases) and unzip it — or build from source:
   ```bash
   npm install
   npm run build
   ```
2. Open `chrome://extensions/` and enable **Developer mode**.
3. Click **Load unpacked** and select the extracted folder (or `dist/`).

---

## Development

```bash
npm run lint        # ESLint
npm run typecheck   # TypeScript
npm run build       # Production build -> dist/
npm test            # MV3 & bundle compliance tests
npm run package:cws # Build Chrome Web Store ZIP
```

---

## Privacy & License

- [Privacy Policy](docs/PRIVACY_POLICY.md) — No tracking, no telemetry, no accounts.
- [MIT License](LICENSE) — Built with open community streams from [Radio Browser](https://www.radio-browser.info/).
