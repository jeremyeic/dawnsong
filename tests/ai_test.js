// The computer players: always a legal move, no peeking, the same answer every time, stronger level by level. Parts are chosen by run_ai.py.
let fails=0; const out={part:PART.part,games:0,moves:0,views:0,twice:0,later:0,tips:0,met:{},ms:{},cnt:{},worst:{}}, fail=(m,S) => { if(fails++<8) print('FAIL '+m+(S?' ['+S.gid0+' n'+S.n+' x'+S.x+' v'+S.v+' '+(S.ask&&S.ask.k)+']':'')); };
const dice=seed => { let r=seed>>>0; return n => { r=(Math.imul(r,1103515245)+12345)>>>0; return Math.floor(r/4294967296*n); }; };
const same=(a,b) => JSON.stringify(a)===JSON.stringify(b), sorted=a => a.slice().sort();
// ---- Written apart from AI.view on purpose: deal again everything a seat can't see. The view must come out the same, to the letter.
const TABLE=['n','x','v','season','phase','on','first','cur','show','tray','goals','won','lamp','trellis','todo','ask','over','nid','by'], SECRET=['gid','rng','deck','disc','under'], EITHER=['P','fx','gid0'];
function scramble(S,w,d){
  const Z=E.clone(S), seats=E.SEATS.slice(0,S.n).filter(o => o!==w), piles=[Z.deck,Z.disc,Z.under,...seats.map(o => Z.P[o].hand)], cards=[].concat(...piles);
  for(let i=cards.length-1;i>0;i--){ const j=d(i+1), t=cards[i]; cards[i]=cards[j]; cards[j]=t; }
  for(const p of piles) for(let i=0;i<p.length;i++) p[i]=cards.pop();
  const free=AIMS.filter(a => (!a.x||a.x&S.x)&&!S.P[w].aims.includes(a.id)).map(a => a.id); for(const o of seats) Z.P[o].aims=Z.P[o].aims.map(() => free.splice(d(free.length),1)[0]);
  Z.rng=d(2**31); Z.gid='other'; Z.fx=[{k:'draw',w:seats[0]||w,from:'d'}]; return Z;
}
function checkView(S,w,d){
  for(const k in S) if(![...TABLE,...SECRET,...EITHER].includes(k)) fail('a field of the state that nobody has sorted into open or hidden: '+k,S);
  const V=AI.view(S,w), before=JSON.stringify(S); out.views++;
  for(const k of TABLE) if(k in S&&!same(S[k],V[k])) fail('the view changes something everybody sees: '+k,S);
  for(const o of E.seatsOf(S)){ const p=S.P[o], q=V.P[o]; if(!same([p.food,p.beds,p.left,p.goal,p.hand.length,p.aims.length],[q.food,q.beds,q.left,q.goal,q.hand.length,q.aims.length])) fail('the view of a garden is wrong',S); }
  if(!same([S.P[w].hand,S.P[w].aims],[V.P[w].hand,V.P[w].aims])) fail('the view of the own hand is wrong',S);
  const heap=z => sorted([].concat(z.deck,z.disc,z.under,...E.seatsOf(z).map(o => z.P[o].hand))); if(!same(heap(S),heap(V))) fail('the view loses or adds cards',S);
  for(let i=0;i<2;i++) if(!same(AI.view(scramble(S,w,d),w),V)) fail('the view shows something hidden',S);
  if(S.cur===w&&!same(sorted(E.legal(S)),sorted(E.legal(V)))) fail('the view has other moves',S);
  if(JSON.stringify(S)!==before) fail('looking changed the state',S); return V;
}
// ---- The short game (x 32): reserves lie open, so only the deck, the discards, the cards beneath birds and the bird sides of the piles are
// hidden. A pile keeps showing its food, or it would be another position.
const SHORT_TABLE=[...TABLE,'round','last'], brief=S => (S.x&32)>0;
function scrambleShort(S,w,d){
  const Z=E.clone(S), cards=[...Z.deck,...Z.disc,...Z.under,...Z.pile.filter(Boolean)]; for(let i=cards.length-1;i>0;i--){ const j=d(i+1), t=cards[i]; cards[i]=cards[j]; cards[j]=t; }
  Z.pile=Z.tray.map(f => f?cards.splice(cards.findIndex(c => C[c].back===f),1)[0]:null); for(const p of [Z.deck,Z.disc,Z.under]) for(let i=0;i<p.length;i++) p[i]=cards.pop();
  if(cards.length||Z.pile.some((c,i) => c&&C[c].back!==Z.tray[i])) fail('the scrambled position is not a real one',S); Z.rng=d(2**31); Z.gid='other'; Z.fx=[{k:'draw',w,from:'d',c:Z.deck[0]}]; return Z;
}
function checkShort(S,w,d){
  for(const k in S) if(![...SHORT_TABLE,...SECRET,...EITHER,'pile'].includes(k)) fail('a field of the short state that nobody has sorted into open or hidden: '+k,S);
  const V=AI.view(S,w), before=JSON.stringify(S); out.views++; for(const k of [...SHORT_TABLE,'P']) if(k in S&&!same(S[k],V[k])) fail('the view changes something everybody sees: '+k,S);
  const heap=z => sorted([].concat(z.deck,z.disc,z.under,z.pile.filter(Boolean))); if(!same(heap(S),heap(V))||S.deck.length!==V.deck.length) fail('the view loses or adds cards',S); if(V.pile.some((c,i) => (c?C[c].back:null)!==V.tray[i])) fail('a pile shows another food in the view',S);
  for(let i=0;i<2;i++) if(!same(AI.view(scrambleShort(S,w,d),w),V)) fail('the view shows something hidden',S); if(S.cur===w&&!same(sorted(E.legal(S)),sorted(E.legal(V)))) fail('the view has other moves',S); if(JSON.stringify(S)!==before) fail('looking changed the state',S); return V;
}
const clock=(k,t) => { out.ms[k]=(out.ms[k]||0)+t; out.cnt[k]=(out.cnt[k]||0)+1; if(t>(out.worst[k]||0)) out.worst[k]=t; };
function play(gid,n,x,lv,each){
  let S=E.newGame({gid,n,x}); S.gid0=gid;
  while(S.phase!=='over'){ const w=S.cur, l=lv[E.SEATS.indexOf(w)], V=AI.view(S,w), t=preciseTime(); let c; try { c=AI.move(V,l,null); } catch(e){ fail('level '+l+' stumbled: '+e.message+' '+String(e.stack).split('\n').slice(0,3).map(z => z.split('@')[0]).join(' < '),S); return null; } clock(l+(S.ask.k==='keep'?' keep':S.ask.k==='turn'?' turn':' other'),preciseTime()-t);
    if(!E.legal(S).includes(c)) { fail('not a legal move at level '+l+': '+c,S); return null; }
    if(each) each(S,w,l,c); S=E.apply(S,c); S.gid0=gid; out.moves++; if(S.v>4000) { fail('the game never ends',S); return null; } }
  out.games++; return S;
}
const place=(S,w) => [S.first,...E.after(S,S.first)].indexOf(w);                      // the place in the turn order: who begins a short game is drawn by lot
const totals=S => E.seatsOf(S).map(w => E.score(S,w).total);
if(PART.part==='whole'){
  // every seat count and mix; every choice is checked for legality, some for peeking, for being the same twice, and in small slices
  const later=[]; let step=0;
  for(const [gid,n,x,lv] of PART.games){ const d=dice(E.seedOf(gid));
    play(gid,n,x,lv,(S,w,l,c) => { step++; out.met[S.ask.k+(S.ask.extra!=null?' extra':S.ask.brew?' brew':'')]=(out.met[S.ask.k+(S.ask.extra!=null?' extra':S.ask.brew?' brew':'')]||0)+1;
      if(step%PART.every&&S.ask.k!=='more'&&S.ask.k!=='move') return;
      const look=brief(S)?checkShort:checkView, mess=brief(S)?scrambleShort:scramble, V=look(S,w,d); for(const o of E.seatsOf(S)) if(o!==w&&step%3===0) look(S,o,d);
      if(AI.move(AI.view(mess(S,w,d),w),l,null)!==c) fail('other hidden cards, another move at level '+l,S);
      const kept=JSON.stringify(V); if(AI.move(V,l,null)!==c) fail('asked twice, two answers at level '+l,S); if(JSON.stringify(V)!==kept) fail('choosing changed the view',S); out.twice++;
      for(const ms of [1,5]){ const q=AI.move(V,l,ms); if(!E.legal(S).includes(q)) fail('not legal when hurried ('+ms+' ms): '+q,S); }
      if(AI.advice&&step%2===0){ const A=AI.advice(V); out.tips++; if(!A.length||A.length>3) fail('advice: '+A.length+' tips',S); for(const a of A){ if(!E.legal(S).includes(a.code)) fail('advice is not legal: '+a.code,S); if(!/^[A-Z].{8,110}[.!]$/.test(a.why)) fail('advice reads badly: '+a.why,S); } if(new Set(A.map(a => a.code)).size<A.length) fail('the same advice twice',S); (out.said=out.said||{})[S.ask.k]=A.map(a => a.code+' '+a.why); }
      if(later.length<30) later.push([V,l,c,S]); }); }
  let i=0; const next=() => { if(i>=later.length) return end(); const [V,l,c,S]=later[i++]; const off=i%7===0?AI.moveAsync(V,l,() => fail('called off, but it answered',S)):null; if(off) off(); AI.moveAsync(V,l,z => { out.later++; if(z!==c) fail('in small slices another move at level '+l+': '+z+' / '+c,S); next(); }); }; next();
}
if(PART.part==='match'){
  // seat i of game g gets level a in turn, all the others level b, on the same deals for every seating
  out.first=0; out.places=0; out.turns=[]; out.seat=Array(PART.seats).fill(0); out.pts={a:0,b:0}; out.na=0; out.nb=0;
  for(let g=PART.from;g<PART.from+PART.n;g++) for(let i=0;i<PART.seats;i++){ const lv=E.SEATS.slice(0,PART.seats).map((_,j) => j===i?PART.a:PART.b), S=play('m'+g.toString(36).padStart(4,'0'),PART.seats,PART.xs[g%PART.xs.length],lv); if(!S) continue;
    out.turns.push(S.P.A.left); for(const w of S.over.win) out.seat[place(S,w)]+=1/S.over.win.length; const t=totals(S); if(S.over.win.includes(E.SEATS[i])) out.first+=1/S.over.win.length; out.places+=1+t.filter(v => v>t[i]).length; t.forEach((v,j) => { if(j===i){ out.pts.a+=v; out.na++; } else { out.pts.b+=v; out.nb++; } }); }
  end();
}
if(PART.part==='score'){ out.pts=[]; out.parts={}; out.over=[]; out.turns=[]; out.seat=Array(PART.seats).fill(0); out.moved=0; out.dry=0; for(let g=PART.from;g<PART.from+PART.n;g++){ const S=play('s'+g.toString(36).padStart(4,'0'),PART.seats,PART.xs[g%PART.xs.length],Array(PART.seats).fill(PART.a)); if(!S) continue; out.turns.push(S.P.A.left); out.moved+=S.v; for(const w of S.over.win) out.seat[place(S,w)]+=1/S.over.win.length; if(brief(S)&&!E.seatsOf(S).some(w => S.P[w].beds[0].length===6)) out.dry++; for(const w of E.seatsOf(S)){ const s=E.score(S,w); out.pts.push(s.total); for(const k in s) out.parts[k]=(out.parts[k]||0)+s[k]; out.over.push(E.all(S.P[w]).length); } } end(); }
if(PART.part==='alone'){
  // one player: does every game end, and what does each goal reach by each season's end when it isn't one of the four on the table?
  out.pts=[]; out.idle={}; out.place=[0,0,0,0]; out.goalPts=0; let real=null; const N=GOALS.map(g => g.n);
  GOALS.forEach((g,i) => { g.n=(L,p) => { if(real) GOALS.forEach((z,j) => { if((!z.x||z.x&real.x)&&!real.goals.includes(z.id)) ((out.idle[z.id]=out.idle[z.id]||[[],[],[],[]])[real.season]).push(N[j](L,p)); }); return N[i](L,p); }; });
  for(let g=PART.from;g<PART.from+PART.n;g++){ let S=E.newGame({gid:'a'+PART.x+'z'+g,n:1,x:PART.x}); S.gid0=S.gid; try { while(S.phase!=='over'){ const c=AI.move(AI.view(S,'A'),PART.a,null); if(!E.legal(S).includes(c)) throw new Error('not legal: '+c); const was=S.season, left=S.P.A.left; if(left===1||S.todo.some(t => t.k==='tally')) real=S; const T=E.apply(S,c); real=null; T.gid0=S.gid0; S=T; out.moves++; if(S.v>1500) throw new Error('stalled'); } }
    catch(e){ real=null; fail('alone: '+e.message,S); continue; }
    if(S.won.length!==4||S.over.win.join()!=='A') fail('alone: not a proper end',S); const s=E.score(S,'A'); out.pts.push(s.total); out.goalPts+=s.goals; out.games++; S.won.forEach((w,i) => { const v=w.n.A, k=E.PLACE[i].indexOf(w.pts.A); out.place[v?k:3]++; ((out.by=out.by||{})[w.g+i]=out.by[w.g+i]||[0,0,0]); out.by[w.g+i][0]++; if(k===0&&v) out.by[w.g+i][1]++; out.by[w.g+i][2]=Math.max(out.by[w.g+i][2],v); if(w.pts.A!==E.alone(w.g,i,v)) fail('alone: wrong points',S); }); }
  end();
}
function end(){ out.fails=fails; print('RESULT '+JSON.stringify(out)); }
