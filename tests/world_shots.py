#!/usr/bin/env python3
"""Pictures of the valley into shots/. world_shots.py name:WxH[@dpr]:query ... or no arguments for the usual set."""
import functools, http.server, os, sys, threading
from playwright.sync_api import sync_playwright
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); OUT = os.path.join(ROOT, 'shots'); os.makedirs(OUT, exist_ok=True)
class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
srv = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(Quiet, directory=ROOT)); threading.Thread(target=srv.serve_forever, daemon=True).start()
URL = f'http://127.0.0.1:{srv.server_address[1]}/tests/world.html'
USUAL = [f'{b}-s{s}:{z}:view=board&season={s}&birds={b}' for z in ('393x852', '1180x820') for s in range(4) for b in ('full',)] + [f'empty-s0:{z}:view=board&birds=none' for z in ('393x852', '360x640', '852x393', '820x1180', '1180x820')] + ['full:360x640:view=board', 'full:852x393:view=board', 'full:820x1180:view=board', 'home:393x852:view=home']
FRAME = {'393x852': '6,101,381,422', '852x393': '6,52,469,333', '1180x820': '6,127,649,685', '820x1180': '6,101,808,731', '360x640': '6,114,348,218'}      # the part of the page the short game's panels leave free
USUAL += [f'short-{b}-s{s}:{z}:short={b}&season={s}&frame={FRAME[z]}' for z, L in (('393x852', (('full', 0), ('odd', 1), ('three', 2), ('none', 3), ('tails', 0))), ('852x393', (('full', 0), ('odd', 2))), ('1180x820', (('full', 1), ('odd', 0))), ('820x1180', (('tails', 2),)), ('360x640', (('full', 0),))) for b, s in L]
with sync_playwright() as p:
    b = p.chromium.launch(channel='chrome', headless=True, args=['--use-angle=metal', '--enable-gpu'])
    for a in sys.argv[1:] or USUAL:
        name, size, q = a.split(':', 2); size, _, d = size.partition('@'); w, h = map(int, size.split('x')); c = b.new_context(viewport={'width': w, 'height': h}, device_scale_factor=float(d or 2)); pg = c.new_page(); errs = []
        pg.on('pageerror', lambda e: errs.append(str(e))); pg.on('console', lambda m: errs.append(m.text[:1500]) if m.type in ('error', 'warning') and '404' not in m.text and 'GPU stall' not in m.text else None)
        lv = {'low': 0, 'mid': 1}.get(next((v[4:] for v in q.split('&') if v.startswith('gfx=')), ''), 2); pg.goto(URL + '?' + ('' if 'gfx=' in q else 'gfx=high&') + q.replace('gfx=mid', 'gfx=high')); pg.wait_for_function('self.READY', timeout=60000); pg.evaluate('W._t.done'); 'short=' in q and pg.wait_for_function('W._t.X.s6', timeout=30000); pg.evaluate('n => W._t.setQ(n)', lv); pg.wait_for_timeout(int(os.environ.get('WAIT', 700))); f = os.path.join(OUT, f'world-{name}-{w}x{h}.png'); pg.screenshot(path=f); print(f, pg.evaluate("[W._t.err || '', Math.round(W._t.X.slow || 0), JSON.stringify(W._t.step(.016))]"), errs[:3] or ''); c.close()
    b.close()
