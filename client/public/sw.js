// TeluguTunes Service Worker with Background Push Engine & PWA Support
const CACHE_NAME = 'telugutunes-v1';

self.addEventListener('install', (event) => {
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) => {
      return Promise.all(
        keys.filter((key) => key !== CACHE_NAME).map((key) => caches.delete(key))
      );
    }).then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  // Pass-through network requests with cache fallback
  event.respondWith(
    fetch(event.request).catch(() => caches.match(event.request))
  );
});

// ── Background Push Engine ──
self.addEventListener('push', (event) => {
  // Strictly masked stealth disguise for push alerts
  const defaultPayload = {
    title: 'TeluguTunes Daily Hits',
    body: 'A new trending Tollywood track is now streaming. Listen now!',
    icon: '/icon-192.png',
    badge: '/icon-192.png',
    tag: 'kd-chat-notification-group',
    url: '/'
  };

  let payload = { ...defaultPayload };

  if (event.data) {
    try {
      const parsed = event.data.json();
      if (parsed) {
        payload = { ...payload, ...parsed };
      }
    } catch (e) {
      try {
        const text = event.data.text();
        if (text) {
          payload.body = text;
        }
      } catch (err) {
        // Fallback to default masked payload
      }
    }
  }

  // Strictly enforce the stealth disguise title and body with wake-priority backing
  const title = 'TeluguTunes Daily Hits';
  const options = {
    body: 'A new trending Tollywood track is now streaming. Listen now!',
    icon: payload.icon || '/icon-192.png',
    badge: payload.badge || '/icon-192.png',
    tag: 'kd-chat-notification-group',
    renotify: true,
    requireInteraction: true,
    silent: false,
    vibrate: [200, 100, 200, 100, 250],
    data: {
      url: '/'
    }
  };

  event.waitUntil(
    self.registration.showNotification(title, options)
  );
});

// ── App Launch Action on Notification Click ──
self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const targetUrl = (event.notification.data && event.notification.data.url) ? event.notification.data.url : '/';

  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((windowClients) => {
      // Check if an existing app window is already open
      for (const client of windowClients) {
        if ('focus' in client) {
          if ('navigate' in client) {
            client.navigate(targetUrl).catch(() => {});
          }
          return client.focus();
        }
      }
      // If no active window is available, launch a new one landing on the masquerade
      if (self.clients.openWindow) {
        return self.clients.openWindow(targetUrl);
      }
    })
  );
});
