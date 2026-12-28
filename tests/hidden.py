#!/usr/bin/env python3
"""Private cards stay private: whole games on the page, looking after every step (in the short game reserves are open, and only the bird behind each food is secret) at everything the page shows and everything the 3D valley was ever handed.
hidden.py [games per case]. Cases: against computers, one device passed around, a device that is the table; in the valley and in the simple view."""
import functools, http.server, os, sys, threading
from playwright.sync_api import sync_playwright
R = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); fails = []
PAGE = open(os.path.join(R, 'index.html'), encoding='utf-8').read(); assert PAGE.count('window.__DS={') == 1; PAGE = PAGE.replace('window.__DS={', 'window.__IN=s=>eval(s); window.__DS={').encode()      # the test looks inside; the real page has no such door
class H(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
    def do_GET(self):
        if self.path.split('?')[0] not in ('/', '/index.html'): return super().do_GET()
        self.send_response(200); self.send_header('Content-Type', 'text/html; charset=utf-8'); self.send_header('Content-Length', str(len(PAGE))); self.end_headers(); self.wfile.write(PAGE)
srv = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(H, directory=R)); threading.Thread(target=srv.serve_forever, daemon=True).start()
def check(n, ok, d=''): print(('ok   ' if ok else 'FAIL ') + n + ('' if ok else f'  {d}'), flush=True); ok or fails.append(n)
WATCH = """(kind) => { window.XLEAK=[]; window.XOPEN=new Set(); window.XOWN=new Set(); window.XLOOKS=0; window.XLISTS=0; const st=() => { const s=V||S; if(!s) return;
  for(const c of s.show) if(c) XOPEN.add(c); for(const w of E.seatsOf(s)) for(const q of E.all(s.P[w])) XOPEN.add(q.c); for(const c of s.disc||[]) XOPEN.add(typeof c==='string'?c:c&&c.c);
  for(const f of s.fx||[]) if((f.k==='hunt'||f.k==='invite'||(f.k==='draw'&&f.from!=null&&f.from!=='d'))&&f.c) XOPEN.add(f.c); };
  const mineOf=() => { if(V.x&32) return E.seatsOf(V); if(kind==='table') return []; if(kind==='pass') return gate()?[]:[V.cur].filter(w => w&&!bot(w)); return ['A']; };
  // the valley knows birds by their painting, and in the short game a card has a number of its own
  const pic=new Set(), known=c => { pic.clear(); for(const z of [...XOPEN,...XOWN]) pic.add(artOf(z)); return pic.has(c); };
  window.XLOOK=() => { if(!V||ui.home) return; st(); XLOOKS++; const mine=mineOf(); for(const w of mine) if(V.P[w]) for(const c of V.P[w].hand) XOWN.add(c); if(V.over) return; for(const c of V.pile||[]) if(c&&!XOPEN.has(c)&&!XOWN.has(c)&&(document.body.innerHTML.includes('data-c="'+c+'"')||WD&&WD.seen&&!known(artOf(c))&&WD.seen().includes(artOf(c)))) XLEAK.push(['the bird behind a food',kind,c]);
    const text=document.body.innerHTML+[...document.querySelectorAll('[aria-label]')].map(e => e.getAttribute('aria-label')).join(' '); for(const w of E.seatsOf(V)) if(!mine.includes(w)) { for(const c of V.P[w].hand) if(!XOPEN.has(c)&&(text.includes('data-c="'+c+'"')||text.includes('>'+C[c].name+'<')||text.includes('"'+C[c].name+','))) XLEAK.push(['page',kind,w,c,V.phase,V.cur]); for(const a of V.P[w].aims||[]) if(!mine.some(m => (V.P[m].aims||[]).includes(a))&&text.includes('<b>'+esc(AIMS.find(z => z.id===a).name)+'</b>')) XLEAK.push(['aim',kind,w,a]); }
    if(WD&&WD.seen) for(const c of WD.seen()) if(!known(c)) XLEAK.push(['valley',kind,c,V.phase,V.cur]); };
  const r0=requestAnimationFrame; (function tick(){ try{ XLOOK(); }catch(e){ XLEAK.push(['fault',String(e)]); } setTimeout(tick,45); })(); }"""
PLAY = """async (max) => { let n=0; while(!S.over&&n<max){ if(playing||V!==S||!S.cur||bot(S.cur)){ await new Promise(r => setTimeout(r,15)); continue; } if(gate()){ XLOOK(); if(document.querySelector('.pk')) XLEAK.push(['a button for the hand before the device has changed hands']); DO.cards({t:'hand'}); XLOOK(); if(document.querySelector('#lsheet .cr')) XLEAK.push(['a list of cards before the device has changed hands']); closeSheet(); const k=S.v, l=E.legal(S); if(legalNow().length||act(l[0])||S.v!==k||typeof offMap!=='undefined'&&offMap.size&&!prefs.simple) XLEAK.push(['a touch counts before the device has changed hands']); await new Promise(r => setTimeout(r,60)); DO.mine(); XLOOK(); }
  if(n%17===5){ DO.menu(); XLOOK(); if(DO.log){ DO.log(); XLOOK(); } DO.goals(); XLOOK(); closeSheet(); }
  if(n%7===2) for(const t of ['hand','show']){ DO.cards({t}); XLOOK(); XLISTS+=document.querySelectorAll('#lsheet .cr').length; closeSheet(); } if(n%11===3){ const o=E.seatsOf(S).find(w => w!==S.cur); DO.look({s:o}); XLOOK(); DO.cards({t:'hand'}); XLOOK(); closeSheet(); DO.look({s:S.cur}); }
  const L=E.legal(S), i=L.filter(c => c[0]==='i'), g=i.length&&Math.random()<.8?i:L; commit(g[Math.floor(Math.random()*g.length)]); n++; } XLOOK(); return [n,!!S.over]; }"""
inside = lambda pg, f, a=None: pg.evaluate('([f,a]) => __IN("("+f+")")(a)', [f, a])
A = [a for a in sys.argv[1:] if a.isdigit()]; N = int(A[0]) if A else 1; SHORT = 'short' in sys.argv      # short: only the short game's cases
with sync_playwright() as p:
    b = p.chromium.launch(channel='chrome', args=['--use-angle=metal'])
    for view in ('valley', 'plain'):
        for kind, seats, x in (z for z in (('bots', '11', 0), ('bots', '111', 13), ('pass', 'pp', 0), ('pass', 'p1p', 5), ('table', 'pp', 0), ('bots', '111', 96), ('pass', 'pp', 32), ('table', 'pp', 96)) if not SHORT or z[2] & 32):
            for g in range(N):
                c = b.new_context(viewport={'width': 393, 'height': 852}, reduced_motion='reduce'); c.add_init_script("localStorage.setItem('dawnsong.prefs','{\"fast\":true,\"hide\":true,\"simple\":%s}')" % ('true' if view == 'plain' else 'false')); pg = c.new_page(); errs = []
                pg.on('pageerror', lambda e: errs.append(str(e))); pg.goto(f'http://127.0.0.1:{srv.server_address[1]}/index.html'); pg.wait_for_timeout(700 if view == 'valley' else 150); inside(pg, WATCH, kind)
                inside(pg, "([s,x,t]) => { const n=s.length+(t?0:1), names={A:'Ann'}, bots={}; [...(t?s.slice(1):s)].forEach((k,i) => { names[E.SEATS[i+1]]='P'+(i+2); if(k!=='p') bots[E.SEATS[i+1]]=+k; }); const g=makeGame({n,x,names,bots}); if(t) g.table=true; games[g.gid]=g; openGame(g.gid); }", [seats, x, kind == 'table'])
                n, over = inside(pg, PLAY, 600); L = pg.evaluate('XLEAK'); k = pg.evaluate('XLOOKS'); rows = pg.evaluate('XLISTS'); seen = inside(pg, '() => WD&&WD.seen?WD.seen().length:0')
                check(f'{view}: {kind} {seats} with extras {x}: {n} moves, {k} looks, valley knew {seen} birds, nothing private shown', over and not L and not errs and k > 50 and rows > 5, [rows, over, len(L), L[:4], errs[:2]]); c.close()
    # the check itself must be able to fail
    pg = b.new_page(); pg.goto(f'http://127.0.0.1:{srv.server_address[1]}/index.html'); pg.wait_for_timeout(700); inside(pg, WATCH, 'bots'); inside(pg, "() => { const g=makeGame({n:2,x:0,names:{A:'Ann',B:'Bo'},bots:{B:1}}); games[g.gid]=g; openGame(g.gid); const c=S.P.B.hand[0]; document.body.insertAdjacentHTML('beforeend','<i data-c=\"'+c+'\"></i>'); XLOOK(); }"); check('a planted leak is noticed', pg.evaluate("XLEAK.some(l => l[0]==='page')"))
    inside(pg, "() => { const g=makeGame({n:2,x:32,names:{A:'Ann',B:'Bo'},bots:{B:1}}); games[g.gid]=g; openGame(g.gid); XLEAK.length=0; XLOOK(); }"); check('a short game just begun shows nothing hidden', not pg.evaluate('XLEAK.length'), pg.evaluate('XLEAK.slice(0,3)'))
    inside(pg, "() => { const c=V.pile.find(z => z), was=WD.seen; WD.seen=() => [...was(),artOf(c)]; XLOOK(); WD.seen=was; }"); check('a bird behind a food is noticed in the valley', pg.evaluate("XLEAK.some(l => l[0]==='the bird behind a food')&&XLEAK.some(l => l[0]==='valley')"), pg.evaluate('XLEAK.slice(0,3)')); b.close()
print('all passed' if not fails else f'{len(fails)} failed'); sys.exit(bool(fails))
