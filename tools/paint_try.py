#!/usr/bin/env python3
"""Paint a few birds and take a picture of them: paint_try.py 05 0u 0c  ->  shots/paint.png"""
import os, sys
from playwright.sync_api import sync_playwright
R = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); ids = sys.argv[1:] or ['05', '0u', '0c']
with sync_playwright() as p:
    b = p.chromium.launch(channel='chrome'); pg = b.new_page(viewport={'width': 1760, 'height': 760 + 576 * ((len(ids) - 1) // 3)}); er = []
    pg.on('pageerror', lambda e: er.append(str(e))); pg.goto('file://' + os.path.join(R, 'tests/paint.html')); print(pg.evaluate('ids => go(ids)', ids), er or 'no errors')
    pg.screenshot(path=os.path.join(R, 'shots/paint.png')); b.close()
