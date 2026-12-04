/* ==========================================================================
   Rahmah - application shell
   Shared state, navigation, and page-level behaviour.
   ========================================================================== */

(function () {
  "use strict";

  /* ---------- Constants ---------- */
  const STORAGE_KEYS = {
    theme: "rahmah:theme",
    settings: "rahmah:settings",
    timeFormat: "rahmah:time-format"
  };

  const DEFAULT_SETTINGS = {
    city: "Copenhagen, Denmark",
    latitude: 55.6761,
    longitude: 12.5683,
    method: 3,
    school: 0,
    timeFormat: "24h"
  };

  const METHOD_NAMES = {
    1: "University of Islamic Sciences, Karachi",
    2: "Islamic Society of North America",
    3: "Muslim World League",
    4: "Umm al-Qura University, Makkah",
    5: "Egyptian General Authority of Survey",
    7: "Institute of Geophysics, University of Tehran",
    8: "Gulf Region",
    9: "Kuwait",
    10: "Qatar",
    11: "Majlis Ugama Islam Singapura",
    12: "Union des Organisations Islamiques de France",
    13: "Diyanet İşleri Başkanlığı",
    14: "Spiritual Administration of Muslims of Russia",
    15: "Moonsighting Committee Worldwide",
    16: "Dubai",
    17: "JAKIM",
    18: "Tunisia",
    19: "Algeria",
    20: "Morocco",
    21: "Portugal",
    22: "Jordan",
    23: "Turkey"
  };

  const METHOD_SHORT = {
    1: "Karachi",
    2: "ISNA",
    3: "MWL",
    4: "Umm al-Qura",
    5: "Egypt",
    8: "Gulf",
    13: "Diyanet",
    15: "Moonsighting"
  };

  const HIJRI_MONTHS = [
    "Muharram",
    "Safar",
    "Rabi‘ al-Awwal",
    "Rabi‘ al-Thani",
    "Jumada al-Awwal",
    "Jumada al-Thani",
    "Rajab",
    "Sha‘ban",
    "Ramadan",
    "Shawwal",
    "Dhu al-Qi‘dah",
    "Dhu al-Hijjah"
  ];

  const PRAYERS = [
    { key: "Fajr", name: "Fajr", arabic: "الفجر", isPrayer: true },
    { key: "Sunrise", name: "Sunrise", arabic: "الشروق", isPrayer: false },
    { key: "Dhuhr", name: "Dhuhr", arabic: "الظهر", isPrayer: true },
    { key: "Asr", name: "Asr", arabic: "العصر", isPrayer: true },
    { key: "Maghrib", name: "Maghrib", arabic: "المغرب", isPrayer: true },
    { key: "Isha", name: "Isha", arabic: "العشاء", isPrayer: true }
  ];

  const NAV_ITEMS = [
    { id: "dashboard", href: "index.html", label: "Dashboard", shortLabel: "Home", icon: "home" },
    { id: "quran", href: "quran.html", label: "The Qur’an", shortLabel: "Qur’an", icon: "book" },
    { id: "hadith", href: "hadith.html", label: "Hadith", shortLabel: "Hadith", icon: "scroll" },
    { id: "dua", href: "dua.html", label: "Dua & Dhikr", shortLabel: "Dua", icon: "dhikr" },
    { id: "tools", href: "tools.html", label: "Tools", shortLabel: "Tools", icon: "compass" },
    { id: "settings", href: "settings.html", label: "Settings", shortLabel: "Settings", icon: "sliders" }
  ];

  const ICONS = {
    home: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3.5 10.5 12 3l8.5 7.5"/><path d="M5.5 9.5V21h13V9.5"/><path d="M9.5 21v-6.5h5V21"/></svg>',
    book: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 6.5C10 4.5 6.5 4 3 4.5v14c3.5-.5 7 0 9 2 2-2 5.5-2.5 9-2v-14C17.5 4 14 4.5 12 6.5Z"/><path d="M12 6.5v14"/></svg>',
    scroll: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 4h11a3 3 0 0 1 3 3v13H8a3 3 0 0 1-3-3V4Z"/><path d="M8 20a3 3 0 0 1 0-6h11M9 8h6M9 11h4"/></svg>',
    dhikr: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3v4M12 17v4M4 11h4M16 11h4M7.5 7.5 10 10M14 14l2.5 2.5M16.5 7.5 14 10M10 14l-2.5 2.5"/></svg>',
    compass: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="m15.5 8.5-2.2 4.8-4.8 2.2 2.2-4.8 4.8-2.2Z"/></svg>',
    sliders: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 7h10M18 7h2M4 17h4M12 17h8"/><circle cx="16" cy="7" r="2"/><circle cx="10" cy="17" r="2"/></svg>',
    sun: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.93 4.93l1.42 1.42M17.66 17.66l1.41 1.41M2 12h2M20 12h2M4.93 19.07l1.42-1.42M17.66 6.34l1.41-1.41"/></svg>',
    moon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20.5 14.2A8.5 8.5 0 0 1 9.8 3.5 8.5 8.5 0 1 0 20.5 14.2Z"/></svg>',
    star: '<svg viewBox="0 0 32 32" fill="none" aria-hidden="true"><rect x="7.5" y="7.5" width="17" height="17" stroke="currentColor" stroke-width="1.1"/><rect x="7.5" y="7.5" width="17" height="17" transform="rotate(45 16 16)" stroke="currentColor" stroke-width="1.1"/><circle cx="16" cy="16" r="2.2" fill="currentColor"/></svg>'
  };

  /* ---------- Helpers ---------- */
  function $(selector, scope) {
    return (scope || document).querySelector(selector);
  }

  function $$(selector, scope) {
    return Array.from((scope || document).querySelectorAll(selector));
  }

  function escapeHTML(value) {
    return String(value).replace(/[&<>"']/g, function (character) {
      return {
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;"
      }[character];
    });
  }

  function normalizeTimeFormat(value) {
    return value === "12" || value === "12h" || value === "12-hour" ? "12h" : "24h";
  }

  function getSettings() {
    try {
      const raw = localStorage.getItem(STORAGE_KEYS.settings);
      if (!raw) {
        return Object.assign({}, DEFAULT_SETTINGS, {
          timeFormat: normalizeTimeFormat(localStorage.getItem(STORAGE_KEYS.timeFormat) || DEFAULT_SETTINGS.timeFormat)
        });
      }
      const parsed = JSON.parse(raw);
      const timeFormat = localStorage.getItem(STORAGE_KEYS.timeFormat) || parsed.timeFormat || DEFAULT_SETTINGS.timeFormat;
      return Object.assign({}, DEFAULT_SETTINGS, parsed, { timeFormat: normalizeTimeFormat(timeFormat) });
    } catch (error) {
      return Object.assign({}, DEFAULT_SETTINGS);
    }
  }

  function getMethodName(method) {
    return METHOD_NAMES[method] || "Muslim World League";
  }

  function getMethodShort(method) {
    return METHOD_SHORT[method] || "MWL";
  }

  function getCurrentPage() {
    return document.body.dataset.page || "";
  }

  /* ---------- Navigation ---------- */
  function renderNavigation() {
    const currentPage = getCurrentPage();
    const settings = getSettings();
    const city = String(settings.city || DEFAULT_SETTINGS.city).split(",")[0].trim();
    const method = getMethodShort(Number(settings.method));

    const navLinks = NAV_ITEMS.map(function (item) {
      const isActive = item.id === currentPage;
      return (
        '<li>' +
          '<a class="nav-link' + (isActive ? " is-active" : "") + '" href="' + item.href + '"' +
            (isActive ? ' aria-current="page"' : "") + ">" +
            ICONS[item.icon] +
            "<span>" + item.label + "</span>" +
          "</a>" +
        "</li>"
      );
    }).join("");

    const sidebar = $("[data-sidebar]");
    if (sidebar) {
      sidebar.innerHTML =
        '<a class="brand sidebar__brand" href="index.html" aria-label="Rahmah - home">' +
          '<span class="brand__mark" aria-hidden="true">' + ICONS.star + "</span>" +
          '<span class="brand__text">' +
            '<span class="brand__word">Rahmah</span>' +
            '<span class="brand__sub" lang="ar" dir="rtl">رحمة</span>' +
          "</span>" +
        "</a>" +
        '<div class="sidebar__rule" aria-hidden="true"></div>' +
        '<nav aria-label="Primary">' +
          '<p class="nav-label">Navigate</p>' +
          '<ul class="nav-list">' + navLinks + "</ul>" +
        "</nav>" +
        '<div class="sidebar__foot">' +
          '<div class="sidebar__meta">' +
            '<span class="sidebar__meta-label">Prayer times</span>' +
            '<span class="sidebar__meta-value" data-sidebar-location>' +
              escapeHTML(city) + " · " + escapeHTML(method) +
            "</span>" +
          "</div>" +
          '<button class="theme-switch" type="button" data-theme-toggle aria-label="Switch to light mode">' +
            '<span class="theme-switch__icon" data-theme-icon>' + ICONS.sun + "</span>" +
            '<span class="theme-switch__label" data-theme-label>Light mode</span>' +
            '<span class="theme-switch__track" aria-hidden="true"><span class="theme-switch__thumb"></span></span>' +
          "</button>" +
          '<p class="sidebar__signature">Offline ready</p>' +
        "</div>";
    }

    const bottomNav = $("[data-bottom-nav]");
    if (bottomNav) {
      bottomNav.innerHTML =
        '<div class="bottom-nav__inner">' +
          NAV_ITEMS.map(function (item) {
            const isActive = item.id === currentPage;
            return (
              '<a class="bottom-nav__item' + (isActive ? " is-active" : "") + '" href="' + item.href + '"' +
                (isActive ? ' aria-current="page"' : "") + ">" +
                ICONS[item.icon] +
                "<span>" + item.shortLabel + "</span>" +
              "</a>"
            );
          }).join("") +
        "</div>";
    }
  }

  function updateSidebarLocation() {
    const target = $("[data-sidebar-location]");
    if (!target) {
      return;
    }
    const settings = getSettings();
    const city = String(settings.city || DEFAULT_SETTINGS.city).split(",")[0].trim();
    target.textContent = city + " · " + getMethodShort(Number(settings.method));
  }

  function initYear() {
    $$("[data-year]").forEach(function (element) {
      element.textContent = String(new Date().getFullYear());
    });
  }

  /* ---------- Theme ---------- */
  let themeTransitionTimer = null;
  let toastTimer = null;

  function syncThemeControls(theme) {
    const isDark = theme === "dark";
    const actionLabel = isDark ? "Switch to light mode" : "Switch to dark mode";

    $$("[data-theme-toggle]").forEach(function (button) {
      button.setAttribute("aria-label", actionLabel);
      button.setAttribute("title", actionLabel);
    });

    $$("[data-theme-icon]").forEach(function (element) {
      element.innerHTML = isDark ? ICONS.sun : ICONS.moon;
    });

    $$("[data-theme-label]").forEach(function (element) {
      element.textContent = isDark ? "Light mode" : "Dark mode";
    });

    $$("[data-set-theme]").forEach(function (button) {
      button.setAttribute("aria-pressed", String(button.dataset.setTheme === theme));
    });

    const themeMeta = $('meta[name="theme-color"]');
    if (themeMeta) {
      themeMeta.setAttribute("content", isDark ? "#0B1315" : "#F9F6F0");
    }
  }

  function applyTheme(theme, options) {
    const opts = Object.assign({ persist: true, animate: true }, options || {});
    const next = theme === "light" ? "light" : "dark";

    if (opts.animate) {
      document.documentElement.classList.add("is-theme-transition");
      window.clearTimeout(themeTransitionTimer);
      themeTransitionTimer = window.setTimeout(function () {
        document.documentElement.classList.remove("is-theme-transition");
      }, 340);
    }

    document.documentElement.setAttribute("data-theme", next);

    if (opts.persist) {
      try {
        localStorage.setItem(STORAGE_KEYS.theme, next);
      } catch (error) {}
    }

    syncThemeControls(next);
  }

  function toggleTheme() {
    const current = document.documentElement.getAttribute("data-theme");
    applyTheme(current === "dark" ? "light" : "dark");
  }

  function initTheme() {
    let initial = document.documentElement.getAttribute("data-theme");

    try {
      const stored = localStorage.getItem(STORAGE_KEYS.theme);
      if (stored === "light" || stored === "dark") {
        initial = stored;
      }
    } catch (error) {}

    applyTheme(initial, { persist: false, animate: false });

    document.addEventListener("click", function (event) {
      const toggle = event.target.closest("[data-theme-toggle]");
      if (toggle) {
        toggleTheme();
        return;
      }

      const setter = event.target.closest("[data-set-theme]");
      if (setter) {
        applyTheme(setter.dataset.setTheme);
      }
    });

    window.addEventListener("storage", function (event) {
      if (event.key === STORAGE_KEYS.theme) {
        applyTheme(event.newValue === "light" ? "light" : "dark", {
          persist: false,
          animate: true
        });
      }
    });
  }

  /* ---------- Toast ---------- */
  function showToast(message) {
    const toast = $("[data-toast]");
    if (!toast) {
      return;
    }

    toast.textContent = message;
    toast.classList.add("is-visible");
    window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(function () {
      toast.classList.remove("is-visible");
    }, 3600);
  }

  /* ---------- Shared settings ---------- */
  function saveSettings(settings) {
    const normalizedTime = normalizeTimeFormat(settings.timeFormat);
    const next = Object.assign({}, settings, { timeFormat: normalizedTime });

    try {
      localStorage.setItem(STORAGE_KEYS.settings, JSON.stringify(next));
      localStorage.setItem(STORAGE_KEYS.timeFormat, normalizedTime);
    } catch (error) {
      showToast("This browser could not save your settings.");
    }

    updateSidebarLocation();
    updateMosqueLink(next);
    window.dispatchEvent(new CustomEvent("rahmah:settings", { detail: next }));
  }

  function formatCoordinates(latitude, longitude) {
    const lat = Number(latitude);
    const lng = Number(longitude);
    if (!Number.isFinite(lat) || !Number.isFinite(lng)) {
      return "Location unknown";
    }

    return "Lat: " + lat.toFixed(2) + ", Lon: " + lng.toFixed(2);
  }

  function updateMosqueLink(settings) {
    const link = document.getElementById("find-mosques-link");
    if (!link) {
      return;
    }

    const current = settings || getSettings();

    const lat = Number(current.latitude);
    const lng = Number(current.longitude);
    const hasCoordinates = Number.isFinite(lat) && Number.isFinite(lng);
    const city = String(current.city || current.cityLabel || "").trim();
    const country = String(current.country || "").trim();
    const knownCity = city && !/^Lat\s*:/i.test(city) && !/^Location unknown$/i.test(city);
    let query = "";

    if (knownCity) {
      query = city;
      if (country && query.toLowerCase().indexOf(country.toLowerCase()) === -1) {
        query += ", " + country;
      }
      query = encodeURIComponent(query);
    } else if (hasCoordinates) {
      query = encodeURIComponent(lat.toFixed(6) + "," + lng.toFixed(6));
    } else {
      query = encodeURIComponent("Copenhagen,Denmark");
    }

    link.href = "https://www.google.com/maps/search/mosques+in+" + query;

    const mosqueTitle = knownCity ? city : hasCoordinates ? formatCoordinates(lat, lng) : "Copenhagen, Denmark";
    const title = link.querySelector("[data-mosque-title]");
    if (title) {
      title.textContent = "Find Mosques in " + mosqueTitle;
    }
    link.title = "Find Mosques in " + mosqueTitle;
  }

  function updateLocationLabels(settings) {
    $$("[data-location-label]").forEach(function (element) {
      element.textContent = settings.city || formatCoordinates(settings.latitude, settings.longitude);
    });

    updateMosqueLink(settings);

    $$("[data-method-label]").forEach(function (element) {
      element.textContent = getMethodName(settings.method);
    });

    $$("[data-method-full]").forEach(function (element) {
      element.textContent = getMethodName(settings.method);
    });
  }

  /* ---------- Date & time helpers ---------- */
  function pad2(value) {
    return String(value).padStart(2, "0");
  }

  function formatClock(time, timeFormat) {
    const match = /^(\d{1,2}):(\d{2})/.exec(String(time || ""));
    if (!match) {
      return "-";
    }

    const hours = Number(match[1]);
    const minutes = Number(match[2]);
    const date = new Date();
    date.setHours(hours, minutes, 0, 0);
    const hour12 = normalizeTimeFormat(timeFormat || getSettings().timeFormat) === "12h";

    return date.toLocaleTimeString("en-US", {
      hour: "2-digit",
      minute: "2-digit",
      hour12: hour12
    });
  }

  function formatTime(time, timeFormat) {
    return formatClock(time, timeFormat);
  }

  function getTimeZoneAbbr(date, timeZone) {
    try {
      const parts = new Intl.DateTimeFormat("en-GB", {
        timeZone: timeZone,
        timeZoneName: "short"
      }).formatToParts(date);
      const part = parts.find(function (entry) {
        return entry.type === "timeZoneName";
      });
      return part ? part.value : "";
    } catch (error) {
      return "";
    }
  }

  function zonedTimeToUtc(year, month, day, hour, minute, timeZone) {
    const utcGuess = Date.UTC(year, month - 1, day, hour, minute, 0);

    try {
      const parts = {};
      new Intl.DateTimeFormat("en-US", {
        timeZone: timeZone,
        hourCycle: "h23",
        year: "numeric",
        month: "2-digit",
        day: "2-digit",
        hour: "2-digit",
        minute: "2-digit",
        second: "2-digit"
      })
        .formatToParts(new Date(utcGuess))
        .forEach(function (part) {
          if (part.type !== "literal") {
            parts[part.type] = part.value;
          }
        });

      const asUTC = Date.UTC(
        Number(parts.year),
        Number(parts.month) - 1,
        Number(parts.day),
        Number(parts.hour),
        Number(parts.minute),
        Number(parts.second)
      );

      return new Date(utcGuess - (asUTC - utcGuess));
    } catch (error) {
      return new Date(utcGuess);
    }
  }

  function parseApiDate(dateString) {
    const match = /^(\d{2})-(\d{2})-(\d{4})$/.exec(String(dateString || ""));
    if (!match) {
      return null;
    }
    return {
      day: Number(match[1]),
      month: Number(match[2]),
      year: Number(match[3])
    };
  }

  function addDaysToApiDate(dateString, days) {
    const parts = parseApiDate(dateString);
    if (!parts) {
      return "";
    }
    const shifted = new Date(Date.UTC(parts.year, parts.month - 1, parts.day + days));
    return (
      pad2(shifted.getUTCDate()) +
      "-" +
      pad2(shifted.getUTCMonth() + 1) +
      "-" +
      shifted.getUTCFullYear()
    );
  }

  function parseTimings(data) {
    const parts = parseApiDate(data && data.date && data.date.gregorian && data.date.gregorian.date);
    const timeZone = data && data.meta && data.meta.timezone;

    if (!parts || !timeZone) {
      throw new Error("The prayer service did not include a usable date.");
    }

    return PRAYERS.map(function (prayer) {
      const raw = data.timings[prayer.key];
      const match = /^(\d{1,2}):(\d{2})/.exec(String(raw || ""));
      if (!match) {
        return null;
      }

      const hours = Number(match[1]);
      const minutes = Number(match[2]);

      return {
        key: prayer.key,
        name: prayer.name,
        arabic: prayer.arabic,
        isPrayer: prayer.isPrayer,
        time: pad2(hours) + ":" + pad2(minutes),
        date: zonedTimeToUtc(parts.year, parts.month, parts.day, hours, minutes, timeZone)
      };
    }).filter(Boolean);
  }

  function getHijriParts(timeZone) {
    const calendars = ["islamic-umalqura", "islamic"];

    for (let index = 0; index < calendars.length; index += 1) {
      try {
        const parts = {};
        new Intl.DateTimeFormat("en-u-ca-" + calendars[index], {
          timeZone: timeZone,
          day: "numeric",
          month: "numeric",
          year: "numeric"
        })
          .formatToParts(new Date())
          .forEach(function (part) {
            if (part.type !== "literal") {
              parts[part.type] = part.value;
            }
          });

        const monthNumber = Number(parts.month);
        if (parts.day && parts.year && monthNumber >= 1 && monthNumber <= 12) {
          return {
            day: parts.day,
            month: HIJRI_MONTHS[monthNumber - 1],
            year: parts.year
          };
        }
      } catch (error) {
        /* Try the next calendar identifier. */
      }
    }

    return null;
  }

  function renderDates(timeZone) {
    const zone = timeZone || Intl.DateTimeFormat().resolvedOptions().timeZone;

    try {
      const gregorian = new Intl.DateTimeFormat("en-GB", {
        timeZone: zone,
        weekday: "long",
        day: "numeric",
        month: "long",
        year: "numeric"
      }).format(new Date());

      $$("[data-gregorian-date]").forEach(function (element) {
        element.textContent = gregorian;
      });
      $$("[data-gregorian-full]").forEach(function (element) {
        element.textContent = gregorian;
      });
    } catch (error) {
    }

    const hijri = getHijriParts(zone);
    if (!hijri) {
      return;
    }

    $$("[data-hijri-day]").forEach(function (element) {
      element.textContent = hijri.day;
    });
    $$("[data-hijri-month]").forEach(function (element) {
      element.textContent = hijri.month;
    });
    $$("[data-hijri-year]").forEach(function (element) {
      element.textContent = hijri.year + " AH";
    });
    $$("[data-hijri-short]").forEach(function (element) {
      element.textContent = hijri.day + " " + hijri.month + " " + hijri.year + " AH";
    });
  }

  function qiblaBearing(latitude, longitude) {
    const phi1 = (Number(latitude) * Math.PI) / 180;
    const phi2 = (21.4225 * Math.PI) / 180;
    const deltaLambda = ((39.8262 - Number(longitude)) * Math.PI) / 180;
    const y = Math.sin(deltaLambda) * Math.cos(phi2);
    const x =
      Math.cos(phi1) * Math.sin(phi2) -
      Math.sin(phi1) * Math.cos(phi2) * Math.cos(deltaLambda);
    return (Math.atan2(y, x) * 180) / Math.PI;
  }

  function renderQibla(settings) {
    const bearing = qiblaBearing(settings.latitude, settings.longitude);
    if (!Number.isFinite(bearing)) {
      return;
    }

    const normalized = (bearing + 360) % 360;
    const directions = [
      "North",
      "Northeast",
      "East",
      "Southeast",
      "South",
      "Southwest",
      "West",
      "Northwest"
    ];
    const direction = directions[Math.round(normalized / 45) % 8];
    const rounded = Math.round(normalized);
    const location = settings.city || settings.cityLabel || "Copenhagen, Denmark";

    $$("[data-qibla]").forEach(function (element) {
      element.textContent = rounded + "° " + direction;
    });

    qiblaBearingValue = normalized;

    $$("[data-qibla-compass]").forEach(function (compass) {
      const root = compass.parentElement || compass;
      compass.style.setProperty("--qibla-bearing", normalized + "deg");
      const bearingElement = root.querySelector("[data-qibla-bearing]");
      const directionElement = root.querySelector("[data-qibla-direction]");
      const locationElement = root.querySelector("[data-qibla-location]");
      const qiblaElement = root.querySelector("[data-qibla-qibla]");
      if (bearingElement) {
        bearingElement.textContent = rounded + "°";
      }
      if (directionElement) {
        directionElement.textContent = direction;
      }
      if (locationElement) {
        locationElement.textContent = location;
      }
      if (qiblaElement) {
        qiblaElement.textContent = "Qibla: " + rounded + "°";
      }
      compass.setAttribute(
        "aria-label",
        "Qibla compass, " + rounded + " degrees " + direction + " from " + location
      );
    });

    applyQiblaCompass();
  }

  let qiblaBearingValue = 0;
  let deviceHeadingValue = 0;
  let hasOrientation = false;
  let qiblaAligned = false;

  function applyQiblaCompass() {
    $$("[data-qibla-compass]").forEach(function (compass) {
      const root = compass.parentElement || compass;
      const live = root.querySelector("[data-qibla-live]");
      const heading = root.querySelector("[data-qibla-heading]");
      const qibla = root.querySelector("[data-qibla-qibla]");
      const needle = compass.querySelector("[data-qibla-needle]");
      const kaaba = compass.querySelector("[data-qibla-kaaba]");
      const roundedBearing = Math.round(qiblaBearingValue);
      const roundedHeading = Math.round(deviceHeadingValue);
      const difference = Math.abs(((qiblaBearingValue - deviceHeadingValue + 180) % 360 + 360) % 360 - 180);
      const aligned = hasOrientation && difference <= 5;

      compass.style.setProperty("--qibla-bearing", qiblaBearingValue + "deg");
      compass.style.setProperty(
        "--device-heading",
        hasOrientation ? deviceHeadingValue + "deg" : "0deg"
      );
      compass.style.setProperty(
        "--qibla-target-rotation",
        ((qiblaBearingValue - (hasOrientation ? deviceHeadingValue : 0) + 360) % 360) + "deg"
      );
      compass.setAttribute(
        "data-has-orientation",
        hasOrientation ? "true" : "false"
      );
      compass.classList.toggle("is-aligned", aligned);

      if (live) {
        live.hidden = !hasOrientation;
      }
      if (heading) {
        heading.textContent = hasOrientation ? "Heading: " + roundedHeading + "°" : "Heading: -";
      }
      if (qibla) {
        qibla.textContent = "Qibla: " + roundedBearing + "°";
      }
      if (needle) {
        needle.classList.toggle("is-aligned", aligned);
      }
      if (kaaba) {
        kaaba.classList.toggle("is-aligned", aligned);
      }

      if (aligned && !qiblaAligned && navigator.vibrate) {
        navigator.vibrate(100);
      }
      qiblaAligned = aligned;
    });
  }

  /* ---------- Qibla compass ---------- */
  function renderQiblaTicks() {
    const marks = [];
    for (let degree = 0; degree <= 360; degree += 30) {
      marks.push(
        '<span class="qibla-compass__number" style="transform: rotate(' + degree + 'deg) translateY(-84px) rotate(-' + degree + 'deg);">' +
        degree + "</span>"
      );
    }

    $$("[data-qibla-marks]").forEach(function (target) {
      target.innerHTML = marks.join("");
    });
  }

  function initQiblaCompass() {
    const compass = $("[data-qibla-compass]");
    if (!compass) {
      return;
    }

    renderQiblaTicks();

    const root = compass.parentElement || compass;
    const message = root.querySelector("[data-qibla-message]");
    const enableButton = root.querySelector("[data-qibla-enable-orientation]");
    const supported =
      (Boolean(window.DeviceOrientationEvent) || "ondeviceorientation" in window) &&
      (("ontouchstart" in window) || navigator.maxTouchPoints > 0);
    const orientationFallback = "Live compass requires a mobile device.";
    let orientationListenerAdded = false;

    function onOrientation(event) {
      let heading = null;

      if (typeof event.webkitCompassHeading === "number") {
        heading = event.webkitCompassHeading;
      } else if (typeof event.alpha === "number") {
        heading = event.alpha;
      }

      if (heading === null || !Number.isFinite(heading)) {
        hasOrientation = false;
        applyQiblaCompass();
        if (message) {
          message.textContent = orientationFallback;
        }
        return;
      }

      hasOrientation = true;
      deviceHeadingValue = (heading + 360) % 360;
      applyQiblaCompass();
      if (message) {
        message.textContent =
          "Device orientation active. Turn your phone toward the needle; Qibla bearing stays " +
          Math.round(qiblaBearingValue) +
          "°.";
      }
    }

    function addOrientationListener() {
      if (orientationListenerAdded) {
        return;
      }
      window.addEventListener("deviceorientation", onOrientation);
      orientationListenerAdded = true;
    }

    if (!supported) {
      if (message) {
        message.textContent = orientationFallback;
      }
      renderQibla(getSettings());
      return;
    }

    if (
      window.DeviceOrientationEvent &&
      typeof window.DeviceOrientationEvent.requestPermission === "function"
    ) {
      if (enableButton) {
        enableButton.hidden = false;
        enableButton.addEventListener("click", async function () {
          try {
            const permission = await window.DeviceOrientationEvent.requestPermission();
            if (permission === "granted") {
              addOrientationListener();
              enableButton.hidden = true;
              if (message) {
                message.textContent = "Device orientation enabled. Turn your phone toward the needle.";
              }
            } else if (message) {
              message.textContent = orientationFallback;
            }
          } catch (error) {
            if (message) {
              message.textContent = orientationFallback;
            }
          }
        });
      }

      if (message) {
        message.textContent =
          "Tap enable device orientation for live rotation. The needle already shows the calculated Qibla bearing.";
      }
    } else {
      addOrientationListener();
      if (message) {
        message.textContent =
          "Needle shows calculated Qibla. Turn your phone; live rotation appears when device orientation data arrives.";
      }
    }

    renderQibla(getSettings());
  }

  /* ---------- Halal scanner ---------- */
  let halalRequestToken = 0;

  function normalizeTag(value) {
    return String(value || "")
      .trim()
      .toLowerCase()
      .replace(/^[a-z]{2}:/, "");
  }

  function formatTag(value) {
    const tag = normalizeTag(value);
    if (!tag) {
      return "";
    }

    return /^e\d+/i.test(tag) ? tag.toUpperCase() : tag.replace(/-/g, " ");
  }

  function formatList(values, separator) {
    if (Array.isArray(values)) {
      return values.map(formatTag).filter(Boolean).join(separator || ", ");
    }

    if (typeof values === "string" && values.trim()) {
      return formatTag(values);
    }

    return "";
  }

  function halalStatus(tags) {
    const normalized = Array.isArray(tags) ? tags.map(normalizeTag) : [];

    if (normalized.includes("non-halal")) {
      return {
        key: "Haram",
        label: "Haram",
        className: "tag--danger",
        message: "Open Food Facts tags indicate `en:non-halal`."
      };
    }

    if (normalized.includes("maybe-halal")) {
      return {
        key: "Mushbooh",
        label: "Mushbooh (Doubtful)",
        className: "tag--quiet",
        message: "Open Food Facts tags indicate `en:maybe-halal`. Verify ingredients and sourcing."
      };
    }

    if (normalized.includes("halal")) {
      return {
        key: "Halal",
        label: "Halal",
        className: "tag--accent",
        message: "Open Food Facts tags indicate `en:halal`, with no `en:non-halal` or `en:maybe-halal`."
      };
    }

    return {
      key: "Mushbooh",
      label: "Mushbooh (Doubtful)",
      className: "tag--quiet",
      message: "No reliable halal tag was returned. Review ingredients and verify with the manufacturer."
    };
  }

  function renderHalalProduct(form, payload, barcode) {
    const product = payload.product || {};
    const result = $("[data-halal-result]", form);
    if (!result) {
      return;
    }

    const status = halalStatus(product.ingredients_analysis_tags);
    const ingredients = String(product.ingredients_text || "").trim();
    const additives = Array.isArray(product.additives_tags)
      ? product.additives_tags.map(formatTag).filter(Boolean)
      : [];
    const labels = formatList(product.labels);

    result.querySelector("[data-halal-product]").textContent =
      product.product_name || product.product_name_en || "Unknown product";
    result.querySelector("[data-halal-status]").textContent = status.label;
    result.querySelector("[data-halal-status]").className =
      "tag " + status.className;
    result.querySelector("[data-halal-status-text]").textContent = status.label;
    result.querySelector("[data-halal-barcode]").textContent = barcode || "-";
    result.querySelector("[data-halal-labels]").textContent = labels || "-";

    const ingredientsWrap = result.querySelector("[data-halal-ingredients-wrap]");
    const ingredientsElement = result.querySelector("[data-halal-ingredients]");
    if (ingredientsWrap && ingredientsElement) {
      ingredientsElement.textContent = ingredients;
      ingredientsWrap.hidden = !ingredients;
    }

    const additivesWrap = result.querySelector("[data-halal-additives-wrap]");
    const additivesElement = result.querySelector("[data-halal-additives]");
    if (additivesWrap && additivesElement) {
      additivesElement.innerHTML = additives
        .map(function (additive) {
          return "<li>" + escapeHTML(additive) + "</li>";
        })
        .join("");
      additivesWrap.hidden = !additives.length;
    }

    result.querySelector("[data-halal-note]").textContent =
      status.message +
      " This is a general guide, not a certification. Always verify ingredients and sourcing with the manufacturer.";

    result.classList.toggle("halal-result--haram", status.key === "Haram");
    result.classList.toggle("halal-result--mushbooh", status.key === "Mushbooh");
    result.classList.toggle("halal-result--halal", status.key === "Halal");
    result.hidden = false;
  }

  function renderHalalError(form, message) {
    const error = $("[data-halal-error]", form);
    const loading = $("[data-halal-loading]", form);
    const result = $("[data-halal-result]", form);
    if (loading) {
      loading.hidden = true;
    }
    if (result) {
      result.hidden = true;
    }
    if (error) {
      error.hidden = false;
      const copy = error.querySelector("[data-halal-error-message]");
      if (copy) {
        copy.textContent = message;
      }
    }
  }

  async function scanHalal(form) {
    if (!form.reportValidity()) {
      return;
    }

    const barcodeInput = form.querySelector('[name="barcode"]');
    const barcode = barcodeInput ? barcodeInput.value.trim() : "";
    const button = $("[data-halal-check]", form);
    const loading = $("[data-halal-loading]", form);
    const result = $("[data-halal-result]", form);
    const error = $("[data-halal-error]", form);
    const token = halalRequestToken + 1;
    halalRequestToken = token;

    if (!window.RahmahAPI || !window.RahmahAPI.fetchProductByBarcode) {
      renderHalalError(form, "The product service did not load. Refresh and try again.");
      return;
    }

    if (loading) {
      loading.hidden = false;
    }
    if (result) {
      result.hidden = true;
    }
    if (error) {
      error.hidden = true;
    }
    if (button) {
      button.disabled = true;
    }

    try {
      const payload = await window.RahmahAPI.fetchProductByBarcode(barcode);
      if (token !== halalRequestToken) {
        return;
      }

      if (!payload || !payload.product) {
        throw new Error("Product not found. Check the barcode and try again.");
      }

      renderHalalProduct(form, payload, barcode);
    } catch (scanError) {
      if (token !== halalRequestToken) {
        return;
      }
      renderHalalError(
        form,
        scanError && scanError.message
          ? scanError.message + " The product may not be in Open Food Facts."
          : "The product could not be checked. Try again or review ingredients manually."
      );
    } finally {
      if (token === halalRequestToken) {
        if (loading) {
          loading.hidden = true;
        }
        if (button) {
          button.disabled = false;
        }
      }
    }
  }

  /* ---------- Local E-number lookup ---------- */
  let enumberDatabase = [];
  let enumberDisclaimer = "General guide only. Verify ingredients and sourcing with the manufacturer.";
  let enumberError = "";

  function normalizeEnumber(value) {
    const raw = String(value || "").trim().toUpperCase().replace(/\s+/g, "");
    if (!raw) {
      return "";
    }

    return /^\d+$/.test(raw) ? "E" + raw : raw;
  }

  function enumberStatusClass(status) {
    if (status === "Haram") {
      return "tag--danger";
    }

    return status === "Halal" ? "tag--accent" : "tag--quiet";
  }

  function renderEnumber(form) {
    const result = form.querySelector("[data-enumber-result]");
    const input = form.querySelector("[name=\"enumber\"]");
    if (!result || !input) {
      return;
    }

    const code = normalizeEnumber(input.value);
    if (!code) {
      result.hidden = true;
      result.innerHTML = "";
      return;
    }

    const entry = enumberDatabase.find(function (item) {
      return item.code === code;
    });
    const disclaimer = escapeHTML(enumberDisclaimer);

    if (enumberError) {
      result.innerHTML =
        "<p class=\"enumber-result__name\">E-number list unavailable</p><p class=\"enumber-result__note\">" +
        escapeHTML(enumberError) + "</p>";
      result.hidden = false;
      return;
    }

    if (entry) {
      result.innerHTML =
        "<div class=\"enumber-result__top\"><strong>" + escapeHTML(entry.code) + "</strong>" +
        "<span class=\"tag " + enumberStatusClass(entry.status) + "\">" + escapeHTML(entry.status) + "</span></div>" +
        "<p class=\"enumber-result__name\">" + escapeHTML(entry.name || "Unnamed additive") + "</p>" +
        (entry.notes ? "<p class=\"enumber-result__note\">" + escapeHTML(entry.notes) + "</p>" : "") +
        "<p class=\"enumber-result__note\">" + disclaimer + "</p>";
    } else {
      result.innerHTML =
        "<p class=\"enumber-result__name\">No local match for " + escapeHTML(code) + "</p>" +
        "<p class=\"enumber-result__note\">No entry in the local E-number list. Review the ingredients list.</p>" +
        "<p class=\"enumber-result__note\">" + disclaimer + "</p>";
    }

    result.hidden = false;
  }

  async function loadEnumberDatabase(form) {
    try {
      const response = await fetch("data/e-numbers.json", { credentials: "same-origin" });
      if (!response.ok) {
        throw new Error("The E-number list responded with status " + response.status + ".");
      }

      const data = await response.json();
      enumberDatabase = Array.isArray(data.numbers) ? data.numbers : [];
      enumberDisclaimer = data.disclaimer || enumberDisclaimer;
      enumberError = "";
    } catch (error) {
      enumberDatabase = [];
      enumberError = "The local E-number data could not be loaded.";
    }

    renderEnumber(form);
  }

  function initEnumberLookup(form) {
    form.addEventListener("submit", function (event) {
      event.preventDefault();
      renderEnumber(form);
    });

    form.addEventListener("input", function () {
      renderEnumber(form);
    });

    form.addEventListener("change", function () {
      renderEnumber(form);
    });

    loadEnumberDatabase(form);
  }

  function initHalalScanner() {
    const form = $("[data-halal-form]");
    const enumberForm = $("[data-enumber-form]");

    if (enumberForm) {
      initEnumberLookup(enumberForm);
    }

    if (!form) {
      return;
    }

    form.addEventListener("submit", function (event) {
      event.preventDefault();
      scanHalal(form);
    });
  }

  function formatUpdatedTime(timestamp) {
    if (!timestamp) {
      return "";
    }
    try {
      return new Intl.DateTimeFormat("en-GB", {
        hour: "2-digit",
        minute: "2-digit",
        hour12: normalizeTimeFormat(getSettings().timeFormat) === "12h"
      }).format(new Date(timestamp));
    } catch (error) {
      return "";
    }
  }

  /* ---------- Settings page ---------- */
  function setFormTimeFormat(form, value) {
    const normalized = normalizeTimeFormat(value);
    const hidden = form.querySelector('input[name="timeFormat"]');
    if (hidden) {
      hidden.value = normalized;
    }

    $$("[data-time-format]", form).forEach(function (button) {
      button.setAttribute("aria-pressed", String(normalizeTimeFormat(button.dataset.timeFormat) === normalized));
    });

    const preview = form.querySelector("[data-time-preview]");
    if (preview) {
      preview.textContent = formatClock("13:45", normalized);
    }
  }

  function fillSettingsForm(form, settings) {
    form.elements.city.value = settings.city;
    form.elements.latitude.value = settings.latitude;
    form.elements.longitude.value = settings.longitude;
    form.elements.method.value = String(settings.method);
    form.elements.school.value = String(settings.school);
    const citySearch = form.querySelector("#city-search");
    if (citySearch) {
      citySearch.value = settings.city;
    }
    setFormTimeFormat(form, settings.timeFormat);
  }

  async function setReverseGeocodedLocation(form, latitude, longitude) {
    const lat = Number(latitude);
    const lng = Number(longitude);
    let label = formatCoordinates(lat, lng);
    let country = "";

    if (window.RahmahAPI && window.RahmahAPI.reverseGeocode) {
      try {
        const place = await window.RahmahAPI.reverseGeocode(lat, lng);
        if (place && place.label) {
          label = place.label;
        }
        if (place && place.country) {
          country = place.country;
        }
      } catch (error) {}
    }

    form.elements.latitude.value = lat.toFixed(6);
    form.elements.longitude.value = lng.toFixed(6);
    form.elements.city.value = label;

    const citySearch = form.querySelector("#city-search");
    if (citySearch) {
      citySearch.value = label;
    }

    closeCityDropdown(citySearch, form.querySelector("#city-dropdown"));

    const current = getSettings();
    saveSettings({
      city: label,
      latitude: lat,
      longitude: lng,
      method: current.method,
      school: current.school,
      timeFormat: current.timeFormat,
      country: country || current.country || ""
    });
  }

  function formatCityLabel(suggestion) {
    return [suggestion.name, suggestion.admin1, suggestion.country]
      .filter(Boolean)
      .filter(function (value, index, array) { return array.indexOf(value) === index; })
      .join(", ");
  }

  function renderCityDropdown(citySearch, dropdown, results, message) {
    if (!dropdown) {
      return;
    }

    if (message) {
      dropdown.innerHTML = '<p class="city-dropdown__message">' + escapeHTML(message) + "</p>";
      dropdown.hidden = false;
      citySearch.setAttribute("aria-expanded", "true");
      return;
    }

    if (!results.length) {
      dropdown.innerHTML = '<p class="city-dropdown__message">No matching city</p>';
      dropdown.hidden = false;
      citySearch.setAttribute("aria-expanded", "true");
      return;
    }

    dropdown.innerHTML = results.map(function (suggestion, index) {
      const label = formatCityLabel(suggestion);
      return (
        '<button class="city-option" type="button" role="option" id="city-option-' + index + '"' +
        ' data-city-suggestion data-lat="' + Number(suggestion.latitude).toFixed(6) + '"' +
        ' data-lon="' + Number(suggestion.longitude).toFixed(6) + '"' +
        ' data-label="' + escapeHTML(label) + '"' +
        ' data-name="' + escapeHTML(suggestion.name || label) + '"' +
        ' data-country="' + escapeHTML(suggestion.country || "") + '">' +
        "<span class=\"city-option__name\">" + escapeHTML(suggestion.name || label) + "</span>" +
        "<span class=\"city-option__meta\">" + escapeHTML([suggestion.admin1, suggestion.country].filter(Boolean).join(", ")) + "</span>" +
        "</button>"
      );
    }).join("");
    dropdown.hidden = false;
    citySearch.setAttribute("aria-expanded", "true");
  }

  function closeCityDropdown(citySearch, dropdown) {
    if (dropdown) {
      dropdown.hidden = true;
      dropdown.innerHTML = "";
    }
    if (citySearch) {
      citySearch.setAttribute("aria-expanded", "false");
    }
  }

  function initSettingsPage() {
    const form = $("[data-settings-form]");
    if (!form) {
      return;
    }

    const saveState = $("[data-save-state]");
    const citySearch = form.querySelector("#city-search");
    const cityDropdown = form.querySelector("#city-dropdown");
    let citySearchTimer = 0;
    let citySearchToken = 0;

    function selectCity(suggestion) {
      const label = suggestion.dataset.label || suggestion.dataset.name || suggestion.textContent.trim();
      form.elements.city.value = label;
      form.elements.latitude.value = suggestion.dataset.lat;
      form.elements.longitude.value = suggestion.dataset.lon;
      if (citySearch) {
        citySearch.value = label;
      }
      closeCityDropdown(citySearch, cityDropdown);
      form.dispatchEvent(new Event("change", { bubbles: true }));
      updateMosqueLink({
        city: label,
        country: suggestion.dataset.country || "",
        latitude: suggestion.dataset.lat,
        longitude: suggestion.dataset.lon
      });
      if (window.Rahmah && window.Rahmah.updateSidebarLocation) {
        window.Rahmah.updateSidebarLocation();
      }
    }

    function scheduleCitySearch() {
      if (!citySearch || !cityDropdown || !window.RahmahAPI || !window.RahmahAPI.fetchCitySuggestions) {
        return;
      }

      window.clearTimeout(citySearchTimer);
      const query = citySearch.value.trim();
      const token = citySearchToken + 1;
      citySearchToken = token;

      if (query.length < 2) {
        closeCityDropdown(citySearch, cityDropdown);
        return;
      }

      renderCityDropdown(citySearch, cityDropdown, [], "Searching…");
      citySearchTimer = window.setTimeout(async function () {
        try {
          const suggestions = await window.RahmahAPI.fetchCitySuggestions(query);
          if (token !== citySearchToken) {
            return;
          }
          renderCityDropdown(citySearch, cityDropdown, suggestions);
        } catch (error) {
          if (token === citySearchToken) {
            renderCityDropdown(citySearch, cityDropdown, [], "City suggestions are unavailable");
          }
        }
      }, 300);
    }

    if (citySearch && cityDropdown) {
      citySearch.setAttribute("aria-expanded", "false");
      citySearch.setAttribute("aria-controls", "city-dropdown");
      citySearch.setAttribute("aria-autocomplete", "list");

      citySearch.addEventListener("input", scheduleCitySearch);
      citySearch.addEventListener("focus", scheduleCitySearch);
      citySearch.addEventListener("keydown", function (event) {
        if (event.key === "Escape") {
          closeCityDropdown(citySearch, cityDropdown);
        }
        if (event.key === "ArrowDown") {
          const first = cityDropdown.querySelector("[data-city-suggestion]");
          if (first) {
            event.preventDefault();
            first.focus();
          }
        }
      });

      cityDropdown.addEventListener("click", function (event) {
        const suggestion = event.target.closest("[data-city-suggestion]");
        if (suggestion) {
          selectCity(suggestion);
        }
      });

      document.addEventListener("click", function (event) {
        if (!cityDropdown.contains(event.target) && event.target !== citySearch) {
          closeCityDropdown(citySearch, cityDropdown);
        }
      });
    }

    fillSettingsForm(form, getSettings());

    $$("[data-time-format]", form).forEach(function (button) {
      button.addEventListener("click", function () {
        setFormTimeFormat(form, button.dataset.timeFormat);
      });
    });

    $$("[data-preset-city]", form).forEach(function (button) {
      button.addEventListener("click", function () {
        const label = button.dataset.presetCity;
        form.elements.city.value = label;
        form.elements.latitude.value = button.dataset.presetLat;
        form.elements.longitude.value = button.dataset.presetLon;
        const citySearch = form.querySelector("#city-search");
        if (citySearch) {
          citySearch.value = label;
        }
        closeCityDropdown(citySearch, form.querySelector("#city-dropdown"));
        showToast(button.textContent.trim() + " selected. Save changes to apply.");
      });
    });

    const geolocateButton = $("[data-geolocate]", form);
    if (geolocateButton) {
      geolocateButton.addEventListener("click", function () {
        if (!navigator.geolocation) {
          showToast("Location services are not available in this browser.");
          return;
        }

        geolocateButton.disabled = true;
        showToast("Finding your location…");

        navigator.geolocation.getCurrentPosition(
          async function (position) {
            try {
              await setReverseGeocodedLocation(
                form,
                position.coords.latitude,
                position.coords.longitude
              );
              showToast("Location updated.");
            } catch (error) {
              showToast("Location updated, but saving failed.");
            } finally {
              geolocateButton.disabled = false;
            }
          },
          function () {
            geolocateButton.disabled = false;
            showToast("Location access was not available. Enter a city name.");
          },
          { enableHighAccuracy: true, timeout: 10000, maximumAge: 600000 }
        );
      });
    }

    const resetButton = $("[data-settings-reset]", form);
    if (resetButton) {
      resetButton.addEventListener("click", function () {
        const defaults = Object.assign({}, DEFAULT_SETTINGS);
        fillSettingsForm(form, defaults);
        saveSettings(defaults);
        if (saveState) {
          saveState.textContent = "Defaults restored · Saved on this device.";
        }
        showToast("Defaults restored.");
      });
    }

    form.addEventListener("submit", function (event) {
      event.preventDefault();

      const city = String(form.elements.city.value || "").trim();
      const latitude = Number(form.elements.latitude.value);
      const longitude = Number(form.elements.longitude.value);
      let method = Number(form.elements.method.value);
      const school = Number(form.elements.school.value);
      const timeFormat = normalizeTimeFormat(form.elements.timeFormat.value);

      if (!city) {
        const citySearch = form.querySelector("#city-search");
        showToast("Add a city label before saving.");
        if (citySearch) {
          citySearch.focus();
        }
        return;
      }

      if (!Number.isFinite(latitude) || latitude < -90 || latitude > 90) {
        showToast("Latitude must be a number between -90 and 90.");
        form.querySelector("#city-search").focus();
        return;
      }

      if (!Number.isFinite(longitude) || longitude < -180 || longitude > 180) {
        showToast("Longitude must be a number between -180 and 180.");
        form.querySelector("#city-search").focus();
        return;
      }

      if (!METHOD_NAMES[method]) {
        method = 3;
      }

      saveSettings({
        city: city,
        latitude: latitude,
        longitude: longitude,
        method: method,
        school: school === 1 ? 1 : 0,
        timeFormat: timeFormat
      });

      if (saveState) {
        saveState.textContent = "Saved just now · This device only.";
      }

      showToast("Settings saved. Prayer times will use " + city.split(",")[0] + ".");
    });
  }

  /* ---------- Qur’an library ---------- */
  function isTypingTarget(target) {
    if (!target) {
      return false;
    }
    const tag = target.tagName;
    return tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT" || target.isContentEditable;
  }

  async function initQuranLibrary() {
    const grid = $("[data-surah-grid]");
    if (!grid) {
      return;
    }

    const search = $("[data-surah-search]");
    const clearButton = $("[data-search-clear]");
    const resultCount = $("[data-surah-count]");
    const emptyState = $("[data-surah-empty]");
    let cards = [];
    const filters = $$("[data-surah-filter]");
    let activeFilter = "all";
    let query = "";

    function normalize(value) {
      return String(value || "")
        .toLowerCase()
        .replace(/[’‘'`-]/g, " ")
        .replace(/\s+/g, " ")
        .trim();
    }

    function getRevelationLabel(place) {
      return place === "madinah" ? "Medinan" : "Meccan";
    }

    function renderSurahCard(surah) {
      const number = Number(surah.id);
      const name = surah.name_simple || "Surah " + number;
      const arabic = surah.name_arabic || "";
      const meaning = surahMeaning(surah);
      const revelation = getRevelationLabel(surah.revelation_place);
      const verses = Number(surah.verses_count) || 0;
      const pages = Array.isArray(surah.pages) ? surahPages(surah.pages) : "";
      const safeNumber = Number.isFinite(number) ? number : 0;

      return (
        '<a class="surah-card" data-surah data-number="' + safeNumber + '" href="surah.html?surah=' + safeNumber + '"' +
        ' data-name="' + escapeHTML(name) + '" data-arabic="' + escapeHTML(arabic) + '"' +
        ' data-meaning="' + escapeHTML(meaning) + '" data-revelation="' + escapeHTML(revelation) + '">' +
        '<div class="surah-card__top"><span class="surah-card__number">' + escapeHTML(String(safeNumber).padStart(2, "0")) + "</span>" +
        '<span class="tag tag--quiet">' + revelation + "</span></div>" +
        '<div class="surah-card__title"><h3>' + escapeHTML(name) + '</h3><p class="surah-card__arabic" lang="ar" dir="rtl">' + escapeHTML(arabic) + "</p></div>" +
        '<p class="surah-card__meaning">' + escapeHTML(meaning) + "</p>" +
        '<div class="surah-card__meta"><span>' + verses + " ayat</span>" +
        (pages ? "<span>" + escapeHTML(pages) + "</span>" : "") +
        '<span class="surah-card__go" aria-hidden="true">Read<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M5 12h14M13 6l6 6-6 6"/></svg></span></div>' +
        "</a>"
      );
    }

    function surahMeaning(surah) {
      return (surahTranslatedName(surah) || "Surah " + surahNumber(surah)).trim();
    }

    function surahTranslatedName(surah) {
      return String((surahTranslated(surah) && surahTranslated(surah).name) || "");
    }

    function surahTranslated(surah) {
      return surah.translated_name || {};
    }

    function surahNumber(surah) {
      return Number(surah.id) || 0;
    }

    function surahPages(pages) {
      const numbers = pages.filter(function (page) { return Number.isFinite(Number(page)); }).map(Number);
      if (!numbers.length) {
        return "";
      }

      const first = numbers[0];
      const last = numbers[numbers.length - 1];
      return first === last ? "Page " + first : "Pages " + first + "-" + last;
    }

    function setSurahLoading() {
      grid.setAttribute("aria-busy", "true");
      grid.hidden = false;
      grid.innerHTML = '<p class="surah-loading"><span class="spinner" aria-hidden="true"></span>Loading all 114 surahs…</p>';
      if (resultCount) {
        resultCount.textContent = "Loading all 114 surahs…";
      }
      if (emptyState) {
        emptyState.hidden = true;
      }
    }

    function setSurahError(message) {
      grid.removeAttribute("aria-busy");
      grid.hidden = false;
      grid.innerHTML =
        '<p class="surah-loading surah-loading--error" role="alert">' + escapeHTML(message) + "</p>";
      if (resultCount) {
        resultCount.textContent = "Could not load surahs";
      }
      if (emptyState) {
        emptyState.hidden = true;
      }
    }

    async function renderSurahs() {
      setSurahLoading();

      if (!window.RahmahAPI || !window.RahmahAPI.fetchAllSurahs) {
        setSurahError("The Qur’an service did not load. Refresh and try again.");
        return;
      }

      try {
        const surahs = await window.RahmahAPI.fetchAllSurahs();
        const ordered = surahs.slice().sort(function (a, b) { return Number(a.id) - Number(b.id); });
        grid.innerHTML = ordered.map(renderSurahCard).join("");
        grid.removeAttribute("aria-busy");
      } catch (error) {
        setSurahError("The surah list could not be loaded. Check your connection and try again.");
      }
    }

    function applyFilters() {
      const needle = normalize(query);
      let visible = 0;

      if (grid.querySelector(".surah-loading--error")) {
        if (resultCount) {
          resultCount.textContent = "Could not load surahs";
        }
        if (emptyState) {
          emptyState.hidden = true;
        }
        if (clearButton) {
          clearButton.hidden = query.length === 0;
        }
        grid.hidden = false;
        return;
      }

      cards.forEach(function (card) {
        const haystack = normalize(
          [
            card.dataset.name,
            card.dataset.arabic,
            card.dataset.meaning,
            card.dataset.number,
            card.dataset.revelation
          ].join(" ")
        );
        const matchesQuery = !needle || haystack.includes(needle);
        const matchesFilter =
          activeFilter === "all" || card.dataset.revelation === activeFilter;
        const show = matchesQuery && matchesFilter;

        card.hidden = !show;
        if (show) {
          visible += 1;
        }
      });

      if (resultCount) {
        resultCount.textContent =
          visible === 0
            ? "No surahs found"
            : "Showing " + visible + (visible === 1 ? " surah" : " surahs");
      }

      if (emptyState) {
        emptyState.hidden = visible !== 0;
      }

      grid.hidden = visible === 0;

      if (clearButton) {
        clearButton.hidden = query.length === 0;
      }
    }

    function setFilter(nextFilter) {
      activeFilter = nextFilter;
      filters.forEach(function (button) {
        const isActive = button.dataset.surahFilter === activeFilter;
        button.classList.toggle("is-active", isActive);
        button.setAttribute("aria-pressed", String(isActive));
      });
    }

    function resetSearch() {
      query = "";
      if (search) {
        search.value = "";
      }
      setFilter("all");
      applyFilters();
      if (search) {
        search.focus();
      }
    }

    if (search) {
      search.addEventListener("input", function () {
        query = search.value;
        applyFilters();
      });

      search.addEventListener("keydown", function (event) {
        if (event.key === "Escape") {
          resetSearch();
          search.blur();
        }
      });
    }

    filters.forEach(function (button) {
      button.addEventListener("click", function () {
        setFilter(button.dataset.surahFilter || "all");
        applyFilters();
      });
    });

    if (clearButton) {
      clearButton.addEventListener("click", resetSearch);
    }

    const resetButton = $("[data-search-reset]");
    if (resetButton) {
      resetButton.addEventListener("click", resetSearch);
    }

    document.addEventListener("keydown", function (event) {
      if (
        event.key === "/" &&
        !event.metaKey &&
        !event.ctrlKey &&
        !event.altKey &&
        !isTypingTarget(event.target)
      ) {
        event.preventDefault();
        if (search) {
          search.focus();
        }
      }
    });

    await renderSurahs();
    cards = $$("[data-surah]", grid);
    applyFilters();
  }

  /* ---------- Dashboard ---------- */
  let dashboardTimer = null;
  let dashboardLoadToken = 0;
  let dailyAyahToken = 0;

  function setDashboardLoading(hero) {
    hero.setAttribute("aria-busy", "true");
    updateDynamicReminder([], []);

    const name = $("[data-next-prayer-name]", hero);
    const arabic = $("[data-next-prayer-arabic]", hero);
    const time = $("[data-next-prayer-time]", hero);
    const timeZone = $("[data-next-prayer-tz]", hero);
    const note = $("[data-prayer-note]", hero);
    const status = $("[data-prayer-status]");
    const rail = $("[data-prayer-rail]", hero);

    if (name) {
      name.textContent = "-";
    }
    if (arabic) {
      arabic.textContent = "-";
    }
    if (time) {
      time.textContent = "-";
    }
    if (timeZone) {
      timeZone.textContent = "";
    }
    if (note) {
      note.textContent = "Fetching today’s prayer times…";
    }
    if (status) {
      status.textContent = "Fetching today’s prayer times…";
    }

    ["[data-cd-hours]", "[data-cd-minutes]", "[data-cd-seconds]"].forEach(function (selector) {
      const element = $(selector, hero);
      if (element) {
        element.textContent = "--";
      }
    });

    if (rail) {
      rail.innerHTML = Array.from({ length: 6 }, function () {
        return (
          '<div class="rail-item is-loading">' +
            '<span class="skeleton skeleton--label"></span>' +
            '<span class="skeleton skeleton--time"></span>' +
          "</div>"
        );
      }).join("");
    }
  }

  function getPrayerTime(timings, name) {
    const list = Array.isArray(timings) ? timings : [];
    return list.find(function (prayer) {
      return prayer.name === name;
    });
  }

  let reminderTimer = 0;

  function updateDynamicReminder(todayTimings, railTimings) {
    const element = document.getElementById("dynamic-reminder");
    if (!element) {
      return;
    }

    const fajr = getPrayerTime(todayTimings, "Fajr");
    const dhuhr = getPrayerTime(todayTimings, "Dhuhr");
    const maghrib = getPrayerTime(todayTimings, "Maghrib");
    const now = Date.now();
    let message = "Seek peace in the early hours.";

    if (fajr && dhuhr && maghrib) {
      const fajrTime = fajr.date.getTime();
      const dhuhrTime = dhuhr.date.getTime();
      const maghribTime = maghrib.date.getTime();

      if (now < fajrTime) {
        message = "Seek peace in the early hours.";
      } else if (now < dhuhrTime) {
        message = "May Allah put barakah in your morning.";
      } else if (now < maghribTime) {
        message = "Pause, breathe, and remember Allah.";
      } else {
        message = "End your day in gratitude.";
      }
    } else if (Array.isArray(todayTimings) && todayTimings.length) {
      message = "May Allah put barakah in your morning.";
    }

    window.clearTimeout(reminderTimer);
    element.classList.add("is-changing");
    reminderTimer = window.setTimeout(function () {
      element.textContent = message;
      element.classList.remove("is-changing");
    }, 140);
  }

  function renderPrayerRail(rail, timings, nextKey, timeFormat) {
    if (!rail) {
      return;
    }

    const now = Date.now();
    rail.innerHTML = timings
      .map(function (prayer) {
        const isNext = prayer.key === nextKey;
        const isPast = !isNext && prayer.date.getTime() <= now;

        return (
          '<div class="rail-item' +
            (isNext ? " is-next" : "") +
            (isPast ? " is-past" : "") +
            (prayer.isPrayer ? "" : " is-info") +
          '">' +
            '<p class="rail-item__label">' +
              escapeHTML(prayer.name) +
              (isNext ? '<span class="rail-item__badge">Next</span>' : "") +
            "</p>" +
            '<p class="rail-item__time">' + formatClock(prayer.time, timeFormat) + "</p>" +
          "</div>"
        );
      })
      .join("");
  }

  function startDashboardCountdown(hero, nextPrayer, options) {
    window.clearInterval(dashboardTimer);
    dashboardTimer = null;

    const hoursElement = $("[data-cd-hours]", hero);
    const minutesElement = $("[data-cd-minutes]", hero);
    const secondsElement = $("[data-cd-seconds]", hero);
    const countdownElement = $("[data-countdown]", hero);

    function tick() {
      const remaining = nextPrayer.date.getTime() - Date.now();

      if (remaining <= 0) {
        window.clearInterval(dashboardTimer);
        dashboardTimer = null;
        loadDashboardPrayerTimes(getSettings());
        return;
      }

      const totalSeconds = Math.floor(remaining / 1000);
      const hours = Math.floor(totalSeconds / 3600);
      const minutes = Math.floor((totalSeconds % 3600) / 60);
      const seconds = totalSeconds % 60;

      if (hoursElement) {
        hoursElement.textContent = pad2(hours);
      }
      if (minutesElement) {
        minutesElement.textContent = pad2(minutes);
      }
      if (secondsElement) {
        secondsElement.textContent = pad2(seconds);
      }
      if (countdownElement) {
        countdownElement.setAttribute(
          "aria-label",
          "Time remaining until " + nextPrayer.name + ": " + hours + " hours and " + minutes + " minutes"
        );
      }
    }

    tick();
    dashboardTimer = window.setInterval(tick, 1000);
  }

  function updatePrayerStatus(context) {
    const status = $("[data-prayer-status]");
    if (!status) {
      return;
    }

    const cachedTime = formatUpdatedTime(context.cachedAt);

    if (context.stale) {
      status.textContent =
        "Offline · Saved times" + (cachedTime ? " from " + cachedTime : "");
    } else if (context.fromCache) {
      status.textContent =
        "Saved times" + (cachedTime ? " · Updated " + cachedTime : "");
    } else {
      status.textContent =
        "Updated " +
        formatUpdatedTime(Date.now()) +
        (context.isTomorrow ? " · Tomorrow’s times" : " · Today’s times");
    }
  }

  function renderPrayerError(hero, error) {
    window.clearInterval(dashboardTimer);
    dashboardTimer = null;
    updateDynamicReminder([], []);
    hero.removeAttribute("aria-busy");

    const name = $("[data-next-prayer-name]", hero);
    const arabic = $("[data-next-prayer-arabic]", hero);
    const time = $("[data-next-prayer-time]", hero);
    const timeZone = $("[data-next-prayer-tz]", hero);
    const note = $("[data-prayer-note]", hero);
    const status = $("[data-prayer-status]");
    const rail = $("[data-prayer-rail]", hero);

    if (name) {
      name.textContent = "Unavailable";
    }
    if (arabic) {
      arabic.textContent = "-";
    }
    if (time) {
      time.textContent = "-";
    }
    if (timeZone) {
      timeZone.textContent = "";
    }
    if (note) {
      note.textContent = "We couldn’t reach the prayer service. Check your connection and try again.";
    }
    if (status) {
      status.textContent = "Prayer times unavailable · Check your connection";
    }

    ["[data-cd-hours]", "[data-cd-minutes]", "[data-cd-seconds]"].forEach(function (selector) {
      const element = $(selector, hero);
      if (element) {
        element.textContent = "--";
      }
    });

    if (rail) {
      rail.innerHTML =
        '<div class="rail-message">' +
          "<p>Prayer times are temporarily unavailable. Your saved settings are safe.</p>" +
          '<button class="btn btn--ghost" type="button" data-retry-prayers>Try again</button>' +
        "</div>";
    }

    console.warn("Rahmah prayer times:", error);
  }

  async function loadDashboardPrayerTimes(settings) {
    const hero = $("[data-prayer-hero]");
    if (!hero || !window.RahmahAPI) {
      return;
    }

    const token = dashboardLoadToken + 1;
    dashboardLoadToken = token;
    setDashboardLoading(hero);

    try {
      const todayResponse = await window.RahmahAPI.getTimings({
        latitude: settings.latitude,
        longitude: settings.longitude,
        method: settings.method,
        school: settings.school
      });

      if (token !== dashboardLoadToken) {
        return;
      }

      const todayData = todayResponse.data;
      const timeZone =
        (todayData.meta && todayData.meta.timezone) ||
        Intl.DateTimeFormat().resolvedOptions().timeZone;

      renderDates(timeZone);

      const todayTimings = parseTimings(todayData);
      let railTimings = todayTimings;
      let nextPrayer = todayTimings.find(function (prayer) {
        return prayer.isPrayer && prayer.date.getTime() > Date.now();
      });
      let isTomorrow = false;

      if (!nextPrayer) {
        const tomorrowDate = addDaysToApiDate(todayData.date.gregorian.date, 1);

        if (tomorrowDate) {
          const tomorrowResponse = await window.RahmahAPI.getTimings({
            latitude: settings.latitude,
            longitude: settings.longitude,
            method: settings.method,
            school: settings.school,
            date: tomorrowDate
          });

          if (token !== dashboardLoadToken) {
            return;
          }

          railTimings = parseTimings(tomorrowResponse.data);
          nextPrayer = railTimings.find(function (prayer) {
            return prayer.isPrayer;
          });
          isTomorrow = true;
        }
      }

      if (!nextPrayer) {
        throw new Error("No upcoming prayer could be calculated.");
      }

      const name = $("[data-next-prayer-name]", hero);
      const arabic = $("[data-next-prayer-arabic]", hero);
      const time = $("[data-next-prayer-time]", hero);
      const timeZoneElement = $("[data-next-prayer-tz]", hero);
      const note = $("[data-prayer-note]", hero);
      const rail = $("[data-prayer-rail]", hero);
      const timeZoneAbbr = getTimeZoneAbbr(nextPrayer.date, timeZone);

      if (name) {
        name.textContent = nextPrayer.name;
      }
      if (arabic) {
        arabic.textContent = nextPrayer.arabic;
      }
      if (time) {
        time.textContent = formatClock(nextPrayer.time, settings.timeFormat);
      }
      if (timeZoneElement) {
        timeZoneElement.textContent = timeZoneAbbr;
      }
      if (note) {
        note.textContent =
          nextPrayer.name +
          " begins " +
          (isTomorrow ? "tomorrow" : "today") +
          " at " +
          formatClock(nextPrayer.time, settings.timeFormat) +
          (timeZoneAbbr ? " " + timeZoneAbbr : "");
      }

      renderPrayerRail(rail, railTimings, nextPrayer.key, settings.timeFormat);
      updateDynamicReminder(todayTimings, railTimings);
      if (rail) {
        rail.setAttribute(
          "aria-label",
          isTomorrow ? "Prayer times for tomorrow" : "Prayer times for today"
        );
      }
      startDashboardCountdown(hero, nextPrayer, {
        isTomorrow: isTomorrow,
        timeFormat: settings.timeFormat
      });
      updatePrayerStatus({
        fromCache: todayResponse.fromCache,
        stale: todayResponse.stale,
        cachedAt: todayResponse.cachedAt,
        isTomorrow: isTomorrow
      });

      hero.removeAttribute("aria-busy");
    } catch (error) {
      if (token !== dashboardLoadToken) {
        return;
      }
      renderPrayerError(hero, error);
    }
  }

  /* ---------- Daily ayah ---------- */
  function setAyahStatus(card, message) {
    const element = $("[data-ayah-status]", card);
    if (element) {
      element.textContent = message;
    }
  }

  function setAyahLoading(card) {
    card.setAttribute("aria-busy", "true");
    $("[data-ayah-content]", card).hidden = true;
    $("[data-ayah-error]", card).hidden = true;
    $("[data-ayah-loading]", card).hidden = false;
    setAyahStatus(card, "Fetching a verse…");
  }

  function renderDailyAyah(card, ayah) {
    $("[data-ayah-arabic]", card).textContent = ayah.arabic;
    $("[data-ayah-translation]", card).textContent = ayah.english;
    $("[data-ayah-reference]", card).textContent = ayah.reference;
    $("[data-ayah-index]", card).textContent = String(ayah.chapterNumber);

    const reflection = $("[data-ayah-reflection]", card);
    if (reflection) {
      reflection.textContent =
        ayah.chapterName +
        " · " +
        ayah.translationName +
        " · " +
        ayah.verseKey;
    }

    const link = $("[data-ayah-link]", card);
    if (link) {
      link.setAttribute(
        "href",
        "surah.html?surah=" + encodeURIComponent(ayah.chapterNumber)
      );
    }

    $("[data-ayah-content]", card).hidden = false;
    $("[data-ayah-loading]", card).hidden = true;
    $("[data-ayah-error]", card).hidden = true;
    card.removeAttribute("aria-busy");
    setAyahStatus(card, "Verse loaded: " + ayah.reference + ".");
  }

  function renderAyahError(card, message) {
    $("[data-ayah-content]", card).hidden = true;
    $("[data-ayah-loading]", card).hidden = true;
    $("[data-ayah-error]", card).hidden = false;
    const copy = card.querySelector(".ayah-card__error-copy");
    if (copy) {
      copy.textContent = message;
    }
    card.removeAttribute("aria-busy");
    setAyahStatus(card, "The verse could not be loaded.");
  }

  async function loadDailyAyah() {
    const card = $("[data-daily-ayah]");
    if (!card) {
      return;
    }

    if (!window.RahmahAPI || !window.RahmahAPI.getRandomAyah) {
      renderAyahError(card, "The Qur’an service did not load. Refresh the page and try again.");
      return;
    }

    const token = dailyAyahToken + 1;
    dailyAyahToken = token;
    setAyahLoading(card);

    try {
      const ayah = await window.RahmahAPI.getRandomAyah();
      if (token !== dailyAyahToken) {
        return;
      }
      renderDailyAyah(card, ayah);
    } catch (error) {
      if (token !== dailyAyahToken) {
        return;
      }
      renderAyahError(card, "We couldn’t reach the Qur’an service. Check your connection and try again.");
      console.warn("Rahmah daily ayah:", error);
    }
  }

  function initDailyAyah() {
    const card = $("[data-daily-ayah]");
    if (!card) {
      return;
    }

    loadDailyAyah();

    document.addEventListener("click", function (event) {
      if (event.target.closest("[data-retry-ayah]")) {
        loadDailyAyah();
      }
    });
  }

  function initDashboard() {
    initDailyAyah();

    const hero = $("[data-prayer-hero]");
    if (!hero) {
      return;
    }

    const settings = getSettings();
    updateLocationLabels(settings);
    renderQibla(settings);
    renderDates();
    updateDynamicReminder([], []);
    loadDashboardPrayerTimes(settings);

    document.addEventListener("click", function (event) {
      if (event.target.closest("[data-retry-prayers]")) {
        loadDashboardPrayerTimes(getSettings());
      }
    });

    window.addEventListener("storage", function (event) {
      if (event.key !== STORAGE_KEYS.settings && event.key !== STORAGE_KEYS.timeFormat) {
        return;
      }

      const nextSettings = getSettings();
      updateLocationLabels(nextSettings);
      renderQibla(nextSettings);
      loadDashboardPrayerTimes(nextSettings);
    });

    window.addEventListener("rahmah:settings", function (event) {
      const nextSettings = event.detail || getSettings();
      updateLocationLabels(nextSettings);
      renderQibla(nextSettings);
    });
  }

  /* ---------- Zakat calculator ---------- */
  const NISAB_USD = 5000;
  const ZAKAT_RATE = 0.025;
  const GOLD_USD_PER_GRAM = 60;
  const SILVER_USD_PER_GRAM = 0.75;

  function formatMoney(value) {
    try {
      return new Intl.NumberFormat("en-US", {
        style: "currency",
        currency: "USD"
      }).format(Number.isFinite(value) ? value : 0);
    } catch (error) {
      return "$" + (Number.isFinite(value) ? value : 0).toFixed(2);
    }
  }

  function readAssetValue(formData, name) {
    const value = Number(formData.get(name));
    return Number.isFinite(value) && value > 0 ? value : 0;
  }

  function calculateZakat(form) {
    if (!form.reportValidity()) {
      return;
    }

    const data = new FormData(form);
    const cash = readAssetValue(data, "cash");
    const investments = readAssetValue(data, "investments");
    const goldGrams = readAssetValue(data, "gold");
    const silverGrams = readAssetValue(data, "silver");
    const goldValue = goldGrams * GOLD_USD_PER_GRAM;
    const silverValue = silverGrams * SILVER_USD_PER_GRAM;
    const total = cash + investments + goldValue + silverValue;
    const obligatory = total > NISAB_USD;
    const zakatDue = obligatory ? total * ZAKAT_RATE : 0;

    const result = $("[data-zakat-result]", form);
    if (!result) {
      return;
    }

    result.querySelector("[data-zakat-total]").textContent = formatMoney(total);
    result.querySelector("[data-zakat-due]").textContent = formatMoney(zakatDue);
    result.querySelector("[data-zakat-gold-value]").textContent = formatMoney(goldValue);
    result.querySelector("[data-zakat-silver-value]").textContent = formatMoney(silverValue);
    result.querySelector("[data-zakat-message]").textContent = obligatory
      ? "Zakat is obligatory: total assets exceed the static $5,000 Nisab. Zakat due is 2.5% of total assets."
      : "Zakat is not obligatory: total assets are below the static $5,000 Nisab.";
    result.classList.toggle("zakat-result--obligatory", obligatory);
    result.classList.toggle("zakat-result--below", !obligatory);
    result.hidden = false;
  }

  function initZakatCalculator() {
    const form = $("[data-zakat-form]");
    if (!form) {
      return;
    }

    form.addEventListener("submit", function (event) {
      event.preventDefault();
      calculateZakat(form);
    });
  }

  function registerServiceWorker() {
    if (!("serviceWorker" in navigator)) {
      return;
    }

    function register() {
      navigator.serviceWorker
        .register("service-worker.js")
        .catch(function (error) {
          console.warn("Rahmah service worker registration failed:", error);
        });
    }

    if (document.readyState === "complete") {
      register();
    } else {
      window.addEventListener("load", register, { once: true });
    }
  }

  /* ---------- PWA install prompt ---------- */
  let deferredInstallPrompt = null;

  function isStandalone() {
    return (
      window.navigator.standalone === true ||
      (window.matchMedia &&
        window.matchMedia("(display-mode: standalone)").matches)
    );
  }

  function updateInstallButtons() {
    const canInstall = Boolean(deferredInstallPrompt) && !isStandalone();
    $$("[data-install-app]").forEach(function (button) {
      button.hidden = !canInstall;
    });
  }

  async function promptInstall() {
    if (!deferredInstallPrompt) {
      return;
    }

    const event = deferredInstallPrompt;

    try {
      await event.prompt();
      await event.userChoice;
    } catch (error) {} finally {
      deferredInstallPrompt = null;
      updateInstallButtons();
    }
  }

  function initInstallPrompt() {
    window.addEventListener("beforeinstallprompt", function (event) {
      event.preventDefault();
      deferredInstallPrompt = event;
      updateInstallButtons();
    });

    document.addEventListener("click", function (event) {
      if (event.target.closest("[data-install-app]")) {
        promptInstall();
      }
    });

    window.addEventListener("appinstalled", function () {
      deferredInstallPrompt = null;
      updateInstallButtons();
      showToast("Rahmah installed.");
    });

    updateInstallButtons();
  }

  /* ---------- Boot ---------- */
  function init() {
    renderNavigation();
    updateSidebarLocation();
    initYear();
    initTheme();
    initDashboard();
    initSettingsPage();
    initQuranLibrary();
    initZakatCalculator();
    initHalalScanner();
    initQiblaCompass();
    initInstallPrompt();
    registerServiceWorker();

    window.addEventListener("storage", function (event) {
      if (event.key === STORAGE_KEYS.settings) {
        updateSidebarLocation();
      }
    });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }

  window.Rahmah = {
    storageKeys: STORAGE_KEYS,
    defaultSettings: DEFAULT_SETTINGS,
    methodNames: METHOD_NAMES,
    methodShort: METHOD_SHORT,
    getSettings: getSettings,
    getMethodName: getMethodName,
    getMethodShort: getMethodShort,
    updateSidebarLocation: updateSidebarLocation,
    escapeHTML: escapeHTML,
    applyTheme: applyTheme,
    toast: showToast,
    renderDates: renderDates,
    $: $,
    $$: $$
  };
})();
