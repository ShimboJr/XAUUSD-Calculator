/**
 * Gold FX Trade Calculator — service-worker.js
 *
 * Strategy: Cache-First for all cached assets, Network-First fallback for
 * everything else.
 *
 * To deploy a new version: increment CACHE_VERSION below. The old cache
 * will be automatically deleted when the new SW activates.
 */

'use strict';

const CACHE_VERSION = 'v1';
const CACHE_NAME = `gold-fx-calculator-${CACHE_VERSION}`;

/**
 * All resources to pre-cache on install.
 * Includes local app shell + CDN assets for full offline support.
 */
const PRECACHE_URLS = [
  './',
  './index.html',
  './style.css',
  './script.js',
  './manifest.json',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './icons/icon-180.png',

  /* Bootstrap 5 CSS */
  'https://cdn.jsdelivr.net/npm/bootstrap@5.3.3/dist/css/bootstrap.min.css',

  /* Bootstrap Icons font + CSS */
  'https://cdn.jsdelivr.net/npm/bootstrap-icons@1.11.3/font/bootstrap-icons.min.css',
  'https://cdn.jsdelivr.net/npm/bootstrap-icons@1.11.3/font/fonts/bootstrap-icons.woff2',

  /* Bootstrap 5 JS Bundle */
  'https://cdn.jsdelivr.net/npm/bootstrap@5.3.3/dist/js/bootstrap.bundle.min.js',

  /* Google Fonts — Inter + JetBrains Mono */
  'https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600;700;800&family=JetBrains+Mono:wght@400;600;700&display=swap',
];

/* -------------------------------------------------------
   INSTALL — pre-cache all required resources
------------------------------------------------------- */
self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => {
      console.log(`[SW] Installing cache: ${CACHE_NAME}`);

      // Cache each resource individually so one failure doesn't block all others.
      // CDN resources may fail in some environments; log but don't crash.
      const cachePromises = PRECACHE_URLS.map((url) =>
        cache.add(url).catch((err) => {
          console.warn(`[SW] Failed to cache: ${url}`, err);
        })
      );

      return Promise.all(cachePromises);
    }).then(() => {
      // Skip waiting so the new SW takes control immediately on install.
      return self.skipWaiting();
    })
  );
});

/* -------------------------------------------------------
   ACTIVATE — delete all old caches and claim clients
------------------------------------------------------- */
self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((cacheNames) => {
      const deletePromises = cacheNames
        .filter((name) => name !== CACHE_NAME)
        .map((name) => {
          console.log(`[SW] Deleting old cache: ${name}`);
          return caches.delete(name);
        });

      return Promise.all(deletePromises);
    }).then(() => {
      // Immediately control all open clients (tabs) without requiring a reload.
      return self.clients.claim();
    })
  );
});

/* -------------------------------------------------------
   FETCH — Cache-First strategy with Network fallback
------------------------------------------------------- */
self.addEventListener('fetch', (event) => {
  // Only handle GET requests.
  if (event.request.method !== 'GET') return;

  // Skip chrome-extension and non-http(s) requests.
  const url = event.request.url;
  if (!url.startsWith('http')) return;

  event.respondWith(
    caches.match(event.request).then((cachedResponse) => {
      if (cachedResponse) {
        // Serve from cache immediately (Cache-First).
        // Optionally refresh in the background (stale-while-revalidate).
        refreshInBackground(event.request);
        return cachedResponse;
      }

      // Not in cache — fetch from network and cache the result.
      return fetchAndCache(event.request);
    })
  );
});

/* -------------------------------------------------------
   fetchAndCache — fetches a resource and stores it in cache
------------------------------------------------------- */
function fetchAndCache(request) {
  return fetch(request).then((networkResponse) => {
    // Only cache valid, non-error responses.
    if (
      !networkResponse ||
      networkResponse.status !== 200 ||
      networkResponse.type === 'error'
    ) {
      return networkResponse;
    }

    const responseToCache = networkResponse.clone();
    caches.open(CACHE_NAME).then((cache) => {
      cache.put(request, responseToCache);
    });

    return networkResponse;
  }).catch(() => {
    // Network failed and no cache — return a minimal offline fallback
    // only for navigation requests (HTML page loads).
    if (request.mode === 'navigate') {
      return caches.match('./index.html');
    }
    // For other assets, just fail gracefully.
    return new Response('', { status: 503, statusText: 'Service Unavailable' });
  });
}

/* -------------------------------------------------------
   refreshInBackground — stale-while-revalidate for local assets
   Silently updates the cache entry after serving from cache.
   Only applies to same-origin requests to avoid CORS issues.
------------------------------------------------------- */
function refreshInBackground(request) {
  const url = new URL(request.url);
  const isSameOrigin = url.origin === self.location.origin;

  if (!isSameOrigin) return; // Don't background-refresh CDN assets

  fetch(request).then((networkResponse) => {
    if (networkResponse && networkResponse.status === 200) {
      caches.open(CACHE_NAME).then((cache) => {
        cache.put(request, networkResponse);
      });
    }
  }).catch(() => {
    // Silently ignore background refresh failures.
  });
}
