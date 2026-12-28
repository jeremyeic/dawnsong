// ===== LESSONS: four short lessons, each a real game on a fixed code. The words point, the player makes every move. Needs cards.js, engine.js, short.js and shortsay.js. =====
// LESSONS = [{id,title,line,gid,n,x,names, start:[codes], steps:[{say,at,want,reply}]}]
//   start  codes to play before the first step, without showing them (E.newGame, then E.apply one after another)
//   want   the one move this step waits for, or null: then it waits for a tap. Any other move: say it again, nothing is lost.
//   reply  what the other seat does right after `want`, all of its codes in order. Empty when nobody else moves.
//   at     what to point at, in the valley's own words:  garden | hand | card:<id> (in the hand) | basket | aim | turns | ask (the yes and no) | score | lay:<b>:<place> (the button, then the bird) |
//          bed:<b> | bird:<b>:<place> | food (the feeding stone) | food:<letter> | wader:<k> | mist | stone:<season>
// Only the game codes are pinned. start, want, reply and the names of the birds are worked out from the engine the first time a lesson is opened,
// so a changed cost changes the words. The deal hangs on the whole card list, though: when cards.js or newGame changes,
//   python3 tests/run_words.py find    looks for new codes and writes them into PINNED below.
const LESSONS = (() => {
/*PINNED*/const PINNED = ['first-161883','chorus-187359','goals-626','short-65'];/*END*/
const {FOODS,BEDS,EGGCOST,POWER,TURNS,PLACE} = E;
const W = {s:['seed','seeds'],b:['berry','berries'],g:['grub','grubs'],f:['fish','fish'],n:['nectar','nectar']}, fd = (f,n=1) => n+' '+W[f][n===1?0:1], n_ = (n,w,ws) => n+' '+(n===1?w:ws||w+'s');
const list = (a,and='and') => a.length<2?a.join(''):a.slice(0,-1).join(', ')+' '+and+' '+a[a.length-1], nm = id => C[id].name, bed = b => BEDS[b];
const paid = c => list([...E.openPay(c.slice(4))].map((n,i) => +n?fd(FOODS[i],+n):'').filter(Boolean)), short = id => C[id].name.length<15, count = L => { const o={}; for(const k of L) o[k]=(o[k]||0)+1; return o; }, foods = L => list(Object.entries(count(L)).map(([k,n]) => fd(k,n)));
const fail = m => { throw new Error('this deal doesn’t suit the lesson: '+m); }, must = (v,m) => v==null||v===false||v===-1?fail(m):v;

// ---------- codes, by what they mean ----------
const lives = (id,b) => C[id].beds.includes('cms'[b]), does = id => C[id].pow&&C[id].pow.on==='visit'&&!C[id].pow.opt?C[id].pow.do:null;
const keep = (S,ids,give,aim) => { const h=S.P.A.hand; let m=0, f=0; ids.forEach(id => { m|=1<<h.indexOf(id); }); give.forEach(k => { f|=1<<FOODS.indexOf(k); }); return 'k'+m.toString(36)+f.toString(36)+aim; };
// pay the plain way: exactly what the card says
const plain = (id,b) => 'i'+id+b+E.packPay([...FOODS,'h'].map(k => [...C[id].cost].filter(z => z===k).length).join(''));
const takes = (S,f) => E.legal(S).includes('f'+f)?'f'+f:E.legal(S).includes('f'+f+'s')?'f'+f+'s':null;
const at = c => c[0]==='b'?'bed:'+c[1]:c[0]==='i'?'card:'+c.slice(1,3):c[0]==='h'?'card:'+c.slice(1):c[0]==='e'?`bird:${c[1]}:${c[2]}`:c[0]==='f'?'food:'+c[1]:c==='dd'?'mist':c[0]==='d'?'wader:'+c[1]:c[0]==='k'?'hand':'ask';

// ---------- a steady hand: plays the other seat, and both seats up to where a lesson begins. Simple, and always the same ----------
const cheap = (a,b) => C[a].cost.length-C[b].cost.length||C[b].pts-C[a].pts||(a<b?-1:a>b?1:0);
function steady(S){
  const a=S.ask, p=S.P[a.w], L=E.legal(S), late=S.season===TURNS.length-1&&p.left<4, need=k => p.hand.reduce((t,id) => t+[...C[id].cost].filter(z => z===k).length,0)-p.food[k];
  switch(a.k){
    case 'keep': { const h=p.hand.map((id,i) => i).sort((x,y) => cheap(p.hand[x],p.hand[y])||x-y).slice(0,2), used=h.flatMap(i => [...C[p.hand[i]].cost]), give=[...FOODS].sort((x,y) => used.filter(z => z===x).length-used.filter(z => z===y).length).slice(0,2); let m=0, f=0; h.forEach(i => { m|=1<<i; }); give.forEach(k => { f|=1<<FOODS.indexOf(k); }); return 'k'+m.toString(36)+f.toString(36)+'0'; }
    case 'turn': { const size=b => p.beds[b].length, inv=late&&E.eggsOf(p)<4?[]:L.filter(c => c[0]==='i'), n=k => [...E.openPay(k.slice(4))].reduce((t,z) => t+ +z,0);
      if(inv.length) return inv.sort((x,y) => (C[y.slice(1,3)].pts-size(+y[3])*1.5-n(y))-(C[x.slice(1,3)].pts-size(+x[3])*1.5-n(x))||(x<y?-1:1))[0];
      const fits=p.hand.some(id => [0,1,2].some(b => E.canInvite(S,a.w,id,b))); return late?'b1':!p.hand.length?'b2':!fits?(E.all(p).some(q => E.room(q)>0)?'b1':'b2'):p.hand.length<2&&S.v%3===0?'b2':'b0'; }
    case 'tray': case 'food': case 'give': return L.filter(c => c[0]==='f').sort((x,y) => (need(y[1])-need(x[1]))*(a.k==='give'?-1:1)||(x<y?-1:1))[0]||L[0];
    case 'draw': return L.filter(c => c!=='dd').sort((x,y) => cheap(S.show[+x[1]],S.show[+y[1]]))[0]||'dd';
    case 'lay': return L.slice().sort((x,y) => E.room(p.beds[+y[1]][+y[2]])-E.room(p.beds[+x[1]][+x[2]])||(x<y?-1:1))[0];
    case 'yes': return a.extra===1&&late?'y':a.extra!=null?'n':'y';
    case 'more': case 'climb': return 'n';
  }
  return L[0];
}

// ---------- the three lessons: cast(S) picks the birds or refuses the deal, lead(S,K) plays up to the start, script is the steps ----------
// a step: {say, at, go, now}. say, at and go may be functions of (S,K). now(S,K) is for the tests: the numbers in `say`, in order, and facts that must hold.
const L1 = {id:'first', title:'Your first turns', line:'Invite a bird, find food, lay eggs, draw a card', n:1, x:0,
  cast(S){
    const h=S.P.A.hand.filter(short), one=c => c.length===1&&c!=='*', only=(id,k) => { const d=does(id); return d&&d.length===1&&d[0][0]===k?d[0]:null; };
    const a=must(h.find(id => one(C[id].cost)&&lives(id,0)&&only(id,'food')&&only(id,'food')[1]!=='*'&&only(id,'food')[2]===1&&C[id].eggs>1),'a bird that brings food');
    const b=must(h.find(id => one(C[id].cost)&&C[id].cost!==C[a].cost&&lives(id,1)&&only(id,'egg')&&only(id,'egg')[1]==='me'&&only(id,'egg')[2]===1&&C[id].eggs>2),'a bird that lays');
    const c=must(h.find(id => id!==a&&id!==b&&C[id].cost.length===2&&!C[id].cost.includes('*')&&lives(id,0)&&(!C[id].pow||C[id].pow.on!=='arrive')&&C[id].pts>2),'a bird for later');
    const give=FOODS.filter(k => k!==C[a].cost&&k!==C[b].cost), [x,y]=[...C[c].cost]; must(S.tray.filter(d => d===x).length>=(x===y?2:1)&&S.tray.includes(y),'the right food'); must(only(a,'food')[1]!==x&&only(a,'food')[1]!==y,'a different food');
    return {a,b,c,give,x,y,f:only(a,'food')[1],aim:0};
  },
  script:[
    {say:'First light, and your garden is still empty. Birds that live in the canopy help you find food, in the meadow they lay eggs, and on the shore they bring more birds.', at:'garden', now:S => [E.all(S.P.A).length===0]},
    {say:(S,K) => `You have 5 birds and 5 foods. Every bird you keep costs 1 food. Keep ${nm(K.a)}, ${nm(K.b)} and ${nm(K.c)}, and give up the ${list(K.give.map(k => W[k][0]))}. Then choose the aim ${AIMS.find(z => z.id===S.P.A.aims[0]).name}.`, at:'hand', go:(S,K) => keep(S,[K.a,K.b,K.c],K.give,0), now:(S,K) => [S.P.A.hand.length,FOODS.reduce((t,f) => t+S.P.A.food[f],0),1,K.give.length===3]},
    {say:(S,K) => `Your first turn. ${nm(K.a)} costs ${fd(C[K.a].cost)}, and you have it. Invite it to your canopy. A touch only shows what would happen; the button does it.`, at:(S,K) => 'card:'+K.a, go:(S,K) => plain(K.a,0), now:(S,K) => [1,S.P.A.food[C[K.a].cost]===1&&S.P.A.left===TURNS[0]]},
    {say:(S,K) => `A canopy with 1 bird brings 2 foods a visit instead of 1. ${nm(K.a)} also wakes then, and finds ${fd(K.f)} for you. Visit your canopy.`, at:'bed:0', go:() => 'b0', now:S => [S.P.A.beds[0].length,POWER[0][1],POWER[0][0],1]},
    {say:(S,K) => `This is the feeding stone. ${nm(K.c)}, in your hand, costs ${foods(C[K.c].cost)}. Take the ${W[K.x][0]} first.`, at:(S,K) => 'food:'+K.x, go:(S,K) => takes(S,K.x), now:(S,K) => [...Object.values(count(C[K.c].cost)),S.P.A.hand.includes(K.c)]},
    {say:(S,K) => `And now the ${K.y===K.x?'other ':''}${W[K.y][0]}.`, at:(S,K) => 'food:'+K.y, go:(S,K) => takes(S,K.y), now:S => [S.ask.k==='tray']},
    {say:(S,K) => `${nm(K.a)} woke and brought ${fd(K.f)}, by itself. It will do that every time you come here. Next, invite ${nm(K.b)} to your meadow.`, at:(S,K) => 'card:'+K.b, go:(S,K) => plain(K.b,1), now:(S,K) => [1,S.fx.some(f => f.k==='wake')&&S.fx.some(f => f.k==='food'&&f.f===K.f&&!f.tray)]},
    {say:(S,K) => `Now visit your meadow. It brings 2 eggs, and ${nm(K.b)} wakes and lays 1 more in its own nest.`, at:'bed:1', go:() => 'b1', now:S => [POWER[1][S.P.A.beds[1].length],1]},
    {say:(S,K) => `Lay the first egg on ${nm(K.a)}. Every egg is 1 point at the end, and you’ll soon need one to pay with.`, at:'bird:0:0', go:() => 'e00', now:S => [1,EGGCOST[1]>0]},
    {say:(S,K) => `Lay the other one on ${nm(K.b)}. Its nest holds ${C[K.b].eggs}.`, at:'bird:1:0', go:() => 'e10', now:(S,K) => [C[K.b].eggs]},
    {say:'You have 3 eggs now. Time for more birds: visit your shore. Nobody lives there yet, so you draw 1 card.', at:'bed:2', go:() => 'b2', now:S => [E.eggsOf(S.P.A),POWER[2][0],S.P.A.beds[2].length===0]},
    {say:(S,K) => { const c=S.show[+steady(S)[1]]; return `Take ${nm(c)} from the birds on show. The mist would give you a surprise instead.`; }, at:S => at(steady(S)), go:S => steady(S), now:S => [steady(S)!=='dd']},
    {say:(S,K) => `You have the food for ${nm(K.c)}. The second place in a habitat also costs 1 egg. Invite it to your canopy.`, at:(S,K) => 'card:'+K.c, go:(S,K) => plain(K.c,0), now:S => [EGGCOST[S.P.A.beds[0].length],S.P.A.beds[0].length===1]},
    {say:(S,K) => `Pay with the egg from ${nm(K.a)}.`, at:'bird:0:0', go:() => 'e00', now:S => [S.P.A.beds[0][0].e===1]},
    {say:(S,K) => `${n_(6,'turn')} done, and 3 birds moved in. You have ${S.P.A.left} turns left before the season ends. That’s all there is to a turn: invite a bird, or visit a habitat.`, at:'turns', now:S => [TURNS[0]-S.P.A.left,E.all(S.P.A).length,S.P.A.left]},
  ]};

const COLOUR = {food:d => `${fd(d[1],d[2])}`, egg:d => n_(d[2],'egg'), store:d => `${fd(d[1])} stored`};
const L2 = {id:'chorus', title:'A dawn chorus', line:'Build a row of birds and wake them all', n:1, x:0,
  cast(S){                                                   // three birds for the canopy that never ask anything when they wake, each doing something else
    const h=S.P.A.hand.filter(short), ok=id => { const d=does(id); return lives(id,0)&&!C[id].cost.includes('*')&&d&&d.length===1&&(d[0][0]==='food'&&d[0][1]!=='*'||d[0][0]==='egg'&&d[0][1]==='me'||d[0][0]==='store'); }, kind=id => does(id)[0][0];
    const L=h.filter(ok), z=L.filter((id,i) => L.findIndex(o => kind(o)===kind(id))===i); must(z.length===3,'three singers');
    const [a,b,c]=z.sort((p,q) => C[p].cost.length-C[q].cost.length||(p<q?-1:1)); must(C[a].cost.length===1&&C[b].cost.length<3&&C[c].cost.length<3&&C[a].eggs>1,'cheap singers');
    const d=must(h.find(id => !z.includes(id)),'a spare bird'); return {a,b,c,d};
  },
  lead(S,K,play){
    const pay=(id,b) => must(E.legal(S()).filter(k => k.startsWith('i'+id+b)).sort((x,y) => [...E.openPay(x.slice(4))].reduce((t,z) => t+ +z,0)-[...E.openPay(y.slice(4))].reduce((t,z) => t+ +z,0))[0],'enough to pay with');
    const want=(...ids) => { const p=S().P.A, n=count(ids.flatMap(id => [...C[id].cost])), k=FOODS.filter(f => (n[f]||0)>p.food[f]).map(f => takes(S(),f)).find(Boolean); return k||E.legal(S()).find(z => z[0]==='f'); };
    const visit=(b,...ids) => { play('b'+b); while(S().ask.k!=='turn') play(S().ask.k==='tray'?want(...ids):S().ask.k==='yes'?'n':S().ask.k==='lay'?steady(S()):fail('a question')); };
    play(keep(S(),[K.a,K.b,K.c,K.d],FOODS.filter(k => k!==C[K.a].cost),0)); play(pay(K.a,0)); visit(0,K.b); visit(1); play(pay(K.b,0)); play('e00'); visit(0,K.c); must(E.eggsOf(S().P.A)>0&&E.legal(S()).includes(plain(K.c,0)),'food for the third bird');
  },
  script:[
    {say:(S,K) => `2 birds live in your canopy. ${nm(K.a)} moved in first, then ${nm(K.b)}. Both have a power that works on every visit.`, at:'bed:0', now:(S,K) => [S.P.A.beds[0].length,S.P.A.beds[0][0].c===K.a&&S.P.A.beds[0][1].c===K.b]},
    {say:(S,K) => `${nm(K.c)}, in your hand, can live there too. It costs ${foods(C[K.c].cost)}, and the third place costs 1 egg. Invite it to your canopy.`, at:(S,K) => 'card:'+K.c, go:(S,K) => plain(K.c,0), now:(S,K) => [...Object.values(count(C[K.c].cost)),EGGCOST[2]]},
    {say:(S,K) => 'Choose a bird to take the egg from.', at:S => at(E.legal(S)[0]), go:S => E.legal(S)[0], now:S => [S.ask.k==='unlay']},
    {say:(S,K) => `A row of 3. A visit here now brings 3 foods, and then the whole row wakes: the newest bird first, back to the oldest. So ${nm(K.c)}, then ${nm(K.b)}, then ${nm(K.a)}.`, at:'bed:0', now:S => [S.P.A.beds[0].length,POWER[0][3]]},
    {say:'Visit your canopy.', at:'bed:0', go:() => 'b0', now:S => [S.ask.k==='turn'&&S.P.A.left>1]},
    {say:S => `Take your 3 foods from the stone. Start with the ${W[steady(S)[1]][0]}.`, at:S => at(steady(S)), go:S => steady(S), now:S => [1+S.todo.filter(t => t.k==='ask'&&t.a.k==='tray').length]},
    {say:S => `2 more to take. The ${W[steady(S)[1]][0]} is next.`, at:S => at(steady(S)), go:S => steady(S), now:S => [1+S.todo.filter(t => t.k==='ask'&&t.a.k==='tray').length]},
    {say:S => `And last, the ${W[steady(S)[1]][0]}.`, at:S => at(steady(S)), go:S => steady(S), now:S => [S.todo.every(t => t.k!=='ask')]},
    {say:'With 2 or more birds in a habitat you may also make a trade. In the canopy that’s 1 card for 1 more food. Say yes.', at:'ask', go:() => 'y', now:S => [2,1,1,S.ask.extra===0]},
    {say:(S,K) => `Throw away ${nm(K.d)}. You won’t need it here.`, at:(S,K) => 'card:'+K.d, go:(S,K) => 'h'+K.d, now:(S,K) => [S.ask.k==='toss'&&S.P.A.hand.includes(K.d)]},
    {say:S => `For that card you get 1 more food. Take the ${W[steady(S)[1]][0]}, and then listen.`, at:S => at(steady(S)), go:S => steady(S), now:S => [1,!S.todo.some(t => t.k==='ask')]},
    {say:(S,K) => `There it was, your first chorus. ${[K.c,K.b,K.a].map(id => `${nm(id)}: ${COLOUR[does(id)[0][0]](does(id)[0])}`).join('. ')}. All of that came on top of the 4 foods you took.`, at:'bed:0',
      now:(S,K) => [...[K.c,K.b,K.a].flatMap(id => [does(id)[0][0]==='store'?1:does(id)[0][2]]),4,JSON.stringify(S.fx.filter(f => f.k==='wake').map(f => E.all(S.P.A).find(q => q.i===f.i).c))===JSON.stringify([K.c,K.b,K.a])]},
    {say:'From now on, every visit to your canopy sounds like this, and each new bird adds its voice. So start your rows early, with birds that wake on visits.', at:'garden', now:S => [S.P.A.beds[0].length>2]},
  ]};

// would one more bird here count for this goal?
const adds = (g,p,id,b) => { const beds=p.beds.map(x => [...x]); beds[b].push({c:id,i:0,e:0,s:0,u:0}); return g.n([].concat(...beds),{...p,beds})>g.n(E.all(p),p); };
const least = S => { const p=S.P.A, g=goal(S); return E.legal(S).slice().sort((x,y) => { const q=c => p.beds[+c[1]][+c[2]]; return q(y).e-q(x).e||(x<y?-1:1); })[0]; };      // take an egg from whoever has most
const more = S => { const p=S.P.A; return p.beds.flatMap((b,i) => b.map((q,j) => [q,'e'+i+j])).filter(z => E.room(z[0])>0).sort((x,y) => E.room(y[0])-E.room(x[0]))[0]; }, goal = S => GOALS.find(z => z.id===S.goals[S.season]), has = (S,w) => goal(S).n(E.all(S.P[w]),S.P[w]);
const L3 = {id:'goals', title:'Seasons, goals and scoring', line:'The last two turns of a game, and who wins', n:2, x:0, names:{B:'Moss'},
  lead(S,K,play){                                            // the player keeps two turns back: one for food, one to look for a bird that counts
    const last=TURNS.length-1; for(;;){ const T=S(), p=T.P.A, turn=T.ask.k==='turn'; if(T.season===last&&T.cur==='A'&&turn&&p.left===2) return;
      if(T.season===last&&T.cur==='A'&&turn&&p.left<5){ play(!E.eggsOf(p)?'b1':p.left===4?'b0':'b2'); continue; }
      if(T.season===last&&T.cur==='A'&&T.ask.k==='draw'){ const g=GOALS.find(z => z.id===T.goals[last]), k=T.show.findIndex(id => id&&C[id].cost.length<3&&[0,1,2].some(b => lives(id,b)&&adds(g,p,id,b))); if(k>=0){ play('d'+k); continue; } }
      play(steady(T)); } },
  cast(S){ return {}; },
  ready(S,K){                                                // one invitation has to win the season goal, for exactly one egg
    const mine=has(S,'A'), his=has(S,'B'); must(mine===his&&mine>1,'an even goal'); must(E.all(S.P.A).length>7&&E.all(S.P.B).length>5&&S.P.B.left===1,'grown gardens');
    const size=k => [...E.openPay(k.slice(4))].reduce((t,z) => t+ +z,0), all=E.legal(S).filter(c => c[0]==='i').sort((x,y) => size(x)-size(y)||(x<y?-1:1));      // the cheapest way to pay comes first
    K.go=must(all.find(c => { const id=c.slice(1,3), b=+c[3], cost=EGGCOST[S.P.A.beds[b].length]; return cost>0&&cost<3&&!(C[id].pow&&['arrive','last'].includes(C[id].pow.on))&&adds(goal(S),S.P.A,id,b)&&(()=>{ let T=E.apply(S,c); while(T.ask.k==='unlay') T=E.apply(T,least(T)); return has(T,'A')===mine+1; })(); }),'a bird that helps');
    K.id=K.go.slice(1,3); K.b=+K.go[3]; K.n=mine; const T=S.P.A.beds[1].length+(K.b===1); must(T>1&&T<5,'a middling meadow');
  },
  script:[
    {say:S => `The last season, and you have ${S.P.A.left} turns left in it. Season 1 had ${TURNS[0]} turns and this one has only ${TURNS[3]}, because every season is shorter than the one before.`, at:'turns', now:S => [S.P.A.left,1,TURNS[0],TURNS[S.season],S.season===TURNS.length-1]},
    {say:(S,K) => `Each season has a goal, and it’s counted when the season ends. This one is “${goal(S).t.toLowerCase()}”. You have ${K.n}, and Moss, the other player, has ${K.n} too. First place is worth ${PLACE[3][0]} points and second place ${PLACE[3][1]}.`, at:'stone:3', now:S => [...(goal(S).t.match(/\d+/g)||[]).map(Number),has(S,'A'),has(S,'B'),PLACE[S.season][0],PLACE[S.season][1]]},
    {say:(S,K) => `${nm(K.id)} counts for it, so 1 more bird puts you ahead. Invite it to your ${bed(K.b)}, and pay with ${paid(K.go)}.`, at:(S,K) => 'card:'+K.id, go:(S,K) => K.go, now:(S,K) => [1,...[...E.openPay(K.go.slice(4))].map(Number).filter(Boolean)]},
    {each(S,K){ if(S.ask.k!=='unlay') return null; const k=S.P.A.beds[K.b].length, go=least(S), q=S.P.A.beds[+go[1]][+go[2]], first=!K.paid; K.paid=1;
      return first?{say:`It’s place ${k+1} there, so it also costs ${n_(EGGCOST[k],'egg')}. ${C[q.c].name} has ${q.e}: take 1 there.`, at:at(go), go, now:[k+1,EGGCOST[k],q.e,1]}:{say:`And the other egg, from ${C[q.c].name}.`, at:at(go), go, now:[q.e>0]}; }},
    {say:(S,K) => `Moss had a turn too. You’re at ${has(S,'A')} now, and Moss at ${has(S,'B')}, with no turns left.`, at:'stone:3', now:S => [has(S,'A'),has(S,'B'),S.P.B.left===0&&has(S,'A')>has(S,'B')]},
    {say:S => `This is your last turn. No new bird has time to sing now, but eggs are points right away. Visit your meadow and lay ${POWER[1][S.P.A.beds[1].length]} eggs.`, at:'bed:1', go:() => 'b1', now:S => [POWER[1][S.P.A.beds[1].length],S.P.A.left===1]},
    {each(S,K){                                              // the rest of the turn, whatever it asks
      const a=S.ask; if(!a||a.w!=='A'||a.k==='turn') return null; K.each=(K.each||0)+1; must(K.each<8,'a short last turn');
      if(a.k==='lay'){ const [q,go]=must(more(S),'room for eggs'), n=S.todo.filter(t => t.k==='ask'&&t.a.k==='lay').length; return {say:n?`${K.said?'Another':'An'} egg for ${C[q.c].name}. After this one, ${n} more.`:`An egg for ${C[q.c].name}.`, at:at(go), go:(K.said=1,go), now:n?[n,E.room(q)>0]:[E.room(q)>0]}; }
      if(a.k==='yes'&&a.extra===1) return {say:'Food you still have is worth nothing at the end, but an egg is 1 point. So trade 1 food for 1 more egg.', at:'ask', go:'y', now:[1,1,1]};
      if(a.k==='give'){ const go=E.legal(S)[0]; return {say:`Give up ${fd(go[1])}.`, at:'basket', go, now:[1,S.P.A.food[go[1]]>0]}; }
      fail('a question about '+a.k);
    }},
    {say:(S,K) => { const w=S.won[3]; return `The season is over, and the goal is counted: you ${w.n.A}, Moss ${w.n.B}. You get ${w.pts.A} points and Moss gets ${w.pts.B}.`; }, at:'stone:3', now:S => [goal(S).n(E.all(S.P.A),S.P.A),goal(S).n(E.all(S.P.B),S.P.B),PLACE[3][0],PLACE[3][1],!!S.over]},
    {say:(S,K) => { const o=E.score(S,'A'), a=AIMS.find(z => z.id===S.P.A.aims[0]); return `Now everything is added up. Your birds are worth ${o.birds} points, and all your season goals together ${o.goals}. Your secret aim, ${a.name}, brings ${o.aims}.`; }, at:'score',
      now:S => { const p=S.P.A; return [E.all(p).reduce((t,q) => t+C[q.c].pts,0),S.won.reduce((t,w) => t+w.pts.A,0),AIMS.find(z => z.id===p.aims[0]).s(E.all(p),p)]; }},
    {say:(S,K) => { const o=E.score(S,'A'); return `The rest is 1 point each: ${list([n_(o.eggs,'egg'),o.stored&&n_(o.stored,'stored food'),o.swarm&&n_(o.swarm,'card')+' in flocks'].filter(Boolean))}. That makes ${o.total}, and Moss has ${E.score(S,'B').total}. You win!`; }, at:'score',
      now:S => { const L=E.all(S.P.A), t=k => L.reduce((n,q) => n+q[k],0), o=E.score(S,'A'); return [1,...['e','s','u'].map(t).filter(Boolean),o.birds+o.goals+o.aims+t('e')+t('s')+t('u'),E.score(S,'B').total,S.over.win.join()==='A'&&t('e')>0]; }},
    {say:'Now you know a whole game, from first light to the last song. Your own valley is waiting.', at:'garden', now:S => [S.phase==='over']},
  ],
  check(S,K){ must(S.over&&S.over.win.join()==='A'&&S.won[3].pts.A===PLACE[3][0]&&S.won[3].pts.B===PLACE[3][1],'a win'); must(E.score(S,'A').aims>0,'an aim that scores'); }};

// ---------- the short game ----------
// the other seat's hand there: the best bird it can pay for, else food it needs, else whatever comes first
const steadyS = S => { const L=E.legal(S), p=S.P[S.ask.w], inv=L.filter(c => c[0]==='i').sort((x,y) => C[y.slice(1,3)].pts-C[x.slice(1,3)].pts||(x<y?-1:1)); if(S.ask.k!=='turn') return L.find(c => c!=='n'&&c[0]!=='p')||L.find(c => c!=='n')||L[0];
  return inv[0]||L.find(c => c[0]==='p'&&p.hand.some(id => C[id].cost.includes(S.tray[+c[1]])&&!p.food[S.tray[+c[1]]]))||L.find(c => c[0]==='d')||L[0]; };
const onShow = (S,f) => { const k=S.tray.indexOf(f); return k<0?null:'p'+k; }, eats = id => SAY.costWords(C[id]), flock = S => S.P.A.beds[0], payS = (S,id) => E.legal(S).filter(c => c.startsWith('i'+id)).sort((x,y) => [...E.openPay(x.slice(4))].reduce((t,z) => t+ +z,0)-[...E.openPay(y.slice(4))].reduce((t,z) => t+ +z,0)||(x<y?-1:1))[0];
const nums = t => (String(t).match(/\d+/g)||[]).map(Number), brings = id => { const w=C[id].pow; return w&&w.on==='visit'&&w.do.length===1&&w.do[0][0]==='take'&&w.do[0][1].length===1&&w.do[0][1]!=='*'?w.do[0][1]:null; }, alone = id => { const w=C[id].pow; return w&&w.on==='visit'&&w.do.every(d => d[0]==='egg'&&['me','left','right'].includes(d[1])||d[0]==='gift'||d[0]==='draw'||d[0]==='swarm'&&d[1]==='deck'); }, lacks = (S,id) => { const n=count([...C[id].cost]); return Object.keys(n).filter(k => S.P.A.food[k]<n[k]); };
const L4 = {id:'short', title:'The short game', line:'One row, six birds, and the whole flock wakes every turn', n:2, x:E.X.SHORT, names:{B:'Moss'},
  cast(S){
    const h=S.P.A.hand.filter(short), plainBird=id => !C[id].ec&&!C[id].cost.includes('*'), a=must(h.find(id => plainBird(id)&&C[id].cost.length===1&&brings(id)&&C[id].eggs>1),'a bird that brings food');
    const b=must(h.find(id => id!==a&&plainBird(id)&&alone(id)&&C[id].cost.length===2&&C[id].eggs>1),'a bird that works alone'), rest=S.P.A.hand.filter(id => id!==a&&id!==b), food=rest.map(id => C[id].back);
    must(food.includes(C[a].cost)&&new Set(food).size>2,'mixed food'); must(!!onShow(S,brings(a)),'its food on show'); return {a,b,food,f:brings(a)};
  },
  script:[
    {say:'A short game has no habitats and no seasons. Your birds stand in one row, your flock. When somebody has 6 birds, the round is finished and the game is over.', at:'garden', now:S => [SHORT.FLOCK,S.goals.length===0]},
    {say:(S,K) => `You have 6 cards. 2 of them stay birds, and the other 4 are turned over: on their backs is your first food. Keep ${nm(K.a)} and ${nm(K.b)}.`, at:'hand', go:(S,K) => { const h=S.P.A.hand, m=1<<h.indexOf(K.a)|1<<h.indexOf(K.b); return 'k'+(m>>5).toString(32)+(m&31).toString(32)+'0'; }, now:S => [S.P.A.hand.length,2,S.P.A.hand.length-2]},
    {say:(S,K) => `Now you have ${foods(K.food)}. ${nm(K.a)} costs ${eats(K.a)}. Invite it.`, at:(S,K) => 'card:'+K.a, go:(S,K) => payS(S,K.a), now:(S,K) => [...nums(foods(K.food)),...nums(eats(K.a)),K.food.every(f => S.P.A.food[f]===K.food.filter(z => z===f).length)]},
    {say:(S,K) => `Your flock wakes at the end of every turn, even a bird that has just landed. ${nm(K.a)} finds food: take the ${W[K.f][0]} on show.`, at:(S,K) => 'food:'+K.f, go:(S,K) => onShow(S,K.f), now:S => [S.ask.k==='tray']},
    {say:(S,K) => `Moss has had a turn. ${nm(K.b)} costs ${eats(K.b)}. On a turn you may also take 2 cards on show, food or birds. Take the ${W[K.need][0]}.`, at:(S,K) => 'food:'+K.need, go:(S,K) => { const L=lacks(S,K.b), f=L[0]; K.need=must(L.length===1&&onShow(S,f)&&f,'one food still to find'); return onShow(S,f); }, now:(S,K) => [...nums(eats(K.b)),2,S.ask.k==='turn'&&lacks(S,K.b).join()===K.need]},
    {say:(S,K) => `And 1 more. Take a bird this time: ${nm(K.see[0])}. Touch it to look at it, then take it.`, at:(S,K) => 'wader:'+K.see[1], go:(S,K) => { K.see=must(S.show.map((id,i) => [id,i]).filter(z => z[0]&&short(z[0])).sort((x,y) => C[x[0]].cost.length-C[y[0]].cost.length||x[1]-y[1])[0],'a bird on show'); return 'd'+K.see[1]; }, now:S => [1,S.ask.k==='take']},
    {each(S,K){ if(S.ask.k!=='tray') return null; return {say:`${nm(K.a)} wakes again. Take the ${W[K.f][0]}.`, at:'food:'+K.f, go:onShow(S,K.f), now:[flock(S)[0].c===K.a]}; }},
    {say:(S,K) => `Now you can pay for ${nm(K.b)}. If you were missing a food, any 2 others could stand in for it. Invite it: it lands to the right of ${nm(K.a)}.`, at:(S,K) => 'card:'+K.b, go:(S,K) => { must(!lacks(S,K.b).length,'enough food'); return payS(S,K.b); }, now:S => [2,S.ask.k==='turn']},
    {each(S,K){ if(S.ask.k!=='tray') return null; return {say:`The flock wakes from left to right, so ${nm(K.a)} comes first.`, at:'food:'+K.f, go:onShow(S,K.f), now:[flock(S).length===2]}; }},
    {say:(S,K) => `The third thing you can do is lay eggs: up to 3, each on a different bird. Every egg is worth 1 point, and some birds cost one. Start with ${nm(K.a)}.`, at:'lay:0:0', go:() => 'e00', now:S => [3,1,S.ask.k==='turn'&&SHORT.room(flock(S)[0])>0]},
    {say:(S,K) => `And 1 on ${nm(K.b)}.`, at:'bird:0:1', go:() => 'e01', now:S => [1,S.ask.k==='lay']},
    {each(S,K){ if(S.ask.k!=='tray') return null; return {say:`Take the ${W[K.f][0]} for ${nm(K.a)}.`, at:'food:'+K.f, go:onShow(S,K.f), now:[true]}; }},
    {say:S => `That’s everything: invite a bird, take 2 cards or lay eggs, and then your flock sings. You have ${E.score(S,'A').total} points and ${flock(S).length} birds. With ${SHORT.FLOCK-flock(S).length} more, the last round begins.`, at:'score', now:S => [2,E.score(S,'A').total,flock(S).length,SHORT.FLOCK-flock(S).length]},
  ]};

// ---------- play a lesson through once, and write down its codes and its words ----------
const val = (v,S,K) => typeof v==='function'?v(S,K):v;
function build(L,gid){
  let S=E.newGame({gid,n:L.n,x:L.x}); const start=[], steps=[], play=c => { S=E.apply(S,c); start.push(c); }, K=L.cast(S);
  if(L.lead) L.lead(() => S,K,play); if(L.ready) L.ready(S,K);
  const add=s => {
    const want=s.go==null?null:must(val(s.go,S,K),'a move'), T=S, now=Array.isArray(s.now)?s.now:val(s.now,S,K), t={say:val(s.say,S,K),at:val(s.at,S,K),want,reply:[]}; Object.defineProperty(t,'now',{value:now});
    if(want){ must(E.legal(S).includes(want),'the move '+want); S=E.apply(S,want); while(L.n>1&&S.cur&&S.cur!=='A'){ const c=S.x&E.X.SHORT?steadyS(S):steady(S); t.reply.push(c); S=E.apply(S,c); } } steps.push(t);
  };
  for(const s of L.script){ if(!s.each) add(s); else for(let t; t=s.each(S,K);) add(t); }
  if(L.check) L.check(S,K); return {start,steps};
}
const ALL = [L1,L2,L3,L4], out = ALL.map((L,i) => { const o={id:L.id,title:L.title,line:L.line,gid:PINNED[i],n:L.n,x:L.x,names:L.names||{}}; let made=null;
  const get=() => { if(!made) try{ made=build(L,o.gid); }catch(e){ made={start:[],steps:[],broken:e.message}; } return made; };
  Object.defineProperty(o,'broken',{enumerable:true,get:() => get().broken||''});      // a lesson that no longer fits stays empty, and the tests say so
  Object.defineProperty(o,'start',{get:() => get().start,enumerable:true}); Object.defineProperty(o,'steps',{get:() => get().steps,enumerable:true}); return o; });
Object.defineProperty(out,'fits',{value:(i,gid) => { try{ build(ALL[i],gid); return true; }catch(e){ if(!/doesn’t suit/.test(e.message)) throw e; return e.message; } }});
return out;
})();
