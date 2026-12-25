// ===== ENGINE: the rules of Dawnsong. Pure: apply(state, code) returns a new state. Needs cards.js. =====
// One player decides at a time (S.cur). Work waits on a stack (S.todo); when a step needs a choice it sets S.ask and stops.
const E = (() => {
const SEATS = ['A','B','C','D','E','F','G'], FOODS = ['s','b','g','f','n'], BEDS = ['canopy','meadow','shore'];
const X = {LAMP:1, HIVE:2, TRELLIS:4, LONG:8, MORE:16, SHORT:32, AIMED:64};   // MORE: the birds added later, in every new game. SHORT: the short game (short.js)
const TURNS = [8,7,6,5], ROOM = 5, EGGCOST = [0,1,1,2,3];
const POWER = [[1,2,2,3,3,4],[2,2,3,3,4,5],[1,2,2,3,3,4]];      // food, eggs, cards: by how many birds live in the habitat
const FACES = ['s','b','g','f','n','gs'];                        // the split face is grub or seed
const PLACE = [[4,2,1],[5,3,1],[6,4,2],[8,5,2]], PLACE4 = [0,1,1,1];
// Playing alone, a season goal is measured against a target instead of the others: about what a good player reaches by the end of
// each season without trying (tests/run_ai.py --alone works these out). A goal without a row here counts as 1, 2, 3, 4.
const ALONE = {
  0:[2,4,5,6],1:[2,4,5,6],2:[1,2,3,4],3:[1,2,3,3],4:[1,2,3,3],5:[1,2,3,3],6:[3,5,7,10],7:[2,2,3,6],8:[1,1,2,3],9:[1,1,1,1],
  a:[1,2,3,3],b:[1,1,2,3],c:[2,4,8,13],d:[1,2,2,3],e:[1,1,2,2],f:[2,3,4,5],g:[2,3,4,4],h:[1,2,3,4],i:[2,3,2,1],j:[3,3,4,4],
  k:[2,2,3,3],l:[1,2,3,4],m:[3,6,12,21],n:[1,2,4,8],o:[2,3,5,5],p:[1,1,3,9],q:[1,1,1,1],r:[1,1,1,1],s:[2,3,4,5],t:[3,4,4,4]};
// One more than that is asked for, so first place takes some trying: except for goals that can only go so high (a row holds
// five birds, there are five kinds of nest, five foods and five moments to sing), where one more could be out of reach.
const CAPPED = 'fjklst';
const target = (id,s) => Math.max(1,(ALONE[id]||[1,2,3,4])[s])+(CAPPED.includes(id)?0:1);
// points for a count of v alone: the target is first place, two thirds of it second, anything at all third
const alone = (id,s,v) => { const t=target(id,s); return v>=t?PLACE[s][0]:v>=Math.ceil(t*2/3)?PLACE[s][1]:v>0?PLACE[s][2]:0; };
const clone = o => JSON.parse(JSON.stringify(o));
const maxSeats = x => x & X.LONG && !(x & X.SHORT) ? 7 : 5;
function rnd(S){ let t=(S.rng=(S.rng+0x6D2B79F5)|0); t=Math.imul(t^(t>>>15),t|1); t^=t+Math.imul(t^(t>>>7),t|61); return ((t^(t>>>14))>>>0)/4294967296; }
function seedOf(s){ let h=0x811c9dc5; s=String(s); for(let i=0;i<s.length;i++){ h^=s.charCodeAt(i); h=Math.imul(h,0x01000193); } return h|0; }
function shuffle(S,a){ for(let i=a.length-1;i>0;i--){ const j=Math.floor(rnd(S)*(i+1)); [a[i],a[j]]=[a[j],a[i]]; } return a; }
const seatsOf = S => SEATS.slice(0,S.n), after = (S,w) => { const L=seatsOf(S), i=L.indexOf(w); return [...L.slice(i+1),...L.slice(0,i)]; };
const all = p => [].concat(...p.beds), room = q => C[q.c].eggs - q.e, dice = S => S.x & X.LONG ? 7 : 5;
const say = (S,w,k,o) => { S.fx.push(Object.assign({k,w},o)); };
const roll = S => { S.tray=Array.from({length:dice(S)},() => FACES[Math.floor(rnd(S)*6)]); say(S,null,'roll',{}); };

function newGame(o){
  const n=o.n||2, x=o.x|0; if(x&X.SHORT) return SHORT.newGame(o); if(n<1||n>maxSeats(x)) throw new Error('Seats');
  const S={gid:o.gid,n,x,v:0,rng:seedOf('ds:'+o.gid+':'+n+':'+x),season:0,phase:'setup',on:'A',first:'A',cur:'A',P:{},deck:[],disc:[],show:[],tray:[],goals:[],won:[],lamp:null,todo:[],ask:null,over:null,fx:[]};
  S.deck=shuffle(S,CARDS.filter(a => !a[10]||a[10]&x).map(a => a[0]));
  if(S.deck.length<n*18) S.deck=shuffle(S,[...S.deck,...S.deck]);            // until the full list is in: a second copy
  S.goals=shuffle(S,GOALS.filter(g => !g.x||g.x&x).map(g => g.id)).slice(0,4);
  const aims=shuffle(S,AIMS.filter(g => !g.x||g.x&x).map(g => g.id));
  for(const w of seatsOf(S)) S.P[w]={hand:S.deck.splice(0,5),aims:aims.splice(0,2),food:{s:1,b:1,g:1,f:1,n:1,h:0},beds:[[],[],[]],left:TURNS[0],goal:0};
  S.show=S.deck.splice(0,3); roll(S); if(x&X.LAMP) S.lamp=Math.floor(rnd(S)*3);
  if(x&X.TRELLIS) S.trellis=vine(S);
  S.todo=seatsOf(S).map(w => ({k:'keep',w})).reverse(); return run(S);
}
// ---- The Trellis: one vine for everybody, rows of leaves from the ground up, wider with more players. A leaf belongs to one
// habitat (h) and holds a gift (g: a food letter, e an egg, d a card, or nothing). Whoever climbs to it first keeps it (w).
const ROWS = 6, GIFTS = ['s','b','g','f','n','e','e','d','d','','',''];
function vine(S){ const cols=3+S.n, N=cols*ROWS, h=shuffle(S,Array.from({length:N},(_,i) => i%3)), g=shuffle(S,Array.from({length:N},(_,i) => GIFTS[i%GIFTS.length])); return {cols,leaf:h.map((v,i) => ({h:v,g:g[i],w:null}))}; }
function near(T,i){ const r=Math.floor(i/T.cols), c=i%T.cols, k=r%2?1:-1, o=[]; for(const [y,z] of [[r,c-1],[r,c+1],[r-1,c],[r-1,c+k],[r+1,c],[r+1,c+k]]) if(y>=0&&y<ROWS&&z>=0&&z<T.cols) o.push(y*T.cols+z); return o; }
const climbs = (S,w,b) => { const T=S.trellis; return T.leaf.map((q,i) => !q.w&&q.h===b&&(i<T.cols||near(T,i).some(j => T.leaf[j].w===w))?i:-1).filter(i => i>=0); };
function longest(S,w){ const T=S.trellis, seen=new Set(); let best=0; T.leaf.forEach((q,i) => { if(q.w!==w||seen.has(i)) return; let n=0; const go=[i]; seen.add(i); while(go.length){ const j=go.pop(); n++; for(const m of near(T,j)) if(T.leaf[m].w===w&&!seen.has(m)){ seen.add(m); go.push(m); } } best=Math.max(best,n); }); return best; }
function top(S){ if(!S.deck.length){ S.deck=shuffle(S,S.disc); S.disc=[]; } return S.deck.pop(); }
// ---- paying: every way to cover a cost. Two foods stand in for one that is missing; honey covers anything.
function pays(p,card){
  if(C[card].short) return SHORT.pays(p,card);
  const out=new Map(), c=C[card], F=[...FOODS,'h'];
  const go=(need,f,used) => {
    if(!need.length){ out.set(F.map(k => used[k]).join(''),{...used}); return; }
    const [a,...rest]=need, use=(...ks) => { const g={...f}, u={...used}; for(const k of ks){ if(!g[k]) return; g[k]--; u[k]++; } go(rest,g,u); };
    if(a==='*') F.forEach(k => use(k));
    else { use(a); use('h'); FOODS.forEach((k,i) => FOODS.slice(i).forEach(j => { if(k!==a&&j!==a) use(k,j); })); }
  };
  go([...c.cost],p.food,{s:0,b:0,g:0,f:0,n:0,h:0}); return [...out.keys()];
}
const packPay = k => parseInt(k,7).toString(36).padStart(4,'0'), openPay = s => parseInt(s,36).toString(7).padStart(6,'0');
const eggsOf = p => all(p).reduce((t,q) => t+q.e,0);
const canInvite = (S,w,id,b) => { if(C[id].short) return SHORT.canInvite(S,w,id,b); const p=S.P[w], k=p.beds[b].length; return C[id].beds.includes('cms'[b]) && k<ROOM && eggsOf(p)>=EGGCOST[k]; };

// ---- what may be chosen now, as move codes
const spots = (p,ok) => { const o=[]; p.beds.forEach((b,i) => b.forEach((q,j) => { if(ok(q,i,j)) o.push('e'+i+j); })); return o; };
function keepCodes(){ const o=[], bits=m => { let n=0; for(;m;m&=m-1) n++; return n; }; for(let m=0;m<32;m++) for(let f=0;f<32;f++) if(bits(m)===bits(f)) for(const a of '01') o.push('k'+m.toString(36)+f.toString(36)+a); return o; }
function layable(S,t){ const p=S.P[t.w]; return spots(p,(q,i,j) => room(q)>0 && (t.at==='any' || t.at==='bed'&&i===t.b || ['cup','hollow','scrape','ledge'].includes(t.at)&&(C[q.c].sh===t.at||C[q.c].sh==='any'))); }
function legal(S){
  if(S.x&X.SHORT) return SHORT.legal(S);
  const a=S.ask; if(!a) return []; const p=S.P[a.w];
  switch(a.k){
    case 'keep': return keepCodes();
    case 'turn': { const o=['b0','b1','b2']; for(const id of new Set(p.hand)) for(let b=0;b<3;b++) if(canInvite(S,a.w,id,b)) for(const k of pays(p,id)) o.push('i'+id+b+packPay(k)); return o; }
    case 'tray': { const o=new Set(); S.tray.forEach(d => [...d].forEach(f => { if(!a.fs||a.fs.includes(f)) o.add('f'+f+(d.length>1?'s':'')); })); if(!a.fs&&new Set(S.tray).size===1) o.add('r'); return [...o]; }
    case 'food': return FOODS.map(f => 'f'+f);
    case 'give': return FOODS.filter(f => p.food[f]).map(f => 'f'+f);
    case 'lay': return layable(S,a);
    case 'unlay': return spots(p,q => q.e>0);
    case 'draw': return [...S.show.map((c,i) => c?'d'+i:null).filter(Boolean),...(S.deck.length+S.disc.length?['dd']:[])];
    case 'more': { const o=['n']; for(const id of new Set(p.hand)) if(canInvite(S,a.w,id,a.b)) for(const k of pays(p,id)) o.push('i'+id+a.b+packPay(k)); return o; }
    case 'toss': case 'hand': return [...new Set(p.hand)].map(c => 'h'+c);
    case 'again': return p.beds[a.b].map((q,j) => q.i!==a.i&&C[q.c].pow&&C[q.c].pow.on==='visit'&&!C[q.c].pow.do.some(d => d[0]==='again')?'e'+a.b+j:null).filter(Boolean);
    case 'move': return [0,1,2].filter(b => b!==a.b&&C[a.c].beds.includes('cms'[b])&&p.beds[b].length<ROOM).map(b => 'm'+b);
    case 'climb': return [...climbs(S,a.w,a.b).map(i => 't'+i.toString(36).padStart(2,'0')),'n'];
    case 'yes': return ['y','n'];
  }
  return [];
}
// ---- the work stack. The last task runs first, so lists go on in reverse.
const push = (S,L) => { for(let i=L.length-1;i>=0;i--) S.todo.push(L[i]); };
const find = (p,i) => { for(let b=0;b<3;b++) for(const q of p.beds[b]) if(q.i===i) return [q,b]; return [null,-1]; };
const tasks = (w,i,b,list) => list.map(d => ({k:'do',w,i,b,d}));
// an optional power is only asked about when its first step can be done
const can = (S,w,q,b,[k,u]) => { const p=S.P[w]; return k==='pay'?p.food[u]>0:k==='trade'?FOODS.some(f => p.food[f]):k==='swarm'?(u==='deck'?S.deck.length+S.disc.length>0:p.hand.length>0):k==='move'?p.beds[b][p.beds[b].length-1]===q&&legal({P:S.P,ask:{k:'move',w,i:q.i,b,c:q.c}}).length>0:k==='again'?legal({P:S.P,ask:{k:'again',w,i:q.i,b}}).length>0:true; };
function wake(S,w,q,b){ const pw=C[q.c].pow; if(!pw||pw.opt&&!can(S,w,q,b,pw.do[0])) return []; const L=tasks(w,q.i,b,pw.do); return pw.opt ? [{k:'yes',w,i:q.i,b,c:q.c,L}] : L; }
function watch(S,by,when){                                  // birds that look on: once between their owner's turns, never a question
  for(const w of after(S,by)) S.P[w].beds.forEach((bed,b) => bed.forEach(q => { const pw=C[q.c].pow; if(pw&&pw.on==='watch'&&pw.when===when&&!q.z){ q.z=1; say(S,w,'wake',{i:q.i}); pw.do.forEach(d => effect(S,{w,i:q.i,b,d,mute:1})); } }));
}
function lay(S,w,q,n){ const k=Math.min(n,room(q)); if(k>0){ q.e+=k; say(S,w,'egg',{i:q.i,n:k}); } return k; }
function effect(S,t){
  const p=S.P[t.w], [q,b]=find(p,t.i), [k,u,n]=t.d;
  if(k==='food'){ if(u==='*') return push(S,Array.from({length:n||1},() => ({k:'ask',a:{k:'food',w:t.w}}))); p.food[u]+=n; say(S,t.w,'food',{f:u,n}); }
  else if(k==='tray'){ if(!S.tray.length) roll(S); if(S.tray.some(d => [...d].some(f => u.includes(f)))) push(S,[{k:'ask',a:{k:'tray',w:t.w,fs:u}}]); }
  else if(k==='egg'){
    if(u==='me'){ if(q) lay(S,t.w,q,n); }
    else if(t.mute){ const s=layable(S,{w:t.w,at:u,b})[0]; if(s) lay(S,t.w,p.beds[+s[1]][+s[2]],n); }      // a watcher uses the first with room
    else push(S,Array.from({length:n},() => ({k:'ask',a:{k:'lay',w:t.w,at:u,b}})));
  }
  else if(k==='draw'){ if(t.mute||t.blind) for(let j=0;j<u;j++){ const c=top(S); if(c){ p.hand.push(c); say(S,t.w,'draw',{from:'d'}); } } else push(S,Array.from({length:u},() => ({k:'ask',a:{k:'draw',w:t.w}}))); }
  else if(k==='store'){ if(q){ q.s++; say(S,t.w,'store',{i:q.i,f:u}); } }
  else if(k==='swarm'){ if(!q) return; if(u==='deck'){ const c=top(S); if(c){ q.u++; S.under.push(c); say(S,t.w,'swarm',{i:q.i,n:1}); } } else if(p.hand.length) push(S,[{k:'ask',a:{k:'hand',w:t.w,i:q.i}}]); else stop(S,t); }
  else if(k==='hunt'){ const c=top(S); if(!c||!q) return; const ok=C[c].w<u; say(S,t.w,'hunt',{i:q.i,c,ok}); if(ok){ q.u++; S.under.push(c); watch(S,t.w,'hunt'); } else S.disc.push(c); }
  else if(k==='trade'){ if(!FOODS.some(f => p.food[f])) return stop(S,t); push(S,[{k:'ask',a:{k:'give',w:t.w}},{k:'ask',a:{k:'food',w:t.w}}]); }
  else if(k==='pay'){ if(p.food[u]){ p.food[u]--; say(S,t.w,'pay',{f:u}); } else stop(S,t); }
  else if(k==='all'){ push(S,[t.w,...after(S,t.w)].map(w => ({k:'do',w,i:null,b:-1,d:u,blind:1}))); }
  else if(k==='again'){ push(S,[{k:'ask',a:{k:'again',w:t.w,i:t.i,b}}]); }
  else if(k==='invite'){ const a={k:'more',w:t.w,b}; if(p.hand.some(id => canInvite(S,t.w,id,b)&&pays(p,id).length)) push(S,[{k:'ask',a}]); }
  else if(k==='move'){ if(q&&p.beds[b][p.beds[b].length-1]===q) push(S,[{k:'ask',a:{k:'move',w:t.w,i:t.i,b,c:q.c}}]); }
  else throw new Error('Unknown effect '+k);
}
const stop = (S,t) => { while(S.todo.length&&S.todo[S.todo.length-1].k==='do'&&S.todo[S.todo.length-1].i===t.i) S.todo.pop(); };   // the rest of this power falls away
function place(S,t){ const q={c:t.c,i:S.nid++,e:0,s:0,u:0}, pw=C[t.c].pow; S.P[t.w].beds[t.b].push(q); say(S,t.w,'invite',{c:t.c,i:q.i,b:t.b}); if(S.trellis&&climbs(S,t.w,t.b).length) push(S,[{k:'ask',a:{k:'climb',w:t.w,b:t.b}}]); if(pw&&pw.on==='arrive') push(S,wake(S,t.w,q,t.b)); watch(S,t.w,'invite'); }
function visit(S,w,b){
  const p=S.P[w], n=POWER[b][p.beds[b].length], a=[{k:'tray',w},{k:'lay',w,at:'any'},{k:'draw',w}][b], L=Array.from({length:n},() => ({k:'ask',a}));
  if(p.beds[b].length>1) L.push({k:'extra',w,b});           // once two birds live there: trade for one more
  if(b===0&&S.x&X.HIVE) L.push({k:'brew',w});
  L.push({k:'watch',w,when:BEDS[b]});
  for(let j=p.beds[b].length-1;j>=0;j--){ const q=p.beds[b][j]; if(C[q.c].pow&&C[q.c].pow.on==='visit'){ L.push({k:'wake',w,i:q.i}); if(S.lamp===b&&j===p.beds[b].length-1) L.push({k:'wake',w,i:q.i}); } }
  say(S,w,'visit',{b,n}); push(S,L);
}
function endTurn(S){
  const p=S.P[S.on]; p.left--; S.show=S.show.map(c => c||top(S)||null);
  const nx=after(S,S.on).concat(S.on).find(w => S.P[w].left>0);
  if(nx) return begin(S,nx);
  const L=[]; for(const w of [S.first,...after(S,S.first)]) S.P[w].beds.forEach((bed,b) => bed.forEach(q => { const pw=C[q.c].pow; if(pw&&(pw.on==='season'||pw.on==='last'&&S.season===3)) L.push({k:'wake',w,i:q.i}); }));
  push(S,[...L,{k:'tally'}]);
}
function begin(S,w){ S.on=w; all(S.P[w]).forEach(q => { delete q.z; }); S.todo.push({k:'end'},{k:'ask',a:{k:'turn',w}}); }
function tally(S){                                          // the season's goal: tied players share a place, and the places below it are used up
  const g=GOALS.find(z => z.id===S.goals[S.season]), L=seatsOf(S).map(w => [w,g.n(all(S.P[w]),S.P[w])]), pts={};
  for(const [w,v] of L){ const r=L.filter(z => z[1]>v).length; pts[w]=S.n<2?alone(g.id,S.season,v):v?(r<3?PLACE[S.season][r]:r===3&&S.x&X.LONG?PLACE4[S.season]:0):0; S.P[w].goal+=pts[w]; }
  S.won.push({g:g.id,n:Object.fromEntries(L),pts}); say(S,null,'goal',{s:S.season,pts});
  if(S.x&X.HIVE) for(const w of seatsOf(S)) S.P[w].food.h=Math.min(2,S.P[w].food.h);
  if(S.season===3){ S.phase='over'; S.cur=null; const sc=seatsOf(S).map(w => [w,score(S,w).total,FOODS.reduce((t,f) => t+S.P[w].food[f],S.P[w].food.h)]), m=Math.max(...sc.map(z => z[1])), T=sc.filter(z => z[1]===m), f=Math.max(...T.map(z => z[2])); S.over={win:T.filter(z => z[2]===f).map(z => z[0])}; say(S,null,'over',{}); return; }
  S.season++; S.first=after(S,S.first)[0]||S.first; S.disc.push(...S.show.filter(Boolean)); S.show=[top(S),top(S),top(S)].map(c => c||null); if(S.lamp!=null) S.lamp=(S.lamp+1+Math.floor(rnd(S)*2))%3;
  for(const w of seatsOf(S)) S.P[w].left=TURNS[S.season]; say(S,null,'season',{s:S.season}); begin(S,S.first);
}
function run(S){
  S.under=S.under||[]; S.nid=S.nid||1;
  for(let guard=0;!S.ask&&S.phase!=='over';guard++){
    if(guard>4000) throw new Error('The work never ends');
    const t=S.todo.pop();
    if(!t){ S.phase='turn'; begin(S,S.first); continue; }                     // setup is done
    if(t.k==='keep') S.ask={k:'keep',w:t.w};
    else if(t.k==='ask'){ if(t.a.k==='tray'&&!S.tray.length) roll(S); S.ask=t.a; if(!legal(S).length) S.ask=null; }
    else if(t.k==='yes') S.ask={k:'yes',w:t.w,i:t.i,b:t.b,c:t.c,L:t.L};
    else if(t.k==='brew'){ const f=S.P[t.w].food; if(f.n&&f.b) S.ask={k:'yes',w:t.w,brew:1}; }
    else if(t.k==='extra'){ const p=S.P[t.w]; if([p.hand.length,FOODS.some(f => p.food[f])&&layable(S,{w:t.w,at:'any'}).length,eggsOf(p)][t.b]) S.ask={k:'yes',w:t.w,extra:t.b}; }
    else if(t.k==='wake'){ const [q,b]=find(S.P[t.w],t.i); if(q){ say(S,t.w,'wake',{i:q.i}); push(S,wake(S,t.w,q,b)); } }
    else if(t.k==='watch') watch(S,t.w,t.when);
    else if(t.k==='do') effect(S,t);
    else if(t.k==='place') place(S,t);
    else if(t.k==='end') endTurn(S);
    else if(t.k==='tally') tally(S);
    if(S.ask) S.cur=S.ask.w;
  }
  return S;
}
function apply(S0,code){
  if(S0.x&X.SHORT) return SHORT.apply(S0,code);
  if(!S0.ask||!legal(S0).includes(code)) throw new Error('Not a move now: '+code);
  const S=clone(S0), a=S.ask, p=S.P[a.w], c=code[0]; S.ask=null; S.v++; S.fx=[]; S.by=a.w;
  if(a.k==='keep'){ const m=parseInt(code[1],36), f=parseInt(code[2],36); S.disc.push(...p.hand.filter((_,i) => !(m>>i&1))); p.hand=p.hand.filter((_,i) => m>>i&1); FOODS.forEach((k,i) => { if(f>>i&1) p.food[k]--; }); p.aims=[p.aims[+code[3]]]; say(S,a.w,'keep',{n:p.hand.length}); }
  else if(a.k==='turn'||a.k==='more'&&c==='i'){
    if(c==='b') visit(S,a.w,+code[1]);
    else { const id=code.slice(1,3), b=+code[3], pay=openPay(code.slice(4)); [...FOODS,'h'].forEach((k,i) => { p.food[k]-=+pay[i]; }); p.hand.splice(p.hand.indexOf(id),1); push(S,[...Array.from({length:EGGCOST[p.beds[b].length]},() => ({k:'ask',a:{k:'unlay',w:a.w}})),{k:'place',w:a.w,c:id,b}]); }
  }
  else if(a.k==='tray'){ if(c==='r'){ roll(S); S.ask=a; } else { S.tray.splice(S.tray.findIndex(d => d.includes(code[1])&&(d.length>1)===(code[2]==='s')),1); p.food[code[1]]++; say(S,a.w,'food',{f:code[1],n:1,tray:1}); } }
  else if(a.k==='food'){ p.food[code[1]]++; say(S,a.w,'food',{f:code[1],n:1}); }
  else if(a.k==='give'){ p.food[code[1]]--; say(S,a.w,'pay',{f:code[1]}); }
  else if(a.k==='lay') lay(S,a.w,p.beds[+code[1]][+code[2]],1);
  else if(a.k==='unlay'){ const q=p.beds[+code[1]][+code[2]]; q.e--; say(S,a.w,'unlay',{i:q.i}); }
  else if(a.k==='draw'){ const i=code[1]==='d'?-1:+code[1], id=i<0?top(S):S.show[i]; if(i>=0) S.show[i]=null; if(id) p.hand.push(id); say(S,a.w,'draw',i<0?{from:'d'}:{from:i,c:id}); }
  else if(a.k==='hand'){ const id=code.slice(1), [q]=find(p,a.i); p.hand.splice(p.hand.indexOf(id),1); q.u++; S.under.push(id); say(S,a.w,'swarm',{i:a.i,n:1}); }
  else if(a.k==='toss'){ const id=code.slice(1); p.hand.splice(p.hand.indexOf(id),1); S.disc.push(id); say(S,a.w,'toss',{c:id}); }
  else if(a.k==='again'){ const q=p.beds[a.b][+code[2]]; say(S,a.w,'wake',{i:q.i}); push(S,wake(S,a.w,q,a.b)); }
  else if(a.k==='move'){ const q=p.beds[a.b].pop(); p.beds[+code[1]].push(q); say(S,a.w,'move',{i:q.i,b:+code[1]}); }
  else if(a.k==='climb'&&c==='t'){ const i=parseInt(code.slice(1),36), q=S.trellis.leaf[i]; q.w=a.w; say(S,a.w,'climb',{at:i,g:q.g}); if(p.food[q.g]!=null){ p.food[q.g]++; say(S,a.w,'food',{f:q.g,n:1}); } else if(q.g) push(S,[{k:'ask',a:q.g==='e'?{k:'lay',w:a.w,at:'any'}:{k:'draw',w:a.w}}]); }
  else if(a.k==='yes'&&c==='y'){ if(a.brew){ p.food.n--; p.food.b--; p.food.h++; say(S,a.w,'brew',{}); }
    else if(a.extra!=null) push(S,[[{k:'toss',w:a.w},{k:'tray',w:a.w}],[{k:'give',w:a.w},{k:'lay',w:a.w,at:'any'}],[{k:'unlay',w:a.w},{k:'draw',w:a.w}]][a.extra].map(z => ({k:'ask',a:z}))); else push(S,a.L); }
  if(S.ask) S.cur=S.ask.w;
  return run(S);
}
function score(S,w){
  if(S.x&X.SHORT) return SHORT.score(S,w);
  const p=S.P[w], L=all(p), o={birds:0,aims:0,goals:p.goal,eggs:eggsOf(p),stored:0,swarm:0,trellis:S.trellis?longest(S,w):0};
  L.forEach(q => { o.birds+=C[q.c].pts; o.stored+=q.s; o.swarm+=q.u; });
  if(S.phase!=='setup') o.aims=p.aims.reduce((t,id) => t+AIMS.find(z => z.id===id).s(L,p),0);
  o.total=o.birds+o.aims+o.goals+o.eggs+o.stored+o.swarm+o.trellis; return o;
}
return {SEATS,FOODS,BEDS,X,TURNS,ROOM,EGGCOST,POWER,FACES,PLACE,PLACE4,target,alone,maxSeats,seatsOf,after,all,room,clone,rnd,seedOf,newGame,legal,apply,pays,packPay,openPay,canInvite,near,climbs,longest,score,eggsOf};
})();
