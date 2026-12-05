# Rahmah

**[Live Demo](https://zaiim23.github.io/rahmah/)**

Rahmah is a multi-page Islamic practice web app with prayer times, Qur'an, hadith, dua, tools, and PWA offline support.

## Tech stack

- HTML5
- CSS3
- Vanilla JavaScript
- No framework, no build step, no backend

## Run locally

```bash
python -m http.server 4173
```

Open `http://localhost:4173`. Any local static server works. The first online load is needed to cache app files for offline use.

```bash
node --check js/api.js
node --check js/app.js
node --check js/quran.js
node --check js/hadith.js
node --check js/dua.js
node --check service-worker.js
```

## APIs Used

- **AlAdhan**: prayer times, `https://api.aladhan.com/v1`
- **Quran.com**: Qur'an text, translations, random verses, recitation, `https://api.quran.com/api/v4`; audio `https://verses.quran.com/`
- **Islamic Content API**: hadith collections, `https://raw.githubusercontent.com/BilalMohammedDev/islamic-content-api/json-islamic/api/`
- **BigDataCloud**: reverse geocoding, `https://api.bigdatacloud.net/data/reverse-geocode-client`
- **Open Food Facts**: halal scanner barcode lookup, `https://world.openfoodfacts.org/api/v3/product`
- **Open-Meteo**: city search autocomplete, `https://geocoding-api.open-meteo.com/v1/search`
