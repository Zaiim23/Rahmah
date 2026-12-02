# Rahmah

**A quiet, considered home for daily Islamic practice.**

Rahmah is a multi-page web app built with vanilla HTML5, CSS3, and modern JavaScript. It brings prayer times, a Qur'an reader, hadith collections, dua & dhikr, and everyday tools into one calm interface — no frameworks, no build step, no backend.

The visual language is deliberately restrained: midnight teal and sand, soft copper, Lora, Inter, IBM Plex Mono, sharp 1px rules, and an eight-point geometric star.

---

## Phase 1 · Foundation

This is the first working phase of Rahmah. The shell, design system, theming, prayer dashboard, settings, and Qur'an search are functional.

### What works now

| Area | Included |
| --- | --- |
| **Shared shell** | Desktop sidebar, mobile bottom navigation, active-page states, skip link, live year |
| **Dashboard** | Next prayer, live countdown, six-prayer rail, Hijri and Gregorian dates, qibla bearing, random Daily Ayah, explore links |
| **Prayer data** | AlAdhan API, location-aware times, timezone-safe countdown, localStorage cache, offline fallback, tomorrow's Fajr after Isha |
| **Qur'an** | 12 curated surah cards, search by name/number/meaning, Meccan/Medinan filter, `/` focus shortcut; live reader in Phase 2 below |
| **Hadith** | Phase 1 preview; live random-narration reader in Phase 2 below |
| **Tools** | Zakat, halal, and qibla shipped in Phase 3; see below |
| **Settings** | Location presets, geolocation, calculation method, Asr school, 12/24-hour time, theme, restore defaults |
| **Theming** | Seamless dark/light switch, CSS variables, localStorage persistence, no flash on load, cross-tab sync |
| **Accessibility** | Skip link, landmarks, focus styles, ARIA labels, WCAG AA contrast in both themes |

### Phase 1 boundaries

- The Tools page shipped as Phase 1 previews; the Phase 3 tools are below.
- Prayer times require a network connection on the first visit. After that, the last successful response is kept in `localStorage` and shown with an offline note if the API cannot be reached.
- **Offline shell.** `service-worker.js` caches HTML, CSS, JS, data, and fonts; `manifest.json` makes Rahmah installable. Live API responses are not cached.

---

## Phase 2 · Live Qur’an & Hadith

### Qur’an reader

- **Surah detail view.** `quran.html` cards link to `surah.html?surah=N`, a dedicated reader with a surah selector, previous/next pager, and deep links for any of the 114 chapters.
- **Arabic + translation.** Uthmani Arabic in Amiri with a full English translation. Verses are fetched from `https://api.quran.com/api/v4/verses/by_chapter/{chapter_number}?fields=text_uthmani&translations=131,20&language=en`.
- **Translation fallback.** Translation `131` (The Clear Quran · Dr. Mustafa Khattab) is used when present; otherwise it falls back to `20` (Saheeh International) and shows the actual translation name. Quran.com footnote markup is stripped.
- **Recitation.** Verse-by-verse audio from recitation `7` (Mishary Rashid Alafasy) resolves against `https://verses.quran.com/`. A fixed player bar offers play/pause, previous/next verse, progress, current verse, time, auto-advance, and close; per-verse play buttons highlight the active ayah. If audio cannot be reached, text reading still works.
- **Resilience.** Loading skeletons, error/retry state, request timeouts, HTML sanitization, and reduced-motion handling. The reader stacks at `1180px` and is fully responsive in dark and light themes.
- **Page modules.** `js/quran.js` drives the reader; `js/api.js` exposes `getQuranChapter`, `getQuranAudio`, and `getQuranChapters`.

### Hadith library

- **Live featured narration.** The featured card on `hadith.html` loads a random hadith and displays Arabic text, English translation, narrator, reference, chapter context, and recorded grading metadata. **Another narration** shuffles within the current collection; long narrations expand with **Read full narration**.
- **Six collections.** `js/hadith.js` fetches each collection’s `books.json` and renders live chapter/narration counts. Clicking a collection row opens a random narration from that book: **Sahih al-Bukhari**, **Sahih Muslim**, **Sunan Abi Dawud**, **Jami‘ at-Tirmidhi**, **Sunan an-Nasa’i**, **Sunan Ibn Majah**.
- **Authentic source.** Texts come from the free [Islamic Content API](https://github.com/BilalMohammedDev/islamic-content-api), base `https://raw.githubusercontent.com/BilalMohammedDev/islamic-content-api/json-islamic/api/`.
- **No full-file downloads.** `getRandomHadith()` reads each collection’s `data/{slug}/hadiths.json` with HTTP **Range** requests. It reads a 1.2 MB window, finds a complete narration object, and `JSON.parse`s it; the collection’s size is cached. The server must support partial `206` responses. Four random attempts are made before an error state appears.
- **Grading, not invented authenticity.** `grades` metadata (`grade`, `graded_by`) is shown when present; otherwise the card says **Grade not listed**. Narrator is extracted from the English opening where available and omitted when it cannot be identified. Reference is `{collection} {hadithNumber}`.
- **Resilience.** Loading spinners, error/retry states, accessible live regions, `aria-current` on the active collection, keyboard-operable rows, and per-collection failure handling.
- **Page module.** `js/hadith.js` drives the page; `js/api.js` exposes `getHadithCollections`, `getRandomHadith`, and `hadithCollections`, and sanitizes HTML to safe text paragraphs.

---

## Phase 3 · Tools & Dashboard

### Daily Ayah

- `js/app.js` calls `window.RahmahAPI.getRandomAyah()`.
- `getRandomAyah()` first uses `https://api.quran.com/api/v4/verses/random?language=en&words=true`, then reads the full Uthmani Arabic text and English translation for that verse from `verses/by_chapter`. Translation `131` is used when present, otherwise `20`.
- The Daily Ayah card renders Arabic, English, `Surah {name} {chapter}:{verse}` reference, translation source, loading spinner, error/retry, and a link to the surah reader.

### Zakat calculator

- Functional form on `tools.html`; `js/app.js` calculates on submit.
- Inputs: **Cash & savings (USD)**, **Investments (USD)**, **Gold (grams)**, **Silver (grams)**.
- **Phase 3 static values:** Nisab `$5,000.00 USD`, Zakat rate `2.5%`, gold `$60/gram`, silver `$0.75/gram`. Total assets = cash + investments + gold value + silver value.
- If total assets are strictly above Nisab, Zakat due = `total × 0.025`; otherwise `$0.00` and “Zakat is not obligatory.” Results are estimates — consult a scholar and current market prices for precise zakat.

### Halal scanner

- Clean barcode input + **Scan / Check** UI.
- Phase 3 simulation: `1.5s` loading spinner, then dummy `Product: Chocolate Bar` + `Status: Halal` result card. No live barcode database is wired up yet.

### Qibla compass

- Circular compass with a needle pointing to Qibla.
- Qibla bearing is calculated locally from saved location; Kaaba `21.4225, 39.8262`.
- If `window.DeviceOrientationEvent` is available, `deviceorientation` rotates the needle. `webkitCompassHeading` and `alpha` are supported; on iOS, a permission button calls `DeviceOrientationEvent.requestPermission`.
- Fallback message when device orientation isn’t available; the calculated Qibla bearing still works.

---

## Phase 4 · Dua & Dhikr + PWA

### Dua & Dhikr

- `dua.html` + `js/dua.js`.
- Static curated `data/duas.json`: morning adhkar, evening adhkar, daily du'a, and basic dhikr. No external API.
- Arabic, transliteration, English, reference.
- Category tabs: **Morning / Evening / Daily**.
- Small counter button per dua; counts saved in `localStorage` under `rahmah:dhikr-counts`.
- Navigation: `Dua & Dhikr` / `Dua` in sidebar and mobile bottom nav.

### PWA

- `manifest.json`: `Rahmah`, short name `Rahmah`, `theme_color` `#0B1315`, `background_color` `#0B1315`, standalone display, SVG icons `assets/icon-192.svg` / `assets/icon-512.svg`, and shortcuts.
- `<link rel="manifest" href="manifest.json">` on every page.
- `service-worker.js` registered by `js/app.js`. Caches app shell, CSS/JS, `data/duas.json`, and Google Fonts. Network-first navigation with offline cache fallback. Live prayer/Qur’an/Hadith API responses are not cached.
- `beforeinstallprompt` handling; non-intrusive **Install App** on Dashboard; `appinstalled`.
- iOS: `apple-mobile-web-app-*`, `apple-touch-icon`; mobile: `viewport-fit=cover`.

---

## Run locally

No install or build step is required.

```bash
# from the project root
python -m http.server 4173
```

Open [http://localhost:4173](http://localhost:4173).

A local server is recommended over opening the HTML files directly: it gives you a secure context for geolocation and avoids browser restrictions around network requests from `file://` pages. Any static server works — VS Code Live Server, `npx serve`, or similar.

The first load needs internet access for the Google Fonts files and the AlAdhan prayer-times request. The Qur’an reader and Hadith library need a network connection to fetch their texts, audio, and grading metadata.

---

## Project structure

```text
Rahmah/
├── index.html          # Dashboard: prayer hero, daily ayah, dates, qibla
├── quran.html          # Curated surah library with search and filter
├── surah.html          # Full surah reader: Arabic, translation, recitation
├── hadith.html         # Live random-narration reader + collection index
├── dua.html            # Morning/evening/daily adhkar + dhikr counter
├── tools.html          # Zakat calculator, simulated halal scanner, qibla compass
├── settings.html       # Location, calculation, time format, theme
├── manifest.json       # PWA: Rahmah, standalone, #0B1315, icons, shortcuts
├── service-worker.js   # Offline cache for app shell, data, fonts
├── css/
│   └── style.css       # Tokens, themes, layout, components, responsive rules
├── js/
│   ├── api.js          # Prayer + Qur’an + Hadith clients, cache, timeouts
│   ├── app.js          # Shell, navigation, theme, dashboard, settings, tools, PWA
│   ├── quran.js        # Surah reader, verse rendering, recitation player
│   ├── hadith.js       # Collection index, random narration, grading UI
│   └── dua.js          # Category tabs, adhkar rendering, persistent counters
├── data/
│   └── duas.json       # Static curated adhkar; no external API
├── assets/
│   ├── favicon.svg     # Copper eight-point star
│   ├── icon-192.svg    # PWA icon
│   └── icon-512.svg    # PWA icon
└── README.md
```

Everything is loaded with plain `<script defer>` tags. There is no package manager, bundler, transpiler, or server-side code.

---

## Prayer times

Times are fetched from the [AlAdhan API](https://aladhan.com/prayer-times-api):

```text
https://api.aladhan.com/v1/timings
  ?latitude=55.6761
  &longitude=12.5683
  &method=3
  &school=0
```

The default location is **Copenhagen, Denmark** (`55.6761, 12.5683`), using the **Muslim World League** method (`method=3`) and the standard Asr calculation (`school=0`). All of these are configurable in Settings.

A few implementation details:

- **Timezone-safe countdown.** API times are local wall-clock times. They are converted to real instants with `Intl.DateTimeFormat` before the countdown is calculated, so the timer remains correct across timezones and DST boundaries.
- **Next prayer excludes Sunrise.** Sunrise is shown in the rail as context, but the hero and countdown point to the next obligatory prayer.
- **After Isha**, the dashboard requests tomorrow's times and shows Fajr as the next prayer, with the rail labelled accordingly.
- **Caching.** Successful responses are stored under `rahmah:prayer-cache:*`. The cache key includes coordinates, method, school, and date. Up to 12 entries are retained.
- **Offline fallback.** If the API times out or fails and a saved response exists, Rahmah uses it and labels the dashboard as showing saved/offline times.
- **Hijri date.** Rendered with `Intl.DateTimeFormat` using the Umm al-Qura calendar, with a fallback to the tabular Islamic calendar.

The qibla bearing is calculated locally from the Kaaba's coordinates (`21.4225, 39.8262`) and the selected location; no API call is needed.

---

## Local storage

Rahmah keeps everything on the device. There are no accounts, cookies, analytics, or trackers.

| Key | Purpose |
| --- | --- |
| `rahmah:theme` | `dark` or `light` |
| `rahmah:settings` | City label, latitude, longitude, method, school, time format |
| `rahmah:prayer-cache:*` | Cached AlAdhan responses, pruned to 12 entries |
| `rahmah:dhikr-counts` | Per-dua dhikr counter totals |

The inline script in each page's `<head>` applies the stored theme before the stylesheet paints, preventing a flash of the wrong theme. Settings and theme changes sync across open tabs through the `storage` event.

---

## Design notes

- **Backgrounds:** `#0B1315` midnight teal (dark), `#F9F6F0` sand (light)
- **Accent:** soft copper/rose gold, tuned separately for each theme
- **Type:** Lora for headings, Inter for interface text, IBM Plex Mono for numbers and times, Amiri for Arabic
- **Geometry:** 1px borders, 4–6px radii, no glassmorphism, no glowing shadows, no purple/blue gradients
- **Motion:** short, restrained reveals and a single theme transition; reduced-motion preferences are respected
- **Texture:** a very low-opacity grain layer and geometric star motifs

The pages share one shell. Navigation is injected into `<aside data-sidebar>` and `<nav data-bottom-nav>` from a single `NAV_ITEMS` list, and the current page is identified by `<body data-page="...">`. This keeps every page consistent without duplicating markup.

---

## Accessibility

- Skip-to-content link on every page
- Semantic landmarks (`main`, `nav`, `header`, `footer`)
- Visible focus states and keyboard-operable controls
- `aria-current="page"` on the active navigation item; `aria-current="true"` on the active hadith collection
- `aria-pressed` on theme and time-format controls
- Live status regions for prayer loading, Qur’an/Hadith loading and errors, and toasts
- WCAG AA contrast verified in both dark and light themes (Lighthouse accessibility: 100)
- `/` focuses the Qur'an search field; `Escape` clears and blurs it

---

## Roadmap

- **Qur'an:** last-read position, verse search, transliteration, bookmarks, and additional reciters
- **Hadith:** searchable chapter readers, narrator notes, and chapter navigation
- **Tools:** live barcode database for halal checks, additional calculators, and planned helpers
- **Prayer:** monthly timetable, adhan notifications, and additional calculation conventions
- **Platform:** saved location profiles, optional update notifications, and finer offline controls
- **Quality:** automated checks for links, accessibility, and API failure states

---

## Credits

- Prayer times: [AlAdhan](https://aladhan.com) — a free, open prayer-times API
- Qur’an text, translation, and recitation: [Quran.com](https://quran.com); translation 131 (The Clear Quran · Dr. Mustafa Khattab), fallback 20 (Saheeh International); recitation by Mishary Rashid Alafasy
- Hadith: [Islamic Content API](https://github.com/BilalMohammedDev/islamic-content-api) — six canonical collections, served from GitHub with byte-range reads
- Fonts: Lora, Inter, IBM Plex Mono, and Amiri via [Google Fonts](https://fonts.google.com)
- Built with vanilla HTML, CSS, and JavaScript

© 2026 Rahmah. A quiet space for daily practice.
