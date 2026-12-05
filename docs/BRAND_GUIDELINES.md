# Chill FM — Brand Guidelines & Design System

## 1. Brand Vision & Positioning

**Chill FM** is a global internet radio studio for the Chrome browser. Born from studying the best usability principles of modern audio platforms (Spotify's spatial clarity and charcoal depth, Apple Music's dynamic ambient halos, Radio Garden's sense of global discovery, and TuneIn's live-broadcast ergonomics), Chill FM establishes its own completely original visual identity: **Warm Studio Obsidian & Signal Amber**.

Rather than feeling like a generic browser popup or a retro gimmick, Chill FM feels like a finely machined desktop acoustic instrument—calm, tactile, instant, and joyful to keep running all day.

---

## 2. Brand Mark & Extension Icon

### The Acoustic Signal Crest
- **Symbolism**: Two concentric acoustic broadcast arcs radiating from a glowing focal point, bisected by a precision radio tuner needle, accented with a Horizon Teal live-signal spark.
- **Silhouette & Scalability**: Zero text, clean geometric curves, and generous negative space ensure instant recognition at **16×16 px** on both light and dark Chrome toolbars as well as **128×128 px** on the Chrome Web Store.
- **Toolbar Contrast**: Deep Studio Obsidian (`#090C13` → `#222B40`) framed by a luminous hairline border ensures crisp separation against both pure white and pitch-black browser chrome.

### Asset Inventory
| File | Dimensions | Usage |
|------|------------|-------|
| `brand/icon-master.svg` | Vector (512px) | Master emblem with CWS 16px safe padding |
| `brand/icon-toolbar.svg` | Vector (128px) | Tight-padded high-contrast toolbar master |
| `brand/logo-dark.svg` | 420×112 | Horizontal lockup for dark backgrounds |
| `brand/logo-light.svg` | 420×112 | Horizontal lockup for light backgrounds |
| `public/icons/icon-16.png` | 16×16 PNG | Browser toolbar & favicon |
| `public/icons/icon-32.png` | 32×32 PNG | HiDPI browser toolbar |
| `public/icons/icon-48.png` | 48×48 PNG | Chrome Extensions management page |
| `public/icons/icon-128.png` | 128×128 PNG | Chrome Web Store listing & install dialog |
| `public/icons/icon-512.png` | 512×512 PNG | Media Session artwork & press kit |

---

## 3. Color System

### Studio Dark (Default Flagship Theme)
| Token | Hex | Role |
|-------|-----|------|
| `--chill-bg` | `#0B0E14` | Primary canvas (Studio Obsidian) |
| `--chill-surface` | `#131823` | Elevated cards, player dock, sheets |
| `--chill-surface-hover` | `#1A2130` | Interactive hover surface |
| `--chill-surface-soft` | `#161C29` | Chips, pills, search inputs |
| `--chill-accent` | `#FF7A2F` | Signal Amber (primary actions, active tuner) |
| `--chill-accent-hover` | `#FF8F4C` | Hover state for primary actions |
| `--chill-live` | `#2DD4BF` | Horizon Teal (live broadcast indicator) |
| `--chill-text` | `#F4F6FA` | Primary typography (high legibility) |
| `--chill-text-muted` | `#94A0B8` | Secondary metadata (country, bitrate, codec) |
| `--chill-text-subtle` | `#5F6B84` | Tertiary hints, inactive controls |
| `--chill-border` | `rgba(255, 255, 255, 0.08)` | Subtle hairline structure |

### Warm Paper Light (High-Contrast Daylight Theme)
| Token | Hex | Role |
|-------|-----|------|
| `--chill-bg` | `#F8F6F2` | Warm Studio Paper canvas |
| `--chill-surface` | `#FFFFFF` | Crisp elevated cards |
| `--chill-surface-hover` | `#F2EFE9` | Hover surface |
| `--chill-surface-soft` | `#EFECE6` | Inputs, chips, subtle wells |
| `--chill-accent` | `#E05A1E` | Warm Terracotta Amber (WCAG AA compliant) |
| `--chill-live` | `#0D9488` | Deep Teal live indicator |
| `--chill-text` | `#141821` | Deep ink typography |
| `--chill-text-muted` | `#5B6475` | Secondary metadata |
| `--chill-border` | `rgba(20, 24, 33, 0.09)` | Crisp warm hairline |

### Selectable Accent Personalities
Users can switch between **Dark**, **Light**, and **System** appearance modes, plus 5 curated accent palettes:
- **Amber** (`#FF7A2F` / `#E05A1E`) — Signature Warm Studio
- **Teal** (`#2DD4BF` / `#0D9488`) — Horizon Radio
- **Violet** (`#A78BFA` / `#7C3AED`) — Midnight Synth
- **Rose** (`#FB7185` / `#E11D48`) — Vinyl Lounge
- **Emerald** (`#34D399` / `#059669`) — Forest Lo-Fi

---

## 4. Typography & Hierarchy

- **Primary UI Stack**: Self-contained geometric/humanist system stack (`-apple-system, BlinkMacSystemFont, "Segoe UI", "Inter", "Noto Sans Arabic", sans-serif`) for instant zero-network rendering, offline resilience, and native OS crispness.
- **Numeric Precision**: `font-variant-numeric: tabular-nums` is enforced on all FM frequency readouts, bitrate badges, sleep timers, and station counts to eliminate horizontal jitter during live updates.
- **Multilingual & RTL**: First-class support for English (`en`), Arabic (`ar` with full RTL mirroring), French (`fr`), Spanish (`es`), and German (`de`).

---

## 5. Motion & Micro-Interactions

- **Duration Discipline**: Micro-interactions complete in `150–250ms` using crisp spring physics (`stiffness: 420, damping: 30`) so controls feel instantaneous.
- **Live Equalizer**: Pure CSS/GPU-composited transform animations (`scaleY`) that pause cleanly when playback stops or when `prefers-reduced-motion: reduce` is enabled.
- **Ambient Artwork Halo**: Soft radial gradient synced to the active station's deterministic color signature, giving depth without expensive real-time backdrop filters.

---

## 6. Accessibility Standards

- Minimum **4.5:1** contrast ratio on primary body text and **3:1** on interactive icons in both Dark and Light modes.
- Full keyboard navigation (`Space` play/pause, `ArrowLeft`/`ArrowRight` skip, `ArrowUp`/`ArrowDown` volume, `M` mute, `Ctrl/Cmd + K` search, `Esc` close overlays) plus explicit `aria-label`, `aria-pressed`, `role="tablist"`, and focus-visible rings on every interactive control.
