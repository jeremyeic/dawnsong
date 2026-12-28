#!/usr/bin/env python3
"""Plays whole short games on the built page by touching it, in the plain view and in the valley: short_play.py [plain|valley] [--shots]
Every kind of question has to be answered by a touch on something the page shows, never by calling the rules."""
import http.server, os, sys, threading, functools
from playwright.sync_api import sync_playwright
R = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); OUT = os.path.join(R, 'shots'); os.makedirs(OUT, exist_ok=True)
WHICH = [a for a in sys.argv[1:] if a in ('plain', 'valley')] or ['plain', 'valley']; SHOTS = '--shots' in sys.argv
class H(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
    def do_GET(self):
        if self.path.split('?')[0] in ('/', '/index.html'):
            t = open(os.path.join(R, 'index.html'), encoding='utf-8').read().replace('window.__DS={', 'window.__IN=s=>eval(s);window.__DS={', 1).encode()
            self.send_response(200); self.send_header('Content-Type', 'text/html'); self.send_header('Content-Length', str(len(t))); self.end_headers(); self.wfile.write(t); return
        super().do_GET()
srv = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(H, directory=R)); threading.Thread(target=srv.serve_forever, daemon=True).start(); URL = f'http://127.0.0.1:{srv.server_address[1]}/index.html'
READY = "() => window.__DS.S.over || (window.__DS.V && !window.__DS.playing && window.__DS.legal().length)"
# what to do next: the kind of question and a sensible answer among the legal ones
PICK = """() => { const S=__DS.S, L=__DS.legal(), k=S.ask.k, by=c => L.filter(x => x[0]===c); if(k==='keep') return ['keep']; const i=by('i').sort((a,b) => C[b.slice(1,3)].pts-C[a.slice(1,3)].pts); if(k==='turn'){ if(i.length) return ['turn',i[0]]; const n=__DS.S.round%4; if(n===3&&by('e').length) return ['turn',by('e')[0]]; if(by('p').length&&n!==1) return ['turn',by('p')[0]]; return ['turn',by('d')[0]||by('p')[0]||by('e')[0]||L[0]]; } const c=L.find(x => x!=='n')||L[0]; return [k,c]; }""".replace('C[', "__IN('C')[")
# until every new bird has its card, a known bird stands in for it here
FILL = """() => { const C=__IN('C'), old=Object.values(C).filter(c => !c.short); let n=0; for(const [id,art,cost,pts,eggs,pow] of __IN('SHORT_CARDS')) if(!C[id]){ const o=old[7*n++%old.length]; C[id]={...o,id,art:o.id,cost:cost.replace(/e/g,''),ec:(cost.match(/e/g)||[]).length,pts,eggs,pow,x:32,short:1,back:'sbgf'[n%4]}; } return n; }"""
bad = []; seen = set(); miss = []
with sync_playwright() as p:
    b = p.chromium.launch(channel='chrome', headless=True, args=['--use-angle=metal'])
    for way in WHICH:
        for n, goals in ((2, False), (4, True)):
            errs = []; pg = b.new_page(viewport={'width': 393, 'height': 852}, device_scale_factor=2 if SHOTS else 1, has_touch=True); pg.on('pageerror', lambda e: errs.append(str(e))); pg.on('console', lambda m: errs.append(m.text) if m.type == 'error' else None)
            shot = lambda s: SHOTS and pg.screenshot(path=os.path.join(OUT, f'short-{way}-{n}-{s}.png'))
            pg.goto(URL, wait_until='load'); pg.wait_for_function('() => window.__DS'); left = pg.evaluate(FILL); pg.evaluate("w => { __DS.prefs.fast=true; __DS.prefs.simple=w; __IN('savePrefs()'); __IN('render()'); }", way == 'plain'); pg.wait_for_timeout(400)
            pg.tap('[data-act=mode][data-v="1"]')
            if pg.locator('[data-act=n][data-n="1"]').count(): bad.append('the short game offers a game alone')
            pg.tap(f'[data-act=n][data-n="{n}"]')
            if goals != pg.evaluate("() => !!__DS.prefs.sgoals"): pg.tap('[data-act=sgoals]')
            shot('home'); pg.tap('[data-act=start]'); moves = 0; kinds = set(); say = {}
            while moves < 400:
                try: pg.wait_for_function(READY, timeout=60000)
                except Exception: bad.append(f'{way} {n}: stuck at ' + pg.evaluate("() => JSON.stringify(__DS.S?{ask:__DS.S.ask,on:__DS.S.cur,playing:__DS.playing}:'no game')")+f' {errs[:3]}'); break
                if pg.evaluate('!!__DS.S.over'): break
                k, *c = pg.evaluate(PICK); c = c[0] if c else None; kinds.add(k); before = pg.evaluate('__DS.G.moves.length')
                def T(s):                              # food in the basket hops while it can be chosen, which a finger doesn't mind
                    r = pg.evaluate("s => { const e=document.querySelector(s); if(!e||!e.closest('.basket')) return null; const r=e.getBoundingClientRect(); return [r.x+r.width/2,r.y+r.height/2]; }", s)
                    pg.touchscreen.tap(*r) if r else pg.locator(s).first.tap(timeout=5000)
                def tag(name):
                    if name not in say: pg.wait_for_timeout(700 if way == 'valley' else 60); say[name] = pg.evaluate("() => [document.querySelector('#say,#panel .say')?.innerText||'',document.body.innerText]")[0].replace('\n', ' / '); shot(name)
                def press(c):                          # the touch has only shown what it would do; now its button
                    if pg.evaluate('__DS.G.moves.length') != before: bad.append(f'{way} {n}: {k} {c} happened without asking')
                    elif pg.evaluate('__DS.ui.pre') != c and c[0] != 'd': bad.append(f"{way} {n}: {k} {c} shows {pg.evaluate('__DS.ui.pre')}")
                    tag('pre' + k + c[0]); pg.wait_for_timeout(260); T(f'[data-act=code][data-k="{c}"]')
                try:
                    tag(k)
                    if way == 'plain':
                        if k == 'keep': T('[data-act=kcs][data-j="0"]'); T('[data-act=kcs][data-j="2"]'); tag('keep2'); T('[data-act=kgos]')
                        elif c[0] == 'i':
                            T(f'.hand .card[data-c="{c[1:3]}"]'); tag('sel'); T('[data-act=into]')
                            if pg.evaluate("!!__IN('ui').pay"): tag('pay'); pg.wait_for_timeout(260); T('.pays [data-act=code]')
                        elif c[0] == 'd': T(f'.show [data-act=shown][data-k="{c[1]}"]'); press(c)
                        elif c[0] == 'e' and k == 'turn': T('[data-act=layeggs]'); tag('laying'); T(f'[data-act=pick][data-k="{c}"]'); press(c)
                        elif c[0] == 'h': T(f'.hand .card[data-c="{c[1:]}"]'); press(c)
                        elif c in 'yn': T(f'[data-act=code][data-k="{c}"]')
                        else: T(f'[data-act=pick][data-k="{c}"]'); press(c)
                    else:
                        def tap(t):                    # a real touch, where the valley says the thing is; what the touch meets has to be that thing
                            q = pg.evaluate("t => { const A={hand:[t.k],spot:[t.b,t.j],wader:[t.k],food:[t.k],nest:[],stone:[t.k],bird:[t.i]}[t.kind], q=WORLD.at(t.kind,...A); if(!q) return null; const h=__IN('pickAt')(q.x,q.y), e=document.elementFromPoint(q.x,q.y); return {x:q.x,y:q.y,hit:h&&{kind:h.kind,k:h.k,i:h.i,j:h.j},on:e?e.id||e.className||e.tagName:'nothing',w:innerWidth,h:innerHeight}; }", t)
                            if not q: raise Exception(f'the valley has no place for {t}')
                            h = q['hit'] or {}; key = {'hand': 'k', 'wader': 'k', 'food': 'k', 'bird': 'i', 'stone': 'k'}.get(t['kind'])
                            if not (0 <= q['x'] <= q['w'] and 0 <= q['y'] <= q['h']): raise Exception(f'{t} is off the screen at {q}')
                            if h.get('kind') != t['kind'] or key and h.get(key) != t[key]: miss.append(f'{way} {n}: a touch on {t} meets {q["hit"]} ({q["on"]})')
                            pg.touchscreen.tap(q['x'], q['y']); pg.wait_for_timeout(120)
                        if k == 'keep': tap({'kind': 'hand', 'k': 0}); tap({'kind': 'hand', 'k': 2}); tag('keep2'); T('[data-act=kgos]')
                        elif c[0] == 'i':
                            j = pg.evaluate("c => __DS.S.P[__DS.S.ask.w].hand.indexOf(c)", c[1:3]); tap({'kind': 'hand', 'k': j}); tag('sel'); tap({'kind': 'spot', 'b': 0, 'j': pg.evaluate("() => __DS.S.P[__DS.S.ask.w].beds[0].length")})
                            if pg.evaluate("!!__IN('ui').pay"): tag('pay'); pg.wait_for_timeout(260); T('.pays [data-act=code],.tag [data-act=code]')
                        elif c[0] == 'd':
                            tap({'kind': 'wader', 'k': int(c[1])}); tag('look' + k)
                            press(c)
                        elif c[0] == 'p': tap({'kind': 'food', 'k': int(c[1])}); press(c)
                        elif c == 'e10': tap({'kind': 'nest'}); press(c)
                        elif c[0] == 'e':
                            if k == 'turn': T('[data-act=layeggs]'); tag('laying')
                            tap(pg.evaluate("j => { const S=__DS.S, q=S.P[S.ask.w].beds[0][j]; return {kind:'bird',b:0,j,i:q.i}; }", int(c[2]))); press(c)
                        elif c[0] == 'h': tap({'kind': 'hand', 'k': pg.evaluate("c => __DS.S.P[__DS.S.ask.w].hand.indexOf(c)", c[1:])}); press(c)
                        else: T(f'[data-act=code][data-k="{c}"]')
                    pg.wait_for_function('n => __DS.G.moves.length>n', arg=before, timeout=6000)
                except Exception as e: shot('bad'); bad.append(f'{way} {n}: {k} {c} did nothing: {str(e).splitlines()[0]} · {errs[:2]}'); break
                moves += 1
                if moves in (8, 24): pg.wait_for_function(READY, timeout=60000); pg.wait_for_timeout(500); shot(f'm{moves}')
            seen |= kinds
            if not pg.evaluate('!!__DS.S'): pg.close(); continue
            try: pg.wait_for_selector('.sheet .tot', timeout=8000); pg.wait_for_timeout(500); shot('over')
            except Exception: bad.append(f'{way} {n}: no result sheet at the end')
            left and print('stand-ins for', left, 'cards'); print(way, n, 'players · touches', moves, '· finished', pg.evaluate('!!__DS.S.over'), '· rounds', pg.evaluate('__DS.S.round'), '· scores', pg.evaluate("() => Object.keys(__DS.S.P).map(w => __IN('E').score(__DS.S,w).total)"), '· asked', sorted(kinds))
            if '-v' in sys.argv: print('   ', say)
            if errs: bad.append(f'{way} {n}: page errors {errs[:4]}')
            pg.close()
    b.close()
bad += miss[:12]
print('PROBLEMS:' if bad else 'all fine', *bad, sep='\n  ' if bad else ' '); sys.exit(bool(bad))
