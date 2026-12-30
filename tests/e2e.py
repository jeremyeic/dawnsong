#!/usr/bin/env python3
"""Dawnsong end to end: real pages in Chrome, tests/mock_relay.py standing in for the relay. e2e.py [test names]
LIVE=1 plays on the published site through the real relay (alerts are caught, so no device buzzes): LIVE=1 e2e.py two table undo"""
import functools, http.server, json, os, sys, threading, time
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
# Pocket Table's bridges (games-ios/docs/LAYOUT.md sections 3-5): what the page sends them is kept in window.__sent
APP = """(() => { window.__sent = []; const keep = n => ({postMessage: m => { try { window.__sent.push([n, JSON.parse(JSON.stringify(m))]); } catch (_) {} }});
  window.webkit = {messageHandlers: {app: keep('app'), nearby: keep('nearby')}}; })();"""
class Dev:
    def __init__(s, b, name, prefs='{"fast":true}', app=False, audio=None, player=None, saved=None):
        s.ctx = b.new_context(viewport={'width': 393, 'height': 852}, has_touch=True, service_workers='block', reduced_motion='reduce'); s.name = name
        if LIVE: s.ctx.route('**/alert', lambda q: q.fulfill(status=200, body='{}', headers={'Access-Control-Allow-Origin': '*'}))
        s.ctx.add_init_script(('' if LIVE else f"self.__RELAY='http://127.0.0.1:{rel.server_address[1]}'; ") + f"if(!localStorage.getItem('dawnsong.prefs')) localStorage.setItem('dawnsong.prefs','{prefs}');" + ("HTMLCanvasElement.prototype.getContext=(f=>function(k,...a){ return /webgl/.test(k)?null:f.call(this,k,...a); })(HTMLCanvasElement.prototype.getContext);" if PLAIN else ''))
        if app: s.ctx.add_init_script(APP)
        if audio is not None: s.ctx.add_init_script('window.__appAudio=' + audio)
        if player is not None: s.ctx.add_init_script('window.__appPlayer=' + player)       # section 6: the app's one name, before the page's scripts
        if saved is not None: s.ctx.add_init_script("localStorage.getItem('dawnsong.name')===null&&localStorage.setItem('dawnsong.name',%s)" % json.dumps(json.dumps(saved)))
        s.app = app; s.open()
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
    def sent(s, op=None, p=None): return [m for m in (p or s.p).evaluate('window.__sent||[]') if op is None or m[1].get('op') == op]
    def bare(s, q):
        """The app's hidden page (?applist=1, ?appdelete=<gid>): it stops on purpose, so that one error is expected"""
        p = s.ctx.new_page(); p.on('pageerror', lambda e: 'the list is told' in str(e) or ERRS.append(f'{s.name} {q}: {e}')); p.goto(URL + q); p.wait_for_timeout(700); return p
    def store(s):
        """localStorage as it stands, read from a page of the same site that runs none of the game"""
        p = s.ctx.new_page(); p.goto(URL.replace('index.html', 'manifest.webmanifest')); v = p.evaluate('Object.assign({}, localStorage)'); p.close(); return v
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

def t_app(b):
    """Pocket Table: every kind of saved game told with canDelete, deleted as Delete in Your games does (games-ios/docs/LAYOUT.md section 4)"""
    last = lambda d, p=None: (d.sent('ongoing', p) or [[0, {}]])[-1][1]
    h = Dev(b, 'Hal'); code = h.host('Hal')                                   # somebody else's online game, for the table
    a = Dev(b, 'Ann', app=True); a.p.fill('#myname', 'Ann')
    def new(via, seats='{}'):
        a.ev(f"(X.ui.via='{via}',X.ui.n=2,X.prefs.seats={seats},X.DO.start(),0)"); a.wait('X.G&&!X.ui.home'); g = a.ev('X.G.gid'); a.ev('(X.goHome(),0)'); return g
    one, bot, net, near = new('here', "{1:'p'}"), new('here', "{1:'1'}"), new('internet'), new('nearby')
    a.table(code); a.wait('X.G&&X.G.table&&X.G.known'); tab = a.ev('X.G.gid'); a.ev('(X.goHome(),0)'); time.sleep(.6)
    kinds = {e['mode']: e['id'] for e in last(a)['list']}; o = a.sent('ongoing')
    check('app: every kind of game is listed', kinds == {'One device': one, 'Vs computer': bot, 'Online': net, 'Nearby': near, 'Table': code}, last(a))
    check('app: every list says Delete can be offered', o and all(m[1].get('canDelete') is True for m in o), o[-2:])
    check('app: an unknown game can’t be deleted', a.ev("window.__deleteSaved('zzzzz')") is False and a.ev('Object.keys(X.games).length') == 5)
    ids = lambda: {e['id'] for e in last(a)['list']}; gone = lambda g: a.ev(f"!X.games['{g}']&&!JSON.parse(localStorage.getItem('dawnsong.games'))['{g}']") and g not in ids()
    check('app: vs the computer, on home', a.ev(f"window.__deleteSaved('{bot}')") is True and gone(bot) and a.ev('X.ui.home'))
    a.ev(f"(X.openGame('{net}'),0)"); a.wait('!X.ui.home'); n = len(a.sent('ongoing'))
    check('app: online, while it is open: home first', a.ev(f"window.__deleteSaved('{net}')") is True and a.ev('X.ui.home&&!X.G') and gone(net)); time.sleep(.6)
    check('app: the new list is told once', len(a.sent('ongoing')) == n + 1, a.sent('ongoing')[n:])
    a.ev(f"(X.openGame('{tab}'),0)"); a.wait('!X.ui.home&&X.G.table'); r = a.ev(f"(()=>{{const t=X.G.updated,r=window.__deleteSaved('{one}');return [r,X.G.updated===t,!X.ui.home,X.G.gid]}})()")
    check('app: one device, while another game is open: that one stays, its time too', r == [True, True, True, tab] and gone(one), r)
    a.ev('(X.goHome(),0)'); hasn = lambda: a.ev(f"[X.NEAR.has('{near}'),JSON.parse(localStorage.getItem('near.gids')||'[]').includes('{near}'),JSON.parse(localStorage.getItem('near.hosts')||'[]').includes('{near}')]")
    check('app: a nearby game is marked so', hasn() == [True, True, True], hasn())
    check('app: nearby, with its marks', a.ev(f"window.__deleteSaved('{near}')") is True and gone(near) and hasn() == [False, False, False], hasn())
    check('app: the table', a.ev(f"window.__deleteSaved('{tab}')") is True and gone(tab) and last(a)['list'] == [])
    g = new('here', "{1:'p'}"); a.tap(f'[data-act=gdel][data-g="{g}"]'); a.tap('[data-act=confirmok]'); time.sleep(.6)
    check('app: Delete in Your games still deletes, and the app is told', gone(g) and last(a)['list'] == [])
    g = new('here', "{1:'p'}"); a.tap(f'[data-act=gdel][data-g="{g}"]'); check('app: its question shows', a.ev("X.ui.sheet&&X.ui.sheet.k==='confirm'"))
    check('app: the app’s Delete answers it', a.ev(f"window.__deleteSaved('{g}')") is True and gone(g) and a.ev('!X.ui.sheet'))
    # ?applist=1 and ?appdelete=<gid>: the app's hidden page, when the game isn't open
    keep, near = new('here', "{1:'p'}"), new('nearby'); a.p.close(); s0 = a.store()
    p = a.bare('?applist=1'); p.evaluate("document.dispatchEvent(new Event('visibilitychange'))"); p.wait_for_timeout(300); m = a.sent(None, p)
    check('?applist=1: one message, the list', len(m) == 1 and m[0][1]['op'] == 'ongoing' and m[0][1]['canDelete'] is True and {e['id'] for e in m[0][1]['list']} == {keep, near}, m); p.close()
    check('?applist=1: writes nothing', a.store() == s0)
    p = a.bare('?appdelete=zzzzz'); m = a.sent(None, p); check('?appdelete of another game: the list once, unchanged', len(m) == 1 and {e['id'] for e in m[0][1]['list']} == {keep, near}, m); p.close()
    check('?appdelete of another game: writes nothing', a.store() == s0)
    p = a.bare('?appdelete=' + near); p.evaluate("document.dispatchEvent(new Event('visibilitychange'))"); p.wait_for_timeout(300); m = a.sent(None, p)
    check('?appdelete: the list once, without it', len(m) == 1 and m[0][1]['op'] == 'ongoing' and m[0][1]['canDelete'] is True and [e['id'] for e in m[0][1]['list']] == [keep], m)
    check('?appdelete: nothing else started', p.evaluate("!window.__DS&&!document.querySelector('.hero')")); p.close()
    s1 = a.store(); J = __import__('json').loads; g0, g1 = J(s0['dawnsong.games']), J(s1['dawnsong.games'])
    check('?appdelete: only that game goes, and its nearby marks', g1 == {k: v for k, v in g0.items() if k != near} and near not in J(s1['near.gids']) and near not in J(s1['near.hosts'])
          and {k: v for k, v in s1.items() if k not in ('dawnsong.games', 'near.gids', 'near.hosts')} == {k: v for k, v in s0.items() if k not in ('dawnsong.games', 'near.gids', 'near.hosts')}, [k for k in set(s0) | set(s1) if s0.get(k) != s1.get(k)])
    a.open(); check('?appdelete: the page then opens without it', a.wait(f"X.games['{keep}']&&!X.games['{near}']&&!X.NEAR.has('{near}')"))
    # the website: no app, so ?appdelete does nothing
    w = Dev(b, 'Web'); w.p.fill('#myname', 'Web'); w.ev("(X.ui.via='here',X.ui.n=2,X.prefs.seats={1:'p'},X.DO.start(),0)"); w.wait('X.G'); g = w.ev('X.G.gid'); w.ev('(X.goHome(),0)'); w.p.close(); w.open('?appdelete=' + g)
    check('website: ?appdelete is ignored', w.wait(f"X.games['{g}']") and w.ev('!window.__sent'))
def t_audio(b):
    """Pocket Table's Settings: window.__appAudio and the appaudio event on top of the game's own switches (LAYOUT.md section 5)"""
    def up(d): d.p.locator('.hero h1').click(); return d.wait("SFX.stats().state!=='none'", 6)
    run = lambda d: d.wait("SFX.stats().state==='running'", 4)
    fx = lambda d: d.p.wait_for_timeout(60) or d.p.evaluate("(()=>{SFX.play(SFX.names[0]);SFX.song('02');const s=SFX.stats();return s.fx+s.birds})()")     # (the same effect twice within 30 ms is one)
    tune = lambda d: d.p.evaluate('SFX.stats().playing')
    say = lambda d, o: d.p.evaluate(f"(window.__appAudio={o},dispatchEvent(new Event('appaudio')),0)")
    note = lambda d: d.p.locator('#lsheet').inner_text().count('Off in Pocket Table’s settings')
    d = Dev(b, 'Ann', app=True, audio='{fx:false,music:true}'); check('audio: the sound starts', up(d) and run(d))
    check('audio: app effects off: no effects or songs, the music plays', fx(d) == 0 and tune(d) == 'home', [fx(d), tune(d)])
    d.ev('(X.DO.settings(),0)'); check('audio: the Sounds switch says why, and stays on', note(d) == 1 and d.ev("X.prefs.fx===true&&document.querySelector('[data-act=pref][data-p=fx]').getAttribute('aria-checked')==='true'"))
    say(d, '{fx:true,music:true}'); check('audio: switched on in the app, the words go', note(d) == 0); d.ev('(X.DO.close(),0)')
    check('audio: and effects and songs play at once', fx(d) > 0)
    say(d, '{fx:false,music:true}'); check('audio: off again, they stop at once', d.p.evaluate('SFX.stats().fx+SFX.stats().birds') == 0 and fx(d) == 0 and tune(d) == 'home')
    say(d, '{fx:true,music:false}'); check('audio: music off in the app: it stops at once, effects play', tune(d) is None and fx(d) > 0, [tune(d)])
    say(d, '{fx:true,music:true}'); check('audio: music on again: it starts at once', tune(d) == 'home', tune(d))
    say(d, '{fx:false,music:false}'); check('audio: both off: silent', d.wait("SFX.stats().state==='suspended'", 3) and fx(d) == 0 and tune(d) is None, d.p.evaluate('SFX.stats()'))
    say(d, '{fx:true,music:true}'); check('audio: both on: back', run(d) and tune(d) == 'home' and fx(d) > 0, d.p.evaluate('SFX.stats()')); d.ctx.close()
    d = Dev(b, 'Ann', app=True, audio='{fx:true,music:false}'); up(d); run(d); check('audio: app music off from the start: no music, effects play', tune(d) is None and d.p.evaluate('SFX.stats().music') == 0 and fx(d) > 0)
    d.ev('(X.DO.settings(),0)'); check('audio: the Music switch says why, Sounds doesn’t', note(d) == 1 and 'Off in' in d.p.locator('[data-p=music]').locator('xpath=..').inner_text(), d.p.locator('#lsheet').inner_text()); d.ctx.close()
    d = Dev(b, 'Ann', prefs='{"fast":true,"fx":false,"music":false}', app=True, audio='{fx:true,music:true}'); up(d)
    check('audio: the game’s own switches off, the app’s on: silent', fx(d) == 0 and tune(d) is None, [fx(d), tune(d)])
    say(d, '{fx:true,music:true}'); check('audio: and an appaudio event doesn’t switch them on', fx(d) == 0 and tune(d) is None); d.ctx.close()
    d = Dev(b, 'Web'); up(d); run(d); check('website: effects, songs and music as before', fx(d) > 0 and tune(d) == 'home'); d.ev('(X.DO.settings(),0)'); check('website: no word of Pocket Table', 'Pocket Table' not in d.p.locator('#lsheet').inner_text())

def t_name(b):
    """Pocket Table's one name for every game (games-ios/docs/LAYOUT.md section 6): __appPlayer before load, appplayer after, {op:'name'} posts"""
    told = lambda d, p=None: [m[1]['name'] for m in d.sent('name', p)]
    saved = lambda d: json.loads(d.store().get('dawnsong.name', 'null'))
    say = lambda d, n: d.p.evaluate(f"(window.__appPlayer={{name:{json.dumps(n)}}},dispatchEvent(new Event('appplayer')),0)")
    box = lambda d: d.p.evaluate("(document.querySelector('#myname')||{}).value")
    me = lambda d: d.p.evaluate("JSON.parse(localStorage.getItem('dawnsong.name'))")       # myName, as it was last saved (the page keeps it out of reach)
    d = Dev(b, 'Ann', app=True, player='{name:"  Jeremy!! Eichhorn "}', saved='Ann'); time.sleep(.3)
    check('app name: this device’s name here, cleaned as the name box cleans it', me(d) == 'Jeremy E' and saved(d) == 'Jeremy E', (me(d), saved(d)))
    check('app name: the name box on home shows it, nothing told back', box(d) == 'Jeremy E' and told(d) == [], (box(d), d.sent('name')))
    say(d, 'Zed'); check('appplayer: the box and the saved name follow', box(d) == 'Zed' and me(d) == 'Zed' and saved(d) == 'Zed' and told(d) == [], (box(d), saved(d), told(d)))
    d.p.focus('#myname'); say(d, 'Quin'); check('appplayer: a box being typed in keeps what is typed', box(d) == 'Zed', box(d)); d.p.locator('#myname').blur(); say(d, 'Zed')
    d.ev("(X.ui.via='internet',X.ui.n=2,X.DO.start(),0)"); d.wait('X.G&&!X.ui.home')
    check('a game started now uses it', d.ev('X.G.names.A') == 'Zed', d.ev('X.G.names'))
    say(d, 'Yan'); time.sleep(.2); check('appplayer: a game already going keeps its names', d.ev('X.G.names.A') == 'Zed' and me(d) == 'Yan' and told(d) == [], (d.ev('X.G.names'), me(d), told(d)))
    d.ev('(X.goHome(),0)'); check('and home shows the new one', box(d) == 'Yan', box(d)); d.ctx.close()
    d = Dev(b, 'Ann', app=True, player='{name:""}', saved='Ann'); time.sleep(.3)
    check('no app name yet: the saved name is told once', told(d) == ['Ann'] and box(d) == 'Ann', d.sent('name'))
    d.p.fill('#myname', ''); d.p.locator('#myname').press_sequentially('Annie', delay=60); time.sleep(.3); check('typing: nothing told while the fingers move', told(d) == ['Ann'], told(d))
    time.sleep(.8); check('once the typing stops: told once, saved as before', told(d) == ['Ann', 'Annie'] and saved(d) == 'Annie', (told(d), saved(d)))
    d.p.fill('#myname', 'Annie'); time.sleep(1); check('the same name again: not told again', told(d) == ['Ann', 'Annie'], told(d))
    d.p.fill('#myname', ''); time.sleep(1); check('an empty box: not told', told(d) == ['Ann', 'Annie'] and saved(d) == '', (told(d), saved(d)))
    d.p.fill('#myname', 'Bea'); d.ev("(X.ui.via='here',X.ui.n=2,X.prefs.seats={1:'p'},X.DO.start(),0)"); d.wait('X.G&&!X.ui.home'); time.sleep(1); n0 = told(d)
    d.ev("(X.DO.names(),0)"); d.p.fill('#lsheet [data-name=A]', 'Cy'); d.p.fill('#lsheet [data-name=B]', 'Dot'); d.ev('(X.DO.rename(),0)'); time.sleep(1)
    check('names changed in a one-device game: not told', n0 == ['Ann', 'Annie', 'Bea'] and told(d) == n0 and d.ev('X.G.names.B') == 'Dot' and me(d) == 'Bea', (n0, told(d), d.ev('X.G.names'), me(d)))
    d.ctx.close()
    d = Dev(b, 'Ann', app=True, player='{name:""}'); time.sleep(.3); check('no name anywhere: nothing told', told(d) == [], d.sent('name')); d.ctx.close()
    d = Dev(b, 'Ann', app=True, player='{name:"李"}', saved='Ann'); time.sleep(.3); d.tap('[data-act=via][data-v=internet]'); time.sleep(1)
    check('an app name with no letters the box keeps: the saved name stays and isn’t sent over it', told(d) == [] and saved(d) == 'Ann' and box(d) == 'Ann', (d.sent('name'), saved(d), box(d)))
    say(d, 'Зоя'); d.tap('[data-act=via][data-v=here]'); time.sleep(1); check('and the same after appplayer', told(d) == [] and saved(d) == 'Ann', (d.sent('name'), saved(d))); d.ctx.close()
    d = Dev(b, 'Ann', app=True, player='{name:"Zed"}', saved='Ann'); time.sleep(.3); s0 = d.store()
    for q in ('?applist=1', '?appdelete=zzzzz'):
        p = d.bare(q); check(f'{q}: no name told, nothing written', told(d, p) == [] and d.store() == s0, (d.sent(None, p), d.store())); p.close()
    d.ctx.close()
    d = Dev(b, 'Ann', app=True, saved='Ann'); time.sleep(.3)
    check('an app without the one name: as before, nothing told', me(d) == 'Ann' and told(d) == [], d.sent('name'))
    d.p.fill('#myname', 'Bea'); time.sleep(1); check('and typing a name tells nothing', told(d) == [] and saved(d) == 'Bea', d.sent('name')); d.ctx.close()
    d = Dev(b, 'Ann', saved='Ann'); check('website: the name as before', me(d) == 'Ann' and box(d) == 'Ann'); d.ctx.close()

def t_report(b):
    """Report a problem (games-ios/docs/LAYOUT.md section 7): from home and the menu, with a picture, kept while offline, and in the app"""
    if LIVE: return
    RELAY.reports.clear(); d = Dev(b, 'Ann', saved='Ann'); box = '#report-sheet textarea'; pics = os.environ.get('SHOTS')
    here = lambda: d.p.locator('#report-sheet').count() == 1
    said = lambda w, x=None: (x or d).p.wait_for_function('w => { const h=document.querySelector("#report-sheet"); return h&&h.shadowRoot.querySelector(".say").textContent.includes(w); }', arg=w, timeout=9000)
    away = lambda: d.p.wait_for_function('() => !document.querySelector("#report-sheet")', timeout=6000)
    kept = lambda: json.loads(d.p.evaluate("localStorage.getItem('report.queue.v1')") or '[]')
    def send(t): d.p.fill(box, t); d.p.locator('#report-sheet .go').click()
    def menu(): d.tap('[data-act=menu]'); d.tap('#lsheet [data-act=report]')
    def got(n, t=9):
        e = time.time() + t
        while time.time() < e and len(RELAY.reports) < n: time.sleep(.1)
        return len(RELAY.reports) == n
    def shot(n):
        if pics: d.p.wait_for_timeout(900); d.p.screenshot(path=os.path.join(pics, f'dawnsong-{n}.png'))
    d.tap('#home [data-act=report]'); check('report: opens from home', here()); check('report: Send waits for words', d.p.locator('#report-sheet .go').is_disabled()); shot('home')
    d.p.locator('#report-sheet .no').click(); check('report: Cancel closes it', not here()); d.tap('#home [data-act=report]')
    d.p.locator('#report-sheet input[type=file]').set_input_files(os.path.join(ROOT, 'icon-512.png')); d.p.wait_for_function('() => !document.querySelector("#report-sheet").shadowRoot.querySelector(".pic img").hidden')
    send('Home looks odd'); ok = got(1); r = RELAY.reports[0] if ok else {}; s = r.get('state') or {}
    check('report: from home it arrives, with build, name, screen and picture', ok and (r['game'], r['where'], r['text'], r['name']) == ('dawnsong', 'web', 'Home looks odd', 'Ann') and r['build'] == d.p.evaluate('document.querySelector("meta[name=build]").content') and r['device']['w'] == 393 and r['shot'].startswith('data:image/jpeg'), {k: str(v)[:80] for k, v in r.items()})
    check('report: at home there is no game in it', s.get('home') is True and s.get('game') is None and 'prefs' in s, s); away()
    d.ev("(X.prefs.hide=false,X.ui.via='here',X.ui.n=2,X.prefs.seats={1:'p'},X.DO.start(),0)"); d.wait('X.G&&!X.ui.home'); d.p.wait_for_timeout(500); gate = d.p.locator('#lsheet .x')
    if gate.count(): gate.first.click()
    d.ev('(X.act(X.legal()[0]),0)'); d.wait('X.G.moves.length>0&&!X.playing'); d.p.wait_for_timeout(500)
    if d.p.locator('[data-act=menu]').count() == 0 or not d.p.locator('[data-act=menu]').first.is_visible(): d.p.wait_for_timeout(1500)
    menu(); check('report: the menu closes and the sheet opens', here() and d.ev('!X.ui.sheet')); shot('menu')
    d.p.keyboard.press('Escape'); check('report: Escape closes it, and only it', not here() and d.ev('!X.ui.home'))
    d.ev('(X.G.alertIds={B:"alert-secret-1"},X.G.nonce="seat-secret-2",X.wasA=X.G.sentA,X.G.sentA="mine3333",X.G.held=[["A"+X.G.gid+"Bheld-secret-3","internet",0]],0)')
    menu(); send('A move went wrong'); ok = got(2); g = ((RELAY.reports[1].get('state') or {}).get('game') or {}) if ok else {}
    check('report: from a game, its record goes with it', ok and g.get('gid') == d.ev('X.G.gid') and len(g.get('moves', [])) == d.ev('X.G.moves.length') > 0, str(g)[:300]); away()
    st = json.dumps(RELAY.reports[1].get('state')) if ok else 'secret'; check('report: no seat or alert secrets go with it', all(w not in st for w in ('secret', '"alertIds"', '"nonce"', 'mine3333')) and g.get('sentA') == 'set' and g.get('held') == 1, st[:200]); check('report: the game itself keeps its alert id', d.ev('X.G.sentA') == 'mine3333'); d.ev('(delete X.G.alertIds,delete X.G.nonce,delete X.G.held,X.G.sentA=X.wasA,0)')
    menu(); d.p.locator('#report-sheet input.st').uncheck(); send('No game please'); check('report: unticked, no game goes', got(3) and RELAY.reports[2].get('state') is None); away()
    n = len(ERRS); d.p.evaluate('() => { setTimeout(() => { throw new Error("boom in a test"); }); }'); d.p.wait_for_timeout(300); del ERRS[n:]
    menu(); send('After an error'); check('report: recent errors go with it', got(4) and any('boom in a test' in e for e in RELAY.reports[3]['errors'])); away()
    look = 'JSON.stringify([X.G.moves.length,X.ui.sel,X.ui.pre,X.ui.sheet,X.ui.peek,X.ui.home])'; was = d.ev(look); menu(); d.p.locator(box).click()
    for k in ('t', 'a', 'k', 'e', 'Space', 'Enter', '1', 'Backspace', 'ArrowLeft', 'u'): d.p.keyboard.press(k)
    typed = d.p.locator(box).input_value(); d.p.keyboard.press('Escape'); check('report: typing stays in the sheet, the game is as it was', typed == 'take u\n' and d.ev(look) == was, (typed, was, d.ev(look)))
    n = len(ERRS); RELAY.report_status = 404; menu(); send('An old relay'); said('Kept on this device'); check('report: a relay that can’t take it yet: kept', len(kept()) == 1); away()
    RELAY.report_status = 400; menu(); send('Not a report'); said('refused'); check('report: refused as not a report: dropped', kept() == []); away(); RELAY.report_status = 0
    RELAY.go_down(); menu(); send('Sent while offline'); said('Kept on this device'); check('report: offline it is kept', len(RELAY.reports) == 4 and len(kept()) == 1); RELAY.come_up()
    d.p.reload(); check('report: back online it goes by itself', got(5, 14) and RELAY.reports[4]['text'] == 'Sent while offline' and (d.p.wait_for_timeout(400) or kept() == []))
    ERRS[n:] = [e for e in ERRS[n:] if 'Failed to load resource' not in e]; d.ctx.close()
    a = Dev(b, 'Ann', app=True); a.tap('#home [data-act=report]'); a.p.wait_for_function('() => window.__sent.some(m => m[1].op==="snap")', timeout=4000)
    a.p.evaluate('() => window.__reportSnapped("data:image/jpeg;base64,/9j/4AAQ")'); a.p.wait_for_selector('#report-sheet input.sh', timeout=4000); check('report: in the app no file box, the app’s picture instead', a.p.locator('#report-sheet input[type=file]').count() == 0)
    a.p.fill(box, 'From the app'); a.p.locator('#report-sheet .go').click(); a.p.wait_for_function('() => window.__sent.some(m => m[1].op==="report")', timeout=4000); m = a.sent('report')[0][1]
    check('report: the app is handed it, the relay isn’t', m['shot'] is True and (m['report']['game'], m['report']['text'], m['report']['where']) == ('dawnsong', 'From the app', 'app') and len(RELAY.reports) == 5, str(m)[:300])
    a.p.evaluate('() => window.__reportDone({sent:true})'); said('Sent', a); ERRS[n:] = [e for e in ERRS[n:] if 'data:image' not in e]; a.ctx.close()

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
