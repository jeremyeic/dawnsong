// ===== DEEP: "Explain everything". What a power does, what each action would do now, why something can't be done, and what just happened. Needs cards.js and engine.js. =====
// It only explains: nothing here ends up in a move. Every number comes from the engine or the card, so a changed rule changes the words.
//   DEEP.power(pw)            one line, trigger and all.  power(pw,true): a few sentences with an example.  power(null) works too
//   DEEP.line(pw)             the same line for a card that already carries a label such as "Visit": the trigger is left out unless it says more than the label
//   DEEP.can(S,w)             {i,b0,b1,b2}: inviting, canopy, meadow, shore, with today's numbers. It reads w's own hand, so show it to w only
//   DEEP.why(S,code) or why(S,{card,habitat,w})   '' when it is possible
//   DEEP.did(S,fx,names)      S is the state after it. names = {A:'You',B:'Mira'}: whoever is called 'You' is spoken to
//   DEEP.ask(S)               what the question means.  DEEP.prompt(S): the same as a heading of a few words
// ask, prompt and did use only what everybody at the table can see. tests/lessons_test.js shuffles the rest and checks that no word changes.
const DEEP = (() => {
const {FOODS,BEDS,POWER,EGGCOST,ROOM,TURNS} = E;
const FOOD = {s:['seed','seeds'],b:['berry','berries'],g:['grub','grubs'],f:['fish','fish'],n:['nectar','nectar'],h:['honey','honey'],'*':['food','foods']};
const NEST = {cup:'cup nest',hollow:'hollow nest',scrape:'ground nest',ledge:'ledge nest',any:'nest of any kind'};      // the same names everywhere: on cards, in powers, goals and aims
const IN = {cup:['in a cup nest','in cup nests'],hollow:['in a hollow nest','in hollow nests'],scrape:['in a ground nest','in ground nests'],ledge:['in a ledge nest','in ledge nests']};
const HOME = (b,whose='your') => `${b===2?'on':'in'} ${whose} ${BEDS[b]}`;                       // in the canopy, in the meadow, on the shore
// ---------- small words ----------
const n_ = (n,w,ws) => n+' '+(n===1?w:ws||w+'s'), fd = (f,n=1) => n+' '+FOOD[f][n===1?0:1];
const list = (a,and='and') => a.length<2?a.join(''):a.slice(0,-1).join(', ')+' '+and+' '+a[a.length-1];
const cap = s => s&&s[0].toUpperCase()+s.slice(1), dot = s => /[.!?]$/.test(s)?s:s+'.', all = p => E.all(p), nameOf = q => C[q.c].name;
const either = (fs,n=1) => list([...fs].map(f => FOOD[f][n===1?0:1]),'or'), bedNo = b => typeof b==='number'?b:BEDS.includes(b)?BEDS.indexOf(b):'cms'.indexOf(b);
const roomIn = L => L.reduce((t,q) => t+E.room(q),0), has = (q,on) => !!C[q.c].pow&&C[q.c].pow.on===on, sum = L => L.reduce((a,b) => a+b,0);

// ---------- powers, in one line ----------
const ON = {visit:'Each visit',arrive:'On arrival',season:'At every season’s end',last:'After the last season'};
const SEEN = {canopy:'When another player visits their canopy',meadow:'When another player visits their meadow',shore:'When another player visits their shore',hunt:'When another player’s bird makes a catch',invite:'When another player invites a bird'};
const when = pw => pw.on==='watch'?SEEN[pw.when]:ON[pw.on];
// One effect as [verb, the rest]. `mute` is a watching bird: it never asks, so it can't choose. `they` is for "every player ...".
function phrase(d,mute,they){
  const [k,u,n]=d, m=d.m||1, your=they?'their':'your';
  switch(k){
    case 'food': return u==='*'?['take',fd('*',n*m)+` of ${your} choice`]:['take',fd(u,n*m)];
    case 'tray': return ['take',m>1?`up to ${m} ${either(u,m)} from the feeding stone`:`1 ${either(u)} from the feeding stone`];
    case 'egg': { const e=n*m; return ['lay',n_(e,'egg')+' '+(u==='me'?'on this bird':u==='bed'?(mute?'on your first bird here with room':e>1?'on birds in this habitat':'on a bird in this habitat')
      :u==='any'?(mute?'on your first bird with room':`on any of ${your} birds`):mute?`on your first bird with a ${NEST[u]}`:IN[u][e>1?1:0])]; }
    case 'draw': return ['draw',n_(u*m,'card')+(mute||they?' from the deck':'')];
    case 'store': return ['store',fd(u,m)+' on this bird'];
    case 'swarm': return ['add',(u==='deck'?(m>1?`the deck’s top ${m} cards`:'the deck’s top card'):(m>1?m+' cards':'a card')+' from your hand')+' to its flock'];
    case 'hunt': return ['hunt',(m>1?m+' times ':'')+`for wings under ${u} cm`];
    case 'trade': return ['swap',(m>1?`up to ${m} foods`:'1 food')+' for any other'];
    case 'pay': return ['pay',fd(u,m)];
    case 'again': return ['wake',`another bird in this habitat once more${m>1?' and then do the same again':''}`];
    case 'move': return ['move','to another habitat, if it’s the newest here'];
    case 'invite': return ['invite',(m>1?m+' more birds':'another bird')+' to this habitat, for its usual cost'];
  }
  throw new Error('No words for the effect '+k);
}
const third = v => ({do:'does',go:'goes'})[v]||v+'s';
// the same effect twice in a row reads as one with a bigger number
const same = (a,b) => JSON.stringify([...a])===JSON.stringify([...b]);
const merge = L => { const o=[]; for(const d of L){ const l=o[o.length-1]; if(l&&same(l,d)&&d[0]!=='move') l.m++; else { const c=[...d]; c.m=1; o.push(c); } } return o; };
// each clause has a plain form ("every player takes 1 berry") and one that can follow "may" or "to" ("let every player take 1 berry")
function clauses(pw){
  const mute=pw.on==='watch', out=[];
  for(const d of merge(pw.do)){
    const every=d[0]==='all', e=every?Object.assign([...d[1]],{m:d.m}):d, [v,r]=phrase(e,mute,every), l=out[out.length-1];
    if(every&&l&&l.every){ l.t+=` and ${third(v)} ${r}`; l.base+=` and ${v} ${r}`; }
    else if((d[0]==='pay'&&l&&l.pay)||(d[0]==='food'&&l&&l.food)){ l.t+=' and '+r; l.base=l.t; }
    else if(every) out.push({t:`every player ${third(v)} ${r}`,base:`let every player ${v} ${r}`,every});
    else if(d[0]==='hunt'&&l&&l.hunt){ l.t+=', and again '+r; l.base+=', and again '+r; }
    else if(d[0]==='move'||d[0]==='hunt') out.push({t:`this bird ${third(v)} ${r}`,base:`let this bird ${v} ${r}`,own:1,hunt:d[0]==='hunt'});
    else if(d[0]==='invite') out.push({t:`you may ${v} ${r}`,base:v+' '+r,own:1});        // it always leaves the choice to you
    else out.push({t:v+' '+r,base:v+' '+r,pay:d[0]==='pay',food:d[0]==='food',many:(d.m||1)>1});
  }
  return out;
}
function does(pw,may){                                       // all of it as one phrase, no trigger and no full stop
  const L=clauses(pw), units=[];                             // paying goes together with what it buys: "pay 1 seed to draw 1 card"
  for(let i=0;i<L.length;i++){ const c=L[i], next=L[i+1]; if(c.pay&&next){ units.push({t:`${c.t} to ${next.base}`,every:next.every}); i++; } else units.push(c.pay&&i?{...c,t:c.t+(c.many||/ and /.test(c.t)?', if you have them':', if you have one')}:c); }
  return units.map((c,i) => !i?(may&&c.base&&!c.pay?c.base:c.t):(i===units.length-1?', then ':', ')+(units[i-1].every&&!c.every&&!c.own?'you ':'')+c.t).join('');
}
const asks = pw => !!pw.opt&&pw.on!=='watch';                // a watching bird never asks
const HUNT = pw => pw.do.length===1&&pw.do[0][0]==='hunt'&&!asks(pw)?`Hunt. If the deck’s top card has wings under ${pw.do[0][1]} cm, it joins the flock.`:'';
const NONE = 'No power, just its points.';
function power(pw,full){
  if(full) return pw?deep(pw):'It has no power. What it brings is points, room for eggs and, like every bird, a stronger habitat.';
  if(!pw) return NONE; const h=HUNT(pw);
  return h?when(pw)+': '+h[0].toLowerCase()+h.slice(1):dot(when(pw)+(asks(pw)?', you may ':': ')+does(pw,asks(pw)));
}
const line = pw => !pw?NONE:pw.on==='watch'?dot(when(pw)+', '+does(pw)):HUNT(pw)||dot(asks(pw)?'You may '+does(pw,true):cap(does(pw)));

// ---------- powers, the long version ----------
const LONG = {visit:'This happens every time you visit the habitat it lives in, after you’ve taken what the visit itself gives.',arrive:'This happens once, the moment you invite it.',
  season:'This happens at the end of every season, just before the season goal is counted.',last:'This happens once, when all the turns are over, just before the last season goal is counted.'};
const OTHER = {canopy:'visits their canopy',meadow:'visits their meadow',shore:'visits their shore',hunt:'has a bird that makes a catch',invite:'invites a bird'};
const NAMED = u => u!=='any'&&NEST[u], bird = ok => CARDS.map(a => C[a[0]]).find(ok);
function example(d,pw){                                      // what it comes to, as the end of a sentence
  if(pw.on==='watch') return 'if 2 other players do this before your next turn, you still get it only once.';
  const [k,u,n]=d, m=d.m||1, [t,ts]=pw.on==='visit'?[3,'visits']:pw.on==='season'?[TURNS.length,'seasons']:[0,''], after=`after ${t} ${ts}`;
  if(k==='food') return u==='*'?'take what a bird in your hand still needs.':t?`${t} ${ts} bring ${fd(u,t*n*m)}.`:`if you had ${fd(u)}, you now have ${fd(u,1+n*m)}.`;
  if(k==='tray') return u.length>1?`with ${list([...u].map(f => fd(f)))} on the stone you choose one of them.`:m>1?`if the stone has ${fd(u,m+1)} you take ${m}. If it has only 1, you take 1.`:`if the stone has ${fd(u,2)} you take 1. If it has none, you get nothing.`;
  if(k==='store') return `${t?after+' ':''}it holds ${fd(u,(t||1)*m)}, worth ${n_((t||1)*m,'point')}.`;
  if(k==='hunt'){ const y=bird(c => c.w<u), z=bird(c => c.w>=u); return list([y&&`${y.name} (${y.w} cm) would be caught`,z&&`${z.name} (${z.w} cm) would get away`].filter(Boolean))+'.'; }
  if(k==='swarm') return `${t?after:'after this'} its flock has ${n_((t||1)*m,'card')}, worth ${n_((t||1)*m,'point')}.`;
  if(k==='egg'){ if(u==='me') return t?`${after} it has ${n_(t*n*m,'egg')}, if its nest has room for that many.`:'if it has room for only 1 egg, you lay only 1.';
    const c=NAMED(u)&&bird(c => c.sh===u); return c?`${c.name} has a ${NEST[u]}, so an egg can go there.`:u==='bed'?'if every nest in this habitat is full, you get nothing.':'an egg on any bird is 1 point at the end, and you can pay with it for a later place in a habitat.'; }
  if(k==='draw') return t?`${t} ${ts} bring ${n_(t*u*m,'card')}.`:`if you held 2 cards, you now hold ${2+u*m}.`;
  if(k==='trade') return 'give 1 seed and take 1 fish.';
  if(k==='again') return 'if another bird here brings a seed on each visit, it now brings a second one.';
  if(k==='move') return 'visit this habitat now, and next time let it make the other one stronger.';
  if(k==='invite') return `if this habitat has ${n_(2,'bird')} now, the next one also costs ${n_(EGGCOST[2],'egg')}.`;
  if(k==='all'){ const [q,a,b]=d[1], x=q==='draw'?n_(4*a*m,'card'):q==='food'&&a!=='*'?fd(a,4*b*m):''; return x?`with 4 players that’s ${x} in all.`:example(d[1],{on:'arrive'}); }
  return '';
}
function note(d,pw){                                         // what a new player would ask next
  const [k,u]=d, mute=pw.on==='watch';
  switch(k){
    case 'food': { const many=(d.m||1)*(d[2]||1)>1; return u==='*'?'You choose which food. It comes from the supply, not from the feeding stone.':`The ${FOOD[u][many?1:0]} ${many&&FOOD[u][1]!==FOOD[u][0]?'come':'comes'} from the supply, not from the feeding stone.`; }
    case 'egg': return u==='me'?'If its nest is full, no egg is laid.':(mute?'It doesn’t ask. The first bird that fits gets the egg, looking from your canopy to your shore.':'You choose the bird, and its nest needs room.')+(NAMED(u)?' A bird that nests anywhere fits too.':'');
    case 'draw': return mute?'Only you see what it is.':'Each card can be a bird on show or the top one of the deck.';
    case 'store': return 'Stored food comes from the supply and stays on the bird. You can’t pay with it, but each one is worth 1 point at the end.';
    case 'swarm': return (u==='hand'?((d.m||1)>1?'Choose cards you won’t miss, because they can’t be invited any more. ':'Choose a card you won’t miss, because it can’t be invited any more. '):(d.m||1)>1?'The cards go under the bird face down. ':'The card goes under the bird face down. ')+'Every card in a flock is worth 1 point at the end.';
    case 'hunt': { const often=(d.m||1)>1||pw.do.filter(z => z[0]==='hunt').length>1; return `${often?'Each time, the':'The'} deck’s top card is turned over. If that bird’s wings are ${often?'small enough':`under ${u} cm`}, it’s caught: the card joins the flock and is worth 1 point at the end. If not, it’s thrown away.`; }
    case 'trade': return 'You choose what to give and what to take. With no food to give, there’s no swap.';
    case 'pay': { const i=pw.do.findIndex(z => z[0]==='pay'), end=pw.do.slice(i).every(z => z[0]==='pay'); return `Only ${FOOD[u][1]} will do here: other foods and honey can’t stand in. If you have none, ${!i?'nothing happens':end?'you get the rest all the same':'it ends there'}.`; }
    case 'again': return 'Choose one with a power for each visit. A bird that wakes others can’t be chosen.';
    case 'move': return 'Its eggs, stored food and flock go with it. The other habitat has to be one it can live in, with a free place.';
    case 'invite': return 'You pay its food, and eggs if the place costs any, just as on a turn. You can also pass.';
    case 'all': return {draw:'You draw too. Nobody sees what the others get.',food:'You get it too. It comes from the supply, not from the feeding stone.',tray:'You get it too. Everybody takes from the same stone.',egg:'You get it too. Each player chooses one of their own birds with room.'}[d[1][0]];
  }
  return '';
}
function deep(pw){
  const mute=pw.on==='watch', may=asks(pw), L=merge(pw.do), notes=[...new Set(L.map(d => note(d,pw)))].filter(Boolean), eg=L.map(d => example(d,pw)).find(Boolean), first=clauses(pw)[0], hand=pw.do.findIndex(d => d[0]==='swarm'&&d[1]==='hand');
  return [mute?`This happens on somebody else’s turn, when another player ${OTHER[pw.when]}. It works once between your own turns, and you don’t have to do anything.`:LONG[pw.on],
    dot(may?'You may '+does(pw,true):first.every||first.own?cap(does(pw)):'You '+does(pw)),...notes,hand>=0&&hand<pw.do.length-1?'With an empty hand, the rest doesn’t happen either.':'',may?'You’re asked whenever it can do something, and you can say no.':'',eg?'Example: '+eg:''].filter(Boolean).join(' ');
}

// ---------- paying ----------
const costList = c => { const n={}; for(const k of c.cost) n[k]=(n[k]||0)+1; return Object.entries(n); };
const costWords = c => c.cost?list(costList(c).map(([k,n]) => fd(k,n)+(k==='*'?' of any kind':''))):'no food';
// own food first, then honey, then two others for one: `short` is how many more foods it would take
function lacks(p,c){
  const left={...p.food}, miss=[]; let any=0;
  for(const [k,n] of costList(c)){ if(k==='*'){ any=n; continue; } const u=Math.min(n,left[k]); left[k]-=u; if(n>u) miss.push([k,n-u,u]); }
  const gap=sum(miss.map(m => m[1])), honey=Math.min(gap,left.h), spare=sum(FOODS.map(f => left[f]))+left.h-honey;
  return {miss,short:Math.max(0,2*(gap-honey)+any-spare)};
}
function whyFood(p,c){
  const {miss,short}=lacks(p,c); if(!short) return ''; const you=`you’re ${n_(short,'food')} short`;
  return `${c.name} costs ${costWords(c)}. `+(miss.length?`You have ${list(miss.map(([k,,u]) => u?`only ${fd(k,u)}`:'no '+FOOD[k][1]))}. Any 2 other foods can stand in for 1, but even so ${you}.`:cap(you)+'.');
}

// ---------- why not ----------
const LIVES = c => list([...c.beds].map(b => HOME('cms'.indexOf(b),'the')),'or'), LATER='Finish what you’re doing first.';
const FULL = b => `Your ${BEDS[b]} is full: a habitat holds ${ROOM} birds.`;
function whyInvite(S,w,id,b){
  const p=S.P[w], c=C[id], k=p.beds[b]?p.beds[b].length:0, e=E.eggsOf(p);
  if(!c) return 'There’s no such bird.'; if(!p.hand.includes(id)) return `${c.name} isn’t in your hand.`; if(!p.beds[b]) return 'Choose the canopy, the meadow or the shore.';
  if(!c.beds.includes('cms'[b])) return `${c.name} can’t live ${HOME(b,'the')}. It lives ${LIVES(c)}.`;
  if(k>=ROOM) return FULL(b);
  return [e<EGGCOST[k]?`The next place ${HOME(b)} costs ${n_(EGGCOST[k],'egg')}, and your birds have ${e||'none'}. Visit the meadow to lay some.`:'',whyFood(p,c)].filter(Boolean).join(' ');
}
function why(S,x){
  const a=S.ask; if(S.phase==='over'||!a) return 'The game is over.';
  if(x&&typeof x==='object'){ const w=x.w||a.w, b=bedNo(x.habitat); return whyInvite(S,w,x.card,b)||(a.w!==w?'It isn’t your turn.':a.k==='turn'||a.k==='more'&&b===a.b?'':a.k==='more'?`This time it has to be the ${BEDS[a.b]}.`:LATER); }
  const code=String(x), p=S.P[a.w], c=code[0], b=+code[1], q=(p.beds[b]||[])[+code[2]]; if(E.legal(S).includes(code)) return '';
  switch(c){
    case 'i': return a.k!=='turn'&&a.k!=='more'?LATER:whyInvite(S,a.w,code.slice(1,3),+code[3])||(a.k==='more'&&+code[3]!==a.b?`This time it has to be the ${BEDS[a.b]}.`:'That doesn’t cover what it costs.');
    case 'b': return LATER;
    case 'k': return a.k==='keep'?'Give up exactly 1 food for each bird you keep.':'You choose your first birds only once, at the start.';
    case 'f': { const f=code[1]; if(!FOODS.includes(f)) return f==='h'?'You can’t give or take honey here. It’s only for paying for birds.':'There’s no such food.';
      return a.k==='tray'?(a.fs&&!a.fs.includes(f)?`This time it has to be ${either(a.fs)}.`:`There’s no ${FOOD[f][0]} on the feeding stone right now.`):a.k==='give'?`You have no ${FOOD[f][1]} to give.`:'You can’t choose a food right now.'; }
    case 'r': return a.k!=='tray'?'You can’t fill the feeding stone right now.':a.fs?'You can only do this when you visit your canopy.':'You can only fill it again when everything left on it is the same.';
    case 'e': if(!['lay','unlay','again'].includes(a.k)) return 'You can’t choose a bird right now.'; if(!q) return 'No bird lives in that place yet.';
      if(a.k==='lay') return a.at==='bed'&&b!==a.b?`This time it has to be a bird ${HOME(a.b)}.`:NEST[a.at]&&C[q.c].sh!==a.at&&C[q.c].sh!=='any'?`${nameOf(q)} doesn’t have a ${NEST[a.at]}.`:`${nameOf(q)}’s nest is full: it holds ${n_(C[q.c].eggs,'egg')}.`;
      if(a.k==='unlay') return `${nameOf(q)} has no eggs.`;
      return b!==a.b?`This time it has to be a bird ${HOME(a.b)}.`:q.i===a.i?`${nameOf(q)} can’t wake itself.`:!has(q,'visit')?`${nameOf(q)} has no power for visits.`:`${nameOf(q)} wakes others too, so it can’t be chosen.`;
    case 'd': return a.k==='draw'?(code==='dd'?'The deck is empty.':'That place is empty until this turn ends.'):'You can’t draw right now.';
    case 'h': return a.k==='toss'||a.k==='hand'?'That card isn’t in your hand.':'You can’t give up a card right now.';
    case 'm': return a.k!=='move'?'No bird can move right now.':b===a.b?`${C[a.c].name} lives ${HOME(b)} already.`:!C[a.c].beds.includes('cms'[b])?`${C[a.c].name} can’t live ${HOME(b,'the')}.`:FULL(b);
    case 't': { if(!S.trellis) return 'The Trellis isn’t in this game.'; if(a.k!=='climb') return 'You climb right after you invite a bird.'; const f=S.trellis.leaf[parseInt(code.slice(1),36)];
      return !f?'There’s no leaf there.':f.w?(f.w===a.w?'That leaf is yours already.':'Somebody else has that leaf.'):f.h!==a.b?`That’s a ${BEDS[f.h]} leaf. You invited a bird to your ${BEDS[a.b]}, so it has to be a ${BEDS[a.b]} leaf.`:'Too far. Start on the bottom row, or climb to a leaf that touches one of yours.'; }
    case 'y': case 'n': return a.k==='turn'?'This isn’t a yes or no question.':'You can’t skip this one.';
  }
  return 'You can’t do that right now.';
}

// ---------- what each action would do now ----------
function chorus(S,w,b){                                      // others who look on, then your own birds from the newest back
  const L=S.P[w].beds[b], top=L.length-1, lamp=S.lamp===b&&top>=0, mine=L.map((q,j) => j).reverse().filter(j => has(L[j],'visit'));
  const eyes=[...new Set(E.after(S,w).flatMap(v => all(S.P[v]).filter(q => has(q,'watch')&&C[q.c].pow.when===BEDS[b]&&!q.z).map(nameOf)))];
  const one=mine.length===1, twice=lamp&&mine[0]===top;
  return (eyes.length?` ${list(eyes)} in another garden ${eyes.length>1?'look on and wake':'looks on and wakes'}.`:'')
    +(one?` Then ${nameOf(L[mine[0]])} wakes${twice?' twice, because of the lamp':''}.`:mine.length?` Then ${list(mine.map((j,i) => nameOf(L[j])+(twice&&!i?' (twice, because of the lamp)':'')))} wake, in that order.`:'')
    +(lamp&&!twice?` The lamp is here, but ${nameOf(L[top])}, your newest bird, has no power for visits.`:'');
}
function stone(S){ const n={}; S.tray.forEach(d => { n[d]=(n[d]||0)+1; }); const L=Object.entries(n).map(([d,k]) => d.length>1?`${k} that can be ${either(d)}`:fd(d,k)); return S.tray.length?`On it: ${list(L)}.`:'It’s empty, so it’s filled again first.'; }
function can(S,w){
  const p=S.P[w], out={}, n=[0,1,2].map(b => POWER[b][p.beds[b].length]), two=b => p.beds[b].length>1, eggs=E.eggsOf(p), food=sum(FOODS.map(f => p.food[f])), room=roomIn(all(p));
  out.b0=`Take ${n_(n[0],'food')} from the feeding stone. ${stone(S)}`+(two(0)&&p.hand.length?' You may throw away 1 card to take 1 more.':'')+(S.x&E.X.HIVE?' With 1 nectar and 1 berry you may then brew 1 honey.':'')+chorus(S,w,0);
  out.b1=(!all(p).length?'You have no birds yet, so nobody can lay an egg.':!room?'Your nests are all full, so nobody can lay an egg.':room<n[1]?`Lay ${n_(room,'egg')}. It could be ${n[1]}, but your nests have room for only ${room} more.`:`Lay ${n_(n[1],'egg')}. Your nests have room for ${room} more.`)
    +(two(1)&&food&&room>n[1]?' You may give 1 food to lay 1 more.':'')+chorus(S,w,1);
  { const L=S.show.filter(Boolean).map(id => C[id].name); out.b2=`Draw ${n_(n[2],'card')}, ${L.length?`from the birds on show (${list(L)}) or from the deck`:'from the deck'}.`+(two(2)&&eggs?' You may take 1 egg off a bird to draw 1 more.':'')+chorus(S,w,2); }
  const H=[...new Set(p.hand)], fed=H.filter(id => !lacks(p,C[id]).short), ok=fed.filter(id => [0,1,2].some(b => E.canInvite(S,w,id,b))), names=L => { const N=L.map(id => C[id].name); return N.length>5?`${N.slice(0,4).join(', ')} or ${n_(N.length-4,'other bird')}`:list(N,'or'); };
  const cost=[0,1,2].map(b => { const k=p.beds[b].length; return `${BEDS[b]} ${k>=ROOM?'full':EGGCOST[k]?n_(EGGCOST[k],'egg'):'no eggs'}`; });
  out.i=(!H.length?'Your hand is empty. Visit the shore to draw cards.':ok.length?`You can invite ${names(ok)} now.`:fed.length?`You have the food for ${names(fed)}, but not the eggs or the space.`:H.length>1?`You don’t have the food for any of your ${H.length} birds yet.`:`You don’t have the food for ${names(H)} yet.`)
    +` What the next place costs: ${cost.join(', ')}.`;
  if(S.trellis){ const L=[0,1,2].map(b => `${E.climbs(S,w,b).length} for the ${BEDS[b]}`); out.i+=` After that you may climb the Trellis. Leaves you can reach: ${list(L)}.`; }
  return out;
}

// ---------- what the question means ----------
const isAsk = (t,k) => !!t&&t.k==='ask'&&t.a.k===k;
// how many more of the same come right after this one
function more(S){ const a=S.ask; let n=0; for(let j=S.todo.length-1;j>=0;j--){ const t=S.todo[j]; if(!isAsk(t,a.k)||t.a.w!==a.w||t.a.at!==a.at||t.a.fs!==a.fs) break; n++; } return n; }
const stock = p => { const L=FOODS.filter(f => p.food[f]).map(f => fd(f,p.food[f])); return L.length?list(L):'no food'; };
const EXTRA = [['Give a card for 1 more food?','Because two or more birds live in your canopy, you may throw away 1 card from your hand and take 1 more food.'],
  ['Give a food for 1 more egg?','Because two or more birds live in your meadow, you may give 1 food and lay 1 more egg.'],
  ['Give an egg for 1 more card?','Because two or more birds live on your shore, you may take 1 egg off a bird and draw 1 more card.']];
// a bird that would be woken for nothing says so before you say yes
const warn = (p,pw) => { const [k,u]=pw.do[0]; return k==='pay'?(p.food[u]?` You have ${fd(u,p.food[u])}.`:` You have no ${FOOD[u][1]}, so nothing would happen.`):k==='swarm'&&u==='hand'&&!p.hand.length?' Your hand is empty, so nothing would happen.':''; };
function question(S){                                        // -> [heading, meaning]
  const a=S.ask; if(!a) return ['','']; const p=S.P[a.w], next=S.todo[S.todo.length-1], m=more(S), left=m?` After this one, ${m} more.`:'';
  switch(a.k){
    case 'keep': return ['Choose your first birds',`Keep as many of these ${p.hand.length} birds as you like, and give up 1 food for each. The food you have left has to pay for them, so 2 or 3 is a good number. Then choose 1 of your ${p.aims.length} aims. It’s your secret, and it scores at the end.`];
    case 'turn': return ['Your turn',`Do 1 thing: invite a bird from your hand, or visit your canopy for food, your meadow for eggs or your shore for cards. ${p.left===1?'It’s your last turn this season.':`You have ${n_(p.left,'turn')} left this season, this one included.`}`];
    case 'tray': return [a.fs?`Take 1 ${either(a.fs)}`:m?`Take ${m+1} foods`:'Take 1 food',(a.fs?`Take 1 ${either(a.fs)} from the feeding stone.`:'Take 1 food from the feeding stone. Where two foods share a place, you get the one you choose.')
      +(!a.fs&&new Set(S.tray).size===1?` ${S.tray.length>1?'Everything left on it is the same':'Only 1 is left'}, so you may fill it again first.`:'')+left];
    case 'food': return ['Choose 1 food','Take 1 food of any kind from the supply. Think of the birds in your hand and what they cost.'+left];
    case 'give': return ['Give 1 food',`Choose a food to give${isAsk(next,'food')?', and then any other to take':isAsk(next,'lay')?'. For it you lay 1 more egg':''}. You have ${stock(p)}.`];
    case 'lay': return [m?`Lay ${m+1} eggs`:'Lay 1 egg',(a.at==='bed'?`Choose a bird ${HOME(a.b)} with room in its nest.`:a.at==='any'?'Choose a bird with room in its nest.':`Choose a bird with a ${NEST[a.at]}, and with room for an egg. A bird that nests anywhere fits too.`)+' An egg is worth 1 point at the end, and it can pay for a later place in a habitat.'+left];
    case 'unlay': return [m?`Pay ${m+1} eggs`:'Pay 1 egg',isAsk(next,'draw')?'Choose a bird to take 1 egg off. For it you draw 1 more card.':'This place in the habitat costs eggs. Choose a bird to take 1 off. It can live anywhere in your garden.'+left];
    case 'draw': return [m?`Draw ${m+1} cards`:'Draw 1 card','Take a bird on show, which everybody sees, or the deck’s top card, which only you see. Empty places on show are filled when the turn ends.'+left];
    case 'more': return ['Invite one more?',`You may invite another bird to your ${BEDS[a.b]} right now. You pay its food, and eggs if the place costs any, just as on a turn.`];
    case 'toss': return ['Give up 1 card','Choose a card from your hand to throw away. For it you take 1 more food.'];
    case 'hand': return ['Choose a card for the flock','It goes under the bird face down, and is worth 1 point at the end. You can’t invite it any more, so choose one you won’t miss.'];
    case 'again': return ['Who wakes once more?',`Choose another bird ${HOME(a.b)}. It does again what it does on every visit.`];
    case 'move': return ['Where should it live?',`${C[a.c].name} can move to another habitat it can live in. Its eggs, stored food and flock go with it, and that habitat gets stronger.`];
    case 'climb': return ['Climb the Trellis?',`You may climb to a free ${BEDS[a.b]} leaf that’s on the bottom row or touches one of yours, and take the gift on it. You can reach ${n_(E.climbs(S,a.w,a.b).length,'leaf','leaves')}. At the end, your largest group of touching leaves is worth 1 point a leaf. You have ${E.longest(S,a.w)||'none'} so far.`];
    case 'yes': return a.brew?['Brew honey?','Give 1 nectar and 1 berry for 1 honey. When you invite a bird, 1 honey pays for any 1 food. When a season ends you can keep only 2.']
      :a.extra!=null?EXTRA[a.extra]:[`Wake ${C[a.c].name}?`,`You may ${does(C[a.c].pow,true)}.${warn(p,C[a.c].pow)}`];
  }
  throw new Error('No words for the question '+a.k);
}
const ask = S => question(S)[1], prompt = S => question(S)[0];

// ---------- what just happened ----------
function did(S,fx,names){
  const w=fx.w, nm=v => (names&&names[v])||'Player '+(E.SEATS.indexOf(v)+1), you=v => nm(v)==='You', I=w&&you(w), act=(v,rest) => `${nm(w)} ${I?v:third(v)} ${rest}.`;
  const q=w&&fx.i!=null?all(S.P[w]).find(z => z.i===fx.i):null, who=`${I?'your':w?nm(w)+'’s':'the'} ${q?nameOf(q):'bird'}`, Who=cap(who), at=b => `${I?'your':'their'} ${BEDS[b]}`, known=C[fx.c];      // some cards come without a name, for those who may not know it
  switch(fx.k){
    case 'keep': return act('keep',fx.n?n_(fx.n,'bird'):'no birds');
    case 'visit': return act('visit',`${at(fx.b)} for ${n_(fx.n,['food','egg','card'][fx.b])}`);
    case 'wake': return `${Who} wakes.`;
    case 'food': return act('take',fd(fx.f,fx.n)+(fx.tray?' from the feeding stone':''));
    case 'pay': return act('give',fd(fx.f));
    case 'egg': return `${Who} lays ${n_(fx.n,'egg')}.`;
    case 'unlay': return act('take','1 egg off '+(q?nameOf(q):'a bird'));
    case 'draw': return known?act('take',C[fx.c].name+', a bird on show'):act('draw','a card from the deck');
    case 'store': return `${Who} stores ${fd(fx.f)}.`;
    case 'swarm': return `${n_(fx.n,'card joins','cards join')} the flock of ${who}.`;
    case 'hunt': return !known?(fx.ok?`${Who} makes a catch.`:`${Who} misses. The bird is too big.`):fx.ok?`${Who} catches ${C[fx.c].name}, ${C[fx.c].w} cm.`:`${Who} misses. ${C[fx.c].name}, ${C[fx.c].w} cm, is too big.`;
    case 'invite': return act('invite',`${known?known.name:'a bird'} to ${at(fx.b)}`);
    case 'move': return `${Who} moves to ${at(fx.b)}.`;
    case 'toss': return act('throw',`away ${I&&known?known.name:'a card'}`);                  // only its owner knows which one it was
    case 'brew': return act('brew','1 honey from nectar and a berry');
    case 'roll': return 'The feeding stone is filled again.';
    case 'climb': return act('climb','to a leaf'+({e:' with 1 egg to lay',d:' with 1 card to draw','':' with no gift'}[fx.g]||` with ${fd(fx.g)}`));
    case 'goal': { const g=GOALS.find(z => z.id===S.goals[fx.s]), L=E.seatsOf(S).filter(v => fx.pts[v]).sort((x,y) => fx.pts[y]-fx.pts[x]); return `Season goal, ${g.t[0].toLowerCase()+g.t.slice(1)}: ${L.length?list(L.map(v => (you(v)?'you get':nm(v)+' gets')+' '+n_(fx.pts[v],'point'))):'nobody scores'}.`; }
    case 'season': return `Season ${fx.s+1} begins, with ${n_(TURNS[fx.s],'turn')} each.`+(S.n>1?` ${nm(S.first)} ${you(S.first)?'go':'goes'} first.`:'');
    case 'over': { const W=S.over?S.over.win:[], t=W.length?n_(E.score(S,W[0]).total,'point'):''; return !W.length?'The game is over.':S.n===1?`The last song is sung. ${nm('A')} ${you('A')?'have':'has'} ${t}.`:W.length>1?`${list(W.map(nm))} share the win with ${t} each.`:`${nm(W[0])} ${you(W[0])?'win':'wins'} with ${t}.`; }
  }
  return '';
}
return {power,line,can,why,ask,prompt,did,lacks,costWords,FOOD,NEST};
})();
