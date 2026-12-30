#!/usr/bin/env python3
"""Opened with an iPhone already sideways: what is fixed to the screen is 750 wide at first and grows to 874 a moment later, often with no resize event.
The 3D picture must get the page's size, and look as it does on a page that had its size from the start. Home, and a saved game that opens while the page still grows.
sideways.py   SHOTS=<folder> keeps the pictures"""
import functools, http.server, io, os, sys, threading
from PIL import Image, ImageChops, ImageStat
from playwright.sync_api import sync_playwright
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); SHOTS = os.environ.get('SHOTS')
class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
site = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(Quiet, directory=ROOT)); threading.Thread(target=site.serve_forever, daemon=True).start()
URL = f'http://127.0.0.1:{site.server_address[1]}/index.html'; bad = n = 0
NARROW = """if(location.search.includes('grow')) new MutationObserver((_,o)=>{if(document.body){o.disconnect();document.body.style.cssText='width:750px;transform:translateZ(0)'}}).observe(document,{childList:true,subtree:true});if(location.search.includes('home'))localStorage.setItem('dawnsong.cur','null')"""      # what is fixed then keeps to the body; home: not the last game
PIC = "()=>{const c=document.querySelector('#world');return [c.width/c.clientWidth,c.height/c.clientHeight,c.clientWidth]}"
X = '__DS'; PREFS = """self.__RELAY='http://127.0.0.1:9';if(!localStorage.getItem('dawnsong.prefs'))localStorage.setItem('dawnsong.prefs','{"music":false,"fx":false,"hide":false,"gfx":"high"}')"""
START = "()=>{const X=__DS;X.prefs.short=false;X.ui.via='here';X.ui.n=2;X.prefs.seats={1:'p'};X.DO.start();return X.G.gid}"
def look(pg, grow, q=''):
    """Opens the page, at once or growing after so many ms; the picture's size against the page's, and a screenshot"""
    pg.goto(URL + '?' + ('grow&' if grow is not None else '') + q, wait_until='commit'); pg.wait_for_function(f'()=>window.{X}', timeout=30000)
    if grow is not None: pg.wait_for_timeout(grow); pg.evaluate("()=>{document.body.style.cssText=''}")
    pg.wait_for_timeout(3500); return pg.evaluate(PIC), Image.open(io.BytesIO(pg.screenshot())).convert('RGB')
def far(a, b): return sum(ImageStat.Stat(ImageChops.difference(a, b)).mean) / 3
with sync_playwright() as p:
    b = p.chromium.launch(channel='chrome', args=['--use-angle=metal'])
    ctx = b.new_context(viewport={'width': 874, 'height': 292}, device_scale_factor=2, has_touch=True, reduced_motion='reduce', service_workers='block'); ctx.add_init_script(PREFS); ctx.add_init_script(NARROW); pg = ctx.new_page()
    pg.goto(URL); pg.wait_for_function(f'()=>window.{X}', timeout=30000); pg.wait_for_timeout(1500); gid = pg.evaluate(START); pg.wait_for_timeout(1500)
    for where, q in (('home', 'home'), ('a saved game', 'open=' + gid)):
        _, was = look(pg, None, q); _, two = look(pg, None, q); same = far(was, two)              # the picture moves a little by itself
        for ms in (0, 120, 500, 1500, 3000):
            s, im = look(pg, ms, q); d = far(was, im); ok = abs(s[0] / s[1] - 1) < .01 and s[2] == 874 and d < max(1.5, same * 2); n += 1; bad += not ok
            print('ok  ' if ok else 'FAIL', f'{where}, grown after {ms} ms: drawn {s[1] / s[0]:.3f} times as wide as it should be, differs {d:.2f} (two alike: {same:.2f})', flush=True)
            if SHOTS: os.makedirs(SHOTS, exist_ok=True); im.save(f'{SHOTS}/{where.split()[-1]}-{ms}.png'); was.save(f'{SHOTS}/{where.split()[-1]}-steady.png')
    b.close()
print('ALL GOOD' if not bad else f'{bad} OF {n} WRONG'); sys.exit(1 if bad else 0)
