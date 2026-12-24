// ===== AI: the computer players. Needs cards.js and engine.js. =====
// It knows only what its own seat may know (AI.view) and learns what a move does by asking the engine (E.apply), so there is no
// second copy of the rules. A turn is judged where it ends, by a judge of positions (JUDGE, fitted to games it played against itself).
// Work is counted in moves tried, not in milliseconds, so every device works out the same move from the same view.
const AI = (() => {
const names = ['Bryony','Rowan','Tansy','Alder','Sorrel','Linnet','Fenn'];
const levels = [
  {name:'Stroller', line:'Out for the morning air. Plays simply and enjoys the birds.'},
  {name:'Birdwatcher', line:'Thinks each turn through before making it.'},
  {name:'Warden', line:'Knows the valley well and plans several turns ahead.'},
];
const {FOODS, X, TURNS, POWER, all} = E, BED = ['c','m','s'];
const seeded = seed => { let s=seed|0; return () => { s=(s+0x6D2B79F5)|0; let t=Math.imul(s^(s>>>15),s|1); t^=t+Math.imul(t^(t>>>7),t|61); return ((t^(t>>>14))>>>0)/4294967296; }; };
const mix = (rand,a) => { for(let i=a.length-1;i>0;i--){ const j=Math.floor(rand()*(i+1)); [a[i],a[j]]=[a[j],a[i]]; } return a; };

// ---- What a seat may know. Everything on the table is copied; everything face down is pooled, sorted (so its real order leaves
// no trace) and dealt again with a seed made from the public part. The discard pile and the flocked cards count as face down,
// because some of them were never shown. New state fields must be named here, or tests/ai_test.js complains.
const OPEN = ['n','x','v','season','phase','on','first','cur','show','tray','goals','won','lamp','trellis','todo','ask','over','nid','by'], CLOSED = ['gid','rng','deck','disc','under','fx','P'];
function deal(V,w,rand){
  const others=E.seatsOf(V).filter(o => o!==w), pool=[...V.deck,...V.disc,...V.under]; for(const o of others) pool.push(...V.P[o].hand);
  mix(rand,pool.sort()); const take=n => pool.splice(0,n), aims=AIMS.filter(g => (!g.x||g.x&V.x)&&!V.P[w].aims.includes(g.id)).map(g => g.id); mix(rand,aims);
  for(const o of others){ V.P[o].hand=take(V.P[o].hand.length); V.P[o].aims=aims.splice(0,V.P[o].aims.length); }
  V.disc=take(V.disc.length); V.under=take(V.under.length); V.deck=pool; V.rng=Math.floor(rand()*4294967296)|0; return V;
}
function view(S,w){
  const V={}; for(const k of OPEN) if(k in S) V[k]=E.clone(S[k]===undefined?null:S[k]);
  V.P={}; for(const o of E.seatsOf(S)){ const p=S.P[o]; V.P[o]={hand:o===w?p.hand.slice():p.hand.map(() => ''),aims:o===w?p.aims.slice():p.aims.map(() => ''),food:E.clone(p.food),beds:E.clone(p.beds),left:p.left,goal:p.goal}; }
  const seed=E.seedOf(JSON.stringify([w,S.deck.length,S.disc.length,(S.under||[]).length,V]));
  for(const o of E.seatsOf(S)) if(o!==w) V.P[o].hand=S.P[o].hand.slice();       // only as part of the pool that is dealt again
  V.gid=''; V.deck=S.deck.slice(); V.disc=S.disc.slice(); V.under=(S.under||[]).slice(); V.fx=[]; V.seat=w; return deal(V,w,seeded(seed));
}
// A lighter copy for thinking with: only the part of the deck that could be reached.
function thin(V,w,rand){ const T=deal(E.clone(V),w,rand); T.under=[]; T.won=[]; if(T.deck.length>40){ T.deck=T.deck.slice(0,40); T.disc=[]; } return T; }

// ---- What a card is worth, roughly. Everything comes from the card data, so new cards need nothing here.
const turnsLeft = (S,p) => { let t=p.left; for(let s=S.season+1;s<4;s++) t+=TURNS[s]; return t; };
const vFood = T => T<1?0:T<4?.25+.1*T:.7, vCard = T => T<2?0:T<8?.08*T:.65, vEgg = T => T<1?1:1.05;
const CATCH = {}; const caught = cm => CATCH[cm]||(CATCH[cm]=CARDS.filter(a => a[3]<cm).length/CARDS.length);
const SHOWN = {s:.72,g:.72,b:.5,f:.5,n:.5};                    // how often a die shows it when a visit is over
// one effect in the hands of its owner: points now or later, counted by what they turn into
function worth(d,T,q){
  const [k,u,n]=d;
  switch(k){
    case 'food': return (u==='*'?1.15:1)*(n||1)*vFood(T);
    case 'tray': return Math.max(...[...u].map(f => SHOWN[f]||.5))*vFood(T);
    case 'egg': return (u==='me'?q?Math.min(n,E.room(q)):n*.6:u==='any'?n:n*.8)*vEgg(T);
    case 'draw': return u*vCard(T);
    case 'store': return 1;
    case 'swarm': return u==='deck'?1:1-vCard(T)*.6;
    case 'hunt': return caught(u);
    case 'trade': return .35*vFood(T);
    case 'pay': return -vFood(T);
    case 'all': return worth(u,T,null)*.6;
    case 'again': return .9;
    case 'invite': return T>2?1.5:.5;
    case 'move': return T>3?.3:0;
  }
  return .3;
}
const song = (c,T,q) => { const pw=C[c].pow; if(!pw) return 0; let v=0; for(const d of pw.do) v+=worth(d,T,q); return pw.opt?Math.max(0,v):v; };
const VISITS = [.24,.36,.22];                                   // how a habitat's share of the coming turns tends to fall
function byTurns(c,b,T,q,S){                                    // what a bird's power should bring until the end
  const pw=C[c].pow; if(!pw) return 0; const v=song(c,T,q);
  if(pw.on==='visit') return v*T*VISITS[b]*.9;
  if(pw.on==='season') return v*(4-S.season);
  if(pw.on==='last') return v;
  if(pw.on==='watch') return S.n<2?0:v*T*Math.min(.8,.3*(S.n-1));
  return 0;                                                    // arrive: over and done with
}
// How far a player's food is from a card's cost: 0 when it can be paid.
function lacking(food,cost){ let miss=0, any=0, spare=food.h; const u={s:food.s,b:food.b,g:food.g,f:food.f,n:food.n}; for(const a of cost){ if(a==='*') any++; else if(u[a]) u[a]--; else miss++; } for(const f of FOODS) spare+=u[f]; const need=any+miss*2-Math.min(miss,food.h); return need>spare?need-spare:0; }
// What inviting this card would add, in its best habitat, with the price of its food taken off.
function promise(S,p,c,T){
  const k=C[c]; let best=-9; const tail=k.pts+.35*Math.min(k.eggs,T/3)-k.cost.length*vFood(T)*.8, arrive=k.pow&&k.pow.on==='arrive'?song(c,T,null):0;
  for(let b=0;b<3;b++) if(k.beds.includes(BED[b])&&p.beds[b].length<E.ROOM){ const v=tail+arrive+byTurns(c,b,T,null,S)-E.EGGCOST[p.beds[b].length]*.8; if(v>best) best=v; }
  return best;
}

// ---- The judge: how many more points this garden should make by the end. Features of a position times weights that change with
// the turns left. KNOTS are the turns at which weights are written down; between them they run straight.
const KNOTS = [0,1,3,6,10,15,20,26], FEATS = ['one','food2','food5','food','kinds','honey','hand3','hand7','best','second','third','ready','canopy','meadow','shore','songC','songM','songS','room4','room12','eggs3','eggs','watch','season','last','goalNow','goalLead','goalNext','aims','vine','leaves','lamp','birds'];
/*@@JUDGE@@*/
const JUDGE = [[-.14,-1.29,-2.44,2.49,11.36,15.64,28.33,25.51],
  [.06,-.19,-.3,-.03,.39,.27,.72,2.27],
  [-.03,.22,.2,.47,.08,.14,.69,-.04],
  [-.02,-.12,-.09,.07,.29,.88,1.11,1.01],
  [.04,.06,.16,-.12,.31,.46,.01,.34],
  [.03,-.1,.21,-.08,.48,1.18,1.28,-.11],
  [0,.31,.79,1.14,.65,.88,.41,3.13],
  [-.01,-.13,-.2,0,.31,1.03,1.39,.99],
  [.32,.33,.66,.38,.23,.15,.21,.12],
  [.1,.1,.22,.27,.49,.2,.18,.1],
  [-.02,-.02,.17,.31,.33,.15,.27,-.06],
  [.11,.11,-.03,-.24,-.36,.03,.15,1.38],
  [-.01,-.09,.11,.06,.56,1.03,3.7,5.99],
  [.06,.51,.72,1.17,1.94,1.57,2.3,14.21],
  [.08,-.03,-.01,.22,.95,1.67,4.54,6.95],
  [0,.11,.16,.64,1.23,1.98,3.08,3.07],
  [-.03,.4,.82,1.65,2.31,2.93,2.74,2.25],
  [-.03,.03,.01,.41,.93,1.59,1.82,5.62],
  [.22,.42,.35,-.01,.43,.49,.41,1.62],
  [.04,.26,.31,.43,.29,.13,.28,.17],
  [-.11,-.05,.33,.66,.72,.75,1.06,.92],
  [-.01,0,-.03,-.07,-.14,.01,.1,.23],
  [.05,.1,.22,.58,1.19,1.89,3.01,4.95],
  [.88,.87,.95,.89,.93,.95,1.06,.54],
  [.8,.78,.73,.71,.67,.71,.89,.06],
  [.9,.81,.56,.77,.61,.76,.64,0],
  [.11,.17,.41,.14,.4,.25,.55,.82],
  [-.02,-.05,-.1,1.37,1.25,1.21,1.3,1.88],
  [0,-.01,-.04,-.09,-.13,-.2,-.25,-.22],
  [.01,0,.01,-.15,-.39,-.46,.29,4.24],
  [-.01,.06,.15,.51,1.17,1.43,2.03,2.9],
  [-.01,.18,.39,.48,.69,.93,1.27,2.52],
  [0,-.01,.45,.93,.64,2.87,1.66,-4.35]];
/*@@END@@*/
const NF = FEATS.length, F = new Float64Array(NF);
const others = (S,w) => E.seatsOf(S).filter(o => o!==w), goalOf = id => GOALS.find(g => g.id===id);
function rivals(S,w){ const L=others(S,w); return S.goals.map((id,s) => s<S.season?null:L.map(o => goalOf(id).n(all(S.P[o]),S.P[o]))); }   // the others' standing in each goal still to come
function features(S,w,R,T){
  const p=S.P[w], L=all(p), fd=p.food, f=F; f.fill(0); f[0]=1;
  const n=fd.s+fd.b+fd.g+fd.f+fd.n; f[1]=Math.min(n,2); f[2]=Math.min(n,5); f[3]=Math.min(n,12); f[4]=(fd.s>0)+(fd.b>0)+(fd.g>0)+(fd.f>0)+(fd.n>0); f[5]=fd.h;
  const h=p.hand.length; f[6]=Math.min(h,3); f[7]=Math.min(h,8);
  if(T>0){ let a=-1, b=-1, c=-1, d=0; for(const id of p.hand){ const short=lacking(fd,C[id].cost), v=Math.max(0,promise(S,p,id,T)-short*1.1); if(!short) d++; if(v>a){ c=b; b=a; a=v; } else if(v>b){ c=b; b=v; } else if(v>c) c=v; } f[8]=Math.max(0,a); f[9]=Math.max(0,b); f[10]=Math.max(0,c); f[11]=Math.min(d,3); }
  let rm=0, eg=0;
  for(let b=0;b<3;b++){ const bed=p.beds[b]; f[12+b]=POWER[b][bed.length]; for(let j=0;j<bed.length;j++){ const q=bed[j], pw=C[q.c].pow; rm+=E.room(q); eg+=q.e; if(!pw) continue; const v=song(q.c,T,q); if(pw.on==='visit'){ f[15+b]+=v; if(S.lamp===b&&j===bed.length-1) f[31]+=v; } else if(pw.on==='watch') f[22]+=v*Math.min(3,S.n-1); else if(pw.on==='season') f[23]+=v*(4-S.season); else if(pw.on==='last') f[24]+=v; } }
  f[18]=Math.min(rm,4); f[19]=Math.min(rm,12); f[20]=Math.min(eg,3); f[21]=eg;
  for(let s=S.season;s<4;s++){ if(!R[s]) continue; const v=goalOf(S.goals[s]).n(L,p); let up=0, top=0; for(const o of R[s]){ if(o>v) up++; if(o>top) top=o; } const pl=E.PLACE[s]; if(S.n<2){ const id=S.goals[s], g=E.target(id,s); if(s===S.season){ f[25]=E.alone(id,s,v); f[26]=Math.max(-3,Math.min(3,v-g)); } else f[27]+=Math.max(-2,Math.min(2,(v-g)*.5))*pl[0]/6; }
    else if(s===S.season){ f[25]=v&&up<3?pl[up]:0; f[26]=Math.max(-3,Math.min(3,v-top)); } else f[27]+=Math.max(-2,Math.min(2,(v-top)*.5))*pl[0]/6; }
  const sc=E.score(S,w); f[28]=sc.aims; f[29]=sc.trellis; if(S.trellis){ let k=0; const TR=S.trellis; for(let i=0;i<TR.leaf.length;i++) if(!TR.leaf[i].w&&E.near(TR,i).some(j => TR.leaf[j].w===w)) k++; f[30]=Math.min(k,6); }
  f[32]=L.length; return sc.total;
}
const table = J => { const o=[]; for(let i=0;i<NF;i++){ o.push(Float64Array.from({length:27},(_,T) => { let k=0; while(k<KNOTS.length-2&&T>KNOTS[k+1]) k++; const t=(T-KNOTS[k])/(KNOTS[k+1]-KNOTS[k]); return J[i][k]*(1-t)+J[i][k+1]*t; })); } return o; };
// Until it has been fitted: weights by feel, good enough to start learning from.
const FEEL = (() => { const at=(...v) => v, z=at(0,0,0,0,0,0,0,0), J=FEATS.map(() => z.slice()), set=(k,...v) => { J[FEATS.indexOf(k)]=v; };
  set('one',0,3,9,18,30,45,58,72); set('food2',0,.3,.5,.6,.6,.6,.6,.6); set('food5',0,.1,.2,.3,.3,.3,.3,.3); set('food',0,0,.05,.1,.1,.1,.1,.1); set('kinds',0,0,.05,.1,.15,.2,.2,.2); set('honey',0,.3,.6,.9,.9,.9,.9,.9);
  set('hand3',0,0,.1,.3,.4,.5,.5,.5); set('hand7',0,0,0,.1,.1,.1,.1,.1); set('best',0,.3,.4,.4,.4,.4,.4,.4); set('second',0,0,.1,.2,.25,.25,.25,.25); set('third',0,0,0,.1,.1,.1,.1,.1); set('ready',0,.5,.5,.5,.5,.5,.5,.5);
  set('canopy',0,0,.2,.5,.9,1.4,1.9,2.4); set('meadow',0,.7,1.6,2.6,3.6,4.6,5.6,6.5); set('shore',0,0,.1,.4,.8,1.3,1.8,2.3);
  set('songC',0,.1,.4,.9,1.8,3,4,5); set('songM',0,.4,1.1,2,3.3,5,6.5,8); set('songS',0,.1,.4,.9,1.8,3,4,5);
  set('room4',0,.3,.4,.4,.4,.4,.4,.4); set('room12',0,.05,.1,.15,.2,.2,.2,.2); set('eggs3',0,0,.1,.3,.4,.5,.5,.5); set('watch',0,.1,.4,.9,1.6,2.5,3.4,4.5); set('season',0,1,1,1,1,1,1,1); set('last',1,1,1,1,1,1,1,1);
  set('goalNow',0,.7,.7,.7,.7,.6,.5,.4); set('goalLead',0,.2,.2,.2,.2,.2,.2,.2); set('goalNext',0,.5,.5,.5,.5,.5,.5,.5); set('aims',0,0,.05,.1,.2,.4,.5,.6); set('vine',0,0,0,.05,.1,.1,.1,.1); set('leaves',0,.1,.2,.3,.4,.4,.4,.4); set('lamp',0,0,.1,.3,.5,.5,.5,.5);
  return J; })();
let W = table(JUDGE||FEEL);
const lift = (S,o) => { const p=S.P[o]; return .4*(p.food.s+p.food.b+p.food.g+p.food.f+p.food.n)+.45*p.hand.length+E.eggsOf(p); };   // a rival's share of birds that give to everyone
function judge(S,w,R,base){
  const p=S.P[w], T=Math.min(26,S.phase==='over'?0:turnsLeft(S,p)); let v=features(S,w,R,T); if(S.phase!=='over') for(let i=0;i<NF;i++) v+=F[i]*W[i][T];
  if(base){ let o=0; const L=others(S,w); for(const k of L) o+=lift(S,k); v-=(o-base.lift)*.5/L.length; } return v;
}
const context = (S,w) => { const L=others(S,w); return {R:rivals(S,w),base:L.length?{lift:L.reduce((t,o) => t+lift(S,o),0)}:null}; };

// ---- Quick choices: how a choice inside a turn would go, without trying it out. Used for everything imagined.
function wants(S,p,T){                                          // how useful one more of each food is, from the cards in hand
  const o={s:.2,b:.2,g:.22,f:.2,n:.16}; let L=[]; for(const c of p.hand){ const k=C[c]; if(!k.beds.length) continue; L.push([promise(S,p,c,T)-lacking(p.food,k.cost)*.9,c]); } L.sort((a,b) => b[0]-a[0]||(a[1]<b[1]?-1:1));
  const have={...p.food}; let k=1; for(const [v,c] of L.slice(0,3)){ if(v<0) break; for(const a of C[c].cost){ if(a==='*') for(const f of FOODS) o[f]+=.08*k; else if(have[a]>0) have[a]--; else o[a]+=k; } k*=.45; }
  for(const f of FOODS) if(!p.food[f]) o[f]+=.12; return o;
}
const firstBest = (L,val) => { let b=L[0], m=-Infinity; for(const c of L){ const v=val(c); if(v>m){ m=v; b=c; } } return b; };
function payOf(S,p,L){                                          // the cheapest way to pay among codes for one card in one habitat
  if(L.length<2) return L[0]; const id=L[0].slice(1,3), o={s:0,b:0,g:0,f:0,n:0}; for(const c of p.hand) if(c!==id) for(const a of C[c].cost) if(o[a]!=null) o[a]+=.12;
  return firstBest(L,c => { const y=E.openPay(c.slice(4)); let t=0; for(let i=0;i<5;i++) t-=(+y[i])*(1+o[FOODS[i]]+(p.food[FOODS[i]]===+y[i]?.15:0)); return t-(+y[5])*1.6; });
}
function invites(S,p,L){ const by={}; for(const c of L) if(c[0]==='i') (by[c.slice(0,4)]=by[c.slice(0,4)]||[]).push(c); return Object.keys(by).sort().map(k => payOf(S,p,by[k])); }
const goalEggs = (S,p,b) => { const g=S.goals[S.season], z=goalOf(g); if(!p.beds[b].length) return 0; const q=p.beds[b][0], a=z.n(all(p),p); q.e+=1; const d=z.n(all(p),p)-a; q.e-=1; return d; };
function quick(S){
  const a=S.ask, L=E.legal(S); if(L.length<2) return L[0]; const p=S.P[a.w], T=turnsLeft(S,p);
  switch(a.k){
    case 'keep': return 'k000';
    case 'turn': case 'more': { const I=invites(S,p,L), v=c => promise(S,p,c.slice(1,3),T); const b=I.length?firstBest(I,v):null; if(a.k==='more') return b&&v(b)>1?b:'n'; if(b&&v(b)>3) return b; return T>4&&p.hand.length<2?'b2':T>3&&FOODS.reduce((t,f) => t+p.food[f],0)<2?'b0':'b1'; }
    case 'tray': case 'food': { const o=wants(S,p,T); return firstBest(L,c => c==='r'?-1:o[c[1]]-(c[2]?.05:0)); }
    case 'give': { const o=wants(S,p,T); return firstBest(L,c => p.food[c[1]]*.5-o[c[1]]); }
    case 'lay': return firstBest(L,c => { const q=p.beds[+c[1]][+c[2]], k=C[q.c]; return E.room(q)*.1+goalEggs(S,p,+c[1])-(k.pow&&k.pow.do.some(d => d[0]==='egg'&&d[1]==='me')?.6:0)-(q.e?0:S.goals[S.season]==='9'?.8:0)+(q.e===2?.2:0); });
    case 'unlay': return firstBest(L,c => { const q=p.beds[+c[1]][+c[2]], k=C[q.c]; return -E.room(q)*.1-goalEggs(S,p,+c[1])+(k.pow&&k.pow.do.some(d => d[0]==='egg'&&d[1]==='me')?.6:0)-(q.e===3?.3:0); });
    case 'draw': { const val=c => promise(S,p,c,T)-lacking(p.food,C[c].cost)*.5; let m=-Infinity, b='dd'; for(const c of L) if(c!=='dd'){ const v=val(S.show[+c[1]]); if(v>m){ m=v; b=c; } } let n=0, t=0; for(let i=0;i<S.deck.length&&n<8;i++){ t+=val(S.deck[i]); n++; } return n&&t/n>m?'dd':b; }
    case 'toss': case 'hand': return firstBest(L,c => -promise(S,p,c.slice(1),T)+lacking(p.food,C[c.slice(1)].cost)*.4);
    case 'again': return firstBest(L,c => { const q=p.beds[+c[1]][+c[2]]; return song(q.c,T,q); });
    case 'move': return firstBest(L,c => W[12+ +c[1]][T]*(POWER[+c[1]][p.beds[+c[1]].length+1]-POWER[+c[1]][p.beds[+c[1]].length]));
    case 'climb': { const o=wants(S,p,T); return firstBest(L,c => { if(c==='n') return -.5; const i=parseInt(c.slice(1),36), q=S.trellis.leaf[i]; q.w=a.w; const n=E.longest(S,a.w); q.w=null; return n+(o[q.g]!=null?o[q.g]*vFood(T):q.g==='e'?1:q.g==='d'?vCard(T):0); }); }
    case 'yes': {
      if(a.brew){ const o=wants(S,p,T); return o.n+o.b<.6&&T>1?'y':'n'; }
      if(a.extra===0) return p.hand.length>4&&T>1?'y':'n';
      if(a.extra===1) return FOODS.reduce((t,f) => t+p.food[f],0)>(T<3?0:T<8?3:5)?'y':'n';
      if(a.extra===2) return T>6&&p.hand.length<2&&E.eggsOf(p)>3?'y':'n';
      let v=0; const [q]=[all(p).find(z => z.i===a.i)]; for(const t of a.L||[]) v+=t.d?worth(t.d,T,q||null):0; return v>.05?'y':'n';
    }
  }
  return L[0];
}

// ---- Choosing what to keep: 504 ways, so cards, foods and the aim are weighed by hand and only the best few are tried out.
function aimWorth(V,p,id,kept,rand){                            // an aim over a few made-up gardens of about eleven birds that include the kept ones
  const aim=AIMS.find(g => g.id===id), pool=V.deck; let t=0;
  for(let k=0;k<8;k++){ const beds=[[],[],[]], put=c => { const o=[0,1,2].filter(b => C[c].beds.includes(BED[b])&&beds[b].length<E.ROOM).sort((a,b) => beds[a].length-beds[b].length); if(!o.length) return; const pw=C[c].pow, does=n => pw?pw.do.some(d => d[0]===n||d[0]==='all'&&d[1][0]===n):false; beds[o[0]].push({c,i:0,e:Math.min(C[c].eggs,k%2?2:3),s:does('store')?1:0,u:does('swarm')||does('hunt')?1:0}); };
    kept.forEach(put); for(let j=kept.length;j<11&&pool.length;j++) put(pool[Math.floor(rand()*pool.length)]); t+=aim.s([].concat(...beds),{...p,beds,hand:[]}); }
  return t/8;
}
function keeps(V){                                              // the ways worth a thought, best first
  const p=V.P[V.ask.w], T=26, rand=seeded(V.rng^77), H=p.hand, foods=FOODS.filter(f => p.food[f]>0), out=[], bits=m => { let n=0; for(;m;m&=m-1) n++; return n; };
  const val=H.map(c => promise(V,p,c,T)), goal=H.map(c => V.goals.reduce((t,g) => { const b=[0,1,2].map(b => { const beds=[[],[],[]], q={c,i:0,e:1,s:0,u:0}; if(!C[c].beds.includes(BED[b])) return 0; beds[b]=[q]; return Math.min(1,goalOf(g).n([q],{...p,beds})); }); return t+Math.max(...b)*.35; },0));
  for(let m=0;m<32;m++){ if(m>>H.length) continue; const n=bits(m), kept=H.filter((_,i) => m>>i&1);
    for(let f=0;f<32;f++){ if(bits(f)!==n) continue; const food={...p.food}; let ok=true; FOODS.forEach((k,i) => { if(f>>i&1){ if(!food[k]) ok=false; food[k]--; } }); if(!ok) continue;
      const L=kept.map(c => { const i=H.indexOf(c); return val[i]+goal[i]-lacking(food,C[c].cost)*1.1; }).sort((a,b) => b-a); let v=0; L.forEach((z,i) => { v+=z*[1,.8,.55,.35,.2][i]; });
      for(const k of FOODS) v+=food[k]*.9; out.push([v,m,f]); } }
  out.sort((a,b) => b[0]-a[0]||a[1]-b[1]||a[2]-b[2]); const best=out.slice(0,6);
  return best.map(([v,m,f]) => { const kept=H.filter((_,i) => m>>i&1), a=p.aims.map(id => aimWorth(V,p,id,kept,rand)); return 'k'+m.toString(36)+f.toString(36)+(a.length>1&&a[1]>a[0]?1:0); });
}

// ---- Looking ahead. Other seats sit still in what is imagined: their turns are passed over, but their gardens count in the goals.
const finish = (S,job) => { for(let k=0;S.phase!=='over'&&S.ask.k!=='turn'&&k<90;k++){ S=E.apply(S,quick(S)); job.n++; } return S; };
function mine(S,w){ if(S.phase==='over'||!S.P[w].left) return false; if(S.ask.w!==w){ S.on=S.cur=w; S.ask={k:'turn',w}; all(S.P[w]).forEach(q => { delete q.z; }); } return true; }
function openers(S,w,most){                                     // the turns worth trying: the three visits and the most promising birds
  const p=S.P[w], T=turnsLeft(S,p); let I=invites(S,p,E.legal(S)); if(I.length>most){ const v={}; for(const c of I) v[c]=promise(S,p,c.slice(1,3),T); I=I.sort((a,b) => v[b]-v[a]||(a<b?-1:1)).slice(0,most); } return ['b0','b1','b2',...I];
}
function* onward(S,w,cx,job,deep){                              // the best this seat could still do in `deep` more turns, by the judge
  if(!deep||!mine(S,w)) return judge(S,w,cx.R,cx.base);
  let m=-Infinity, to=null; for(const c of openers(S,w,5)){ const N=finish(E.apply(S,c),job); job.n++; const v=judge(N,w,cx.R,cx.base); if(v>m){ m=v; to=N; } yield; }
  return deep>1?yield* onward(to,w,cx,job,deep-1):m;
}
const PLAN = [null,{first:1,deep:0,limit:0},{first:2,deep:1,keep:4,limit:1500,small:700,clear:1.5}];
// Every option once or twice to the end of the turn, then the best few further, over several guesses at what is hidden.
function* think(V,level){
  const w=V.ask.w, L=E.legal(V); if(L.length<2) return [{c:L[0],v:0}];
  const p=V.P[w], pl=PLAN[level], job={n:0}, rand=seeded(V.rng^0x3c6ef372), k=V.ask.k, cx=context(V,w), at=k==='keep';
  const O=at?keeps(V):k==='turn'?openers(V,w,level>1?12:8):k==='more'?['n',...invites(V,p,L)]:L.filter(c => c!=='r'||L.length<3);
  let A=O.map(c => ({c,t:0,n:0})), rest=[]; const by=(a,b) => b.t/b.n-a.t/a.n||(a.c<b.c?-1:1), first=k==='draw'?pl.first*4:pl.first;
  for(let r=0;r<first;r++){ const T=thin(V,w,rand); for(const a of A){ a.t+=yield* onward(finish(E.apply(T,a.c),job),w,cx,job,at?1:0); a.n++; job.n++; yield A; } }
  A.sort(by); if(!pl.deep) return A.map(a => ({c:a.c,v:a.t/a.n}));
  const near=A.filter(a => a.t/a.n>A[0].t/A[0].n-6).slice(0,pl.keep+1); rest=A.filter(a => !near.includes(a)); A=near; for(const a of A){ a.t=0; a.n=0; }
  const most=['turn','keep','more','draw'].includes(k)?pl.limit:pl.small;                      // small choices get less thought
  while(A.length>1&&job.n<most){ if(A[0].n>1&&A[0].t/A[0].n-A[1].t/A[1].n>pl.clear) break; const T=thin(V,w,rand); for(const a of A){ a.t+=yield* onward(finish(E.apply(T,a.c),job),w,cx,job,at?2:pl.deep); a.n++; job.n++; yield A; } A.sort(by); if(A[0].n>1&&A.length>2) rest.unshift(A.pop()); }
  return [...A,...rest].map(a => ({c:a.c,v:a.n?a.t/a.n:-1e9}));
}
// Level 0: does what looks nice. A bird when there is one to invite, otherwise whatever is running short.
function stroll(V){
  const a=V.ask, w=a.w, p=V.P[w], T=turnsLeft(V,p), rand=seeded(V.rng^99);
  if(a.k==='keep') return keeps(V)[0];
  if(a.k==='turn'){ const I=invites(V,p,E.legal(V)), v=c => C[c.slice(1,3)].pts+rand()*3; if(I.length&&rand()<.85) return firstBest(I,v); const n=FOODS.reduce((t,f) => t+p.food[f],0); if(T>2&&p.hand.length<2) return 'b2'; if(T>2&&n<3) return 'b0'; return rand()<.7?'b1':rand()<.5?'b0':'b2'; }
  return quick(V);
}
// With a time limit it stops at the last round in which every option had its try, so it never goes by half a comparison.
function run(V,level,budgetMs){
  const g=think(V,level), end=budgetMs?Date.now()+budgetMs:0; let r, full=null, part=null; const rank=L => L.map(a => ({c:a.c,v:a.t/a.n})).sort((a,b) => b.v-a.v||(a.c<b.c?-1:1));
  for(;;){ r=g.next(); if(r.done) return r.value; if(!end) continue; const L=Array.isArray(r.value)?r.value.filter(a => a.n):[]; if(L.length){ if(L.length===r.value.length) full=rank(L); else if(!full) part=rank(L); if(Date.now()>end) return full||part; } }
}
const move = (V,level,budgetMs) => { if(!V.ask) return null; const L=E.legal(V); return L.length<2?L[0]:level?run(V,level,budgetMs)[0].c:stroll(V); };
// The same answer as move(view, level, null), a few milliseconds at a time. Returns a function that calls it off.
function moveAsync(V,level,onDone){
  let off=false; const L=V.ask?E.legal(V):[], say=c => setTimeout(() => { if(!off) onDone(c); },0); if(L.length<2||!level){ say(move(V,level,null)||null); return () => { off=true; }; }
  const g=think(V,level); const go=() => { if(off) return; const t=Date.now(); let r; try{ do r=g.next(); while(!r.done&&Date.now()-t<7); }catch(e){ console.warn('computer player',e); off=true; return onDone(null); } if(r.done) onDone(r.value[0].c); else setTimeout(go,0); }; setTimeout(go,0); return () => { off=true; };
}
// ---- Advice: up to three good moves, each with the reason in a sentence. It only suggests.
const FOOD = {s:'seed',b:'berry',g:'grub',f:'fish',n:'nectar',h:'honey'}, many = (n,w) => n+' '+w+(n===1?'':'s'), place = b => E.BEDS[b], the = c => 'the '+C[c].name;
const short = (p,c) => { const have={...p.food}, o=[]; for(const a of C[c].cost) if(a!=='*'){ if(have[a]>0) have[a]--; else o.push(a); } return o; };
function because(V,c){
  const a=V.ask, p=V.P[a.w], T=turnsLeft(V,p), k=c[0], next=p.hand.slice().sort((x,y) => promise(V,p,y,T)-lacking(p.food,C[y].cost)*.9-promise(V,p,x,T)+lacking(p.food,C[x].cost)*.9||(x<y?-1:1)), needs=f => next.slice(0,3).find(z => short(p,z).includes(f));
  if(a.k==='keep'){ const m=parseInt(c[1],36), n=p.hand.filter((_,i) => m>>i&1).length; const L=p.hand.filter((_,i) => m>>i&1).map(the), off=p.hand.filter((_,i) => !(m>>i&1)).map(the), and=l => l.length<2?l.join(''):l.slice(0,-1).join(', ')+' and '+l[l.length-1]; return !n?'Keep all your food and draw new birds: these are hard to pay for.':n<4?`Keep ${and(L)}, and ${many(5-n,'food')} to pay with.`:off.length?`Keep all but ${and(off)}, and look for food first.`:'Keep every bird: they’re good ones, and food can be found.'; }
  if(k==='i'){ const id=c.slice(1,3), b=+c[3], z=C[id], pw=z.pow, g=goalOf(V.goals[V.season]), q={c:id,i:0,e:0,s:0,u:0}, beds=p.beds.map((L,i) => i===b?[...L,q]:L), helps=g.n([].concat(...beds),{...p,beds})>g.n(all(p),p);
    const what=!pw?`and room for ${many(z.eggs,'egg')}`:pw.on==='visit'?(T>1?`and it sings on every visit to your ${place(b)}`:'and that counts at once'):pw.on==='arrive'?'and it brings something as it arrives':pw.on==='watch'?'and it sings on other players’ turns':pw.on==='season'?'and it sings as every season ends':'and it sings at the very end';
    return `Invite ${the(id)} to the ${place(b)}: ${z.pts?many(z.pts,'point'):'no points'}, ${helps?'and it helps with this season’s goal':what}.`; }
  if(a.k==='turn'){ const n=POWER[+c[1]][p.beds[+c[1]].length]; if(c==='b0'){ const z=next.find(z => lacking(p.food,C[z].cost)>0); return z?`Take ${many(n,'food')}: you can’t pay for ${the(z)} yet.`:`Take ${many(n,'food')}, so you can pay for more birds.`; }
    if(c==='b1') return T<7?`Lay up to ${many(n,'egg')}: every egg is a sure point.`:`Lay up to ${many(n,'egg')}: points now, and they pay for later places.`; return p.hand.length<3?`Draw ${many(n,'card')}: you have few birds in your hand.`:`Draw ${many(n,'card')} and look for a better bird.`; }
  if(a.k==='tray'||a.k==='food'){ if(c==='r') return 'Roll the dice again: something you need may turn up.'; const f=c[1], z=needs(f); return z?`Take the ${FOOD[f]}: ${the(z)} still needs it.`:p.food[f]?`Take the ${FOOD[f]}: a spare one can stand in for something else.`:`Take the ${FOOD[f]}: you have none.`; }
  if(a.k==='give') return `Give ${c[1]==='n'?'':'a '}${FOOD[c[1]]}: you can spare it.`;
  if(k==='e'){ const q=p.beds[+c[1]][+c[2]], n=C[q.c].name; if(a.k==='lay') return goalEggs(V,p,+c[1])>0?`Lay on ${the(q.c)}: it helps with this season’s goal.`:`Lay on ${the(q.c)}: its nest has room for ${E.room(q)} more.`; if(a.k==='unlay') return `Take an egg from ${the(q.c)}: you can spare it there.`; return `Wake ${the(q.c)} again: its song is worth hearing twice.`; }
  if(k==='d'){ if(c==='dd') return 'Draw from the deck: there may be a better bird in it.'; const z=V.show[+c[1]], l=lacking(p.food,C[z].cost); return `Take ${the(z)}: ${many(C[z].pts,'point')}, ${l?'and it fits well in your garden':'and you can pay for it already'}.`; }
  if(k==='h') return `${a.k==='hand'?'Use':'Give up'} ${the(c.slice(1))}: you can do without that card.`;
  if(k==='m') return `Move to the ${place(+c[1])}: that habitat gains more from one more bird.`;
  if(k==='t'){ const q=V.trellis.leaf[parseInt(c.slice(1),36)], n=E.near(V.trellis,parseInt(c.slice(1),36)).filter(j => V.trellis.leaf[j].w===a.w).length; return `Climb to the leaf ${q.g==='e'?'with an egg to lay':q.g==='d'?'with a card to draw':q.g?'with '+(q.g==='n'?'nectar':'a '+FOOD[q.g]):'without a gift'}${n?': it touches your own leaves':': a good place to start from'}.`; }
  if(a.k==='climb') return 'Stay down this time: none of these leaves is worth it.'; if(a.k==='more') return 'Stop here, and save your food for a better bird.';
  if(a.brew) return c==='y'?'Brew the honey: one jar pays for any food.':'Keep the nectar and the berry: you’ll need them as they are.';
  if(a.extra!=null) return c==='n'?'Don’t trade: what you’d give is worth more to you.':['Trade a card for one more food: you have cards to spare.','Trade a food for one more egg, which is a point.','Trade an egg for one more card: new birds are worth more now.'][a.extra];
  const pw=C[a.c].pow; return c==='y'?`Let ${the(a.c)} sing: it brings more than it costs.`:`Let ${the(a.c)} rest: it would cost more than it brings.`;
}
function advice(V){
  if(!V.ask||V.ask.w!==V.seat) return []; const L=run(V,2), out=[], seen={}; for(const {c,v} of L){ if(out.length===3||out.length&&(v<L[0].v-4||V.ask.k==='yes')) break; const same=c[0]==='i'?c.slice(0,3):c[0]==='f'||c[0]==='k'?c.slice(0,2):c; if(seen[same]) continue; seen[same]=1; out.push({code:c,why:because(V,c)}); } return out;
}
return {names,levels,view,move,moveAsync,advice,_:{rivals,deal,thin,seeded,features,judge,context,quick,promise,invites,turnsLeft,wants,table,think,run,openers,keeps,finish,mine,onward,PLAN,FEATS,KNOTS,FEEL,F,setW:J => { W=table(J); }}};
})();
