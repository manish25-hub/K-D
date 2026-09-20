// KD-Drama Skeleton Service Worker for PWA Standalone Support
const CACHE_NAME = 'kd-drama-v1';

self.addEventListener('install', (event) => {
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(self.clients.claim());
});

self.addEventListener('fetch', (event) => {
  // Let browser handle requests, pass-through network
  event.respondWith(
    fetch(event.request).catch(() => caches.match(event.request))
  );
});
