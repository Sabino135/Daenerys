/* DAENERYS — Service Worker (PWA)
 *
 * Estrategia:
 *  - Navegación (HTML): network-first con respaldo al app shell cacheado.
 *  - Assets estáticos (JS/CSS/imágenes con hash de Vite): stale-while-revalidate.
 *  - /api/* y Supabase: NUNCA se cachean (datos siempre frescos y privados).
 *
 * El nombre de caché cambia en cada release para purgar versiones viejas.
 */
const CACHE = 'daenerys-v1';
const SHELL = [
  '/index.html',
  '/manifest.webmanifest',
  '/images/icon-192.png',
  '/images/icon-512.png',
  '/images/apple-touch-icon.png',
  '/images/daenerys-logo.svg',
  '/images/daenerys-logo-horizontal.svg',
  '/images/login-bg.jpg'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE)
      .then((cache) => cache.addAll(SHELL).catch(() => {})) // tolerante si falta algún asset
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k.startsWith('daenerys-') && k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;

  const url = new URL(request.url);
  // Nunca interceptar API propia ni Supabase (auth, datos, realtime).
  if (url.pathname.startsWith('/api/') || url.hostname.includes('supabase')) return;

  // Navegación: network-first, fallback al index cacheado (SPA).
  if (request.mode === 'navigate') {
    event.respondWith(
      fetch(request)
        .then((res) => {
          if (res.ok) {
            const copy = res.clone();
            caches.open(CACHE).then((c) => c.put('/index.html', copy));
          }
          return res;
        })
        .catch(() => caches.match('/index.html').then((r) => r || caches.match('/')))
    );
    return;
  }

  // Assets estáticos: stale-while-revalidate.
  event.respondWith(
    caches.match(request).then((cached) => {
      const fetched = fetch(request).then((res) => {
        if (res.ok && (url.origin === self.location.origin)) {
          const copy = res.clone();
          caches.open(CACHE).then((c) => c.put(request, copy));
        }
        return res;
      }).catch(() => cached);
      return cached || fetched;
    })
  );
});
