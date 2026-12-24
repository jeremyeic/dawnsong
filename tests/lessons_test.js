// The words of Dawnsong held against the engine: every power, question, happening, reason and lesson. Run by run_words.py, which adds ROUNDS and SOURCE (engine.js as text).
let bad=0, n=0; const seenFail={}, ok=(c,m) => { n++; if(!c){ bad++; if(!seenFail[m]&&Object.keys(seenFail).length<60) print('FAIL '+m); seenFail[m]=1; } return !!c; };
const J=JSON.stringify, nums=t => (t.match(/\d+/g)||[]).map(Number);
// no holes, no code names, no word the game doesn't use
const HOLE=/undefined|NaN|\bnull\b|\[object|\$\{|=>/, CODE=/\b(beds?|swarms?|swarmed|phones?|unlay|toss|tray|pow|cms|opt)\b/i;
function clean(t,m,o={}){
  if(!ok(typeof t==='string'&&t.length>0,m+': no words')) return; const c=t.match(HOLE)||t.match(CODE); ok(!c,`${m}: “${c&&c[0]}” in: ${t}`);
  ok(!/  |\s[.,?!]|\.\.|,,|: \.|\?\./.test(t),m+': loose punctuation: '+t); ok(!/\b1 (seeds|berries|grubs|eggs|cards|foods|points|turns|birds)\b|\b([02-9]|\d\d+) (seed|berry|grub|egg|card|food|point|turn|bird)\b(?! or)/.test(t),m+': one or many: '+t);
  if(!o.head) ok(/^[A-Z“0-9]/.test(t)&&/[.!?”]$/.test(t),m+': not a sentence: '+t); if(o.max) ok(t.length<=o.max,`${m}: ${t.length} characters: ${t}`); }
const every=[...new Set(SOURCE.slice(SOURCE.indexOf('function legal('),SOURCE.indexOf('// ---- the work stack')).match(/case '\w+'/g).map(s => s.slice(6,-1)))];
const happens=[...new Set([...SOURCE.matchAll(/say\(S,[^,]+,'(\w+)'/g)].map(m => m[1]))]; ok(every.length>12&&happens.length>17,'the engine’s questions and happenings were found: '+every.length+', '+happens.length);

// ---------- 1. powers ----------
let longest='', long=0;
for(const id in C){ const p=C[id].pow, m=C[id].name, t=DEEP.power(p); clean(t,m); clean(DEEP.line(p),m+' line'); clean(DEEP.power(p,true),m+' in full',{max:900}); if(t.length>longest.length) longest=t; if(t.length>90) long++; ok(t.length<=125,`${m}: ${t.length} characters is too long for a card: ${t}`); }
// what the engine can do, in every mix of two, at every moment
const EFF=[['food','s',1],['food','b',2],['food','*',1],['tray','g'],['tray','gs'],['egg','me',1],['egg','bed',2],['egg','any',1],['egg','cup',1],['egg','ledge',2],['draw',1],['draw',3],['store','f'],['swarm','hand'],['swarm','deck'],['hunt',60],['trade','*','*'],['pay','s'],['all',['draw',1]],['all',['food','b',1]],['all',['food','*',1]],['all',['tray','f']],['all',['egg','cup',1]],['again'],['move'],['invite']];
const known=[...new Set([...SOURCE.slice(SOURCE.indexOf('function effect('),SOURCE.indexOf('Unknown effect')).matchAll(/k==='(\w+)'/g)].map(m => m[1]))].filter(k => k!=='all'); ok(known.every(k => EFF.some(d => d[0]===k)),'every effect in the engine is tried: '+known.filter(k => !EFF.some(d => d[0]===k)));
const said={};
for(const on of ['visit','arrive','season','last']) for(const opt of [0,1]) for(const a of [null,...EFF]) for(const b of EFF){ const p={on,opt,do:a?[a,b]:[b]}, m=J(p), t=DEEP.power(p); clean(t,m); clean(DEEP.line(p),m); clean(DEEP.power(p,true),m); ok(/you may/i.test(t)||!opt,m+': has to say you may: '+t);
  if(!a){ const k=J(b), s=DEEP.line(p); ok(!said[on+opt+s]||said[on+opt+s]===k,`${k} and ${said[on+opt+s]} read the same`); said[on+opt+s]=k; } }
for(const w of ['canopy','meadow','shore','hunt','invite']) for(const d of EFF.filter(d => ['food','egg','draw','store'].includes(d[0])&&d[1]!=='*'||d[1]==='deck')){ const p={on:'watch',when:w,do:[d]}, t=DEEP.power(p); clean(t,J(p)); clean(DEEP.line(p),J(p)); clean(DEEP.power(p,true),J(p)); ok(/another player/.test(t)&&!/you may|your choice/i.test(t),'a watcher never asks: '+t); }
ok(new Set([null,...'visit arrive season last'.split(' ').map(on => ({on,do:[EFF[0]]}))].map(p => DEEP.power(p))).size===5,'each moment has its own words');

// ---------- 2. single effects, words against what the engine really does ----------
const id0=Object.keys(C).find(k => !C[k].pow&&C[k].eggs>2), at=(c,i) => ({c,i,e:1,s:0,u:0});
function wakeOne(pow,o={}){                                   // a bird with this power in the canopy, visited, every question answered with its first choice (or yes); only what that bird did counts
  const T='zz', keep=C[T]; C[T]={...C[id0],id:T,beds:'cms',sh:'cup',eggs:6,pow}; try{ let S=E.newGame({gid:'one',n:o.n||2,x:0}); S.phase='turn'; S.todo=[{k:'end'},{k:'wake',w:'A',i:900}]; for(const w of E.seatsOf(S)) S.P[w].beds=[[at(id0,800+w.charCodeAt(0))],[],[]]; S.P.A.beds=[[at(id0,901),{...at(T,900),e:0}],[at(id0,902)],[]]; for(const k of E.FOODS) S.P.A.food[k]=k===o.no?0:3; S.tray=['s','b','g','f','n']; if(o.top) S.deck.push(o.top); S.ask={k:'yes',w:'A',L:[]}; S.cur='A';
    const T0=E.clone(S); S=E.apply(S,'n'); const fx=[...S.fx]; while(S.ask&&S.ask.k!=='turn'){ S=E.apply(S,E.legal(S)[0]); fx.push(...S.fx); } const end=fx.findIndex(f => f.k==='season'||f.k==='goal'); return {S0:T0,S,fx:end<0?fx:fx.slice(0,end),q:E.all(S.P.A).find(q => q.i===900)}; } finally { if(keep) C[T]=keep; else delete C[T]; } }
const food=(R,w) => E.FOODS.reduce((t,f) => t+R.S.P[w].food[f]-R.S0.P[w].food[f],0), first=t => nums(t)[0];
for(const [f,k] of [['s',1],['b',2],['n',3]]){ const p={on:'visit',do:[['food',f,k]]}, R=wakeOne(p); ok(food(R,'A')===k&&first(DEEP.line(p))===k&&R.S.P.A.food[f]-R.S0.P.A.food[f]===k,'food '+f+k); }
for(const k of [1,2]){ const p={on:'visit',do:[['egg','me',k]]}, R=wakeOne(p); ok(R.q.e===k&&first(DEEP.line(p))===k,'eggs on itself '+k); const D={on:'visit',do:[['draw',k]]}, Q=wakeOne(D); ok(Q.fx.filter(f => f.k==='draw').length===k&&first(DEEP.line(D))===k,'cards '+k); }
{ const p={on:'visit',do:[['store','f'],['store','f']]}, R=wakeOne(p); ok(R.q.s===2&&/store 2 fish on this bird/i.test(DEEP.line(p)),'storing twice'); const d={on:'visit',do:[['swarm','deck'],['swarm','deck']]}, Q=wakeOne(d); ok(Q.q.u===2&&/top 2 cards/.test(DEEP.line(d)),'two into the flock'); }
{ const g={on:'visit',do:[['pay','s'],['egg','me',1]],opt:1}, Y=wakeOne(g), N=wakeOne(g,{no:'s'}); ok(Y.q.e===1&&N.q.e===0&&N.S.P.A.food.b===3,'paying: only that food, and nothing without it'); }
{ const p=k => ({on:'visit',do:[['hunt',k]]}), w=C[id0].w, hit=wakeOne(p(w+1),{top:id0}), miss=wakeOne(p(w),{top:id0}); ok(hit.q.u===1&&miss.q.u===0,'a hunter catches what is under its number, not at it'); }
{ const p={on:'visit',do:[['all',['food','b',1]]]}, R=wakeOne(p,{n:3}); ok(['A','B','C'].every(w => food(R,w)===1),'every player means you too'); const d={on:'visit',do:[['all',['draw',1]]]}, Q=wakeOne(d,{n:3}); ok(Q.fx.filter(f => f.k==='draw').length===3&&Q.fx.every(f => f.k!=='draw'||f.from==='d'),'everybody draws from the deck'); }
{ const p={on:'visit',do:[['trade','*','*']]}, R=wakeOne(p); ok(food(R,'A')===0,'a swap is one for one'); const S=E.newGame({gid:'t',n:1,x:0}); void S; }

// ---------- 3. random games, asking for words at every step ----------
let r=777; const rnd=() => { r=(Math.imul(r,1103515245)+12345)>>>0; return r/4294967296; }, pick=L => L[Math.floor(rnd()*L.length)], shuffled=L => L.map(v => [rnd(),v]).sort((a,b) => a[0]-b[0]).map(z => z[1]);
const NAMES=[null,{A:'You',B:'Mira',C:'Tom',D:'Ana',E:'Ole',F:'Kai',G:'Zoe'},{A:'Mira',B:'You'}], askSeen={}, fxSeen={}, yes={}; let steps=0, whys=0;
// everything seat w (null: anybody at the table) can't see, dealt again
function hide(S,w){ const T=E.clone(S), O=E.seatsOf(T).filter(v => v!==w), pool=shuffled([...T.deck,...O.flatMap(v => T.P[v].hand)]); for(const v of O) T.P[v].hand=T.P[v].hand.map(() => pool.pop()); T.deck=pool; const free=shuffled(AIMS.map(a => a.id)); for(const v of O) T.P[v].aims=T.P[v].aims.map(() => free.pop()); T.rng=(T.rng^0x5bd1e995)|0; T.disc=shuffled(T.disc); return T; }
const NOPE=S => { const L=new Set(E.legal(S)), all=['b0','b1','b2','b7','r','y','n','dd','d0','d1','d2','k000','k710','fs','fb','fg','ff','fn','fh','fz','fgs','m0','m1','m2','h01','t00','t05','t0h','zz','']; for(let b=0;b<3;b++) for(let j=0;j<5;j++) all.push('e'+b+j); for(const id of [...S.P[S.cur].hand.slice(0,3),'01']) for(let b=0;b<3;b++) all.push('i'+id+b+'0000'); return all.filter(c => !L.has(c)); };
function look(S,k){
  const w=S.cur, m=`${S.gid} n${S.n} x${S.x} v${S.v}`;
  if(S.ask){ const a=DEEP.ask(S), h=DEEP.prompt(S); askSeen[S.ask.k]=1; if(S.ask.k==='yes') yes[S.ask.brew?'brew':S.ask.extra!=null?'extra'+S.ask.extra:'power']=1; clean(a,m+' ask '+S.ask.k,{max:480}); clean(h,m+' prompt',{head:1,max:42}); ok(!/Choose one of the things/.test(a),m+' fell through');
    if(k%4===0){ const T=hide(S,null); ok(DEEP.ask(T)===a&&DEEP.prompt(T)===h,m+': the question gives a secret away ('+S.ask.k+')'); } }
  for(const f of S.fx){ fxSeen[f.k]=1; for(const N of NAMES){ const t=DEEP.did(S,f,N); clean(t,m+' did '+J(f)); if(k%4===0&&f.k!=='over') ok(DEEP.did(hide(S,null),f,N)===t,m+': '+f.k+' gives a secret away');
      if(f.k==='toss'&&!(N&&N[f.w]==='You')) ok(!t.includes(C[f.c].name),m+': names a card that was thrown away'); if(f.k==='draw'&&!f.c) ok(/a card from the deck/.test(t),m+': '+t); } }
  if(k%3===0||S.over) for(const v of E.seatsOf(S)){ const c=DEEP.can(S,v); for(const z of ['i','b0','b1','b2']) clean(c[z],`${m} can ${v} ${z}`,{max:620}); ok(J(DEEP.can(hide(S,v),v))===J(c),m+': what you can do gives a secret away'); 
    const p=S.P[v]; [0,1,2].forEach(b => { const N=E.POWER[b][p.beds[b].length], t=c['b'+b], room=E.all(p).reduce((s,q) => s+E.room(q),0); if(b!==1) ok(first(t)===N,`${m}: ${t} should start with ${N}`); else if(room) ok(first(t)===Math.min(N,room),`${m}: ${t} should start with ${Math.min(N,room)}`); }); }
  // reasons: none when it can be done, one when it can't
  if(S.ask&&k%3===0){ const L=E.legal(S); for(const c of L.length>40?[pick(L),pick(L),pick(L)]:L) ok(DEEP.why(S,c)==='',`${m}: ${c} is allowed, but: ${DEEP.why(S,c)}`); for(const c of NOPE(S)){ whys++; clean(DEEP.why(S,c),`${m} why ${c} at ${S.ask.k}`); }
    const p=S.P[w]; for(const id of new Set(p.hand)){ ok(!DEEP.lacks(p,C[id]).short===(E.pays(p,id).length>0),`${m}: what ${id} lacks`); if(S.ask.k==='turn') for(let b=0;b<3;b++){ const t=DEEP.why(S,{card:id,habitat:b}), can=L.some(c => c.startsWith('i'+id+b)); ok(can===(t===''),`${m}: ${id} in ${b}: ${t}`); if(t) clean(t,m+' why card'); } }
    const o=E.seatsOf(S).find(v => v!==w); if(o&&S.P[o].hand[0]) clean(DEEP.why(S,{card:S.P[o].hand[0],habitat:'canopy',w:o}),m+' why for another seat'); }
  steps++;
}
const X=[0,1,2,4,8,15,5,10,6,9];
for(const x of X) for(let s=1;s<=E.maxSeats(x);s++) for(let g=0;g<ROUNDS;g++){ let S=E.newGame({gid:`w${x}${s}${g}`,n:s,x}), k=0; look(S,0); if(x&4) ok(!!S.trellis,'a vine for bit 4');
  try{ while(!S.over){ const L=E.legal(S), inv=L.filter(c => c[0]==='i'); S=E.apply(S,inv.length&&rnd()<.6?pick(inv):pick(L.filter(c => c[0]!=='i'||S.ask.k==='more'))); look(S,++k); if(k>4000) throw new Error('too long'); } } catch(e){ ok(false,`${S.gid} n${s} x${x} v${S.v}: ${e.message} ${String(e.stack).split('\n').slice(0,2).join(' ')}`); } }
{ // a few things random play may never reach
  let S=E.newGame({gid:'rare',n:2,x:15}); for(const f of happens) if(!fxSeen[f]){ print('never happened in these games: '+f); fxSeen[f]=0; } }
const rare=every.filter(k => !askSeen[k]); for(const k of rare){ const S=E.newGame({gid:'r',n:2,x:15}); S.phase='turn'; S.P.A.beds[0]=[at(id0,1),at(id0,2)]; S.ask={k,w:'A',b:0,i:2,c:id0,at:'any'}; S.cur='A'; clean(DEEP.ask(S),'ask '+k); clean(DEEP.prompt(S),'prompt '+k,{head:1}); print('asked by hand, not in a game: '+k); }
for(const k of ['brew','extra0','extra1','extra2','power']) ok(yes[k],'never asked: yes or no, '+k);

// ---------- 4. who wakes, in the order the words promise ----------
{ let seen=0; for(let g=0;g<400&&seen<60;g++){ let S=E.newGame({gid:'wake'+g,n:2,x:g%2}); try{ for(let k=0;k<120&&!S.over;k++){ const L=E.legal(S), inv=L.filter(c => c[0]==='i'&&(S.ask.k==='turn')); if(S.ask.k==='turn'){ const w=S.cur; for(let b=0;b<3;b++){ const bed=S.P[w].beds[b], act=bed.filter(q => C[q.c].pow&&C[q.c].pow.on==='visit'); if(act.length<2||bed.some(q => C[q.c].pow&&C[q.c].pow.do.some(d => ['again','move','invite'].includes(d[0])))) continue; seen++;
        const text=DEEP.can(S,w)['b'+b], lamp=S.lamp===b&&bed[bed.length-1]===act[act.length-1]; let T=E.apply(S,'b'+b); const woke=[]; const grab=() => T.fx.forEach(f => { if(f.k==='wake'&&f.w===w) woke.push(f.i); }); grab(); while(T.ask&&T.ask.w===w&&T.ask.k!=='turn'&&!T.fx.some(f => f.k==='season')){ const M=E.legal(T); T=E.apply(T,M.includes('n')?'n':M[0]); grab(); }
        const want=act.map(q => q.i).reverse(); if(lamp) want.unshift(want[0]); if(T.season===S.season&&!T.over) ok(J(woke)===J(want),`order of waking ${woke} / ${want}`); let from=0; for(const q of [...act].reverse()){ const p=text.indexOf(C[q.c].name,from); ok(p>=0,`${text}: ${C[q.c].name} out of order`); from=p+1; } ok(lamp===/twice, because of the lamp/.test(text),'the lamp in: '+text); } }
      S=E.apply(S,inv.length&&rnd()<.7?pick(inv):pick(L)); } }catch(e){ ok(false,'waking: '+e.message); } } ok(seen>20,'enough rows to wake: '+seen); }

// ---------- 5. the guide ----------
const strip=h => h.replace(/<[^>]+>/g,' ').replace(/\s+/g,' '), VOID=new Set(['br']);
function page(h,m,extra){ const st=[]; let fine=true; for(const [,c,t] of h.matchAll(/<(\/?)([a-z0-9]+)[^>]*>/g)){ if(VOID.has(t)) continue; if(!c) st.push(t); else if(st.pop()!==t) fine=false; } ok(fine&&!st.length,m+': tags'); const x=strip(h).match(HOLE)||strip(h).match(CODE); ok(!x,`${m}: “${x&&x[0]}”: ${x&&strip(h).slice(Math.max(0,strip(h).search(x[0])-60),strip(h).search(x[0])+60)}`); ok(!/style=|<script|href|src=|\son\w+=/i.test(h),m+': no styles, scripts or links'); ok([...h.matchAll(/<([a-z0-9]+)/g)].every(z => ('section h3 h4 p ul li table thead tbody tr th td b div '+(extra||'')).split(' ').includes(z[1])),m+': simple tags only'); }
for(let x=0;x<16;x++) for(const s of [1,2,3,E.maxSeats(x)]){ const h=GUIDE.html({x,n:s}), m=`guide x${x} n${s}`; page(h,m); ok(GUIDE.toc.every(t => h.split(`id="${t.id}"`).length===2&&t.title),m+': every heading once'); for(const [b,name] of [[1,'Lamplight'],[2,'The Hive'],[4,'The Trellis'],[8,'The Long Table']]) ok(!!(x&b)===h.includes(`<h4>${name}</h4>`)&&h.includes(name),m+': '+name); }
ok(GUIDE.html().length>5000&&GUIDE.html({x:0,n:2})===GUIDE.html(),'html() with nothing');
const T0=strip(GUIDE.html({x:0,n:2})), T8=strip(GUIDE.html({x:8,n:4})), says=(t,w=T0) => ok(w.includes(t),'the guide says: '+t);
says('You get 5 birds, 5 foods (1 of each) and 2 secret aims'); { const S=E.newGame({gid:'q',n:2,x:0}); ok(S.P.A.hand.length===5&&S.P.A.aims.length===2&&E.FOODS.every(f => S.P.A.food[f]===1)&&S.show.length===3&&S.tray.length===5&&S.goals.length===4,'how a game starts'); const T=E.apply(S,'k330'); ok(T.P.A.hand.length===2&&E.FOODS.reduce((t,f) => t+T.P.A.food[f],0)===3&&!E.legal(S).includes('k370')&&T.P.A.aims.length===1,'each bird you keep costs 1 food'); }
says('It holds 5 foods'); ok(E.newGame({gid:'q',n:2,x:8}).tray.length===7&&T8.includes('It holds 7 foods')&&T8.includes('holds 7 foods instead of 5'),'the bigger stone'); says('That makes 26 turns'); says('Each has room for 5 birds'); says('Turns each '+E.TURNS.join(' ')); says('Eggs '+E.EGGCOST.join(' ')); says('Food '+E.POWER[0].join(' ')); says('Eggs '+E.POWER[1].join(' ')); says('Cards '+E.POWER[2].join(' '));
{ // season goals, counted by the engine: two first, then third; and four at the long table
  const count=(L,x) => { const S=E.newGame({gid:'g',n:L.length,x}); Object.assign(S,{phase:'turn',goals:['0','0','0','0'],todo:[{k:'tally'}],ask:{k:'yes',w:'A',L:[]},cur:'A'}); L.forEach((k,i) => { S.P[E.SEATS[i]].beds[0]=Array.from({length:k},(_,j) => at(id0,i*9+j+1)); }); return S; }, pts=(L,x=0,s=0) => { const S=count(L,x); S.season=s; const T=E.apply(S,'n'); return Object.values(T.won[0].pts); };
  ok(J(pts([3,3,1]))===J([4,4,1])&&T0.includes('You and Mira are both first and get 4 points each. Second place is skipped, so Tom is third and gets 1.'),'the example about sharing a place: '+pts([3,3,1])); ok(J(pts([2,0]))===J([4,0]),'none is no points'); ok(J(pts([1]))===J([4]),'alone, 1 is enough for first place'); 
  for(let s=0;s<4;s++){ const L=pts([4,3,2,1],8,s); ok(T8.includes([s+1,...L].join(' ')),`season ${s+1}, four places: ${L}`); ok(T0.includes([s+1,...L.slice(0,3)].join(' ')),`season ${s+1}, three places`); } ok(J(pts([4,3,2,1]))===J([4,2,1,0]),'no fourth place without the long table'); }
{ const S=E.newGame({gid:'h',n:2,x:2}); S.P.A.food.h=5; Object.assign(S,{phase:'turn',todo:[{k:'tally'}],ask:{k:'yes',w:'A',L:[]},cur:'A'}); ok(E.apply(S,'n').P.A.food.h===2,'2 jars of honey are kept'); const p={food:{s:0,b:0,g:0,f:0,n:0,h:1}}; ok(E.pays(p,Object.keys(C).find(k => /^[sbgfn]$/.test(C[k].cost))).length===1,'1 honey pays for any 1 food'); }
{ const p={food:{s:1,b:1,g:0,f:1,n:0,h:0}}, two=Object.keys(C).find(k => C[k].cost==='ff'); if(two) ok(E.pays(p,two).includes('111000')||E.pays(p,two).some(k => k[0]==='1'&&k[1]==='1'&&k[3]==='1'),'2 other foods stand in for 1'); }
for(const s of [1,2,5]){ const v=E.newGame({gid:'v',n:s,x:4}).trellis, t=strip(GUIDE.html({x:4,n:s})); ok(t.includes(`${v.leaf.length/v.cols} rows high and ${v.cols} leaves wide`),'the size of the vine for '+s); }
{ const L=T0.match(/In all: (\d+) points/), z=T0.match(/That’s (\d+) for the birds. There are (\d+) eggs, (\d+) stored seeds and a flock of (\d+), and season goals brought (\d+)/); ok(L&&z&&z.slice(1).reduce((a,b) => a+ +b,0)===+L[1],'the scoring example adds up'); const S=E.newGame({gid:'w',n:2,x:0}); ok(S.P.A.aims.length===2,'aims'); }
{ // alone nobody looks on
  const w=Object.keys(C).find(k => C[k].pow&&C[k].pow.on==='watch'&&C[k].pow.when==='canopy'); let S=E.newGame({gid:'solo',n:1,x:0}); S=E.apply(S,'k000'); S.P.A.beds[2]=[at(w,5)]; ok(!E.apply(S,'b0').fx.some(f => f.k==='wake'),'alone, birds that look on never wake'); }
// every aim and goal a page names must really count the bird: put four of it in a real, otherwise empty garden and count again
{ const T=E.newGame({n:2,gid:'recount',x:15}), bare={...T.P.A,hand:[],beds:[[],[],[]],food:{s:0,b:0,g:0,f:0,n:0,h:0}}, uses={};
  for(const id in C){ const c=C[id], h=GUIDE.card(id).replace(/<[^>]+>/g,'\n'), has=k => c.pow&&c.pow.do.some(d => k.includes(d[0]==='all'?d[1][0]:d[0]));
    const named=[...AIMS.map(z => [z.name,z.s,/Aims that count it: ([^\n]*)/]),...GOALS.map(z => ['“'+z.t+'”',z.n,/Season goals that count it: ([^\n]*)/])].filter(([t,,re]) => { const m=h.match(re); return m&&m[1].includes(t); });
    for(const [t,f] of named){ uses[t]=(uses[t]||0)+1; const best=Math.max(...[...c.beds].map(k => { const beds=[[],[],[]]; beds['cms'.indexOf(k)]=[0,1,2,3].map(i => ({c:id,i,e:c.eggs,s:has(['store'])?1:0,u:has(['swarm','hunt'])?1:0})); return f([].concat(...beds),{...bare,beds}); })), none=f([],bare);
      ok(best>none,`${c.name}: “${t}” counts it (${none} without, ${best} with)`); } }
  for(const t in uses) ok(uses[t]<CARDS.length*.7,`“${t}” is named on ${uses[t]} of ${CARDS.length} pages, which says nothing`); }
const none=[]; for(const id in C){ const h=GUIDE.card(id); page(h,'page of '+C[id].name,'button'); ok(h.includes(DEEP.power(C[id].pow,true).split(' ').slice(0,6).join(' ')),'the page of '+C[id].name+' tells its power'); ok(!h.includes(`data-c="${id}"`),C[id].name+' doesn’t go well with itself'); if(!GUIDE.facts[C[id].name]) none.push(C[id].name); }
const names=new Set(Object.values(C).map(c => c.name)), lost=Object.keys(GUIDE.facts).filter(k => !names.has(k)); ok(!lost.length,'facts about birds that aren’t in the game: '+lost); for(const k in GUIDE.facts){ const f=GUIDE.facts[k]; clean(f.replace(/[“”]/g,''),'fact about '+k,{max:230}); ok((f.match(/[.!?](\s|$)/g)||[]).length<=3,'the fact about '+k+' is long'); } ok(new Set(Object.values(GUIDE.facts)).size===Object.keys(GUIDE.facts).length,'no fact twice');

// ---------- 6. the lessons ----------
const PLACES=/^(garden|hand|basket|aim|turns|ask|score|food|mist|card:\w\w|bed:[0-2]|bird:[0-2]:[0-4]|food:[sbgfn]|wader:[0-2]|stone:[0-3])$/, sentences=t => t.split(/[.!?]+[”]?(?:\s|$)/).filter(Boolean).length;
ok(LESSONS.length===3&&new Set(LESSONS.map(l => l.id)).size===3,'three lessons'); const taught=new Set();
for(const L of LESSONS){ const st=L.steps; if(!ok(st.length>9&&st.length<20&&!L.broken,`${L.id}: ${st.length} steps, ${L.broken||'fine'}. If the card list changed, run: run_words.py find`)) continue; let S=E.newGame({gid:L.gid,n:L.n,x:L.x});
  L.start.forEach((c,i) => { ok(E.legal(S).includes(c),`${L.id}: start ${i}`); S=E.apply(S,c); }); ok(S.cur==='A',L.id+': starts with the player');
  st.forEach((s,i) => { const m=`${L.id} ${i+1}`; clean(s.say,m,{max:260}); ok(sentences(s.say)<=5,m+': too long'); ok(PLACES.test(s.at),`${m}: no such place ${s.at}`); ok(!/\b(two|three|four|five|six|seven|eight|nine|ten)\b/i.test(s.say),m+': amounts are digits'); const q=nums(s.say), have=s.now.filter(z => typeof z!=='boolean'); ok(J(q)===J(have),`${m}: the words say ${q}, the engine says ${have}: ${s.say}`); s.now.forEach((z,j) => { if(typeof z==='boolean') ok(z,`${m}: fact ${j+1} doesn’t hold`); });
    if(s.want){ const c=s.want; if(!ok(E.legal(S).includes(c)&&S.cur==='A',`${m}: not legal: ${c}`)) return; taught.add(S.ask.k==='turn'?c[0]+(c[0]==='b'?c[1]:''):S.ask.k); const point={b:'bed:'+c[1],i:'card:'+c.slice(1,3),h:'card:'+c.slice(1),e:`bird:${c[1]}:${c[2]}`,f:S.ask.k==='give'?'basket':'food:'+c[1],d:c==='dd'?'mist':'wader:'+c[1],k:'hand',y:'ask',n:'ask'}[c[0]]; ok(s.at===point,`${m}: points at ${s.at}, not ${point}`); S=E.apply(S,c); } else ok(!s.reply.length,m+': a reply to nothing');
    s.reply.forEach(c => { ok(S.cur!=='A'&&E.legal(S).includes(c),`${m}: reply ${c}`); S=E.apply(S,c); }); ok(S.over||S.cur==='A',m+': the player goes on'); }); }
{ const S=LESSONS.map(l => l.start.concat(...l.steps.map(s => [s.want,...s.reply])).filter(Boolean).reduce((T,c) => E.apply(T,c),E.newGame({gid:l.gid,n:l.n,x:l.x}))); ok(S[2].over&&S[2].over.win.join()==='A','the last lesson is won'); ok(E.all(S[0].P.A).length===3&&S[1].P.A.beds[0].length===3,'the gardens the lessons talk about'); }
for(const k of ['keep','b0','b1','b2','i','tray','lay','unlay','draw','yes','toss']) ok(taught.has(k),'no lesson teaches '+k);

print(`${Object.keys(C).length} birds · ${steps} steps of random games · ${whys} reasons · questions seen ${Object.keys(askSeen).length} of ${every.length} · happenings ${Object.values(fxSeen).filter(Boolean).length} of ${happens.length}`);
print(`longest power: ${longest.length} characters (“${longest}”), ${long} over 90`); if(none.length) print(none.length+' birds have no fact yet: '+none.join(', '));
print(n+' checks'); print(bad?bad+' FAILED':'all passed');
