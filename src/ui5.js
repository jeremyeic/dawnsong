// ===== UI 5: the short game on screen. The shared screens (ui1 to ui4, link, learn) ask short() and come here for what is different. =====
// Everything is open in this game, so nobody has to look away and no device is passed face down.
const legalWith=x => legalNow().includes(x), shortScore=w => E.score(V,w).total, flockOf=w => V.P[w].beds[0], ASKING=() => mineNow()?S.ask:null;
const backOf=c => C[c].back, foodRow=p => SHORT.FOOD4.map(k => `${fd(k)}<b>${p.food[k]}</b>`).join('');
function modelS(){ const w=looking(), p=V.P[w], big=Math.max(...seats().map(s => flockOf(s).length)); return {seat:w,x:V.x,season:parseInt(P.shortHash(V.gid),36)%4,late:big,lamp:null,tray:V.tray,foods:V.tray,beds:p.beds,nest:p.nest,first:V.first===w,colour:HUE[w],show:V.show,deck:V.deck.length,basket:p.food,goals:V.goals.map(() => ({state:V.over?'past':'now'})),trellis:null}; }
// what this player just did, in words, where the long game says less
function saidS(f,st,w,t){ const fw=f.f?FOOD[f.f]:''; return {food:() => f.from!=null?`${w} ${vb(f.w,'take')} a ${fw}`:`${w} ${vb(f.w,'take')} a surprise ${fw}`,draw:() => f.c?`${w} ${vb(f.w,'take')} ${aAn(nameOf(f.c))}`:'',nest:() => f.n>0?`${w} ${vb(f.w,'lay')} an egg in the nest`:'',keep:() => `${w} ${vb(f.w,'keep')} 2 birds`,last:() => f.dry?'No more cards are left. Finish the round!':`${w} ${nm(f.w)==='You'?'have':'has'} six birds. Finish the round!`,swarm:() => f.f?`A ${fw} joins ${t}’s flock`:`${t}’s flock grows`}[f.k]; }

// ---------- the top ----------
function topS(){ const w=looking(), g=V.goals.map(id => GOALS.find(z => z.id===id));
  return `<div class="bar"><button class="ib" data-act="menu" aria-label="Menu">${ic('menu')}</button><div class="ttl"><b>${V.over?'Finished':V.last?'Last round':V.phase==='setup'?'First light':'Round '+V.round}</b><span>${isTable()?'Table':G.oneSeat&&!oneHere()?'Watching':V.over?'The valley rests':'Six birds end it'}</span></div><button class="goal" data-act="goals"><small>${g.length?'Goals':'Short game'}</small>${g.length?g.map(z => GOALNAME[z.id]||esc(z.t)).join(' · '):'First to six birds'}</button>${linkDot()}${undoB()}</div>
  <div class="pls ${seats().length>4?'five':''}">${seats().map(s => `<button class="pl six ${s===V.on&&!V.over?'on':''} ${s===w?'at':''}" style="--h:${HUE[s]}" data-act="look" data-s="${s}" aria-label="${nm(s)}, ${shortScore(s)} points, ${sN(flockOf(s).length,'bird')} of ${SHORT.FLOCK}"><b>${nm(s)}</b><span>${shortScore(s)}</span><i class="six6">${Array.from({length:SHORT.FLOCK},(_,k) => `<u class="${k<flockOf(s).length?'f':''}"></u>`).join('')}</i></button>`).join('')}</div>${netBar()}`; }
// the goals in a word or two, for the bar at the top. The sheet has them in full
const GOALNAME={A:'Hollows',B:'Cups',C:'Ground nests',D:'Ledges',E:'Berry eaters',F:'Grub eaters',G:'Seed eaters',H:'Fish eaters',I:'Small wings',J:'Great wings',K:'Medium wings',L:'Modest birds',M:'Grand birds',N:'Quiet birds',O:'Light eaters',P:'Egg payers',Q:'First and last',R:'Bird with a flock'};

// ---------- what can be touched in the valley ----------
function offersS(o,m,L,a,add){ const p=S.P[a.w];
  if(ui.sel){ if(L.some(c => c.startsWith('i'+ui.sel))){ add({kind:'spot',b:0,j:p.beds[0].length},{into:0}); add({kind:'bed',b:0},{into:0}); } return [o,m]; }
  for(const c of L){ const k=+c[1]; if(c[0]==='p') add({kind:'food',k},c); else if(c[0]==='d') add({kind:'wader',k},a.k==='hunt'?c:{see:k}); else if(c==='e10') add({kind:'nest'},c); else if(c[0]==='e'&&(a.k!=='turn'||ui.lay)) add({kind:'bird',b:0,j:+c[2],i:p.beds[0][+c[2]].i},c); }
  return [o,m]; }
// a touch only shows what it would do: a bird on show its card, anything else the line with the button
function tapPlaceS(t){ const c=codeAt(t); if(c){ if(c.into!=null) return invite(ui.sel,0),true; if(c.see!=null){ seeShown(c.see); return true; } ui.from=null; preview(c); return true; }
  if(t&&t.kind==='wader'&&V.show[t.k]){ seeShown(t.k); return true; } if(t&&t.kind==='nest'){ clearPick(); toast(`${sN(V.P[looking()].nest,'egg')} in the nest`,'Each is worth 1 point, and birds that cost an egg can be paid from here.'); return true; } return false; }
function seeShown(k){ const c=V.show[k]; if(!c) return; sing(c); hap('light'); if(ui.peek&&ui.peek.w===k) return openSheet({k:'bird',c}); clearPick(); ui.peek={w:k}; render(); }

// ---------- the panel over the valley ----------
const costS=c => ([...c.cost].map(k => fd(k)).join('')+(ic('egg','egc').repeat(c.ec)))||'<em>free</em>';
const factsS=(c,q) => q?`<span class="kv">${q.e} of ${c.eggs} ${ic('egg')}</span>${q.u?`<span class="kv">flock of ${q.u}</span>`:''}`:`${costS(c)}<span class="kv">${ic(c.sh)}${c.eggs}${ic('egg')}</span><span class="kv">${c.w} cm</span>`;
const plineS=c => c.pow?`<b class="w-${c.pow.on}">${whenOf(c)}</b> ${SAY.line(c.pow)}`:'<em>No power</em>';
const skipB=t => `<button class="btn" data-act="code" data-k="n">${t}</button>`;
function takeB(k){ const a=ASKING(); return a&&legalWith('d'+k)?`<button class="btn main" data-act="code" data-k="d${k}">${a.k==='hunt'?'Catch it':'Take this bird'}</button>`:''; }
// a question with its buttons beside it: low enough to leave the foods on the water free
const flat=(line,b) => b?`<div class="flat">${line}<div class="yn">${b}</div></div>`:line;
function panelS(a,L,les,line){
  if(a&&a.k==='keep'&&!isTable()) return les+keepS(a);
  const w=looking(), away=w!==me()&&(me()||isTable())&&ui.look; if(away) return `<div class="say"><span>${whose(w)} flock<small>Reserve: ${foodRow(V.P[w])}${V.P[w].hand.length?' and '+V.P[w].hand.map(c => esc(C[c].name)).join(', '):''}</small></span></div>${peekHTML()}<div class="yn"><button class="btn main" data-act="look" data-s="${me()||''}">${isTable()?'Close':'Back to yours'}</button></div>`;
  if(ui.peek&&ui.peek.w!=null){ const c=V.show[ui.peek.w]; if(c) return `${les}${tagHTML(c)}<div class="yn">${takeB(ui.peek.w)}<button class="btn" data-act="unsel">Not now</button></div>`; }
  const pv=preHTML(); if(pv) return les+pv; const pk=peekHTML(); if(pk) return les+pk; if(!a) return line;
  if(a.k==='turn'){ if(ui.lay) return flat(`<div class="say"><span>Lay up to ${3+SHORT.helps(S.P[a.w],'lay')} eggs<small>Each on a different bird. Touch the first one.</small></span></div>`,'<button class="btn" data-act="unsel">Not now</button>');
    const b=(L.some(c => c[0]==='e')?`<button class="btn" data-act="layeggs">${ic('egg')} Lay eggs</button>`:'')+(L.includes('n')?skipB('Pass'):''); return line+(b?`<div class="yn">${b}</div>`:''); }
  if(a.k==='yes') return flat(line,`<button class="btn main" data-act="code" data-k="y">Give it</button>${skipB('Skip')}`);
  return flat(line,L.includes('n')?skipB(a.act?'Enough':'Skip'):''); }
// choosing the first two: the other four show what they'll be
function keepS(a){ const p=S.P[a.w], k=ui.keep=ui.keep||{l:[],at:-1}, got=p.hand.filter((_,i) => !k.l.includes(i)).map(backOf), n=SHORT.FOOD4.map(f => got.filter(b => b===f).length), c=k.at>=0?p.hand[k.at]:null, ok=k.l.length===2;
  return `<div class="keep short"><div class="say"><span>${shared()?nm(a.w)+': choose':'Choose'} 2 birds to keep<small>The other four turn over and become food. The sign on each card is the food on its back.</small></span></div>${c?tagHTML(c):''}<div class="backs">${ok?'Your first food:':'Food on the backs:'} ${SHORT.FOOD4.map((f,i) => n[i]?`<span>${fd(f)}${n[i]}</span>`:'').join('')}</div>${beginS(a)}</div>`; }
function beginS(a){ const p=S.P[a.w], k=ui.keep&&ui.keep.l||[], ok=k.length===2; return `<button class="btn main" data-act="kgos" ${ok?'':'disabled'}>${ok?`Begin with ${k.map(i => esc(C[p.hand[i]].name)).join(' and ')}`:k.length?'Choose 1 more':'Choose 2 birds'}</button>`; }
const keepPick=i => { const k=ui.keep=ui.keep&&ui.keep.l?ui.keep:{l:[],at:-1}; k.at=i; if(k.l.includes(i)) k.l=k.l.filter(z => z!==i); else k.l=[...k.l,i].slice(-2); };
const keepCode=() => { const m=ui.keep.l.reduce((t,i) => t|1<<i,0); return 'k'+(m>>5).toString(32)+(m&31).toString(32)+'0'; };
function basketS(){ const w=ui.look||(isTable()?V.on:me())||V.on, a=ASKING(); if(a&&a.k==='keep') return ''; const on=a&&a.k==='hand'?legalNow():[], p=V.P[w];
  return `<div class="basket ${on.length?'ask':''}">${SHORT.FOOD4.map(k => `<button class="fb ${on.includes('f'+k)?'can':''} ${preFood()===k?'picked':''}" data-act="pick" data-k="f${k}" ${on.includes('f'+k)?'':'aria-disabled="true"'} aria-label="${p.food[k]} ${FOOD[k]}">${fd(k)}<b>${p.food[k]}</b></button>`).join('')}</div>`; }
function branchS(){ const w=looking(); if(isTable()) return null; const p=V.P[w], a=w===(S.ask&&S.ask.w)?ASKING():null, L=a?legalNow():[], k=ui.keep; return p.hand.map((c,j) => ({c,can:!a||(a.k==='turn'?L.some(x => x.startsWith('i'+c)):a.k==='hand'?L.includes('h'+c):true),sel:a&&a.k==='keep'?!!(k&&k.l&&k.l.includes(j)):ui.sel===c||ui.pre==='h'+c||!!(ui.peek&&ui.peek.c===c)})); }
function tagsS(a,p,say){
  if(a.k==='keep'){ p.hand.forEach((c,j) => say(['hand',j],fd(backOf(c)),'back','hand3',`data-k="${j}" aria-label="${esc(C[c].name)}, ${FOOD[backOf(c)]} on the back"`)); return; }
  if(ui.sel&&offMap.has('spot:0,'+p.beds[0].length)){ const e=SHORT.eggCost(p,ui.sel); say(['spot',0,p.beds[0].length],e?`${e}${ic('egg')}`:'Here','price','into',`data-b="0" aria-label="Join the flock, ${e?sN(e,'egg'):'no eggs'}"`); return; }
  offMap.forEach((c,k) => { if(typeof c==='string'&&c[0]==='e'&&c!=='e10'){ const q=p.beds[0][+c[2]]; say(['bird',q.i],`${q.e}/${C[q.c].eggs}${ic('egg')}`,'egg'+(PRE()===c?' picked':''),'pick',`data-k="${c}" aria-label="${esc(C[q.c].name)}, ${q.e} of ${C[q.c].eggs} eggs"`); } else if(c==='e10') say(['nest'],`${p.nest}${ic('egg')}`,'egg'+(PRE()==='e10'?' picked':''),'pick','data-k="e10" aria-label="An egg from the nest"'); }); }
const viewS=a => !a?'board':['tray','tuck','welcome'].includes(a.k)?'tray':a.k==='draw'||a.k==='hunt'?'show':'board';

// ---------- the plain view, without 3D ----------
function boardS(){ const w=looking(), p=V.P[w], L=legalNow(), a=live()?S.ask:null, mine=w===(a&&a.w), into=mine&&ui.sel&&L.some(c => c.startsWith('i'+ui.sel)), eggs=a&&(a.k!=='turn'||ui.lay);
  return `<div class="flockb"><button class="nestb ${L.includes('e10')&&mine?'can':''} ${PRE()==='e10'?'picked':''}" data-act="pick" data-k="e10" ${L.includes('e10')&&mine?'':'aria-disabled="true"'}><b>Nest</b><span>${p.nest}${ic('egg')}</span></button>${Array.from({length:SHORT.FLOCK},(_,j) => { const q=p.beds[0][j]; if(!q) return `<div class="spot ${into&&j===p.beds[0].length?'next':''}" data-act="${into&&j===p.beds[0].length?'into':''}" data-b="0"><em>${j+1}</em></div>`; const code='e0'+j, on=mine&&eggs&&L.includes(code);
    return `<button class="spot bird ${on?'can':''} ${on&&PRE()===code?'picked':''}" data-i="${q.i}" data-act="${on?'pick':'bird'}" data-k="${code}" data-c="${q.c}" aria-label="${esc(C[q.c].name)}, ${q.e} of ${C[q.c].eggs} eggs">${pimg(q.c)}<b>${esc(C[q.c].name)}</b><span class="eg">${Array.from({length:C[q.c].eggs},(_,z) => `<i class="${z<q.e?'f':''}"></i>`).join('')}</span>${q.u?`<span class="fl">${q.u}${ic('flock')}</span>`:''}</button>`; }).join('')}</div>`; }
function deckS(){ const L=legalNow(), a=live()?S.ask:null, w=isTable()?V.on:looking(), p=V.P[w];
  if(a&&a.k==='keep'&&!isTable()){ const k=ui.keep=ui.keep||{l:[],at:-1}, ok=k.l.length===2; return `<div class="keep">${cardsB()}<div class="hand">${p.hand.map((c,j) => `<div class="kc2">${card(c,k.l.includes(j)?'sel':'can',`data-act="kcs" data-j="${j}"`)}<span class="bk">${fd(backOf(c))}</span></div>`).join('')}</div><button class="btn main" data-act="kgos" ${ok?'':'disabled'}>${ok?'Begin with these two':'Choose 2 birds to keep'}</button></div>`; }
  const can=c => L.some(k => k.startsWith('i'+c)||k==='h'+c), foodOn=a&&a.k==='hand'?c => L.includes(c):null;
  const btns=a?`<div class="yn">${a.k==='turn'&&!ui.lay&&L.some(c => c[0]==='e')?`<button class="btn" data-act="layeggs">Lay eggs</button>`:''}${ui.lay||ui.sel?'<button class="btn" data-act="unsel">Not now</button>':''}${a.k==='yes'?'<button class="btn main" data-act="code" data-k="y">Give it</button>':''}${L.includes('n')?skipB(a.act?'Enough':a.k==='turn'?'Pass':'Skip'):''}</div>`:'';
  return `<div class="tray" aria-label="Foods on show">${V.tray.map((f,k) => f?`<button class="fb ${L.includes('p'+k)?'can':''} ${PRE()==='p'+k?'picked':''}" data-act="pick" data-k="p${k}" ${L.includes('p'+k)?'':'aria-disabled="true"'}>${fd(f)}</button>`:'').join('')}</div>${btns}${lookHTML()}<div class="show">${V.show.map((c,k) => c?card(c,'sm '+(L.includes('d'+k)?'can':'')+(PRE()==='d'+k?' sel':''),`data-act="shown" data-k="${k}"`):'<span class="gap"></span>').join('')}</div>${cardsB()}${isTable()?'':`<div class="foods">${SHORT.FOOD4.map(k => `<button class="fb ${foodOn&&foodOn('f'+k)?'can':''} ${preFood()===k?'picked':''}" data-act="pick" data-k="f${k}" ${foodOn&&foodOn('f'+k)?'':'aria-disabled="true"'}>${fd(k)}<b>${p.food[k]}</b></button>`).join('')}</div><div class="hand" style="--n:${p.hand.length}">${p.hand.map((c,j) => card(c,`${can(c)?'can':''} ${ui.sel===c||PRE()==='h'+c?'sel':''}`,`data-act="hand" data-j="${j}"`)).join('')||'<p class="none">No birds in the reserve.</p>'}</div>`}`; }

// ---------- sheets ----------
const goalsS=() => `<h2>${V.goals.length?'Goals':'The short game'}</h2><p>${V.goals.length?'Each egg on a bird that fits is worth 1 more point.':'This game has no goals. You can switch them on when you start one.'}</p>${V.goals.map(id => { const g=GOALS.find(z => z.id===id); return `<div class="box now"><b>${GOALNAME[id]||''}</b> ${esc(g.t)}<div class="gn">${seats().map(w => `<span style="color:${HUE[w]}">${nm(w)} ${SHORT.goal(V,w,id)}</span>`).join('')}</div></div>`; }).join('')}<h3>Points so far</h3>${tableS(V)}`;
const tableS=st => { const sc=seats().map(w => [w,E.score(st,w)]).sort((a,b) => b[1].total-a[1].total); return `<table><tr><th></th>${sc.map(([w]) => `<th style="color:${HUE[w]}">${nm(w)}</th>`).join('')}</tr>${[['birds','Birds'],['eggs','Eggs'],['swarm','Flocks'],...(st.goals.length?[['goals','Goals']]:[])].map(([k,t]) => `<tr><td>${t}</td>${sc.map(([,o]) => `<td>${o[k]}</td>`).join('')}</tr>`).join('')}<tr class="tot"><td>Total</td>${sc.map(([,o]) => `<td>${o.total}</td>`).join('')}</tr></table>`; };
// a plain stand-in for when the computer player can't answer
function simpleS(s,L){ const inv=L.filter(c => c[0]==='i').sort((a,b) => C[b.slice(1,3)].pts-C[a.slice(1,3)].pts); return inv[0]||L.find(c => c[0]==='p')||L.find(c => c!=='n')||L[0]; }
const sumS=s => s.phase==='setup'?'Short game, getting ready':`Short game, ${s.last?'last round':'round '+s.round}`;
Object.assign(DO,{ layeggs:() => { clearPick(); ui.lay=true; snd('tap'); render(); }, kcs:d => { keepPick(+d.j); sing(d.c); render(); }, kgos:() => { if(ui.keep&&ui.keep.l&&ui.keep.l.length===2&&act(keepCode())){ ui.sheet=null; renderLayer(); } },
  shown:d => { const c='d'+d.k; if(legalWith(c)&&ui.pre!==c) return preview(c); openSheet({k:'bird',c:V.show[+d.k]}); },
  mode:d => { readName(); prefs.short=!!+d.v; if(prefs.short) ui.n=prefs.n=Math.min(5,Math.max(2,ui.n)); savePrefs(); snd('tap'); render(); }, sgoals:() => { readName(); prefs.sgoals=!prefs.sgoals; savePrefs(); snd('tap'); render(); } });
