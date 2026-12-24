#!/usr/bin/env python3
"""Checks of the valley. Run: ../games-ios/.venv/bin/python tests/world_check.py [chrome|webkit] [touch]"""
import functools, http.server, os, sys, threading
from playwright.sync_api import sync_playwright
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); kind = 'webkit' if 'webkit' in sys.argv else 'chrome'
class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
srv = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(Quiet, directory=ROOT)); URL = f'http://127.0.0.1:{srv.server_address[1]}/tests/world.html'
threading.Thread(target=srv.serve_forever, daemon=True).start(); bad = []
def check(name, ok, more=''): print('ok  ' if ok else 'FAIL', name, more); ok or bad.append(name)
SIZES = ((393, 852), (360, 640), (852, 393), (820, 1180), (1180, 820))
# In each view, everything meant to be touched there is on the page, and a finger on at() finds that very thing: with it on offer, with nothing on offer, and with the finger's own turn and zoom at their limits.
TOUCH = """async () => { const out = [], T = W._t, on = p => p && p.x >= 0 && p.y >= 0 && p.x <= innerWidth && p.y <= innerHeight, same = (o, p) => p && ['kind', 'b', 'j', 'i', 'k', 'h'].every(k => o[k] == null || o[k] === p[k]);
  const at = o => o.kind === 'bed' ? W.at('bed', o.b) : o.kind === 'spot' ? W.at('spot', o.b, o.j) : o.kind === 'bird' ? W.at('bird', o.i) : o.kind === 'food' ? W.at('food', o.k, o.h) : W.at(o.kind, o.k);
  const garden = [0, 1, 2].flatMap(b => [0, 1, 2, 3, 4].map(j => { const q = NOW.beds[b][j]; return q ? {kind: 'bird', i: q.i, b, j} : {kind: 'spot', b, j}; })), of = b => garden.filter(o => o.b === b);
  const food = NOW.tray.flatMap((d, k) => d.length > 1 ? [{kind: 'food', k, h: 0}, {kind: 'food', k, h: 1}] : [{kind: 'food', k}]);
  const sets = [['board', garden], ['board', [0, 1, 2].map(b => ({kind: 'bed', b}))], ['0', of(0)], ['1', of(1)], ['2', of(2)], ['tray', [...food, {kind: 'shake'}, {kind: 'hive'}]], ['show', [0, 1, 2].map(k => ({kind: 'wader', k})).concat({kind: 'mist'})], ['goals', [0, 1, 2, 3].map(k => ({kind: 'stone', k}))], ['trellis', NOW.trellis.leaf.map((_, k) => ({kind: 'leaf', k}))]];
  for (const [v, L] of sets) for (const free of [0, 1]) for (const offered of [1, 0]) { GO(v); W.offer(offered ? L : []); const f = T.free, moves = free ? [[1, 1, 1], [-1, -1, 1], [1, -1, 1], [-1, 1, 1]] : [[0, 0, 1]]; if (!offered && L[0].kind === 'bed') continue;
    for (const [a, b] of moves) { Object.assign(f, {yaw: a * T.LIM.yaw, pitch: b > 0 ? T.LIM.up : -T.LIM.dn, z: 1, px: 0, py: 0}); if (!a) f.pitch = 0;
      let near = 1e9, small = 1e9, off = 0; const P = L.map(at); L.forEach((o, n) => { const p = P[n]; if (!on(p)) { off++; if (!free) out.push(`${v}: ${JSON.stringify(o)} is off the page`); return; } small = Math.min(small, p.r); const got = W.pick(p.x, p.y); if (!same(o, got)) out.push(`${v}${free ? ' turned' : ''}${offered ? ' on offer' : ''}: ${JSON.stringify(o)} found ${JSON.stringify(got)}`); P.forEach((q, m) => { if (m < n && on(q)) near = Math.min(near, Math.hypot(p.x - q.x, p.y - q.y)); }); });
      if (offered && small < 22) out.push(`${v}: something on offer has a radius of ${small}`); if (!free && offered) out.info = (out.info || '') + `${v} r${Math.round(small)} gap${Math.round(near)}  `; } }
  W.offer([]); GO('board'); return {out: out.slice(0, 12), n: out.length, info: out.info}; }"""
with sync_playwright() as pw:
    b = pw.webkit.launch() if kind == 'webkit' else pw.chromium.launch(channel='chrome', headless=True, args=['--use-angle=metal', '--enable-gpu', '--js-flags=--expose-gc'])
    def page(q='', size=(393, 852), dpr=2, init=None):
        c = b.new_context(viewport={'width': size[0], 'height': size[1]}, device_scale_factor=dpr); p = c.new_page(); p.errs = []
        p.on('pageerror', lambda e: p.errs.append(str(e))); p.on('console', lambda m: p.errs.append(m.text) if m.type in ('error', 'warning') and not any(w in m.text for w in ('404', 'WEBGL_lose', 'Context Lost', 'Context Restored', 'GPU stall')) else None)
        if init: p.add_init_script(init)
        p.goto(URL + '?bare' + q); p.wait_for_function('self.READY', timeout=60000); return p
    for size in SIZES:
        for birds in ('full', 'half', 'none'):
            p = page(f'&x=15&n=7&birds={birds}', size); r = p.evaluate(TOUCH); check(f'touch {size[0]}x{size[1]} {birds}', not r['n'], r['info'] if not r['n'] else f"{r['n']} wrong: {r['out']}"); check('  no page errors', not p.errs, str(p.errs[:3])); p.context.close()
    b.close()
srv.shutdown(); print('FAILED: ' + ', '.join(bad) if bad else 'all good'); sys.exit(1 if bad else 0)
