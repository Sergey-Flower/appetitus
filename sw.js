// sw.js — service worker
// Версию поднял, чтобы старый кэш сбросился
const CACHE_VERSION = 'v5';
const CACHE_NAME = `sushi-${CACHE_VERSION}`;

// Только статика. api.php НЕ кэшируем на этапе install —
// его кэширует сам app.js через localStorage, это надёжнее.
const APP_SHELL = [
  './',
  './index.php',
  './style.css',
  './app.js',
  './manifest.json',
  './icon.svg',
  './icon-192.png',
  './icon-512.png'
];

self.addEventListener('install', event => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then(cache => Promise.all(
        APP_SHELL.map(url =>
          cache.add(url).catch(err =>
            console.warn('Не удалось закэшировать:', url, err)
          )
        )
      ))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys()
      .then(keys => Promise.all(
        keys.filter(k => k !== CACHE_NAME).map(k => caches.delete(k))
      ))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', event => {
  const { request } = event;
  const url = new URL(request.url);

  // Только свои + только GET
  if (url.origin !== location.origin) return;
  if (request.method !== 'GET') return;

  // api.php пропускаем как есть — его обрабатывает app.js через localStorage
  if (url.pathname.endsWith('/api.php')) return;

  // Статика — cache-first
  event.respondWith(
    caches.match(request).then(cached => {
      if (cached) return cached;
      return fetch(request).then(response => {
        if (response && response.status === 200) {
          const clone = response.clone();
          caches.open(CACHE_NAME).then(cache => cache.put(request, clone));
        }
        return response;
      }).catch(() => cached);
    })
  );
});