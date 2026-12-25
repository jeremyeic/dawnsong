#!/usr/bin/env python3
"""Paint a few birds and take a picture of them: paint_try.py 05 0u 0c, or all3 05 for standing, flying and wing  ->  shots/paint.png, or the file named in OUT"""
import os, sys
from playwright.sync_api import sync_playwright
R = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); ids = [a for a in sys.argv[1:] if a != 'all3'] or ['05', '0u', '0c']; all3 = 'all3' in sys.argv; rows = len(ids) if all3 else (len(ids) + 2) // 3
with sync_playwright() as p:
    b = p.chromium.launch(channel='chrome'); pg = b.new_page(viewport={'width': 1760, 'height': 760 + 576 * (rows - 1)}); er = []
    pg.on('pageerror', lambda e: er.append(str(e))); pg.goto('file://' + os.path.join(R, 'tests/paint.html')); pg.evaluate("a => { window.modes = a ? ['perch', 'fly', 'wing'] : ['perch']; }", all3); print(pg.evaluate('ids => go(ids)', ids), er or 'no errors')
    pg.screenshot(path=os.path.join(R, os.environ.get('OUT', 'shots/paint.png'))); b.close()
