/* ==========================================================================
   Rahmah - Hadith library
   Loads live collection indexes and opens a random narration from any book.
   ========================================================================== */

(function () {
  "use strict";

  const PROPHET = "The Prophet Muhammad ﷺ";

  const state = {
    collections: [],
    currentSlug: "bukhari",
    currentHadith: null,
    expanded: false,
    requestToken: 0,
    collectionToken: 0
  };

  const refs = {};

  function $(selector) {
    return document.querySelector(selector);
  }

  function $$(selector, scope) {
    return Array.from((scope || document).querySelectorAll(selector));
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

  function pad(value) {
    return String(value).padStart(2, "0");
  }

  function formatCount(value) {
    const number = Number(value);
    return Number.isFinite(number) ? number.toLocaleString("en-US") : "-";
  }

  function prefersReducedMotion() {
    return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  }

  function setStatus(message) {
    if (refs.status) {
      refs.status.textContent = message;
    }
  }

  function getCollection(slug) {
    const source = state.collections.length
      ? state.collections
      : (window.RahmahAPI && window.RahmahAPI.hadithCollections) || [];

    return source.find(function (collection) {
      return collection.slug === slug;
    });
  }

  /* ---------- Rendering ---------- */
  function renderParagraphs(element, paragraphs, fallback) {
    if (!element) {
      return;
    }

    const items = Array.isArray(paragraphs)
      ? paragraphs.filter(function (paragraph) {
          return Boolean(paragraph);
        })
      : [];

    if (!items.length) {
      element.innerHTML = "<p>" + escapeHTML(fallback) + "</p>";
      return;
    }

    element.innerHTML = items
      .map(function (paragraph) {
        return "<p>" + escapeHTML(paragraph) + "</p>";
      })
      .join("");
  }

  function normalizeNarrator(value) {
    const narrator = String(value || "")
      .replace(/\s+/g, " ")
      .trim();

    if (!narrator || narrator.length > 70) {
      return "";
    }

    if (/^(it|that|this|he|she|they|we|a man|a woman)\b/i.test(narrator)) {
      return "";
    }

    if (/^(the prophet|the messenger|allah['’]s messenger|the apostle)\b/i.test(narrator)) {
      return PROPHET;
    }

    return narrator;
  }

  function getChapterLabel(hadith) {
    const title = String(hadith.chapterTitle || "").trim();

    if (title && !/^(chapter|book)(\s+\d+)?$/i.test(title)) {
      return title;
    }

    return hadith.bookNumber ? "Book " + hadith.bookNumber : hadith.collection;
  }

  function renderGrade(hadith) {
    if (!refs.grade) {
      return;
    }

    if (hadith.grade && hadith.grade.grade) {
      const label = hadith.grade.scholar
        ? hadith.grade.grade + " · " + hadith.grade.scholar
        : hadith.grade.grade;
      refs.grade.textContent = label;
      refs.grade.className =
        "tag " + (/sahih|hasan/i.test(hadith.grade.grade) ? "tag--accent" : "tag--quiet");
    } else {
      refs.grade.textContent = "Grade not listed";
      refs.grade.className = "tag tag--quiet";
    }

    refs.grade.hidden = false;
  }

  function updateActiveCollection() {
    if (!refs.list) {
      return;
    }

    $$("[data-collection]", refs.list).forEach(function (button) {
      const active = button.dataset.collection === state.currentSlug;
      button.classList.toggle("is-active", active);

      if (active) {
        button.setAttribute("aria-current", "true");
      } else {
        button.removeAttribute("aria-current");
      }
    });
  }

  function toggleExpanded() {
    if (!refs.body || !refs.expand) {
      return;
    }

    state.expanded = !state.expanded;
    refs.body.classList.toggle("is-collapsed", !state.expanded);
    refs.expand.setAttribute("aria-expanded", state.expanded ? "true" : "false");

    if (refs.expandLabel) {
      refs.expandLabel.textContent = state.expanded
        ? "Show less"
        : "Read full narration";
    }
  }

  function renderHadith(hadith) {
    state.currentHadith = hadith;
    state.currentSlug = hadith.collectionSlug || state.currentSlug;

    const arabic = Array.isArray(hadith.arabic)
      ? hadith.arabic.filter(Boolean).join(" ")
      : "";

    renderParagraphs(
      refs.english,
      hadith.english,
      "The English text is unavailable for this narration."
    );

    if (refs.arabic) {
      refs.arabic.textContent = arabic;
      refs.arabic.hidden = !arabic;
    }

    if (refs.content) {
      refs.content.classList.toggle("hadith-featured__grid--single", !arabic);
    }

    const englishText = Array.isArray(hadith.english)
      ? hadith.english.join(" ")
      : "";
    const totalLength = englishText.length + arabic.length;
    const collapsible = totalLength > 1100;

    state.expanded = false;

    if (refs.body) {
      refs.body.classList.toggle("is-collapsed", collapsible);
    }

    if (refs.expand) {
      refs.expand.hidden = !collapsible;
      refs.expand.setAttribute("aria-expanded", "false");
    }

    if (refs.expandLabel) {
      refs.expandLabel.textContent = "Read full narration";
    }

    if (refs.narrator) {
      const narrator = normalizeNarrator(hadith.narrator);
      if (narrator) {
        refs.narrator.textContent =
          narrator === PROPHET ? narrator : "Narrated by " + narrator;
        refs.narrator.hidden = false;
      } else {
        refs.narrator.textContent = "";
        refs.narrator.hidden = true;
      }
    }

    if (refs.reference) {
      refs.reference.textContent =
        hadith.collection +
        (hadith.hadithNumber ? " " + hadith.hadithNumber : "");
    }

    if (refs.chapter) {
      refs.chapter.textContent = getChapterLabel(hadith);
    }

    if (refs.eyebrow) {
      refs.eyebrow.textContent = "A narration at random";
    }

    renderGrade(hadith);

    if (refs.content) {
      refs.content.hidden = false;
    }
    if (refs.loading) {
      refs.loading.hidden = true;
    }
    if (refs.error) {
      refs.error.hidden = true;
    }
    if (refs.card) {
      refs.card.removeAttribute("aria-busy");
    }
    if (refs.shuffle) {
      refs.shuffle.disabled = false;
    }

    updateActiveCollection();

    setStatus(
      "Showing " +
        hadith.collection +
        (hadith.hadithNumber ? " " + hadith.hadithNumber : "") +
        "."
    );
  }

  function renderError(message) {
    if (refs.content) {
      refs.content.hidden = true;
    }
    if (refs.loading) {
      refs.loading.hidden = true;
    }
    if (refs.error) {
      refs.error.hidden = false;
    }
    if (refs.errorMessage) {
      refs.errorMessage.textContent = message;
    }
    if (refs.card) {
      refs.card.removeAttribute("aria-busy");
    }
    if (refs.shuffle) {
      refs.shuffle.disabled = true;
    }
    if (refs.grade) {
      refs.grade.hidden = true;
    }
    if (refs.expand) {
      refs.expand.hidden = true;
    }
    if (refs.chapter) {
      refs.chapter.textContent = "No narration loaded";
    }

    setStatus("The narration could not be loaded.");
  }

  function setLoading(collectionName) {
    if (refs.card) {
      refs.card.setAttribute("aria-busy", "true");
    }
    if (refs.content) {
      refs.content.hidden = true;
    }
    if (refs.error) {
      refs.error.hidden = true;
    }
    if (refs.loading) {
      refs.loading.hidden = false;
    }
    if (refs.loadingText) {
      refs.loadingText.textContent = "Reading " + collectionName + "…";
    }
    if (refs.grade) {
      refs.grade.hidden = true;
    }
    if (refs.shuffle) {
      refs.shuffle.disabled = true;
    }
    if (refs.expand) {
      refs.expand.hidden = true;
    }
    if (refs.chapter) {
      refs.chapter.textContent = "A narration from " + collectionName;
    }

    setStatus("Reading a narration from " + collectionName + "…");
  }

  /* ---------- Collections ---------- */
  function renderCollectionRow(collection, index) {
    const available = Boolean(collection.available);
    const count = available ? formatCount(collection.narrations) : "Unavailable";
    const chapters =
      available && collection.chapters
        ? " · " + collection.chapters + " chapters"
        : "";
    return (
      '<li>' +
      '<button class="collection-row' +
      (collection.slug === state.currentSlug ? " is-active" : "") +
      '" type="button" data-collection="' +
      escapeHTML(collection.slug) +
      '"' +
      (available ? "" : " disabled") +
      ">" +
      (available
        ? '<span class="sr-only">Read a random narration from this collection.</span>'
        : '<span class="sr-only">This collection is unavailable right now.</span>') +
      '<span class="collection-row__index" aria-hidden="true">' +
      pad(index + 1) +
      "</span>" +
      '<span class="collection-row__name">' +
      '<span class="collection-row__title">' +
      escapeHTML(collection.name) +
      "</span>" +
      '<span class="collection-row__author">' +
      escapeHTML((collection.author || "") + chapters) +
      "</span>" +
      "</span>" +
      '<span class="collection-row__arabic" lang="ar" dir="rtl">' +
      escapeHTML(collection.arabic || "") +
      "</span>" +
      '<span class="collection-row__count">' +
      (available ? "<span>" + count + "</span> hadith" : count) +
      "</span>" +
      '<span class="collection-row__action">' +
      '<span class="tag tag--quiet">' +
      escapeHTML(available ? collection.tag : "Offline") +
      "</span>" +
      '<svg class="collection-row__go" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><path d="M9 5l7 7-7 7"/></svg>' +
      "</span>" +
      "</button>" +
      "</li>"
    );
  }

  function renderCollections(collections) {
    state.collections = Array.isArray(collections) ? collections : [];

    const available = state.collections.filter(function (collection) {
      return collection.available;
    });

    if (!available.length) {
      renderCollectionsError();
      return;
    }

    if (refs.list) {
      refs.list.innerHTML = state.collections
        .map(function (collection, index) {
          return renderCollectionRow(collection, index);
        })
        .join("");
      refs.list.removeAttribute("aria-busy");
    }

    const total = available.reduce(function (sum, collection) {
      return sum + (Number(collection.narrations) || 0);
    }, 0);

    if (refs.summary) {
      refs.summary.textContent =
        available.length +
        " works · " +
        formatCount(total) +
        " narrations indexed";
    }

    if (refs.note) {
      refs.note.textContent =
        "Counts are read live from the Islamic Content API. They include repeated narrations and may vary by edition.";

      if (available.length < state.collections.length) {
        refs.note.innerHTML =
          escapeHTML(refs.note.textContent) +
          ' <button class="text-link text-link--button" type="button" data-collections-retry>Refresh indexes</button>';
      }
    }

    updateActiveCollection();
  }

  function renderCollectionsError() {
    if (refs.list) {
      refs.list.innerHTML =
        '<li class="collection-loading collection-loading--error" role="alert">' +
        "<p>The collections could not be reached. Check your connection and try again.</p>" +
        '<button class="btn btn--ghost" type="button" data-collections-retry>Try again</button>' +
        "</li>";
      refs.list.removeAttribute("aria-busy");
    }

    if (refs.summary) {
      refs.summary.textContent = "Collections unavailable";
    }
    if (refs.note) {
      refs.note.textContent = "The Islamic Content API could not be reached.";
    }
  }

  async function loadCollections() {
    if (!refs.list) {
      return;
    }

    if (!window.RahmahAPI) {
      renderCollectionsError();
      return;
    }

    const token = state.collectionToken + 1;
    state.collectionToken = token;

    refs.list.setAttribute("aria-busy", "true");
    refs.list.innerHTML =
      '<li class="collection-loading"><span class="spinner" aria-hidden="true"></span><span>Reading the collection indexes…</span></li>';

    if (refs.summary) {
      refs.summary.textContent = "Reading the collections…";
    }
    if (refs.note) {
      refs.note.textContent = "Counts are read live from the Islamic Content API.";
    }

    try {
      const collections = await window.RahmahAPI.getHadithCollections();
      if (token !== state.collectionToken) {
        return;
      }
      renderCollections(collections);
    } catch (error) {
      if (token !== state.collectionToken) {
        return;
      }
      renderCollectionsError();
      console.warn("Rahmah hadith collections:", error);
    }
  }

  /* ---------- Narration ---------- */
  async function loadRandomHadith(slug) {
    if (!window.RahmahAPI) {
      renderError("The hadith service did not load. Refresh the page and try again.");
      return;
    }

    const collection = getCollection(slug);
    const collectionName = collection ? collection.name : "the collection";
    const token = state.requestToken + 1;
    state.requestToken = token;
    state.currentSlug = slug;

    setLoading(collectionName);
    updateActiveCollection();

    try {
      const hadith = await window.RahmahAPI.getRandomHadith(slug);
      if (token !== state.requestToken) {
        return;
      }
      renderHadith(hadith);
    } catch (error) {
      if (token !== state.requestToken) {
        return;
      }
      renderError(
        "We couldn’t read a narration from " +
          collectionName +
          ". Check your connection and try again."
      );
      console.warn("Rahmah hadith reader:", error);
    }
  }

  function scrollToCard() {
    if (!refs.card) {
      return;
    }

    refs.card.scrollIntoView({
      behavior: prefersReducedMotion() ? "auto" : "smooth",
      block: "start"
    });
  }

  /* ---------- Boot ---------- */
  function init() {
    refs.card = $("[data-hadith-card]");
    if (!refs.card) {
      return;
    }

    refs.content = $("[data-hadith-content]");
    refs.loading = $("[data-hadith-loading]");
    refs.loadingText = $("[data-hadith-loading-text]");
    refs.error = $("[data-hadith-error]");
    refs.errorMessage = $("[data-hadith-error-message]");
    refs.english = $("[data-hadith-english]");
    refs.arabic = $("[data-hadith-arabic]");
    refs.narrator = $("[data-hadith-narrator]");
    refs.reference = $("[data-hadith-reference]");
    refs.chapter = $("[data-hadith-chapter]");
    refs.grade = $("[data-hadith-grade]");
    refs.eyebrow = $("[data-hadith-eyebrow]");
    refs.shuffle = $("[data-hadith-shuffle]");
    refs.status = $("[data-hadith-status]");
    refs.body = $("[data-hadith-body]");
    refs.expand = $("[data-hadith-expand]");
    refs.expandLabel = $("[data-hadith-expand-label]");
    refs.list = $("[data-collection-list]");
    refs.summary = $("[data-collection-summary]");
    refs.note = $("[data-collection-note]");

    document.addEventListener("click", function (event) {
      const collectionButton = event.target.closest("[data-collection]");

      if (collectionButton) {
        if (collectionButton.disabled) {
          return;
        }

        const slug = collectionButton.dataset.collection;
        if (!slug) {
          return;
        }

        loadRandomHadith(slug);
        scrollToCard();
        return;
      }

      if (event.target.closest("[data-hadith-expand]")) {
        toggleExpanded();
        return;
      }

      if (event.target.closest("[data-hadith-shuffle]")) {
        loadRandomHadith(state.currentSlug);
        return;
      }

      if (event.target.closest("[data-hadith-retry]")) {
        loadRandomHadith(state.currentSlug);
        return;
      }

      if (event.target.closest("[data-collections-retry]")) {
        loadCollections();
      }
    });

    loadCollections();
    loadRandomHadith(state.currentSlug);
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
