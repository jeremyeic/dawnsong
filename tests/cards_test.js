// The card list checked against what the engine can really do. Needs cards.js, art.js and engine.js.
let bad=0; const no=(id,m)=>{ bad++; if(bad<40) print('FAIL '+id+': '+m); };
const NEST=['cup','hollow','scrape','ledge','any'], FOOD='sbgfn', LAY=['any','cup','hollow','scrape','ledge'];
const WHEN=['canopy','meadow','shore','hunt','invite'], ON=['visit','arrive','watch','season','last'];
const num=(v,a,b)=>Number.isInteger(v)&&v>=a&&v<=b, food1=f=>typeof f==='string'&&f.length===1&&FOOD.includes(f);
function effectOk(d,pw,c){                                  // null, or what is wrong
  const [k,u,n]=d;
  switch(k){
    case 'food': return (u==='*'?n===1:food1(u)&&num(n,1,3))?null:'food';
    case 'tray': return typeof u==='string'&&u.length&&[...u].every(f=>FOOD.includes(f))?null:'tray';
    case 'egg': return ['me','bed',...LAY].includes(u)&&num(n,1,3)?null:'egg';
    case 'draw': return num(u,1,3)?null:'draw';
    case 'store': return food1(u)?null:'store';
    case 'swarm': return u==='hand'||u==='deck'?null:'swarm';
    case 'hunt': return num(u,20,150)?null:'hunt';
    case 'trade': return u==='*'&&n==='*'?null:'trade is always any for any';
    case 'all': return ['food','draw','tray'].includes(u[0])||u[0]==='egg'&&LAY.includes(u[1])?effectOk(u,pw,c):'all with '+u[0]+' does nothing';
    case 'again': return pw.on==='visit'?null:'again outside a visit';
    case 'move': return c.beds.length>1?null:'move with one habitat';
    case 'invite': return pw.on==='arrive'||pw.on==='visit'?null:'invite';
    case 'pay': return food1(u)?null:'pay needs a named food';
  }
  return 'unknown effect '+k;
}
// 1. the data
CARDS.forEach((a,i)=>{
  const id=a[0], c=C[id], want=(i+1).toString(36).padStart(2,'0');
  if(id!==want) no(id,'out of order, expected '+want);
  if(a.length<10||a.length>11) no(id,'has '+a.length+' fields');
  if(!c.name||c.name.length>26) no(id,'name'); if(!/^[A-Z][a-z]+ [a-z-]+$/.test(c.latin)) no(id,'latin '+c.latin);
  if(!num(c.w,5,370)) no(id,'wingspan'); if(!/^c?m?s?$/.test(c.beds)||!c.beds) no(id,'beds '+c.beds);
  if(!/^[sbgfn*]{0,3}$/.test(c.cost)) no(id,'cost '+c.cost);                  // the pay code holds three letters at most
  if(!num(c.pts,0,9)) no(id,'points'); if(!NEST.includes(c.sh)) no(id,'nest'); if(!num(c.eggs,1,6)) no(id,'eggs'); if(![0,1,2,4,16].includes(c.x)) no(id,'expansion');      // 16: ordinary birds, in every new game
  const pw=c.pow; if(pw===undefined) no(id,'pow missing'); if(!pw) return;
  if(!ON.includes(pw.on)) no(id,'on '+pw.on); if(!Array.isArray(pw.do)||!pw.do.length||pw.do.length>4) no(id,'do');
  pw.do.forEach(d=>{ const e=effectOk(d,pw,c); if(e) no(id,e); });
  if(pw.do.some((d,i)=>i&&d[0]==='pay')) no(id,'gains first and pays afterwards');   // a price goes first, or somebody without the food gets the gain for nothing
  if(pw.on==='watch'){
    if(!WHEN.includes(pw.when)) no(id,'when '+pw.when); if(pw.opt) no(id,'a watcher cannot be asked');
    pw.do.forEach(d=>{ if(!(d[0]==='food'&&d[1]!=='*'||d[0]==='egg'||d[0]==='draw'||d[0]==='store'||d[0]==='swarm'&&d[1]==='deck')) no(id,'a watcher cannot '+d[0]); });
  } else if(pw.when) no(id,'when without watch');
});
for(const k of ['name','latin']){ const seen={}; CARDS.forEach(a=>{ const v=C[a[0]][k]; if(seen[v]) no(a[0],k+' already used by '+seen[v]); seen[v]=a[0]; }); }
for(const [L,what] of [[GOALS,'goal'],[AIMS,'aim']]){ const seen={}; L.forEach((g,i)=>{ if(g.id!==i.toString(36)) no(what+' '+g.id,'out of order'); if(seen[g.t]) no(what+' '+g.id,'same words twice'); seen[g.t]=1; if(![0,1,2,4].includes(g.x||0)) no(what+' '+g.id,'expansion'); if(!g.t||typeof (g.n||g.s)!=='function'||what==='aim'&&!g.name) no(what+' '+g.id,'fields'); }); }
// 2. the descriptions the painter and the 3D valley read
const BEAKS=['cone','thin','dagger','stout','tiny','curve','up','duck','hook','parrot','bent','chisel','cross','horn','needle','pouch','puffin','shoe','shovel','skim','spoon','toucan','stork'];
const TAILS=['square','fork','stream','wedge','plume','round','tip','cock','bustle','curl','fan','lyre','racket','train','sylph','spatule','paddle','cross','steps','flare','pins','curlwires','discwires'], hex=v=>/^#[0-9a-f]{6}$/i.test(v), nums=(a,n)=>Array.isArray(a)&&a.length>=n&&a.slice(0,n).every(v=>typeof v==='number'&&isFinite(v));
const MARKS=new Set();
for(const id in C){ const s=ART.SP[id]; if(!s){ no(id,'no description'); continue; }
  if(!nums(s.b,3)||!nums(s.n,4)||!(s.h>5&&s.h<40)||!nums(s.t,2)||!TAILS.includes(s.t[2])||!(s.l>=0&&s.l<130)) no(id,'build'); if(!BEAKS.includes(s.k[0])||!(s.k[1]>0)||!hex(s.k[2])) no(id,'beak '+s.k); if(!hex(s.lc)) no(id,'leg colour');
  for(const k of 'kyrhwet') if(!hex(s.c[k])) no(id,'colour '+k); const m={}; s.m.forEach(q=>{ if(!hex(q[1])) no(id,'mark '+q); if(m[q[0]]) no(id,'mark twice '+q[0]); m[q[0]]=1; MARKS.add(q[0]); }); for(const k of ['i','tip']) if(s[k]&&!hex(s[k])) no(id,k); }
for(const id in ART.SP) if(!C[id]) no(id,'a description for no card');
// 3. every power, woken in a real game: the bird goes to a player who has every food, and must be seen to wake and do something
const count=S=>S.deck.length+S.disc.length+S.under.length+S.show.filter(Boolean).length+S.todo.filter(t=>t.k==='place').length+E.seatsOf(S).reduce((t,w)=>t+S.P[w].hand.length+E.all(S.P[w]).length,0);
let r=7; const pick=L=>{ r=(Math.imul(r,1103515245)+12345)>>>0; return L[Math.floor(r/4294967296*L.length)]; };
const DID={food:1,egg:1,draw:1,store:1,swarm:1,hunt:1,move:1,invite:1,pay:1};
function tryOut(id,b,round){
  const c=C[id], pw=c.pow; let S=E.newGame({gid:id+round,n:2,x:c.x|16}), me=null, woke=0, did=0, turns=0, closing=false; const ends=pw.on==='season'||pw.on==='last';
  while(S.ask.k==='keep') S=E.apply(S,'kvv0');
  const w=S.on, p=S.P[w], n=count(S), pull=k=>{ let i=S.deck.indexOf(k); if(i>=0){ S.deck.splice(i,1); return 1; } i=S.show.indexOf(k); if(i>=0){ S.show[i]=S.deck.pop(); return 1; } const o=E.seatsOf(S).find(z=>S.P[z].hand.includes(k)); if(!o) return 0; S.P[o].hand.splice(S.P[o].hand.indexOf(k),1,S.deck.pop()); return 1; };
  if(!pull(id)) throw new Error('not in the game'); p.hand.push(id);
  for(const v of E.seatsOf(S)) for(const f of E.FOODS) S.P[v].food[f]=2;
  for(const k of ['02','0e','01','08','0q']) if(k!==id&&C[k].beds.includes('cms'[b])&&p.beds[b].length<2&&pull(k)) p.beds[b].push({c:k,i:S.nid++,e:1,s:0,u:0});   // neighbours: room for eggs, something to repeat
  const go=code=>{ S=E.apply(S,code); for(const e of S.fx){ if(e.k==='invite'&&e.c===id&&me==null){ me=e.i; if(pw.on==='arrive') woke++; } else { if(e.k==='wake'&&e.i===me) woke++; if(woke&&DID[e.k]) did++; } } if(count(S)!==n) throw new Error('cards lost or made'); };
  const settle=()=>{ for(let k=0;S.phase!=='over'&&S.ask.k!=='turn'&&k<300;k++){ const L=E.legal(S); go(L.includes('y')?'y':pick(L)); } };
  const code=E.legal(S).find(z=>z.startsWith('i'+id+b)); if(!code) throw new Error('could not be invited to '+b);
  if(pw.on==='last') S.season=3; go(code); settle();
  if(ends) for(const v of E.seatsOf(S)) S.P[v].left=Math.min(S.P[v].left,1);        // straight to the season's end
  while(S.phase!=='over'&&turns++<60&&!(woke&&did)){
    const L=E.legal(S), k=WHEN.indexOf(pw.when), want=pw.on==='visit'&&S.on===w?'b'+b:pw.on==='watch'&&S.on!==w&&k<3?'b'+k:null, quiet=L.filter(z=>z[0]!=='i');
    closing=ends&&E.seatsOf(S).reduce((n,v)=>n+S.P[v].left,0)<=1; go(want||pick(pw.when==='invite'||pw.when==='hunt'?L:quiet)); settle(); }
  return [woke,did];
}
for(const id in C){ const c=C[id]; if(!c.pow) continue; let woke=0, did=0;
  for(let k=0;k<20&&!(woke&&did);k++) for(let b=0;b<3;b++) if(c.beds.includes('cms'[b])) try { const [a,d]=tryOut(id,b,k); woke+=a; did+=d; } catch(e){ no(id,'broke: '+e.message); k=99; }
  if(!woke) no(id,'never woke'); else if(!did) no(id,'woke and did nothing'); }
// 4. goals and aims that read rows, neighbours and nests, over two small gardens counted by hand from their words
{ let k=0; const made=[], B=(sh,w,cost,pts,beds,on,e,room)=>{ const id='zz'+k++; made.push(id); C[id]={id,sh,w,cost,pts,beds,eggs:room||4,x:0,pow:on?{on,do:[['draw',1]]}:null}; return {c:id,i:900+k,e,s:0,u:0}; };
  const garden=(beds,hand,food)=>({beds,hand,food:{s:0,b:0,g:0,f:0,n:0,h:0,...food},aims:[],left:0,goal:0}), val=(L,id,p)=>{ const g=L.find(z=>z.id===id); return (g.n||g.s)([].concat(...p.beds),p); };
  const one=garden([[B('scrape',20,'gs',1,'c','visit',3),B('scrape',60,'g',5,'cm','visit',2),B('cup',140,'gb',2,'c','arrive',1)],[B('ledge',150,'s',4,'m',null,0),B('scrape',24,'ss',0,'ms','last',4),B('scrape',24,'f',3,'m','visit',1)],[B('ledge',90,'ff',6,'s','season',1)]],['01','05'],{s:1,h:2});
  const two=garden([[B('hollow',30,'b',2,'c','visit',5,5)],[],[]],[],{n:3});
  const want={g:{0:[3,1],1:[4,0],2:[2,0],6:[4,5],7:[3,5],9:[3,0],a:[3,0],b:[2,0],c:[9,5],e:[3,0],h:[2,0],i:[2,0],k:[4,1],l:[3,1],m:[6,5],r:[4,3]},
    a:{0:[6,0],1:[9,0],2:[6,3],4:[0,0],5:[1,0],6:[0,3],8:[4,0],9:[6,0],d:[6,0],e:[8,0],f:[5,0],g:[2,2],h:[6,0],l:[4,2],q:[4,0],v:[8,0]}};
  for(const [L,w,n] of [[GOALS,want.g,'goal'],[AIMS,want.a,'aim']]) for(const id in w) [one,two].forEach((p,i)=>{ const got=val(L,id,p); if(got!==w[id][i]) no(n+' '+id,'"'+L.find(z=>z.id===id).t+'" gives '+got+' in garden '+(i+1)+', counted by hand '+w[id][i]); });
  made.forEach(id=>delete C[id]); }
// 5. the spread, for reading
const by=(x,f)=>{ const o={}; CARDS.forEach(a=>{ if(C[a[0]].x!==x) return; for(const k of [].concat(f(C[a[0]]))) o[k]=(o[k]||0)+1; }); return JSON.stringify(o).replace(/"/g,''); };
print(CARDS.length+' birds: '+[0,16,1,2,4].map(x=>'x'+x+' '+CARDS.filter(a=>(a[10]||0)===x).length).join(', ')+'; '+GOALS.length+' goals, '+AIMS.length+' aims');
for(const [x,w] of [[0,'first birds (0):'],[16,'more birds (16):']]){                         // a new game has both
  print('  '+w+' habitats '+by(x,c=>[...c.beds])+' nests '+by(x,c=>c.sh)); print('    foods '+by(x,c=>[...new Set(c.cost)])+' food to pay '+by(x,c=>c.cost.length)+' when '+by(x,c=>c.pow?c.pow.on:'none'));
  const n=ok=>CARDS.filter(a=>(a[10]||0)===x&&ok(a[3])).length; print('    wings: under 25 cm '+n(w=>w<25)+', 25 to 39 '+n(w=>w>24&&w<40)+', 40 to 100 '+n(w=>w>39&&w<101)+', over a metre '+n(w=>w>100)+'; points '+by(x,c=>c.pts)); }
print('  '+MARKS.size+' kinds of marking'); print(bad?bad+' FAILED':'all passed');
