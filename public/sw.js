const V = 'zynqui-v3';
const okType = (res) => res.ok && !(res.headers.get('content-type') || '').includes('text/html');
self.addEventListener('install', (e) => { e.waitUntil(caches.open(V).then((c) => c.addAll(['/', '/icon-192.png']))); self.skipWaiting(); });
self.addEventListener('activate', (e) => { e.waitUntil(caches.keys().then((k) => Promise.all(k.filter((x) => x !== V).map((x) => caches.delete(x))))); self.clients.claim(); });
self.addEventListener('fetch', (e) => {
  const r = e.request;
  const url = new URL(r.url);
  if (r.method !== 'GET' || url.origin !== location.origin) return;
  if (r.mode === 'navigate') { e.respondWith(fetch(r).catch(() => caches.match('/'))); return; }
  if (/^\/(icons|logos)\//.test(url.pathname)) {
    e.respondWith(caches.open(V).then(async (c) => {
      const hit = await c.match(r);
      const net = fetch(r).then((res) => { if (okType(res)) c.put(r, res.clone()); return res; }).catch(() => null);
      if (hit) { e.waitUntil(net); return hit; }
      return (await net) || Response.error();
    }));
    return;
  }
  if (url.pathname.startsWith('/assets/')) {
    e.respondWith(caches.match(r).then((h) => h || fetch(r).then((res) => { if (okType(res)) { const c = res.clone(); caches.open(V).then((x) => x.put(r, c)); } return res; })));
    return;
  }
  e.respondWith(fetch(r).then((res) => { if (okType(res)) { const c = res.clone(); caches.open(V).then((x) => x.put(r, c)); } return res; }).catch(() => caches.match(r)));
});
