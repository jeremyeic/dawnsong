// Random whole games at every seat count and every mix of expansions, checking what must always hold.
let bad=0, moves=0, games=0, longest=0, most=0; const sum={}, seen={};
const fail=(m,S)=>{ bad++; if(bad<12) print('FAIL '+m+' ['+S.gid+' n'+S.n+' x'+S.x+' v'+S.v+']'); };
function check(S,cards){
  if(S.phase!=='over'){ if(!S.ask||S.cur!==S.ask.w) fail('nobody is deciding',S); if(!E.legal(S).length) fail('no move for '+(S.ask&&S.ask.k),S); }
  let n=S.deck.length+S.disc.length+S.under.length+S.show.filter(Boolean).length+S.todo.filter(t=>t.k==='place').length, tucked=0;
  for(const w of E.seatsOf(S)){ const p=S.P[w]; n+=p.hand.length+E.all(p).length;
    for(const k in p.food) if(p.food[k]<0) fail('food below zero',S);
    for(const b of p.beds) if(b.length>E.ROOM) fail('a bed too full',S);
    for(const q of E.all(p)){ tucked+=q.u; if(q.e<0||q.e>C[q.c].eggs) fail('eggs out of range on '+q.c,S); } }
  if(n!==cards) fail('cards: '+n+' of '+cards,S); if(tucked!==S.under.length) fail('swarms do not add up',S);
}
const total=S=>S.deck.length+S.show.length+E.seatsOf(S).length*5;
let r=12345; const pick=L=>{ r=(Math.imul(r,1103515245)+12345)>>>0; return L[Math.floor(r/4294967296*L.length)]; };
for(let x=0;x<16;x++) for(let n=1;n<=E.maxSeats(x);n++) for(let k=0;k<ROUNDS;k++){
  const gid=(x*1000+n*100+k).toString(36).padStart(5,'q'); let S=E.newGame({gid,n,x}); const cards=total(S), codes=[];
  try { while(S.phase!=='over'){ const L=E.legal(S), inv=L.filter(c=>c[0]==='i'), c=inv.length&&pick([0,1,1])?pick(inv):pick(L.filter(c=>c[0]!=='i')); seen[S.ask.k]=(seen[S.ask.k]||0)+1; S=E.apply(S,c); codes.push(c); check(S,cards); if(codes.length>3000) throw new Error('too long'); } }
  catch(e){ fail(e.message,S); continue; }
  games++; moves+=codes.length; longest=Math.max(longest,codes.length); most=Math.max(most,...codes.map(c=>c.length));
  const sc=E.seatsOf(S).map(w=>E.score(S,w).total); (sum[n]=sum[n]||[]).push(...sc);
  if(k===0){ let T=E.newGame({gid,n,x}); for(const c of codes) T=E.apply(T,c); if(JSON.stringify(T)!==JSON.stringify(S)) fail('a replay came out different',S); }
}
if(longest>1200) fail('a game too long for two-digit move numbers',{gid:'',n:0,x:0,v:longest});
print(games+' games, '+moves+' moves, longest '+longest+' moves, longest code '+most);
print('decisions seen: '+JSON.stringify(seen));
for(const n in sum) print('  '+n+' seats: average random score '+(sum[n].reduce((a,b)=>a+b,0)/sum[n].length).toFixed(1)+', best '+Math.max(...sum[n]));
print(bad?bad+' FAILED':'all passed');
