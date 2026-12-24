#!/usr/bin/env python3
"""Build the standalone site from the files in src/ (GitHub Pages serves the repo root): index.html, sw.js, manifest, icons.
The cache name in sw.js changes on every build so devices pick up new versions. Icons need Pillow."""
import hashlib, json, os, re, time
from PIL import Image
ROOT = os.path.dirname(os.path.abspath(__file__)); S = lambda *p: os.path.join(ROOT, 'src', *p); O = lambda f: os.path.join(ROOT, f)
src = open(S('dawnsong.src.html'), encoding='utf-8').read()
for name in ('ENGINE', 'PROTO', 'NET', 'NEAR', 'SYNC', 'UI'): assert f'/*@@{name}-BEGIN@@*/' in src and f'/*@@{name}-END@@*/' in src, f'missing {name} markers'
def include(m):
    if not os.path.exists(S(m.group(1))): assert os.environ.get('DS_DRAFT'), m.group(1) + ' is missing'; print('left out:', m.group(1)); return ''
    text = open(S(m.group(1)), encoding='utf-8').read(); assert '</script' not in text.lower(), m.group(1); return text
src = re.sub(r'/\*@@INCLUDE ([\w.-]+)@@\*/', include, src)
three = open(S('vendor', 'three.module.min.js'), encoding='utf-8').read()          # a module: turn its export list into one global
m = re.search(r'export\{([^}]*)\};?\s*$', three); names = [n.strip().split(' as ') for n in m.group(1).split(',') if n.strip()]
three = "(function(){'use strict';" + three[:m.start()] + '\nself.THREE={' + ','.join(f'{n[-1]}:{n[0]}' for n in names) + '};})();'
version = os.environ.get('DS_VERSION') or time.strftime('%Y%m%d-%H%M') + '-' + hashlib.sha256((src + three).encode()).hexdigest()[:8]
# every bird picture carries its own version: the page knows where the parts are on that exact picture
birds = {i: hashlib.sha1(open(O(f'bird-{i}.webp'), 'rb').read()).hexdigest()[:6] for i in sorted(json.load(open(os.path.join(ROOT, 'tools', 'painted.json'))))}
src = src.replace('/*@@BIRDV@@*/', 'const BIRDV=' + json.dumps(birds, separators=(',', ':')) + ';')
html = src.replace('@@VERSION@@', version).replace('/*@@THREE@@*/', three); assert '/*@@INCLUDE' not in html
open(O('index.html'), 'w', encoding='utf-8').write(html)
LIB = 'https://cdn.jsdelivr.net/npm/ggwave@0.4.0/ggwave.js'
open(O('sw.js'), 'w').write(f"""// Dawnsong service worker. Pages: network first (so updates arrive), everything else: cache first.
const CACHE = 'dawnsong-{version}', BIRDS = 'dawnsong-birds', LIB = '{LIB}', CORE = ['./', 'index.html', 'manifest.webmanifest', 'icon-192.png', 'icon-512.png', 'apple-touch-icon.png'];
self.addEventListener('install', e => e.waitUntil(caches.open(CACHE).then(async c => {{ await c.addAll(CORE); try {{ const r = await fetch(LIB, {{mode: 'cors'}}); if (r.ok) await c.put(LIB, r); }} catch (_) {{}} }}).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('dawnsong-') && k !== CACHE && k !== BIRDS).map(k => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {{
  const req = e.request, url = new URL(req.url);
  if (req.method !== 'GET' || url.hostname.endsWith('ntfy.sh') || url.hostname.startsWith('game-relay.')) return;
  if (req.mode === 'navigate') {{ e.respondWith(fetch(req).then(r => {{ if (r.ok) {{ const k = r.clone(); caches.open(CACHE).then(c => c.put('index.html', k)); }} return r; }}).catch(() => caches.match('index.html', {{ignoreSearch: true}}))); return; }}
  // a bird picture is kept across updates under its own version; an older one of the same bird goes
  if (url.origin === location.origin && /\\/bird-\\w+\\.webp$/.test(url.pathname)) {{ e.respondWith(caches.open(BIRDS).then(async c => {{ const hit = await c.match(req); if (hit) return hit; const r = await fetch(req).catch(() => null); if (!r) return Response.error(); if (r.ok) {{ await c.delete(req, {{ignoreSearch: true}}); await c.put(req, r.clone()); }} return r; }})); return; }}
  e.respondWith(caches.open(CACHE).then(async c => {{ const hit = await c.match(req, {{ignoreSearch: url.origin === location.origin}}); if (hit) return hit; try {{ const r = await fetch(req); if (r.ok || r.type === 'opaque') c.put(req, r.clone()); return r; }} catch (_) {{ return Response.error(); }} }}));
}});
""")
json.dump({"name": "Dawnsong", "short_name": "Dawnsong", "description": "Invite birds to your corner of a hidden valley and wake the dawn chorus. One to seven players.", "start_url": "./", "scope": "./", "display": "standalone", "orientation": "any", "background_color": "#16232f", "theme_color": "#16232f",
  "icons": [{"src": "icon-192.png", "sizes": "192x192", "type": "image/png"}, {"src": "icon-512.png", "sizes": "512x512", "type": "image/png", "purpose": "any maskable"}]}, open(O('manifest.webmanifest'), 'w'), indent=2)
if os.path.exists(S('icon.png')):
    art = Image.open(S('icon.png')).convert('RGB')
    for name, size in (('icon-512.png', 512), ('icon-192.png', 192), ('apple-touch-icon.png', 180)): art.resize((size, size), Image.LANCZOS).save(O(name), optimize=True)
else: print('no src/icon.png yet: icons skipped')
print('built', version, os.path.getsize(O('index.html')) // 1024, 'KB')
