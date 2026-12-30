#!/usr/bin/env python3
"""Every box that scrolls answers a finger, and the players' row shows every score: scroll.py [WxH].
On iOS a box whose computed pointer-events is none can't be scrolled by touch; desktop browsers scroll it anyway, so this looks at the style."""
import functools, http.server, os, sys, threading
from playwright.sync_api import sync_playwright
R = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
class H(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
    def do_GET(self):
        if self.path.split('?')[0] in ('/', '/index.html'):
            t = open(os.path.join(R, 'index.html'), encoding='utf-8').read().replace('window.__DS={', 'window.__IN=s=>eval(s);window.__DS={', 1).encode()
            self.send_response(200); self.send_header('Content-Type', 'text/html'); self.send_header('Content-Length', str(len(t))); self.end_headers(); self.wfile.write(t); return
        super().do_GET()
srv = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(H, directory=R)); threading.Thread(target=srv.serve_forever, daemon=True).start()
sizes = [tuple(map(int, a.split('x'))) for a in sys.argv[1:]] or [(393, 852), (852, 393), (375, 667)]; fails = []
DEAF = """() => [...document.querySelectorAll('*')].filter(e => { const c=getComputedStyle(e), s=/auto|scroll/; return e.clientWidth && c.pointerEvents==='none' && (s.test(c.overflowX)&&e.scrollWidth>e.clientWidth+1 || s.test(c.overflowY)&&e.scrollHeight>e.clientHeight+1); }).map(e => e.id||e.className)"""
SPILL = """() => [...document.querySelectorAll('.pls .pl')].filter(e => { const b=e.getBoundingClientRect(), n=e.querySelector('b').getBoundingClientRect(), s=e.querySelector('span').getBoundingClientRect(); return n.right>b.right+.5 || s.right>b.right+.5 || s.bottom>b.bottom+.5; }).map(e => e.innerText)"""
with sync_playwright() as p:
    b = p.chromium.launch(channel='chrome', args=['--use-angle=metal'])
    for W, HH in sizes:
        c = b.new_context(viewport={'width': W, 'height': HH}, has_touch=True); pg = c.new_page(); pg.goto(f'http://127.0.0.1:{srv.server_address[1]}/index.html'); pg.wait_for_timeout(1000)
        for simple in ('false', 'true'):
            for n, x in ((2, 0), (5, 0), (7, 8), (2, 32), (5, 32)):          # 8: up to seven players, 32: the short game
                pg.evaluate('s => __IN(s)', "void (() => { prefs.simple=%s; prefs.hide=false; prefs.fast=true; const g=makeGame({n:%d,x:%d,names:{A:'Alexandra',B:'Bartholomew',C:'Christina',D:'Dominique',E:'Evangeline',F:'Frederica',G:'Gwendolyn'},bots:{}}); g.gid='s%d%d%s'; games[g.gid]=g; openGame(g.gid); })()" % (simple, n, x, n, x, simple))
                bad = []; seen = set()
                for _ in range(24):
                    pg.wait_for_timeout(150); k = pg.evaluate("() => __DS.S&&__DS.S.ask&&__DS.S.ask.k")
                    if k not in seen: seen.add(k); pg.wait_for_timeout(350); bad += [f'{k}: deaf {z}' for z in pg.evaluate(DEAF)] + [f'{k}: spills {z!r}' for z in pg.evaluate(SPILL)]
                    pg.evaluate("() => { const L=__DS.legal(); if(L.length) __DS.act(L[0]); }")
                name = f"{W}x{HH} {'simple' if simple == 'true' else 'valley'}, {n} players{', short' if x == 32 else ''} ({len(seen)} questions)"
                print(('FAIL ' if bad else 'ok   ') + name, *bad, flush=True); bad and fails.append(name)
        # every page that opens over the game: what doesn't fit can be scrolled to
        for x in (0, 32):
            pg.evaluate('s => __IN(s)', "void (() => { prefs.simple=false; prefs.explain=true; const g=makeGame({n:2,x:%d,names:{A:'A',B:'B'},bots:{}}); g.gid='p%d'; games[g.gid]=g; openGame(g.gid); })()" % (x, x)); pg.wait_for_timeout(500)
            bad = pg.evaluate('s => __IN(s)', """(() => { const bad=[], look=(n,s) => { openSheet(s); const e=document.querySelector('#lsheet .cl')||document.querySelector('#lsheet .sheet'), c=getComputedStyle(e); if(e.scrollHeight>e.clientHeight+1&&(!/auto|scroll/.test(c.overflowY)||c.pointerEvents==='none')||(e.scrollTop=9e9,s.k!=='cards'&&document.querySelector('#lsheet .sheet').scrollHeight-1>document.querySelector('#lsheet .sheet').clientHeight&&!/auto|scroll/.test(getComputedStyle(document.querySelector('#lsheet .sheet')).overflowY))) bad.push(n); };
              for(const k of ['menu','settings','guide','goals','names','log']) if(SHEET[k]) try{ look(k,{k}); }catch(e){ if(k==='guide'||k==='settings') bad.push(k+' '+e.message); }
              for(const id of G.x&32?Object.keys(C).filter(i => C[i].short):CARDS.map(a => a[0])) look(C[id].name,{k:'bird',c:id}); closeSheet(); return bad; })()""")
            name = f"{W}x{HH} pages{', short' if x else ''}"; print(('FAIL ' if bad else 'ok   ') + name, len(bad) or '', *bad[:4], flush=True); bad and fails.append(name)
        c.close()
    b.close()
print('all passed' if not fails else f'{len(fails)} failed'); sys.exit(bool(fails))
