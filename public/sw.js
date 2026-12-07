const V = 'zynqui-v4';
self.addEventListener('install', (e) => { e.waitUntil(caches.open(V).then((c) => c.addAll(['/', '/icon-192.png']))); self.skipWaiting(); });
self.addEventListener('activate', (e) => { e.waitUntil(caches.keys().then((k) => Promise.all(k.filter((x) => x !== V).map((x) => caches.delete(x))))); self.clients.claim(); });
self.addEventListener('fetch', (e) => {
  const r = e.request;
  if (r.method !== 'GET' || new URL(r.url).origin !== location.origin) return;
  if (r.mode === 'navigate') { e.respondWith(fetch(r).catch(() => caches.match('/'))); return; }
  e.respondWith(fetch(r).then((res) => {
    const ct = res.headers.get('content-type') || '';
    const bad = !res.ok || ct.includes('text/html');
    if (!bad) { const c = res.clone(); caches.open(V).then((x) => x.put(r, c)); }
    return res;
  }).catch(() => caches.match(r)));
});
