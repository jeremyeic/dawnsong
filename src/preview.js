// ===== PREVIEW: whatever is touched shows first what it would do. Nothing happens until its button is pressed. And taking back a step. =====
// ui.pre is the move being looked at. clearPick() drops it, so a preview never outlives its question. The button is an ordinary data-act="code";
// everything a finger can meet in passing is data-act="pick". act() stays immediate: computer players, lessons' replies and tests go through it.
// ui.at: when the look began. Its button takes a moment to answer, so a quick double touch in one spot stays a look.
const LOOK_MS=240, PRE=() => ui.pre&&legalNow().includes(ui.pre)?ui.pre:null;
function preview(code){ if(!live()||!legalNow().includes(code)){ snd('no'); return; } if(G.lesson&&!lessonMay(code)){ if(ui.sheet) closeSheet(); return; } const lay=ui.lay; if(ui.pre!==code){ hap('light'); snd('tap'); } clearPick(); ui.lay=lay; ui.pre=code; ui.at=performance.now(); ui.look=null; render(); }
// the food it is about, to mark where it goes or comes from in the basket
const preFood=() => { const c=PRE(); return !c?null:c[0]==='f'?c[1]:c[0]==='p'&&S.ask.k!=='tuck'?S.tray[+c[1]]:null; };
// One step back: from the preview to the question, or from a chosen bird to nothing chosen
function backOff(){ if(ui.pre) ui.pre=null; else clearPick(); render(); }

// ---------- what it would do, in words and numbers ----------
const BEDN=['canopy','meadow','shore'], ofFood=(f,n=1) => n+' '+(n===1||f==='f'||f==='n'||f==='h'?FOOD[f]:FOOD[f]==='berry'?'berries':FOOD[f]+'s');
const chg=(icon,a,b,of) => `<span class="ba" aria-label="from ${a} to ${b}">${icon}${a}<i aria-hidden="true">→</i><b>${b}</b>${of?`<small>of ${of}</small>`:''}</span>`;
const eggI=() => ic('egg','egc'), foodC=(p,f,d) => chg(fd(f),p.food[f],p.food[f]+d);
// who would wake on a visit, the newest first. Birds in other gardens that look on are in the long text.
const wakers=(p,b) => p.beds[b].filter(q => C[q.c].pow&&C[q.c].pow.on==='visit').map(q => C[q.c].name).reverse(), andL=L => L.length<2?L.join(''):L.slice(0,-1).join(', ')+' and '+L[L.length-1];
// {i: a picture, t: the move, s: what comes of it, n: numbers before and after, b: the button, c: the bird it is about}
function about(code){
  const a=S.ask, p=S.P[a.w], k=code[0], sh=short(), at=a.i!=null?birdAt(S,a.i)[0]:null, who=at?C[at.c].name:'', bird=k==='e'&&code!=='e10'||k==='e'&&!sh?p.beds[+code[1]][+code[2]]:null, name=bird?C[bird.c].name:'';
  if(k==='b'){ const b=+code[1], n=E.POWER[b][p.beds[b].length], W=wakers(p,b); let s=`${['Take '+sN(n,'food')+' from the feeding stone','Lay '+sN(n,'egg'),'Draw '+sN(n,'card')][b]}${W.length?`. Then ${andL(W)} ${W.length>1?'wake':'wakes'}.`:'.'}`; if(prefs.explain) try{ s=DEEP.can(S,a.w)['b'+b]||s; }catch(_){}
    return {i:b===0?fd('*'):ic(b===1?'egg':'card'),t:`Visit the ${BEDN[b]}`,s,b:'Visit',h:b}; }
  if(k==='p'){ const f=S.tray[+code[1]]; if(a.k==='tuck') return {i:fd(f),t:`Add this ${FOOD[f]} to the flock`,n:chg(ic('flock'),at.u,at.u+1),s:`Under ${who}`,b:'Add it'}; return {i:fd(f),t:`Take ${ofFood(f)}`,n:foodC(p,f,1),s:a.k==='turn'?`First of ${2+SHORT.helps(p,'take')} cards this turn`:'',b:'Take it'}; }
  if(k==='f'&&a.k==='hand') return {i:fd(code[1]),t:`Give ${ofFood(code[1])} to the flock`,n:foodC(p,code[1],-1)+chg(ic('flock'),at.u,at.u+1),s:`Under ${who}`,b:'Give it'};
  if(k==='f') return a.k==='give'?{i:fd(code[1]),t:`Give ${ofFood(code[1])}`,n:foodC(p,code[1],-1),b:'Give it'}:{i:fd(code[1]),t:`Take ${ofFood(code[1])}`,n:foodC(p,code[1],1),s:code[2]==='s'?'This place offers either food':'',b:'Take it'};
  if(code==='r') return {i:ic('back'),t:'Fill the stone again',s:'What comes is luck, and this can’t be taken back',b:'Fill it'};
  if(code==='e10'&&sh) return {i:eggI(),t:'Give 1 egg from the nest',n:chg(eggI(),p.nest,p.nest-1),b:'Give it'};
  if(k==='e'){ if(a.k==='again') return {i:ic('flock'),t:`Wake ${name} once more`,s:DEEP.line(C[bird.c].pow),b:'Wake it'}; if(a.k==='unlay') return {i:eggI(),t:`Give 1 egg from ${name}`,n:chg(eggI(),bird.e,bird.e-1),b:'Give it'};
    return {i:eggI(),t:`${name} lays 1 egg`,n:chg(eggI(),bird.e,bird.e+1,C[bird.c].eggs),s:sh&&a.k==='turn'?`First of up to ${3+SHORT.helps(p,'lay')} eggs this turn`:'',b:'Lay it'}; }
  if(code==='dd') return {i:ic('card'),t:v3()?'Call one out of the mist':'Draw from the deck',s:'Nobody knows who comes, and it can’t be taken back',b:v3()?'Call it':'Draw it'};
  if(k==='d'){ const c=S.show[+code[1]]; return {i:ic('card'),t:a.k==='hunt'?`Catch ${C[c].name}`:`Take ${C[c].name}`,s:a.k==='hunt'?`It goes under ${who}`:sh?a.k==='turn'?`First of ${2+SHORT.helps(p,'take')} cards this turn`:'':'Into your hand',b:a.k==='hunt'?'Catch it':'Take it',c}; }
  if(k==='h'){ const c=code.slice(1), it=v3()?'it':C[c].name; return a.k==='toss'?{i:ic('trash'),t:`Give up ${v3()?'this bird':it}`,s:'It leaves your hand, and you take 1 more food',b:'Give it up',c}:{i:ic('flock'),t:`Put ${it} in the flock`,n:at?chg(ic('flock'),at.u,at.u+1):'',s:who?`Under ${who}. It can’t be invited any more`:'It can’t be invited any more',b:'Put it in',c}; }
  if(k==='m') return {i:ic('card'),t:`Move ${C[a.c].name} to the ${BEDN[+code[1]]}`,s:'Its eggs, stored food and flock go with it',b:'Move it'};
  if(k==='t'){ const g=S.trellis.leaf[parseInt(code.slice(1),36)].g; return {i:g in FD?fd(g):g?ic(g==='e'?'egg':'card'):ic('any'),t:'Climb to this leaf',n:g in FD?foodC(p,g,1):'',s:g==='e'?'You may lay 1 egg':g==='d'?'You draw 1 card':g?'':'This leaf has no gift',b:'Climb'}; }
  if(code==='y'&&a.brew) return {i:fd('h'),t:'Make 1 honey',n:foodC(p,'n',-1)+foodC(p,'b',-1)+foodC(p,'h',1),b:'Make it'};
  return {i:'',t:'Do this',b:'Yes'};
}
// The line that says it, with its button beside it. low enough to leave the other things to touch free
function preHTML(bare){ const code=PRE(); if(!code) return ''; let o; try{ o=about(code); }catch(e){ console.warn('preview',code,e); o={i:'',t:'Do this',b:'Yes'}; }
  const own=!bare&&o.c&&v3()&&code[0]==='h'?tagHTML(o.c):'', long=o.s&&o.s.length>64;
  return `${own}<div class="pre ${long?'long':''} ${o.h!=null?'h'+o.h:''}" role="status"><span class="pi">${o.i||''}</span><span class="pt"><b>${o.t}</b>${o.n||''}${o.s?`<small ${long?'data-act="more"':''} class="${ui.more?'all':''}">${o.s}</small>`:''}</span><span class="pb"><button class="btn main" data-act="code" data-k="${code}">${o.b}</button><button class="btn no" data-act="unpre" aria-label="Not now">${ic('x')}</button></span></div>`; }
// In the simple view it lies over the hand, so that nothing on the page moves
const lookHTML=() => { const h=ui.pay?payHTML():preHTML(); return h?`<div class="look">${h}</div>`:''; };
// The place that wears the bright ring: what is being looked at, or where the chosen bird would live
function chosenKey(){ if(ui.pay) return `spot:${ui.pay.b},${S.P[S.ask.w].beds[ui.pay.b].length}`; if(ui.peek&&ui.peek.w!=null) return 'wader:'+ui.peek.w; const code=PRE(); if(!code) return null; for(const [k,c] of offMap) if(c===code) return k; return null; }

// ---------- inviting: the last look before a bird moves in ----------
// c goes to habitat b. Always ends on its price: one button for each way to pay
function invite(c,b){ let l=legalNow().filter(k => k.startsWith('i'+c+b)); if(!l.length){ snd('no'); return; } if(G.lesson){ const t=stepNow(); if(!t||!l.includes(t.want)) return void lessonMay('?'); l=[t.want]; }
  const sum=k => [...E.openPay(k.slice(4))].reduce((a,z) => a+ +z,0); ui.pre=null; ui.at=performance.now(); ui.sel=c; ui.pay={c,b:+b,list:l.sort((x,y) => sum(x)-sum(y)).slice(0,8)}; snd('tap'); render(); }
function payHTML(){ const {c,b,list}=ui.pay, z=C[c], sh=!!z.short, p=S.P[S.ask.w], one=list.length===1, icons=k => { const n=E.openPay(k.slice(4)); return [...E.FOODS,'h'].map((f,i) => fd(f).repeat(+n[i])).join(''); };
  const egg=sh?SHORT.eggCost(p,c):E.EGGCOST[p.beds[b].length], now=z.pow&&z.pow.on==='arrive'?DEEP.line(z.pow):'';
  return `<div class="pre inv"><span class="pt"><b>Invite ${esc(z.name)}${sh?'':` to the ${BEDN[b]}`}</b><small>${[egg?`It also costs ${sN(egg,'egg')}. You choose which next.`:'',now?`On arrival: ${now}`:'',one?'':'Choose how to pay.'].filter(Boolean).join(' ')||`Worth ${sN(z.pts,'point')} at the end.`}</small></span></div><div class="pays">${list.map(k => `<button class="btn ${one?'main':''}" data-act="code" data-k="${k}">${one?'Invite for ':''}${icons(k)||(one?'nothing':'Nothing')}</button>`).join('')}<button class="btn no" data-act="unsel" aria-label="Not now">${ic('x')}</button></div>`; }

// ---------- taking back ----------
// Your own steps in your own turn, one after another, as long as nothing new came to light: no card off the deck, nothing filled again by luck.
// Between devices moves are numbered up to 1295. The longest games take about 850, and an undo costs two (itself, and the step done anew). For every game, because one on a single device can go online later.
const UNDOS=200;
function whyNotBack(){
  if(!G||!S) return 'There’s nothing to undo.'; if(G.lesson) return 'A lesson only goes forward. You can start it again from the menu.'; if(S.over) return 'The game is over.'; const prev=stack[stack.length-2], mine=S.by&&S.by===(shared()?ui.lastMe:me());
  if(!prev||S.phase!=='turn'||prev.phase!=='turn') return 'You haven’t done anything yet.'; if(S.by!==S.cur||prev.cur!==S.cur) return mine?'Your turn is over, so it stays.':'You haven’t done anything yet this turn.'; if(!live()) return playing||V!==S?'Wait until everything has settled.':'It isn’t your turn.';
  if(G.moves.reduce((n,c) => n+(c==='u'),0)>=UNDOS) return 'Undo has been used too often in this game.';
  return {season:'A new season has begun, so it stays.',luck:'Something came by luck, so it stays.',card:'A new card came to light, so it stays.',empty:'The deck has run out. From now on every step stays.','':''}[P.news(prev,S)];
}
const canUndo=() => !whyNotBack();
// Always in the same place. Pale when there is nothing to take back, and then it says why
function undoB(){ if(isTable()&&!canUndo()) return ''; const no=whyNotBack(); return `<button class="ib un ${no?'off':''}" data-act="${no?'noundo':'undo'}" aria-label="Undo${no?', not possible now':''}">${ic('back')}<small>Undo</small></button>`; }
Object.assign(DO,{ pick:d => preview(d.k), unpre:() => backOff(), noundo:() => { snd('no'); toast('Nothing to undo',whyNotBack()); } });
