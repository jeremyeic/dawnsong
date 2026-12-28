#!/usr/bin/env python3
"""Dawnsong end to end: real pages in Chrome, tests/mock_relay.py standing in for the relay. e2e.py [test names]
LIVE=1 plays on the published site through the real relay (alerts are caught, so no device buzzes): LIVE=1 e2e.py two table undo"""
import functools, http.server, os, sys, threading, time
from playwright.sync_api import sync_playwright
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); sys.path.insert(0, os.path.join(ROOT, 'tests'))
from mock_relay import RELAY, serve_relay
class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
site = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(Quiet, directory=ROOT)); threading.Thread(target=site.serve_forever, daemon=True).start()
rel = serve_relay(0); URL = f'http://127.0.0.1:{site.server_address[1]}/index.html'
LIVE = os.environ.get('LIVE') == '1'
if LIVE: URL = 'https://jeremyeic.github.io/dawnsong/index.html'
PACE = float(os.environ.get('PACE', '.7')); FAILS, ERRS = [], []
def check(n, ok, d=''):
    print(('ok   ' if ok else 'FAIL ') + n + ('' if ok else f'  {d}'), flush=True); ok or FAILS.append(n)
PLAIN = os.environ.get('DS_PLAIN', '1') == '1'       # the simple view: many pages at once, so no 3D
class Dev:
    def __init__(s, b, name, prefs='{"fast":true}'):
        s.ctx = b.new_context(viewport={'width': 393, 'height': 852}, has_touch=True, service_workers='block', reduced_motion='reduce'); s.name = name
        if LIVE: s.ctx.route('**/alert', lambda q: q.fulfill(status=200, body='{}', headers={'Access-Control-Allow-Origin': '*'}))
        s.ctx.add_init_script(('' if LIVE else f"self.__RELAY='http://127.0.0.1:{rel.server_address[1]}'; ") + f"if(!localStorage.getItem('dawnsong.prefs')) localStorage.setItem('dawnsong.prefs','{prefs}');" + ("HTMLCanvasElement.prototype.getContext=(f=>function(k,...a){ return /webgl/.test(k)?null:f.call(this,k,...a); })(HTMLCanvasElement.prototype.getContext);" if PLAIN else '')); s.open()
    def open(s, q=''):
        s.p = s.ctx.new_page(); s.p.on('pageerror', lambda e: ERRS.append(f'{s.name}: {e}'))
        s.p.on('console', lambda m: m.type == 'error' and '404' not in m.text and 'WebGL' not in m.text and 'ERR_EMPTY_RESPONSE' not in m.text and ERRS.append(f'{s.name}: {m.text}')); s.p.goto(URL + q); s.p.wait_for_timeout(200)
    def ev(s, x): return s.p.evaluate('()=>{const X=window.__DS;return ' + x + '}')
    def wait(s, x, t=12):
        try: s.p.wait_for_function('()=>{const X=window.__DS;return !!(' + x + ')}', timeout=t * 1000); return True
        except Exception: return False
    def tap(s, q): s.p.locator(q).first.click(timeout=6000)
    def host(s, name, n=2, comp=(), x=0):
        s.p.fill('#myname', name); s.tap('[data-act=via][data-v=internet]')
        for b in (1, 2, 4, 8):
            if x & b: s.tap(f'[data-act=xp][data-b="{b}"]')
        s.tap(f'[data-act=n][data-n="{n}"]')
        for j in comp: s.tap(f'[data-act=kind][data-j="{j}"]')          # p -> easy
        s.tap('[data-act=start]'); s.wait('X.G'); s.tap('#lsheet .x'); return s.ev('X.G.gid')
    def join(s, name, code): s.p.fill('#myname', name); s.p.fill('#jcode', code); s.tap('[data-act=joingo]')
    def table(s, code): s.tap('[data-act=astable]'); s.p.fill('#jcode', code); s.tap('[data-act=joingo]')
    def text(s): return s.p.inner_text('body')
def same(*d): return len({x.ev('X.G.moves.length+X.P.stateHash(X.S)') for x in d}) == 1
def settle(*d, t=12):
    e = time.time() + t
    while time.time() < e:
        if all(x.ev('X.G&&X.S&&!X.playing') for x in d) and same(*d): return True
        time.sleep(.04)
    return False
where = lambda *d: [x.ev('[X.G.moves.length,X.P.stateHash(X.S),X.playing,X.S.cur,X.G.mySeat]') for x in d]
PICK = """(() => { const S=X.S, L=X.legal(); if(!L.length) return null; if(S.ask.k==='keep') return L.find(c=>c[0]==='k'&&c!=='k000')||L[0]; const i=L.filter(c=>c[0]==='i'); if(i.length) return i[0]; if(S.ask.k==='turn'&&S.x&32){ const go=k => L.find(c=>c[0]===k); return S.round%4===3&&go('e')||(S.round%4===1?go('d')||go('p'):go('p')||go('d'))||go('e')||L[0]; } if(S.ask.k==='turn'){ const p=S.P[S.cur], f=Object.values(p.food).reduce((a,b)=>a+b); return f<3?'b0':p.hand.length<2?'b2':'b1'; } return L.includes('y')?'y':L[(S.v*7)%L.length]; })()"""
X_GATE = []
def play(devs, stop='false', watch=(), limit=900, seen=None):
    for k in range(limit):
        if not settle(*devs, *watch): check('devices agree on the way', False, where(*devs, *watch)); return k
        if seen: seen()
        if devs[0].ev('!!X.S.over||' + stop): return k
        for d in devs:                                               # one device for several people: whoever is next takes it first
            if d.ev('!!document.querySelector("[data-act=mine]")'): check('no move counts before the device is handed over', d.ev('X.legal().length===0')) if not X_GATE else None; X_GATE.append(1); d.ev('X.DO.mine()')
        m = next((d for d in devs if d.ev('X.canAct()&&X.legal().length')), None)
        if not m:
            end = time.time() + 12                                   # a computer's turn: wait until it's somebody's here (or the game is over)
            while time.time() < end and not any(d.ev('!!X.S.over||(X.canAct()&&X.legal().length>0)') for d in devs): time.sleep(.05)
            if time.time() >= end: check('somebody can move', False, where(*devs, *watch)); return k
            continue
        m.ev(f'X.act({PICK})')
        if LIVE: time.sleep(PACE)                                      # the relay takes 120 messages a minute from one game
    return limit
def pair(b):
    a, c = Dev(b, 'Ann'), Dev(b, 'Ben'); code = a.host('Ann'); c.join('Ben', code); return a, c, code, c.wait('X.G&&X.G.mySeat==="B"') and a.wait('X.G.roster.B')
# Names of cards only this player may know: hand and aims, for every other seat. Whole names: a Kingfisher in a hand isn't shown by an African Pygmy Kingfisher on the table
HIDDEN = """(() => { const S=X.S, me=X.G.mySeat, out=[], t=document.body.innerText, names=[...new Set(Object.values(C).map(z=>z.name))], shows=n=>names.filter(z=>z!==n&&z.includes(n)).reduce((q,z)=>q.split(z).join('#'),t).includes(n), open=new Set(S.show); for(const w of E.seatsOf(S)) for(const b of [0,1,2]) for(const q of S.P[w].beds[b]) open.add(q.c); const mine=new Set(me&&!X.G.table?S.P[me].hand:[]); for(const w of E.seatsOf(S)) if(w!==me||X.G.table) for(const c of S.P[w].hand) if(!open.has(c)&&!mine.has(c)&&(shows(C[c].name)||document.querySelector('[data-c="'+c+'"],[src*="bird-'+c+'."]'))) out.push(w+':'+C[c].name); return out; })()"""

def t_two(b):
    a, c, code, ok = pair(b); check('joins by code in the second seat', ok); check('names agree', settle(a, c) and a.ev('JSON.stringify(X.G.names)') == c.ev('JSON.stringify(X.G.names)'), (a.ev('X.G.names'), c.ev('X.G.names')))
    leak = []; play([a, c], seen=lambda: leak.extend(x for d in (a, c) if not d.ev('!!X.S.over') for x in d.ev(HIDDEN)))
    check('a whole game ends the same on both', same(a, c) and a.ev('!!X.S.over') and c.ev('!!X.S.over'), where(a, c)); check('no hand is ever shown on the other device', not leak, leak[:4]); check('both see the score', a.p.locator('[data-act=rematch]').count() == 1 and c.p.locator('[data-act=rematch]').count() == 1)
    a.tap('[data-act=rematch]'); check('the other gets an invite', c.wait('X.ui.invite')); c.tap('[data-act=invjoin]'); check('and joins the next game with the same name', c.wait('X.G.gid!=="' + code + '"&&X.G.mySeat==="B"') and a.wait('X.G.roster.B') and settle(a, c) and a.ev('X.G.names.B') == 'Ben', a.ev('X.G.names')); play([a, c], 'X.G.moves.length>12'); check('the next game goes on', same(a, c))
def t_seven(b):
    d = [Dev(b, 'P%d' % i) for i in range(5)]; code = d[0].host('P0', 7, (5, 6), 15); check('seven seats, two of them the computer', d[0].ev('X.G.n===7&&Object.keys(X.G.bots).length===2'), d[0].ev('[X.G.n,X.G.bots]'))
    for i in range(1, 5): d[i].join('P%d' % i, code)
    ok = all(x.wait('X.G&&X.G.mySeat') for x in d); check('four guests get four different seats', ok and len({x.ev('X.G.mySeat') for x in d}) == 5, [x.ev('X.G&&X.G.mySeat') for x in d])
    late = Dev(b, 'Late'); late.join('Late', code); late.p.wait_for_timeout(1800); check('an eighth can’t take a seat', late.ev('!X.G||!X.G.mySeat')); print('     late device sees:', late.p.inner_text('#layer')[:120].replace('\n', ' / ')); late.ctx.close()
    k = play(d, 'X.S.season>0', limit=400); check('a season with seven, all agree', settle(*d) and d[0].ev('X.S.season>0'), (k, where(*d))); check('names agree everywhere', len({x.ev('JSON.stringify(X.G.names)') for x in d}) == 1, [x.ev('X.G.names') for x in d])
def t_table(b):
    a, c, code, _ = pair(b); settle(a, c); t = Dev(b, 'Table'); t.table(code); check('the table joins with no seat', t.wait('X.G&&X.G.table&&X.G.known&&!X.G.mySeat')); leak = []
    look = lambda: leak.extend(t.ev(HIDDEN) if not t.ev('!!X.S.over') else []); play([a, c], 'X.G.moves.length>40', watch=[t], seen=look); check('the table never shows a hand', not leak, leak[:4]); check('the table never gets cards to touch', t.ev("X.legal().every(m=>!/^[kih]/.test(m))"))
    for _ in range(200):
        settle(a, c, t)
        if t.ev("X.canAct()&&X.S.ask.k==='turn'"): break
        m = next((d for d in (a, c) if d.ev('X.canAct()')), a); m.ev(f'X.act({PICK})')
    n = t.ev('X.G.moves.length'); t.ev("X.act('b1')"); check('a turn can be started on the table', settle(a, c, t) and a.ev('X.G.moves.length') == n + 1, where(a, c, t))
def t_resume(b):
    a, c, code, _ = pair(b); play([a, c], 'X.G.moves.length>20'); n = a.ev('X.G.moves.length'); h = Dev(b, 'Ben2'); h.join('Ben', code); check('a new device is asked who it is', h.wait("X.ui.sheet&&X.ui.sheet.k==='seat'")); h.tap('[data-act=seatpick][data-s=B]'); check('and carries on in that seat with every move', h.wait(f'X.G.mySeat==="B"&&X.G.moves.length==={n}') and settle(a, h))
    c.ctx.close(); play([a, h], f'X.G.moves.length>{n + 10}'); check('the game goes on from there', same(a, h)); a.p.close(); a.open(); check('a closed page comes back to its game', a.wait('X.G&&X.G.gid==="' + code + '"&&X.G.mySeat==="A"') and settle(a, h))
def t_crossed(b):
    a, c, _, _ = pair(b); play([a, c], "X.S.ask.k==='turn'&&X.G.moves.length>3"); t = next(d for d in (a, c) if d.ev('X.canAct()')); o = c if t is a else a
    RELAY.lag = .4; w = t.ev('X.S.cur'); t.ev("X.act('b1')"); h = o.ev('X.G.moves.length'); time.sleep(1.6); RELAY.lag = 0; check('a slow line still gets there', settle(a, c) and o.ev('X.G.moves.length') >= h + 1, where(a, c))
    RELAY.go_down(); m = next((d for d in (a, c) if d.ev('X.canAct()')), t); m.ev(f'X.act({PICK})'); time.sleep(.5); RELAY.come_up(); check('moves made while offline arrive afterwards', settle(a, c, t=30), where(a, c)); play([a, c], 'X.G.moves.length>18'); check('and play goes on', same(a, c))
def t_undo(b):
    a, c, _, _ = pair(b); play([a, c], "X.S.ask.k==='turn'&&X.G.moves.length>3"); t = next(d for d in (a, c) if d.ev('X.canAct()')); t.ev("X.act('b0')"); settle(a, c)          # the canopy asks which food
    if t.p.locator('[data-act=undo]').count(): t.tap('[data-act=undo]'); check('a take-back reaches the other device', settle(a, c) and a.ev("X.G.moves.slice(-1)[0]") == 'u', where(a, c)); play([a, c], 'X.G.moves.length>14'); check('and play goes on after it', same(a, c))
    else: check('a take-back is offered after choosing the canopy', False, t.ev('[X.S.fx,X.S.ask,X.S.cur,X.S.by]'))
def t_upgrade(b):
    a = Dev(b, 'Solo'); a.p.fill('#myname', 'Solo'); a.tap('[data-act=n][data-n="2"]'); a.tap('[data-act=start]'); a.wait('X.S&&!X.playing'); play([a], 'X.G.moves.length>14'); n = a.ev('X.G.moves.length'); a.ev("X.DO.link()"); a.tap('[data-act=upgo]'); check('a game begun on one device gets a code', a.ev("X.G.role") == 'host' and a.p.locator('#lsheet .code.big').count() == 1)
def t_onedev(b):
    a, c, _, _ = pair(b); play([a, c], 'X.G.moves.length>10'); a.ev('X.DO.onedev()'); check('one device can play every seat', c.wait('X.G.oneSeat==="A"')); play([a], 'X.G.moves.length>26'); check('the other follows along and can’t play', settle(a, c) and not c.ev('X.canAct()'), where(a, c)); a.ev('X.DO.manydev()'); check('and gets its seat back', c.wait('!X.G.oneSeat')); play([a, c], 'X.G.moves.length>40'); check('then both play again', same(a, c))
def t_fill(b):
    a = Dev(b, 'Ann'); a.host('Ann', 3); check('two seats wait', a.ev('X.G.n===3&&!X.G.roster.B&&!X.G.roster.C')); a.ev('X.DO.link()'); a.tap('[data-act=fill]'); check('the computer takes them', a.ev('Object.keys(X.G.bots).length') == 2); a.tap('#lsheet .x'); play([a], 'X.G.moves.length>25'); check('and plays', a.ev('X.G.moves.length') > 25)
def t_alerts(b):
    a, c = Dev(b, 'Ann', '{"fast":true,"alerts":true}'), Dev(b, 'Ben', '{"fast":true,"alerts":true}'); code = a.host('Ann'); c.join('Ben', code); c.wait('X.G&&X.G.mySeat==="B"'); settle(a, c); play([a, c], 'X.G.moves.length>5&&X.S.cur==="B"&&X.S.ask.k==="turn"'); c.wait('X.G.alertIds&&X.G.alertIds.A'); a.p.close(); time.sleep(1.2); k = len(RELAY.alerts)
    for _ in range(30):
        if not c.ev('X.canAct()'): break
        c.ev(f'X.act({PICK})'); c.wait('!X.playing')
    time.sleep(1.2); new = RELAY.alerts[k:]; check('a player who has put the game away gets an alert', len(new) == 1, new); link = new[0]['click'] if new else ''; print('     alert:', new[0]['title'] + ' | ' + new[0]['message'] if new else '-')
    e = Dev(b, 'Ann3'); e.p.close(); e.open('?' + link.split('?')[-1]); check('its link opens that seat', bool(link) and e.wait('X.G&&X.G.mySeat==="A"') and settle(e, c), link)

def t_short(b):
    a = Dev(b, 'Ann'); a.p.fill('#myname', 'Ann'); a.tap('[data-act=mode][data-v="1"]'); a.tap('[data-act=via][data-v=internet]'); a.tap('[data-act=n][data-n="3"]'); a.tap('[data-act=sgoals]'); a.tap('[data-act=start]'); a.wait('X.G'); a.tap('#lsheet .x'); code = a.ev('X.G.gid')
    check('a short game starts with its two goals', a.ev('X.S.x===96&&X.S.goals.length===2'), a.ev('[X.S.x,X.S.goals]')); c, e, t = Dev(b, 'Ben'), Dev(b, 'Cleo'), Dev(b, 'Table'); c.join('Ben', code); ok = c.wait('X.G&&X.G.mySeat==="B"'); e.join('Cleo', code); ok = e.wait('X.G&&X.G.mySeat==="C"') and ok      # only somebody who has a seat ever gets a link to it
    e.p.close(); e.open(f'?g={code}&j={code}&s=C&h=A&c=3&v=s&x=1'); check('a link into a short game opens it', ok and e.wait('X.G&&X.G.gid==="' + code + '"&&X.G.mySeat==="C"&&X.S&&X.S.x===96'), e.ev('X.G&&[X.G.gid,X.G.mySeat,X.G.x]'))
    t.table(code); check('a table joins', t.wait('X.G&&X.G.table&&X.G.known')); play([a, c, e], "X.S.phase==='turn'&&X.G.moves.length>12", watch=[t]); w = t.ev('X.S.cur')
    for _ in range(60):
        if t.ev("X.S.ask.k==='turn'&&!X.playing") and settle(a, c, e, t): break
        m = next((d for d in (a, c, e) if d.ev('X.canAct()&&X.legal().length')), None); m and m.ev(f'X.act({PICK})')
    n = t.ev('X.G.moves.length'); t.wait('X.canAct()&&X.legal().some(c=>c[0]==="p")'); did = t.ev("[X.act(X.legal().find(c=>c[0]==='p')),X.legal(),X.S.ask,X.playing,X.canAct()]"); check('food can be taken on the table', settle(a, c, e, t) and a.ev('X.G.moves.length') == n + 1, [n, did, where(a, c, e, t)])
    play([a, c, e], watch=[t]); check('a whole short game ends the same everywhere', same(a, c, e, t) and all(d.ev('!!X.S.over') for d in (a, c, e, t)), where(a, c, e, t)); check('it ends when somebody has six birds', a.ev('Object.values(X.S.P).some(p=>p.beds[0].length===6)'))
    a.tap('[data-act=rematch]'); check('playing again stays short', c.wait('X.ui.invite') and a.ev('X.G.x') == 96)

if __name__ == '__main__':
    want = sys.argv[1:]
    with sync_playwright() as p:
        b = p.chromium.launch(channel='chrome')
        for n, f in [(k[2:], v) for k, v in list(globals().items()) if k.startswith('t_')]:
            if want and n not in want: continue
            print('--', n, flush=True); t0 = time.time()
            try: f(b)
            except Exception as e: check(n + ' ran to the end', False, repr(e)[:500])
            RELAY.lag = 0; RELAY.come_up() if RELAY.down else None
            for c in list(b.contexts): c.close()
            print(f'     {time.time() - t0:.0f} s', flush=True)
        b.close()
    if ERRS: print('page errors:', *dict.fromkeys(ERRS), sep='\n  ')
    print('all passed' if not FAILS and not ERRS else f'{len(FAILS)} failed: {FAILS}'); sys.exit(bool(FAILS or ERRS))
