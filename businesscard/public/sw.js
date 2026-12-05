// Network first, cached copy when offline.
const CACHE = 'card-v77';
const FILES = ['./', 'card.css', 'card.js', 'bg.webp', 'bg-wide.webp', 'rfi-irfos.vcf', 'manifest.webmanifest', 'star.webp', 'qr.svg', 'plus-jakarta-sans-latin.woff2', 'plus-jakarta-sans-latin-ext.woff2'];
self.addEventListener('install', e => e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES)).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(fetch(e.request, { cache: 'no-cache' }).then(res => {
    if (res.ok) { const copy = res.clone(); caches.open(CACHE).then(c => c.put(e.request, copy)); }
    return res;
  }).catch(() => caches.match(e.request, { ignoreSearch: true })));
});
