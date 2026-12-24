#!/usr/bin/env python3
"""Look at the live 3D birds (add "film" for a short video, shots/birds3d.mp4): birds3d_try.py 05 0u 0c  ->  shots/birds3d.png (each bird: standing, turned, singing, flying)"""
import base64, functools, http.server, os, sys, threading
from playwright.sync_api import sync_playwright
R = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); ids = [a for a in sys.argv[1:] if a != 'film'] or ['05', '0u', '0c']
class H(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
srv = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(H, directory=R)); threading.Thread(target=srv.serve_forever, daemon=True).start()
with sync_playwright() as p:
    b = p.chromium.launch(channel='chrome'); pg = b.new_page(viewport={'width': 1600, 'height': 400 * len(ids)}); er = []
    pg.on('pageerror', lambda e: er.append(str(e))); pg.on('console', lambda m: er.append(m.text[:600]) if m.type in ('error', 'warning') else None)
    pg.goto(f'http://127.0.0.1:{srv.server_address[1]}/tests/birds3d.html'); pg.wait_for_function('window.ok', timeout=20000)
    pg.evaluate('ids => go(ids.flatMap(i => [i, i, i, i]), 4)', ids)
    pg.evaluate("""() => { B.forEach((b, i) => { const k = i % 4; if (k === 1) b.obj.rotation.y = -.95; if (k === 2) b.sing(9); if (k === 3) { b.fly(true); b.obj.rotation.y = -.45; b.obj.position.y += .35; } }); for (let i = 0; i < 37; i++) step(1 / 60); }""")
    print(pg.evaluate('draw()'), er[:5] or 'no errors'); pg.screenshot(path=os.path.join(R, 'shots/birds3d.png'))
    if 'film' in sys.argv:
        pg = b.new_page(viewport={'width': 1280, 'height': 800}); pg.on('pageerror', lambda e: er.append(str(e))); pg.goto(f'http://127.0.0.1:{srv.server_address[1]}/tests/birds3d.html'); pg.wait_for_function('window.ok', timeout=20000)
        pg.evaluate('a => go(a, 3)', ids); ty, d = pg.evaluate('film(12)'); f = os.path.join(R, 'shots/birds3d.' + ('mp4' if 'mp4' in ty else 'webm')); open(f, 'wb').write(base64.b64decode(d)); pg.screenshot(path=os.path.join(R, 'shots/birds3d-film.png')); print(ty, os.path.getsize(f) // 1024, 'KB', er[:3])
    b.close()
