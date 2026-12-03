/* ==========================================================================
   Rahmah - service worker
   Caches the app shell, page modules, data, and fonts for offline use.
   Live prayer/Qur’an/Hadith API responses are deliberately NOT cached.
   ========================================================================== */

const CACHE_NAME = "rahmah-pwa-v15";
const CACHE_VERSION = "15";

const FONT_STYLESHEET_URL =
  "https://fonts.googleapis.com/css2?family=Amiri:wght@400;700&family=IBM+Plex+Mono:wght@400;500&family=Inter:wght@400;500;600&family=Lora:ital,wght@0,400;0,500;0,600;1,400;1,500&display=swap";

const CORE_ASSETS = [
  "./",
  "index.html",
  "quran.html",
  "surah.html",
  "hadith.html",
  "dua.html",
  "tools.html",
  "settings.html",
  "manifest.json",
  "css/style.css",
  "js/api.js",
  "js/app.js",
  "js/quran.js",
  "js/hadith.js",
  "js/dua.js",
  "data/duas.json",
  "data/e-numbers.json",
  "assets/favicon.svg",
  "assets/icon-192.svg",
  "assets/icon-512.svg",
  "service-worker.js"
];

const REMOTE_FONT_ASSETS = [FONT_STYLESHEET_URL];

self.addEventListener("install", (event) => {
  event.waitUntil(
    (async () => {
      const cache = await caches.open(CACHE_NAME);
      await Promise.all(
        CORE_ASSETS.map(async (url) => {
          const response = await fetch(url, { cache: "reload" });
          if (!response.ok) {
            throw new Error("Failed to cache " + url);
          }
          await cache.put(url, response.clone());
        })
      );

      await Promise.allSettled(
        REMOTE_FONT_ASSETS.map(async (url) => {
          const response = await fetch(url, { mode: "cors", credentials: "omit" });
          if (response.ok) {
            await cache.put(url, response.clone());
          }
        })
      );

      await self.skipWaiting();
    })()
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    (async () => {
      const cacheNames = await caches.keys();
      await Promise.all(
        cacheNames
          .filter((name) => name !== CACHE_NAME)
          .map((name) => caches.delete(name))
      );
      await self.clients.claim();
    })()
  );
});

function isCacheable(request) {
  if (request.method !== "GET") {
    return false;
  }

  let url;
  try {
    url = new URL(request.url);
  } catch (error) {
    return false;
  }

  if (url.origin === self.location.origin) {
    return true;
  }

  return url.hostname === "fonts.googleapis.com" || url.hostname === "fonts.gstatic.com";
}

async function putInCache(request, response) {
  if (!response || !response.ok || response.type === "opaque" || !isCacheable(request)) {
    return;
  }

  try {
    const cache = await caches.open(CACHE_NAME);
    await cache.put(request, response.clone());
  } catch (error) {
    /* Caching must never break the live response. */
  }
}

async function cacheFirst(request) {
  const cached = await caches.match(request);
  if (cached) {
    return cached;
  }

  try {
    const response = await fetch(request);
    await putInCache(request, response);
    return response;
  } catch (error) {
    return new Response("Offline resource unavailable", { status: 503, statusText: "Offline" });
  }
}

async function networkFirstNavigation(request) {
  try {
    const response = await fetch(request);
    await putInCache(request, response);
    return response;
  } catch (error) {
    const cached =
      (await caches.match(request)) ||
      (await caches.match("index.html")) ||
      (await caches.match("./")) ||
      (await caches.match("surah.html")) ||
      (await caches.match("dua.html"));

    if (cached) {
      return cached;
    }

    return new Response(
      "<!DOCTYPE html><html lang=\"en\"><meta charset=\"utf-8\"><title>Rahmah - offline</title><body style=\"font-family:sans-serif;background:#0B1315;color:#f2ede4;padding:2rem\"><h1>You are offline</h1><p>Open Rahmah once online to cache the app shell, or try again when connected.</p></body></html>",
      { status: 503, headers: { "Content-Type": "text/html; charset=utf-8" } }
    );
  }
}

self.addEventListener("fetch", (event) => {
  const request = event.request;

  if (request.method !== "GET") {
    return;
  }

  if (!isCacheable(request)) {
    return;
  }

  if (request.mode === "navigate") {
    event.respondWith(networkFirstNavigation(request));
    return;
  }

  event.respondWith(cacheFirst(request));
});
