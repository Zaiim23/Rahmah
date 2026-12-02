/* ==========================================================================
   Rahmah - Qur’an reader
   Loads one surah, renders its ayat, and manages verse-by-verse recitation.
   ========================================================================== */

(function () {
  "use strict";

  const RECITER = "Mishary Rashid Alafasy";

  const PLAY_ICON =
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><path d="M8 5.5v13l11-6.5-11-6.5Z"/></svg>';
  const PAUSE_ICON =
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><path d="M9 5v14M15 5v14"/></svg>';

  const audio = new Audio();
  audio.preload = "none";

  const state = {
    chapterNumber: 1,
    chapter: null,
    verses: [],
    audio: [],
    audioAvailable: false,
    chapters: [],
    currentIndex: 0,
    isPlaying: false,
    finished: false,
    playerVisible: false,
    requestToken: 0
  };

  const refs = {};

  function $(selector) {
    return document.querySelector(selector);
  }

  function $$(selector) {
    return Array.from(document.querySelectorAll(selector));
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

  function prefersReducedMotion() {
    return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  }

  function setStatus(message) {
    if (refs.status) {
      refs.status.textContent = message;
    }
  }

  function getRevelationLabel(place) {
    return place === "madinah" ? "Medinan" : "Meccan";
  }

  function getRange(values) {
    const unique = Array.from(
      new Set(
        values
          .map(function (value) {
            return Number(value);
          })
          .filter(function (value) {
            return Number.isFinite(value);
          })
      )
    ).sort(function (a, b) {
      return a - b;
    });

    if (!unique.length) {
      return "-";
    }

    return unique[0] === unique[unique.length - 1]
      ? String(unique[0])
      : unique[0] + "-" + unique[unique.length - 1];
  }

  function formatTime(seconds) {
    const value = Number(seconds);
    if (!Number.isFinite(value) || value < 0) {
      return "0:00";
    }
    const total = Math.floor(value);
    const minutes = Math.floor(total / 60);
    const remainder = total % 60;
    return minutes + ":" + String(remainder).padStart(2, "0");
  }

  function setText(selector, value) {
    const element = $(selector);
    if (element) {
      element.textContent = value;
    }
  }

  /* ---------- Audio UI ---------- */
  function showPlayer() {
    if (!refs.player) {
      return;
    }
    refs.player.hidden = false;
    state.playerVisible = true;
    document.body.classList.add("has-audio-player");
  }

  function hidePlayer() {
    if (!refs.player) {
      return;
    }
    refs.player.hidden = true;
    state.playerVisible = false;
    document.body.classList.remove("has-audio-player");
  }

  function updatePlayButton() {
    if (!refs.playButton) {
      return;
    }

    const playing = state.isPlaying;
    refs.playButton.disabled = !state.audioAvailable;
    refs.playButton.setAttribute("aria-label", playing ? "Pause surah" : "Play surah");
    refs.playButton.innerHTML =
      '<span data-surah-play-icon>' +
      (playing ? PAUSE_ICON : PLAY_ICON) +
      "</span><span data-surah-play-label>" +
      (playing ? "Pause surah" : "Play surah") +
      "</span>";
  }

  function updateAyahButtons() {
    if (!refs.ayahList) {
      return;
    }

    $$("[data-ayah-play]", refs.ayahList).forEach(function (button) {
      const index = Number(button.dataset.ayahPlay);
      const verse = state.verses[index];
      const isCurrent = state.playerVisible && index === state.currentIndex;
      const isPlaying = isCurrent && state.isPlaying;
      const icon = isPlaying ? "pause" : "play";
      const label = state.audioAvailable
        ? (isPlaying ? "Pause verse " : "Play verse ") +
          (verse ? verse.number : index + 1)
        : "Recitation unavailable for verse " + (verse ? verse.number : index + 1);

      button.disabled = !state.audioAvailable;

      if (button.dataset.icon !== icon) {
        button.dataset.icon = icon;
        button.innerHTML = isPlaying ? PAUSE_ICON : PLAY_ICON;
      }

      if (button.getAttribute("aria-label") !== label) {
        button.setAttribute("aria-label", label);
      }

      const ayah = button.closest(".ayah");
      if (ayah) {
        ayah.classList.toggle("is-current", isCurrent);
        ayah.classList.toggle("is-playing", isPlaying);
      }
    });
  }

  function updatePlaybackButtons() {
    updatePlayButton();
    updateAyahButtons();
  }

  function updatePlayerUI() {
    if (!refs.player) {
      return;
    }

    const verse = state.verses[state.currentIndex];
    const duration = Number(audio.duration);
    const current = Number(audio.currentTime);
    const progress =
      Number.isFinite(duration) && duration > 0
        ? Math.min(100, Math.max(0, (current / duration) * 100))
        : 0;

    if (refs.playerTitle) {
      refs.playerTitle.textContent = state.chapter
        ? state.chapter.name_simple + " · " + RECITER
        : RECITER;
    }

    if (refs.playerStatus) {
      if (state.finished) {
        refs.playerStatus.textContent = "Surah complete";
      } else if (verse) {
        refs.playerStatus.textContent =
          "Verse " +
          verse.number +
          " of " +
          state.verses.length +
          (state.isPlaying ? " · Playing" : " · Paused");
      }
    }

    if (refs.playerTime) {
      refs.playerTime.textContent = formatTime(current) + " / " + formatTime(duration);
    }

    if (refs.progress) {
      refs.progress.style.width = progress + "%";
    }

    if (refs.toggle) {
      const icon = state.isPlaying ? "pause" : "play";
      if (refs.toggle.dataset.icon !== icon) {
        refs.toggle.dataset.icon = icon;
        refs.toggle.innerHTML = state.isPlaying ? PAUSE_ICON : PLAY_ICON;
      }
      refs.toggle.setAttribute(
        "aria-label",
        state.isPlaying ? "Pause recitation" : "Play recitation"
      );
    }

    if (refs.prev) {
      refs.prev.disabled = state.currentIndex <= 0;
    }
    if (refs.next) {
      refs.next.disabled = state.currentIndex >= state.audio.length - 1;
    }
  }

  function clearAyahStates() {
    if (!refs.ayahList) {
      return;
    }
    $$(".ayah.is-playing", refs.ayahList).forEach(function (ayah) {
      ayah.classList.remove("is-playing");
    });
    $$(".ayah.is-current", refs.ayahList).forEach(function (ayah) {
      ayah.classList.remove("is-current");
    });
    $$("[data-ayah-play]", refs.ayahList).forEach(function (button) {
      const index = Number(button.dataset.ayahPlay);
      const verse = state.verses[index];
      button.dataset.icon = "play";
      button.setAttribute(
        "aria-label",
        "Play verse " + (verse ? verse.number : index + 1)
      );
      button.innerHTML = PLAY_ICON;
    });
  }

  function playIndex(index) {
    if (!state.audioAvailable) {
      toast("Recitation is unavailable right now.");
      return;
    }

    if (index < 0 || index >= state.audio.length) {
      return;
    }

    state.currentIndex = index;
    state.finished = false;

    const verse = state.verses[index];
    const track =
      state.audio.find(function (file) {
        return verse && file.verseKey === verse.key;
      }) || state.audio[index];

    if (!track) {
      toast("This verse’s recitation could not be found.");
      return;
    }

    audio.src = track.url;
    showPlayer();
    updatePlayerUI();
    updatePlaybackButtons();

    const playback = audio.play();
    if (playback && typeof playback.catch === "function") {
      playback.catch(function () {
        state.isPlaying = false;
        updatePlayerUI();
        updatePlaybackButtons();
        toast("Tap play to start the recitation.");
      });
    }
  }

  function togglePlayback() {
    if (!state.audioAvailable) {
      toast("Recitation is unavailable right now.");
      return;
    }

    if (audio.paused) {
      if (state.finished || !audio.getAttribute("src")) {
        playIndex(state.finished ? 0 : state.currentIndex);
      } else {
        showPlayer();
        const playback = audio.play();
        if (playback && typeof playback.catch === "function") {
          playback.catch(function () {
            state.isPlaying = false;
            updatePlayerUI();
            updatePlaybackButtons();
            toast("Tap play to start the recitation.");
          });
        }
      }
    } else {
      audio.pause();
    }
  }

  function closePlayer() {
    audio.pause();
    hidePlayer();
    clearAyahStates();
    updatePlaybackButtons();
  }

  function bindAudio() {
    audio.addEventListener("play", function () {
      state.isPlaying = true;
      state.finished = false;
      showPlayer();
      updatePlayerUI();
      updatePlaybackButtons();
    });

    audio.addEventListener("pause", function () {
      state.isPlaying = false;
      updatePlayerUI();
      updatePlaybackButtons();
    });

    audio.addEventListener("ended", function () {
      state.isPlaying = false;

      if (state.currentIndex < state.audio.length - 1) {
        playIndex(state.currentIndex + 1);
      } else {
        state.finished = true;
        updatePlayerUI();
        updatePlaybackButtons();
        setStatus("Surah complete.");
      }
    });

    audio.addEventListener("timeupdate", updatePlayerUI);
    audio.addEventListener("loadedmetadata", updatePlayerUI);

    audio.addEventListener("error", function () {
      if (!audio.getAttribute("src")) {
        return;
      }
      state.isPlaying = false;
      updatePlayerUI();
      updatePlaybackButtons();
      toast("This verse’s recitation could not be played. Try another verse.");
    });
  }

  /* ---------- Rendering ---------- */
  function renderAside(result) {
    const chapter = result.chapter;
    const verses = result.verses;
    const revelation = getRevelationLabel(chapter.revelation_place);

    setText("[data-surah-eyebrow]", "Surah " + chapter.id + " of 114 · " + revelation);
    setText("[data-surah-name]", chapter.name_simple);
    setText("[data-surah-arabic]", chapter.name_arabic);
    setText("[data-surah-meaning]", chapter.translated_name.name);
    setText("[data-surah-revelation]", revelation);
    setText("[data-surah-verses]", String(chapter.verses_count));
    setText(
      "[data-surah-juz]",
      getRange(
        verses.map(function (verse) {
          return verse.juz;
        })
      )
    );
    setText(
      "[data-surah-page]",
      getRange(
        verses.map(function (verse) {
          return verse.page;
        })
      )
    );
    setText("[data-translation-label]", result.translationName);

    if (refs.select) {
      refs.select.disabled = false;
    }
  }

  function renderVerses(result) {
    const chapter = result.chapter;
    const audioAvailable = state.audioAvailable;

    const markup = result.verses
      .map(function (verse, index) {
        const translation = verse.translation || "Translation unavailable for this verse.";
        const playLabel = audioAvailable
          ? "Play verse " + verse.number
          : "Recitation unavailable for verse " + verse.number;

        return (
          '<article class="ayah" id="ayah-' +
          chapter.id +
          "-" +
          verse.number +
          '" data-ayah-index="' +
          index +
          '" data-ayah-key="' +
          escapeHTML(verse.key) +
          '">' +
          '<header class="ayah__head">' +
          '<span class="ayah__number" aria-hidden="true"><span>' +
          escapeHTML(verse.number) +
          "</span></span>" +
          '<span class="ayah__ref">' +
          escapeHTML(verse.key) +
          "</span>" +
          '<button class="ayah__play" type="button" data-ayah-play="' +
          index +
          '" aria-label="' +
          escapeHTML(playLabel) +
          '"' +
          (audioAvailable ? "" : " disabled") +
          ">" +
          PLAY_ICON +
          "</button>" +
          "</header>" +
          '<p class="ayah__arabic" lang="ar" dir="rtl">' +
          escapeHTML(verse.arabic) +
          "</p>" +
          '<p class="ayah__translation">' +
          escapeHTML(translation) +
          "</p>" +
          "</article>"
        );
      })
      .join("");

    refs.ayahList.innerHTML = markup;
    refs.ayahList.hidden = false;
  }

  function renderPager() {
    if (!refs.pager) {
      return;
    }

    if (!state.chapters.length || !state.chapter) {
      refs.pager.hidden = true;
      return;
    }

    const index = state.chapters.findIndex(function (chapter) {
      return Number(chapter.id) === Number(state.chapter.id);
    });

    if (index === -1) {
      refs.pager.hidden = true;
      return;
    }

    const previous = state.chapters[index - 1];
    const next = state.chapters[index + 1];

    function pagerItem(chapter, direction) {
      if (!chapter) {
        return (
          '<span class="surah-pager__link is-disabled">' +
          '<span class="surah-pager__label">' +
          (direction === "previous" ? "Start of the Qur’an" : "End of the Qur’an") +
          "</span>" +
          '<span class="surah-pager__name">-</span>' +
          "</span>"
        );
      }

      return (
        '<a class="surah-pager__link' +
        (direction === "next" ? " surah-pager__link--next" : "") +
        '" href="surah.html?surah=' +
        chapter.id +
        '">' +
        '<span class="surah-pager__label">' +
        (direction === "previous" ? "Previous surah" : "Next surah") +
        "</span>" +
        '<span class="surah-pager__name">' +
        escapeHTML(chapter.name_simple) +
        "</span>" +
        '<span class="surah-pager__arabic" lang="ar" dir="rtl">' +
        escapeHTML(chapter.name_arabic) +
        "</span>" +
        "</a>"
      );
    }

    refs.pager.innerHTML = pagerItem(previous, "previous") + pagerItem(next, "next");
    refs.pager.hidden = false;
  }

  function populateSelect() {
    if (!refs.select) {
      return;
    }

    if (!state.chapters.length) {
      refs.select.innerHTML = '<option value="">Surah index unavailable</option>';
      refs.select.disabled = true;
      return;
    }

    refs.select.innerHTML = state.chapters
      .map(function (chapter) {
        return (
          '<option value="' +
          chapter.id +
          '"' +
          (Number(chapter.id) === Number(state.chapterNumber) ? " selected" : "") +
          ">" +
          chapter.id +
          " · " +
          escapeHTML(chapter.name_simple) +
          "</option>"
        );
      })
      .join("");
    refs.select.disabled = false;
  }

  function renderSource(result) {
    const source = $(".reader-source");
    if (!source) {
      return;
    }

    source.innerHTML =
      "Arabic text and translation via " +
      '<a href="https://quran.com" target="_blank" rel="noopener">Quran.com</a>. ' +
      "Translation: " +
      escapeHTML(result.translationName) +
      ". " +
      (state.audioAvailable
        ? "Recitation by " + RECITER + "."
        : "Recitation is unavailable right now.");
  }

  function renderSurah(result) {
    state.chapter = result.chapter;
    state.verses = result.verses;

    document.title = result.chapter.name_simple + " · The Qur’an · Rahmah";

    renderAside(result);
    renderVerses(result);
    renderPager();
    renderSource(result);

    if (refs.basmala) {
      refs.basmala.hidden = !result.chapter.bismillah_pre;
    }

    if (refs.loader) {
      refs.loader.hidden = true;
    }
    if (refs.error) {
      refs.error.hidden = true;
    }
    if (refs.reader) {
      refs.reader.removeAttribute("aria-busy");
    }

    updatePlaybackButtons();
    setStatus(
      "Opened " +
        result.chapter.name_simple +
        ", " +
        result.verses.length +
        " verses."
    );
  }

  function renderError(error) {
    if (refs.loader) {
      refs.loader.hidden = true;
    }
    if (refs.ayahList) {
      refs.ayahList.hidden = true;
    }
    if (refs.pager) {
      refs.pager.hidden = true;
    }
    if (refs.basmala) {
      refs.basmala.hidden = true;
    }
    if (refs.error) {
      refs.error.hidden = false;
      refs.error.focus();
    }
    if (refs.reader) {
      refs.reader.removeAttribute("aria-busy");
    }

    setText("[data-surah-eyebrow]", "Surah -");
    setText("[data-surah-name]", "Unavailable");
    setText("[data-surah-arabic]", "-");
    setText("[data-surah-meaning]", "The reader could not load this surah.");
    setText("[data-surah-revelation]", "-");
    setText("[data-surah-verses]", "-");
    setText("[data-surah-juz]", "-");
    setText("[data-surah-page]", "-");
    setText("[data-translation-label]", "-");
    setText(
      "[data-reader-error-message]",
      "We couldn’t reach the Qur’an service. Check your connection and try again."
    );

    if (refs.playButton) {
      refs.playButton.disabled = true;
    }
    if (refs.select) {
      refs.select.disabled = true;
    }

    setStatus("The surah could not be opened.");
    console.warn("Rahmah Qur’an reader:", error);
  }

  function setLoading() {
    if (refs.reader) {
      refs.reader.setAttribute("aria-busy", "true");
    }
    if (refs.loader) {
      refs.loader.hidden = false;
    }
    if (refs.error) {
      refs.error.hidden = true;
    }
    if (refs.ayahList) {
      refs.ayahList.hidden = true;
      refs.ayahList.innerHTML = "";
    }
    if (refs.pager) {
      refs.pager.hidden = true;
    }
    if (refs.basmala) {
      refs.basmala.hidden = true;
    }
    if (refs.playButton) {
      refs.playButton.disabled = true;
    }
    if (refs.select) {
      refs.select.disabled = true;
    }

    setStatus("Opening the surah…");
  }

  function stopAudio() {
    audio.pause();
    audio.removeAttribute("src");
    audio.load();
    state.isPlaying = false;
    state.finished = false;
    state.currentIndex = 0;
    hidePlayer();
    clearAyahStates();
    updatePlaybackButtons();
  }

  async function loadSurah(chapterNumber) {
    if (!window.RahmahAPI) {
      renderError(new Error("The API layer did not load."));
      return;
    }

    const token = state.requestToken + 1;
    state.requestToken = token;
    state.chapterNumber = chapterNumber;
    state.chapter = null;
    state.verses = [];
    state.audio = [];
    state.audioAvailable = false;
    state.chapters = [];
    state.finished = false;

    stopAudio();
    setLoading();

    const results = await Promise.allSettled([
      window.RahmahAPI.getQuranChapter(chapterNumber),
      window.RahmahAPI.getQuranAudio(chapterNumber),
      window.RahmahAPI.getQuranChapters()
    ]);

    if (token !== state.requestToken) {
      return;
    }

    const chapterResult = results[0];
    const audioResult = results[1];
    const chaptersResult = results[2];

    if (chapterResult.status !== "fulfilled") {
      renderError(chapterResult.reason);
      return;
    }

    state.audio =
      audioResult.status === "fulfilled" && Array.isArray(audioResult.value)
        ? audioResult.value
        : [];
    state.audioAvailable = state.audio.length > 0;

    state.chapters =
      chaptersResult.status === "fulfilled" && Array.isArray(chaptersResult.value)
        ? chaptersResult.value
        : [];

    populateSelect();
    renderSurah(chapterResult.value);
  }

  /* ---------- Boot ---------- */
  function init() {
    refs.reader = $("[data-reader]");
    if (!refs.reader) {
      return;
    }

    refs.ayahList = $("[data-ayah-list]");
    refs.loader = $("[data-reader-loader]");
    refs.error = $("[data-reader-error]");
    refs.basmala = $("[data-basmala]");
    refs.pager = $("[data-surah-pager]");
    refs.status = $("[data-reader-status]");
    refs.playButton = $("[data-surah-play]");
    refs.select = $("[data-surah-select]");
    refs.player = $("[data-audio-player]");
    refs.playerTitle = $("[data-audio-title]");
    refs.playerStatus = $("[data-audio-status]");
    refs.playerTime = $("[data-audio-time]");
    refs.progress = $("[data-audio-progress]");
    refs.toggle = $("[data-audio-toggle]");
    refs.prev = $("[data-audio-prev]");
    refs.next = $("[data-audio-next]");

    const params = new URLSearchParams(window.location.search);
    const requested = Number(params.get("surah"));
    const valid =
      Number.isInteger(requested) && requested >= 1 && requested <= 114;
    state.chapterNumber = valid ? requested : 1;

    if (!valid) {
      window.history.replaceState(null, "", "?surah=" + state.chapterNumber);
    }

    bindAudio();

    document.addEventListener("click", function (event) {
      if (event.target.closest("[data-reader-retry]")) {
        loadSurah(state.chapterNumber);
        return;
      }

      if (event.target.closest("[data-surah-play]")) {
        togglePlayback();
        return;
      }

      if (event.target.closest("[data-audio-toggle]")) {
        togglePlayback();
        return;
      }

      if (event.target.closest("[data-audio-prev]")) {
        if (state.currentIndex > 0) {
          playIndex(state.currentIndex - 1);
        }
        return;
      }

      if (event.target.closest("[data-audio-next]")) {
        if (state.currentIndex < state.audio.length - 1) {
          playIndex(state.currentIndex + 1);
        }
        return;
      }

      if (event.target.closest("[data-audio-close]")) {
        closePlayer();
      }
    });

    if (refs.ayahList) {
      refs.ayahList.addEventListener("click", function (event) {
        const button = event.target.closest("[data-ayah-play]");
        if (!button || button.disabled) {
          return;
        }

        const index = Number(button.dataset.ayahPlay);

        if (index === state.currentIndex && !audio.paused) {
          audio.pause();
          return;
        }

        if (
          index === state.currentIndex &&
          audio.paused &&
          audio.getAttribute("src")
        ) {
          togglePlayback();
          return;
        }

        playIndex(index);
      });
    }

    if (refs.select) {
      refs.select.addEventListener("change", function () {
        const value = Number(refs.select.value);
        if (
          Number.isInteger(value) &&
          value >= 1 &&
          value <= 114 &&
          value !== state.chapterNumber
        ) {
          window.location.href = "surah.html?surah=" + value;
        }
      });
    }

    loadSurah(state.chapterNumber);
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
