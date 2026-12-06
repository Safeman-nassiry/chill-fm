# Changelog

All notable changes to **Chill FM** are documented in this file.

## [2.1.0] — 2026-12-06

### Added
- **Atmospheric Precision Studio Redesign**: 6 full curated themes (`Nocturne Slate`, `Emerald Aura`, `Ultraviolet Glass`, `Warm Obsidian`, `Swiss Studio`, `Tactile Mist`) with analog film grain, frosted liquid glass panels, floating glass navigation dock, custom accent hex color picker, and live preview inside the Theme Studio.
- **Zero-Scroll `440×600` Primary Player**: Engineered every vertical pixel inside Chrome's `600px` popup cap so the hero stage, interactive FM ruler, 5 presets, transport deck, volume slider, ambience mixer, sleep timer, and navigation dock are 100% visible on open with zero vertical scrolling.
- **Interactive Draggable FM Precision Ruler**: 41 fine Swiss hairline ticks with a luminous vertical needle — drag or click along the scale to sweep across live stations.
- **5 One-Tap Radio Presets (`P1–P5`)**: Pin favorite stations for instant one-click switching right from the main Tuner.
- **3-Mode Web Audio Ambience Mixer**: Locally synthesized `Brown Noise`, `Soft Rain`, and `Warm Vinyl Crackle` with adjustable ambience volume.
- **Custom Radio Stream URLs**: Add and play any direct MP3/AAC/OGG stream URL locally via Settings → Discovery & Custom Streams or the Library → Custom tab.
- **Hierarchical Multi-Page Settings Hub**: Replaced flat scrolling settings with an organized 7-section hub (`Appearance & Themes`, `Language`, `Audio & Playback`, `Discovery & Custom Streams`, `Support & Feedback`, `Support the Project`, `About & Privacy`) with smooth sub-page transitions and RTL-aware Back navigation.
- **Smart Auto-Skip Offline Streams & One-Click Copy Stream Link**.

## [2.0.0] — 2026-12-05

### Added
- **Complete Studio UI/UX Redesign**: Original **Warm Studio Obsidian** dark mode, **Warm Paper** light mode, System Auto detection, and 5 studio accent palettes (`Signal Amber`, `Horizon Teal`, `Midnight Synth`, `Vinyl Rose`, `Forest Lo-Fi`).
- **Original Brand Identity & Iconography**: New Acoustic Signal Crest brand mark rendered at `16px`, `32px`, `48px`, `128px` (CWS safe padding), and `512px`, plus dark/light SVG lockups and `BRAND_GUIDELINES.md`.
- **4-Tab Studio Navigation + Persistent Mini-Player**: Dedicated **Tuner**, **Discover**, **Search**, and **Library** views with a floating mini-player bar.
- **Global Discovery Hub**: Top Global, Trending, 12 curated Mood & Genre filters, Country directory with station counts, and one-tap **Surprise Me** discovery.
- **Instant Search & HD Filter**: Debounced global search with recent search history and one-tap **HD 128k+** filtering.
- **OS & Browser Media Session Integration**: Hardware Play/Pause/Stop/Next/Previous key support and live metadata in Chrome's Media Hub.
- **Sleep Timer & Focus Noise**: 15–90 minute countdown sleep timer with smooth 3-second volume fade-out, plus toggleable Web Audio brown-noise focus bed with level control.
- **Live Toolbar Badge**: Subtle `LIVE` toolbar badge and dynamic tooltip while audio plays in the background.
- **Automated Verification & Chrome Web Store Kit**: Compliance unit tests, 13-scenario real Chrome E2E QA suite, GitHub Actions CI, Privacy Policy, CWS listing kit, 1280×800 screenshots, and promotional tiles.

### Fixed
- **Stream Playback Reliability**: Removed `crossOrigin = 'anonymous'` in `offscreen.ts` that previously blocked non-CORS Shoutcast/Icecast radio streams; added multi-mirror HTTPS failover (`de1`, `fi1`, `at1`, `nl1`) and automatic network reconnect.
- **Chrome Storage Quota Limit**: Migrated favorites, listening history, and stream-health maps from `chrome.storage.sync` (8 KB per-item cap) to `chrome.storage.local` (10 MB quota) with automatic v1 migration.
- **Unified Player State & Performance**: Replaced disconnected `usePlayer()` instances with a single `PlayerProvider` context and eliminated N+1 network lookups in Favorites.
- **Chrome Web Store MV3 Compliance**: Removed overly broad `"https://*/"` host permission and unnecessary `web_accessible_resources`, removed external Google Fonts stylesheet, and enforced strict CSP.

## [1.0.0] — 2024-06-30

### Added
- Initial Chrome Extension Manifest V3 release with vintage frequency display, Radio Browser integration, Offscreen Document audio playback, and multilingual support.
