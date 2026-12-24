#!/usr/bin/env python3
"""Pictures to look at while working: shots.py cards"""
import http.server, os, sys, threading, functools
from playwright.sync_api import sync_playwright
R = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); OUT = os.path.join(R, 'shots'); os.makedirs(OUT, exist_ok=True)
class H(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
srv = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(H, directory=R)); threading.Thread(target=srv.serve_forever, daemon=True).start()
base = f'http://127.0.0.1:{srv.server_address[1]}/tests/'
with sync_playwright() as p:
    b = p.chromium.launch(channel='chrome'); errs = []
    for name, url, w, h in [('cards-all', 'cards.html?n=7', 1500, 1200), ('cards-close', 'cards.html?n=3&ids=05,0c,0o,06,0u,0q', 1080, 900)]:
        pg = b.new_page(viewport={'width': w, 'height': 200}, device_scale_factor=2 if 'close' in name else 1.5); pg.on('pageerror', lambda e: errs.append(str(e))); pg.on('console', lambda m: errs.append(m.text) if m.type == 'error' else None)
        pg.goto(base + url, wait_until='networkidle'); pg.wait_for_timeout(400); pg.screenshot(path=os.path.join(OUT, name + '.png'), full_page=True); pg.close()
    b.close(); print('errors:', errs or 'none')
