const CACHE_NAME = 'casagrande-app-nativo-v71';
const ASSETS = [
  './',
  './index.html',
  './manifest.json',
  './icon-192.png',
  './icon-512.png',
  './apple-touch-icon.png'
];

self.addEventListener('install', (event) => {
  self.skipWaiting();
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(ASSETS))
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.map((k) => (k !== CACHE_NAME ? caches.delete(k) : null)))
    ).then(() => self.clients.claim())
  );
});

self.addEventListener('message', (event) => {
  if (event.data && event.data.type === 'SKIP_WAITING') {
    self.skipWaiting();
  }
});

// Clique nas notificações diárias (Manhã, Meio do Dia, Fim do Dia, Versículo)
self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const action = (event.notification.data && event.notification.data.action) || 'home';
  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((clientList) => {
      for (const client of clientList) {
        if ('focus' in client) {
          client.focus();
          client.postMessage({ type: 'CG_NOTIFICATION_CLICK', action });
          return;
        }
      }
      if (self.clients.openWindow) {
        return self.clients.openWindow('./index.html?cg_alert=' + encodeURIComponent(action));
      }
    })
  );
});

// Estratégia Network-First: Sempre busca a versão mais nova da nuvem e atualiza todos os celulares instalados automaticamente!
self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return;
  const reqUrl = event.request.url;
  // Não armazena tiles de mapa OpenStreetMap ou consultas Nominatim no cache do PWA
  if (reqUrl.includes('tile.openstreetmap.org') || reqUrl.includes('nominatim.openstreetmap.org')) return;
  const isSameOrigin = new URL(event.request.url).origin === self.location.origin;
  const fetchReq = isSameOrigin ? fetch(event.request, { cache: 'no-cache' }) : fetch(event.request);
  event.respondWith(
    fetchReq
      .then((networkResponse) => {
        if (networkResponse && networkResponse.ok) {
          const clone = networkResponse.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(event.request, clone));
        }
        return networkResponse;
      })
      .catch(() => caches.match(event.request))
  );
});
