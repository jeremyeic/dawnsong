// Dawnsong service worker. Pages: network first (so updates arrive), everything else: cache first.
const CACHE = 'dawnsong-20261224-1429-e189c898', BIRDS = 'dawnsong-birds', LIB = 'https://cdn.jsdelivr.net/npm/ggwave@0.4.0/ggwave.js', CORE = ['./', 'index.html', 'manifest.webmanifest', 'icon-192.png', 'icon-512.png', 'apple-touch-icon.png'];
self.addEventListener('install', e => e.waitUntil(caches.open(CACHE).then(async c => { await c.addAll(CORE); try { const r = await fetch(LIB, {mode: 'cors'}); if (r.ok) await c.put(LIB, r); } catch (_) {} }).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('dawnsong-') && k !== CACHE && k !== BIRDS).map(k => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  const req = e.request, url = new URL(req.url);
  if (req.method !== 'GET' || url.hostname.endsWith('ntfy.sh') || url.hostname.startsWith('game-relay.')) return;
  if (req.mode === 'navigate') { e.respondWith(fetch(req).then(r => { if (r.ok) { const k = r.clone(); caches.open(CACHE).then(c => c.put('index.html', k)); } return r; }).catch(() => caches.match('index.html', {ignoreSearch: true}))); return; }
  // a bird picture is kept across updates under its own version; an older one of the same bird goes
  if (url.origin === location.origin && /\/bird-\w+\.webp$/.test(url.pathname)) { e.respondWith(caches.open(BIRDS).then(async c => { const hit = await c.match(req); if (hit) return hit; const r = await fetch(req).catch(() => null); if (!r) return Response.error(); if (r.ok) { await c.delete(req, {ignoreSearch: true}); await c.put(req, r.clone()); } return r; })); return; }
  e.respondWith(caches.open(CACHE).then(async c => { const hit = await c.match(req, {ignoreSearch: url.origin === location.origin}); if (hit) return hit; try { const r = await fetch(req); if (r.ok || r.type === 'opaque') c.put(req, r.clone()); return r; } catch (_) { return Response.error(); } }));
});
