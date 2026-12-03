/* ==========================================================================
   Rahmah - API layer
   Prayer times: AlAdhan (https://aladhan.com)
   Qur’an: Quran.com (https://quran.com)
   Hadith: Islamic Content API
   (https://github.com/BilalMohammedDev/islamic-content-api)
   ========================================================================== */

window.RahmahAPI = (function () {
  "use strict";

  const PRAYER_BASE_URL = "https://api.aladhan.com/v1";
  const QURAN_BASE_URL = "https://api.quran.com/api/v4";
  const QURAN_AUDIO_BASE = "https://verses.quran.com/";
  const HADITH_BASE_URL =
    "https://raw.githubusercontent.com/BilalMohammedDev/islamic-content-api/json-islamic/api/";
  const OFF_BASE_URL = "https://world.openfoodfacts.org";
  const OFF_USER_AGENT = "RahmahApp/1.0 (contact@example.com)";

  const CACHE_PREFIX = "rahmah:prayer-cache:";
  const REQUEST_TIMEOUT = 15000;
  const HADITH_CHUNK_SIZE = 1200000;
  const HADITH_ATTEMPTS = 4;
  const QURAN_TRANSLATIONS = [131, 20];

  const TRANSLATION_NAMES = {
    131: "The Clear Quran · Dr. Mustafa Khattab",
    20: "Saheeh International",
    85: "M. A. S. Abdel Haleem",
    19: "M. Pickthall",
    22: "A. Yusuf Ali"
  };

  const HADITH_COLLECTIONS = [
    {
      slug: "bukhari",
      name: "Sahih al-Bukhari",
      arabic: "صحيح البخاري",
      author: "Imam Muhammad ibn Isma‘il al-Bukhari",
      tag: "Sahih",
      note: "The most rigorously authenticated collection after the Qur’an."
    },
    {
      slug: "muslim",
      name: "Sahih Muslim",
      arabic: "صحيح مسلم",
      author: "Imam Muslim ibn al-Hajjaj",
      tag: "Sahih",
      note: "A companion to Bukhari, arranged by theme with precise chains."
    },
    {
      slug: "abudawud",
      name: "Sunan Abi Dawud",
      arabic: "سنن أبي داود",
      author: "Imam Abu Dawud al-Sijistani",
      tag: "Sunan",
      note: "A foundational collection of legal and everyday narrations."
    },
    {
      slug: "tirmidhi",
      name: "Jami‘ at-Tirmidhi",
      arabic: "جامع الترمذي",
      author: "Imam Muhammad ibn ‘Isa at-Tirmidhi",
      tag: "Sunan",
      note: "Noted for its careful discussion of narrators and grading."
    },
    {
      slug: "nasai",
      name: "Sunan an-Nasa’i",
      arabic: "سنن النسائي",
      author: "Imam Ahmad ibn Shu‘ayb an-Nasa’i",
      tag: "Sunan",
      note: "Prized for its stringent standards in narrating hadith."
    },
    {
      slug: "ibnmajah",
      name: "Sunan Ibn Majah",
      arabic: "سنن ابن ماجه",
      author: "Imam Muhammad ibn Yazid Ibn Majah",
      tag: "Sunan",
      note: "The sixth of the canonical Sunni collections."
    }
  ];

  const hadithFileSizes = {};
  let quranChaptersCache = null;

  /* ---------- Shared helpers ---------- */
  function pad(value) {
    return String(value).padStart(2, "0");
  }

  function readCache(key) {
    try {
      const raw = localStorage.getItem(key);
      if (!raw) {
        return null;
      }
      const parsed = JSON.parse(raw);
      if (!parsed || !parsed.data || !parsed.data.timings) {
        return null;
      }
      return parsed;
    } catch (error) {
      return null;
    }
  }

  function writeCache(key, data) {
    try {
      localStorage.setItem(
        key,
        JSON.stringify({
          savedAt: Date.now(),
          data: data
        })
      );
      pruneCache();
    } catch (error) {}
  }

  function pruneCache() {
    try {
      const keys = [];
      for (let index = 0; index < localStorage.length; index += 1) {
        const key = localStorage.key(index);
        if (key && key.indexOf(CACHE_PREFIX) === 0) {
          keys.push(key);
        }
      }

      if (keys.length <= 12) {
        return;
      }

      keys
        .map(function (key) {
          const cached = readCache(key);
          return { key: key, savedAt: cached ? cached.savedAt : 0 };
        })
        .sort(function (a, b) {
          return a.savedAt - b.savedAt;
        })
        .slice(0, keys.length - 12)
        .forEach(function (entry) {
          localStorage.removeItem(entry.key);
        });
    } catch (error) {}
  }

  function cacheKey(options) {
    return (
      CACHE_PREFIX +
      [
        Number(options.latitude).toFixed(4),
        Number(options.longitude).toFixed(4),
        String(options.method),
        String(options.school),
        options.date || "auto"
      ].join(":")
    );
  }

  function isCurrentForLocation(data) {
    if (!data || !data.date || !data.date.gregorian || !data.date.gregorian.date) {
      return false;
    }

    const timeZone = data.meta && data.meta.timezone;
    if (!timeZone) {
      return false;
    }

    try {
      const parts = {};
      new Intl.DateTimeFormat("en-GB", {
        timeZone: timeZone,
        day: "2-digit",
        month: "2-digit",
        year: "numeric"
      })
        .formatToParts(new Date())
        .forEach(function (part) {
          if (part.type !== "literal") {
            parts[part.type] = part.value;
          }
        });

      const today = parts.day + "-" + parts.month + "-" + parts.year;
      return today === data.date.gregorian.date;
    } catch (error) {
      return false;
    }
  }

  function buildPrayerUrl(options) {
    const path = options.date
      ? "/timings/" + encodeURIComponent(options.date)
      : "/timings";

    const params = new URLSearchParams({
      latitude: String(options.latitude),
      longitude: String(options.longitude),
      method: String(options.method),
      school: String(options.school)
    });

    return PRAYER_BASE_URL + path + "?" + params.toString();
  }

  function withTimeout(task, timeoutMs, label) {
    const controller = new AbortController();
    const duration = timeoutMs || REQUEST_TIMEOUT;
    const timer = window.setTimeout(function () {
      controller.abort();
    }, duration);

    return task(controller.signal)
      .catch(function (error) {
        if (error && error.name === "AbortError") {
          throw new Error((label || "The service") + " took too long to respond.");
        }
        throw error;
      })
      .finally(function () {
        window.clearTimeout(timer);
      });
  }

  async function fetchJSON(url, options) {
    const opts = options || {};

    return withTimeout(
      async function (signal) {
        const response = await fetch(url, {
          method: opts.method || "GET",
          headers: Object.assign({ Accept: "application/json" }, opts.headers || {}),
          signal: signal
        });

        if (!response.ok) {
          throw new Error(
            (opts.label || "The service") +
              " responded with status " +
              response.status +
              "."
          );
        }

        return response.json();
      },
      opts.timeout,
      opts.label
    );
  }

  async function fetchHead(url, options) {
    const opts = options || {};

    return withTimeout(
      async function (signal) {
        const response = await fetch(url, {
          method: "HEAD",
          headers: { Accept: "application/json" },
          signal: signal
        });

        if (!response.ok) {
          throw new Error(
            (opts.label || "The service") +
              " responded with status " +
              response.status +
              "."
          );
        }

        return {
          size: Number(response.headers.get("content-length")) || 0
        };
      },
      opts.timeout,
      opts.label
    );
  }

  async function fetchRange(url, start, end, options) {
    const opts = options || {};

    return withTimeout(
      async function (signal) {
        const response = await fetch(url, {
          method: "GET",
          headers: {
            Accept: "application/json",
            Range: "bytes=" + start + "-" + end
          },
          signal: signal
        });

        if (response.status !== 206) {
          if (response.body && typeof response.body.cancel === "function") {
            response.body.cancel().catch(function () {
              /* The body is intentionally discarded. */
            });
          }
          throw new Error("The hadith collection did not support a partial read.");
        }

        return response.text();
      },
      opts.timeout,
      opts.label
    );
  }

  /* ---------- Prayer times ---------- */
  async function requestPrayerTimes(url) {
    const payload = await fetchJSON(url, { label: "The prayer service" });

    if (!payload || payload.code !== 200 || !payload.data || !payload.data.timings) {
      throw new Error("The prayer service returned an unexpected response.");
    }

    return payload.data;
  }

  /**
   * Fetch prayer times for a location.
   *
   * @param {Object} options
   * @param {number} options.latitude
   * @param {number} options.longitude
   * @param {number} [options.method=3]
   * @param {number} [options.school=0]
   * @param {string} [options.date] DD-MM-YYYY. Omit for the location's current day.
   * @returns {Promise<{data: Object, fromCache: boolean, stale: boolean, cachedAt: number|null}>}
   */
  async function getTimings(options) {
    const latitude = Number(options.latitude);
    const longitude = Number(options.longitude);
    const method = Number(options.method) || 3;
    const school = Number(options.school) || 0;
    const date = options.date || "";

    if (!Number.isFinite(latitude) || !Number.isFinite(longitude)) {
      throw new Error("A valid latitude and longitude are required.");
    }

    const normalized = {
      latitude: latitude,
      longitude: longitude,
      method: method,
      school: school,
      date: date
    };

    const key = cacheKey(normalized);
    const cached = readCache(key);
    const canUseCachedToday = cached && !date && isCurrentForLocation(cached.data);

    if (canUseCachedToday) {
      return {
        data: cached.data,
        fromCache: true,
        stale: false,
        cachedAt: cached.savedAt
      };
    }

    try {
      const data = await requestPrayerTimes(buildPrayerUrl(normalized));
      writeCache(key, data);

      /* Also keep a day-specific copy so tomorrow's Fajr is available offline. */
      const actualDate = data.date && data.date.gregorian && data.date.gregorian.date;
      if (!date && actualDate) {
        writeCache(
          cacheKey({
            latitude: latitude,
            longitude: longitude,
            method: method,
            school: school,
            date: actualDate
          }),
          data
        );
      }

      return {
        data: data,
        fromCache: false,
        stale: false,
        cachedAt: Date.now()
      };
    } catch (error) {
      if (cached) {
        return {
          data: cached.data,
          fromCache: true,
          stale: true,
          cachedAt: cached.savedAt
        };
      }
      throw error;
    }
  }

  /* ---------- Qur’an ---------- */
  function normalizeTranslationText(html) {
    const template = document.createElement("template");
    template.innerHTML = String(html || "");
    template.content.querySelectorAll("sup").forEach(function (node) {
      node.remove();
    });
    return template.content.textContent.replace(/\s+/g, " ").trim();
  }

  function pickTranslation(translations, preferredId) {
    const list = Array.isArray(translations) ? translations : [];
    if (!list.length) {
      return null;
    }
    const preferred = list.find(function (entry) {
      return Number(entry.resource_id) === Number(preferredId);
    });
    return preferred || list[0];
  }

  function pickTranslationId(verses) {
    for (let index = 0; index < QURAN_TRANSLATIONS.length; index += 1) {
      const id = QURAN_TRANSLATIONS[index];
      const found = verses.some(function (verse) {
        return (
          Array.isArray(verse.translations) &&
          verse.translations.some(function (translation) {
            return Number(translation.resource_id) === id;
          })
        );
      });
      if (found) {
        return id;
      }
    }

    const first = verses.find(function (verse) {
      return Array.isArray(verse.translations) && verse.translations.length;
    });
    return first ? Number(first.translations[0].resource_id) : 0;
  }

  /**
   * Fetch a surah with its Uthmani text, English translation and metadata.
   *
   * @param {number|string} chapterNumber 1-114
   * @returns {Promise<{chapter: Object, verses: Array, translationId: number, translationName: string}>}
   */
  async function getQuranChapter(chapterNumber) {
    const number = Number(chapterNumber);

    if (!Number.isInteger(number) || number < 1 || number > 114) {
      throw new Error("A surah number between 1 and 114 is required.");
    }

    const chapterUrl = QURAN_BASE_URL + "/chapters/" + number + "?language=en";
    const versesUrl =
      QURAN_BASE_URL +
      "/verses/by_chapter/" +
      number +
      "?fields=text_uthmani&translations=" +
      QURAN_TRANSLATIONS.join(",") +
      "&language=en&per_page=300";

    const results = await Promise.all([
      fetchJSON(chapterUrl, { label: "The Qur’an service" }),
      fetchJSON(versesUrl, { label: "The Qur’an service" })
    ]);

    const chapter = results[0] && results[0].chapter;
    const verses = results[1] && results[1].verses;

    if (!chapter || !Array.isArray(verses) || !verses.length) {
      throw new Error("The Qur’an service returned an unexpected response.");
    }

    const translationId = pickTranslationId(verses);
    const translationName = TRANSLATION_NAMES[translationId] || "English translation";

    const normalizedVerses = verses.map(function (verse) {
      const translation = pickTranslation(verse.translations, translationId);
      return {
        number: verse.verse_number,
        key: verse.verse_key,
        arabic: String(verse.text_uthmani || "").trim(),
        translation: normalizeTranslationText(translation ? translation.text : ""),
        page: verse.page_number,
        juz: verse.juz_number
      };
    });

    return {
      chapter: chapter,
      verses: normalizedVerses,
      translationId: translationId,
      translationName: translationName
    };
  }

  /**
   * Fetch a random verse for the Daily Ayah card. The random endpoint chooses
   * the verse; the full Uthmani text and English translation are read from the
   * chapter so every field is present. Required random source:
   * /verses/random?language=en&words=true
   *
   * @returns {Promise<Object>}
   */
  async function getRandomAyah() {
    const payload = await fetchJSON(
      QURAN_BASE_URL + "/verses/random?language=en&words=true",
      { label: "The Qur’an service" }
    );

    const verse = payload && payload.verse ? payload.verse : payload;
    if (!verse || !verse.verse_key) {
      throw new Error("The Qur’an service returned an unexpected verse.");
    }

    const verseKey = String(verse.verse_key);
    const keyParts = verseKey.split(":");
    const chapterNumber = Number(keyParts[0]);
    const verseNumber = Number(keyParts[1]);

    if (
      !Number.isInteger(chapterNumber) ||
      !Number.isInteger(verseNumber) ||
      chapterNumber < 1 ||
      chapterNumber > 114
    ) {
      throw new Error("The Qur’an service returned an invalid verse reference.");
    }

    const full = await getQuranChapter(chapterNumber);
    const match =
      full.verses.find(function (candidate) {
        return candidate.key === verseKey;
      }) ||
      full.verses.find(function (candidate) {
        return Number(candidate.number) === verseNumber;
      });

    if (!match || !match.arabic) {
      throw new Error("The verse text could not be read.");
    }

    const chapterName = full.chapter.name_simple || "Surah " + chapterNumber;

    return {
      arabic: match.arabic,
      english: match.translation || "Translation unavailable for this verse.",
      reference: "Surah " + chapterName + " " + verseKey,
      verseKey: verseKey,
      chapterNumber: chapterNumber,
      verseNumber: verseNumber,
      chapterName: chapterName,
      translationName: full.translationName,
      words: Array.isArray(verse.words) ? verse.words : []
    };
  }

  /**
   * Fetch the verse-by-verse recitation for a surah.
   *
   * @param {number|string} chapterNumber 1-114
   * @returns {Promise<Array<{verseKey: string, url: string}>>}
   */
  async function getQuranAudio(chapterNumber) {
    const number = Number(chapterNumber);

    if (!Number.isInteger(number) || number < 1 || number > 114) {
      throw new Error("A surah number between 1 and 114 is required.");
    }

    const payload = await fetchJSON(
      QURAN_BASE_URL + "/recitations/7/by_chapter/" + number + "?per_page=300",
      { label: "The recitation service" }
    );

    const files = payload && payload.audio_files;
    if (!Array.isArray(files) || !files.length) {
      throw new Error("The recitation service returned an unexpected response.");
    }

    return files.map(function (file) {
      const path = String(file.url || "");
      let url = QURAN_AUDIO_BASE + path.replace(/^\/+/, "");

      if (/^https:\/\//i.test(path)) {
        url = path;
      } else if (/^http:\/\//i.test(path)) {
        url = path.replace(/^http:/i, "https:");
      }

      return {
        verseKey: file.verse_key,
        url: url
      };
    });
  }

  /**
   * Fetch the complete chapter index for the surah picker and pager.
   *
   * @returns {Promise<Array>}
   */
  async function fetchAllSurahs() {
    const payload = await fetchJSON(QURAN_BASE_URL + "/chapters?language=en", {
      label: "The Qur’an service"
    });

    const chapters = payload && payload.chapters;
    if (!Array.isArray(chapters) || !chapters.length) {
      throw new Error("The Qur’an service returned an unexpected response.");
    }

    return chapters;
  }

  async function getQuranChapters() {
    if (quranChaptersCache) {
      return quranChaptersCache;
    }

    const chapters = await fetchAllSurahs();
    quranChaptersCache = chapters;
    return chapters;
  }

  /* ---------- Reverse geocoding ---------- */
  async function reverseGeocode(latitude, longitude) {
    const lat = Number(latitude);
    const lon = Number(longitude);

    if (!Number.isFinite(lat) || !Number.isFinite(lon)) {
      throw new Error("Valid coordinates are required.");
    }

    const params = new URLSearchParams({
      latitude: String(lat),
      longitude: String(lon),
      localityLanguage: "en"
    });
    const data = await fetchJSON(
      "https://api.bigdatacloud.net/data/reverse-geocode-client?" + params.toString(),
      { label: "BigDataCloud" }
    );

    if (!data || typeof data !== "object") {
      throw new Error("BigDataCloud returned an unexpected response.");
    }

    const city = String(
      data.city || data.locality || data.principalSubdivision || ""
    ).trim();
    const country = String(
      data.countryName || data.country || data.countryCode || ""
    ).trim();
    const label = [city, country].filter(Boolean).join(", ");

    if (!label) {
      throw new Error("BigDataCloud did not return a city or country.");
    }

    return { city: city || country, country: country, label: label };
  }

  /* ---------- City geocoding ---------- */
  async function fetchCitySuggestions(query) {
    const trimmed = String(query || "").trim();
    if (trimmed.length < 2) {
      return [];
    }

    const params = new URLSearchParams({
      name: trimmed,
      count: "5",
      language: "en",
      format: "json"
    });
    const payload = await fetchJSON(
      "https://geocoding-api.open-meteo.com/v1/search?" + params.toString(),
      { label: "Open-Meteo geocoding" }
    );

    return Array.isArray(payload.results) ? payload.results : [];
  }

  /* ---------- Product lookup ---------- */
  /**
   * Fetch a product from Open Food Facts. Browsers may suppress User-Agent on
   * cross-origin requests, but we still set it for environments that allow it.
   */
  async function fetchProductByBarcode(barcode) {
    const cleanBarcode = String(barcode || "").trim();
    if (!cleanBarcode) {
      throw new Error("A barcode is required.");
    }

    const fields = "product_name,ingredients_text,additives_tags,ingredients_analysis_tags,labels";
    const url =
      OFF_BASE_URL +
      "/api/v3/product/" +
      encodeURIComponent(cleanBarcode) +
      ".json?fields=" +
      fields;

    return fetchJSON(url, {
      label: "Open Food Facts",
      headers: { "User-Agent": OFF_USER_AGENT }
    });
  }

  /* ---------- Hadith ---------- */
  function htmlToParagraphs(html) {
    const source = String(html || "");
    if (!source) {
      return [];
    }

    const doc = new DOMParser().parseFromString(source, "text/html");
    doc.body
      .querySelectorAll("script, style, iframe, object, embed")
      .forEach(function (node) {
        node.remove();
      });

    const blocks = Array.from(doc.body.children);
    const nodes = blocks.length ? blocks : [doc.body];

    return nodes
      .map(function (node) {
        return node.textContent.replace(/\s+/g, " ").trim();
      })
      .filter(Boolean);
  }

  function cleanNarrator(value) {
    return String(value || "")
      .replace(/^narrated\s+/i, "")
      .replace(/^it (?:was|is) narrated\s+(?:that|from|on the authority of)\s+/i, "")
      .replace(/\s+that$/i, "")
      .replace(/\s*[:,]\s*$/, "")
      .replace(/\s+/g, " ")
      .trim();
  }

  function splitNarrator(paragraphs) {
    if (!paragraphs.length) {
      return { narrator: "", body: [] };
    }

    const first = paragraphs[0];
    const narrated = /^Narrated\s+([^:]{2,80}?):\s*/i.exec(first);

    if (narrated) {
      return {
        narrator: cleanNarrator(narrated[1]),
        body: [first.slice(narrated[0].length).trim()]
          .concat(paragraphs.slice(1))
          .filter(Boolean)
      };
    }

    const itWas =
      /^It (?:was|is) narrated\s+(?:that|from|on the authority of)\s+(.+?)(?:\s+(?:said|reported|narrated|that)\b|[:,])/i.exec(
        first
      );

    if (itWas) {
      const narrator = cleanNarrator(itWas[1]);
      return {
        narrator: /^(the prophet|the messenger)/i.test(narrator)
          ? "The Prophet Muhammad ﷺ"
          : narrator,
        body: paragraphs.slice()
      };
    }

    if (/^(the prophet|the messenger|allah['’]s messenger|the apostle)/i.test(first)) {
      return {
        narrator: "The Prophet Muhammad ﷺ",
        body: paragraphs.slice()
      };
    }

    const said = /^(.{2,70}?)\s+(?:said|reported|narrated)\b/i.exec(first);

    if (
      said &&
      !/^(it|that|this|he|she|they|we|a man|a woman)\b/i.test(said[1].trim())
    ) {
      return {
        narrator: cleanNarrator(said[1]),
        body: paragraphs.slice()
      };
    }

    return {
      narrator: "",
      body: paragraphs.slice()
    };
  }

  function findObjectEnd(text, start) {
    let depth = 0;
    let inString = false;
    let escaped = false;

    for (let index = start; index < text.length; index += 1) {
      const character = text[index];

      if (inString) {
        if (escaped) {
          escaped = false;
        } else if (character === "\\") {
          escaped = true;
        } else if (character === '"') {
          inString = false;
        }
      } else if (character === '"') {
        inString = true;
      } else if (character === "{") {
        depth += 1;
      } else if (character === "}") {
        depth -= 1;
        if (depth === 0) {
          return index + 1;
        }
      }
    }

    return -1;
  }

  function extractHadithObject(text, slug) {
    const marker = '"collection"';
    let index = text.indexOf(marker);

    while (index !== -1) {
      const start = text.lastIndexOf("{", index);

      if (start !== -1) {
        const end = findObjectEnd(text, start);

        if (end !== -1) {
          try {
            const parsed = JSON.parse(text.slice(start, end));
            if (
              parsed &&
              parsed.collection === slug &&
              Array.isArray(parsed.hadith)
            ) {
              return parsed;
            }
          } catch (error) {
            /* A partial object: try the next marker in the chunk. */
          }
        }
      }

      index = text.indexOf(marker, index + marker.length);
    }

    return null;
  }

  function normalizeHadith(raw, collection) {
    const entries = Array.isArray(raw.hadith) ? raw.hadith : [];
    const englishEntry =
      entries.find(function (entry) {
        return entry && entry.lang === "en";
      }) || {};
    const arabicEntry =
      entries.find(function (entry) {
        return entry && entry.lang === "ar";
      }) || {};

    const englishParagraphs = htmlToParagraphs(englishEntry.body);
    const narrator = splitNarrator(englishParagraphs);
    const arabicParagraphs = htmlToParagraphs(arabicEntry.body);

    const grades = Array.isArray(englishEntry.grades)
      ? englishEntry.grades.filter(function (grade) {
          return grade && grade.grade;
        })
      : [];
    const grade = grades[0] || null;

    return {
      collection: collection.name,
      collectionArabic: collection.arabic,
      collectionSlug: collection.slug,
      bookNumber: String(raw.bookNumber || ""),
      hadithNumber: String(raw.hadithNumber || ""),
      chapterTitle: String(englishEntry.chapterTitle || "").trim(),
      narrator: narrator.narrator,
      english: narrator.body,
      arabic: arabicParagraphs,
      grade: grade
        ? {
            grade: String(grade.grade).trim(),
            scholar: grade.graded_by ? String(grade.graded_by).trim() : ""
          }
        : null
    };
  }

  /**
   * Read the six collection indexes and return live chapter/narration counts.
   *
   * @returns {Promise<Array>}
   */
  async function getHadithCollections() {
    return Promise.all(
      HADITH_COLLECTIONS.map(async function (collection) {
        try {
          const books = await fetchJSON(
            HADITH_BASE_URL + "data/" + collection.slug + "/books.json",
            { label: "The hadith index" }
          );

          if (!Array.isArray(books) || !books.length) {
            throw new Error("The hadith index returned an unexpected response.");
          }

          const narrations = books.reduce(function (total, book) {
            return total + (Number(book.numberOfHadith) || 0);
          }, 0);

          return Object.assign({}, collection, {
            chapters: books.length,
            narrations: narrations,
            available: true
          });
        } catch (error) {
          return Object.assign({}, collection, {
            chapters: null,
            narrations: null,
            available: false,
            error: error.message
          });
        }
      })
    );
  }

  /**
   * Pick a random narration from a collection without downloading the full file.
   * The collection JSON files support byte ranges; we read a 1.2 MB window and
   * parse the first complete narration object inside it.
   *
   * @param {string} slug
   * @returns {Promise<Object>}
   */
  async function getRandomHadith(slug) {
    const collection = HADITH_COLLECTIONS.find(function (entry) {
      return entry.slug === slug;
    });

    if (!collection) {
      throw new Error("That collection is not available.");
    }

    const fileUrl =
      HADITH_BASE_URL + "data/" + collection.slug + "/hadiths.json";
    let size = hadithFileSizes[collection.slug];

    if (!size) {
      const head = await fetchHead(fileUrl, { label: "The hadith collection" });
      size = head.size;

      if (!size) {
        throw new Error("The hadith collection did not report its size.");
      }

      hadithFileSizes[collection.slug] = size;
    }

    for (let attempt = 0; attempt < HADITH_ATTEMPTS; attempt += 1) {
      const maxStart = Math.max(0, size - HADITH_CHUNK_SIZE);
      const start = Math.floor(Math.random() * (maxStart + 1));
      const end = Math.min(size - 1, start + HADITH_CHUNK_SIZE - 1);
      const text = await fetchRange(fileUrl, start, end, {
        label: "The hadith collection"
      });
      const raw = extractHadithObject(text, collection.slug);

      if (raw) {
        return normalizeHadith(raw, collection);
      }
    }

    throw new Error(
      "A narration could not be read from this collection. Please try again."
    );
  }

  return {
    getTimings: getTimings,
    getQuranChapter: getQuranChapter,
    getRandomAyah: getRandomAyah,
    getQuranAudio: getQuranAudio,
    fetchProductByBarcode: fetchProductByBarcode,
    fetchCitySuggestions: fetchCitySuggestions,
    reverseGeocode: reverseGeocode,
    getQuranChapters: getQuranChapters,
    fetchAllSurahs: fetchAllSurahs,
    getHadithCollections: getHadithCollections,
    getRandomHadith: getRandomHadith,
    hadithCollections: HADITH_COLLECTIONS
  };
})();
