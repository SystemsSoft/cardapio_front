/* Service worker do Meu Cardápio: o app abre mesmo com a internet ruim. Preços, horários e pedidos (/api)
   nunca ficam guardados: vêm sempre do servidor. */

const CACHE = 'meucardapio-v1';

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
