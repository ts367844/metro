const CACHE_NAME = 'metrovoice-pune-v1';

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(CACHE_NAME).then((cache) => cache.addAll(['/', '/admin', '/manifest.json'])));
});

self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return;
  event.respondWith(
    fetch(event.request).catch(() => caches.match(event.request)),
  );
});

self.addEventListener('push', (event) => {
  const data = event.data ? event.data.json() : { title: 'Pune Metro Alert', body: 'Check service status.' };
  event.waitUntil(
    self.registration.showNotification(data.title, { body: data.body }),
  );
});
