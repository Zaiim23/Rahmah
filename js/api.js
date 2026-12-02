/* ==========================================================================
   Rahmah — API layer
   Prayer times are provided by the AlAdhan API (https://aladhan.com).
   ========================================================================== */

window.RahmahAPI = (function () {
  "use strict";

  const BASE_URL = "https://api.aladhan.com/v1";
  const CACHE_PREFIX = "rahmah:prayer-cache:";
  const REQUEST_TIMEOUT = 12000;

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
    } catch (error) {
      /* Storage can be full or disabled. Prayer times still work for this visit. */
    }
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
    } catch (error) {
      /* Non-critical housekeeping. */
    }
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

  function buildUrl(options) {
    const path = options.date
      ? "/timings/" + encodeURIComponent(options.date)
      : "/timings";

    const params = new URLSearchParams({
      latitude: String(options.latitude),
      longitude: String(options.longitude),
      method: String(options.method),
      school: String(options.school)
    });

    return BASE_URL + path + "?" + params.toString();
  }

  async function request(url) {
    const controller = new AbortController();
    const timeout = window.setTimeout(function () {
      controller.abort();
    }, REQUEST_TIMEOUT);

    try {
      const response = await fetch(url, {
        method: "GET",
        headers: { Accept: "application/json" },
        signal: controller.signal
      });

      if (!response.ok) {
        throw new Error("The prayer service responded with status " + response.status + ".");
      }

      const payload = await response.json();
      if (!payload || payload.code !== 200 || !payload.data || !payload.data.timings) {
        throw new Error("The prayer service returned an unexpected response.");
      }

      return payload.data;
    } catch (error) {
      if (error && error.name === "AbortError") {
        throw new Error("The prayer service took too long to respond.");
      }
      throw error;
    } finally {
      window.clearTimeout(timeout);
    }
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
      const data = await request(buildUrl(normalized));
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

  return {
    getTimings: getTimings
  };
})();
