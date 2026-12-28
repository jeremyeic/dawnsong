#!/usr/bin/env python3
"""Plays in the 3D valley with real touches at the places WORLD.at() gives, and takes pictures. valley.py [WxH] [turns] [x]"""
import functools, http.server, os, sys, threading, time
from playwright.sync_api import sync_playwright
R = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); OUT = os.path.join(R, 'shots'); os.makedirs(OUT, exist_ok=True)
class H(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
srv = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(H, directory=R)); threading.Thread(target=srv.serve_forever, daemon=True).start()
size = sys.argv[1] if len(sys.argv) > 1 else '393x852'; W, HH = map(int, size.split('x')); TURNS = int(sys.argv[2]) if len(sys.argv) > 2 else 8; XP = int(sys.argv[3]) if len(sys.argv) > 3 else 0
IDLE = "() => { const D=__DS; return D.S && (D.S.over || (D.V===D.S && !D.playing && D.legal().length)); }"
WANT = """() => { const D=__DS, S=D.S, L=D.legal(), p=S.P[S.cur], a=S.ask; if(a.k==='turn'){ const i=L.filter(c=>c[0]==='i').sort((x,y)=>C[y.slice(1,3)].pts-C[x.slice(1,3)].pts); if(i.length) return ['invite',i[0]]; const f=Object.values(p.food).reduce((q,b)=>q+b); const own=p.beds.flat().length; return ['tap',!own?(S.v%3?'b0':'b2'):f<3?'b0':p.hand.length<2?'b2':'b1']; } if(a.k==='more') return ['tap','n']; return ['tap',L.includes('y')?'y':L.includes('r')?'r':L[(S.v*5)%L.length]]; }"""
# where a move is made by touch: a place in the valley, or a button of the page
SPOT = """(c) => { const D=__DS, S=D.S, a=S.ask, p=S.P[S.cur]; const w=c==='y'||c==='n'||a.k==='food'||a.k==='give'?null:c[0]==='b'||c[0]==='m'?null:c[0]==='e'?['bird',p.beds[+c[1]][+c[2]].i]:c==='dd'?['mist']:c[0]==='d'?['wader',+c[1]]:c[0]==='t'?['leaf',parseInt(c.slice(1),36)]:c[0]==='h'?['hand',p.hand.indexOf(c.slice(1))]:c==='r'?['shake']:c[0]==='f'?(() => { const f=c[1], two=c.length>2; const k=S.tray.findIndex(d=>two?d.length>1&&d.includes(f):d===f); return two?['food',k,S.tray[k].indexOf(f)]:['food',k]; })():null; if(!w) return null; return WORLD.at(...w); }"""
# birds and places on offer now that lie under a label, a panel or a button
COVER = """() => { const D=__DS, S=D.S, a=S.ask, p=S.P[S.cur]; if(!a||a.k==='keep') return null; const L=D.legal(), at=[]; if(D.ui.sel){ for(const b of [0,1,2]) if(L.some(c => c.startsWith('i'+D.ui.sel+b))) at.push(['to '+b,WORLD.at('spot',b,p.beds[b].length)]); } else for(const c of L){ if(c[0]==='e') at.push([c,WORLD.at('bird',p.beds[+c[1]][+c[2]].i)]); if(c[0]==='t') at.push([c,WORLD.at('leaf',parseInt(c.slice(1),36))]); if(c[0]==='f'&&a.k==='tray'){ const j=S.tray.findIndex(d => d.includes(c[1])); at.push([c,WORLD.at('food',j,S.tray[j].length>1?[...S.tray[j]].indexOf(c[1]):null)]); } }
  const bad=at.filter(([c,q]) => { if(!q) return true; const e=document.elementFromPoint(q.x,q.y); return !e||e.id!=='world'&&!e.closest('.pin'); }).map(([c,q]) => [c,q&&Math.round(q.x),q&&Math.round(q.y),q&&(document.elementFromPoint(q.x,q.y)||{}).className]); return bad.length?bad:null; }"""
with sync_playwright() as p:
    b = p.chromium.launch(channel='chrome', args=['--use-angle=metal']); errs = []; miss = []
    ctx = b.new_context(viewport={'width': W, 'height': HH}, device_scale_factor=2, has_touch=True); pg = ctx.new_page(); pg.on('pageerror', lambda e: errs.append(str(e))); pg.on('console', lambda m: errs.append(m.text) if m.type in ('error', 'warning') and '404' not in m.text else None)
    n = [0]
    def shot(name): pg.screenshot(path=os.path.join(OUT, f'valley-{size}-{name}.png'), timeout=40000); n[0] += 1
    idle = lambda: (pg.wait_for_function(IDLE, timeout=60000), pg.wait_for_timeout(750))
    pg.goto(f'http://127.0.0.1:{srv.server_address[1]}/index.html'); pg.evaluate('() => WORLD._t.done'); pg.wait_for_timeout(1200); shot('home')
    for bit in (1, 2, 4, 8):
        if XP & bit: pg.locator(f'[data-act=xp][data-b="{bit}"]').tap()
    pg.locator('[data-act=start]').first.tap(); idle(); assert pg.evaluate('!!document.body.classList.contains("v3")'), 'no 3D here'
    for k in (0, 1): q = pg.evaluate(f'WORLD.at("hand",{k})'); pg.touchscreen.tap(q['x'], q['y']); pg.wait_for_timeout(200)
    pg.locator('[data-act=kf][data-j="3"]').tap(); pg.locator('[data-act=kf][data-j="4"]').tap(); pg.locator('[data-act=ka][data-j="0"]').tap(); pg.wait_for_timeout(500); shot('keep'); pg.locator('[data-act=kgo]').tap(); seen = {}; moves = 0; t0 = time.time()
    pg.set_default_timeout(5000); stuck = []; under = []; early = []
    def blocked(e):                                                  # what lay over a button that couldn't be touched
        q = str(e); i = q.find('intercepts'); stuck.append([pg.evaluate('__DS.S.ask&&__DS.S.ask.k'), q[:140].replace('\n', ' '), q[max(0, i - 200):i + 40].replace('\n', ' ') if i > 0 else q[-160:]]); shot(f'stuck{len(stuck)}')
    while moves < TURNS * 4:
        idle()
        if pg.evaluate('!!__DS.S.over'): shot('over'); break
        cov = pg.evaluate(COVER)
        for _ in range(16):                                      # the view is still on its way back from another garden: nothing there to touch yet
            if not cov or not any(c[1] is None for c in cov): break
            pg.wait_for_timeout(500); cov = pg.evaluate(COVER)
        cov and (under.append([pg.evaluate('__DS.S.ask.k'), cov]), shot(f'under{len(under)}'))
        k = pg.evaluate('__DS.S.ask.k'); kind, c = pg.evaluate(WANT); v = pg.evaluate('__DS.G.moves.length')
        if k not in seen or moves in (9, 21): shot(f'{len(seen):02d}-{k}' if k not in seen else f'late{moves}'); seen[k] = 1
        try:
            if kind == 'invite':
                h = pg.evaluate('c => { const S=__DS.S; return WORLD.at("hand",S.P[S.cur].hand.indexOf(c.slice(1,3))); }', c); to = pg.evaluate('c => { const S=__DS.S; return WORLD.at("spot",+c[3],S.P[S.cur].beds[+c[3]].length); }', c)
                if moves % 2:                                             # carried with a finger
                    cdp = ctx.new_cdp_session(pg); T = lambda ty, x=None, y=None: cdp.send('Input.dispatchTouchEvent', {'type': ty, 'touchPoints': [] if x is None else [{'x': x, 'y': y}]})
                    T('touchStart', h['x'], h['y'])
                    for i in range(1, 13): T('touchMove', h['x'] + (to['x'] - h['x']) * i / 12, h['y'] + (to['y'] + 18 - h['y']) * i / 12); pg.wait_for_timeout(16)
                    if 'carry' not in seen: seen['carry'] = 1; pg.wait_for_timeout(300); shot('carry')
                    T('touchEnd')
                else:
                    pg.touchscreen.tap(h['x'], h['y']); pg.wait_for_timeout(350)
                    if 'chosen' not in seen: seen['chosen'] = 1; shot('chosen')
                    cov = pg.evaluate(COVER); cov and (under.append(['chosen', cov]), shot(f'under{len(under)}'))
                    to = pg.evaluate('c => { const S=__DS.S; return WORLD.at("spot",+c[3],S.P[S.cur].beds[+c[3]].length); }', c); pg.touchscreen.tap(to['x'], to['y'])
                pg.wait_for_timeout(150)
                if pg.evaluate('__DS.G.moves.length') != v: early.append([k, c])
                if pg.locator('.pays [data-k]').count():
                    if 'pay' not in seen: seen['pay'] = 1; shot('pay')
                    pg.wait_for_timeout(260); pg.locator('.pays [data-k]').first.tap()      # a look's button answers after LOOK_MS (240 ms)
            else:
                q = pg.evaluate(SPOT, c)
                for _ in range(30):                                       # asked during another player's turn, the view first travels back (about 3 s): nobody touches a bird that is still off the page or moving
                    pg.wait_for_timeout(120); z = pg.evaluate(SPOT, c)
                    if not z or q and abs(z['x'] - q['x']) + abs(z['y'] - q['y']) < 2 and 0 <= z['x'] <= W and 0 <= z['y'] <= HH: q = z; break
                    q = z
                if q: pg.touchscreen.tap(q['x'], q['y'])
                elif c[0] == 'b': pg.locator(f'.sign[data-b="{c[1]}"]').tap()
                elif c in 'yn': pg.locator(f'[data-act=code][data-k="{c}"]').first.tap()
                else: r = pg.locator(f'[data-act=pick][data-k="{c}"]:not([aria-disabled=true])').first.bounding_box(); pg.touchscreen.tap(r['x'] + r['width'] / 2, r['y'] + r['height'] / 2)      # food buttons hop a little, a finger doesn't mind
                if c not in 'yn':                                             # a touch only shows it; the button does it
                    pg.wait_for_timeout(120)
                    if pg.evaluate('__DS.G.moves.length') != v: early.append([k, c])
                    elif pg.evaluate('__DS.ui.pre') != c: miss.append([k, c, 'shows ' + str(pg.evaluate('__DS.ui.pre'))])
                    if 'pre-' + k not in seen: seen['pre-' + k] = 1; shot('pre-' + k)
                    cov = pg.evaluate(COVER); cov and (under.append(['pre-' + k, cov]), shot(f'under{len(under)}')); pg.wait_for_timeout(260); pg.locator(f'[data-act=code][data-k="{c}"]').first.tap()
        except Exception as e: blocked(e)
        pg.wait_for_timeout(120)
        if pg.evaluate('__DS.G.moves.length') == v: miss.append([k, c, pg.evaluate("document.querySelector('#panel')?.innerText||''")[:80]]); pg.evaluate("__DS.DO.unsel()"); pg.evaluate('c => __DS.act(c)', c)
        moves += 1
    print(size, 'places under a panel:', under[:5] or 'none', '· blocked:', stuck or 'none', '· touches that did nothing:', miss or 'none', '· moves made without asking:', early or 'none', '· moves', moves, '·', round(time.time() - t0), 's · kinds seen', list(seen), '· errors', list(dict.fromkeys(errs))[:6] or 'none', '· quality', pg.evaluate('WORLD._t.q')); b.close()
