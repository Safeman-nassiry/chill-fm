# Chrome Web Store Submission Kit — Chill FM v2.1.0

This document provides every verified metadata field, asset checklist, permission justification, and compliance audit required to publish **Chill FM** on the Chrome Web Store Developer Dashboard.

> **Publication Status:** Prepared and verified locally. Not yet uploaded/published on the Chrome Web Store Developer Dashboard (requires developer account upload).

---

## 1. Store Listing Copy

### Extension Name (33 / 45 chars)
```
Chill FM — Global Internet Radio
```

### Short Description / Summary (124 / 132 chars)
```
Stream 30,000+ live global radio stations in a calm studio player with background audio, dark/light themes, and zero tracking.
```

### Category
- **Primary Category:** `Entertainment` (or `Lifestyle` -> `Music`)
- **Language:** English (Default), Arabic, French, Spanish, German

### Full Store Description
```
Tune into the world without leaving your tab.

Chill FM is a thoughtfully crafted global internet radio studio for Chrome. Built for focus, discovery, and calm everyday listening, it brings 30,000+ live broadcasts from over 120 countries into a fast, refined browser player—with zero ads, zero accounts, and zero tracking.

KEY FEATURES
• Continuous Background Playback — Close the popup and keep listening seamlessly using Chrome's native Offscreen Document audio engine, complete with a subtle LIVE toolbar badge and OS/hardware Media Key controls.
• Precision Studio Tuner — Enjoy a tactile FM frequency dial, live acoustic waveform, dynamic station artwork halo, and instant transport controls.
• Global Discovery & Moods — Explore Top Global, Trending, Lo-Fi, Chillout, Jazz, Ambient, Classical, Electronic, Indie, Soul, News & Talk, browse 120+ countries, or tap "Surprise Me" for instant discovery.
• Instant Search & HD Filter — Search 30,000+ community-verified stations in milliseconds and filter for HD 128k+ audio quality.
• Built-In Focus Noise & Sleep Timer — Layer a gentle brown-noise focus soundscape and set a 15–90 minute sleep timer with smooth volume fade-out.
• Instant Library — Save unlimited favorite stations and revisit your recently played history instantaneously with local storage.
• Dark, Light & System Themes — Choose from Studio Dark, Warm Paper Light, or System Auto plus 5 curated accent palettes (Signal Amber, Horizon Teal, Midnight Synth, Vinyl Rose, Forest Lo-Fi).
• Multilingual & RTL Ready — Full support for English, Arabic (RTL), French, Spanish, and German.
• Keyboard Shortcuts — Space (Play/Pause), Shift + Arrows (Next/Previous), Up/Down (Volume), M (Mute), Ctrl/Cmd + K (Search).

PRIVACY & MINIMAL PERMISSIONS
Chill FM never collects personal data, browsing history, or analytics. Every preference stays strictly local on your device. Powered by the open community Radio Browser directory.
```

---

## 2. Store Graphic Assets Inventory

| Asset | Required Size | File Path | Status |
|-------|---------------|-----------|--------|
| Store Icon | 128×128 PNG (16px safe padding) | `public/icons/icon-128.png` | Ready |
| Toolbar Icons | 16×16, 32×32, 48×48 PNG | `public/icons/icon-{16,32,48}.png` | Ready |
| Screenshot 1 | 1280×800 PNG | `store-assets/screenshots/01-studio-tuner.png` | Ready |
| Screenshot 2 | 1280×800 PNG | `store-assets/screenshots/02-global-discovery.png` | Ready |
| Screenshot 3 | 1280×800 PNG | `store-assets/screenshots/03-instant-search.png` | Ready |
| Screenshot 4 | 1280×800 PNG | `store-assets/screenshots/04-library-and-miniplayer.png` | Ready |
| Screenshot 5 | 1280×800 PNG | `store-assets/screenshots/05-themes-and-privacy.png` | Ready |
| Small Promo Tile | 440×280 PNG | `store-assets/promo-small-440x280.png` | Ready |
| Marquee Promo Tile | 1400×560 PNG | `store-assets/promo-marquee-1400x560.png` | Ready |
| Release Package | `.zip` of `dist/` | `release/chill-fm-v2.1.0-chrome-web-store.zip` | Ready |

---

## 3. Privacy Practices & Permissions Justification (Copy-Paste for Dashboard)

### Single Purpose Description
```
Chill FM provides a global internet radio player inside the browser toolbar, allowing users to discover, search, favorite, and listen to live public radio streams in the background.
```

### Permission Justifications
- **`storage`**: Used strictly to persist user preferences locally (`chrome.storage.local`) including favorite stations, recently played history, volume, theme, language, and temporary stream-health scores.
- **`offscreen`**: Required by Manifest V3 to host an HTML5 `<audio>` element and Web Audio focus noise generator inside an offscreen document (`AUDIO_PLAYBACK` reason) so live radio continues playing after the extension popup closes.
- **Host Permission (`https://*.api.radio-browser.info/*`)**: Narrowly scoped exclusively to official community Radio Browser API HTTPS mirrors to fetch public radio station catalogs, genres, countries, and search results. Broad permissions (`<all_urls>`, `https://*/`) are intentionally NOT requested.
- **Remote Code**: **No, I am not using remote code.** All JavaScript, CSS, and UI assets are 100% self-contained in the extension package (no external Google Fonts, no external scripts, no `eval`).

### Data Usage Disclosures (Privacy Tab)
- Collects user data? **No** — Check zero data collection boxes.
- Certifications:
  - [x] I do not sell or transfer user data to third parties, outside of the approved use cases.
  - [x] I do not use or transfer user data for purposes that are unrelated to my item's single purpose.
  - [x] I do not use or transfer user data to determine creditworthiness or for lending purposes.
- **Privacy Policy URL**: `https://github.com/Safeman-nassiry/chill-fm/blob/main/docs/PRIVACY_POLICY.md`
- **Homepage / Support URL**: `https://github.com/Safeman-nassiry/chill-fm` / `https://github.com/Safeman-nassiry/chill-fm/issues`

---

## 4. Final Chrome Web Store Compliance Audit

| Check | Result | Evidence |
|-------|--------|----------|
| Manifest V3 (`manifest_version: 3`) | PASS | `public/manifest.json` |
| Minimum Chrome Version specified (`116`) | PASS | Required for `chrome.runtime.getContexts` |
| Narrow least-privilege permissions (`storage`, `offscreen`) | PASS | Verified by `tests/core.test.mjs` |
| Zero broad host permissions (`<all_urls>` / `https://*/`) | PASS | Scoped to `https://*.api.radio-browser.info/*` |
| No unnecessary `web_accessible_resources` | PASS | Removed completely |
| Strict MV3 Content Security Policy (`script-src 'self'`) | PASS | Verified in `manifest.json` |
| Zero remote code / zero external font tracking | PASS | Verified in `dist/popup.html` |
| No production `.map` source maps or dev artifacts in zip | PASS | Verified by `tests/core.test.mjs` |
| Name ≤ 45 chars & Description ≤ 132 chars | PASS | 33 chars & 124 chars |
| Real Chrome live installation & playback validated | PASS | 13/13 passed in `docs/QA_REPORT.md` |
