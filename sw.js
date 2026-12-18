/* Same-origin, network-first service worker; never rewrites page content or assets. */
const CACHE = 'parsa-apps-showcase-v1';
const CORE = ['/', '/index.html', '/assets/css/showcase.css', '/assets/js/showcase.js', '/assets/images/cinema/island.webp', '/assets/apps/kartoniya/card-800.webp', '/assets/images/cinema/card-naqashi-800.webp', '/assets/fonts/Vazirmatn-Variable.woff2', '/assets/brand/parsa-mark-orbit.webp'];
self.addEventListener('install', event => event.waitUntil(caches.open(CACHE).then(cache => cache.addAll(CORE)).then(() => self.skipWaiting())));
self.addEventListener('activate', event => event.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(key => key !== CACHE && (key.startsWith('parsa-apps-') || key.startsWith('parsa-obsidian-'))).map(key => caches.delete(key)))).then(() => self.clients.claim())));
self.addEventListener('fetch', event => {
  const request = event.request;
  const url = new URL(request.url);
  if (request.method !== 'GET' || url.origin !== self.location.origin || url.pathname.startsWith('/fandoqi/')) return;
  event.respondWith(fetch(request).then(response => {
    if (response.ok && (request.mode === 'navigate' || CORE.includes(url.pathname))) { const copy = response.clone(); caches.open(CACHE).then(cache => cache.put(request, copy)); }
    return response;
  }).catch(async () => (await caches.match(request)) || (request.mode === 'navigate' && url.pathname === '/' ? caches.match('/') : Response.error())));
});
