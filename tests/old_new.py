#!/usr/bin/env python3
"""Games begun with an older version must play out the same in this one, state for state, and an older copy must notice an invite it can't read.
old_new.py [a commit, by default origin/main: what is live]"""
import json, os, subprocess, sys, tempfile
R = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); REV = sys.argv[1] if sys.argv[1:] else 'origin/main'
JSC = '/System/Library/Frameworks/JavaScriptCore.framework/Versions/Current/Helpers/jsc'
now = lambda f: open(os.path.join(R, f), encoding='utf-8').read()
then = lambda f: subprocess.run(['git', '-C', R, 'show', f'{REV}:{f}'], capture_output=True, text=True).stdout
def jsc(js):
    with tempfile.NamedTemporaryFile('w', suffix='.js', delete=False, encoding='utf-8') as t: t.write(js)
    p = subprocess.run([JSC, t.name], capture_output=True, text=True); os.unlink(t.name); assert not p.returncode, p.stdout[-900:] + p.stderr[-900:]; return p.stdout
F = [f for f in ('src/cards.js', 'src/engine.js', 'src/short.js', 'src/proto.js')]
PLAY = """let r=7; const pick=L=>{ r=(Math.imul(r,1103515245)+12345)>>>0; return L[Math.floor(r/4294967296*L.length)]; }; const out=[];
for(let x=0;x<16;x++) for(let n=1;n<=E.maxSeats(x);n++) for(let k=0;k<2;k++){ const gid=(x*1000+n*100+k).toString(36).padStart(5,'o'); let S=E.newGame({gid,n,x}); const m=[], h=[]; while(S.phase!=='over'){ const L=E.legal(S), i=L.filter(c=>c[0]==='i'), c=i.length&&pick([0,1])?pick(i):pick(L); S=E.apply(S,c); m.push(c); h.push(P.stateHash(S)); } out.push({gid,n,x,m,h:h.join(''),sc:E.seatsOf(S).map(w=>E.score(S,w).total),s:P.msgS({gid,n,x,names:{A:'Ana'},moves:m,hostSeat:'A',bots:{}})}); }
print(JSON.stringify(out));"""
old = jsc('\n'.join(filter(None, map(then, F))) + '\n' + PLAY)
print(jsc('\n'.join(map(now, F)) + f"""
const O={old.strip()}; let bad=0, moves=0;
for(const g of O){{ let S=E.newGame(g); const h=[]; try{{ for(const c of g.m){{ S=E.apply(S,c); h.push(P.stateHash(S)); }} }}catch(e){{ print('FAIL '+g.gid+' '+e.message); bad++; continue; }} moves+=g.m.length;
  const q=P.parse(g.s); if(h.join('')!==g.h||JSON.stringify(E.seatsOf(S).map(w=>E.score(S,w).total))!==JSON.stringify(g.sc)||!q||q.x!==g.x||q.newer||P.msgS({{...g,names:{{A:'Ana'}},moves:g.m,hostSeat:'A',bots:{{}}}})!==g.s){{ bad++; print('FAIL '+g.gid+' plays out differently'); }} }}
print(O.length+' old games, '+moves+' moves'); print(bad?bad+' FAILED':'the same in both versions');"""))
# The other way round: a game played here, with several steps in a row taken back, must stand the same in the older copy, step for step
BACK = """let r=21; const pick=L=>{ r=(Math.imul(r,1103515245)+12345)>>>0; return L[Math.floor(r/4294967296*L.length)]; }; const out=[]; let most=0, undos=0;
for(const x of %s) for(const n of [1,2,4]) for(let k=0;k<4;k++){ const g={gid:(x*1000+n*100+k).toString(36).padStart(5,'q'),n,x,moves:[]}; let st=P.fresh(g); const m=[], h=[]; for(let t=0;t<900&&!st[st.length-1].over;t++){ let run=0;
  const go=c => { st=P.step(st,c); m.push(c); h.push(P.stateHash(st[st.length-1])); }, L=E.legal(st[st.length-1]); go(pick(L)); for(;;){ const b=st[st.length-1], a=st[st.length-2]; if(!a||b.over||a.phase!=='turn'||b.phase!=='turn'||a.cur!==b.cur||P.news(a,b)||pick([0,1,2])===0) break; go('u'); run++; undos++; } most=Math.max(most,run); } out.push({g,m,h}); }
print(JSON.stringify({out,most,undos}));"""
knows = 'true' not in jsc('\n'.join(filter(None, map(then, F))) + "\nprint(!!P.parse('Nabcdeb30AAna').newer)")
sent = jsc('\n'.join(map(now, F)) + '\n' + BACK % ('[0,15,31,32,96]' if knows else '[0,15]'))
print(jsc('\n'.join(filter(None, map(then, F))) + f"""
const O={sent.strip()}; let bad=0; for(const {{g,m,h}} of O.out){{ let st=P.fresh(g); for(let i=0;i<m.length;i++){{ let q=''; try{{ st=P.step(st,m[i]); q=P.stateHash(st[st.length-1]); }}catch(e){{ q=e.message; }} if(q!==h[i]){{ bad++; print('FAIL x '+g.x+' n '+g.n+' step '+i+' '+m[i]+': '+q); break; }} }} }}
print(O.out.length+' games with '+O.undos+' steps taken back, up to '+O.most+' in a row: '+(bad?bad+' FAILED':'the same in the older copy'));"""), end='')
new = ['Nabcdeb30AAna', 'Nabcdeb7fAAna', 'Nabcdes20AAna', 'Nabcdes51AAna', 'Sabcdeb20A|-|Ana|Bo|', 'Sabcdes21A|-|Ana|Bo|k060']
got = jsc('\n'.join(filter(None, map(then, F))) + f'\nprint(JSON.stringify({json.dumps(new)}.map(t=>{{ const q=P.parse(t); return !!(q&&q.newer); }})));'); print('the older copy says "Update needed":', got.strip())
# The link in a turn alert: the app and the relay find the game by g=, this version opens it with its card set, and an older copy must not open it with the wrong cards but look it up by its code
import functools, http.server, re, threading
from playwright.sync_api import sync_playwright
OLD = then('index.html')
http.server.ThreadingHTTPServer.handle_error = lambda *a: None      # a page closed while its pictures were loading
class H(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
    def do_GET(self):
        if self.path.split('?')[0] not in ('/old', '/new'): return super().do_GET()
        t = (OLD if self.path.startswith('/old') else now('index.html')).replace('window.__DS={', 'window.__IN=s=>eval(s);window.__DS={', 1).encode(); self.send_response(200); self.send_header('Content-Type', 'text/html'); self.send_header('Content-Length', str(len(t))); self.end_headers(); self.wfile.write(t)
srv = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(H, directory=R)); threading.Thread(target=srv.serve_forever, daemon=True).start(); U = f'http://127.0.0.1:{srv.server_address[1]}'; bad = []
def say(n, ok, d=''): print(('ok   ' if ok else 'FAIL ') + n + ('' if ok else f'  {d}')); ok or bad.append(n)
with sync_playwright() as p:
    b = p.chromium.launch(channel='chrome', headless=True, args=['--use-angle=metal'])
    def page(path):
        pg = b.new_context(viewport={'width': 393, 'height': 852}, service_workers='block').new_page(); pg.route('**/*workers.dev/**', lambda r: r.abort()); pg.goto(U + path, wait_until='load'); pg.wait_for_function('() => window.__DS'); pg.wait_for_timeout(700); return pg
    for x, n in ((16, 2), (31, 7), (32, 2), (96, 5), (0, 2), (15, 7)):
        pg = page('/new'); q = pg.evaluate("([x,n]) => { const g=__IN('makeGame')({n,x,names:{A:'Ana',B:'Bo'},bots:{},role:'host',hostSeat:'A',mySeat:'A',net:{internet:false,sound:false}}); __IN('games')[g.gid]=g; __IN('openGame')(g.gid); return [g.gid,__IN('alertUrl')('B').split('?')[1]]; }", [x, n]); pg.context.close(); gid, q = q
        say(f'x {x}, {n} players: the app and the relay find the game in the link', re.search('(?:^|&)g=([0-9a-z]{5})(?:&|$)', q)[1] == gid and re.fullmatch("[A-Za-z0-9%&=+._~*'()-]{1,500}", q), q)
        pg = page('/new?' + q); got = pg.evaluate("() => __DS.G&&[__DS.G.gid,__DS.G.x,__DS.G.n,__DS.G.mySeat]"); pg.context.close(); say('  this version opens it', got == [gid, x, n, 'B'], got)
        pg = page('/old?' + q); got = pg.evaluate("() => [__DS.G&&[__DS.G.gid,__DS.G.x,__DS.G.n,__DS.G.mySeat],__DS.ui.jcode||'']"); pg.context.close(); say('  the older copy ' + ('opens it too' if x < 16 or knows else 'asks for it by its code'), got == ([[gid, x, n, 'B'], ''] if x < 16 or knows else [None, gid]), got)
    b.close()
print(f'{len(bad)} FAILED' if bad else 'links: all passed'); sys.exit(bool(bad))
