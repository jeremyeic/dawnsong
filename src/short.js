// ===== THE SHORT GAME (x bit 32, with goals 64): one row of six birds, cards that are a bird or a food, no seasons. =====
// The rules are in DESIGN.md. Needs cards.js and engine.js; E.newGame, legal, apply, score and pays hand over to SHORT for these games.
// A short card: id, the bird that lends name, picture and song, cost (s b g f, * any, e an egg), points, eggs it can hold, its power.
// Every turn (visit): take fs | flock fs | bird 1 | hunt cm | egg where 1 | eggs nest 1 (each such bird) | gift n (a food off the pile) |
//   draw n (a bird off the pile) | swarm deck/hand | pay food/e (then the rest) | all gift/draw/nest (everybody, never a question)
// Always: wild f (powers that look for f take any food) | any f (f pays for any food) | less 1 (birds cost 1 food less) | eggless 1 |
//   take 1 (one more card) | lay 1 (one more egg) | egged 1 (birds arrive with an egg) | welcome 1 (a food for each bird invited) | wing cm
const SHORT_CARDS = [
  ['p0','06','g',3,4,{on:'visit',do:[['take','g']]}],                                           // Robin
  ['p1','05','f',4,2,{on:'visit',do:[['take','f']]}],                                           // Kingfisher
  ['p2','01','s',3,3,{on:'visit',do:[['take','s']]}],                                           // Goldfinch
  ['p3','0h','b',3,3,{on:'visit',do:[['take','b']]}],                                           // Waxwing
  ['p4','34','bbb',6,3,{on:'visit',do:[['take','*']]}],                                         // Toco Toucan
  ['p5','6i','b*',3,3,{on:'visit',do:[['take','bs']]}],                                         // Keel-billed Toucan
  ['p6','77','s',2,3,{on:'visit',do:[['take','sb']]}],                                          // Blue Jay
  ['p7','76','g',2,3,{on:'visit',do:[['take','gs']]}],                                          // Green Jay
  ['p8','0g','b',1,3,{on:'visit',do:[['take','b'],['egg','right',1]]}],                         // Rainbow Lorikeet
  ['p9','1z','ff',5,2,{on:'visit',do:[['take','f'],['take','f']]}],                             // Roseate Spoonbill
  ['pa','6o','g',2,5,{on:'visit',do:[['take','gs']]}],                                          // Purple Gallinule
  ['pb','7e','gg',1,5,{on:'visit',do:[['take','g'],['egg','me',1]]}],                           // Rainbow Bee-eater
  ['pc','0o','bbb',3,2,{on:'visit',do:[['take','b'],['egg','any',1]]}],                         // Resplendent Quetzal
  ['pd','32','ss',3,2,{on:'visit',do:[['take','s'],['take','b']]}],                             // Scarlet Macaw
  ['pe','6j','b',2,3,{on:'visit',do:[['take','bg']]}],                                          // Collared Aracari
  ['pf','4l','g*',3,3,{on:'visit',do:[['take','g'],['hunt',30]]}],                              // Kookaburra
  ['pg','5h','*',2,2,{on:'visit',do:[['take','*']]}],                                           // Malachite Sunbird
  ['ph','0u','se',2,2,{on:'visit',do:[['take','s'],['take','g']]}],                             // Common Crane
  ['pi','2y','f',1,2,{on:'visit',do:[['take','f'],['egg','left',1]]}],                          // Blue-footed Booby
  ['pj','1h','gg',4,4,{on:'visit',do:[['flock','g']]}],                                         // Bee-eater
  ['pk','0s','ff',4,2,{on:'visit',do:[['flock','f']]}],                                         // Osprey
  ['pl','10','sss',6,2,{on:'visit',do:[['flock','s']]}],                                        // Hawfinch
  ['pm','5q','bb',4,2,{on:'visit',do:[['flock','b']]}],                                         // Green Honeycreeper
  ['pn','20','fg',3,3,{on:'visit',do:[['flock','fg']]}],                                        // Scarlet Ibis
  ['po','69','sb',2,3,{on:'visit',do:[['flock','sb']]}],                                        // Blue-and-yellow Macaw
  ['pp','40','gs',3,4,{on:'visit',do:[['flock','gs']]}],                                        // Superb Starling
  ['pq','2s','fff',6,2,{on:'visit',do:[['flock','f'],['take','f']]}],                           // Dalmatian Pelican
  ['pr','7f','gge',4,3,{on:'visit',do:[['flock','g'],['take','g']]}],                           // Southern Carmine Bee-eater
  ['ps','6a','sss',5,3,{on:'visit',do:[['flock','s'],['take','s']]}],                           // Sun Parakeet
  ['pt','7g','bbb',4,3,{on:'visit',do:[['flock','b'],['take','b']]}],                           // Red-crested Turaco
  ['pu','4s','sbe',3,2,{on:'visit',do:[['flock','*']]}],                                        // Victoria Crowned Pigeon
  ['pv','71','ffe',5,3,{on:'visit',do:[['flock','f']]}],                                        // Painted Stork
  ['pw','1y','*e',2,1,{on:'visit',do:[['flock','*']]}],                                         // Greater Flamingo
  ['px','4o','s',1,5,{on:'visit',do:[['egg','me',1]]}],                                         // Budgerigar
  ['py','02','g',0,6,{on:'visit',do:[['egg','me',1]]}],                                         // Wren
  ['pz','44','ss',3,5,{on:'visit',do:[['egg','me',1]]}],                                        // Ostrich
  ['q0','4u','s',2,4,{on:'visit',do:[['egg','left',1]]}],                                       // Gouldian Finch
  ['q1','7b','g',3,3,{on:'visit',do:[['egg','right',1]]}],                                      // Splendid Fairywren
  ['q2','2v','f',3,1,{on:'visit',do:[['egg','left',1]]}],                                       // Emperor Penguin
  ['q3','7q','sg',1,5,{on:'visit',do:[['egg','any',1]]}],                                       // Lady Amherst’s Pheasant
  ['q4','4b','bg',1,5,{on:'visit',do:[['egg','any',1]]}],                                       // Himalayan Monal
  ['q5','25','s',1,4,{on:'visit',do:[['egg','hollow',1]]}],                                     // Mandarin Duck
  ['q6','7a','sb',2,5,{on:'visit',do:[['egg','hollow',1]]}],                                    // Wood Duck
  ['q7','41','ss',3,4,{on:'visit',do:[['egg','cup',1]]}],                                       // Village Weaver
  ['q8','3n','gb',2,4,{on:'visit',do:[['egg','cup',1]]}],                                       // Baltimore Oriole
  ['q9','1l','se',2,5,{on:'visit',do:[['egg','scrape',1]]}],                                    // Golden Pheasant
  ['qa','30','ff',5,2,{on:'visit',do:[['egg','ledge',1]]}],                                     // Inca Tern
  ['qb','7s','sbe',3,2,{on:'visit',do:[['eggs','ledge',1]]}],                                   // Nicobar Pigeon
  ['qc','3j','gbe',0,4,{on:'visit',do:[['eggs','hollow',1]]}],                                  // Eastern Bluebird
  ['qd','6t','b*e',3,2,{on:'visit',do:[['eggs','cup',1]]}],                                     // Crimson Topaz
  ['qe','74','sse',5,5,{on:'visit',do:[['eggs','scrape',1]]}],                                  // African Pygmy Goose
  ['qf','1o','g**',4,2,{on:'visit',do:[['hunt',80]]}],                                          // Golden Eagle
  ['qg','3w','gg*',4,1,{on:'visit',do:[['hunt',105]]}],                                         // Harpy Eagle
  ['qh','04','g*',3,3,{on:'visit',do:[['hunt',60]]}],                                           // Peregrine
  ['qi','54','gg',3,4,{on:'visit',do:[['hunt',50]]}],                                           // Snowy Owl
  ['qj','53','ggg',5,2,{on:'visit',do:[['hunt',75]]}],                                          // Eurasian Eagle-Owl
  ['qk','51','ffe',4,2,{on:'visit',do:[['hunt',90]]}],                                          // White-tailed Eagle
  ['ql','3q','g',3,4,{on:'visit',do:[['hunt',30]]}],                                            // Greater Roadrunner
  ['qm','3x','g*e',3,2,{on:'visit',do:[['hunt',45],['take','g']]}],                             // Secretarybird
  ['qn','52','bbe',4,2,{on:'visit',do:[['hunt',35],['take','b']]}],                             // Great Hornbill
  ['qo','0b','s',0,3,{on:'visit',do:[['swarm','deck']]}],                                       // Barnacle Goose
  ['qp','3l','g',1,3,{on:'visit',do:[['swarm','deck']]}],                                       // Red-winged Blackbird
  ['qq','6f','ss',3,2,{on:'visit',do:[['swarm','deck']]}],                                      // Pink Cockatoo
  ['qr','1i','gg',4,3,{on:'visit',do:[['bird',1]]}],                                            // Lilac-breasted Roller
  ['qs','3c','bg',3,3,{on:'visit',do:[['bird',1]]}],                                            // Paradise Tanager
  ['qt','7m','bbe',3,2,{on:'visit',do:[['bird',1],['egg','me',1]]}],                            // Wilson’s Bird-of-paradise
  ['qu','09','g',2,4,{on:'visit',do:[['gift',1]]}],                                             // Hoopoe
  ['qv','7j','gb',0,3,{on:'visit',do:[['gift',1],['egg','me',1]]}],                             // Golden-breasted Starling
  ['qw','7k','b',2,3,{on:'visit',do:[['draw',1]]}],                                             // Violet-backed Starling
  ['qx','36','b',0,2,{on:'visit',do:[['draw',1],['egg','right',1]]}],                           // Cock-of-the-rock
  ['qy','4n','ss',2,3,{on:'visit',do:[['swarm','hand'],['bird',1]]}],                           // Galah
  ['qz','68','ss',1,4,{on:'visit',do:[['swarm','hand'],['egg','me',1]]}],                       // Rosy-faced Lovebird
  ['r0','6c','sb',1,2,{on:'visit',do:[['swarm','hand'],['take','*']]}],                         // Crimson Rosella
  ['r1','6b','bb',1,3,{on:'visit',do:[['swarm','hand'],['egg','any',1]]}],                      // Eclectus Parrot
  ['r2','6d','s*',1,2,{on:'visit',do:[['swarm','hand'],['gift',1]]}],                           // Eastern Rosella
  ['r3','33','sse',4,2,{on:'visit',do:[['pay','s'],['swarm','deck'],['swarm','deck']]}],        // Hyacinth Macaw
  ['r4','2m','f',2,2,{on:'visit',do:[['pay','f'],['swarm','deck'],['swarm','deck']]}],          // Puffin
  ['r5','6k','f*',4,2,{on:'visit',do:[['pay','e'],['bird',1],['take','*']]}],                   // Agami Heron
  ['r6','6m','bg',3,3,{on:'visit',do:[['pay','b'],['egg','any',1],['egg','any',1]]}],           // Cuban Trogon
  ['r7','31','g',1,3,{on:'visit',do:[['pay','g'],['swarm','deck'],['egg','me',1]]}],            // Snail Kite
  ['r8','3z','ff',2,1,{on:'visit',do:[['pay','e'],['swarm','deck'],['swarm','deck']]}],         // Shoebill
  ['r9','0c','g',3,4,{on:'visit',do:[['all','gift'],['hunt',30]]}],                             // Barn Owl
  ['ra','0m','g',2,4,{on:'visit',do:[['all','draw'],['egg','me',1]]}],                          // Swallow
  ['rb','0n','b',3,4,{on:'visit',do:[['all','nest'],['take','b']]}],                            // Blackbird
  ['rc','3i','ss',2,3,{on:'visit',do:[['all','gift'],['swarm','deck']]}],                       // Northern Cardinal
  ['rd','4a','sbg',2,5,{on:'visit',do:[['all','nest'],['egg','any',1]]}],                       // Indian Peafowl
  ['re','0l','g*',5,2,{on:'always',is:['wild','g']}],                                           // Raven
  ['rf','26','s*',5,4,{on:'always',is:['wild','s']}],                                           // Shoveler
  ['rg','75','bg',5,3,{on:'always',is:['wild','b']}],                                           // Swallow Tanager
  ['rh','2o','ff',6,1,{on:'always',is:['wild','f']}],                                           // Gannet
  ['ri','7i','b',4,2,{on:'always',is:['any','b']}],                                             // African Emerald Cuckoo
  ['rj','42','s',4,3,{on:'always',is:['any','s']}],                                             // Red Bishop
  ['rk','7h','bb',6,1,{on:'always',is:['less',1]}],                                             // Great Blue Turaco
  ['rl','4t','**',5,3,{on:'always',is:['take',1]}],                                             // Kea
  ['rm','4w','bb',5,2,{on:'always',is:['lay',1]}],                                              // Raggiana Bird-of-paradise
  ['rn','4r','b*',4,2,{on:'always',is:['egged',1]}],                                            // Satin Bowerbird
  ['ro','7p','bb',6,1,{on:'always',is:['welcome',1]}],                                          // Flame Bowerbird
  ['rp','3u','gg',5,1,{on:'always',is:['wing',40]}],                                            // Andean Condor
  ['rq','0k','g',5,1,{on:'always',is:['eggless',1]}],                                           // Cuckoo
  ['rr','7o','bbb',8,1,null],                                                                   // Blue Bird-of-paradise
  ['rs','7n','bbe',7,2,null],                                                                   // King Bird-of-paradise
  ['rt','6q','bb',6,2,null],                                                                    // Marvellous Spatuletail
  ['ru','7r','bgs',7,3,null],                                                                   // Temminck’s Tragopan
  ['rv','4c','sfe',6,3,null],                                                                   // Red-crowned Crane
  ['rw','7c','gg',6,3,null],                                                                    // Rainbow Pitta
  ['rx','2u','fff',9,1,null],                                                                   // Wandering Albatross
  ['ry','6v','bbb',7,2,null],                                                                   // Spangled Cotinga
  ['rz','7z','bg',6,3,null],                                                                    // Mrs Gould’s Sunbird
];
// the food on the back of each card, in the same order: for life, like the ids
const BACKS = 'ggbsbbsfbgfsgssggbsbgbggbbfgbsbffsbfbsfssgfsgbfgggfbbggggbbsbgbsbgsbbbsfsbfgfbggbfsssfsggbbbfsbbffsgbgsssfgb';
SHORT_CARDS.forEach((a,i) => { const [id,art,cost,pts,eggs,pow]=a, o=C[art]; if(!o) return; C[id]={id,art,name:o.name,latin:o.latin,w:o.w,beds:o.beds,sh:o.sh,cost:cost.replace(/e/g,''),ec:cost.split('e').length-1,pts,eggs,pow,x:32,short:1,back:BACKS[i]}; });
const artOf = id => C[id]&&C[id].art||id;                              // whose picture, song and size a card uses
// goals of the short game: 1 point for each egg on a bird that fits
const fitsNest = s => c => c.sh===s||c.sh==='any', eggsOnly = f => L => L.reduce((t,q,j) => t+(f(C[q.c],q,j,L)?q.e:0),0);
const SHORT_GOALS = [
  ['A','in hollow nests',fitsNest('hollow')],['B','in cup nests',fitsNest('cup')],['C','in ground nests',fitsNest('scrape')],['D','in ledge nests',fitsNest('ledge')],
  ['E','of birds that eat berries',c => c.cost.includes('b')],['F','of birds that eat grubs',c => c.cost.includes('g')],['G','of birds that eat seeds',c => c.cost.includes('s')],['H','of birds that eat fish',c => c.cost.includes('f')],
  ['I','of birds with wingspans under 30 cm',c => c.w<30],['J','of birds with wingspans over a metre',c => c.w>100],['K','of birds with wingspans from 30 cm to a metre',c => c.w>=30&&c.w<=100],
  ['L','of birds worth 1 point or less',c => c.pts<=1],['M','of birds worth 4 points or more',c => c.pts>=4],['N','of birds that help all the time or not at all',c => !c.pow||c.pow.on==='always'],
  ['O','of birds invited for one food',c => c.cost.length===1],['P','of birds that cost an egg',c => c.ec>0],['Q','of the first and the last bird of the flock',(c,q,j,L) => j===0||j===L.length-1],['R','of birds with cards beneath them',(c,q) => q.u>0]];
SHORT_GOALS.forEach(([id,t,fits]) => GOALS.push({id,t:'Eggs '+t,n:eggsOnly(fits),fits,x:64}));

const SHORT = (() => {
const ON = 32, GOALBIT = 64, FLOCK = 6, SHOW = 4, FOOD4 = ['s','b','g','f'], {clone,rnd,seedOf,seatsOf,after,packPay,openPay} = E;
const shuffle = (S,a) => { for(let i=a.length-1;i>0;i--){ const j=Math.floor(rnd(S)*(i+1)); [a[i],a[j]]=[a[j],a[i]]; } return a; };
const say = (S,w,k,o) => { S.fx.push(Object.assign({k,w},o)); }, push = (S,L) => { for(let i=L.length-1;i>=0;i--) S.todo.push(L[i]); };
const helps = (p,k,v) => p.beds[0].reduce((t,q) => { const w=C[q.c].pow; return t+(w&&w.on==='always'&&w.is[0]===k&&(v==null||w.is[1]===v)?(typeof w.is[1]==='number'?w.is[1]:1):0); },0);
const room = q => C[q.c].eggs-q.e, eggsOf = p => p.nest+p.beds[0].reduce((t,q) => t+q.e,0), eggCost = (p,id) => Math.max(0,C[id].ec-helps(p,'eggless'));
function top(S){ if(!S.deck.length){ S.deck=shuffle(S,S.disc); S.disc=[]; } return S.deck.pop()||null; }
function pile(S,i){ const c=top(S); S.pile[i]=c; S.tray[i]=c?C[c].back:null; }                             // the next card of the four piles, food up
function newGame(o){
  const n=o.n||2, x=o.x|0; if(n<1||n>5) throw new Error('Seats');
  const S={gid:o.gid,n,x,v:0,rng:seedOf('ds:'+o.gid+':'+n+':'+x),season:0,phase:'setup',on:'A',first:'A',cur:'A',P:{},deck:[],disc:[],show:[],tray:[],pile:[],goals:[],won:[],lamp:null,todo:[],ask:null,over:null,fx:[],under:[],nid:1,round:1,last:null};
  S.deck=shuffle(S,SHORT_CARDS.map(a => a[0])); if(x&GOALBIT) S.goals=shuffle(S,SHORT_GOALS.map(g => g[0])).slice(0,2);
  for(const w of seatsOf(S)) S.P[w]={hand:S.deck.splice(0,6),aims:[],food:{s:0,b:0,g:0,f:0,n:0,h:0},beds:[[],[],[]],left:0,goal:0,nest:1};
  S.show=S.deck.splice(0,SHOW); for(let i=0;i<SHOW;i++) pile(S,i); S.first=seatsOf(S)[Math.floor(rnd(S)*n)];         // who begins is drawn by lot, so no seat has an edge of its own
  S.todo=seatsOf(S).map(w => ({k:'ask',a:{k:'keep',w}})).reverse(); return run(S);
}

// ---- paying: any two foods stand in for one that is missing. The code has one digit for each food, as in the long game.
function pays(p,id){
  const out=new Set(), any=FOOD4.filter(f => helps(p,'any',f)), F=[...FOOD4,'n','h'];
  const go=(need,f,used) => {
    if(!need.length){ out.add(F.map(k => used[k]||0).join('')); return; }
    const [a,...rest]=need, use=(...ks) => { const g={...f}, u={...used}; for(const k of ks){ if(!g[k]) return; g[k]--; u[k]=(u[k]||0)+1; } go(rest,g,u); };
    if(a==='*') FOOD4.forEach(k => use(k)); else { use(a); any.forEach(k => { if(k!==a) use(k); }); FOOD4.forEach((k,i) => FOOD4.slice(i).forEach(j => { if(k!==a&&j!==a) use(k,j); })); }
  };
  const cost=[...C[id].cost], off=Math.min(helps(p,'less'),cost.length-1), start=(c,k) => { if(!k) return go(c,p.food,{}); new Set(c).forEach(a => { const d=[...c]; d.splice(d.indexOf(a),1); start(d,k-1); }); };
  start(cost,Math.max(0,off)); return [...out];
}
const canInvite = (S,w,id,b) => { const p=S.P[w]; return b===0&&p.beds[0].length<FLOCK&&eggsOf(p)>=eggCost(p,id); };

// ---- what may be chosen now
const foodsShown = (S,fs) => S.tray.map((f,i) => f&&(!fs||fs==='*'||fs.includes(f))?'p'+i:null).filter(Boolean);
const birdsShown = (S,ok) => S.show.map((c,i) => c&&(!ok||ok(c))?'d'+i:null).filter(Boolean);
const spots = (p,ok) => p.beds[0].map((q,j) => ok(q,j)?'e0'+j:null).filter(Boolean);
const looks = (p,fs) => fs==='*'||[...fs].some(f => helps(p,'wild',f))?'*':fs;                               // what a power that looks for fs may take
const reach = (p,cm) => cm+helps(p,'wing');
function legal(S){
  const a=S.ask; if(!a) return []; const p=S.P[a.w], skip=L => L.length?[...L,'n']:[];
  switch(a.k){
    case 'keep': { const o=[]; for(let i=0;i<6;i++) for(let j=i+1;j<6;j++){ const m=1<<i|1<<j; o.push('k'+(m>>5).toString(32)+(m&31).toString(32)+'0'); } return o; }
    case 'turn': { const o=[]; for(const id of new Set(p.hand)) if(canInvite(S,a.w,id,0)) for(const k of pays(p,id)) o.push('i'+id+'0'+packPay(k)); o.push(...birdsShown(S),...foodsShown(S),...spots(p,q => room(q)>0)); return o.length?o:['n']; }
    case 'take': return [...birdsShown(S),...foodsShown(S)];                                              // the second card
    case 'lay': return skip(spots(p,q => room(q)>0&&!(a.done||[]).includes(q.i)&&(!a.at||a.at==='any'||fitsNest(a.at)(C[q.c]))));
    case 'tray': case 'tuck': return skip(foodsShown(S,looks(p,a.fs)));
    case 'welcome': return skip(foodsShown(S));
    case 'draw': return skip(birdsShown(S));
    case 'hunt': return skip(birdsShown(S,c => C[c].w<reach(p,a.cm)));
    case 'hand': return skip([...[...new Set(p.hand)].map(c => 'h'+c),...FOOD4.filter(f => p.food[f]).map(f => 'f'+f)]);
    case 'unlay': { const L=[...spots(p,q => q.e>0),...(p.nest?['e10']:[])]; return a.opt?skip(L):L; }
    case 'yes': return ['y','n'];
  }
  return [];
}
const find = (p,i) => p.beds[0].find(q => q.i===i)||null;
const stop = (S,i) => { while(S.todo.length&&S.todo[S.todo.length-1].k==='do'&&S.todo[S.todo.length-1].i===i) S.todo.pop(); };   // the rest of this power falls away
const lay = (S,w,q,n) => { const k=Math.min(n,room(q)); if(k>0){ q.e+=k; say(S,w,'egg',{i:q.i,n:k}); } };
function under(S,w,q,c,o){ q.u++; S.under.push(c); say(S,w,'swarm',Object.assign({i:q.i,n:1},o)); }
function takeFood(S,w,i,q){                                    // a food on show into the reserve, or beneath the bird q. From then on the card is only that food.
  const f=S.tray[i], c=S.pile[i], p=S.P[w]; if(q) under(S,w,q,c,{f,from:i}); else { p.food[f]++; S.disc.push(c); say(S,w,'food',{f,n:1,tray:1,from:i}); } pile(S,i);
}
function takeBird(S,w,i){ const c=S.show[i]; S.show[i]=null; S.P[w].hand.push(c); say(S,w,'draw',{from:i,c}); }
function gift(S,w){ const c=top(S); if(!c) return; const f=C[c].back; S.P[w].food[f]++; S.disc.push(c); say(S,w,'food',{f,n:1}); }
function draw(S,w){ const c=top(S); if(c){ S.P[w].hand.push(c); say(S,w,'draw',{from:'d',c}); } }
function effect(S,t){
  const p=S.P[t.w], q=find(p,t.i), [k,u,n]=t.d, ask=a => push(S,[{k:'ask',a:Object.assign({w:t.w,i:t.i},a)}]); if(!q) return;
  if(k==='take') ask({k:'tray',fs:u});
  else if(k==='flock') ask({k:'tuck',fs:u});
  else if(k==='bird') ask({k:'draw'});
  else if(k==='hunt') ask({k:'hunt',cm:u});
  else if(k==='egg'){
    if(u==='me') lay(S,t.w,q,n);
    else if(u==='left'||u==='right'){ const o=p.beds[0][p.beds[0].indexOf(q)+(u==='left'?-1:1)]; if(o) lay(S,t.w,o,n); }
    else for(let j=0;j<n;j++) ask({k:'lay',at:u});
  }
  else if(k==='eggs') p.beds[0].forEach(o => { if(fitsNest(u)(C[o.c])) lay(S,t.w,o,n); });
  else if(k==='gift') for(let j=0;j<u;j++) gift(S,t.w);
  else if(k==='draw') for(let j=0;j<u;j++) draw(S,t.w);
  else if(k==='swarm'){ if(u==='deck'){ const c=top(S); if(c) under(S,t.w,q,c); } else if(p.hand.length||FOOD4.some(f => p.food[f])) ask({k:'hand'}); else stop(S,t.i); }
  else if(k==='pay'){ if(u==='e'){ if(eggsOf(p)) ask({k:'unlay',opt:1}); else stop(S,t.i); } else if(p.food[u]) ask({k:'yes',f:u,c:q.c}); else stop(S,t.i); }
  else if(k==='all'){ for(const w of [t.w,...after(S,t.w)]){ if(u==='gift') gift(S,w); else if(u==='draw') draw(S,w); else { S.P[w].nest++; say(S,w,'nest',{n:1}); } } }
  else throw new Error('Unknown effect '+k);
}
function begin(S,w){ S.on=w; push(S,[{k:'ask',a:{k:'turn',w}},{k:'flock',w},{k:'end'}]); }
function endTurn(S){
  const w=S.on; S.P[w].left++; S.show=S.show.map(c => c||top(S)); S.tray.forEach((f,i) => { if(!f) pile(S,i); });
  if(!S.last&&S.P[w].beds[0].length>=FLOCK){ S.last=w; say(S,w,'last',{}); }
  else if(!S.last&&(S.show.includes(null)||S.tray.includes(null))){ S.last=w; say(S,w,'last',{dry:1}); }         // every card is in a flock or a reserve: without this a game could go on for ever
  const nx=after(S,w)[0]||w; if(nx===S.first){ if(S.last) return finish(S); S.round++; } begin(S,nx);
}
function finish(S){
  S.phase='over'; S.cur=null; const L=seatsOf(S); S.won=S.goals.map(id => ({g:id,n:Object.fromEntries(L.map(w => [w,goal(S,w,id)]))}));
  const sc=L.map(w => [w,score(S,w).total,cards(S.P[w])]), m=Math.max(...sc.map(z => z[1])), T=sc.filter(z => z[1]===m), f=Math.max(...T.map(z => z[2])); S.over={win:T.filter(z => z[2]===f).map(z => z[0])}; say(S,null,'over',{});
}
const cards = p => p.hand.length+FOOD4.reduce((t,f) => t+p.food[f],0), goal = (S,w,id) => GOALS.find(g => g.id===id).n(S.P[w].beds[0],S.P[w]);
function run(S){
  for(let guard=0;!S.ask&&S.phase!=='over';guard++){
    if(guard>4000) throw new Error('The work never ends');
    const t=S.todo.pop();
    if(!t){ S.phase='turn'; begin(S,S.first); }                                  // everybody has chosen their two birds
    else if(t.k==='ask'){ S.ask=t.a; if(!legal(S).length) S.ask=null; }
    else if(t.k==='flock') push(S,S.P[t.w].beds[0].filter(q => { const w=C[q.c].pow; return w&&w.on==='visit'; }).map(q => ({k:'wake',w:t.w,i:q.i})));   // left to right
    else if(t.k==='wake'){ const q=find(S.P[t.w],t.i); if(q){ say(S,t.w,'wake',{i:q.i}); push(S,C[q.c].pow.do.map(d => ({k:'do',w:t.w,i:q.i,d}))); } }
    else if(t.k==='do') effect(S,t);
    else if(t.k==='place'){ const p=S.P[t.w], q={c:t.c,i:S.nid++,e:0,s:0,u:0}; const eg=helps(p,'egged'), wl=helps(p,'welcome'); p.beds[0].push(q); say(S,t.w,'invite',{c:t.c,i:q.i,b:0}); if(eg) lay(S,t.w,q,eg); push(S,Array.from({length:wl},() => ({k:'ask',a:{k:'welcome',w:t.w}}))); }
    else if(t.k==='end') endTurn(S);
    if(S.ask) S.cur=S.ask.w;
  }
  return S;
}
function apply(S1,code){
  if(!S1.ask||!legal(S1).includes(code)) throw new Error('Not a move now: '+code);
  const S=clone(S1), a=S.ask, p=S.P[a.w], c=code[0], at=+code[1]; S.ask=null; S.v++; S.fx=[]; S.by=a.w;
  const ask=o => ({k:'ask',a:Object.assign({w:a.w},o)});
  if(a.k==='keep'){ const m=parseInt(code.slice(1,3),32); p.hand.forEach((id,i) => { if(!(m>>i&1)){ p.food[C[id].back]++; S.disc.push(id); } }); p.hand=p.hand.filter((_,i) => m>>i&1); say(S,a.w,'keep',{n:2}); }
  else if(a.k==='turn'){
    if(c==='i'){ const id=code.slice(1,3), pay=openPay(code.slice(4)); [...FOOD4,'n','h'].forEach((k,i) => { p.food[k]-=+pay[i]; }); p.hand.splice(p.hand.indexOf(id),1); push(S,[...Array.from({length:eggCost(p,id)},() => ask({k:'unlay'})),{k:'place',w:a.w,c:id}]); }
    else if(c==='d'||c==='p'){ if(c==='d') takeBird(S,a.w,at); else takeFood(S,a.w,at); push(S,Array.from({length:1+helps(p,'take')},() => ask({k:'take'}))); }
    else if(c==='e'){ const q=p.beds[0][+code[2]]; lay(S,a.w,q,1); push(S,[ask({k:'lay',act:1,left:1+helps(p,'lay'),done:[q.i]})]); }
  }
  else if(c==='n'){ if(['hand','unlay','yes'].includes(a.k)) stop(S,a.i); }                                   // skipped: what had to be paid for falls away
  else if(a.k==='take'||a.k==='draw'||a.k==='tray'||a.k==='welcome'){ if(c==='d') takeBird(S,a.w,at); else takeFood(S,a.w,at); }
  else if(a.k==='tuck') takeFood(S,a.w,at,find(p,a.i));
  else if(a.k==='hunt'){ const id=S.show[at]; S.show[at]=null; say(S,a.w,'hunt',{i:a.i,c:id,ok:true,from:at}); const q=find(p,a.i); q.u++; S.under.push(id); }
  else if(a.k==='lay'){ const q=p.beds[0][+code[2]]; lay(S,a.w,q,1); if(a.act&&a.left) push(S,[ask({k:'lay',act:1,left:a.left-1,done:[...a.done,q.i]})]); }
  else if(a.k==='unlay'){ if(code==='e10'){ p.nest--; say(S,a.w,'nest',{n:-1}); } else { const q=p.beds[0][+code[2]]; q.e--; say(S,a.w,'unlay',{i:q.i}); } }
  else if(a.k==='hand'){ const q=find(p,a.i); if(c==='h'){ const id=code.slice(1); p.hand.splice(p.hand.indexOf(id),1); under(S,a.w,q,id,{c:id}); } else { const f=code[1]; p.food[f]--; const j=S.disc.findIndex(d => C[d].back===f), id=j<0?top(S):S.disc.splice(j,1)[0]; if(id) under(S,a.w,q,id,{f}); } }
  else if(a.k==='yes'){ p.food[a.f]--; say(S,a.w,'pay',{f:a.f}); }
  if(S.ask) S.cur=S.ask.w;
  return run(S);
}
function score(S,w){
  const p=S.P[w], L=p.beds[0], o={birds:0,aims:0,goals:0,eggs:eggsOf(p),stored:0,swarm:0,trellis:0}; L.forEach(q => { o.birds+=C[q.c].pts; o.swarm+=q.u; });
  o.goals=S.goals.reduce((t,id) => t+goal(S,w,id),0); o.total=o.birds+o.goals+o.eggs+o.swarm; return o;
}
return {ON,GOALBIT,FLOCK,SHOW,FOOD4,newGame,legal,apply,score,pays,canInvite,eggCost,eggsOf,helps,reach,looks,goal,cards,room};
})();
