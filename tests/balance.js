// Whole games between computer players, counted card by card. PART = {from, games, n, x, level, lean} comes from run_balance.py.
const C_hand=(e,S)=>{ const [q]=E.seatsOf(S).map(w=>E.all(S.P[w]).find(z=>z.i===e.i)).filter(Boolean); return q&&C[q.c].pow&&C[q.c].pow.do.some(d=>d[0]==='swarm'&&d[1]==='hand'); };   // a flock from the hand costs a card
const card={}, goal={}, aim={}, act=[0,0,0,0], out={games:0,seat:[],parts:{},all:[],win:[],turns:0};
const GAIN={food:.6,draw:.7,egg:.85,pay:-.6,unlay:-.85};   // what a resource is worth in points, about what a visit for it would earn
const note=(o,k)=>o[k]=o[k]||{n:0,r:0,v:0,z:0,s:[0,0,0,0]};
for(let g=0;g<PART.games;g++){
  let S=E.newGame({gid:'bal'+(PART.from+g)+'x'+PART.x,n:PART.n,x:PART.x}); const W=E.seatsOf(S), first=S.first, played=[], lean=PART.lean==null?null:W[g%W.length], brought={}; let guard=0, cur=null, mine=null;
  while(S.phase!=='over'&&guard++<4000){
    const w=S.cur, L=E.legal(S); let c;
    // a leaning player takes its favourite action two turns in three: is any one action always best?
    if(S.ask.k==='turn'&&w===lean&&guard%3){ const f=PART.lean<3?L.filter(z=>z==='b'+PART.lean):L.filter(z=>z[0]==='i'); if(f.length) c=PART.lean<3?f[0]:null; if(PART.lean===3&&f.length){ const V=AI.view(S,w), m=AI.move(V,PART.level,null); c=m[0]==='i'?m:f[guard%f.length]; } }
    c=c||AI.move(AI.view(S,w),PART.level,null);
    if(S.ask.k==='turn'){ act[c[0]==='i'?3:+c[1]]++; out.turns++; }
    if(S.ask.k==='turn') cur=null;
    const s=S.season; S=E.apply(S,c);
    for(const e of S.fx){                                      // whose song is this? a bird keeps the credit until the next one wakes
      if(e.k==='invite'){ played.push([e.w,e.c,s,e.i]); cur=C[e.c].pow&&C[e.c].pow.on==='arrive'?e.i:null; mine=e.w; } else if(e.k==='wake'){ cur=e.i; mine=e.w; } else if(e.k==='visit'||e.k==='season'||e.k==='goal') cur=null;
      else if(cur!=null&&e.w===mine){ if(GAIN[e.k]) brought[cur]=(brought[cur]||0)+GAIN[e.k]*(e.n||1); else if(e.k==='swarm'&&s>=0&&C_hand(e,S)) brought[cur]=(brought[cur]||0)-.6; } }
  }
  const sc=W.map(w=>E.score(S,w)), T=sc.map(o=>o.total), m=T.reduce((a,b)=>a+b,0)/W.length; out.games++;
  W.forEach((w,i)=>{ out.all.push(T[i]); const k=(i-W.indexOf(first)+W.length)%W.length; out.seat[k]=(out.seat[k]||0)+T[i]-m; out.win[k]=(out.win[k]||0)+(S.over.win.includes(w)?1/S.over.win.length:0);
    if(lean){ const q=w===lean?'lean':'rest'; note(out.parts,q).n++; out.parts[q].v+=T[i]; } for(const k in sc[i]){ out.parts[k]=out.parts[k]||{n:0,v:0}; out.parts[k].n++; out.parts[k].v+=sc[i][k]; }
    for(const id of S.P[w].aims){ const o=note(aim,id), v=AIMS.find(z=>z.id===id).s(E.all(S.P[w]),S.P[w]); o.n++; o.v+=v; if(!v) o.z++; } });
  // what a bird brought its owner, against how that player did next to the table's average
  for(const [w,c,s,j] of played){ const o=note(card,c), i=W.indexOf(w), q=E.all(S.P[w]).find(z=>z.i===j); o.n++; o.r+=T[i]-m; o.s[s]++; if(q) o.v+=C[c].pts+q.s+q.u+.25*C[c].eggs+(brought[j]||0); }
  for(const o of S.won||[]){ const k=note(goal,o.g), v=Object.values(o.n); k.n++; k.v+=v.reduce((a,b)=>a+b,0)/v.length; if(v.every(z=>!z)) k.z++; if(v.length>1&&v.every(z=>z===v[0])) k.r++; }
}
print('RESULT '+JSON.stringify({card,goal,aim,act,...out}));
