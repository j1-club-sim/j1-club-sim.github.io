const CACHE = 'j1-club-sim-v1';
const CORE = ['./', './index.html', './manifest.webmanifest', './icon-192.png', './icon-512.png', './icon-180.png'];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(CORE)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys()
      .then((ks) => Promise.all(ks.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (req.mode === 'navigate') {
    // Page: network first so updates arrive, cache fallback for offline
    e.respondWith(
      fetch(req)
        .then((r) => {
          const cl = r.clone();
          caches.open(CACHE).then((c) => c.put('./index.html', cl));
          return r;
        })
        .catch(() => caches.match('./index.html'))
    );
    return;
  }
  if (url.origin === location.origin) {
    // Same-origin assets: stale-while-revalidate
    e.respondWith(
      caches.match(req).then((m) => {
        const f = fetch(req)
          .then((r) => {
            const cl = r.clone();
            caches.open(CACHE).then((c) => c.put(req, cl));
            return r;
          })
          .catch(() => m);
        return m || f;
      })
    );
    return;
  }
  // Cross-origin (CDN libraries, fonts): cache first
  e.respondWith(
    caches.match(req).then((m) =>
      m || fetch(req).then((r) => {
        const cl = r.clone();
        caches.open(CACHE).then((c) => c.put(req, cl));
        return r;
      }).catch(() => m)
    )
  );
});
