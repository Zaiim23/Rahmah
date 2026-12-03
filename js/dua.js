/* ==========================================================================
   Rahmah - Dua & Dhikr
   Static, curated adhkar with a persistent per-item counter.
   ========================================================================== */

(function () {
  "use strict";

  const STORAGE_KEY = "rahmah:dhikr-counts";
  const CATEGORY_LABELS = {
    morning: "Morning",
    evening: "Evening",
    daily: "Daily"
  };

  const state = {
    categories: [
      { id: "morning", label: "Morning" },
      { id: "evening", label: "Evening" },
      { id: "daily", label: "Daily" }
    ],
    duas: [],
    activeCategory: "morning",
    counts: {},
    loaded: false
  };

  const refs = {};

  function $(selector) {
    return document.querySelector(selector);
  }

  function escapeHTML(value) {
    if (window.Rahmah && window.Rahmah.escapeHTML) {
      return window.Rahmah.escapeHTML(value);
    }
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

  function toast(message) {
    if (window.Rahmah && window.Rahmah.toast) {
      window.Rahmah.toast(message);
    }
  }

  function loadCounts() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      const parsed = raw ? JSON.parse(raw) : {};
      state.counts = parsed && typeof parsed === "object" ? parsed : {};
    } catch (error) {
      state.counts = {};
    }
  }

  function saveCounts() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state.counts));
    } catch (error) {}
  }

  function getCount(id) {
    const value = Number(state.counts[id]);
    return Number.isFinite(value) && value > 0 ? Math.floor(value) : 0;
  }

  function setStatus(message) {
    if (refs.status) {
      refs.status.textContent = message;
    }
  }

  function renderCategoryTabs() {
    if (!refs.tabs) {
      return;
    }

    const activeCategory = state.categories.find(function (category) {
      return category.id === state.activeCategory;
    }) || state.categories[0] || { id: "morning", label: "Morning" };
    const activeLabel =
      activeCategory.label || CATEGORY_LABELS[activeCategory.id] || activeCategory.id;

    const tabs = state.categories
      .map(function (category) {
        const selected = category.id === state.activeCategory;
        const label = category.label || CATEGORY_LABELS[category.id] || category.id;
        const count = state.duas.filter(function (dua) {
          return isInCategory(dua, category.id);
        }).length;

        return (
          '<button class="dua-tab" type="button" id="dua-tab-' +
          escapeHTML(category.id) +
          '" aria-pressed="' +
          (selected ? "true" : "false") +
          '" aria-controls="dua-panel" data-category="' +
          escapeHTML(category.id) +
          '">' +
          escapeHTML(label) +
          '<span class="dua-tab__count" aria-hidden="true">' +
          count +
          "</span>" +
          "</button>"
        );
      })
      .join("");

    refs.tabs.innerHTML =
      '<div class="dua-category-tabs" role="group" aria-label="Dua categories">' + tabs + "</div>" +
      '<button class="dua-reset" type="button" data-reset-active aria-label="Reset ' +
      escapeHTML(activeLabel) + ' Dhikr Count">Reset ' + escapeHTML(activeLabel) + " Dhikr Count</button>";
  }

  function isInCategory(dua, category) {
    if (Array.isArray(dua.categories)) {
      return dua.categories.indexOf(category) !== -1;
    }
    return dua.category === category;
  }

  function resetCategory(category) {
    const ids = state.duas
      .filter(function (dua) { return isInCategory(dua, category); })
      .map(function (dua) { return dua.id; });

    ids.forEach(function (id) {
      delete state.counts[id];
    });

    saveCounts();
    renderList();
    setStatus("Reset counts for " + (CATEGORY_LABELS[category] || category) + ".");
  }

  function getVisibleDuas() {
    return state.duas.filter(function (dua) {
      return isInCategory(dua, state.activeCategory);
    });
  }

  function renderList() {
    if (!refs.list) {
      return;
    }

    const visible = getVisibleDuas();

    if (!visible.length) {
      refs.list.innerHTML =
        '<p class="dua-empty">No adhkar in this category yet.</p>';
      return;
    }

    refs.list.innerHTML = visible
      .map(function (dua, index) {
        const count = getCount(dua.id);
        const repeat = Number(dua.repeat) > 0 ? Number(dua.repeat) : null;
        const targetLabel = repeat ? " / " + repeat : "";
        const categoryLabel =
          CATEGORY_LABELS[state.activeCategory] || state.activeCategory;
        const reference = dua.reference || "";
        const type = dua.type === "dhikr" ? "Dhikr" : "Dua";

        return (
          '<article class="dua-card" data-dua-id="' +
          escapeHTML(dua.id) +
          '">' +
          '<header class="dua-card__head">' +
          '<span class="dua-card__index" aria-hidden="true">' +
          String(index + 1).padStart(2, "0") +
          "</span>" +
          "<div class=\"dua-card__title-wrap\">" +
          '<p class="eyebrow">' +
          escapeHTML(categoryLabel) +
          "</p>" +
          "<h3>" +
          escapeHTML(dua.title || "Dua") +
          "</h3>" +
          "</div>" +
          '<span class="dua-card__type">' +
          type +
          "</span>" +
          "</header>" +
          '<p class="dua-card__arabic" lang="ar" dir="rtl">' +
          escapeHTML(dua.arabic || "") +
          "</p>" +
          (dua.transliteration
            ? '<p class="dua-card__transliteration">' +
              escapeHTML(dua.transliteration) +
              "</p>"
            : "") +
          '<blockquote class="dua-card__translation">' +
          escapeHTML(dua.english || dua.translation || "") +
          "</blockquote>" +
          '<footer class="dua-card__foot">' +
          (reference
            ? '<p class="dua-card__reference">' + escapeHTML(reference) + "</p>"
            : '<p class="dua-card__reference">' + type + "</p>") +
          '<button class="dhikr-counter" type="button" data-counter data-dua-id="' +
          escapeHTML(dua.id) +
          '" title="Tap to count">' +
          '<span class="sr-only">Increment count for ' +
          escapeHTML(dua.title || "dua") +
          "</span>" +
          '<span class="dhikr-counter__label" aria-hidden="true">Count</span>' +
          '<span class="dhikr-counter__count" aria-live="polite" data-counter-count>' +
          count +
          "</span>" +
          '<span class="dhikr-counter__target" aria-hidden="true" data-counter-target>' +
          escapeHTML(targetLabel) +
          "</span>" +
          "</button>" +
          "</footer>" +
          "</article>"
        );
      })
      .join("");

    if (refs.count) {
      refs.count.textContent =
        visible.length +
        " adhkar · " +
        state.duas.length +
        " total";
    }
  }

  function updateCounter(button) {
    const id = button.dataset.duaId;
    if (!id) {
      return;
    }

    const next = getCount(id) + 1;
    state.counts[id] = next;
    saveCounts();

    const card = button.closest(".dua-card");
    const countElement = button.querySelector("[data-counter-count]");
    if (countElement) {
      countElement.textContent = String(next);
    }

    if (card) {
      card.classList.add("is-counted");
      window.setTimeout(function () {
        card.classList.remove("is-counted");
      }, 220);
    }
  }

  function setActiveCategory(category) {
    const known = state.categories.some(function (item) {
      return item.id === category;
    });

    if (!known) {
      return;
    }

    state.activeCategory = category;
    renderCategoryTabs();
    renderList();

    const panel = refs.panel;
    if (panel) {
      panel.setAttribute("aria-labelledby", "dua-tab-" + category);
    }

    const label =
      CATEGORY_LABELS[category] ||
      (state.categories.find(function (item) { return item.id === category; }) || {}).label ||
      category;
    setStatus("Showing " + label + " adhkar.");
  }

  function setLoading() {
    if (refs.section) {
      refs.section.setAttribute("aria-busy", "true");
    }
    if (refs.loading) {
      refs.loading.hidden = false;
    }
    if (refs.error) {
      refs.error.hidden = true;
    }
    if (refs.list) {
      refs.list.hidden = true;
      refs.list.innerHTML = "";
    }
    if (refs.tabs) {
      refs.tabs.setAttribute("aria-busy", "true");
    }
    setStatus("Loading adhkar…");
  }

  function renderLoaded() {
    state.loaded = true;
    if (refs.section) {
      refs.section.removeAttribute("aria-busy");
    }
    if (refs.loading) {
      refs.loading.hidden = true;
    }
    if (refs.error) {
      refs.error.hidden = true;
    }
    if (refs.list) {
      refs.list.hidden = false;
    }
    if (refs.tabs) {
      refs.tabs.removeAttribute("aria-busy");
    }
    renderCategoryTabs();
    renderList();
    setStatus("Adhkar loaded.");
  }

  function renderError(error) {
    if (refs.section) {
      refs.section.removeAttribute("aria-busy");
    }
    if (refs.loading) {
      refs.loading.hidden = true;
    }
    if (refs.error) {
      refs.error.hidden = false;
    }
    if (refs.list) {
      refs.list.hidden = true;
    }
    if (refs.tabs) {
      refs.tabs.removeAttribute("aria-busy");
    }
    setStatus("Adhkar could not be loaded.");
    console.warn("Rahmah dua page:", error);
    toast("The adhkar could not be loaded.");
  }

  async function loadDuas() {
    setLoading();

    try {
      const response = await fetch("data/duas.json", { credentials: "same-origin" });
      if (!response.ok) {
        throw new Error("The adhkar data could not be read.");
      }

      const data = await response.json();
      if (!Array.isArray(data.duas)) {
        throw new Error("The adhkar data is not in the expected format.");
      }

      state.duas = data.duas;
      state.categories = Array.isArray(data.categories) && data.categories.length
        ? data.categories
        : state.categories;

      if (!state.categories.some(function (category) { return category.id === state.activeCategory; })) {
        state.activeCategory = state.categories[0].id;
      }

      renderLoaded();
    } catch (error) {
      renderError(error);
    }
  }

  function init() {
    refs.section = $("[data-dua-section]");
    refs.tabs = $("[data-dua-tabs]");
    refs.panel = $("[data-dua-panel]");
    refs.list = $("[data-dua-list]");
    refs.loading = $("[data-dua-loading]");
    refs.error = $("[data-dua-error]");
    refs.status = $("[data-dua-status]");
    refs.count = $("[data-dua-count]");

    if (!refs.section) {
      return;
    }

    loadCounts();

    refs.tabs && refs.tabs.addEventListener("click", function (event) {
      const resetButton = event.target.closest("[data-reset-active]");
      if (resetButton) {
        resetCategory(state.activeCategory);
        return;
      }

      const button = event.target.closest("[data-category]");
      if (!button) {
        return;
      }
      setActiveCategory(button.dataset.category);
    });

    refs.list && refs.list.addEventListener("click", function (event) {
      const button = event.target.closest("[data-counter]");
      if (!button || button.disabled) {
        return;
      }
      updateCounter(button);
    });

    const retry = $("[data-dua-retry]");
    if (retry) {
      retry.addEventListener("click", loadDuas);
    }

    loadDuas();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
