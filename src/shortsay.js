// ===== SHORT GAME, WORDS: what a power does, what a question means, why something can't be done, the guide and a bird's page. Needs deep.js and short.js. =====
// It only explains. Every number comes from the cards or the rules, and nothing here ends up in a move.
const SAY = (() => {
const {FOOD,NEST} = DEEP, {FLOCK,FOOD4,SHOW} = SHORT;
const n_ = (n,w,ws) => n+' '+(n===1?w:ws||w+'s'), list = (a,and='and') => a.length<2?a.join(''):a.slice(0,-1).join(', ')+' '+and+' '+a[a.length-1], cap = s => s[0].toUpperCase()+s.slice(1);
const one = f => f==='*'?'any 1 food':'1 '+FOOD[f][0], either = fs => fs==='*'?'any 1 food':'1 '+list([...fs].map(f => FOOD[f][0]),'or'), a_ = fs => fs==='*'?'any food':'a '+list([...fs].map(f => FOOD[f][0]),'or');
const IN = {cup:['a cup nest','cup nests'],hollow:['a hollow','hollows'],scrape:['a nest on the ground','nests on the ground'],ledge:['a nest on a ledge','nests on ledges']};
const WHERE = {me:'on this bird',any:'on any of your birds',left:'on the bird to its left',right:'on the bird to its right'};
const same = (a,b) => JSON.stringify(a)===JSON.stringify(b);

// ---------- powers ----------
function deed([k,u,n],m){
  switch(k){
    case 'take': return u==='*'?`take any ${n_(m,'food')} on show`:`take ${m>1?m+' '+list([...u].map(f => FOOD[f][1]),'or'):either(u)} on show`;
    case 'flock': return `add ${a_(u)} on show to its flock`;
    case 'bird': return `take ${n_(m,'bird')} on show`;
    case 'hunt': return `catch a bird on show with wings under ${u} cm`;
    case 'egg': return `lay ${n_(n*m,'egg')} ${WHERE[u]||`in ${IN[u][0]}`}`;
    case 'eggs': return `lay ${n_(n,'egg')} in each of your ${IN[u][1]}`;
    case 'gift': return `take ${n_(u*m,'surprise food')}`;
    case 'draw': return `take ${n_(u*m,'surprise bird')}`;
    case 'swarm': return u==='deck'?`add the deck’s top ${m>1?m+' cards':'card'} to its flock`:'add a card from your reserve to its flock';
    case 'pay': return u==='e'?'give 1 egg':'give '+one(u);
    case 'all': return {gift:'everybody takes 1 surprise food',draw:'everybody takes 1 surprise bird',nest:'everybody lays 1 egg in their own nest'}[u];
  }
  throw new Error('No words for '+k);
}
const HELP = {wild:v => `When your birds look for ${FOOD[v][1]}, any food will do`,any:v => `Each ${FOOD[v][0]} can pay for any 1 food`,less:v => `Your birds cost ${n_(v,'food')} less`,eggless:v => `Your birds cost ${n_(v,'egg')} less`,
  take:v => `When you take cards, take ${v} more`,lay:v => `When you lay eggs, lay ${v} more`,egged:v => `Birds you invite arrive with ${n_(v,'egg')}`,welcome:v => `When you invite a bird, take ${n_(v,'food')} on show`,wing:v => `Your hunters reach ${v} cm further`};
// first what has to be given, then what it brings
const gives = d => d[0]==='pay'||d[0]==='swarm'&&d[1]==='hand';
function line(pw){
  if(!pw) return 'No power'; if(pw.on==='always') return HELP[pw.is[0]](pw.is[1])+'.';
  const L=[]; for(const d of pw.do){ const l=L[L.length-1]; if(l&&same(l.d,d)) l.m++; else L.push({d,m:1}); }
  const t=L.map(z => deed(z.d,z.m)); for(let i=t.length-1;i>0;i--) if(L[i].d[0]==='take'&&L[i-1].d[0]==='take'){ t[i-1]=t[i-1].replace(' on show','')+' and '+t[i].replace('take ',''); t.splice(i,1); }      // take 1 seed and 1 berry on show
  if(L[0].d[0]==='all'&&t.length>1) return `${cap(t[0])}. You also ${list(t.slice(1))}.`;
  return gives(pw.do[0])&&t.length>1?`${cap(t[0])}. If you do, ${list(t.slice(1))}.`:cap(list(t))+'.';
}
const MORE = {take:'If none is there, nothing happens. The food goes into your reserve.',flock:'The card is worth 1 point at the end, and nobody can use it any more.',bird:'It goes into your reserve.',hunt:'It goes under this bird and is worth 1 point at the end. Wings have to be shorter than the number, not the same.',
  egg:'An egg is worth 1 point at the end, and some birds cost one. A nest holds only as many as its card says.',eggs:'Full nests get none.',gift:'It’s the food on the back of the deck’s top card.',draw:'It’s the deck’s top card, bird side up.',swarm:'Every card in a flock is worth 1 point at the end.',pay:'You can always skip it.',all:'You get it too.'};
function full(pw){
  if(!pw) return ['It has no power, so it’s worth its points and gives eggs a place.']; if(pw.on==='always') return [line(pw),'It helps from the next thing you do and never needs waking. Two such birds help twice.'];
  return [line(pw),`It wakes on each of your turns, the one you invite it on too, after the birds to its left.`,...new Set(pw.do.map(d => MORE[d[0]]))];
}
const costWords = c => { const o={}; for(const k of c.cost) o[k]=(o[k]||0)+1; const L=Object.keys(o).map(k => k==='*'?`${o[k]} ${o[k]===1?'food':'foods'} of any kind`:o[k]+' '+FOOD[k][o[k]===1?0:1]); if(c.ec) L.push(n_(c.ec,'egg')); return list(L)||'nothing'; };

// ---------- what a question means: [heading, meaning] ----------
function question(S){
  const a=S.ask; if(!a) return ['','']; const p=S.P[a.w], q=a.i!=null?p.beds[0].find(z => z.i===a.i):null, who=q?C[q.c].name:'';
  switch(a.k){
    case 'keep': return ['Choose 2 birds','Two of these cards join your reserve as birds. The other four turn over and are the food on their backs, so look at that too.'];
    case 'turn': { const m=2+SHORT.helps(p,'take'), e=3+SHORT.helps(p,'lay'); return ['Your turn',`Do 1 thing: invite a bird, take ${m} cards, or lay up to ${e} eggs. Then your flock wakes from left to right.${S.last?' This is the last round.':''}`]; }
    case 'take': return ['Take 1 more card','A bird or a food on show. Birds are refilled after your turn.'];
    case 'lay': return a.act?[a.left?`Lay up to ${a.left+1} more`:'Lay 1 more','Each egg goes on a different bird with room for it.']:[a.at==='any'?'Lay 1 egg':`Lay 1 egg in ${IN[a.at][0]}`,`${who} brings an egg. It’s worth 1 point at the end.`];
    case 'tray': { const f=SHORT.looks(p,a.fs); return [`Take ${either(f)}`,`${who} finds food on show.${f!==a.fs?' With your helper any food will do.':''}`]; }
    case 'tuck': { const f=SHORT.looks(p,a.fs); return [`Add ${a_(f)} to the flock`,`It goes under ${who} and is worth 1 point at the end.${f!==a.fs?' With your helper any food will do.':''}`]; }
    case 'welcome': return ['Take any 1 food','A bird was welcomed, and your helper brings a food for it.'];
    case 'draw': return ['Take 1 bird',`${who} calls one of the birds on show into your reserve.`];
    case 'hunt': return ['Choose the catch',`${who} hunts birds on show with wings under ${SHORT.reach(p,a.cm)} cm. The catch goes under it and is worth 1 point.`];
    case 'hand': return ['Give 1 card to the flock',`A bird or a food from your reserve goes under ${who}, for 1 point at the end. Then it does the rest.`];
    case 'unlay': return ['Give 1 egg',a.opt?`For it, ${who} does the rest.`:'This bird costs an egg. Take it from your nest or from any bird.'];
    case 'yes': return [`Give 1 ${FOOD[a.f][0]}?`,`${who}: ${line(C[a.c].pow)} You have ${p.food[a.f]}.`];
  }
  throw new Error('No words for the question '+a.k);
}
// why this bird can't be invited now, or '' when it can
function why(S,id,w){
  const p=S.P[w], c=C[id]; if(SHORT.canInvite(S,w,id,0)&&SHORT.pays(p,id).length) return ''; if(p.beds[0].length>=FLOCK) return 'Your flock is full.';
  const e=SHORT.eggCost(p,id); if(SHORT.eggsOf(p)<e) return `It costs ${n_(e,'egg')}, and you have none.`;
  const f={...p.food}, miss=[]; let any=0; for(const k of c.cost) if(k==='*') any++; else if(f[k]) f[k]--; else miss.push(k); const spare=FOOD4.reduce((t,k) => t+f[k],0);
  return miss.length?`You’re missing ${costWords({cost:miss.join(''),ec:0})}. Any 2 other foods stand in for 1.`:`You need ${n_(Math.max(1,any-spare),'more food','more foods')}.`;
}

// ---------- the guide ----------
const p_ = (...s) => s.filter(Boolean).map(x => `<p>${x}</p>`).join(''), ul = (...s) => `<ul>${s.filter(Boolean).map(x => `<li>${x}</li>`).join('')}</ul>`, ex = t => `<div class="ex"><b>Example</b> ${t}</div>`;
const some = f => SHORT_CARDS.map(a => C[a[0]]).find(c => c&&f(c)), bird = c => `<button class="cl" data-act="gcard" data-c="${c.id}">${c.name}</button>`;
const SECTIONS = [
['s-aim','What you’re trying to do',() => p_(`Birds join you one by one, in a single row: your flock. When somebody’s <b>sixth bird</b> lands, the round is finished and the game is over. Whoever has the most points wins.`,'Every turn your whole flock wakes and helps you. So a bird you invite early helps many times, and a quick player can end the game before the others are ready.')],
['s-cards','A card has two sides',() => { const c=some(c => c.cost.length===2&&c.ec); return p_(`On one side is a bird, on the other a food: ${list(FOOD4.map(f => FOOD[f][0]))}. Once a card is in your <b>reserve</b> it stays on the side you took. Everybody can see all reserves.`,'On a bird you find:')+ul('<b>Points</b>: what it’s worth at the end.','<b>Cost</b>: food, and sometimes an egg.','<b>Nest</b>: what kind it is, and how many eggs fit.','<b>Wingspan</b>: hunters only catch smaller birds.','<b>Power</b>: “Every turn” wakes on each of your turns. “Always” helps all the time.')+(c?ex(`${bird(c)} costs ${costWords(c)} and is worth ${n_(c.pts,'point')}.`):''); }],
['s-start','The start',() => p_('You get 6 cards. Keep 2 as birds. The other 4 turn over and are your first food. There’s already 1 egg in your nest.',`On show for everybody are ${SHOW} birds and ${SHOW} foods. Who begins is drawn by lot.`)],
['s-turn','Your turn',() => p_('Do <b>one</b> of these three things:')+ul('<b>Invite a bird</b> from your reserve. Pay its cost, and it lands at the right end of your flock.','<b>Take 2 cards</b> on show, birds or foods in any mix. A new food appears at once, new birds when your turn ends.','<b>Lay up to 3 eggs</b>, each on a different bird with room.')+p_('Then your flock wakes <b>from left to right</b>, the bird you’ve just invited too. You can skip any of them.')],
['s-touch','Looking first, and Undo',() => p_('<b>Every card at once.</b> The two buttons above your birds open a list you can scroll: all your cards, and the birds on show. They’re there for every question, also at the start and when a bird hunts. Touch a card in the list to choose it, or its i to read more.','<b>A touch only shows.</b> You see what a card, a food or an egg would do, and it happens only when you press the button. The ×, or a touch anywhere else, leaves everything as it was.','<b>Undo</b>, at the top right, takes back your last step during your own turn, and then the one before. A food stays once a new one has come up in its place. With other players, everything stays once your turn is over. When Undo is pale, touch it and it tells you why.')],
['s-pay','Paying',() => p_('Pay the foods on the card. Any food pays for a grey sign. If a food is missing, <b>any 2 other foods stand in for it</b>. An egg comes from your nest or from a bird.')],
['s-order','The order matters',() => { const g=some(c => c.pow&&c.pow.on==='visit'&&c.pow.do[0][0]==='take'&&c.pow.do.length===1&&c.pow.do[0][1]==='s'), n=some(c => c.pow&&c.pow.on==='visit'&&c.pow.do[0][0]==='pay'&&c.pow.do[0][1]==='s'); return p_('Birds always land at the right end and never change places. Those that bring something should come before those that need it.')+(g&&n?ex(`${bird(g)} brings a seed. ${bird(n)} further right can give it away on the same turn.`):''); }],
['s-end','The end and the score',x => p_('When somebody has 6 birds, the round is finished, so everybody has had the same number of turns. The same happens if the cards ever run out. Then count:')+ul('the points on your birds','1 point for each egg, those in your nest too','1 point for each card in a flock',x&64&&'1 point for each egg on a bird that fits a goal, for each goal')+p_('If it’s a tie, whoever has more cards left in the reserve wins.')],
['s-goals','Goals',x => p_(x&64?'This game has 2 goals. Each egg on a bird that fits a goal is worth 1 more point, and 1 more again if the bird fits both.':'You can switch on goals when you start a game. Two are drawn, and each egg on a bird that fits is worth 1 more point.')],
['s-tips','A few tips',() => ul('Your first bird should bring something every turn.','Look at the backs too: a bird you can’t use may be the food you need.','Count the others’ birds. With five, the next turn may be the last round.','Late in the game, birds with many points beat birds with good powers.')],
['s-other','How it differs from the full game',() => p_('There are no habitats, seasons, feeding stone, secret aims or expansions. The birds are the same animals, but their cards are different, so look at them afresh.')]];
const toc = SECTIONS.map(([id,title]) => ({id:'g-'+id,title})), guide = x => SECTIONS.map(([id,title,body]) => `<section id="g-${id}"><h3>${title}</h3>${body(x|0)}</section>`).join('');

// ---------- one bird's page ----------
const deeds = c => c.pow&&c.pow.on==='visit'?c.pow.do:[], others = (c,f,n=3) => SHORT_CARDS.map(a => C[a[0]]).filter(o => o&&o!==c&&f(o)).slice(0,n).map(bird);
function fits(c){
  const out=[], add=(t,L) => { if(L.length) out.push(`${t} ${list(L)}.`); }, D=deeds(c), brings=f => o => deeds(o).some(d => d[0]==='take'&&(d[1]==='*'||d[1].includes(f)));
  if(!c.pow) out.push('It does nothing on your turns, so it can come last. The points count all the same.'); else out.push(c.pow.on==='always'?'Invite it early, so that it helps for longer.':'Invite it early. It wakes on every turn from then on.');
  for(const d of D){ if(d[0]==='pay'&&d[1]!=='e') add(`It needs ${FOOD[d[1]][1]}. To its left:`,others(c,brings(d[1]))); if(d[0]==='pay'&&d[1]==='e') add('It needs eggs. To its left:',others(c,o => deeds(o).some(e => e[0]==='egg'))); if(d[0]==='swarm'&&d[1]==='hand') add('It uses up cards. For new ones:',others(c,o => deeds(o).some(e => ['gift','draw','bird'].includes(e[0]))));
    if((d[0]==='egg'||d[0]==='eggs')&&IN[d[1]]) add(`With ${IN[d[1]][0]}:`,others(c,o => fitsNest(d[1])(o)&&o.eggs>3)); if((d[0]==='take'||d[0]==='flock')&&d[1].length===1&&d[1]!=='*') add(`So that any food will do:`,others(c,o => o.pow&&o.pow.on==='always'&&o.pow.is[0]==='wild'&&o.pow.is[1]===d[1])); if(d[0]==='hunt') add('To reach further:',others(c,o => o.pow&&o.pow.on==='always'&&o.pow.is[0]==='wing')); }
  if(c.sh!=='any') add('For eggs in its nest:',others(c,o => deeds(o).some(d => (d[0]==='egg'||d[0]==='eggs')&&d[1]===c.sh)));
  const g=SHORT_GOALS.filter(z => !['Q','R'].includes(z[0])&&z[2](c,{u:0},0,[0])).map(z => `“Eggs ${z[1]}”`); add('Goals that count it:',g.slice(0,4)); return out;
}
function card(id){ const c=C[id], f=GUIDE.facts[c.name]; return `<div class="gcard"><h4>What it does</h4>${p_(...full(c.pow))}<h4>Goes well with</h4>${ul(...fits(c))}${f?`<h4>The real bird</h4>${p_(f)}`:''}</div>`; }
return {line,full,question,ask:S => question(S)[1],prompt:S => question(S)[0],why,costWords,guide,toc,card};
})();
