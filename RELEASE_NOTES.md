# Chill FM v2.0.0 — Global Radio Studio Release Notes

**Release Version:** `2.0.0`  
**Release Date:** December 5, 2026  

## Highlights

- **Brand-New Studio Interface**: Redesigned from the ground up with Studio Obsidian Dark mode, Warm Paper Light mode, System Auto detection, 5 studio accents, precision FM frequency scale, live acoustic waveform, and dynamic station artwork halos.
- **New Acoustic Signal Crest Identity**: Original vector emblem and crisp multi-resolution icons engineered for both light and dark Chrome toolbars.
- **Bulletproof Background Audio Engine**: Fixed non-CORS radio stream playback, added multi-mirror Radio Browser HTTPS failover (`de1`/`fi1`/`at1`/`nl1`), added OS/hardware Media Keys (`navigator.mediaSession`), automatic network recovery, and a live `LIVE` extension toolbar badge.
- **Global Discovery, Instant Search & Library**: Browse 120+ countries, 12 curated moods/genres, Trending charts, Surprise Me discovery, HD `128k+` filtering, and zero-latency Favorites & Recently Played tabs.
- **Focus Noise & Sleep Timer**: Built-in Web Audio brown-noise focus layer and 15–90 minute sleep timer with smooth volume fade-out.
- **Chrome Web Store Hardening**: Narrowed host permissions exclusively to `https://*.api.radio-browser.info/*`, removed unnecessary `web_accessible_resources`, eliminated external font tracking, and verified 13/13 end-to-end scenarios in real Google Chrome 158.

## Chrome Web Store Package

- **Upload File:** `chill-fm-v2.0.0-chrome-web-store.zip` (310.2 KB, Manifest V3, Chrome 116+)
- **QA Verification:** 5/5 automated compliance tests & 13/13 live Chrome E2E tests passed (`docs/QA_REPORT.md`).
