#!/usr/bin/env python3
"""Every card at once: the two buttons above the hand and the list they open. cardlist.py [WxH]. Real touches on the built page, in the valley and in the simple view."""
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
# play a game ahead, the same way every time, to a question of kind k that A is asked with at least h cards in hand
AHEAD = """([k,x,h,f]) => { for(let t=0;t<500;t++){ const g=makeGame({n:2,x,names:{A:'You',B:'Moss'},bots:{B:1}}); g.gid='list'+t+k; let st=P.fresh(g), n=0; while(n<300){ const s=st[st.length-1]; if(s.over) break; if(s.ask.k===k&&s.cur==='A'&&s.P.A.hand.length>=h&&(!f||Function('s','L','return '+f)(s,E.legal(s)))){ games[g.gid]=g; openGame(g.gid); return n; }
  const L=E.legal(s), i=L.filter(c => c[0]==='i'), Q=i.length&&h<5?i:L, c=Q[(n*7+t)%Q.length]; g.moves.push(c); st=P.step(st,c); n++; } } return -1; }"""
with sync_playwright() as p:
    b = p.chromium.launch(channel='chrome', args=['--use-angle=metal'])
    for view in ('valley', 'plain'):
        c = b.new_context(viewport={'width': W, 'height': HH}, device_scale_factor=2, has_touch=True); c.add_init_script("localStorage.setItem('dawnsong.prefs','{\"fast\":true,\"simple\":%s}')" % ('true' if view == 'plain' else 'false')); pg = c.new_page(); errs = []; pg.set_default_timeout(6000)
        pg.on('pageerror', lambda e: errs.append(str(e))); pg.on('console', lambda m: errs.append(m.text[:200]) if m.type in ('error', 'warning') and '404' not in m.text and 'GPU stall' not in m.text else None)
        pg.goto(f'http://127.0.0.1:{srv.server_address[1]}/index.html'); pg.wait_for_timeout(1200 if view == 'valley' else 200)
        J = pg.evaluate; I = lambda s: J('s => __IN(s)', s); idle = lambda: (pg.wait_for_function(IDLE, timeout=40000), pg.wait_for_timeout(300)); n = lambda: J('__DS.G.moves.length'); shot = lambda k: (pg.wait_for_timeout(500), pg.screenshot(path=f'{OUT}/cardlist-{view}-{W}-{k}.png')); T = lambda q, i=0: (pg.locator(q).nth(i).tap(), pg.wait_for_timeout(200)); C = lambda q: pg.locator(q).count()
        new = lambda gid, x, more='': (I(f"void (() => {{ const g=makeGame({{n:2,x:{x},names:{{A:'You',B:'Moss'}},bots:{{B:1}}}}); Object.assign(g,{{gid:'{gid}'}}); {more} games[g.gid]=g; openGame(g.gid); }})()"), idle())
        ahead = lambda k, x, h=0, f='': (J("a => __IN('('+" + repr(AHEAD) + "+')')(a)", [k, x, h, f]), idle())[0]
        top = lambda: J("document.querySelector('.cl').scrollTop"); drag = lambda: (J("document.querySelector('.cl').scrollTop=1e5"), pg.wait_for_timeout(150))
        # nothing that says something may hang out of the list, and the buttons must be there to touch
        inside = lambda: J("[...document.querySelectorAll('#lsheet .cb,#lsheet .cc,#lsheet .ctabs button,#lsheet .cfoot *')].filter(e => e.scrollWidth>e.clientWidth+1&&getComputedStyle(e).display!=='inline'||e.getBoundingClientRect().right>innerWidth).length")
        free = lambda: J("[...document.querySelectorAll('.pk')].every(e => { const r=e.getBoundingClientRect(), q=document.elementFromPoint(r.x+r.width/2,r.y+r.height/2); return r.top>=0&&r.bottom<=innerHeight&&r.right<=innerWidth&&q&&q.closest('.pk')===e; })")
        # ---- the short game: choosing 2 of 6
        new('list1', 96); m = n(); hand = J('__DS.S.P.A.hand'); check(f'{view}: choosing the first birds has a button for every card', pg.locator('.pk').first.inner_text() == 'Show all 6 cards' and free(), pg.locator('.pk').first.inner_text()); shot('keep'); T('.pk')
        check(f'{view}: the list has all six', J("[...document.querySelectorAll('.cm')].map(e => e.dataset.c)") == hand); check(f'{view}: each with its words and its food', C('.cr .cp') == 6 and C('.cr .note .fd') == 6 and not inside(), inside()); long_ = J("(e => e.scrollHeight>e.clientHeight+2)(document.querySelector('.cl'))")
        drag(); y = top(); T('.cm', 5); check(f'{view}: a list that is drawn again stays where it was', abs(top() - y) < 90 and (y > 0) == long_, [y, top()]); check(f'{view}: the last bird is kept', I('ui.keep.l') == [5] and C('.cr.on') == 1 and n() == m, I('ui.keep')); T('.cm', 5); check(f'{view}: a second touch lets it go', I('ui.keep.l') == [])
        T('.cm', 5); J("document.querySelector('.cl').scrollTop=0"); T('.ci', 0); check(f'{view}: the i opens the page of the bird', C('.bigc') == 1 and pg.locator('.bigc h2').inner_text() == J('c => __IN("C")[c].name', hand[0])); T('[data-act=gback]'); check(f'{view}: and leads back to the list, with the choice kept', C('.cm') == 6 and I('ui.keep.l') == [5])
        T('.cm', 1); shot('keep2'); check(f'{view}: two are chosen', C('.cr.on') == 2 and n() == m); T('.ctabs [data-t=show]'); check(f'{view}: the birds on show are one touch away', J("[...document.querySelectorAll('.cm')].map(e => e.dataset.c)") == J('__DS.S.show') and I('ui.keep.l') == [5, 1]); T('.ctabs [data-t=hand]')
        T('#lsheet .x'); check(f'{view}: closed, the choice is still there', I('ui.keep.l') == [5, 1] and not C('#lsheet .sheet') and n() == m); T('.pk'); T('.cfoot [data-act=kgos]'); idle(); check(f'{view}: the button begins the game', n() > m and sorted(J('__DS.S.P.A.hand')) == sorted([hand[5], hand[1]]) and not C('#lsheet .sheet'))
        # ---- a hunt
        r = ahead('hunt', 96, 0, "L.filter(c => c[0]==='d').length<s.show.filter(Boolean).length&&L.some(c => c[0]==='d')"); m = n(); check(f'{view}: a hunt has the button too', r >= 0 and C('.pk[data-t=show]') == 1, r); shot('hunt'); T('.pk[data-t=show]'); can = [k for k in J('__DS.legal()') if k[0] == 'd']
        check(f'{view}: only birds small enough can be caught', C('.cm[data-act=pick]') == len(can) and C('.cr.off .note') == J('__DS.S.show.filter(Boolean).length') - len(can)); shot('huntlist'); T('.cm[data-act=pick]'); check(f'{view}: a touch only shows the catch', n() == m and J('__DS.ui.pre') == can[0] and C('.cfoot .pre') == 1); shot('catch'); pg.wait_for_timeout(260); T('.cfoot [data-act=code]'); idle(); check(f'{view}: its button catches it', J('__DS.G.moves')[m] == can[0] and not C('#lsheet .sheet'))
        # ---- a turn: every question has both buttons
        # opened at a question that isn't a turn, the hand has no word on inviting, which nobody asked about; and the buttons never lie on a card
        def at(): n_ = J("__DS.S.ask.k!=='turn'"); T('.pk[data-t=hand]') if C('.pk[data-t=hand]') else None; q = C('.cr .note') if n_ else 0; T('#lsheet .x') if C('#lsheet .x') else None; return q == 0
        clear = lambda: J("(() => { const P=[...document.querySelectorAll('.pk')].map(e => e.getBoundingClientRect()); return ![...document.querySelectorAll('#deck .card')].some(c => { const r=c.getBoundingClientRect(); return P.some(q => q.left<r.right-1&&q.right>r.left+1&&q.top<r.bottom-1&&q.bottom>r.top+1); }); })()")
        kinds = {}
        for k in ('turn', 'take', 'tray', 'draw', 'lay', 'hand', 'hunt', 'yes', 'tuck'):
            if ahead(k, 96) >= 0: kinds[k] = [C('.pk[data-t=show]') == 1, C('.pk[data-t=hand]') == int(J('__DS.S.P.A.hand.length>0')), free(), clear(), at()]
        check(f'{view}: the short game has them on every question ({len(kinds)})', len(kinds) > 5 and all(all(v) for v in kinds.values()), kinds); kinds = {}
        for k in ('turn', 'tray', 'draw', 'lay', 'hand', 'toss', 'yes', 'give', 'food', 'unlay', 'again', 'move'):
            if ahead(k, 0) >= 0: kinds[k] = [C('.pk[data-t=show]') == int(J('__DS.S.show.some(Boolean)')), C('.pk[data-t=hand]') == int(J('__DS.S.P.A.hand.length>0')), free(), clear(), at()]
        check(f'{view}: and the long game ({len(kinds)})', len(kinds) > 7 and all(all(v) for v in kinds.values()), kinds)
        # ---- inviting from the list still ends on the price
        for x, name in ((96, 'short'), (0, 'long')):
            r = ahead('turn', x, 1, "L.some(c => c[0]==='i')"); m = n(); T('.pk[data-t=hand]'); T('.cm[data-act=cardsel]'); check(f'{view}: {name}: a touched bird can be invited', C('.cfoot [data-act=cinto]') >= 1 and n() == m and J('!!__DS.ui.sel')); shot(name + '-invite'); T('.cfoot [data-act=cinto]'); pg.wait_for_timeout(200)
            check(f'{view}: {name}: which leads to its price', n() == m and C('.pays [data-act=code]') >= 1 and not C('#lsheet .sheet')); pg.wait_for_timeout(260); T('.pays [data-act=code]'); idle(); check(f'{view}: {name}: and then it moves in', n() > m and J('__DS.G.moves')[m][0] == 'i')
        # ---- a big hand
        r = ahead('turn', 0, 9); k = J('__DS.S.P.A.hand.length'); T('.pk[data-t=hand]'); check(f'{view}: a hand of {k} is all there and scrolls where it has to', C('.cr') == k and (HH > 700 and W > 700 or J("(e => e.scrollHeight>e.clientHeight+50)(document.querySelector('.cl'))")) and not inside(), inside()); drag(); y = top(); check(f'{view}: down to the last one', J("(() => { const a=document.querySelector('.cr:last-child').getBoundingClientRect(), b=document.querySelector('.cl').getBoundingClientRect(); return a.bottom<=b.bottom+1; })()")); shot('many')
        T('.ci', k - 1); T('[data-act=gback]'); check(f'{view}: back from a page, the list is where it was', abs(top() - y) < 2, [y, top()]); I('void render()'); check(f'{view}: and stays there', abs(top() - y) < 2, [y, top()]); T('#lsheet .x')
        why = J("(() => { const S=__DS.S, L=__DS.legal(); return S.P.A.hand.filter(c => !L.some(k => k.startsWith('i'+c))); })()"); w = [I(f"whyNot('{q}')") for q in why]; check(f'{view}: a bird that can’t come says why ({len(why)})', all(w) and not any('Choose the canopy' in q for q in w), w[:3])
        # ---- the long game: the first birds
        new('list2', 0); m = n(); T('.pk'); check(f'{view}: long: the list has all five', C('.cr') == 5); T('.cm', 0); T('.cm', 2); check(f'{view}: long: two are kept', I('ui.keep.m') == 5 and C('.cr.on') == 2 and n() == m); T('.cfoot [data-act=close]'); check(f'{view}: long: then food and aim', C('.aims') == 1 and I('ui.keep.m') == 5 and not C('#lsheet .sheet'))
        # ---- a device that is passed around, and one that is the table
        I("void (() => { const g=makeGame({n:2,x:0,names:{A:'Ann',B:'Bo'},bots:{}}); prefs.hide=true; ui.open=-1; games[g.gid]=g; openGame(g.gid); })()"); pg.wait_for_timeout(400); check(f'{view}: no button before the device has changed hands', C('.pk') == 0 and C('[data-act=mine]') == 1); T('[data-act=mine]'); check(f'{view}: but after it', C('.pk') == 2)
        I("void (() => { const g=makeGame({n:2,x:0,names:{A:'Ann',B:'Bo'},bots:{}}); prefs.hide=false; g.table=true; let st=P.fresh(g); for(const w of [0,1]){ const s=st[st.length-1], c=E.legal(s)[0]; g.moves.push(c); st=P.step(st,c); } games[g.gid]=g; openGame(g.gid); })()"); pg.wait_for_timeout(600); check(f'{view}: the table shows only the birds on show', C('.pk') == 1 and C('.pk[data-t=show]') == 1); T('.pk'); check(f'{view}: and no hand in the list', C('.cm') == 3 and C('.ctabs button') == 1); shot('table'); I('void goHome()')
        check(f'{view}: no page errors', not errs, list(dict.fromkeys(errs))[:5]); c.close()
    b.close()
print('all passed' if not fails else f'{len(fails)} failed: {fails}'); sys.exit(bool(fails))
