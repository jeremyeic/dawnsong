#!/usr/bin/env python3
"""Looking before doing, taking back, and the view that finds its way back: preview.py [WxH]. Real touches on the built page, in the valley and in the simple view."""
import functools, http.server, os, sys, threading
from playwright.sync_api import sync_playwright
R = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); OUT = os.path.join(R, 'shots'); os.makedirs(OUT, exist_ok=True)
class H(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
    def do_GET(self):
        if self.path.split('?')[0] in ('/', '/index.html'):
            t = open(os.path.join(R, 'index.html'), encoding='utf-8').read().replace('window.__DS={', 'window.__IN=s=>eval(s);window.__DS={', 1).encode()
            self.send_response(200); self.send_header('Content-Type', 'text/html'); self.send_header('Content-Length', str(len(t))); self.end_headers(); self.wfile.write(t); return
        super().do_GET()
srv = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(H, directory=R)); threading.Thread(target=srv.serve_forever, daemon=True).start()
W, HH = map(int, (sys.argv[1] if len(sys.argv) > 1 else '393x852').split('x')); fails = []
def check(n, ok, d=''): print(('ok   ' if ok else 'FAIL ') + n + ('' if ok else f'  {d}'), flush=True); ok or fails.append(n)
IDLE = "() => { const D=__DS; return D.S&&(D.S.over||D.V===D.S&&!D.playing&&D.legal().length); }"
with sync_playwright() as p:
    b = p.chromium.launch(channel='chrome', args=['--use-angle=metal'])
    for view in ('valley', 'plain'):
        c = b.new_context(viewport={'width': W, 'height': HH}, device_scale_factor=2, has_touch=True); c.add_init_script("localStorage.setItem('dawnsong.prefs','{\"fast\":true,\"simple\":%s}')" % ('true' if view == 'plain' else 'false')); pg = c.new_page(); errs = []; pg.set_default_timeout(6000)
        pg.on('pageerror', lambda e: errs.append(str(e))); pg.on('console', lambda m: errs.append(m.text[:200]) if m.type in ('error', 'warning') and '404' not in m.text and 'GPU stall' not in m.text else None)
        pg.goto(f'http://127.0.0.1:{srv.server_address[1]}/index.html'); pg.wait_for_timeout(1200 if view == 'valley' else 200)
        J = pg.evaluate; I = lambda s: J('s => __IN(s)', s); idle = lambda: (pg.wait_for_function(IDLE, timeout=40000), pg.wait_for_timeout(250)); n = lambda: J('__DS.G.moves.length'); shot = lambda k: (pg.wait_for_timeout(500), pg.screenshot(path=f'{OUT}/preview-{view}-{W}-{k}.png'))
        def new(x, gid):                                       # one seat, so nobody else moves in between; the same cards every time
            I(f"void (() => {{ const g=makeGame({{n:1,x:{x},names:{{A:'You'}},bots:{{}}}}); g.gid='{gid}'; games[g.gid]=g; openGame(g.gid); }})()"); idle(); J("() => { const L=__DS.legal(); __DS.act(L.find(c => c[0]==='k'&&(c[1]==='7'||__DS.G.x&32)&&c[2]==='7')||L.find(c => c[0]==='k'&&c[1]==='3')||L[0]); }"); idle(); pg.wait_for_timeout(900 if view == 'valley' else 50)
        def touch(kind, *a): q = J('a => WORLD.at(...a)', [kind, *a]); pg.touchscreen.tap(q['x'], q['y']); pg.wait_for_timeout(180)
        press = lambda: (pg.wait_for_timeout(260), pg.locator('.pre [data-act=code]').first.tap(), idle())
        hash0 = lambda: J('__DS.P.stateHash(__DS.S)')
        # ---- the long game: look, leave it, look again, do it
        new(0, 'look1'); m = n(); h0 = hash0(); sign = lambda q: pg.locator(f'.sign[data-b="{q}"]' if view == 'valley' else f'.bed.h{q} .do').first.tap()
        sign(0); check(f'{view}: a habitat is only shown', n() == m and J('__DS.ui.pre') == 'b0'); sign(0); check(f'{view}: touching it twice does nothing more', n() == m and J('__DS.ui.pre') == 'b0'); shot('visit')
        sign(2); check(f'{view}: another one takes its place', n() == m and J('__DS.ui.pre') == 'b2'); pg.locator('[data-act=unpre]').first.tap(); check(f'{view}: and × leaves everything as it was', n() == m and not J('__DS.ui.pre') and not pg.locator('.pre').count() and hash0() == h0)
        sign(0); pg.keyboard.press('Escape'); check(f'{view}: Escape too', not J('__DS.ui.pre') and n() == m)
        if view == 'valley':
            q = J("() => [2,3,1,4,0].map(k => [k,WORLD.at('food',k)]).filter(([k,q]) => { const t=q&&(document.elementFromPoint(q.x,q.y)||{}).id==='world'&&WORLD.pick(q.x,q.y); return t&&t.kind==='food'&&t.k===k; }).map(z => z[1])[0]||null")      # on an upright iPad the birds on the branch stand before some of the foods
            if q: pg.touchscreen.tap(q['x'], q['y']); pg.wait_for_timeout(200); check('valley: a food touched before the visit shows the visit', J('__DS.ui.pre') == 'b0' and n() == m, J('__DS.ui.pre'))      # sideways the stone lies below the page
            q = J("WORLD.at('bed',1)"); pg.touchscreen.tap(W * (.6 if HH > W else .3), q['y']); pg.wait_for_timeout(200); check('valley: touching elsewhere never acts', n() == m, J('__DS.ui.pre')); J('__DS.DO.unsel()'); J('__DS.DO.close()')
        sign(0); press(); check(f'{view}: the button does it', n() == m + 1 and J('__DS.S.ask.k') == 'tray'); h1 = hash0()
        k = J("__DS.S.tray.findIndex(d => d.length===1)"); f = J(f'__DS.S.tray[{k}]'); before = J(f"__DS.S.P.A.food['{f}']")
        touch('food', k) if view == 'valley' else pg.locator(f'.tray [data-k="f{f}"]').first.tap(); check(f'{view}: a food is only shown', n() == m + 1 and J('__DS.ui.pre') == 'f' + f and J(f"__DS.S.P.A.food['{f}']") == before); shot('food')
        t = pg.locator('.pre').inner_text().replace('\n', ' '); check(f'{view}: with the numbers before and after', str(before) in t and str(before + 1) in t, t); press(); check(f'{view}: then taken', J(f"__DS.S.P.A.food['{f}']") == before + 1)
        check(f'{view}: one move for each press', n() == m + 2, n() - m)
        # ---- taking back, step by step
        ok = J("__DS.P.news(__DS.stack[__DS.stack.length-2],__DS.S)") == ''; check(f'{view}: the test game lets the food be taken back', ok); pg.locator('[data-act=undo]').tap(); idle(); check(f'{view}: Undo gives the food back', J('__DS.S.ask.k') == 'tray' and hash0() == h1, J('__DS.S.ask.k')); pg.locator('[data-act=undo]').tap(); idle(); check(f'{view}: and once more undoes the visit', J('__DS.S.ask.k') == 'turn' and hash0() == h0)
        check(f'{view}: before that there is nothing', pg.locator('[data-act=noundo]').count() == 1); pg.locator('[data-act=noundo]').tap(); pg.wait_for_timeout(100); check(f'{view}: and it says why', len(pg.locator('.toast').first.inner_text()) > 20); shot('noundo'); u = n()
        check(f'{view}: a rebuilt game agrees', J("(() => { const z=__DS.P.replay(__DS.G); return __DS.P.stateHash(z[z.length-1])===__DS.P.stateHash(__DS.S); })()")); J("__DS.act('b2')"); idle(); J("__DS.act('dd')"); idle(); check(f'{view}: a card off the deck stays drawn', not pg.locator('[data-act=undo]').count() and 'card' in I('whyNotBack()'), I('whyNotBack()'))
        # ---- inviting always ends on its price
        c1 = J("() => { const L=__DS.legal().filter(c => c[0]==='i'); return L[0]||null; }")
        if c1:
            m = n()
            if view == 'valley': touch('hand', J('c => __DS.S.P.A.hand.indexOf(c)', c1[1:3])); pg.wait_for_timeout(300); touch('spot', int(c1[3]), J(f'__DS.S.P.A.beds[{c1[3]}].length'))
            else: pg.locator(f'.hand .card[data-c="{c1[1:3]}"]').tap(); pg.locator(f'.bed.h{c1[3]} .do').tap()
            check(f'{view}: a bird waits for its price', n() == m and pg.locator('.pays [data-act=code]').count() > 0); shot('invite'); pg.locator('.pays .no').tap(); check(f'{view}: and × keeps it in the hand', n() == m and not J('__DS.ui.pay'))
        else: check(f'{view}: the test game has a bird to invite', False)
        if view == 'valley':
            # ---- an egg carried by a finger is only shown as well
            J("c => __DS.act(c)", c1); idle(); J("__DS.act('b1')"); idle(); pg.wait_for_timeout(700)
            if J('__DS.S.ask.k') == 'lay':
                m = n(); e = pg.locator('.egg3').bounding_box(); q = J("WORLD.at('bird',__DS.S.P.A.beds.flat()[0].i)"); T = c.new_cdp_session(pg); S = lambda ty, *a: T.send('Input.dispatchTouchEvent', {'type': ty, 'touchPoints': [{'x': a[0], 'y': a[1]}] if a else []})
                x, y = e['x'] + e['width'] / 2, e['y'] + e['height'] / 2; S('touchStart', x, y); [(S('touchMove', x + (q['x'] - x) * i / 10, y + (q['y'] - y) * i / 10), pg.wait_for_timeout(20)) for i in range(1, 11)]; S('touchEnd'); pg.wait_for_timeout(250); check('valley: an egg dropped on a bird waits for the button', n() == m and (J('__DS.ui.pre') or '')[:1] == 'e', J('__DS.ui.pre')); shot('egg'); press(); check('valley: which lays it', n() == m + 1)
            # ---- the view finds its way back
            while J('__DS.S.ask.k') != 'turn': J("__DS.act(__DS.legal()[0])"); idle()
            pg.wait_for_timeout(1200); at = lambda: J("[0,1,2].map(b => { const r=WORLD.at('bed',b); return [r.x,r.y]; }).flat()"); a0 = at(); far = lambda: max(abs(x - y) for x, y in zip(at(), a0)); T = c.new_cdp_session(pg)
            X0 = W * (.5 if HH > W else .25)
            def drag(hold=0):
                S = lambda ty, *a: T.send('Input.dispatchTouchEvent', {'type': ty, 'touchPoints': [{'x': a[0], 'y': a[1]}] if a else []}); S('touchStart', X0, HH * .3); [(S('touchMove', X0 + 9 * i, HH * .3 + 3 * i), pg.wait_for_timeout(16)) for i in range(1, 14)]; hold and pg.wait_for_timeout(hold); d = far(); S('touchEnd'); return d
            d = drag(); check('valley: a finger turns the view', d > 12, d); pg.wait_for_timeout(1500); check('valley: which stays a moment', far() > 12, far()); check('valley: no button in the way', 'Whole garden' not in pg.inner_text('body')); pg.wait_for_timeout(3600); check('valley: and comes back by itself', far() < 1.5, far())
            d = drag(5000); check('valley: not while the finger is still down', d > 12, d); pg.wait_for_timeout(5200); check('valley: but after that', far() < 1.5, far())
            drag(); sign(1); pg.wait_for_timeout(5200); check('valley: nor while something is being looked at', far() > 12 and J('__DS.ui.pre') == 'b1', far()); pg.locator('[data-act=unpre]').tap(); pg.wait_for_timeout(2800); check('valley: it follows once that is closed', far() < 1.5, far())
            pg.mouse.move(X0, HH * .3); pg.mouse.wheel(0, -400); pg.wait_for_timeout(300); check('valley: enlarged', far() > 12, far()); pg.wait_for_timeout(5200); check('valley: and back to its size', far() < 1.5, far())
        # ---- the short game
        new(96, 'look2'); m = n(); k = J('__DS.S.tray.findIndex(Boolean)'); touch('food', k) if view == 'valley' else pg.locator(f'.tray [data-k="p{k}"]').tap(); check(f'{view}: short: a food is only shown', n() == m and J('__DS.ui.pre') == f'p{k}'); shot('short'); press(); check(f'{view}: short: then taken, and it stays taken', n() == m + 1 and not pg.locator('[data-act=undo]').count() and 'card' in I('whyNotBack()'), I('whyNotBack()'))
        m = n(); touch('wader', 1) if view == 'valley' else pg.locator('.show [data-act=shown][data-k="1"]').tap(); check(f'{view}: short: a bird on show is only shown', n() == m and pg.locator('[data-act=code][data-k=d1]').count() == 1)
        # ---- a second touch right after the first, on the button that has just come up, is still only a look
        J("__DS.DO.unsel()"); m = n(); at1 = "k => { __DS.DO.pick({k}); document.getAnimations().forEach(a => { try{ a.finish(); }catch(_){} }); const e=document.querySelector('.pre [data-act=code]').getBoundingClientRect(); return [e.x+e.width/2,e.y+e.height/2]; }"; r = J(at1, J("__DS.legal().find(c => 'pd'.includes(c[0]))")); pg.touchscreen.tap(*r); pg.wait_for_timeout(60); early = n() == m; pg.wait_for_timeout(300); pg.touchscreen.tap(*r); pg.wait_for_timeout(150); check(f'{view}: a quick double touch does not slip through', early and n() == m + 1, [early, n() - m])
        # ---- numbered moves between devices end at 1295, so a game has 200 undos and no more
        J("__DS.DO.unsel()"); c2 = J("__DS.legal().find(c => 'pbd'.includes(c[0])&&c!=='dd')"); J("c => __DS.act(c)", c2); idle(); can = J("!!document.querySelector('[data-act=undo]')")
        if can: I("void (window.__keep=G.moves.slice(),G.moves=[...Array(200).fill('u'),...G.moves],render())"); check(f'{view}: after 200 undos it is pale', J("!document.querySelector('[data-act=undo]')&&!!document.querySelector('[data-act=noundo]')")); I("void (G.moves=window.__keep,render())"); check(f'{view}: and before that it works', J("!!document.querySelector('[data-act=undo]')"))
        print(f'     {view}: undo cap looked at: {can}')
        # ---- a question that is open stays in front of the scores
        I("void (() => { const g=makeGame({n:1,x:32,names:{A:'You'},bots:{}}); let st=P.fresh(g); while(!st[st.length-1].over){ const L=E.legal(st[st.length-1]), i=L.filter(c => c[0]==='i'), k=(i.length?i:L)[g.moves.length*7%(i.length||L.length)]; g.moves.push(k); st=P.step(st,k); } games[g.gid]=g; openGame(g.gid); DO.askagain(); ui.over=true; renderLayer(); })()"); check(f'{view}: the scores wait behind the question', 'Start a new game?' in pg.inner_text('#lsheet')); pg.locator('#lsheet .x').tap(); check(f'{view}: and come up when it is closed', J('!!__DS.ui.over') and not J('!!__DS.ui.sheet')); I('void closeSheet()')
        I('void (ui.sheet=null,ui.over=false,goHome())'); pg.wait_for_timeout(400); check(f'{view}: no game shows through on the home screen', J("(() => { const e=document.querySelector('#g'), s=getComputedStyle(e); return s.display==='none'||s.visibility==='hidden'; })()"))
        check(f'{view}: no page errors', not errs, list(dict.fromkeys(errs))[:5]); c.close()
    b.close()
print('all passed' if not fails else f'{len(fails)} failed: {fails}'); sys.exit(bool(fails))
