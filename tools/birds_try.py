#!/usr/bin/env python3
"""Look at the moving birds (add "film" for a short video, shots/birds.mp4): birds_try.py 05 0u 0c  ->  shots/birds.png (each bird: standing, turned, singing, flying)"""
import base64, functools, http.server, os, sys, threading
from playwright.sync_api import sync_playwright
R = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); ids = [a for a in sys.argv[1:] if a not in ('film', 'wind')] or ['05', '0u', '0c']
class H(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
srv = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(H, directory=R)); threading.Thread(target=srv.serve_forever, daemon=True).start()
with sync_playwright() as p:
    b = p.chromium.launch(channel='chrome'); pg = b.new_page(viewport={'width': 1600, 'height': 400 * len(ids)}); er = []
    pg.on('pageerror', lambda e: er.append(str(e))); pg.on('console', lambda m: er.append(m.text[:600]) if m.type in ('error', 'warning') else None)
    pg.goto(f'http://127.0.0.1:{srv.server_address[1]}/tests/birds.html'); pg.wait_for_function('window.ok', timeout=20000)
    pg.evaluate('ids => go(ids.flatMap(i => [i, i, i, i]), 4)', ids)
    pg.evaluate("""() => { B.forEach((b, i) => { const k = i % 4; if (k === 1) b.obj.rotation.y = -.95; if (k === 2) b.sing(9); if (k === 3) { b.fly(true); b.obj.rotation.y = -.45; b.obj.position.y += .35; } }); for (let i = 0; i < 37; i++) step(1 / 60); }""")
    print(pg.evaluate('draw()'), er[:5] or 'no errors'); pg.screenshot(path=os.path.join(R, 'shots/birds.png'))
    if 'film' in sys.argv:
        pg = b.new_page(viewport={'width': 1280, 'height': 640}, device_scale_factor=1.5); pg.on('pageerror', lambda e: er.append(str(e))); pg.goto(f'http://127.0.0.1:{srv.server_address[1]}/tests/birds.html'); pg.wait_for_function('window.ok', timeout=20000)
        pg.evaluate('a => go(a, 3)', ids); ty, d = pg.evaluate('film(12)'); f = os.path.join(R, 'shots/birds.' + ('mp4' if 'mp4' in ty else 'webm')); open(f, 'wb').write(base64.b64decode(d)); pg.screenshot(path=os.path.join(R, 'shots/birds-film.png')); print(ty, os.path.getsize(f) // 1024, 'KB', er[:3])
    if 'wind' in sys.argv:
        from PIL import Image
        pg = b.new_page(viewport={'width': 700, 'height': 560}, device_scale_factor=2); pg.on('pageerror', lambda e: er.append(str(e))); pg.goto(f'http://127.0.0.1:{srv.server_address[1]}/tests/birds.html'); pg.wait_for_function('window.ok', timeout=20000); pg.evaluate('a => go(a, 1)', ids[:1]); shots = []
        for k, w in enumerate([0, 1, 1, 1]):
            pg.evaluate("w => { let t = 3 + w * 1.1; performance.now = () => t * 1000; BIRDS.wind(w ? 1 : 0); for (let i = 0; i < 6; i++) { t += .016; step(.0001); } draw(); }", w * (1 + k * .13)); f = os.path.join(R, f'shots/wind-{k}.png'); pg.screenshot(path=f); shots.append(Image.open(f).convert('RGB').crop((300, 130, 1100, 1010))); os.remove(f)
        im = Image.new('RGB', (3200, 880)); [im.paste(q, (k * 800, 0)) for k, q in enumerate(shots)]; im.save(os.path.join(R, 'shots/wind.png')); print('wind', er[:3])
    b.close()
