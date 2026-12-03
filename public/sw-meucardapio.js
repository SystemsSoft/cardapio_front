/* Service worker do Meu Cardápio: o app abre mesmo com a internet ruim. Preços, horários e pedidos (/api)
   nunca ficam guardados: vêm sempre do servidor. */

const CACHE = 'meucardapio-v1';

/* Aviso do andamento do pedido (Web Push). */
self.addEventListener('push', (event) => {
  let d;
  try {
    d = event.data.json();
  } catch {
    d = { titulo: 'Meu Cardápio', corpo: event.data ? event.data.text() : '' };
  }
  event.waitUntil(
    self.registration.showNotification(d.titulo || 'Meu Cardápio', {
      body: d.corpo || '',
      tag: d.tag,
      renotify: !!d.tag,
      vibrate: [200, 100, 200],
      icon: '/icone-192.png',
      badge: '/badge-96.png',
      data: { url: d.url || '/' },
    })
  );
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const url = (event.notification.data && event.notification.data.url) || '/';
  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((janelas) => {
      const aberta = janelas.find((j) => new URL(j.url).pathname === url);
      return aberta ? aberta.focus() : self.clients.openWindow(url);
    })
  );
});

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(CACHE).then((c) => c.add('/')).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((chaves) => Promise.all(chaves.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  const url = new URL(request.url);
  if (request.method !== 'GET' || url.origin !== self.location.origin || url.pathname.startsWith('/api/')) return;

  if (request.mode === 'navigate') {
    // página: rede primeiro (versão nova); sem rede, a guardada
    event.respondWith(
      fetch(request)
        .then((r) => {
          if (r.ok) {
            const copia = r.clone();
            caches.open(CACHE).then((c) => c.put('/', copia));
          }
          return r;
        })
        .catch(() => caches.match('/'))
    );
    return;
  }

  // arquivos com nome único (build e fotos): guardado primeiro
  if (url.pathname.startsWith('/assets/') || url.pathname.startsWith('/uploads/')) {
    event.respondWith(
      caches.match(request).then(
        (guardado) =>
          guardado ||
          fetch(request).then((r) => {
            if (r.ok) {
              const copia = r.clone();
              caches.open(CACHE).then((c) => c.put(request, copia));
            }
            return r;
          })
      )
    );
  }
});
