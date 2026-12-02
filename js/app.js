/* ==========================================================================
   Rahmah — application shell
   Shared state, navigation, and page-level behaviour.
   ========================================================================== */

(function () {
  "use strict";

  /* ---------- Constants ---------- */
  const STORAGE_KEYS = {
    theme: "rahmah:theme",
    settings: "rahmah:settings"
  };

  const DEFAULT_SETTINGS = {
    city: "Copenhagen, Denmark",
    latitude: 55.6761,
    longitude: 12.5683,
    method: 3,
    school: 0,
    timeFormat: "24"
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

  const NAV_ITEMS = [
    { id: "dashboard", href: "index.html", label: "Dashboard", shortLabel: "Home", icon: "home" },
    { id: "quran", href: "quran.html", label: "The Qur’an", shortLabel: "Qur’an", icon: "book" },
    { id: "hadith", href: "hadith.html", label: "Hadith", shortLabel: "Hadith", icon: "scroll" },
    { id: "tools", href: "tools.html", label: "Tools", shortLabel: "Tools", icon: "compass" },
    { id: "settings", href: "settings.html", label: "Settings", shortLabel: "Settings", icon: "sliders" }
  ];

  const ICONS = {
    home: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3.5 10.5 12 3l8.5 7.5"/><path d="M5.5 9.5V21h13V9.5"/><path d="M9.5 21v-6.5h5V21"/></svg>',
    book: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 6.5C10 4.5 6.5 4 3 4.5v14c3.5-.5 7 0 9 2 2-2 5.5-2.5 9-2v-14C17.5 4 14 4.5 12 6.5Z"/><path d="M12 6.5v14"/></svg>',
    scroll: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 4h11a3 3 0 0 1 3 3v13H8a3 3 0 0 1-3-3V4Z"/><path d="M8 20a3 3 0 0 1 0-6h11M9 8h6M9 11h4"/></svg>',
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

  function getSettings() {
    try {
      const raw = localStorage.getItem(STORAGE_KEYS.settings);
      if (!raw) {
        return Object.assign({}, DEFAULT_SETTINGS);
      }
      const parsed = JSON.parse(raw);
      return Object.assign({}, DEFAULT_SETTINGS, parsed);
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
        '<a class="brand sidebar__brand" href="index.html" aria-label="Rahmah — home">' +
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
          '<p class="sidebar__signature">Phase 1 · Foundation</p>' +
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

  /* ---------- Boot ---------- */
  function init() {
    renderNavigation();
    updateSidebarLocation();
    initYear();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }

  /* Shared surface for later Phase 1 modules. */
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
    $: $,
    $$: $$
  };
})();
