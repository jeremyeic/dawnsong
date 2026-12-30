// ===== GUIDE: how Dawnsong works, in plain words, for somebody who has never played this kind of game. Needs cards.js, engine.js and deep.js. =====
// GUIDE.html({x,n}) the whole page as sections, with the expansions in x explained in full. GUIDE.toc = [{id,title}], the same for every game.
// GUIDE.card(id) one bird: what its power does, what it goes well with, and something about the real bird. Names of other birds in it are
// buttons with data-act="gcard" data-c="<id>". Numbers come from the engine, and everything about a bird comes from its card.
// tests/lessons_test.js holds the sentences against the engine and lists the birds that have no fact yet.
const GUIDE = (() => {
const {TURNS,POWER,EGGCOST,PLACE,ROOM,FOODS,BEDS,X} = E;
const {FOOD,costWords} = DEEP;
const n_ = (n,w,ws) => n+' '+(n===1?w:ws||w+'s'), list = (a,and='and') => a.length<2?a.join(''):a.slice(0,-1).join(', ')+' '+and+' '+a[a.length-1], cap = s => s[0].toUpperCase()+s.slice(1);
const fd = (f,n=1) => n+' '+FOOD[f][n===1?0:1], ORD = ['first','second','third','fourth','fifth','sixth','seventh'], sum = L => L.reduce((a,b) => a+b,0);
const game = (n,x) => E.newGame({gid:'guide',n,x}), START = game(2,0), HAND = START.P.A.hand.length, FED = sum(FOODS.map(f => START.P.A.food[f]));
const birds = () => CARDS.map(a => C[a[0]]), pick = (...tests) => { for(const t of tests){ const c=birds().find(t); if(c) return c; } return birds()[0]; }, named = s => c => c.name===s;
// what the fourth place is worth isn't exported, so ask the engine: four players with 4, 3, 2 and 1 birds in the canopy
const FOURTH = E.PLACE4||(() => { try{ const row=(id,k,i=0) => Array.from({length:k},(_,j) => ({c:id,i:900+i*9+j,e:0,s:0,u:0}));
  // any goal and bird will do, as long as each bird more counts 1 more
  let who=null; for(const z of GOALS){ const a=CARDS.find(a => [0,1,2,3,4].every(k => { const L=row(a[0],k), P=game(2,0).P.A; return z.n(L,{...P,hand:[],beds:[L,[],[]]})===k; })); if(a){ who=[z.id,a[0]]; break; } }
  return PLACE.map((_,s) => { const S=game(4,X.LONG); Object.assign(S,{phase:'turn',season:s,goals:PLACE.map(() => who[0]),todo:[{k:'tally'}],ask:{k:'yes',w:'A',L:[]}}); 'ABCD'.split('').forEach((w,i) => { S.P[w].beds[0]=row(who[1],4-i,i); }); return E.apply(S,'n').won[0].pts.D; }); }catch(e){ return null; } })();

// ---------- pieces ----------
const p = (...s) => s.filter(Boolean).map(x => `<p>${x}</p>`).join(''), ul = (...s) => `<ul>${s.filter(Boolean).map(x => `<li>${x}</li>`).join('')}</ul>`, ex = t => `<div class="ex"><b>Example</b> ${t}</div>`;
const table = (head,rows) => `<table><thead><tr>${head.map(h => `<th>${h}</th>`).join('')}</tr></thead><tbody>${rows.map(r => `<tr>${r.map(c => `<td>${c}</td>`).join('')}</tr>`).join('')}</tbody></table>`;
const grows = (b,what) => table(['Birds there',...POWER[b].map((_,k) => k)],[[what,...POWER[b]]]);
const live = c => c.beds.length===3?'in any habitat':list([...c.beds].map(k => (k==='s'?'on the ':'in the ')+BEDS['cms'.indexOf(k)]),'or');

// ---------- the sections: [id, title, body({x,n})] ----------
const SECTIONS = [
['aim','What you’re trying to do',(x,n) => p(
  `You look after a garden in a hidden valley, and birds move in one by one. ${n===1?'You play alone, for the best score you can get by the end of the last season.':'Whoever has the most points when the last season ends wins.'}`,
  `Points come mostly from the birds themselves, and also from eggs, stored food, flocks, season goals and a secret aim.`,
  `The fun part: every bird makes its habitat better, and many wake up and do something each time you visit it. A small garden brings a little. A full one sings.`)],

['garden','Your garden and the cards',() => { const c=pick(named('Robin'),c => c.pow&&c.beds.length>1); return p(
  `Your garden has 3 habitats: the <b>canopy</b> brings food, the <b>meadow</b> brings eggs and the <b>shore</b> brings cards. Each has room for ${ROOM} birds.`,
  `There are ${FOODS.length} foods: ${list(FOODS.map(f => FOOD[f][0]))}.`,`Every card is a bird. On it you find:`)+ul(
  `<b>Points</b>: what it’s worth at the end.`,`<b>Cost</b>: the food you pay to invite it.`,`<b>Habitats</b>: where it can live. Some birds give you a choice.`,
  `<b>Nest</b>: a cup nest, a hollow nest, a ground nest or a ledge nest, and how many eggs fit. A few birds nest anywhere, and they count as every kind.`,
  `<b>Wingspan</b>: in centimetres. It matters for hunting, and for some goals.`,`<b>Power</b>: what it does, and when. Some birds have none.`)
  +ex(`${c.name} costs ${costWords(c)} and can live ${live(c)}. It’s worth ${n_(c.pts,'point')}, and its nest holds ${n_(c.eggs,'egg')}.`); }],

['places','Where everything is',x => table(['In the valley','What it is'],[
  ['The branch in front','Your hand: the birds you can invite. Only you see them.'],['The basket','Your food.'],['The tree, the meadow, the water','Your canopy, meadow and shore.'],
  ['The feeding stone','Food for everybody to take from.'],['The birds wading by the shore','The 3 birds on show.'],['The mist','The deck. You see who it is only when it comes to you.'],['The 4 standing stones','The season goals.'],
  ...(x&X.LAMP?[['The lamp','The habitat where your newest bird wakes twice.']]:[]),...(x&X.HIVE?[['The hive','Where you brew honey.']]:[]),...(x&X.TRELLIS?[['The vine','The Trellis, with its leaves.']]:[])])],

['start','Before the first turn',() => p(
  `You get ${HAND} birds, ${FED} foods (1 of each) and 2 secret aims.`,
  `Keep as many birds as you like, but <b>each one you keep costs you 1 food</b>. The food you have left has to pay for them. Then choose 1 aim. Nobody else sees it.`)
  +ex(`You keep 2 birds and give up 2 foods. That leaves you ${FED-2} foods to pay for them.`)],

['turn','A turn',(x,n) => p(`On your turn you do <b>1 of 4 things</b>:`)+ul(
  `<b>Invite</b> a bird from your hand into your garden.`,`<b>Visit the canopy</b> to take food.`,`<b>Visit the meadow</b> to lay eggs.`,`<b>Visit the shore</b> to draw cards.`)
  +p(`${n===1?'':'Then the next player has a turn. '}When a turn ends, empty places among the 3 birds on show are filled from the deck.`)],

['touch','Looking first, and Undo',() => p('<b>Every card at once.</b> The two buttons above your hand open a list you can scroll: all the cards in your hand, and the birds on show. They’re there for every question, also while you choose your first birds. Touch a card in the list to choose it, or its i to read more.','<b>A touch only shows.</b> Touch a food, a habitat, a bird on show or a place for an egg, and you see what it would do. It happens only when you press the button. The ×, or a touch anywhere else, leaves everything as it was.',
  '<b>Undo</b> is at the top right. During your own turn it takes back your last step, and you can press it again for the one before. A step stays once something new has come to light, such as a card from the deck or food that fell by chance. With other players, it also stays once your turn is over. When Undo is pale, touch it and it tells you why.')],

['invite','Inviting a bird',() => { const c=pick(named('Blackbird'),c => c.cost.length===2&&c.beds.length>1), at=[...c.beds].map(z => 'cms'.indexOf(z)), up=b => [2,3,1,4].find(k => EGGCOST[k]&&POWER[b][k+1]>POWER[b][k]), b=at.find(b => up(b)===2)||at[0]||0, k=up(b), what=[['food','foods'],['egg','eggs'],['card','cards']][b]; return p(
  `Choose a card from your hand and a habitat it can live in. It takes the next free place there. You pay the food on the card, and <b>later places also cost eggs</b>, which you take off any of your birds.`)
  +table(['Place',...EGGCOST.map((_,i) => i+1)],[['Eggs',...EGGCOST]])
  +ex(`You already have ${k} birds ${BEDS[b]==='shore'?'on':'in'} your ${BEDS[b]} and invite ${c.name}. You pay ${costWords(c)}, and ${n_(EGGCOST[k],'egg')} for the ${ORD[k]} place. With ${k+1} birds there, each visit now brings ${n_(POWER[b][k+1],...what)} instead of ${POWER[b][k]}.`)
  +p(`A bird that has moved in never leaves your garden. You don’t get back what you paid.`); }],

['pay','Paying with other food',x => { const c=pick(named('Kingfisher'),c => c.cost==='ff'), f=c.cost[0], o=FOODS.filter(k => k!==f).slice(0,2), any=birds().some(c => c.cost.includes('*')); return p(
  `If you’re missing a food, <b>any 2 other foods can stand in for it</b>. You can do that for as many of the foods in the cost as you like.${any?' Some birds also ask for food of any kind: there, whatever you like will do.':''}`)
  +ex(`${c.name} costs ${costWords(c)}. You have only 1, so you pay ${fd(f)}, and ${list(o.map(k => fd(k)))} for the other one.`)
  +p(`This works only for inviting birds. When a bird’s power asks for a certain food, it has to be that food.${x&X.HIVE?' Honey is the best stand-in of all: 1 honey counts as any 1 food.':''}`); }],

['canopy','The canopy: food',x => p(
  `The <b>feeding stone</b> lies in the middle, and everybody takes food from it. It holds ${game(2,x).tray.length} foods, dealt by chance. Some can be ${list(E.FACES.find(f => f.length>1).split('').map(f => FOOD[f][0]),'or')}: you choose which one you take.`,
  `The more birds live in your canopy, the more you take:`)+grows(0,'Food')
  +p(`When the stone is empty, it’s filled again. If everything left on it is the same food, you may fill it again before you take.`)
  +ex(`2 birds live in your canopy, so you take ${n_(POWER[0][2],'food')}, one after the other. If only berries are left, you can take a berry, or fill the stone and choose from what comes.`)],

['meadow','The meadow: eggs',() => p(`You lay eggs on your birds, on any of them, in any habitat. Each nest holds only as many as the card says.`)+grows(1,'Eggs')
  +p(`Eggs do 2 things: each one is worth 1 point at the end, and you need them for the later places in a habitat.`)
  +ex(`3 birds live in your meadow, so you lay ${n_(POWER[1][3],'egg')}. You can put them all on one bird, if its nest has room, or spread them out.`)],

['shore','The shore: cards',() => p(`You draw birds into your hand. Each card is one of the 3 on show, or the top card of the deck. There’s no limit to how many you can hold.`)+grows(2,'Cards')
  +ex(`No birds live on your shore yet, so you draw ${n_(POWER[2][0],'card')}. With 3 birds there you’d draw ${POWER[2][3]}.`)],

['trade','One more, if you like',() => p(`Once <b>2 or more birds</b> live in a habitat, every visit there also offers you 1 trade:`)+table(['Habitat','You give','You get'],[['Canopy','1 card','1 more food'],['Meadow','1 food','1 more egg'],['Shore','1 egg','1 more card']])+p(`You can always say no.`)],

['wake','Waking the birds',() => { const L=[pick(named('Goldfinch'),c => c.pow&&c.pow.on==='visit'&&c.beds.includes('c')),pick(named('Jay'),c => c.pow&&c.pow.on==='visit'&&c.beds.includes('c')),pick(named('Robin'),c => c.pow&&c.pow.on==='visit'&&c.beds.includes('c'))], who=['Goldfinch','Jay','Robin'].every(s => birds().some(named(s))); return p(
  `This is the heart of the game. After you’ve taken what a visit brings, the birds in that habitat wake <b>one after another, from the newest back to the first</b>. Each one with a power for visits does what its card says.`)
  +(who?ex(`${L[0].name} moved into your canopy first, then ${L[1].name}, then ${L[2].name}. You visit the canopy and take ${n_(POWER[0][3],'food')}. Then ${L[2].name} wakes, then ${L[1].name}, then ${L[0].name}. ${L.slice().reverse().map(c => `${c.name}: ${DEEP.line(c.pow)}`).join(' ')}`):'')
  +p(`So a bird that wakes on visits is worth more the earlier you invite it. Not every power works that way. The label on the card says when:`)+ul(
  `<b>Visit</b>: every time you visit its habitat.`,`<b>On arrival</b>: once, when you invite it.`,`<b>Others’ turns</b>: when another player does what the card says. It works once between your own turns, by itself.`,
  `<b>Each season</b>: when a season ends.`,`<b>At the end</b>: once, after the last season.`); }],

['powers','What powers can do',() => { const h=pick(named('Barn Owl'),c => c.pow&&c.pow.do[0][0]==='hunt'), u=(h.pow.do.find(d => d[0]==='hunt')||[0,50])[1], y=pick(c => c.w<u), z=pick(named('Raven'),c => c.w>=u); return ul(
  `<b>Bring food, eggs or cards</b>, just like a visit. A few bring something for every player.`,
  `<b>Store food</b> on the bird. You can’t spend it, but each one is worth 1 point at the end.`,
  `<b>Add to a flock.</b> A card goes face down under the bird, from your hand or from the deck, and is worth 1 point at the end.`,
  `<b>Hunt.</b> The deck’s top card is turned over. If that bird’s wings are small enough, it’s caught and joins the flock. If not, it’s thrown away.`,
  `<b>Swap</b> 1 food for another, <b>wake</b> another bird once more, <b>move</b> to another habitat, or let you <b>invite</b> one more bird.`)
  +ex(`${h.name} catches birds with wings under ${u} cm. If the card is ${y.name}, ${y.w} cm, it’s caught. ${z.name}, ${z.w} cm, gets away.`)
  +p(`If a card says “you may”, you’re asked first, and you can say no. When it couldn’t do anything, you aren’t asked.`); }],

['seasons','The four seasons',(x,n) => p(`The game lasts ${TURNS.length} seasons, and each one is shorter than the last:`)+table(['Season',...TURNS.map((_,i) => i+1)],[['Turns each',...TURNS]])
  +p(n===1?`That makes ${sum(TURNS)} turns in all. When your turns are used up, a season ends like this:`:`That makes ${sum(TURNS)} turns for each player. When everybody has had their turns, a season ends like this:`)+ul(
  `Birds with a power for each season wake. After season ${TURNS.length}, those with a power for the end wake too.`,`The season goal is counted.`,`The 3 birds on show leave, and 3 new ones take their place.`,n>1&&`The next player goes first in the new season.`)],

['goals','Season goals and your aim',x => { const four=!!(x&X.LONG)&&FOURTH, w=PLACE[0]; return p(
  `Each season has its own goal, and you can see all ${PLACE.length} from the start. When a season ends, everybody counts what it asks for, such as “${GOALS[0].t.toLowerCase()}”. The more you have, the more points you get:`)
  +table(['Season',...ORD.slice(0,four?4:3).map(cap)],PLACE.map((r,i) => [i+1,...r,...(four?[FOURTH[i]]:[])]))
  +p(`Players with the same number share the place and each get all its points. The places right after it are skipped. If you have none, you get nothing.`)
  +ex(`In season 1, you and Mira both have 3 birds that count, and Tom has 1. You and Mira are both first and get ${n_(w[0],'point')} each. Second place is skipped, so Tom is third and gets ${w[2]}.`)
  +p(`Your <b>secret aim</b> is counted once, at the very end. You can look at it at any time.`); }],

['score','The final score',x => { const L=[[named('Peregrine'),c => c.pts>6],[named('Jay'),c => c.pow],[named('Robin'),c => c.pts===2]].map(t => pick(...t)), S=game(2,0), P=S.P.A; P.beds=[[{c:L[1].id,i:1,e:1,s:3,u:0}],[{c:L[2].id,i:2,e:2,s:0,u:0}],[{c:L[0].id,i:3,e:0,s:0,u:2}]]; P.goal=PLACE[0][0]; P.aims=[]; S.phase='turn'; const o=E.score(S,'A'); return p(`When season ${TURNS.length} is over, add up:`)+ul(
  `the points on your birds`,`your secret aim`,`the points from the season goals`,`1 point for each egg`,`1 point for each stored food`,`1 point for each card in a flock`,x&X.TRELLIS&&`1 point for each leaf in your largest group on the Trellis`)
  +ex(`A very small garden: ${L.map(c => `${c.name} (${c.pts})`).join(', ')}. That’s ${o.birds} for the birds. There are ${o.eggs} eggs, ${o.stored} stored seeds and a flock of ${o.swarm}, and season goals brought ${o.goals}. In all: ${o.total} points, and then the secret aim.`)
  +p(`If two players have the same score, the one with more food left wins. If that’s the same too, they share the win.`); }],

['more','Expansions',(x,n) => { const on=XP.filter(e => x&e.bit), off=XP.filter(e => !(x&e.bit)); return p(on.length?`Switched on in this game: ${list(on.map(e => e.name))}.`:'None of these are switched on in this game. You choose them before you start, in any mix.')
  +on.map(e => `<h4>${e.name}</h4>`+e.full(x,n)).join('')+(off.length?(on.length?p(`<b>Also there</b>, for another game:`):'')+ul(...off.map(e => `<b>${e.name}.</b> ${e.short}`)):''); }],

['alone','Playing alone',() => p(`You can play by yourself, with the same rules and the same number of turns. Nobody else takes food or birds from under your nose. Two things are different:`)+ul(
  `Each season goal has a target to reach instead of others to beat. Reach it for the points of first place (${list(PLACE.map(r => r[0]))}), get two thirds of the way for second place, and anything above 0 still counts as third.`,
  `Birds that wake on others’ turns never wake. They’re still worth their points and their nests, but choose others if you can.`)+p(`Play for your own best score, then try to beat it.`)],

['tips','Good to know',() => { const nest=pick(c => c.eggs===Math.max(...birds().map(c => c.eggs))); return ul(
  `<b>Cheap birds first.</b> Every bird makes its habitat stronger for the rest of the game, so an early bird that costs 1 food does more than it seems.`,
  `<b>Build where you need it.</b> Always short of food? Put the next bird in the canopy.`,
  `<b>Birds that wake on visits come early, birds with many points later.</b> In season 1 a power has ${sum(TURNS)} turns to work for you. In season ${TURNS.length} it has ${TURNS[TURNS.length-1]}.`,
  `<b>Keep some eggs ready.</b> Without any, you can’t go past the first place in a habitat.`,
  `<b>Look at the season goal before you invite.</b> If two birds cost about the same, take the one that counts.`,
  `<b>Big nests matter.</b> ${nest.name} has room for ${nest.eggs} eggs, and that’s ${nest.eggs} points you can lay later.`,
  `<b>At the very end, lay eggs.</b> In your last few turns the meadow is often the surest way to more points: with 3 birds there, it’s ${POWER[1][3]} points a visit.`,
  `<b>Don’t hold on to too many cards.</b> A bird in your hand is worth nothing when the game ends.`); }],
];

// ---------- the expansions ----------
const XP = [
  {bit:X.LAMP,name:'Lamplight',short:'A lamp stands over one habitat each season. The newest bird there wakes twice.',
    full:() => p(`A lamp stands over one habitat. When you visit that habitat, <b>your newest bird there wakes twice</b>. The lamp is in the same place for everybody. After each season it moves to another habitat, by chance.`,`It only helps if your newest bird has a power for visits, so think about who you invite last.`)},
  {bit:X.HIVE,name:'The Hive',short:'Brew nectar and a berry into honey, which can pay for any food.',
    full:() => p(`After you’ve taken food in the canopy, you may turn <b>1 nectar and 1 berry into 1 honey</b>, before your birds wake. When you invite a bird, 1 honey pays for any 1 food.`,`Honey doesn’t keep: when a season ends, you can keep only 2. The rest is gone.`)},
  {bit:X.TRELLIS,name:'The Trellis',short:'Climb a shared vine for gifts, and score for your largest group of leaves.',
    full:(x,n) => { const T=game(n,x|X.TRELLIS).trellis; return p(`One vine grows for everybody, ${T.leaf.length/T.cols} rows high${n>1?` and ${T.cols} leaves wide with ${n} players`:` and ${T.cols} leaves wide`}. Every leaf belongs to a habitat, and many hold a gift: a food, an egg to lay or a card to draw.`,
      `Each time you invite a bird, you may climb to <b>1 free leaf of the habitat it moved into</b>. The leaf has to be on the bottom row, or touch one you already have. You take its gift, and the leaf is yours for good.`,
      `At the end, your largest group of touching leaves is worth <b>1 point a leaf</b>. Leaves that touch nothing of yours still brought their gift, but they don’t join that group.`); }},
  {bit:X.LONG,name:'The Long Table',short:`Room for up to ${E.maxSeats(X.LONG)} players, with more food on the stone.`,
    full:x => p(`Up to ${E.maxSeats(X.LONG)} players can play, where it’s usually ${E.maxSeats(0)}. The feeding stone holds ${game(2,x).tray.length} foods instead of ${START.tray.length}.${FOURTH?` In the season goals, fourth place counts too: ${list(FOURTH)} points in the ${TURNS.length} seasons.`:''}`)},
];
const toc = SECTIONS.map(([id,title]) => ({id:'g-'+id,title}));
function html(o){ const x=(o&&o.x)|0, n=Math.min(E.maxSeats(x),Math.max(1,(o&&o.n)|0||2)); return SECTIONS.map(([id,title,body]) => `<section id="g-${id}"><h3>${title}</h3>${body.length>1?body(x,n):body(x)}</section>`).join(''); }

// ---------- one bird ----------
const link = c => `<button class="glink" data-act="gcard" data-c="${c.id}">${c.name}</button>`;
const deeds = c => c.pow?c.pow.do.map(d => d[0]==='all'?d[1]:d):[], does = (c,k,u) => deeds(c).some(d => d[0]===k&&(u==null||d[1]===u)), together = (a,b) => [...a.beds].some(k => b.beds.includes(k));
const visits = c => !!c.pow&&c.pow.on==='visit';
// a few others that fit, best first, the same every time
const some = (c,ok,val,n=3) => birds().filter(o => o.id!==c.id&&(!o.x||o.x===16||o.x===c.x)&&ok(o)).map((o,i) => [o,val?val(o):0,i]).sort((a,b) => b[1]-a[1]||a[2]-b[2]).slice(0,n).map(z => link(z[0]));
// does this goal or aim count the bird, once it has lived in the garden for a while? Goals that count nearly everybody say nothing about it
const NOFOOD = {s:0,b:0,g:0,f:0,n:0,h:0};
function counted(c,L,f){
  const made={e:c.eggs,s:does(c,'store')?1:0,u:does(c,'swarm')||does(c,'hunt')?1:0}, score=f => c2 => { const m=c2===c?made:{e:c2.eggs,s:does(c2,'store')?1:0,u:does(c2,'swarm')||does(c2,'hunt')?1:0};
    return Math.max(...[...c2.beds].map(k => { const L=Array.from({length:4},(_,i) => ({c:c2.id,i,...m})), beds=[[],[],[]]; beds['cms'.indexOf(k)]=L; return f(L,{beds,hand:[],food:NOFOOD}); })); };
  const out=[]; for(const z of L){ const v=score(z[f]); if(!(v(c)>0)) continue; const share=birds().filter(o => v(o)>0).length/CARDS.length; if(share<=.6) out.push([share,z.name||z.t]); }
  return out.sort((a,b) => a[0]-b[0]).slice(0,3).map(z => z[1]);
}
function fits(c){
  const pw=c.pow, out=[], add=(t,L) => { if(L.length) out.push(`${t} ${list(L)}.`); };
  if(!pw) out.push(`It does nothing after it moves in, so there’s no hurry. Invite it when you have the food and a place to spare.`);
  else out.push({visit:'Invite it early. It wakes on every visit from then on.',arrive:'It works only once, so invite it when you can use what it brings right away.',watch:'It’s better with more players, and early in the game. If you play alone, it never wakes.',season:`Invite it early: from season 1 it works ${TURNS.length} times.`,last:'It works only at the very end, so it can come late. Just don’t leave it in your hand.'}[pw.on]);
  const wants=[...new Set(deeds(c).filter(d => d[0]==='pay').map(d => d[1]))], brings=f => o => o.id!==c.id&&(does(o,'food',f)||deeds(o).some(d => d[0]==='tray'&&d[1].includes(f)));
  wants.forEach(f => add(`It needs ${FOOD[f][1]}. For more of those:`,some(c,brings(f),visits)));
  if(does(c,'swarm','hand')) add('It uses up cards. For new ones:',some(c,o => does(o,'draw'),visits));
  const nest=deeds(c).find(d => d[0]==='egg'&&['cup','hollow','scrape','ledge'].includes(d[1])); if(nest) add('With the right nest for its eggs:',some(c,o => o.sh===nest[1],o => o.eggs));
  if(does(c,'again')) add('Good to have in the same habitat:',some(c,o => visits(o)&&together(c,o)&&!does(o,'again'),o => (does(o,'swarm')?3:0)+(does(o,'store')?2:0)+(does(o,'egg')?1:0)));
  if(does(c,'invite')) add('Cheap company for the same habitat:',some(c,o => together(c,o)&&o.cost.length<2,o => o.pts));
  const lay=c.sh==='any'?[]:some(c,o => deeds(o).some(d => d[0]==='egg'&&d[1]===c.sh),visits); add('For eggs in its nest:',lay);
  if(visits(c)&&!does(c,'again')) add('To wake it once more:',some(c,o => does(o,'again')&&together(c,o),null,2));
  if(does(c,'hunt')) out.push(`Hunting is a gamble: ${Math.round(100*birds().filter(o => o.w<deeds(c).find(d => d[0]==='hunt')[1]).length/CARDS.length)} out of 100 birds are small enough.`);
  if(c.eggs>4) out.push(`Its nest holds ${c.eggs} eggs, more than most, so it’s a good place for your last visits to the meadow.`);
  add('Aims that count it:',counted(c,AIMS,'s')); add('Season goals that count it:',counted(c,GOALS.filter(z => !z.x),'n').map(t => `“${t}”`));
  return out;
}
function card(id){
  const c=C[id]; if(!c) return ''; const f=FACTS[c.name];
  return `<div class="gcard"><h4>What it does</h4>${p(DEEP.power(c.pow,true))}<h4>Goes well with</h4>${ul(...fits(c))}${f?`<h4>The real bird</h4>${p(f)}`:''}</div>`;
}

// ---------- the real birds ----------
// Common knowledge, told in our own words. By name, so a card keeps its fact if the list is put in another order. When unsure, leave it out.
const FACTS = {
  'Goldfinch':'It loves the seeds of thistles and teasels, and its thin bill reaches right in between the spines. A group of goldfinches is called a charm.',
  'Wren':'It’s tiny, but its song is astonishingly loud. The male builds several nests, and the female picks the one she likes.',
  'Nightingale':'It’s famous for singing at night, though it sings by day as well. It spends the winter in Africa.',
  'Peregrine':'No animal is faster: in a dive it can go beyond 300 km an hour. It nests on cliffs, and on tall buildings in cities.',
  'Kingfisher':'It dives head first after small fish. Its nest is at the end of a tunnel that it digs into a river bank.',
  'Robin':'It sings nearly all year round, even in the middle of winter. Those sweet songs tell other robins to keep out.',
  'Jay':'Every autumn it buries thousands of acorns for the winter. The ones it forgets can grow into oaks.',
  'Blue Tit':'Its blue cap also shines in ultraviolet, which other blue tits can see and we can’t.',
  'Hoopoe':'It opens its crest like a fan when it lands or gets excited. Its name sounds like its call, a soft oop-oop-oop.',
  'House Sparrow':'It has lived close to people for thousands of years. It keeps its feathers clean by bathing in dust.',
  'Barnacle Goose':'It often nests on high ledges in the Arctic. The chicks can’t fly yet when they jump down to find food.',
  'Barn Owl':'It can catch a mouse in complete darkness, by its hearing alone. It doesn’t hoot, it screeches.',
  'Lapwing':'In spring it tumbles through the air to show off. It’s also called the peewit, after its call.',
  'Avocet':'It sweeps its upturned bill from side to side through shallow water and finds its food by touch.',
  'Magpie':'It’s one of the few animals that seem to know themselves in a mirror. It often builds a roof of thorny twigs over its nest.',
  'Rainbow Lorikeet':'Its tongue ends in a tiny brush, made for lapping up nectar and pollen. You can see it in gardens in the middle of Australian cities.',
  'Waxwing':'It’s named after the red tips on its wing feathers, which look like drops of sealing wax. In some winters large flocks fly far south to look for berries.',
  'Nuthatch':'It can walk down a tree trunk head first. If the hole to its nest is too wide, it makes it smaller with mud.',
  'Woodpigeon':'It feeds its chicks on a kind of milk that both parents make in their throats. When it takes off, its wings clap.',
  'Cuckoo':'It lays its eggs in the nests of other birds and lets them raise the chick. Its call is its name.',
  'Raven':'It’s one of the cleverest birds. It solves puzzles, and hides its food more carefully when another raven is watching.',
  'Swallow':'It catches insects in flight. Every autumn it flies from Europe to Africa, and in spring it comes back.',
  'Blackbird':'Only the male is black, with a yellow bill. The female is brown. He likes to sing from a high place at dusk.',
  'Resplendent Quetzal':'It lives in the cloud forests of Central America. The tail feathers of a male can be longer than the rest of him.',
  'Arctic Tern':'No animal sees more daylight. It spends the summer in the far north, then flies to the other end of the world for a second summer.',
  'Mallard':'The loud quack comes from the female. The male has a much softer voice. Most farmyard ducks descend from this bird.',
  'White Stork':'It has hardly any voice, so it greets its mate by clapping its bill. A pair often comes back to the same huge nest year after year.',
  'Osprey':'It eats almost nothing but fish. It plunges in feet first, and flies off with the fish’s head pointing forward.',
  'Starling':'On winter evenings thousands of them wheel through the sky together, which is called a murmuration. It’s also good at copying sounds.',
  'Common Crane':'Pairs dance: they bow, leap and throw sticks in the air. Their trumpeting carries for kilometres.',
  'Tawny Owl':'The well-known “tu-whit, tu-whoo” is often two owls: one calls and another one answers.',
  'Nightjar':'By day it sits still on the ground and looks just like a dead leaf. After sunset the male sings one long purring note, for minutes on end.',
  'Greater Honeyguide':'In parts of Africa it leads people to the nests of wild bees. They take the honey, and it eats the wax and the grubs they leave.',
  'Bullfinch':'In spring it nibbles the buds of fruit trees, which gardeners don’t love. Its call is a soft, sad whistle.',
  'Crossbill':'The tips of its bill cross over, which is just right for prising seeds out of cones. It can nest in the middle of winter if there are enough of them.',
  'Hawfinch':'Its heavy bill can crack a cherry stone. For such a big finch it’s very shy, and it likes to stay high up in the trees.',
  'Golden Oriole':'The male is bright yellow, and still hard to spot among sunlit leaves. His song sounds like a flute.',
  'Firecrest':'It’s one of the smallest birds in Europe, and weighs little more than a sheet of paper.',
  'Long-tailed Tit':'It makes a stretchy, ball-shaped nest of moss, cobwebs and feathers. On cold nights a whole family huddles in a row to keep warm.',
  'Great Spotted Woodpecker':'It doesn’t sing in spring, it drums: many beats a second on a dead branch.',
  'Green Woodpecker':'It’s often on the ground, licking up ants with a long, sticky tongue. Its call sounds like loud laughter.',
  'Redstart':'Its name means “red tail”, because “start” is an old word for tail. It hardly ever keeps that tail still.',
  'Rook':'Rooks nest close together at the tops of tall trees. You can tell a grown-up by the bare, pale skin around its bill.',
  'Jackdaw':'It’s a small crow with pale eyes. Pairs usually stay together for life, and they like to nest in chimneys.',
  'Nutcracker':'Every autumn it hides tens of thousands of seeds. It finds most of them again, even under the snow.',
  'Capercaillie':'It’s the largest grouse in the world. In spring the male fans his tail and sings a strange song of clicks and pops.',
  'Turtle Dove':'It got its name from its call, a soft turr-turr, and has nothing to do with turtles. It spends the winter in Africa.',
  'Red Kite':'It steers with its forked tail, which twists all the time as it glides. It likes to decorate its nest with things people have lost.',
  'Skylark':'It sings while it climbs straight up into the sky, and can go on for many minutes without a break.',
  'Stonechat':'Its call sounds like two pebbles knocked together, and that’s how it got its name.',
  'Yellowhammer':'People like to hear “a little bit of bread and no cheese” in its song: a row of quick notes and one long one.',
  'Red-backed Shrike':'It keeps a larder: it sticks beetles and other catches on thorns and eats them later.',
  'Bee-eater':'Before it eats a bee, it rubs the insect against a branch to get rid of the sting. It nests in tunnels in sandy banks.',
  'Lilac-breasted Roller':'It rolls and tumbles through the air to impress a mate. That’s where rollers got their name.',
  'Common Swift':'It eats, drinks and even sleeps in the air. When it isn’t nesting, it can fly for months without landing.',
  'Rock Ptarmigan':'It’s white in winter and brown or grey in summer, so it’s hard to see all year round. Even its feet have feathers.',
  'Golden Pheasant':'It comes from mountain forests in China. In spite of his colours, the male is hard to find in the dark undergrowth.',
  'Great Bustard':'It’s one of the heaviest birds that can fly. In spring the male turns himself into a big ball of white feathers.',
  'Kestrel':'It hovers over one spot with its head perfectly still, and looks for voles in the grass below.',
  'Golden Eagle':'A pair often uses the same nest for years and adds more sticks each time, until it’s enormous.',
  'Bearded Vulture':'It lives mostly on bones. It drops the big ones onto rocks from high up, to break them into pieces it can swallow.',
  'Harris’s Hawk':'Most birds of prey hunt alone. This one hunts with its family, a bit like a pack of wolves.',
  'Grey Partridge':'A hen can lay more than 15 eggs in one nest. In winter the family stays together and sleeps in a circle on the ground.',
  'Wallace’s Fruit Dove':'It’s named after Alfred Russel Wallace, who explored the islands of Southeast Asia. As its name says, it lives on fruit.',
  'Dipper':'It walks along the bottom of fast streams to look for food. On the stones above the water it bobs up and down.',
  'Bearded Reedling':'In summer it eats insects, and in winter the seeds of reeds. The male’s “beard” is really a black moustache.',
  'Grey Heron':'It stands in the water without moving, then strikes in a flash. Herons often nest together in the tops of trees.',
  'Little Egret':'It has black legs and bright yellow feet. It stirs the mud with them to scare up small fish.',
  'Bittern':'The deep boom of the male can be heard kilometres away. When it’s alarmed it points its bill at the sky and looks just like the reeds.',
  'Greater Flamingo':'It’s pink because of what it eats: tiny shrimps and algae. It feeds with its head upside down.',
  'Roseate Spoonbill':'It swings its open bill from side to side through the water, and snaps it shut when it feels something.',
  'Scarlet Ibis':'Young ones are brown. They turn red as they grow up, from the crabs and shrimps they eat.',
  'Black Swan':'It lives in Australia. Until they saw one there, people from Europe were sure that every swan was white.',
  'Red-breasted Goose':'In the Arctic it likes to nest close to falcons and owls, because they keep the foxes away.',
  'Bar-headed Goose':'On its journeys it crosses the Himalayas, and few birds ever fly higher.',
  'Shelduck':'It often nests in old rabbit holes. Later, the ducklings of several families may be looked after together.',
  'Mandarin Duck':'It nests in holes high up in trees. Soon after they hatch, the ducklings jump out one after another and land softly.',
  'Shoveler':'The edges of its big bill work like a comb, and hold back tiny bits of food from the water. Groups swim in circles to stir it up.',
  'Smew':'The male is white with fine black lines, like cracked ice. It nests in tree holes that woodpeckers have left.',
  'King Eider':'The male carries an orange shield above his bill. It spends the winter on icy northern seas and dives for shellfish.',
  'Great Crested Grebe':'Pairs dance on the water, and rise up breast to breast with weed in their bills. The chicks ride on their parents’ backs.',
  'Black-throated Loon':'Its legs sit so far back that it can hardly walk, but underwater it’s a superb swimmer. It wails across quiet northern lakes.',
  'Coot':'The white patch on its forehead gave English the saying “as bald as a coot”. Flaps on its toes help it swim.',
  'Purple Swamphen':'It can hold its food up in one foot while it eats, like a parrot. Long toes help it walk over floating plants.',
  'Oystercatcher':'It opens mussels with its strong bill. Some hammer the shell and others prise it open.',
  'Curlew':'Its long, curved bill reaches worms deep in the mud. Its name sounds like its call, a clear, rising cur-lee.',
  'Snipe':'In spring the male dives through the air so fast that his tail feathers hum. It sounds like a bleating goat.',
  'Ruff':'In spring each male grows a big collar of feathers, and hardly any two are alike. They meet to show them off to the females.',
  'Turnstone':'It does what its name says: it flips over stones and seaweed to see what’s hiding underneath.',
  'Ringed Plover':'If somebody comes too close to its nest, it pretends to have a broken wing and leads them away.',
  'Black-winged Stilt':'Hardly any bird has longer legs for its size. In flight they trail far behind it.',
  'Sanderling':'It runs after each wave as it goes out, picks up what’s left behind, and races back before the next one comes.',
  'Bar-tailed Godwit':'It flies from Alaska to New Zealand across the open ocean, without stopping once. That takes more than a week.',
  'Puffin':'It can carry a whole row of small fish in its bill at once. In winter the bill loses its bright colours.',
  'Razorbill':'The chick leaves the cliff before it can really fly. It jumps down to the sea, where its father looks after it.',
  'Gannet':'It dives into the sea like an arrow, at up to 100 km an hour. Pockets of air under its skin soften the blow.',
  'Great Cormorant':'Its feathers soak up water when it dives. Afterwards it stands with its wings spread out to dry.',
  'Black-headed Gull':'Its head is really dark brown, and only in summer. In winter just a dark spot behind the eye is left.',
  'Black Skimmer':'The lower half of its bill is longer. It flies low, cuts through the water with it, and snaps shut when it touches a fish.',
  'Dalmatian Pelican':'It’s one of the heaviest birds that can fly. In spring the pouch under its bill turns orange-red.',
  'Wilson’s Storm Petrel':'It’s hardly bigger than a sparrow, yet it lives on the open ocean. Its feet patter over the waves as if it could walk on water.',
  'Wandering Albatross':'No living bird has longer wings. It glides over the southern ocean for hours and hardly ever beats them.',
  'Emperor Penguin':'The father keeps the egg warm on his feet through the Antarctic winter, for about 2 months, without eating.',
  'Rockhopper Penguin':'It doesn’t waddle up a rocky shore like other penguins. It jumps, with both feet together.',
  'Magnificent Frigatebird':'The male blows up his red throat like a balloon to be noticed. It also steals fish from other seabirds in the air.',
  'Blue-footed Booby':'The male dances by lifting one foot after the other, to show her how blue they are.',
  'Red-tailed Tropicbird':'It can barely walk, but it’s at home over the open ocean. Two long, thin red feathers trail behind it.',
  'Inca Tern':'It wears a curly white moustache. It lives on the coasts of Peru and Chile, where cold water is full of fish.',
  'Snail Kite':'It eats almost nothing but snails. Its thin, curved bill is made for pulling them out of their shells.',
  'Scarlet Macaw':'Pairs usually stay together for life, and fly with their wings nearly touching. Many meet at river banks to eat clay.',
  'Hyacinth Macaw':'It’s the longest parrot of all. Its bill cracks palm nuts that hardly any other animal can open.',
  'Toco Toucan':'Its huge bill is very light. It also works like a radiator: when it’s hot, the toucan loses heat through it.',
  'Hoatzin':'Its chicks have claws on their wings. When there’s danger they drop into the water, and later climb back up the tree.',
  'Cock-of-the-rock':'The males meet in the forest to dance and squawk for the females. It’s the national bird of Peru.',
  'Sunbittern':'When it spreads its wings, two big “eyes” appear. That can scare an attacker away.',
  'Turquoise-browed Motmot':'Its tail ends in two little paddles, and it swings them from side to side like a pendulum.',
  'Greater Rhea':'The father sits on the eggs of several females at once, and brings up all the chicks by himself.',
  'Ruby-throated Hummingbird':'It beats its wings about 50 times a second. On their journeys, many fly straight across the Gulf of Mexico.',
  'Sword-billed Hummingbird':'Its bill can be longer than the rest of its body, so it reaches nectar no other bird can. It tidies its feathers with its feet.',
  'Paradise Tanager':'It wears green, blue, black and red all at once. It travels through the treetops of the Amazon in small groups.',
  'Rufous Hornero':'It builds a nest of mud that looks like a little clay oven, and the sun bakes it hard. It’s the national bird of Argentina.',
  'Scissor-tailed Flycatcher':'Its long tail opens and closes like a pair of scissors as it chases insects through the air.',
  'Great Kiskadee':'It shouts its own name: kis-ka-dee! It eats nearly anything: insects, fruit and even small fish.',
  'Painted Bunting':'The male is blue, green and red, as if somebody had tried out every colour in the box. The female is green all over.',
  'Scarlet Tanager':'In autumn the male changes his red feathers for green ones, and only his dark wings stay the same. Then he flies to South America.',
  'Northern Cardinal':'The female sings too, which not many songbirds in North America do. It stays all winter, bright red against the snow.',
  'Eastern Bluebird':'It became rare when it ran out of holes to nest in. Nest boxes that people put up helped to bring it back.',
  'Blackburnian Warbler':'The throat of the male glows like a flame. His song ends on a note so high that not everybody can hear it.',
  'Red-winged Blackbird':'The male shows his red shoulders when he sings. When he’d rather not be noticed, he covers them up.',
  'Western Meadowlark':'It sings like a flute from fence posts on the prairie. Several of the United States chose it as their state bird.',
  'Baltimore Oriole':'It weaves a deep bag for its nest and hangs it from the tip of a branch. It loves ripe fruit.',
  'Pileated Woodpecker':'It chops deep, square holes in dead trees to get at the ants inside. Other animals move into its old nest holes.',
  'Acorn Woodpecker':'A family fills a tree with acorns, each in its own little hole. There can be thousands of them.',
  'Greater Roadrunner':'It can fly, but it would rather run. It’s quick enough to catch lizards and even rattlesnakes.',
  'Wild Turkey':'It looks too heavy to fly, but every evening it flaps up into a tree to sleep.',
  'California Quail':'The plume on its head looks like one feather, but it’s several of them close together.',
  'Burrowing Owl':'It nests underground, often in a hole that a prairie dog has dug. You can see it by day, running about on its long legs.',
  'Andean Condor':'It can glide for hours on rising air with hardly a wingbeat. It can live for more than 50 years.',
  'King Vulture':'Its bare head is orange, yellow and purple. At a meal, the smaller vultures usually make way for it.',
  'Harpy Eagle':'It’s one of the largest and strongest eagles in the world. It catches monkeys and sloths in the treetops.',
  'Secretarybird':'It hunts on foot, walking for kilometres through the grass. It kills snakes by stamping on them with its long legs.',
  'Grey Crowned Crane':'It loves to dance at any time of year. It can also perch in trees, which most other cranes can’t.',
  'Shoebill':'It stands still in the swamp for hours, then falls on a fish with its massive bill. It says hello by clattering that bill.',
  'Superb Starling':'It isn’t shy, and in East Africa it often visits picnics. It lives in big families that raise their chicks together.',
  'Village Weaver':'The male knots a hanging nest out of strips of grass. If no female likes it, he takes it apart and starts again.',
  'Red Bishop':'For part of the year the male is as brown as a sparrow. Then he turns red and black, and buzzes about like a giant bumblebee.',
  'Vulturine Guineafowl':'Its small, bare head looks like a vulture’s. It lives in dry country and can go a long time without drinking.',
  'Ostrich':'It’s the largest bird alive. It can’t fly, but it can run at 70 km an hour.',
  'Hamerkop':'It builds a huge nest of sticks with a roof. It’s so strong that a person could stand on it.',
  'Grey Parrot':'It’s a brilliant mimic. Some have learned to use words for colours, shapes and numbers.',
  'Livingstone’s Turaco':'The red in its wings and the green of its body come from colours that hardly any other bird can make.',
  'Yellow-billed Oxpecker':'It rides on buffaloes and giraffes and picks ticks from their skin. Its sharp claws give it a good grip.',
  'Marabou':'It eats almost anything, and often joins the vultures at a meal. From behind it seems to be wearing a black cloak.',
  'Indian Peafowl':'The long feathers he fans out aren’t his tail, they grow just above it. Every year he drops them and grows new ones.',
  'Himalayan Monal':'It digs for roots and insects with its strong bill, even through snow. It’s the national bird of Nepal.',
  'Red-crowned Crane':'Pairs dance together in the snow. In Japan it stands for a long life and good luck.',
  'Paradise Flycatcher':'Two feathers in the male’s tail are far longer than the rest of him. Some males are rusty red, and others are white.',
  'Oriental Dwarf Kingfisher':'It’s one of the smallest kingfishers. It nests at the end of a tunnel that it digs into a bank of earth.',
  'Red-whiskered Bulbul':'Its “whiskers” are small red patches behind its eyes. It’s a cheerful visitor in gardens in southern Asia.',
  'Common Tailorbird':'It can sew. It makes small holes along the edges of a leaf, pulls them together with plant threads and nests inside.',
  'Black Drongo':'It’s fearless, and chases off crows and kites much larger than itself. Smaller birds like to nest close by.',
  'Java Sparrow':'People kept it as a pet all over the world. So many were caught that it’s now rare in the wild.',
  'Red-billed Leiothrix':'It’s also called the Pekin robin, though it isn’t a robin. Its song is quick and rich, a little like a blackbird’s.',
  'Pheasant-tailed Jacana':'Its toes are so long that it can walk over lily pads. The father sits on the eggs and looks after the chicks.',
  'Kookaburra':'Its call sounds like loud laughter, and the whole family joins in. It’s a kingfisher, but it hardly ever eats fish.',
  'Sulphur-crested Cockatoo':'It’s loud and very clever. In Sydney some have worked out how to open rubbish bins, and others learned it by watching.',
  'Galah':'It’s a real joker: it hangs upside down from wires and plays in the rain. In Australia, a silly person is called a galah.',
  'Budgerigar':'In the wild it’s always green and yellow. It crosses the dry middle of Australia in enormous flocks.',
  'Superb Fairywren':'The male sometimes brings a female a yellow petal as a present. Older brothers often help to feed the chicks.',
  'Superb Lyrebird':'It copies almost any sound: other birds, and even cameras and chainsaws.',
  'Satin Bowerbird':'The male builds a little avenue of sticks and lays out blue things in front of it: feathers, flowers, even bottle tops.',
  'Victoria Crowned Pigeon':'It’s one of the largest pigeons in the world, nearly as big as a turkey. It’s named after Queen Victoria.',
  'Kea':'It’s a parrot that lives in the snowy mountains of New Zealand. It’s so curious that it pulls the rubber off parked cars.',
  'Gouldian Finch':'Some have a red head, many a black one, and a few a yellow one. They’re all the same kind of bird, from northern Australia.',
  'Willie Wagtail':'It swings its tail from side to side to startle insects out of the grass. It often sings on moonlit nights.',
  'Raggiana Bird-of-paradise':'The males gather in one tree, throw up their orange plumes and dance. It’s the national bird of Papua New Guinea.',
  'Zebra Finch':'A young male learns his song from his father, and practises until he gets it right.',
  'Snow Bunting':'It nests farther north than any other songbird. The males arrive while there’s still snow everywhere.',
  'Linnet':'It’s named after flax, or linseed, because it likes the seeds so much. It even feeds seeds to its chicks.',
  'Merlin':'It’s the smallest falcon in Europe. It chases little birds low and fast over open country.',
  'White-tailed Eagle':'It’s the largest eagle in Europe. It had died out in Britain, and came back with young birds brought from Norway.',
  'Great Hornbill':'The female walls herself into a tree hole with her eggs. The male feeds her through a narrow slit until the chicks have grown.',
  'Eurasian Eagle-Owl':'It’s one of the largest owls in the world. The “ears” on its head are only feathers.',
  'Snowy Owl':'Most owls hunt at night. This one also hunts by day, because in the Arctic summer it never gets dark.',
  'Little Owl':'It was the bird of Athena, the Greek goddess of wisdom, and it’s on the coins of ancient Athens.',
  'Long-eared Owl':'Its “ears” are only tufts of feathers. In winter a whole group may sleep in the same tree.',
  'Spectacled Owl':'It’s dark with white rings around its eyes. Young ones look the other way round: white with a dark face.',
  'Tawny Frogmouth':'It isn’t an owl. By day it sits on a branch with its head up, and looks exactly like a broken piece of wood.',
  'Common Potoo':'It builds no nest, but lays its one egg on top of a broken branch. By day it looks like part of the tree.',
  'Night Heron':'When other herons go to sleep, it goes fishing. In the dark you may only hear its short, hoarse croak.',
  'Brown Kiwi':'Its nostrils are at the tip of its bill, so it can smell worms in the ground. It lays an enormous egg for its size.',
  'Stone-curlew':'It isn’t a curlew. It has big yellow eyes for seeing at night, and wails across stony fields after dark.',
  'Oilbird':'It nests in caves and finds its way in the dark by clicking and listening for the echo, much like a bat.',
  'Kakapo':'It’s the heaviest parrot in the world, and the only one that can’t fly. So few are left that every one has a name.',
  'Woodcock':'Its eyes sit so far back that it can see behind itself. On the forest floor it looks like fallen leaves.',
  'Tui':'It has two white tufts at its throat. It mixes clear notes with clicks and coughs, and can even learn to say words.',
  'Malachite Sunbird':'Before nesting, the male turns shining green all over. Its curved bill fits deep into long flowers.',
  'Crimson Sunbird':'It can hover in front of a flower for a moment, but it would rather sit down while it drinks.',
  'Sparkling Violetear':'When it’s cross, it spreads the violet feathers at the sides of its head. It guards its flowers from everybody.',
  'Rufous Hummingbird':'For its size it makes one of the longest journeys of all birds, from Mexico as far as Alaska.',
  'Giant Hummingbird':'It’s the largest hummingbird, about as long as a starling. It lives in the Andes, and beats its wings slowly for a hummingbird.',
  'Honey Buzzard':'It digs up wasps’ nests to eat the grubs. Small, stiff feathers protect its face from the stings.',
  'Eastern Spinebill':'Its long, thin bill reaches deep into flowers. You can often hear its wings as it darts from one to the next.',
  'New Holland Honeyeater':'The tip of its tongue is like a little brush, just right for nectar. When a hawk comes near, it warns everybody.',
  'Cape Sugarbird':'It lives in South Africa, where proteas bloom, and drinks their nectar. The male’s tail is much longer than his body.',
  'Green Honeycreeper':'In spite of its name it eats more fruit than nectar. The male is blue-green with a black head, and the female is green all over.',
  'Bananaquit':'It often pokes a hole in the side of a flower and steals the nectar. In the Caribbean it comes to bowls of sugar.',
  'White-fronted Bee-eater':'It lives in big colonies in river banks. Young birds often help their parents to raise the next chicks.',
  'Iiwi':'It lives only in Hawaii. Long ago its red feathers were used for the cloaks of chiefs.',
  'Wallcreeper':'It climbs up steep cliffs in the mountains, and flicks its red wings open and shut like a butterfly.',
  'Treecreeper':'It climbs up a trunk in a spiral, flies down to the foot of the next tree and starts again.',
  'Black-and-white Warbler':'Most warblers hop from twig to twig. This one creeps along trunks and branches, and looks for insects in the bark.',
  'Green Woodhoopoe':'A family cackles all at once and rocks back and forth. At night they share a hole in a tree.',
  'Red-billed Scythebill':'Its long bill curves like a scythe, and reaches insects hidden deep in cracks and in plants that grow on trees.',
  'Speckled Mousebird':'It creeps through bushes like a mouse. When it’s cool, a whole group hangs together in a bunch to keep warm.',
  'Lesser Spotted Woodpecker':'It’s the smallest woodpecker in Europe, no bigger than a sparrow. It likes to look for insects on thin, high branches.',
  'Monk Parakeet':'It’s the only parrot that builds a nest out of sticks. Many pairs share one big one, like a block of flats.',
  'Hanging Parrot':'It sleeps upside down, hanging from a branch like a bat.',
  'Orange-bellied Leafbird':'It’s so green that it disappears among the leaves. It’s also good at copying other birds.',
  'Crested Oropendola':'Its woven nests hang from the branches like long bags. The male bows so far when he sings that he nearly falls off.',
  'Northern Flicker':'It’s a woodpecker that finds most of its food on the ground. It eats more ants than anything else.',
  'Toucan Barbet':'Pairs sing together, and their duet carries far through the cloud forest. It lives in Colombia and Ecuador.',
  'Coppersmith Barbet':'Its call goes tonk, tonk, tonk, like a smith hammering on copper.',
  'Rosy-faced Lovebird':'Pairs sit close together and tidy each other’s feathers, and that’s how lovebirds got their name.',
  'Blue-and-yellow Macaw':'It likes to nest in the tops of dead palm trees. When it’s excited, the bare white skin on its face blushes pink.',
  'Sun Parakeet':'Young ones are mostly green, and turn golden as they grow up. Many people keep one as a pet, but in the wild it has become rare.',
  'Eclectus Parrot':'The male is bright green, and the female is red and blue. For a long time people took them for two different kinds of parrot.',
  'Crimson Rosella':'In many places the young ones are mostly green, and turn red as they grow up. It lives in the forests of eastern Australia, and visits gardens too.',
  'Eastern Rosella':'It’s said to be named after Rose Hill, near Sydney, where settlers saw many of them. Escaped cage birds now live in New Zealand as well.',
  'Australian King Parrot':'Only the male has a red head, the female’s is green. The way into its nest is high up in a hollow tree, but the eggs often lie far below, close to the ground.',
  'Pink Cockatoo':'When it opens its crest, you see bands of red and yellow. It’s also called Major Mitchell’s cockatoo, after an explorer.',
  'Saddle-billed Stork':'It’s one of the tallest storks, as tall as many a ten-year-old child. You can tell a pair apart by their eyes: hers are yellow and his are dark.',
  'Golden Parakeet':'It lives only in the north of Brazil, and wears the yellow and green of the Brazilian flag. Several grown-ups help to raise the chicks.',
  'Keel-billed Toucan':'It’s the national bird of Belize. To sleep, it turns its colourful bill over its back and folds its tail on top.',
  'Collared Aracari':'It’s a small, slim toucan. At night up to 6 of them squeeze into one hole in a tree, with their tails folded over their backs.',
  'Agami Heron':'It’s one of the most colourful herons, and one of the hardest to find. It stands still in the shade beside forest streams, and strikes with a very long bill.',
  'Elegant Trogon':'It lives mostly in Mexico, but some fly north to nest in the canyons of Arizona. Many people travel there just to see one.',
  'Cuban Trogon':'It’s the national bird of Cuba, where it’s called the tocororo, after its call. It wears the red, white and blue of the Cuban flag.',
  'Cuban Tody':'This tiny bird lives only in Cuba. It digs a little tunnel into a bank of earth and lays its eggs at the end.',
  'Purple Gallinule':'Its long yellow toes let it walk over lily pads without sinking. Young birds often help to feed the next chicks in the family.',
  'Violet-tailed Sylph':'The male’s shining tail is longer than the rest of him. It lives in the cloud forests of Colombia and Ecuador.',
  'Marvellous Spatuletail':'The male has only 4 tail feathers. Two of them are long wires with a blue disc at the end, and he waves them about when he dances. It lives only in the north of Peru.',
  'Booted Racket-tail':'It looks as if it were wearing fluffy boots. The male’s tail ends in two little paddles, like tennis rackets.',
  'Ruby-topaz Hummingbird':'The male looks almost black until the light falls on him. Then his head glows ruby red, and his throat shines like gold.',
  'Crimson Topaz':'It’s one of the largest hummingbirds. It lives along forest rivers in South America, and often hangs its nest over the water.',
  'African Pygmy Kingfisher':'It’s one of the smallest kingfishers in the world, and it hardly ever fishes. It hunts insects in woods and grassland, often far from water.',
  'Spangled Cotinga':'The male hardly ever makes a sound with his voice, but his wings whirr when he flies. He glows turquoise in the treetops of the Amazon.',
  'Pompadour Cotinga':'It’s named after Madame de Pompadour, a famous lady at the court of the French king. The male is deep crimson with white wings.',
  'Red-capped Manakin':'The male slides backwards along a branch so smoothly that it looks like a moonwalk. He also makes loud snaps with his wings.',
  'Blue Manakin':'The males dance as a team. They sit side by side on a branch, and one after another they flutter up in front of the female and go to the end of the row.',
  'Green-headed Tanager':'In a picture it’s hard to miss, but among sunlit leaves its colours make it hard to find. It lives in the forests near the Atlantic coast of South America.',
  'Golden Tanager':'It lives in the cloud forests of the Andes, and looks for insects on mossy branches. It often travels in a group with many other kinds of small birds.',
  'Painted Stork':'The pink feathers near its tail look as if somebody had painted them. It feels for fish with its bill half open in the water.',
  'Masked Crimson Tanager':'It likes the trees at the edge of lakes and rivers in the Amazon forest. It’s named after its black mask.',
  'Red-legged Honeycreeper':'After nesting, the male loses his bright blue feathers and turns mostly green. Only his red legs give him away.',
  'African Pygmy Goose':'It’s really a duck, and one of the smallest in the world. It lives mostly on the seeds of water lilies.',
  'Swallow Tanager':'It isn’t a swallow, but it catches insects in the air like one. It nests at the end of a tunnel in a bank of earth.',
  'Green Jay':'It eats nearly anything. Some have been seen using a twig to get at insects under the bark.',
  'Blue Jay':'There’s no blue dye in its feathers: they only look blue because of the way they scatter the light. It can copy the scream of a hawk.',
  'Indigo Bunting':'It travels by night and finds its way by the stars. Scientists worked that out by showing it the sky in a planetarium.',
  'Prothonotary Warbler':'It nests in holes in trees that stand in dark, quiet water. It’s named after clerks of the Pope, who are said to have worn yellow robes.',
  'Wood Duck':'It has sharp claws, so it can sit on a branch like a songbird. A hundred years ago it had nearly died out, and nest boxes helped to bring it back.',
  'Splendid Fairywren':'When a butcherbird calls, which hunts small birds, the male often sings straight after it. The females seem to listen more closely then.',
  'Rainbow Pitta':'It hops about on the forest floor in northern Australia and eats earthworms. It often puts wallaby droppings around its nest, perhaps to hide the smell.',
  'Indian Pitta':'One of its names in India means “nine colours”. It often calls at sunrise and sunset.',
  'Rainbow Bee-eater':'It digs a tunnel into sandy ground for its nest. It loosens the earth with its bill and kicks it out with its feet.',
  'Southern Carmine Bee-eater':'Hundreds of pairs nest together in one river bank. Sometimes it rides on the back of a big bustard and catches the insects that fly up.',
  'Red-crested Turaco':'It lives only in Angola, and it’s the national bird there. When several call together, they sound a little like monkeys.',
  'Great Blue Turaco':'It’s the largest turaco. It runs and leaps along the branches, but it’s a poor flyer, and mostly glides from tree to tree.',
  'African Emerald Cuckoo':'Its song has 4 notes, and some people hear “Hello, Judy” in it. Like many cuckoos, it lays its eggs in the nests of other birds.',
  'Golden-breasted Starling':'It lives in dry parts of East Africa. A small group works as a team, and all of them bring food to the chicks.',
  'Violet-backed Starling':'Only the male is violet. The female is brown with streaks, and looks like another kind of bird altogether. The pair lines its nest with fresh green leaves.',
  'Purple Grenadier':'The straw-tailed whydah lays its eggs in this bird’s nest. The male whydah even sings the grenadier’s songs.',
  'Wilson’s Bird-of-paradise':'The male clears every fallen leaf from his little stage on the forest floor. The blue on his head isn’t feathers, it’s bare skin.',
  'King Bird-of-paradise':'It’s the smallest bird-of-paradise. The male’s tail has two long wires, each with a green curl at the end.',
  'Blue Bird-of-paradise':'The male hangs upside down from a branch, spreads his blue feathers and hums. It sounds more like a machine than a bird.',
  'Flame Bowerbird':'The male builds a little avenue of sticks and dances beside it. While a female watches, the black of his yellow eyes grows and shrinks.',
  'Lady Amherst’s Pheasant':'It’s named after Sarah Amherst, whose husband sent the first one to London about 200 years ago. The male’s tail is much longer than the rest of him.',
  'Temminck’s Tragopan':'When he dances, the male unrolls a bright blue and red bib from his throat. Most pheasants nest on the ground, but this one nests in trees.',
  'Nicobar Pigeon':'It’s the closest living relative of the dodo. It flies in flocks from one small island to another to look for food.',
  'Rose-crowned Fruit Dove':'You hear it far more often than you see it, because it sits still among the leaves. It swallows berries whole and spreads their seeds through the forest.',
  'Orange Fruit Dove':'It lives only on a few islands of Fiji. The male is bright orange with a green head, and his song sounds like a ticking clock.',
  'Long-tailed Broadbill':'Its nest is a big hanging bag, often over a stream. Several birds may build it together.',
  'Asian Fairy-bluebird':'It loves figs, and meets hornbills and pigeons in the same trees when they’re ripe. Only the male has the shining blue back.',
  'Red-billed Blue Magpie':'More than half of its length is tail. It’s bold and curious, and eats almost anything, from fruit to lizards.',
  'Collared Kingfisher':'It lives along coasts and among mangroves, and often catches small crabs. Sometimes it digs its nest into a termite nest on a tree.',
  'Mrs Gould’s Sunbird':'It’s named after Elizabeth Gould, who drew hundreds of birds for her husband’s famous books.',
};
return {html,toc,card,facts:FACTS};
})();
