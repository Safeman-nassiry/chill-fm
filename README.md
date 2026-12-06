<div align="center">

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="brand/logo-dark.svg" />
  <source media="(prefers-color-scheme: light)" srcset="brand/logo-light.svg" />
  <img alt="Chill FM — Global Radio Studio" src="brand/logo-dark.svg" width="320" />
</picture>

### Stream 30,000+ live radio stations worldwide in a calm studio player — directly from your Chrome toolbar.

[![Manifest V3](https://img.shields.io/badge/Chrome-Manifest%20V3-FF7A2F?style=flat-square&logo=googlechrome&logoColor=white)](public/manifest.json)
[![Version](https://img.shields.io/badge/Version-2.1.0-2DD4BF?style=flat-square)](CHANGELOG.md)
[![CI](https://img.shields.io/github/actions/workflow/status/Safeman-nassiry/chill-fm/ci.yml?branch=main&style=flat-square&label=CI)](https://github.com/Safeman-nassiry/chill-fm/actions)
[![License: MIT](https://img.shields.io/badge/License-MIT-64748B?style=flat-square)](LICENSE)
[![Privacy](https://img.shields.io/badge/Tracking-Zero-10B981?style=flat-square)](docs/PRIVACY_POLICY.md)

<br />

<img src="store-assets/promo-marquee-1400x560.png" alt="Chill FM Global Internet Radio Studio Preview" width="100%" />

</div>

---

## Why Chill FM?

Most browser radio extensions feel like cluttered legacy popups, stop playing when you close them, or demand broad permissions across every website you visit.

**Chill FM v2.1** is engineered like a dedicated acoustic desktop instrument:
- **Zero-Scroll `440×600` Studio Layout** — Every primary control (interactive draggable FM ruler, 5 one-tap presets, transport deck, volume slider, ambience mixer, sleep timer, and floating glass navigation) is immediately visible on open with zero vertical scrolling.
- **6 Full Atmospheric Studio Themes + Live Theme Studio** — Switch between *Nocturne Slate*, *Emerald Aura*, *Ultraviolet Glass*, *Warm Obsidian*, *Swiss Studio*, and *Tactile Mist*, customize any accent hex color, and toggle analog film grain or frosted glass depth.
- **Persistent Background Audio** powered by Chrome's MV3 **Offscreen Document API**, complete with a `LIVE` toolbar badge, 3-mode Web Audio Ambience mixer (*Brown Noise*, *Soft Rain*, *Warm Vinyl*), and native **OS / hardware Media Keys** (`navigator.mediaSession`).
- **Hierarchical Multi-Page Settings & Custom Streams** — Clean 7-section Settings Hub with dedicated sub-pages, custom MP3/AAC/OGG stream URL support, smart auto-skip, and **zero tracking**.

---

## Interface Previews

<table>
  <tr>
    <td width="50%">
      <img src="store-assets/screenshots/01-studio-tuner.png" alt="Precision FM Studio Tuner" />
      <p align="center"><strong>Precision Studio Tuner</strong> — Dynamic artwork halo, FM frequency scale, live waveform, Focus Noise & Sleep Timer</p>
    </td>
    <td width="50%">
      <img src="store-assets/screenshots/02-global-discovery.png" alt="Global Discovery & Country Directory" />
      <p align="center"><strong>Global Discovery</strong> — Top Global, Trending, curated moods, Surprise Me & 120+ country directory</p>
    </td>
  </tr>
  <tr>
    <td width="50%">
      <img src="store-assets/screenshots/03-instant-search.png" alt="Instant Search & HD Bitrate Filter" />
      <p align="center"><strong>Instant Search & HD Filter</strong> — Debounced global search with one-tap HD 128k+ filtering</p>
    </td>
    <td width="50%">
      <img src="store-assets/screenshots/05-themes-and-privacy.png" alt="Themes, Languages & Privacy" />
      <p align="center"><strong>Themes & Multilingual UI</strong> — 5 studio accents, Dark/Light/System modes & 5 languages including RTL Arabic</p>
    </td>
  </tr>
</table>

---

## Key Features

- **30,000+ Live Worldwide Stations** — Powered by the open community [Radio Browser API](https://www.radio-browser.info/) with automatic multi-mirror HTTPS failover (`de1`, `fi1`, `at1`, `nl1`).
- **Continuous Background Playback** — Close the popup and keep listening; reopen anytime to instantly rehydrate live station status, frequency, volume, and timer.
- **OS & Browser Media Controls** — Full `navigator.mediaSession` integration for Play, Pause, Stop, Next, and Previous hardware keys and Chrome's Global Media Hub.
- **Focus Noise Soundscape** — Layer a soothing Web Audio brown-noise bed alongside or independently of live radio, with its own smooth volume slider.
- **Sleep Timer with Gentle Fade-Out** — Set 15, 30, 45, 60, or 90-minute countdown timers that smoothly fade volume out before pausing.
- **Smart Stream Reliability** — On-device local health scoring temporarily filters chronically dead streams and offers instant one-click `Retry` / `Try Next` recovery.
- **Zero-Latency Library** — Favorites and Recently Played history load instantaneously from `chrome.storage.local` with zero redundant network requests.
- **5 Languages + Full RTL** — English, العربية (RTL), Français, Español, and Deutsch.

---

## Architecture

```mermaid
flowchart LR
    Popup["Popup UI (React 18 + Tailwind)\nTuner · Discover · Search · Library"]
    SW["MV3 Service Worker\n(background.ts)\nLifecycle · Badge · Router"]
    Offscreen["Offscreen Document\n(offscreen.ts)\nHTML5 Audio · WebAudio Noise\nMediaSession · Sleep Timer"]
    Storage["chrome.storage.local\nFavorites · Recents · Themes\nLocal Stream Health"]
    API["Radio Browser Mirrors\nde1 · fi1 · at1 · nl1\n(HTTPS Failover)"]
    Streams["Public Radio Broadcasters\n(Direct Live Audio Streams)"]

    Popup <-->|chrome.runtime messages| SW
    SW <-->|chrome.offscreen + messages| Offscreen
    Popup <-->|Zero-latency read/write| Storage
    SW <-->|Persist last station & volume| Storage
    Popup -->|Catalog, Search & Countries| API
    Offscreen -->|Direct HTML5 Audio| Streams
```

### Project Structure

```text
chill-fm/
├── brand/                    # Master vector logos, toolbar SVGs & 512px emblem
├── docs/                     # Brand guidelines, Privacy Policy, CWS kit & QA report
├── public/
│   ├── manifest.json         # Strict Chrome Extension Manifest V3 config
│   └── icons/                # Crisp 16, 32, 48, 128, 512 PNG & SVG icons
├── scripts/
│   ├── render-icons.mjs      # Automated multi-size PNG icon generator
│   ├── build-store-assets.mjs# Chrome Web Store screenshot & promo tile generator
│   ├── package-cws.mjs       # Cross-platform zero-dependency CWS zip packager
│   └── qa-real-chrome.mjs    # 13-scenario live Google Chrome E2E QA suite
├── src/
│   ├── app/                  # Popup root & main 4-tab application shell
│   ├── background/           # MV3 Service Worker & toolbar LIVE badge manager
│   ├── offscreen/            # Persistent HTML5 audio, WebAudio noise & MediaSession
│   ├── context/              # Unified PlayerProvider state context
│   ├── components/           # Tuner, Discover, Search, Library, Settings, Modals
│   ├── hooks/                # React Query station hooks, favorites, search, keyboard
│   ├── services/             # Multi-mirror Radio Browser API, audio bridge, UI tones
│   ├── storage/              # Local-first Chrome Storage layer + v1 sync migration
│   ├── i18n/                 # 5-language localization provider with RTL support
│   └── constants/            # Theme tokens, studio accents & app constants
├── store-assets/             # Chrome Web Store 1280×800 screenshots & promo tiles
└── tests/                    # Automated MV3 security, asset & build compliance tests
```

---

## Tech Stack

| Layer | Technology |
|-------|------------|
| Extension Platform | Chrome Manifest V3 (`minimum_chrome_version: 116`), Offscreen Documents API |
| UI Framework | React 18, TypeScript 5.4, Vite 5 |
| Styling & Motion | Tailwind CSS 3, CSS Design Tokens, Framer Motion, Lucide Icons |
| Server State & Caching | TanStack Query v5 |
| Audio & Media | HTML5 `<audio>`, Web Audio API (Brown Noise & tactile tones), Media Session API |
| Testing & CI | Node Test Runner, Real Chrome DevTools Protocol QA Suite, ESLint, GitHub Actions |

---

## Installation

### Option 1: Install from Release Package (Unpacked)
1. Download `chill-fm-v2.1.0-chrome-web-store.zip` from the [Releases](https://github.com/Safeman-nassiry/chill-fm/releases) page and unzip it.
2. Open Chrome and navigate to `chrome://extensions/`.
3. Enable **Developer mode** (top-right toggle).
4. Click **Load unpacked** and select the unzipped folder.
5. Pin **Chill FM** to your Chrome toolbar and click the Acoustic Signal Crest icon!

### Option 2: Build from Source (Developer Setup)

Requires **Node.js 20+** and **npm 10+**.

```bash
# Clone the repository
git clone https://github.com/Safeman-nassiry/chill-fm.git
cd chill-fm

# Install dependencies
npm install

# Run typecheck, lint, tests & production build
npm run lint
npm run typecheck
npm run build
npm test

# Package a Chrome Web Store submission zip (outputs release/chill-fm-v2.0.0-chrome-web-store.zip)
npm run package:cws
```

Load the generated `dist/` folder via `chrome://extensions/` → **Load unpacked**.

---

## Keyboard Shortcuts

| Shortcut | Action |
|----------|--------|
| `Space` | Play / Pause |
| `Shift + →` | Next station |
| `Shift + ←` | Previous station |
| `↑` / `↓` | Volume up / down |
| `M` | Mute / Unmute |
| `Ctrl + K` (or `⌘ + K`) | Jump to Search |
| `Esc` | Close Settings or Region modal |

---

## Permissions & Privacy

Chill FM follows the **Principle of Least Privilege** and collects **zero user data**:

| Permission | Why It's Needed |
|------------|-----------------|
| `storage` | Persists favorites, listening history, theme, language, and volume strictly on-device (`chrome.storage.local`). |
| `offscreen` | Keeps live radio playing smoothly in Chrome's Offscreen Document after you close the popup. |
| `https://*.api.radio-browser.info/*` | Fetches public station directories, genres, and search results across official Radio Browser HTTPS mirrors. |

Read the full [Privacy Policy](docs/PRIVACY_POLICY.md) and [Chrome Web Store Compliance Kit](docs/CHROME_WEB_STORE_LISTING.md).

---

## API & Data Sources

Chill FM queries the free, open-source community [Radio Browser API](https://www.radio-browser.info/) with **no API key required**. Requests automatically fail over across official HTTPS mirrors:
- `https://de1.api.radio-browser.info/json`
- `https://fi1.api.radio-browser.info/json`
- `https://at1.api.radio-browser.info/json`
- `https://nl1.api.radio-browser.info/json`

---

## Troubleshooting

- **A specific station won't play or shows "Stream unavailable":** Public broadcasters occasionally restart or geo-restrict streams. Click **Try Next** or **Retry**—Chill FM automatically lowers the health score of unreliable streams so working stations stay at the top.
- **No sound when playing:** Check the in-app volume slider (and mute button), verify your Chrome tab/system audio isn't muted, and ensure your network allows direct audio streaming ports.
- **Want to reset filtered offline stations?** Open **Settings → Filtered Offline Stations → Reset**.

---

## Roadmap

- [ ] Optional Chrome Side Panel mode for always-visible studio controls
- [ ] Custom user station URL import & JSON favorites export/import
- [ ] Real-time ICY stream metadata ("Now Playing" artist & track display where broadcasters allow CORS)
- [ ] Global browser-level customizable keyboard commands

---

## Documentation

- [Brand Guidelines & Design System](docs/BRAND_GUIDELINES.md)
- [Real-World Chrome QA Report](docs/QA_REPORT.md)
- [Chrome Web Store Submission Kit](docs/CHROME_WEB_STORE_LISTING.md)
- [Privacy Policy](docs/PRIVACY_POLICY.md)
- [Changelog](CHANGELOG.md) · [Release Notes](RELEASE_NOTES.md)
- [Contributing Guide](CONTRIBUTING.md) · [Security Policy](SECURITY.md)

---

## License

Licensed under the [MIT License](LICENSE). All brand artwork and UI code are original to Chill FM; radio station streams and metadata belong to their respective public broadcasters via the community Radio Browser directory.
