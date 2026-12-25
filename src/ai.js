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
const brief = S => (S.x&32)>0;                                // the short game has a mind of its own, B below
function view(S,w){
  if(brief(S)) return B.view(S,w);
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
  const g=brief(V)?B.think(V,level):think(V,level), end=budgetMs?Date.now()+budgetMs:0; let r, full=null, part=null; const rank=L => L.map(a => ({c:a.c,v:a.t/a.n})).sort((a,b) => b.v-a.v||(a.c<b.c?-1:1));
  for(;;){ r=g.next(); if(r.done) return r.value; if(!end) continue; const L=Array.isArray(r.value)?r.value.filter(a => a.n):[]; if(L.length){ if(L.length===r.value.length) full=rank(L); else if(!full) part=rank(L); if(Date.now()>end) return full||part; } }
}
const move = (V,level,budgetMs) => { if(!V.ask) return null; const L=E.legal(V); return L.length<2?L[0]:level?run(V,level,budgetMs)[0].c:brief(V)?B.stroll(V):stroll(V); };
// The same answer as move(view, level, null), a few milliseconds at a time. Returns a function that calls it off.
function moveAsync(V,level,onDone){
  let off=false; const L=V.ask?E.legal(V):[], say=c => setTimeout(() => { if(!off) onDone(c); },0); if(L.length<2||!level){ say(move(V,level,null)||null); return () => { off=true; }; }
  const g=brief(V)?B.think(V,level):think(V,level); const go=() => { if(off) return; const t=Date.now(); let r; try{ do r=g.next(); while(!r.done&&Date.now()-t<7); }catch(e){ console.warn('computer player',e); off=true; return onDone(null); } if(r.done) onDone(r.value[0].c); else setTimeout(go,0); }; setTimeout(go,0); return () => { off=true; };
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
  if(!V.ask||V.ask.w!==V.seat) return []; const L=run(V,2), out=[], seen={}; for(const {c,v} of L){ if(out.length===3||out.length&&(v<L[0].v-4||V.ask.k==='yes')) break; const same=brief(V)&&c[0]==='p'?'p'+V.tray[+c[1]]:c[0]==='i'?c.slice(0,3):c[0]==='f'||c[0]==='k'?c.slice(0,2):c; if(seen[same]) continue; seen[same]=1; out.push({code:c,why:brief(V)?B.because(V,c):because(V,c)}); } return out;
}
// ===== The short game (x & 32). Its own mind, because everything there turns on one race: the round in which somebody has six birds
// is the last. Nothing below is used by the long game. Needs short.js, but only once a short game is played. =====
const B = (() => {
const F4=['s','b','g','f'], SIX=6, others=(S,w) => E.seatsOf(S).filter(o => o!==w), tot=p => p.food.s+p.food.b+p.food.g+p.food.f;
const line = S => [S.first,...E.after(S,S.first)];                   // the seats in the order of a round: who begins is drawn by lot
// ---- What a seat may know: everything on the table, the reserves too. The deck, the discards, the cards beneath birds and the bird sides
// of the foods on show are pooled, sorted and dealt again. A pile must still show its food, so it gets a card with that food on its back.
const OPEN=['n','x','v','season','phase','on','first','cur','show','tray','goals','won','lamp','todo','ask','over','nid','by','round','last'];
function deal(V,rand){
  const pool=mix(rand,[...V.deck,...V.disc,...V.under,...V.pile.filter(Boolean)].sort()), nd=V.disc.length, nu=V.under.length;
  V.pile=V.tray.map(f => { if(!f) return null; const i=pool.findIndex(c => C[c].back===f); return i<0?null:pool.splice(i,1)[0]; });
  V.disc=pool.splice(0,nd); V.under=pool.splice(0,nu); V.deck=pool; V.rng=Math.floor(rand()*4294967296)|0; return V;
}
function view(S,w){
  const V={}; for(const k of OPEN) if(k in S) V[k]=E.clone(S[k]===undefined?null:S[k]);
  V.P={}; for(const o of E.seatsOf(S)){ const p=S.P[o]; V.P[o]={hand:p.hand.slice(),aims:[],food:E.clone(p.food),beds:E.clone(p.beds),left:p.left,goal:p.goal,nest:p.nest}; }
  const seed=E.seedOf(JSON.stringify([w,S.deck.length,S.disc.length,S.under.length,V]));
  V.gid=''; V.fx=[]; V.seat=w; V.deck=S.deck.slice(); V.disc=S.disc.slice(); V.under=S.under.slice(); V.pile=S.pile.slice(); return deal(V,seeded(seed));
}
function thin(V,rand){ const T=deal(E.clone(V),rand); T.under=[]; T.won=[]; if(T.deck.length>24){ T.deck.length=24; T.disc=[]; } return T; }

// ---- What things are worth, roughly, in points. T is how many turns this seat still has, the coming one included.
const vFood = T => T<=1?.05:Math.min(1,.3*T-.1), vBird = T => T<=1?.02:Math.min(1.1,.25*T-.1), vEgg = 1;
const SEEN = {1:.68,2:.94,3:.99,4:1}, sees = u => u==='*'?1:SEEN[u.length];      // how often a food is on show
const size = {}; const smaller = cm => size[cm]||(size[cm]=1-Math.pow(1-SHORT_CARDS.filter(a => C[a[0]]&&C[a[0]].w<cm).length/SHORT_CARDS.length,4)*.98);
const fits = (n,c) => n==='any'||C[c].sh===n||C[c].sh==='any';
// The helpers in a flock, added up once for each position: this is asked very often.
let aidP=null, aidK=-1, aidA=null; const aid = p => { const L=p.beds[0]; if(p===aidP&&L.length===aidK) return aidA; const o={wild:'',any:'',less:0,eggless:0,take:0,lay:0,egged:0,welcome:0,wing:0}; for(const q of L){ const w=C[q.c].pow; if(w&&w.on==='always'){ const [k,v]=w.is; if(typeof v==='number') o[k]+=v; else o[k]+=v; } } aidP=p; aidK=L.length; return aidA=o; };
const facts={}, know = id => { let z=facts[id]; if(!z){ const c=C[id].cost; z=facts[id]={n:c.length,any:0,s:0,b:0,g:0,f:0}; for(const a of c) if(a==='*') z.any++; else z[a]++; } return z; };
const nestEggs = p => { let t=p.nest; for(const q of p.beds[0]) t+=q.e; return t; };
const points = (S,w) => { const p=S.P[w]; let t=p.nest; for(const q of p.beds[0]) t+=C[q.c].pts+q.e+q.u; for(const id of S.goals) t+=GOAL(id).n(p.beds[0],p); return t; };
const nets = (S,c) => { let t=0; for(const id of S.goals) if(GOAL(id).fits(C[c],{u:0,e:1},1,[0,1,2])) t++; return t; }, seen={}, GOAL = id => seen[id]||(seen[id]=GOALS.find(g => g.id===id));
const fitGoals = (S,p,j) => { let t=0; const L=p.beds[0], q=L[j]; for(const id of S.goals) if(GOAL(id).fits(C[q.c],q,j,L)) t++; return t; };   // points an egg on this bird brings on top
// How many cards are missing before this seat can pay for a bird: 0 when it can.
function lacking(p,id,food){
  const k=know(id), u=food||p.food, h=aid(p); let miss=0, any=k.any, spare=0, wild=0;
  for(const f of F4){ const d=u[f]-k[f]; if(d<0) miss-=d; else { spare+=d; if(h.any.includes(f)) wild+=d; } }
  if(h.less) for(let i=Math.min(h.less,k.n-1);i>0;i--) if(miss) miss--; else if(any) any--; else break;
  if(wild&&miss){ const w=Math.min(wild,miss); miss-=w; spare-=w; }
  let r=any+miss*2-spare; if(r<0) r=0; const e=C[id].ec; if(e){ const d=Math.max(0,e-h.eggless)-nestEggs(p); if(d>0) r+=d*.7; } return r;
}
// What one song of this bird brings, in points, with T turns to go.
function song(p,id,T,k){
  const w=C[id].pow; if(!w||w.on!=='visit') return 0; let v=0; const n=Math.min(SIX,k);
  for(const [a,u,m] of w.do) v+=a==='take'?sees(u)*vFood(T):a==='flock'?sees(u):a==='bird'?vBird(T)*1.1:a==='hunt'?smaller(u+aid(p).wing):a==='egg'?(u==='me'?Math.min(1,C[id].eggs/Math.max(1,T)):u==='any'?.85:.7):a==='eggs'?.7+.25*n:a==='gift'?vFood(T)*.95:a==='draw'?vBird(T)*.8:a==='swarm'?(u==='deck'?1:1-vFood(T)*.55):a==='pay'?(u==='e'?-1:-vFood(T)*.9):a==='all'?(u==='gift'?vFood(T)*.45:u==='draw'?vBird(T)*.4:.45):0;
  return Math.max(0,v);
}
function always(p,id,T,k){                                       // what a bird that helps all the time saves or brings, in all
  const w=C[id].pow; if(!w||w.on!=='always') return 0; const more=Math.max(0,Math.min(SIX-k-1,T-1)), [a]=w.is;
  return a==='wild'?.12*T:a==='any'?.35*more:a==='less'?.75*more:a==='take'?.42*T*vFood(T):a==='lay'?.4*T:a==='egged'?.8*more:a==='welcome'?.8*more:a==='wing'?.1*T:a==='eggless'?.3*more:0;
}
// What inviting this bird now would bring by the end, its price taken off.
function promise(S,p,id,T){ const c=C[id], k=p.beds[0].length; if(T<1) return 0; const room=Math.min(c.eggs,T)*.28*Math.min(1,T/3); return c.pts+song(p,id,T,k+1)*T+always(p,id,T,k)+room*(1+.8*nets(S,id))+(c.ec?-c.ec*.9:0)-c.cost.length*vFood(T)*.75+(aid(p).egged?1:0); }

// ---- The race. to6: the fewest turns in which a seat could have six birds. clock: how many turns each seat has left.
function to6(p){
  const need=SIX-p.beds[0].length; if(need<=0) return 0; let inc=0; for(const q of p.beds[0]){ const w=C[q.c].pow; if(w&&w.on==='visit') for(const [a,u] of w.do) inc+=a==='take'?sees(u)*.8:a==='bird'||a==='gift'||a==='draw'?.8:a==='all'&&u!=='nest'?.8:a==='pay'&&u!=='e'?-.5:0; }
  const L=p.hand.map(id => C[id].cost.length+C[id].ec*.4).sort((a,b) => a-b).slice(0,need); let cost=0; for(const c of L) cost+=c; const gone=need-L.length, lack=Math.max(0,cost+gone*1.6-tot(p)*.9)+gone; return need+Math.max(0,lack-inc*need)/(2+inc);
}
// What tells how long a game will still go on: the round, how far everybody is from six birds, and whether whoever is close is also ahead.
const NC=12, PI=new Float64Array(NC);
function pace(S){
  const L=line(S), i=S.phase==='turn'?L.indexOf(S.cur):0, sc=L.map(w => points(S,w)), a=L.map((w,j) => to6(S.P[w])+(j<i?1:0)), f=PI, n=L.length; let top=0; for(let j=1;j<n;j++) if(sc[j]>sc[top]||sc[j]===sc[top]&&a[j]<a[top]) top=j;
  let sec=-99, lo=99, sum=0, near=99, mb=0; for(let j=0;j<n;j++){ if(j!==top&&sc[j]>sec) sec=sc[j]; lo=Math.min(lo,a[j]); sum+=a[j]; if(sc[j]>=sc[top]-3) near=Math.min(near,a[j]); mb=Math.max(mb,S.P[L[j]].beds[0].length); }
  f[0]=S.round/12; f[1]=a[top]/8; f[2]=lo/8; f[3]=sum/n/8; f[4]=n>1?Math.min(20,sc[top]-sec)/10:0; f[5]=S.P[L[top]].beds[0].length/6; f[6]=mb/6; f[7]=n/5; f[8]=(S.deck.length+S.disc.length)/100; f[9]=i/n; f[10]=near/8; f[11]=S.goals.length?1:0; return f;
}
/*@@PACE@@*/
const PACE = {"h":8,"a":[-0.572,0.131,-0.819,-0.236,-0.055,-0.169,-0.461,1.207,2.254,-0.059,0.731,-0.061,-1.891,0.526,-0.208,0.012,-0.112,-0.271,-0.443,-0.206,-1.592,-0.36,1.157,0.003,-0.784,-0.047,-1.123,-1.045,0.045,0.431,0.698,-0.447,1.4,0.291,-0.516,0.229,-0.283,-0.232,0.528,0.263,0.069,0.318,0.15,-1.102,2.063,-0.133,-0.18,0.172,0.215,0.798,0.485,1.31,-0.068,0.146,-0.278,0.299,1.551,0.309,0.565,-0.021,-1.085,0.319,-0.197,-0.79,-0.006,-0.005,-0.079,1.042,-1.41,-0.089,0.052,-0.326,0.756,-0.009,-2.305,0.131,-0.04,0.393,0.023,-0.456,0.406,0.367,-0.739,-0.011,-1.559,0.004,0.298,0.02,-0.187,-0.362,0.348,-3.292,1.36,-0.101,0.106,0.195],"b":[-1.861,2.264,1.335,-0.89,-1.054,1.698,1.186,1.022],"c":[1.001,-1.609,-0.851,0.939,1.326,-0.869,-1.152,0.882],"d":5.08};
/*@@END@@*/
let gait=PACE, wasS=null, wasT=null;
const bend = (q,f,N) => { const {h,a,b,c}=q; let y=q.d; for(let j=0;j<h;j++){ let z=b[j]; const o=j*N; for(let i=0;i<N;i++) z+=a[o+i]*f[i]; if(z>0) y+=c[j]*z; } return y; };      // a net: one layer of bends between what it sees and its answer
function clock(S){                                               // the turns each seat has left, the coming one included
  if(S===wasS) return wasT; const L=line(S), i=S.phase==='turn'?L.indexOf(S.cur):0, o={};
  if(S.phase==='over') for(const w of L) o[w]=0; else if(S.last) L.forEach((w,j) => { o[w]=j>=i?1:0; });
  else { const f=pace(S), h=Math.min(14,gait?bend(gait,f,NC):f[10]*8); L.forEach((w,j) => { o[w]=Math.max(j<i?.3:1,h-(j<i?1:0)); }); }
  wasS=S; wasT=o; return o;
}

// ---- The judge: how many more points a seat will make, by a small net fitted to games it played against itself.
const NI=37, IN=new Float64Array(NI);
const wide = (w,u) => u!=='*'&&F4.some(x => u.includes(x)&&w.includes(x));     // a helper lets this power take any food
function look(S,w,T,mates,lead){                                      // what the net sees of one seat
  const p=S.P[w], L=p.beds[0], f=IN, k=L.length, fd=p.food, t=T[w]; f.fill(0); let food=0, tuck=0, hand=0, bird=0, pay=0, rm=0, r1=0, r2=0, eme=0, eany=0, ell=0, gr=0, ge=0, looks=0, gl=0;
  const h=aid(p), wing=h.wing, w4=h.wild;
  for(let j=0;j<k;j++){ const q=L[j], c=C[q.c], r=c.eggs-q.e, g=S.goals.length?fitGoals(S,p,j):0; rm+=r; if(r>0) r1++; if(r>1) r2++; gr+=g*Math.min(r,3); ge+=g*q.e;
    if(!c.pow||c.pow.on!=='visit') continue;
    for(const [a,u] of c.pow.do) if(a==='take'){ const s=w4&&wide(w4,u)?1:sees(u); food+=s; looks++; } else if(a==='flock') tuck+=w4&&wide(w4,u)?1:sees(u);
      else if(a==='bird') bird++; else if(a==='hunt') tuck+=smaller(u+wing); else if(a==='egg'){ if(u==='me') eme+=Math.min(r,t); else if(u==='left'||u==='right'){ const z=L[u==='left'?j-1:j+1]; if(z) eany+=Math.min(1,(C[z.c].eggs-z.e)/Math.max(1,t)); else if(u==='right'&&k<SIX) eany+=.4; } else eany+=L.some(z => z.e<C[z.c].eggs&&fits(u,z.c))?1:.2; }
      else if(a==='eggs'){ for(const z of L) if(z.e<C[z.c].eggs&&fits(u,z.c)) ell+=Math.min(1,(C[z.c].eggs-z.e)/Math.max(1,t)); } else if(a==='gift') food++; else if(a==='draw') bird+=.8; else if(a==='swarm'){ if(u==='deck') tuck++; else hand++; } else if(a==='pay') pay++; }
  const more=SIX-k, n=tot(p); let b1=0, b2=0, b3=0, rd=0, soon=6;
  if(t>0&&more) for(const id of p.hand){ const s=lacking(p,id); if(!s) rd++; if(s<soon) soon=s; const v=Math.max(0,promise(S,p,id,Math.max(1,t-s/2))-s*.8); if(v>b1){ b3=b2; b2=b1; b1=v; } else if(v>b2){ b3=b2; b2=v; } else if(v>b3) b3=v; }
  f[0]=t/8; f[1]=k/6; f[2]=rm/12; f[3]=r1/6; f[4]=r2/6; f[5]=nestEggs(p)/8; f[6]=n/8; f[7]=((fd.s>0)+(fd.b>0)+(fd.g>0)+(fd.f>0))/4; f[8]=p.hand.length/5;
  f[9]=(food+mates.gift)/4; f[10]=(bird+mates.draw)/2; f[11]=tuck/4; f[12]=(tuck+mates.nest)*t/20; f[13]=hand/3; f[14]=Math.min(rm,eme+(eany+ell)*t)/8; f[15]=(eany+ell)/4; f[16]=pay/2;
  f[17]=h.less*more/5; f[18]=(h.any.length+h.eggless)*more/5; f[19]=(h.egged+h.welcome)*more/5; f[20]=h.take; f[21]=h.lay; f[22]=mates.nest;
  f[23]=b1/10; f[24]=b2/10; f[25]=b3/10; f[26]=Math.min(rd,3)/3; f[27]=to6(p)/8; f[28]=S.n/5; f[29]=S.goals.length?1:0; f[30]=gr/8; f[31]=S.last?1:0; f[32]=t<=1?1:0; f[33]=Math.min(hand*t,n+p.hand.length)/8; f[34]=S.round/12; f[35]=Math.max(-20,Math.min(20,lead))/20; f[36]=soon/6;
  return f;
}
/*@@NET@@*/
const NET = {"h":24,"a":[-0.294,-2.453,-1.228,-2.773,-3.049,0.864,-2.13,-0.348,-0.29,0.296,0.241,2.856,3.431,-3.1,0.579,4.73,-0.494,-0.18,0,0,0,-0.326,0.069,-1.259,0.228,0.899,-0.581,1.242,-0.542,0.71,0.658,0.403,-0.751,1.447,-2.055,-0.815,-0.642,0.656,-2.375,1.816,-3.028,-3.423,0.858,-0.898,0.031,-0.043,1.804,0.123,-4.498,0.146,-0.688,0.581,3.271,-6.239,2.592,-2.625,-2.779,0.818,-2.65,0.558,0.221,0.327,0.5,-0.286,0.227,-0.335,1.819,1.343,-0.481,-1.002,0.022,-2.107,0.377,-1.157,1.579,-1.876,0.816,0.477,0.318,-0.573,0.943,0.62,0.505,0.887,-1.144,-3.937,0.831,1.01,-0.235,-4.066,2.987,-1.004,0.09,-2.817,1.292,-0.137,1.816,-0.378,0.011,-0.224,0.141,-2.263,-1.676,1.424,0.582,-0.016,-1.218,-0.621,-1.346,1.119,0.326,3.252,3.724,-0.682,0.188,0.08,-0.146,0.29,0.013,-0.355,-0.454,-0.085,-0.571,-0.034,-0.56,0.742,-0.061,-0.046,0.171,-0.323,-0.028,0.142,-0.447,0.149,0.187,0.462,0.593,0.714,-6.028,0.059,0.27,-0.153,-0.798,0.165,0.201,-1.255,0.466,-0.029,-2.89,2.629,-0.496,0.836,0.014,-0.013,-1.72,-0.385,0.758,1.185,-1.263,-1.784,-0.638,-1.23,-1.402,-1.105,-1.54,-2.897,-0.646,1.531,-0.258,-0.056,0.254,0.192,-0.067,-0.513,-0.372,1.054,-0.449,0.256,-0.31,-0.02,0.12,-0.298,2.067,-0.348,-0.566,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,3.484,-0.345,-0.569,-0.884,-0.201,-0.758,0.886,0.431,0.93,0.322,0.728,-0.16,1.328,1.124,-0.291,2.18,-2.185,0.762,-0.492,1.331,-1.389,-1.323,0.497,-0.289,-0.515,0.401,-0.043,-0.182,1.594,0.284,0.354,-0.139,0.71,1.51,-2.809,0.197,0.55,0.12,-1.862,-0.207,-0.652,-0.577,0.12,-1.347,-0.615,-1.322,-1.559,-0.591,-0.619,0.976,0.393,-1.163,-0.837,0.008,-0.293,0.034,3.643,0,-0.209,1.142,-0.113,0.841,0.884,-0.752,-1.301,-0.137,0.422,1.098,0.007,0.007,-0.735,-0.232,-0.925,0.107,0.39,1.815,-2.039,0.83,0.89,-1.673,-2.043,0.071,0.168,-3.619,-4.794,-4.056,1.284,-0.218,0.715,-0.841,1.327,-1.132,-1.158,-0.255,-1.9,0.407,-0.173,-0.081,0.027,0.782,-0.924,-0.531,0.035,0.323,0.681,-1.027,-1.093,2.561,2.546,0.899,-0.259,-0.069,-1.08,-0.476,-0.338,-0.372,0.765,0.004,-0.346,-1.037,-0.77,-0.631,0.541,1.913,-0.079,-0.151,-0.013,-0.408,0.503,-0.079,-0.009,0.123,0.233,0.58,-0.04,0.214,-0.335,0.19,0.311,-2.57,0.331,1.188,-0.1,-0.059,-0.153,0.18,-0.126,-0.137,-0.728,-2.46,-0.953,-0.175,0.265,-1.172,0.106,-0.617,1.33,-1.276,-6.218,0.542,1.732,-4.301,-7.578,-1.008,1.893,-2.823,-0.478,-0.434,-0.553,-0.492,0.404,-0.243,-0.308,-0.985,-0.511,-0.214,-1.146,2.11,1.922,-1.141,-0.025,-0.238,0.352,1.041,1.053,-3.006,-1.857,0.632,-0.122,-0.432,-0.629,-0.056,0.372,0.209,1.369,0.901,-0.74,-0.899,0.056,-0.193,-0.247,-1.608,-1.245,-1.627,-0.776,-0.775,-1.528,0.938,0.451,-0.206,-0.109,0.217,1.075,0.235,-0.677,0.278,-0.286,-0.158,0.967,-0.972,0.553,0.539,1.652,-0.278,-0.489,-2.102,-1.925,-0.336,-0.255,0.353,-0.632,1.161,0.354,-0.025,-0.893,-0.477,0.67,-0.807,1.446,1.104,-1.634,0.506,-1.33,-2.12,-1.465,0.76,0.267,-0.258,-0.152,-0.289,1.671,0.596,0.928,1.542,-1.06,0.427,-2.178,-2.11,1.178,2.821,0.517,0.591,1.169,-0.291,0.177,-0.323,-0.645,0.423,-1.58,-2.552,0.417,3.386,2.182,0.214,-1.26,-2.546,-2.807,-0.905,-3.823,0.188,0.418,0.166,0.191,-0.303,0.402,-0.35,-1.367,-0.155,-1.066,1.322,0.422,-2.249,0.033,-0.143,1.109,-0.334,2.691,0.64,-0.326,-0.212,-1.231,-1.809,-0.482,0.412,-0.055,-1.368,1.086,0.831,-0.424,2.516,-1.768,3.079,0.287,1.449,-0.282,-2.378,-1.559,-0.498,0.75,0.22,-0.472,-0.529,0.207,-2.878,-0.438,0.521,0.531,-0.335,-2.144,1.343,0.569,-0.522,0.654,-4.285,0.966,0.471,-0.023,0.128,0.135,0.897,0.12,-0.764,0.106,-0.246,-0.437,-1.106,1.563,-0.894,2.434,1.39,-1.594,0.03,-0.094,-3.647,-0.421,0.448,-0.408,-0.318,-0.405,0.259,1.894,-0.428,0.354,0.153,-0.642,-0.494,1.375,0.813,-1.264,0.284,-1.023,1.701,-0.581,-1.067,0.373,1.681,-2.212,0.084,1.648,-0.452,1.998,0.035,1.187,-1.526,1.057,-0.259,0.104,0.505,-0.515,-2.315,0.716,1.733,0.217,0.296,-0.292,-0.101,-0.402,0.322,-1.255,-0.924,-1.343,1.364,0.862,-1.238,-0.12,1.027,0.579,4.135,0.739,-0.001,0.309,0.318,-0.483,0.544,0.285,0.653,-0.06,-1.252,-0.294,2.207,-0.098,0.773,-0.378,-0.943,-2.002,-0.436,0.247,-0.427,0.154,0.715,0.731,0.67,-0.009,-0.652,0.372,0.207,-0.37,1.88,-0.302,-4.046,0.732,-1.035,0.381,0.282,-3.27,0.63,0.085,0.297,-1.397,-0.567,1.821,-0.287,-0.271,3.633,-0.511,0.292,-1.468,-0.573,-1.462,0.571,-1.921,3.374,-0.423,-1.199,1.63,0.13,0.247,-0.125,-0.076,-0.912,0.06,0.485,-0.036,0.964,0.989,0.301,0.885,-1.421,-0.293,-0.51,0.698,-4.548,-1.684,1.487,-1.129,0.289,0.335,1.283,-0.045,0.198,-0.888,0.612,0.995,-1.095,2.45,-1.18,-1.325,0.782,0.401,0.28,0.232,1.063,0.045,0.085,-1.289,-0.426,-0.077,-0.595,2.379,0.066,0.893,0.625,-0.402,-0.129,0.133,-0.572,-0.132,-0.592,3.043,-0.245,0.079,0.174,-0.306,0.564,1.224,0.264,0.399,1.111,-0.68,-0.952,0.495,2.876,1.805,0.673,-0.243,0.84,-0.321,-0.362,0.056,-0.641,0.791,0.759,0.403,-0.021,0.123,-0.463,-0.522,0.942,1.871,0.468,1.522,2.083,-0.249,-0.756,-0.138,1.739,0.112,0.418,0.771,0.333,0.412,-0.077,-0.896,0.907,1.23,-0.084,1.106,-0.649,-0.043,-1.754,-0.52,-0.468,-0.909,0.046,1.209,0.396,0.708,0.137,-2.005,-0.77,-2.996,-1.687,-1.861,-1.428,0.048,1.434,-0.178,0.443,1.726,0.524,0.569,-0.366,-1.138,-0.506,0.99,0.268,-0.655,-0.046,0.75,0.082,0.37,-1.735,-2.102,-0.689,1.069,0.221,0.06,-0.035,0.594,0.252,0.564,1.09,-1.024,-0.005,-4.446,-0.203,-0.541,-0.229,0.024,0.879,0.388,-1.385,-2.555,-0.637,0.303,1.166,-1.048,1.012,-0.391,-2.594,0.773,0.619,-0.253,-0.759,-0.671,0.142,0.761,-0.688,-0.673,0.944,0.476,-0.795,-1.209,-0.52,0.383,1.217,2.956,2.077,1.146,0.394,-0.885,-2.126,0.146,0.649,0.337,0.167,0.736,0.322,-0.597,-0.31,0.453,0.148,-0.158,0.961,0.523,0.788],"b":[-1.658,-1.259,-1.47,-1.836,2.488,0,-1.641,-1.088,1.582,-0.935,0.73,2.236,-2.164,-0.513,0.674,1.795,2.657,-0.84,0.516,1.963,-1.245,-0.096,2.987,2.607],"c":[2.895,1.725,2.148,-3.287,-1.356,0,1.341,4.377,-1.341,-1.934,-2.318,-1.228,0.966,1.203,1.272,-1.22,-0.934,1.131,-1.003,-1.916,0.935,1.497,-1.219,-0.805],"d":24.46};
/*@@END@@*/
let net=NET;
const more = f => net?bend(net,f,NI):FEELING(f);
const FEELING = f => { const t=f[0]*8; if(!t) return 0; return t*2.2+f[12]*20*.9+f[14]*8*.6+f[9]*4*t*.35+f[23]*6+f[24]*2.5+f[6]*8*.3+f[8]*5*.3+f[30]*8*.3+f[26]*1; };
const sideEffects = S => { const o={gift:0,draw:0,nest:0}; for(const w of E.seatsOf(S)) for(const q of S.P[w].beds[0]){ const v=C[q.c].pow; if(v&&v.on==='visit') for(const [a,u] of v.do) if(a==='all') o[u]++; } return o; };
const leads = (S,L) => { const sc=L.map(w => points(S,w)); return sc.map((v,i) => { let m=-99; sc.forEach((u,j) => { if(j!==i&&u>m) m=u; }); return [v,L.length>1?v-m:0]; }); };
function outlook(S){ const T=clock(S), m=sideEffects(S), o={T}, L=E.seatsOf(S), sc=leads(S,L); L.forEach((w,i) => { o[w]=sc[i][0]; if(T[w]>0) o[w]+=Math.max(0,more(look(S,w,T,m,sc[i][1]))); }); return o; }
let SPREAD=[0, 2.1];
function judge(S,w){                                             // the chance to win, from 0 to 20. The lead itself counts for little, so a sure win is taken and not milked
  const L=others(S,w), bit=m => Math.max(-25,Math.min(10,m))*.05; if(S.phase==='over'){ const me=points(S,w); if(!L.length) return me; return (S.over.win.includes(w)?20/S.over.win.length:0)+bit(me-Math.max(...L.map(o => points(S,o)))); }
  const o=outlook(S), rest=SHORT.cards(S.P[w])*.004; if(!L.length) return o[w]+rest; let t=o.T[w], lose=0, m=-1e9; for(const z of L) t=Math.max(t,o.T[z]); const s=SPREAD[0]+SPREAD[1]*Math.sqrt(t);
  for(const z of L){ m=Math.max(m,o[z]); lose+=Math.exp((o[z]-o[w])/s); } return 20/(1+lose)+bit(o[w]-m)-.04*t+rest;
}

// ---- Quick choices inside a turn, by rule. Used for everything imagined and by the Stroller.
function wants(S,p,T){                                           // what one more of each food would be worth
  const v=vFood(T), o={s:.3*v,b:.3*v,g:.3*v,f:.3*v}; if(T<=1) return o; const L=p.hand.map(id => { const s=lacking(p,id); return [promise(S,p,id,Math.max(1,T-s/2))-s*.8,id]; }).sort((a,b) => b[0]-a[0]||(a[1]<b[1]?-1:1)); let k=1;
  const have={...p.food}; for(const [z,id] of L.slice(0,3)){ if(z<0) break; const miss=[]; let any=0; for(const a of C[id].cost) if(a==='*') any++; else if(have[a]>0) have[a]--; else miss.push(a); for(const f of F4) while(any&&have[f]>0){ have[f]--; any--; } for(const a of miss) o[a]+=.9*k*v; if(any) for(const f of F4) o[f]+=.75*k*v; else if(miss.length) for(const f of F4) if(!miss.includes(f)) o[f]+=.35*k*v; k*=.5; }
  return o;
}
const fancy = (S,p,id,T) => p.beds[0].length+0>=SIX||T<=1?0:Math.max(0,promise(S,p,id,Math.max(1,T-1))-lacking(p,id)*.6)*.32+.15;      // a bird not yet in the reserve
function payOf(S,p,L){ if(L.length<2) return L[0]; const id=L[0].slice(1,3), o={s:0,b:0,g:0,f:0}; for(const c of p.hand) if(c!==id) for(const a of C[c].cost) if(o[a]!=null) o[a]+=.15; return firstBest(L,c => { const y=E.openPay(c.slice(4)); let t=0; for(let i=0;i<4;i++) t-=(+y[i])*(1+o[F4[i]]+(p.food[F4[i]]===+y[i]?.12:0)); return t; }); }
function invites(S,p,L){ const by={}; for(const c of L) if(c[0]==='i') (by[c.slice(1,3)]=by[c.slice(1,3)]||[]).push(c); return Object.keys(by).sort().map(k => payOf(S,p,by[k])); }
const lays = (S,p,j,T) => { const q=p.beds[0][j], c=C[q.c], r=c.eggs-q.e; return fitGoals(S,p,j)+Math.min(r,5)*.08-(c.pow&&c.pow.on==='visit'&&c.pow.do.some(d => d[0]==='egg'&&d[1]==='me')&&r<=T?.5:0); };
const itemOf = (S,c) => c[0]==='d'?S.show[+c[1]]:S.tray[+c[1]];
const turnsOf = (S,w) => S.P[w].beds[0].length>=SIX?1:Math.max(1,clock(S)[w]);
function quick(S,T){
  const a=S.ask, L=SHORT.legal(S); if(L.length<2) return L[0]; const p=S.P[a.w]; if(T==null) T=turnsOf(S,a.w);
  switch(a.k){
    case 'keep': return L[0];
    case 'turn': return plain(S,p,L,T);
    case 'take': case 'tray': case 'welcome': case 'draw': { const o=wants(S,p,T); return firstBest(L,c => c==='n'?-1:c[0]==='d'?fancy(S,p,S.show[+c[1]],T):o[S.tray[+c[1]]]); }
    case 'tuck': { const o=wants(S,p,T); return firstBest(L,c => c==='n'?-9:-o[S.tray[+c[1]]]); }
    case 'hunt': return firstBest(L,c => c==='n'?-9:-fancy(S,p,S.show[+c[1]],T));
    case 'hand': { const o=wants(S,p,T-1); return firstBest(L,c => c==='n'?0:1-(c[0]==='f'?o[c[1]]+(p.food[c[1]]<2?.1:0):p.beds[0].length>=SIX?0:.15*vBird(T)+Math.max(0,promise(S,p,c.slice(1),T-1)-lacking(p,c.slice(1))*.5)*.4)); }
    case 'lay': return firstBest(L,c => c==='n'?-9:lays(S,p,+c[2],T));
    case 'unlay': { const rest=S.todo.filter(t => t.k==='do'&&t.i===a.i); return firstBest(L,c => c==='n'?0:(a.opt?gain(S,p,rest,T)-1:0)+(c==='e10'?-.05:.05-fitGoals(S,p,+c[2])*1.0-(T>2&&p.beds[0].length>3?0:.08))); }
    case 'yes': { const o=wants(S,p,T-1); return gain(S,p,S.todo.filter(t => t.k==='do'&&t.i===a.i),T)>o[a.f]+.05?'y':'n'; }
  }
  return L[0];
}
const gain = (S,p,rest,T) => { let v=0, r=p.beds[0].reduce((t,q) => t+C[q.c].eggs-q.e,0); for(const {d:[a,u]} of rest) v+=a==='swarm'||a==='flock'?1:a==='egg'?(r-->0?1:0):a==='take'?vFood(T-1)*.9:a==='bird'?vBird(T-1):0; return v; };
function plain(S,p,L,T){                                         // a whole turn by rule: a bird if a good one can come, else eggs or cards, whichever brings more
  const o=wants(S,p,T), I=invites(S,p,L), it=L.filter(c => c[0]==='d'||c[0]==='p').map(c => [c[0]==='d'?fancy(S,p,S.show[+c[1]],T):o[S.tray[+c[1]]],c]).sort((a,b) => b[0]-a[0]||(a[1]<b[1]?-1:1)), E3=L.filter(c => c[0]==='e').sort((a,b) => lays(S,p,+b[2],T)-lays(S,p,+a[2],T)||(a<b?-1:1));
  let best='n', m=-9; const put=(v,c) => { if(v>m){ m=v; best=c; } }; for(const c of I) put(promise(S,p,c.slice(1,3),T),c); if(it.length) put(it[0][0]+(it[1]?it[1][0]:0)+(T>1?.4:0),it[0][1]); if(E3.length) put(E3.slice(0,3).reduce((t,c) => t+1+fitGoals(S,p,+c[2]),0),E3[0]); return best;
}

// ---- Thinking a turn through. The ways to begin it: each bird that can come, the most useful pairs of cards, and eggs.
function begins(S,w,most){
  const p=S.P[w], L=SHORT.legal(S), T=turnsOf(S,w), o=wants(S,p,T), I=invites(S,p,L), out=I.map(c => [c]), items=[], had={};
  for(const c of L) if(c[0]==='d'||c[0]==='p'){ const k=itemOf(S,c); if(had[k]) { had[k].push(c); continue; } had[k]=[c]; items.push([c[0]==='d'?fancy(S,p,k,T):o[k],k]); }
  const P2=[]; items.forEach(([v,k],i) => { items.slice(i).forEach(([u,j]) => { if(j===k&&had[k].length<2) return; const a=had[k][0], b=j===k?had[k][1]:had[j][0]; P2.push([v+u,a[0]==='p'?[a,b]:[b,a]]); }); });   // the food first: a new one takes its place at once
  P2.sort((a,b) => b[0]-a[0]||(a[1].join()<b[1].join()?-1:1)); out.push(...P2.slice(0,most).map(a => a[1])); if(!P2.length&&items.length) out.push([had[items[0][1]][0]]);
  const e=L.filter(c => c[0]==='e').sort((a,b) => lays(S,p,+b[2],T)-lays(S,p,+a[2],T)||(a<b?-1:1)); if(e.length) out.push([e[0]]); if(!out.length) out.push([L[0]]); return out;
}
const step = (S,way,job) => { for(const c of way){ if(S.phase==='over'||!SHORT.legal(S).includes(c)) break; S=SHORT.apply(S,c); job.n++; } return S; };
const finish = (S,job) => { if(S.phase==='over'||S.ask.k==='turn'||S.ask.k==='keep') return S; const T=turnsOf(S,S.ask.w); for(let k=0;S.phase!=='over'&&S.ask.k!=='turn'&&S.ask.k!=='keep'&&k<90;k++){ S=SHORT.apply(S,quick(S,T)); job.n++; } return S; };
function mine(S,w){ if(S.phase==='over'||clock(S)[w]<=0) return false; if(S.ask.w!==w||S.ask.k!=='turn'){ const L=line(S); if(S.phase==='turn'&&L.indexOf(S.ask.w)>L.indexOf(w)) S.round++; wasS=null; S.phase='turn'; S.on=S.cur=w; S.ask={k:'turn',w}; S.todo=[{k:'flock',w},{k:'end'}].reverse(); } return true; }
function* onward(S,w,job,deep,wide){                              // the best this seat could do with its next turns, the others sitting still
  const v0=judge(S,w); if(!deep||S.phase==='over') return v0; const q=Math.min(1,clock(S)[w]); if(!mine(S,w)) return v0; let m=-1e9, to=null;
  for(const way of begins(S,w,wide)){ const N=finish(step(S,way,job),job), v=judge(N,w); if(v>m){ m=v; to=N; } yield; } if(deep>1) m=yield* onward(to,w,job,deep-1,wide); return m*q+v0*(1-q);      // it may be over before that turn comes
}
const PLAN=[null,{first:1,most:7,deep:0},{first:1,most:12,deep:1,keep:4,limit:900,small:400,clear:1.2}];
function* think(V,level){
  const w=V.ask.w, L=SHORT.legal(V); if(L.length<2) return [{c:L[0],v:0}]; const pl=PLAN[level], job={n:0}, rand=seeded(V.rng^0x3c6ef372), k=V.ask.k;
  const O=k==='turn'?begins(V,w,pl.most):L.map(c => [c]); let A=O.map(way => ({c:way[0],way,t:0,n:0})), rest=[]; const by=(a,b) => b.t/b.n-a.t/a.n||(a.way.join()<b.way.join()?-1:1);
  for(let r=0;r<pl.first;r++){ const T=thin(V,rand); for(const a of A){ a.t+=yield* onward(finish(step(T,a.way,job),job),w,job,0,4); a.n++; yield A; } }
  A.sort(by); if(pl.deep){
    const near=A.filter(a => a.t/a.n>A[0].t/A[0].n-5).slice(0,pl.keep+1); rest=A.filter(a => !near.includes(a)); A=near; for(const a of A){ a.t=0; a.n=0; } const lim=k==='turn'||k==='keep'?pl.limit:pl.small;
    while(A.length>1&&job.n<lim){ if(A[0].n>1&&A[0].t/A[0].n-A[1].t/A[1].n>pl.clear) break; const T=thin(V,rand); for(const a of A){ a.t+=yield* onward(finish(step(T,a.way,job),job),w,job,pl.deep,pl.wide||4); a.n++; yield A; } A.sort(by); if(A[0].n>1&&A.length>2) rest.unshift(A.pop()); }
  }
  return [...A,...rest].map(a => ({c:a.c,way:a.way,v:a.n?a.t/a.n:-1e9}));
}
// Level 0: does what looks nice, at once. A bird when one can come, otherwise the cards that catch the eye, and some eggs now and then.
function stroll(V){
  const a=V.ask, w=a.w, p=V.P[w], L=SHORT.legal(V), T=turnsOf(V,w), rand=seeded(V.rng^99); if(L.length<2) return L[0];
  if(a.k==='keep') return firstBest(L,c => { const m=parseInt(c.slice(1,3),32), food={s:0,b:0,g:0,f:0}; p.hand.forEach((id,i) => { if(!(m>>i&1)) food[C[id].back]++; }); let v=rand()*2; p.hand.forEach((id,i) => { if(m>>i&1) v+=promise(V,p,id,8)*.5-lacking(p,id,food)*1.5; }); return v; });
  if(a.k==='turn'){ const I=invites(V,p,L), e=L.filter(c => c[0]==='e'); if(I.length&&rand()<.8) return firstBest(I,c => C[c.slice(1,3)].pts+rand()*4); if(e.length&&(T<=1||e.length>2&&rand()<.35)) return e[Math.floor(rand()*e.length)]; const o=wants(V,p,T), it=L.filter(c => c[0]==='d'||c[0]==='p'); if(it.length) return firstBest(it,c => (c[0]==='d'?(p.hand.length<2?1:.3)*(.6+C[V.show[+c[1]]].pts*.1):o[V.tray[+c[1]]])+rand()*.5); return L[0]; }
  return quick(V);
}
// ---- Advice: the reason for a move, in a sentence.
const FOOD={s:'seed',b:'berry',g:'grub',f:'fish'}, the=c => 'the '+C[c].name, a1=f => 'a '+FOOD[f], many=(n,w) => n+' '+w+(n===1?'':'s');
function because(V,c,way){
  const a=V.ask, w=a.w, p=V.P[w], T=turnsOf(V,w), k=c[0], L=p.hand.slice().sort((x,y) => promise(V,p,y,T)-lacking(p,y)-promise(V,p,x,T)+lacking(p,x)||(x<y?-1:1)), thing=c => c[0]==='d'?the(V.show[+c[1]]):a1(V.tray[+c[1]]);
  const needs=f => L.slice(0,3).find(id => lacking(p,id)>0&&lacking(p,id,{...p.food,[f]:p.food[f]+1})<lacking(p,id)), left=E.after(V,w).filter(o => V.P[o].beds[0].length>=SIX-1).length;
  if(a.k==='keep'){ const m=parseInt(c.slice(1,3),32), K=p.hand.filter((_,i) => m>>i&1); return `Keep ${K.map(the).join(' and ')}: the other four are your first food.`; }
  if(k==='i'){ const id=c.slice(1,3), z=C[id], n=p.beds[0].length; return `Invite ${the(id)}: ${z.pts?many(z.pts,'point'):'no points'}, ${n===SIX-1?'and your flock is complete, so this round is the last':z.pow&&z.pow.on==='visit'&&T>1?'and it sings again every turn':z.pow&&z.pow.on==='always'?'and it helps you from now on':'and room for '+many(z.eggs,'egg')}.`; }
  if(a.k==='turn'&&k==='e') return T<=1?'Lay eggs: every egg is a sure point, and this may be your last turn.':'Lay eggs: every egg is a sure point.';
  if(a.k==='lay') return k==='n'?'Stop laying here.':fitGoals(V,p,+c[2])?`Lay on ${the(p.beds[0][+c[2]].c)}: it counts for a goal too.`:`Lay on ${the(p.beds[0][+c[2]].c)}: its nest has room for ${many(C[p.beds[0][+c[2]].c].eggs-p.beds[0][+c[2]].e,'more egg')}.`;
  if(a.k==='tuck') return k==='n'?'Leave the food where it is.':`Slip ${a1(V.tray[+c[1]])} beneath your bird: that is a point, and you need it least.`;
  if(a.k==='hunt') return k==='n'?'Let them all fly this time.':`Catch ${the(V.show[+c[1]])}: a point for you, and nobody else can invite it.`;
  if(a.k==='hand') return k==='n'?'Keep your cards: they are worth more in your reserve.':`Use ${k==='f'?a1(c[1]):the(c.slice(1))}: you can do without it.`;
  if(a.k==='unlay') return k==='n'?'Keep your eggs: this would cost more than it brings.':c==='e10'?'Take the egg from your nest: your birds keep theirs.':`Take an egg from ${the(p.beds[0][+c[2]].c)}: there is room to lay a new one.`;
  if(a.k==='yes') return c==='y'?`Give the ${FOOD[a.f]}: it brings more than it costs.`:`Keep the ${FOOD[a.f]}: you need it more.`;
  if(k==='n') return 'Take nothing this time.';
  if(k==='p'){ const f=V.tray[+c[1]], z=needs(f); return z?`Take ${a1(f)}: ${the(z)} still needs it.`:`Take ${a1(f)}: a spare food is always of use.`; }
  if(k==='d'){ const id=V.show[+c[1]]; return `Take ${the(id)}: ${lacking(p,id)?'a good bird to work towards':'you can pay for it already'}.`; }
  return 'Carry on.';
}
return {view,deal,thin,think,because,stroll,quick,judge,outlook,clock,to6,look,more,begins,finish,step,mine,promise,lacking,wants,PLAN,NI,invites,pace,NC,leads,sideEffects,setPace:n => { gait=n; wasS=null; },setNet:n => { net=n; },setSpread:s => { SPREAD=s; },fitGoals,plain};
})();
return {names,levels,view,move,moveAsync,advice,_:{rivals,deal,thin,seeded,features,judge,context,quick,promise,invites,turnsLeft,wants,table,think,run,openers,keeps,finish,mine,onward,PLAN,FEATS,KNOTS,FEEL,F,setW:J => { W=table(J); },B}};
})();
