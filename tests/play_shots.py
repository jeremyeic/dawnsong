#!/usr/bin/env python3
"""Plays the built page by touching it, and takes pictures: play_shots.py"""
import http.server, os, threading, functools
from playwright.sync_api import sync_playwright
R = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); OUT = os.path.join(R, 'shots'); os.makedirs(OUT, exist_ok=True)
class H(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
srv = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(H, directory=R)); threading.Thread(target=srv.serve_forever, daemon=True).start()
STILL = "() => window.__DS.V && !window.__DS.playing && window.__DS.legal().length"
PICK = """() => { const D=__DS, S=D.S, L=D.legal(); if(!L.length) return null; if(S.ask.k==='keep') return 'keep'; const i=L.filter(c=>c[0]==='i'); if(i.length) return i.sort((a,b)=>C[b.slice(1,3)].pts-C[a.slice(1,3)].pts)[0]; if(S.ask.k==='turn'){ const p=S.P[S.cur], f=Object.values(p.food).reduce((a,b)=>a+b); return f<3?'b0':p.hand.length<2?'b2':'b1'; } return L.includes('y')?'y':L[0]; }"""
with sync_playwright() as p:
    b = p.chromium.launch(channel='chrome'); errs = []
    pg = b.new_page(viewport={'width': 393, 'height': 852}, device_scale_factor=2, has_touch=True); pg.on('pageerror', lambda e: errs.append(str(e))); pg.on('console', lambda m: errs.append(m.text) if m.type in ('error', 'warning') else None)
    shot = lambda n: pg.screenshot(path=os.path.join(OUT, 'play-' + n + '.png'))
    pg.goto(f'http://127.0.0.1:{srv.server_address[1]}/index.html', wait_until='networkidle'); pg.evaluate("__DS.prefs.fast=true"); shot('home'); pg.tap('[data-act=n][data-n="3"]'); pg.tap('[data-act=start]')
    pg.wait_for_function(STILL); pg.wait_for_timeout(300); shot('begin')
    pg.tap('.card[data-j="0"]'); pg.tap('.card[data-j="1"]'); pg.tap('[data-act=kf][data-j="3"]'); pg.tap('[data-act=kf][data-j="4"]'); pg.tap('[data-act=ka][data-j="0"]'); pg.tap('[data-act=kgo]')
    n = 0
    while n < 400:
        pg.wait_for_function("() => window.__DS.S.over || (window.__DS.V && !window.__DS.playing && window.__DS.legal().length)", timeout=60000)
        if pg.evaluate('!!__DS.S.over'): break
        c = pg.evaluate(PICK); ok = pg.evaluate('c => __DS.act(c)', c); assert ok, c; n += 1
        if n in (6, 26, 60): pg.wait_for_function("() => window.__DS.S.over || (!window.__DS.playing && window.__DS.legal().length)", timeout=60000); pg.wait_for_timeout(250); shot(f'move{n}')
    pg.wait_for_timeout(900); shot('over'); print('moves by hand', n, '· finished', pg.evaluate('!!__DS.S.over'), '· scores', pg.evaluate('E.seatsOf(__DS.S).map(w=>E.score(__DS.S,w).total)'), '· errors', errs[:6] or 'none'); b.close()
