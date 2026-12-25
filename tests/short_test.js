// The short game: whole random games with what must always hold, then each rule on a position built by hand.
let bad=0; const fail=(m,S)=>{ bad++; if(bad<16) print('FAIL '+m+(S?' ['+S.gid+' n'+S.n+' x'+S.x+' v'+S.v+' '+JSON.stringify(S.ask)+']':'')); }, ok=(c,m,S)=>{ if(!c) fail(m,S); };
const same=(a,b,m,S)=>ok(JSON.stringify(a)===JSON.stringify(b),m+': '+JSON.stringify(a)+' instead of '+JSON.stringify(b),S), F4=['s','b','g','f'];
let r=4321; const rnd=()=>{ r=(Math.imul(r,1103515245)+12345)>>>0; return r/4294967296; }, pick=L=>L[Math.floor(rnd()*L.length)];
// ---- the cards
same(SHORT_CARDS.length,108,'108 cards'); same(new Set(SHORT_CARDS.map(a=>a[1])).size,108,'every short card its own bird'); same(BACKS.length,108,'a food on every back'); same(SHORT_GOALS.length,18,'18 goals');
SHORT_CARDS.forEach((a,i)=>same(a[0],'pqr'[i/36|0]+(i%36).toString(36),'ids in order'));
const missing=SHORT_CARDS.filter(a=>!C[a[0]]); if(missing.length) print('NOTE no bird yet for '+missing.length+' short cards: '+missing.map(a=>a[1]).join(' '));
for(const a of missing) C[a[0]]={id:a[0],art:a[1],name:'?'+a[1],w:40,beds:'c',sh:'cup',cost:a[2].replace(/e/g,''),ec:a[2].split('e').length-1,pts:a[3],eggs:a[4],pow:a[5],x:32,short:1,back:BACKS[SHORT_CARDS.indexOf(a)]};
for(const a of SHORT_CARDS){ const c=C[a[0]]; ok(/^[sbgf*]{1,3}e?$/.test(a[2]),'cost of '+a[0]); ok(c.pts>=0&&c.pts<=9&&c.eggs>=1&&c.eggs<=6,'numbers of '+a[0]); ok(!c.pow||['visit','always'].includes(c.pow.on),'moment of '+a[0]); }
// ---- whole games
const count=S=>S.deck.length+S.disc.length+S.under.length+S.show.filter(Boolean).length+S.pile.filter(Boolean).length+S.todo.filter(t=>t.k==='place').length+E.seatsOf(S).reduce((t,w)=>t+S.P[w].hand.length+S.P[w].beds[0].length,0);
function check(S){
  if(S.phase!=='over'){ ok(S.ask&&S.cur===S.ask.w,'nobody is deciding',S); const L=E.legal(S); ok(L.length>0,'no move',S); same(new Set(L).size,L.length,'the same move twice',S); for(const c of L) if(!P.MOVE.test(c)) fail('a move the wire can’t carry: '+c,S); }
  const all=[].concat(S.deck,S.disc,S.under,S.show,S.pile,...E.seatsOf(S).map(w=>S.P[w].hand),...E.seatsOf(S).map(w=>S.P[w].beds[0].map(q=>q.c))).filter(Boolean); ok(count(S)===108,'cards: '+count(S),S); ok(new Set(all).size===all.length,'a card in two places',S);
  S.tray.forEach((f,i)=>ok(S.pile[i]?C[S.pile[i]].back===f:f===null,'a pile shows the wrong food',S)); let u=0;
  for(const w of E.seatsOf(S)){ const p=S.P[w]; for(const k in p.food) ok(p.food[k]>=0,'food below zero',S); ok(!p.food.n&&!p.food.h,'a food that isn’t in this game',S); ok(p.nest>=0,'nest below zero',S); ok(p.beds[0].length<=6&&!p.beds[1].length&&!p.beds[2].length,'the flock',S); for(const q of p.beds[0]){ u+=q.u; ok(q.e>=0&&q.e<=C[q.c].eggs,'eggs out of range',S); } }
  same(u,S.under.length,'flocked cards',S);
}
const seen={}, stat={};
for(const x of [32,96]) for(let n=1;n<=5;n++) for(let k=0;k<ROUNDS*8;k++){
  const gid=(x*100+n*1000+k).toString(36).padStart(5,'s'); let S=E.newGame({gid,n,x}); const codes=[]; check(S); same(S.goals.length,x&64?2:0,'goals',S);
  try{ while(S.phase!=='over'){ const L=E.legal(S), inv=L.filter(c=>c[0]==='i'); const c=inv.length&&rnd()<.8?pick(inv):pick(L); seen[S.ask.k]=(seen[S.ask.k]||0)+1; S=E.apply(S,c); codes.push(c); check(S); if(codes.length>1250) throw new Error('never ends'); } }catch(e){ fail(e.message,S); continue; }
  const T=E.seatsOf(S).map(w=>S.P[w].left); ok(new Set(T).size===1,'not the same number of turns: '+T,S); ok(E.seatsOf(S).some(w=>S.P[w].beds[0].length===6),'over without six birds',S);
  for(const w of E.seatsOf(S)){ const p=S.P[w], sc=E.score(S,w); same(sc.total,p.beds[0].reduce((t,q)=>t+C[q.c].pts+q.e+q.u,0)+p.nest+S.goals.reduce((t,g)=>t+GOALS.find(z=>z.id===g).n(p.beds[0],p),0),'score',S); }
  const best=Math.max(...E.seatsOf(S).map(w=>E.score(S,w).total)); ok(S.over.win.length&&S.over.win.every(w=>E.score(S,w).total===best),'the winner',S);
  let R=P.fresh({gid,n,x,moves:[]}); for(const c of codes) R=P.step(R,c); same(P.stateHash(R[R.length-1]),P.stateHash(S),'a replay came out different',S);
  const z=stat[n]=stat[n]||{g:0,m:0,t:0,l:0}; z.g++; z.m+=codes.length; z.t+=T[0]; z.l=Math.max(z.l,codes.length);
}
for(const k of ['keep','turn','take','lay','tray','tuck','welcome','draw','hunt','hand','unlay','yes']) ok(seen[k],'never asked: '+k);
print('decisions seen: '+JSON.stringify(seen)); for(const n in stat){ const z=stat[n]; print('  '+n+' seats, played at random: '+(z.t/z.g).toFixed(1)+' turns each, '+(z.m/z.g/n).toFixed(1)+' touches each, longest '+z.l+' moves'); }
// ---- positions by hand. make() gives A's turn with a chosen flock, reserve and shows
const id=art=>SHORT_CARDS.find(a=>C[a[0]].name===art)[0], by=f=>SHORT_CARDS.map(a=>a[0]).filter(f), power=(k,v)=>by(c=>{ const w=C[c].pow; return w&&(w.on==='always'?w.is[0]===k&&(v==null||w.is[1]===v):w.do[0][0]===k&&w.do.length===1&&(v==null||w.do[0][1]===v)); })[0], plain=by(c=>!C[c].pow);
function make(o){ let S=E.newGame({gid:'hand1',n:o.n||2,x:o.x||32}); while(S.ask.k==='keep') S=E.apply(S,E.legal(S)[0]); const p=S.P.A; p.beds[0]=(o.flock||[]).map((c,i)=>({c,i:900+i,e:0,s:0,u:0})); p.hand=[...(o.hand||[])]; Object.assign(p.food,{s:0,b:0,g:0,f:0},o.food||{}); p.nest=o.nest==null?1:o.nest; if(o.show) S.show=[...o.show]; if(o.foods) o.foods.forEach((f,i)=>{ const c=by(c=>C[c].back===f)[i+3]; S.tray[i]=f; S.pile[i]=c; }); return S; }
const go=(S,...cs)=>cs.reduce((s,c)=>E.apply(s,c),S), can=(S,c)=>E.legal(S).includes(c), me=S=>S.P.A, moves=S=>E.legal(S).filter(c=>c[0]==='i');
{ const S=E.newGame({gid:'deal1',n:3,x:32}), h=S.P.A.hand; same(h.length,6,'six cards'); same(E.legal(S).length,15,'two of six: fifteen ways'); const T=E.apply(S,'k030'); same(T.P.A.hand,h.slice(0,2),'the two kept'); const f={s:0,b:0,g:0,f:0,n:0,h:0}; h.slice(2).forEach(c=>f[C[c].back]++); same(T.P.A.food,f,'the other four are food'); same(T.P.A.nest,1,'an egg in the nest'); same(T.ask,{k:'keep',w:'B'},'the next one keeps'); same(S.show.length,4,'four birds on show'); same(S.tray.length,4,'four foods on show'); }
{ // two cards, any mix; foods are replaced at once, birds when the turn is over
  let S=make({foods:['s','g','b','f']}); const c=S.show[2]; let T=E.apply(S,'d2'); same(T.ask.k,'take','a second card'); ok(T.show[2]===null&&!can(T,'d2'),'a bird place stays empty for now'); same(me(T).hand,[c],'the bird is in the reserve'); const U=E.apply(T,'p1'); same(me(U).food.g,1,'the food too'); ok(U.show[2]&&U.pile[1],'both filled again'); same(U.cur,'B','the next player'); const W=E.apply(S,'p1'); ok(W.pile[1]!==S.pile[1]&&W.tray[1],'a new food at once'); }
{ // eggs: up to three, each on a different bird with room
  const S=make({flock:plain.slice(0,4)}); let T=E.apply(S,'e00'); ok(!can(T,'e00')&&can(T,'e01')&&can(T,'n'),'not twice on one bird'); T=go(T,'e01','e02'); same(T.cur,'B','three and no more'); same(me(T).beds[0].map(q=>q.e),[1,1,1,0],'one each'); same(E.apply(go(S,'e00'),'n').cur,'B','fewer is allowed');
  const L=make({flock:[power('lay'),...plain.slice(0,4)]}); T=go(L,'e00','e01','e02'); same(T.cur,'A','a fourth egg with its helper'); same(E.apply(T,'e03').cur,'B','and then the turn is over'); }
{ // paying: the food itself, any two others, an egg from a bird or the nest
  const c=by(c=>C[c].cost==='g'&&!C[c].ec&&C[c].pow&&C[c].pow.on==='visit')[0], pay=S=>moves(S).map(c=>E.openPay(c.slice(4))).sort();
  same(pay(make({hand:[c],food:{g:1}})),['001000'],'its own food'); same(pay(make({hand:[c],food:{s:1,b:1}})),['110000'],'any two others'); same(pay(make({hand:[c],food:{f:2}})),['000200'],'two alike'); same(pay(make({hand:[c],food:{f:1}})),[],'one other isn’t enough');
  same(pay(make({hand:[c],food:{s:1},flock:[power('any','s')]})),['100000'],'a helper lets seeds pay for anything'); const d=by(c=>C[c].cost.length===2&&!C[c].ec&&!C[c].cost.includes('*')&&C[c].cost[0]===C[c].cost[1])[0]; same(pay(make({hand:[d],food:{[C[d].cost[0]]:1},flock:[power('less')]})).length,1,'one food less with its helper');
  const e=by(c=>C[c].ec===1&&!C[c].cost.includes('*')&&C[c].pow&&C[c].pow.on==='visit')[0], f={}; [...C[e].cost].forEach(k=>f[k]=(f[k]||0)+1); same(moves(make({hand:[e],food:f,nest:0})),[],'no egg, no bird'); let S=make({hand:[e],food:f,flock:[plain[0]],nest:1}); S.P.A.beds[0][0].e=1; S=E.apply(S,moves(S)[0]); same(S.ask.k,'unlay','asks for the egg'); same(E.legal(S),['e00','e10'],'from a bird or the nest'); same(me(E.apply(S,'e10')).nest,0,'taken from the nest'); same(moves(make({hand:[e],food:f,nest:0,flock:[power('eggless')]})).length,1,'its helper spares the egg'); }
{ // the flock wakes left to right, the new bird too, each turn
  const t=power('take','g'), h=power('hunt'); let S=make({flock:[t],hand:[id('Robin')],food:{g:1},foods:['g','g','g','g']}); if(t===id('Robin')) S.P.A.beds[0]=[]; const n=me(S).beds[0].length; S=E.apply(S,moves(S)[0]); const woke=[]; let T=S; while(T.cur==='A'&&T.ask.k!=='turn'){ woke.push(me(T).beds[0].findIndex(q=>q.i===T.ask.i)); T=E.apply(T,E.legal(T)[0]); } same(woke,n?[0,1]:[0],'left to right, the newest last'); }
{ // hunters look at the birds on show, strictly smaller than their number, and add their helper's reach
  const h=power('hunt'), cm=C[h].pow.do[0][1], S=make({flock:[h],show:by(c=>C[c].w<cm&&c!==h).slice(0,1).concat(by(c=>C[c].w>=cm).slice(0,3)),foods:['s','s','s','s']}); let T=go(S,'p0','p1'); same(T.ask.k,'hunt','hunts'); same(E.legal(T),['d0','n'],'only smaller ones'); T=E.apply(T,'d0'); same(me(T).beds[0][0].u,1,'one card beneath it'); ok(T.show[0],'filled when the turn is over'); }
{ // a power that looks for grubs takes anything with its helper
  const t=by(c=>C[c].pow&&C[c].pow.on==='visit'&&C[c].pow.do[0][0]==='take'&&C[c].pow.do[0][1]==='g')[0], o={foods:['s','s','s','s']}; same(go(make({...o,flock:[t]}),'p0','p1').cur,'B','no grub, nothing to take'); same(go(make({...o,flock:[t,power('wild','g')]}),'p0','p1').ask.k,'tray','anything will do'); }
{ // giving first: skipping it loses the rest
  const g=by(c=>C[c].pow&&C[c].pow.on==='visit'&&C[c].pow.do[0][0]==='swarm'&&C[c].pow.do[0][1]==='hand'&&C[c].pow.do[1][0]==='egg'&&C[c].pow.do[1][1]==='me')[0], S=make({flock:[g],hand:[plain[0]],foods:['s','s','s','s']}), T=go(S,'p0','p1'); same(T.ask.k,'hand','a card from the reserve'); const Y=E.apply(T,'h'+plain[0]), N=E.apply(T,'n'); same([me(Y).beds[0][0].u,me(Y).beds[0][0].e],[1,1],'the card, then the egg'); same([me(N).beds[0][0].u,me(N).beds[0][0].e],[0,0],'no card, no egg'); }
{ // the sixth bird: the round is finished, everybody has had the same number of turns
  const last=by(c=>!C[c].pow&&C[c].cost.length===2&&!C[c].ec)[0], food={}; [...C[last].cost].forEach(k=>food[k]=(food[k]||0)+1); let S=make({n:3,flock:plain.filter(c=>c!==last).slice(0,5),hand:[last],food}); S=E.apply(S,moves(S)[0]); same(S.last,'A','A has six'); same(S.phase,'turn','not over yet'); const idle=(S)=>{ const w=S.cur; while(S.phase!=='over'&&S.cur===w) S=E.apply(S,E.legal(S).find(c=>c[0]==='p')||E.legal(S).find(c=>c==='n')||E.legal(S)[0]); return S; }; S=idle(S); same(S.phase,'turn','B had a turn, C hasn’t'); S=idle(S); same(S.phase,'over','over after C'); same(E.seatsOf(S).map(w=>S.P[w].left),[1,1,1],'one turn each'); }
{ // goals: an egg counts for each goal its bird fits. Ties: most cards left
  const c=by(c=>C[c].sh==='hollow'&&C[c].cost.includes('b')&&C[c].pow)[0], S=make({x:96,flock:[c]}); S.goals=['A','E']; me(S).beds[0][0].e=2; const sc=E.score(S,'A'); same([sc.eggs,sc.goals],[3,4],'two eggs, two goals'); }
print(bad?bad+' FAILED':'all passed');
