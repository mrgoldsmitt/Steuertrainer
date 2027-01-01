/**
 * Steuertrainer Service Worker (PWA)
 * - Statische App-Shell: Cache-First mit Network-Update-Fallback
 * - /api/*: STRIKT Network-Only (niemals Auth- oder Tresordaten cachen!)
 */
const CACHE_NAME = 'steuertrainer-v1.0.1';
const APP_SHELL = [
  '/',
  '/index.html',
  '/style.css?v=1.0.1',
  '/manifest.webmanifest',
  '/favicon.svg?v=1.0.1',
  '/icon-192.svg?v=1.0.1',
  '/icon-512.svg',
  '/icon-mono.svg',
  '/icons.js?v=1.0.1',
  '/crypto-vault.js?v=1.0.1',
  '/tax-engine.js?v=1.0.1',
  '/learn-data.js?v=1.0.1',
  '/viz.js?v=1.0.1',
  '/stations.js?v=1.0.1',
  '/questions.js?v=1.0.1',
  '/tax-wizard.js?v=1.0.1',
  '/app.js?v=1.0.1'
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
