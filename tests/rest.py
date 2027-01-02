#!/usr/bin/env python3
"""A game nobody touches must not keep drawing: rest.py [real]. The valley and the birds on cards slow down when nothing happens and after a minute nothing
is drawn any more; a touch, a move (own, a computer's, another device's), a new size or coming back to the page wakes them, and nothing waits for ever.
The minute is not sat out: age() says how long ago the last thing happened. 'real' also sits it out. DS_SITE=<folder> tests another copy of the site."""
import functools, http.server, os, sys, threading
from playwright.sync_api import sync_playwright
R = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); sys.path.insert(0, os.path.join(R, 'tests')); R = os.environ.get('DS_SITE') or R
from mock_relay import serve_relay
class H(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
    def do_GET(self):
        if self.path.split('?')[0] in ('/', '/index.html'):
            t = open(os.path.join(R, 'index.html'), encoding='utf-8').read().replace('window.__DS={', 'window.__IN=s=>eval(s);window.__DS={', 1).encode()
            self.send_response(200); self.send_header('Content-Type', 'text/html'); self.send_header('Content-Length', str(len(t))); self.end_headers(); self.wfile.write(t); return
        super().do_GET()
srv = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(H, directory=R)); threading.Thread(target=srv.serve_forever, daemon=True).start(); rel = serve_relay(0)
fails = []; REAL = 'real' in sys.argv
def check(n, ok, d=''): print(('ok   ' if ok else 'FAIL ') + n + ('' if ok else f'  {d}'), flush=True); ok or fails.append(n)
# what is counted: pictures of the valley (its own number), pictures of the card birds (their surface is wiped once for each), and calls of requestAnimationFrame
COUNT = """window.__RELAY='http://127.0.0.1:%d'; window.__n={raf:0,cards:0}; { const r=requestAnimationFrame.bind(window); window.requestAnimationFrame=f => { __n.raf++; return r(!window.__slow?f:t => { const e=performance.now()+__slow; while(performance.now()<e); f(t); }); };
  const c=WebGL2RenderingContext.prototype.clear; WebGL2RenderingContext.prototype.clear=function(m){ if(!this.canvas.isConnected) __n.cards++; return c.call(this,m); }; }""" % rel.server_address[1]
READY = "() => { const D=__DS; return D.S&&(D.S.over||D.V===D.S&&!D.playing&&D.legal().length); }"
with sync_playwright() as p:
    b = p.chromium.launch(channel='chrome', args=['--use-angle=metal']); errs = []
    class Dev:
        def __init__(s, simple=False, slow=0):
            s.c = b.new_context(viewport={'width': 393, 'height': 852}, device_scale_factor=2, has_touch=True, service_workers='block'); s.p = s.c.new_page(); s.p.set_default_timeout(20000); s.p.on('pageerror', lambda e: errs.append(str(e)))
            s.p.add_init_script(f'window.__slow={slow}; ' + COUNT + "localStorage.getItem('dawnsong.prefs')||localStorage.setItem('dawnsong.prefs','{\"fx\":false,\"music\":false,\"hide\":false,\"explain\":false,\"simple\":%s}')" % str(simple).lower())
            s.p.goto(f'http://127.0.0.1:{srv.server_address[1]}/index.html'); s.J = s.p.evaluate; s.simple = simple
            if not simple: s.J('() => WORLD._t.done')
            s.wait(0 if slow else 5500)                          # at first it runs at full speed, until it knows how quick the device is
        def wait(s, ms): s.p.wait_for_timeout(ms)
        def I(s, x): return s.J('s => __IN(s)', x)
        def n(s): return s.J("() => ({raf:__n.raf,cards:__n.cards,valley:WORLD._t.drawn,ms:performance.now()})")
        def rate(s, ms=1500): a = s.n(); s.wait(ms); z = s.n(); return {k: round((z[k] - a[k]) * 1000 / (z['ms'] - a['ms']), 1) for k in ('raf', 'cards', 'valley')}
        def age(s, sec): s.I("(WORLD._t.age||NOP)(%d),(LB.age||NOP)(%d),0" % (sec * 1000, sec * 1000))
        def rest(s):                                             # a minute passes, and the three seconds in which everybody settles
            s.age(66); s.wait(3600); return s.rate(700)
        def ready(s, t=30000):
            try: s.p.wait_for_function(READY, timeout=t); return True
            except Exception: return False
        def game(s, n=1, x=0, bots='{}', gid='rest1'):
            s.I(f"void (() => {{ const g=makeGame({{n:{n},x:{x},names:{{A:'You',B:'Ben'}},bots:{bots}}}); g.gid='{gid}'; games[g.gid]=g; openGame(g.gid); }})()"); s.ready(); s.wait(300)
            s.J("() => { const L=__DS.legal(); __DS.act(L.find(c => c[0]==='k'&&(c[1]==='7'||__DS.G.x&32)&&c[2]==='7')||L.find(c => c[0]==='k'&&c[1]==='3')||L[0]); }"); s.ready(); s.wait(2500)
        def hide(s, on): s.J("h => { Object.defineProperty(document,'hidden',{get:() => h,configurable:true}); Object.defineProperty(document,'visibilityState',{get:() => h?'hidden':'visible',configurable:true}); document.dispatchEvent(new Event('visibilitychange')); }", on)
    def steps(d, name, what):                                    # quick, slower, at rest, awake again; and no requestAnimationFrame without a picture
        d.p.mouse.move(180, 300); d.wait(2000); q0 = d.J('WORLD._t.q'); r0 = d.rate(); check(f'{name}: 20 to 30 pictures a second right after play', 15 < r0[what] < 36 and r0['raf'] < 40, r0)
        d.age(25); d.wait(200); r1 = d.rate(3500); check(f'{name}: about 15 after 20 seconds', 7 < r1[what] < 18 and r1['raf'] < 20, r1); q1 = d.J('WORLD._t.q')
        r2 = d.rest(); check(f'{name}: none after a minute', r2[what] == 0 and r2['raf'] == 0, r2); check(f'{name}: the slow pictures are not taken for a slow device', q1 == q0 and d.J('WORLD._t.q') == q0, (q0, q1))
        t0 = d.J('WORLD._t.time||0'); d.wait(600); d.p.mouse.move(200, 310); d.wait(150); t1 = d.J('WORLD._t.time||0'); r3 = d.rate(); check(f'{name}: a touch wakes it', 15 < r3[what] < 70, r3)
        if what == 'valley': check(f'{name}: and it goes on where it stood', t1 - t0 < .4, (t0, t1))
        print('     pictures a second:', r0[what], r1[what], r2[what], r3[what], flush=True)
    d = Dev(); steps(d, 'home', 'valley'); d.game(); steps(d, 'valley', 'valley')
    # behind an open page
    d.I("openSheet({k:'menu'})"); d.wait(1500); r = d.rate(2000); check('behind the menu: about 10', 4 < r['valley'] < 14, r); d.age(12); d.wait(3600); r = d.rate(700); check('behind the menu: none after ten seconds', r['valley'] == 0 and r['raf'] == 0, r)
    d.p.locator('#lsheet .x').click(); d.wait(200); r = d.rate(); check('the menu closed: moving again', r['valley'] > 15, r)
    c1 = d.J("CARDS[5][0]"); d.I(f"openSheet({{k:'bird',c:'{c1}'}})"); d.wait(2500); r = d.rate(2000); check('a bird’s page: the bird moves, the valley behind it less', 15 < r['cards'] < 36 and r['valley'] < 14, r); r = d.rest(); check('a bird’s page: both rest', r['valley'] == r['cards'] == r['raf'] == 0, r)
    d.p.mouse.move(100, 200); d.wait(200); r = d.rate(); check('a bird’s page: a touch wakes both', r['cards'] > 15 and r['valley'] > 4, r); d.I('closeSheet()')
    # everything the page may ask of the valley while it rests is drawn
    for call in ("frame({x:6,y:60,w:380,h:480})", "resize()", "home(0)", "board(0)", "board(600)", "look(0,0)", "look('tray',0)", "rush()", "gfx('auto')", "offer([])", "branch(null)", "frame2(null)", "touch(200,300)", "lift(null)", "drag(3,0)", "release()", "zoom(1.1,200,300)", "pause(false)", "sync(model())", "play({k:'food',f:'s',w:'A'})"):
        r = d.rest(); a = d.J('WORLD._t.drawn'); d.I(f'void WORLD.{call}'); d.wait(250); z = d.J('WORLD._t.drawn'); check(f'from rest: {call} is drawn', r['valley'] == 0 and z > a, (r, a, z))
        if call.startswith('zoom'): d.J('WORLD.release()')
    for name, do in (('a finger', lambda: d.p.touchscreen.tap(200, 330)), ('a key', lambda: d.p.keyboard.press('Shift')), ('the wheel', lambda: d.p.mouse.wheel(0, 40)), ('a new window size', lambda: d.p.set_viewport_size({'width': 430, 'height': 800}))):          # (a few seconds after a finger or the wheel moved the view, it travels back by itself)
        d.wait(5000); r = d.rest(); a = d.J('WORLD._t.drawn'); do(); d.wait(300); z = d.J('WORLD._t.drawn'); check(f'from rest: {name} wakes it', r['valley'] == 0 and z > a + 3, (r, a, z))
    d.p.set_viewport_size({'width': 393, 'height': 852}); d.I('closeSheet(),clearPick(),render()')
    # one loop only, however often it is woken, and it has full speed while the view travels
    d.I('void WORLD.home(0)'); d.wait(300); k = d.J("""() => new Promise(res => { let t=0; const a=WORLD._t.drawn, t0=performance.now(), f=() => { t++; WORLD.touch(200,300); WORLD.offer([]); if(performance.now()-t0<1500) requestAnimationFrame(f); else res([t,WORLD._t.drawn-a]); }; WORLD.board(1400); f(); })"""); check('full speed while the view travels, and one picture for each screen refresh', k[0] * .6 < k[1] <= k[0] + 2, k)
    # own move, and a new game, from rest
    d.game(gid='rest2'); z = d.rest(); v = d.J('__DS.G.moves.length'); d.J("() => { __DS.act('b0'); }"); d.wait(300); r = d.rate(500); check('from rest: my move is acted out at full speed', z['valley'] == 0 and r['valley'] > 20 and d.ready() and d.J('__DS.G.moves.length') == v + 1, (z, r))
    e = d.J("[...document.styleSheets].filter(s => !s.href).flatMap(s => [...s.cssRules]).filter(r => r.style&&/infinite/.test(r.style.animation+r.style.animationIterationCount)).map(r => r.selectorText)"); check('no animation of the page runs for ever', e == [], e); d.game(gid='rest3'); z = d.rest(); d.game(n=2, x=32, gid='rest4'); check('from rest: the short game’s place is built', z['valley'] == 0 and d.J('WORLD._t.X.s6===true'), z); steps(d, 'short game', 'valley')
    # one device for two people: the small box "Pass the device to" stands in front of the valley, which is in full view around it
    d.I("void (() => { prefs.hide=true; const g=makeGame({n:2,x:0,names:{A:'Ann',B:'Bo'},bots:{}}); g.gid='rest7'; games[g.gid]=g; openGame(g.gid); })()"); d.p.wait_for_selector('.gate'); d.wait(1500); z = d.rest(); d.p.locator('.gate [data-act=mine]').tap(); d.wait(200); r = d.rate(700)
    check('handing over the device: rests, and the button wakes it', z['valley'] == z['raf'] == 0 and r['valley'] > 15 and d.J('__DS.legal().length>0'), (z, r)); d.I('void (prefs.hide=false)')
    # a computer player that thinks for six seconds, while the valley has gone to rest
    d.J("() => { const f=AI.moveAsync; AI.moveAsync=(...a) => { let off=null; const t=setTimeout(() => { off=f(...a); },6000); return () => { clearTimeout(t); off&&off(); }; }; }"); d.game(n=2, x=32, bots="{B:1}", gid='rest5'); d.ready()
    for _ in range(4):
        if d.J("__DS.S.cur==='A'&&__DS.S.ask.k==='turn'"): break
        d.ready(); d.J("() => { const L=__DS.legal(); if(L.length) __DS.act(L[0]); }"); d.wait(9000)
    d.ready(); d.J("() => { const L=__DS.legal(); __DS.act(L.find(c => c[0]==='p')||L[0]); }"); d.p.wait_for_function("() => __DS.S.cur==='B'&&!__DS.playing||__DS.legal().length"); mine = d.J("__DS.S.cur!=='B'")
    if mine: d.J("() => { const L=__DS.legal(); __DS.act(L.find(c => c[0]==='p')||L[0]); }"); d.p.wait_for_function("() => __DS.S.cur==='B'&&!__DS.playing")
    v = d.J('__DS.G.moves.length'); z = d.rest(); w = d.J('__DS.G.moves.length'); d.p.wait_for_function('v => __DS.G.moves.length>v', arg=w); r = d.rate(700); check('from rest: the computer’s move is acted out', v == w and z['valley'] == 0 and r['valley'] > 20, (v, w, z, r)); check('and it is finished', d.ready(40000))
    # away and back, and a lost picture
    d.rest(); d.hide(True); d.wait(300); a = d.rate(500); d.hide(False); d.wait(100); z = d.rate(); check('away: nothing. Back: moving at once', a['valley'] == 0 and z['valley'] > 15, (a, z))
    r = d.rest(); d.J("() => { const e=WORLD._t.gl.getContext().getExtension('WEBGL_lose_context'); window.__lose=e; e.loseContext(); }"); d.wait(500); d.J('__lose.restoreContext()'); d.wait(700); z = d.rate(); check('from rest: a lost picture comes back', r['valley'] == 0 and z['valley'] > 15, (r, z))
    if REAL: d.p.mouse.move(150, 300); d.wait(75000); r = d.rate(4000); check('valley, really left alone: at rest', r['valley'] == r['raf'] == 0, r); check('everybody had settled first', d.J("WORLD._t.lull===1&&[...WORLD._t.live3.birds.values()].every(a => !a.air)"))
    d.c.close()
    # the simple view: the birds on the cards
    d = Dev(True); d.game(gid='rest6'); steps(d, 'simple view', 'cards'); v = d.n()['valley']; d.hide(True); d.wait(300); d.hide(False); d.wait(800); r = d.rate(); check('simple view, back on the page: the birds move, the hidden valley stays still', r['cards'] > 15 and d.n()['valley'] == v, (r, v))
    d.I("openSheet({k:'menu'})"); d.wait(1000); r = d.rate(2000); check('simple view, behind the menu: about 10', 4 < r['cards'] < 14, r); d.age(12); d.wait(3600); r = d.rate(700); check('simple view, behind the menu: none after ten seconds', r['cards'] == r['raf'] == 0, r); d.I('closeSheet()'); d.wait(300)
    r = d.rest(); k = d.p.locator('.hand .card').first; k.click(); d.wait(250); f = d.I('LB.flying'); r1 = d.rate(600); d.wait(4500); check('from rest: a touched bird flies off its card, and lands', r['cards'] == 0 and f == 1 and r1['cards'] > 30 and d.I('LB.flying') == 0, (r, f, r1)); d.I('clearPick(),render()')
    r = d.rest(); d.J("() => { __DS.act('b0'); }"); d.wait(400); z = d.rate(700); check('simple view, from rest: a move wakes the birds and is finished', r['cards'] == 0 and z['cards'] > 15 and d.ready(), (r, z))
    if REAL: d.p.mouse.move(150, 300); d.wait(75000); r = d.rate(4000); check('simple view, really left alone: at rest', r['cards'] == r['raf'] == 0, r)
    d.c.close()
    # a slow device: it is still found out, and draws less (70 and 30 thousandths of a second for every picture)
    for ms in (70, 30):
        d = Dev(slow=ms); q = [(d.wait(2500), d.J('WORLD._t.q'))[1] for _ in range(8)]; d.game(gid='rest8'); check(f'a device that needs {ms} ms for a picture gets the lowest quality', q[-1] == 0 == d.J('WORLD._t.q'), q); print('     quality every 2.5 s:', *q, flush=True); d.c.close()
    # two devices: the one at rest shows what the other one does
    A, B = Dev(), Dev(True); A.p.fill('#myname', 'Ann'); A.p.locator('[data-act=via][data-v=internet]').click(); A.p.locator('[data-act=n][data-n="2"]').click(); A.p.locator('[data-act=start]').first.click(); A.wait(500); A.p.locator('#lsheet .x').click(); B.p.fill('#myname', 'Bo'); B.p.fill('#jcode', A.J('__DS.G.gid')); B.p.locator('[data-act=joingo]').click(); B.wait(2500)
    KEEP = "() => { const L=__DS.legal(); __DS.act(L.find(c => c[0]==='k'&&c!=='k000')||L[0]); }"
    for _ in range(2):
        for x in (A, B):
            if x.J("() => __DS.canAct()&&__DS.legal().length&&__DS.S.ask.k==='keep'"): x.J(KEEP); A.wait(2500)
    on, off = (A, B) if A.J('__DS.canAct()') else (B, A)
    if on is A: A.J("() => { const c=__DS.legal().find(c => c==='b2'); __DS.act(c); }"); A.wait(3500)
    for _ in range(6):                                           # until it is Bo's turn
        if B.J("__DS.canAct()&&__DS.legal().length>0"): break
        A.J("() => { const L=__DS.legal(); if(L.length) __DS.act(L.includes('n')?'n':L[0]); }"); A.wait(3500)
    A.p.mouse.move(150, 300); A.wait(1500); z = A.rest(); A.wait(25000 if not REAL else 70000); q = A.rate(3000); check('online: rests with the other device connected', z['valley'] == z['raf'] == q['valley'] == q['raf'] == 0, (z, q))
    v = A.J('__DS.G.moves.length'); B.J("() => { const L=__DS.legal(); __DS.act(L.find(c => c==='b1')||L[0]); }"); A.p.wait_for_function('v => __DS.G.moves.length>v', arg=v); r = A.rate(700); A.p.wait_for_function('() => !__DS.playing&&__DS.V===__DS.S', timeout=30000); check('from rest: the other device’s move is acted out and finished', r['valley'] > 20, r)
    check('no page errors', not errs, errs[:3]); b.close()
print('all passed' if not fails else f'{len(fails)} failed'); sys.exit(bool(fails))
