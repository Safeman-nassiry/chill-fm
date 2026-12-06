# Privacy Policy — Chill FM

**Effective Date:** December 5, 2026  
**Version:** 2.0.0  

Chill FM ("the Extension") is designed from the ground up with a strict **Zero Tracking, Local-First** architecture. We believe listening to internet radio should never require an account, telemetry, or personal data collection.

---

## 1. Data We Do NOT Collect

Chill FM does **not** collect, transmit, sell, rent, or share:
- Personally identifiable information (name, email address, phone number, IP profiling)
- Web browsing history, open tabs, or webpage content
- User accounts, authentication credentials, or device fingerprints
- Analytics, crash telemetry, tracking pixels, or advertising identifiers

---

## 2. Data Stored Locally on Your Device

To deliver a fast, persistent radio experience, Chill FM stores the following user preferences strictly on your local browser profile using the `chrome.storage.local` API:
- Favorite radio stations
- Recently played station history (up to 25 entries)
- Recent search keywords (up to 8 entries)
- Selected region/country filter, volume level, mute state, UI sound preference, language, appearance mode (Dark/Light/System), and studio accent color
- Local stream-health scores (used exclusively on-device to temporarily hide broken/offline streams)

This data never leaves your device via Chill FM servers (Chill FM operates no backend servers). You can erase all stored data at any time by uninstalling the extension or clearing extension storage in Chrome.

---

## 3. Third-Party Network Connections

Because Chill FM streams live internet radio from public stations worldwide, your browser makes two direct types of network requests:

1. **Radio Browser Community API (`https://*.api.radio-browser.info`)**  
   Used to retrieve public station listings, country directories, genre tags, and search results, and to increment the community station popularity click counter when you tune into a station. No user identifiers or cookies are sent by Chill FM.
2. **Direct Radio Broadcasters & Station Artwork**  
   When you play a station, your browser connects directly to that broadcaster's public audio stream URL (and optional station favicon artwork URL). Those third-party radio broadcasters receive standard HTTP connection headers (such as your IP address and browser User-Agent) governed by their respective privacy policies.

---

## 4. Permissions Explanation

| Permission | Purpose |
|------------|---------|
| `storage` | Saves your favorites, listening history, theme, language, and volume locally on your device. |
| `offscreen` | Creates a hidden Chrome Offscreen Document strictly for continuous HTML5 audio playback when the popup is closed. |
| `https://*.api.radio-browser.info/*` | Fetches public radio station directories and search results across official Radio Browser HTTPS mirrors. |

Chill FM does **not** request access to your browsing tabs, bookmarks, cookies, history, or arbitrary websites (`<all_urls>` is not used).

---

## 5. Children's Privacy

Chill FM does not knowingly collect personal information from anyone, including children under 13.

---

## 6. Changes to This Policy

If this policy is updated in a future version, the revised policy will be published in our public repository with an updated effective date.

---

## 7. Contact & Support

Questions, privacy inquiries, or security reports can be submitted through our official GitHub repository:  
https://github.com/Safeman-nassiry/chill-fm/issues
