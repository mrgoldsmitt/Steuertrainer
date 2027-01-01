/**
 * Steuertrainer Service Worker (PWA)
 * - Statische App-Shell: Cache-First mit Network-Update-Fallback
 * - /api/*: STRIKT Network-Only (niemals Auth- oder Tresordaten cachen!)
 */
const CACHE_NAME = 'steuertrainer-v1.0.0';
const APP_SHELL = [
  '/',
  '/index.html',
  '/style.css?v=1.0.0',
  '/manifest.webmanifest',
  '/favicon.svg',
  '/icon-192.svg',
  '/icon-512.svg',
  '/icons.js?v=1.0.0',
  '/crypto-vault.js?v=1.0.0',
  '/tax-engine.js?v=1.0.0',
  '/learn-data.js?v=1.0.0',
  '/viz.js?v=1.0.0',
  '/stations.js?v=1.0.0',
  '/questions.js?v=1.0.0',
  '/tax-wizard.js?v=1.0.0',
  '/app.js?v=1.0.0'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(APP_SHELL)).catch(() => null)
  );
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)))
    )
  );
  self.clients.claim();
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;

  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  // API-Endpunkte strikt niemals cachen (Zero-Knowledge / Auth-Sicherheit)
  if (url.pathname.startsWith('/api/')) {
    event.respondWith(fetch(request));
    return;
  }

  event.respondWith(
    caches.match(request).then((cached) => {
      if (cached) return cached;
      return fetch(request)
        .then((response) => {
          if (response && response.status === 200 && response.type === 'basic') {
            const clone = response.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(request, clone));
          }
          return response;
        })
        .catch(() => caches.match('/index.html'));
    })
  );
});
