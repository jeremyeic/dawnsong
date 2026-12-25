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
new = ['Nabcdeb30AAna', 'Nabcdeb7fAAna', 'Nabcdes20AAna', 'Nabcdes51AAna', 'Sabcdeb20A|-|Ana|Bo|', 'Sabcdes21A|-|Ana|Bo|k060']
got = jsc('\n'.join(filter(None, map(then, F))) + f'\nprint(JSON.stringify({json.dumps(new)}.map(t=>{{ const q=P.parse(t); return !!(q&&q.newer); }})));'); print('the older copy says "Update needed":', got.strip())
