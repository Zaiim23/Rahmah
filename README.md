# Rahmah

Multi-page web app for daily Islamic practice: prayer times, Qur'an, hadith, dua and dhikr, and small utilities.

**[Live Demo](https://zaiim23.github.io/Rahmah/)**

## Tech stack

- HTML5
- CSS3
- Vanilla JavaScript (ES2020 syntax; no framework, no bundler, no build step, no backend)
- PWA manifest + service worker
- Plain `<script defer>` loading

## Run locally

No install or build step is required. From the project root:

```bash
python -m http.server 4173
```

Open `http://localhost:4173`.

A local server is recommended over `file://`. Service workers require a secure context; `localhost` works. PWA installation requires HTTPS in production. The first online load is needed to cache the app shell. Live API calls require network access; cached pages and static content can work offline after caching.

## Project structure

```text
Rahmah/
  index.html            Dashboard
  quran.html            Surah library
  surah.html            Surah reader
  hadith.html           Hadith collections
  dua.html              Dua and dhikr
  tools.html            Zakat, halal, qibla
  settings.html         Preferences
  manifest.json         PWA manifest
  service-worker.js     Offline cache
  css/style.css         Design system and responsive rules
  js/api.js             API clients
  js/app.js             Shell, dashboard, tools, PWA
  js/quran.js           Qur'an reader
  js/hadith.js          Hadith UI
  js/dua.js             Dua page
  data/duas.json        Static adhkar
  assets/               Favicon and PWA icons
```

## Features

- **Dashboard:** prayer times, countdown, prayer rail, Hijri/Gregorian dates, qibla, random Daily Ayah, install prompt.
- **Qur'an:** `surah.html?surah=N`, 114-chapter API, Uthmani Arabic, translation fallback, verse recitation, previous/next.
- **Hadith:** six collections, live `books.json` counts, random narration, Arabic, English, narrator, reference, grading metadata. HTTP Range reads; no full-file download.
- **Dua & Dhikr:** static `data/duas.json`, Morning/Evening/Daily tabs, Arabic, transliteration, English, reference, local counter.
- **Zakat:** cash, investments, gold grams, silver grams; static Nisab and rates below.
- **Halal scanner:** Open Food Facts barcode lookup, full ingredients, additives, labels, halal verdict; local E-number list.
- **Qibla compass:** local Kaaba bearing; optional `deviceorientation`.
- **Settings:** location, calculation method, Asr school, time format, theme, reset.
- **PWA:** offline shell, cached fonts/assets/data, `beforeinstallprompt`, `appinstalled`, iOS meta tags, icons.

## Zakat calculation

Form:

- Cash & savings (USD)
- Investments (USD)
- Gold (grams)
- Silver (grams)

Static values:

- Nisab: `$5,000.00 USD`
- Zakat rate: `2.5%`
- Gold: `$60/gram`
- Silver: `$0.75/gram`

Total = cash + investments + gold value + silver value. If total > Nisab, due = `total * 0.025`; otherwise due = `$0.00`. Estimates only; consult a scholar and current market prices for precise zakat.

## Halal scanner

- Barcode lookup uses Open Food Facts `GET https://world.openfoodfacts.org/api/v3/product/{barcode}.json`.
- `js/api.js` `fetchProductByBarcode(barcode)`; fields `product_name,ingredients_text,additives_tags,ingredients_analysis_tags,labels`.
- Sends `User-Agent: RahmahApp/1.0 (contact@example.com)`. Browsers may suppress forbidden `User-Agent` on cross-origin requests; Open Food Facts supports CORS. Request timeout and network errors are handled.
- Product name, full `ingredients_text`, `additives_tags`, `labels`, barcode, source shown.
- Verdict uses `ingredients_analysis_tags`: `en:non-halal` => `Haram`; `en:maybe-halal` => `Mushbooh (Doubtful)`; `en:halal` => `Halal`; no reliable tag => `Mushbooh (Doubtful)`.
- `en:non-halal` takes precedence over `en:maybe-halal`; `en:halal` requires no `en:non-halal` or `en:maybe-halal`.
- Product not found / HTTP error / empty response shows retry.
- General guide, not certification. Verify ingredients and sourcing with manufacturer.
- Local E-number lookup uses `data/e-numbers.json`; general guide.

## Qibla

Kaaba coordinates: `21.4225, 39.8262`. Bearing is calculated locally from saved location. No prayer-time API call is needed for qibla.

Optional `window.addEventListener("deviceorientation", ...)`. `webkitCompassHeading` and `alpha` are supported. On iOS, `DeviceOrientationEvent.requestPermission()` is called from a user gesture. Fallback message is shown when device orientation is unavailable.

## PWA

- `manifest.json`: `name` `Rahmah`, `short_name` `Rahmah`, `theme_color` `#0B1315`, `background_color` `#0B1315`, `display` `standalone`, `start_url` `./index.html`, `scope` `./`, SVG icons, shortcuts.
- `<link rel="manifest" href="manifest.json">` on every page.
- `service-worker.js` registered by `js/app.js`.
- Cache name: `rahmah-pwa-v20`.
- Cached: app shell, HTML, CSS, JS, `data/duas.json`, `data/e-numbers.json`, icons, Google Fonts.
- Not cached: prayer, Qur'an, hadith, audio, external API responses.
- Navigation: network-first, offline cache fallback.
- `Install App`: `beforeinstallprompt`, `event.preventDefault()`, `event.prompt()`, `appinstalled`; hidden in standalone mode.
- iOS: `apple-mobile-web-app-capable`, `apple-mobile-web-app-status-bar-style`, `apple-mobile-web-app-title`, `apple-touch-icon`.
- Mobile: `viewport-fit=cover`, `theme-color`, `mobile-web-app-capable`.
- All HTML pages include `<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">`.

## APIs Used

- **AlAdhan** - prayer times, `https://api.aladhan.com/v1`
- **Quran.com API** - Qur'an text, translations, random verses, recitation, `https://api.quran.com/api/v4`; audio `https://verses.quran.com/`
- **Islamic Content API** - hadith collections, `https://raw.githubusercontent.com/BilalMohammedDev/islamic-content-api/json-islamic/api/`
- **BigDataCloud** - reverse geocoding, `https://api.bigdatacloud.net/data/reverse-geocode-client`
- **Open Food Facts** - halal scanner barcode lookup, `https://world.openfoodfacts.org/api/v3/product`
- **Open-Meteo** - city search autocomplete, `https://geocoding-api.open-meteo.com/v1/search`

## Data sources

- Prayer times: `https://api.aladhan.com/v1`
- Qur'an: `https://api.quran.com/api/v4`
- Qur'an translation 131, fallback 20; requested `translations=131,20`.
- Qur'an recitation 7; audio `https://verses.quran.com/`.
- Hadith: `https://raw.githubusercontent.com/BilalMohammedDev/islamic-content-api/json-islamic/api/`
- Hadith collections: `bukhari`, `muslim`, `abudawud`, `tirmidhi`, `nasai`, `ibnmajah`.
- Hadith `data/{slug}/books.json`, `data/{slug}/hadiths.json`; `grades` (`grade`, `graded_by`).
- Daily Ayah: `https://api.quran.com/api/v4/verses/random?language=en&words=true`, then `verses/by_chapter`.
- Adhkar: `data/duas.json`.
- Fonts: Google Fonts; families Lora, Inter, IBM Plex Mono, Amiri.
- Favicon/icons: local SVG.

## Local storage

No accounts, cookies, analytics, or trackers.

- `rahmah:theme`: `dark` or `light`
- `rahmah:settings`: city, latitude, longitude, method, school, time format
- `rahmah:prayer-cache:*`: cached AlAdhan responses, pruned to 12
- `rahmah:dhikr-counts`: per-dua counters

Theme is applied before stylesheet paint. Storage events sync settings across tabs. Service worker caches are separate from localStorage.

## Accessibility

Semantic landmarks, skip link, keyboard-operable controls, visible focus, ARIA labels, live regions, `aria-current`, `aria-busy`, `aria-expanded`, `role="tablist"`, `role="alert"`, `role="status"`. Reduced-motion preferences respected. Contrast checked in dark/light themes.

## Design

- Backgrounds: `#0B1315` dark, `#F9F6F0` light
- Accent: copper/rose gold `#C08B5C` dark, `#945D30` light
- Type: Lora, Inter, IBM Plex Mono, Amiri
- Geometry: 1px borders, 4-6px radii
- No glassmorphism, no purple/blue gradients

## Checks

```bash
node --check js/api.js
node --check js/app.js
node --check js/quran.js
node --check js/hadith.js
node --check js/dua.js
node --check service-worker.js
```

`git diff --check` for whitespace. `git status --short` for clean tree.
