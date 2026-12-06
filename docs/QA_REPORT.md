# Real-World Chrome QA & Validation Report — Chill FM v2.1.0

**Test Environment:**
- **Browser:** Real Google Chrome `158.0.8127.88` (Windows, unpacked MV3 extension via Chrome DevTools Protocol `Extensions.loadUnpacked`)
- **Popup Viewport Verified:** `440 × 600 px` (zero vertical scrolling verified: `DocOverflowY=false`, `MainOverflowY=false`, `VolumeBottom=518px`, `NavBottom=590px`)
- **Build Under Test:** Production `dist/` (`chill-fm@2.1.0`, Manifest V3)
- **Automated Compliance Suite:** `npm test` (5/5 passed), `npm run lint` (0 errors, 0 warnings), `npm run typecheck` (0 errors)
- **End-to-End Real Chrome Suite:** `node scripts/qa-real-chrome.mjs` (**10/10 passed**)

---

## 1. End-to-End Test Matrix

| ID | Scenario Tested | Status | Verified Observation |
|----|-----------------|--------|----------------------|
| **T1** | Unpacked MV3 installation in real Chrome | **PASS** | Loaded cleanly with zero manifest errors; background service worker active immediately. |
| **T2** | First launch experience (`392×600`) | **PASS** | Studio Dark theme active, 4 navigation tabs (`Tuner`, `Discover`, `Search`, `Library`), zero uncaught exceptions. |
| **T3** | Station discovery, genre filter & country directory | **PASS** | Loaded 60 top global stations, switched to `Jazz` (60 stations), opened Country modal with 122 regions & station counts. |
| **T4** | Live search & HD `128k+` bitrate filter | **PASS** | Query `"lofi"` returned 30 live stations; toggling `HD 128k+` narrowed cleanly to 19 high-bitrate stations. |
| **T5** | Real live internet radio playback & Offscreen Document | **PASS** | Clicked `MANGORADIO` (`https://mangoradio.stream.laut.fm/mangoradio`); Offscreen document spawned and stream reached `status=playing`. |
| **T6** | Background playback persistence after closing popup | **PASS** | Closed popup target completely, waited 3.5s (`offscreen.html` stayed active), reopened popup and rehydrated immediately with `status=playing` and active `LIVE` badge on `MANGORADIO`. |
| **T7** | Station switching via Next transport control | **PASS** | Switched cleanly from `MANGORADIO` to `Dance Wave! | MP3` (`status=playing`) with zero overlapping streams. |
| **T8** | Favorites & local storage persistence | **PASS** | Toggled heart icon; station appeared immediately in Library -> Favorites (zero N+1 API requests) and persisted in `chrome.storage.local`. |
| **T9** | Focus Noise soundscape & Sleep Timer | **PASS** | Toggled Web Audio brown-noise focus layer (`noiseEnabled=true`) and activated 15-minute sleep timer (`sleepTimerEnd` live countdown confirmed). |
| **T10** | Invalid / unavailable stream handling | **PASS** | Triggered unreachable test stream (`https://invalid.chillfm.test/nonexistent-stream.mp3`); UI stayed responsive and displayed inline `Stream unavailable` banner with `Retry` and `Try Next` actions. |
| **T11** | Network disconnection & online recovery | **PASS** | Simulated offline via CDP `Network.emulateNetworkConditions`; `Offline — Waiting for network` strip appeared and cleared automatically upon reconnect. |
| **T12** | Full Chrome browser restart persistence | **PASS** | Terminated Chrome completely, relaunched with same profile directory, reloaded extension; Light theme, Favorites (1), and Last Station persisted accurately. |
| **T13** | Memory footprint, DOM size & responsive `340×480` check | **PASS** | Popup JS Heap measured **4.41 MB** with **307 DOM nodes**, zero horizontal overflow at `340×480`, and Light mode verified visually. |

---

## 2. Issues Identified & Fixed Before Release

During development, automated compliance auditing, and live Chrome visual inspection, the following real issues were caught and resolved:

1. **Broad Host Permissions & Unnecessary `web_accessible_resources` (v1.0.0)**: Removed `"https://*/"` and `"web_accessible_resources": ["offscreen.html"]`; narrowed `host_permissions` exclusively to `"https://*.api.radio-browser.info/*"`.
2. **CORS Stream Blocking (`crossOrigin = 'anonymous'`)**: Removed `audioElement.crossOrigin = 'anonymous'` from `src/offscreen/offscreen.ts` so non-CORS Icecast/Shoutcast radio streams play reliably.
3. **Chrome Storage `sync` 8KB Item Quota Cap**: Migrated favorites, history, and station health data from `chrome.storage.sync` to `chrome.storage.local` with automatic one-time migration for legacy v1.0 users.
4. **Disconnected Player State & N+1 Favorites Loading**: Replaced 3 separate `usePlayer()` hook instances with a single `PlayerProvider` context and eliminated sequential `getStationByUuid()` loops when viewing Favorites.
5. **Manifest Description Length Limit**: Automated test caught a 139-character description (exceeding Chrome Web Store's 132-character cap); tightened to 124 characters.
6. **Visual Inspection Polish (Real Chrome Screenshots)**:
   - Aligned frequency dial minor ticks flush to the top scale rail (`items-start`).
   - Updated `StationArtwork` to always display the deterministic studio gradient monogram underneath until a station's favicon confirms `naturalWidth > 1`, eliminating blank boxes for broken/slow favicons.
   - Tightened vertical rhythm in `TunerView` for comfortable `340×480` compact popup rendering.

---

## 3. Known Limitations & Honest Notes

- **HLS (`.m3u8`) Streams**: Native Chrome `<audio>` elements do not decode HLS playlists without a JS HLS demuxer; Chill FM intentionally filters out `hls === 1` / `.m3u8` / `.pls` entries so users consistently encounter directly playable MP3/AAC/OGG/Opus broadcasts.
- **Audio Output Verification**: Because automated Chrome runs with `--mute-audio` in the test harness, real audio playback was validated via HTML5 Media Element playback state (`status === 'playing'`), network stream activation, offscreen survival after popup closure, and live Media Session state rather than physical speaker output.
- **Third-Party Station Availability**: Individual public radio broadcasters occasionally go offline or enforce regional geo-blocks; Chill FM mitigates this via local station health scoring and one-click `Try Next` recovery.
- **Chrome Web Store Publication**: All build artifacts, store graphics, privacy policy, and zip package are complete and audited, but publication itself must be submitted through the user's Chrome Web Store Developer account.
