// Strength log — offline support. Bump VERSION whenever any file changes.
const VERSION = 'v2';
const CACHE = 'strength-log-' + VERSION;
const FILES = ['./', 'index.html', 'manifest.webmanifest', 'icon-180.png', 'icon-192.png', 'icon-512.png',
  'oswald-600.woff2', 'inter-400.woff2', 'inter-500.woff2', 'inter-600.woff2'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(keys => Promise.all(keys.filter(k => k.startsWith('strength-log-') && k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});
// Pages: network first (picks up updates), cached copy when offline. Everything else: cache first.
self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== location.origin) return;
  if (req.mode === 'navigate') {
    e.respondWith((async () => {
      const cached = await caches.match('index.html');
      try {
        // Weak gym signal: fall back to the saved copy after 3 s instead of hanging.
        const r = await Promise.race([fetch(req), new Promise((_, no) => setTimeout(no, cached ? 3000 : 15000))]);
        if (r.ok) { const copy = r.clone(); caches.open(CACHE).then(c => c.put('index.html', copy)); }
        return r;
      } catch (err) { return cached || caches.match('./'); }
    })());
    return;
  }
  e.respondWith(caches.match(req).then(r => r || fetch(req)));
});
