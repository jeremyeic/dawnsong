// ===== UI 4: the valley as the board. Fingers on the 3D valley become moves; labels and panels float over it. The plain table (ui2.js) is the other view. =====
// Everything ends in act(code). WORLD says what is under a finger and draws; it knows no rules. Every drag also works as two touches.
const v3=() => !!(WD&&ui.w3&&!prefs.simple);
let offMap=new Map(), viewK='', ghost=null, handL=[];
const okey=t => t.kind+':'+[t.b,t.j,t.i,t.k,t.h].map(v => v==null?'':v).join(','), key3=t => ({bed:'bed:'+t.b,spot:'spot:'+t.b+','+t.j,bird:'bird:'+t.i,food:'food:'+t.k+(t.h==null?'':','+t.h),wader:'wader:'+t.k,leaf:'leaf:'+t.k})[t.kind]||t.kind;
const mineNow=() => live()&&S.ask&&looking()===S.ask.w;

// What can be touched now, each with the move it makes
function offersNow(){
  const o=[], m=new Map(), L=mineNow()?legalNow():[], a=S&&S.ask, add=(t,c) => { const k=key3(t); if(!m.has(k)){ m.set(k,c); o.push(t); } }; if(!L.length||a.k==='keep') return [o,m]; const p=S.P[a.w];
  if(ui.sel){ for(const b of [0,1,2]) if(L.some(c => c.startsWith('i'+ui.sel+b))){ add({kind:'bed',b},{into:b}); add({kind:'spot',b,j:p.beds[b].length},{into:b}); } return [o,m]; }
  for(const c of L){ if(/^[bm][0-2]$/.test(c)) add({kind:'bed',b:+c[1]},c); else if(c[0]==='e') add({kind:'bird',b:+c[1],j:+c[2],i:p.beds[+c[1]][+c[2]].i},c); else if(c==='r') add({kind:'shake'},c); else if(c==='dd') add({kind:'mist'},c); else if(/^d[0-2]$/.test(c)) add({kind:'wader',k:+c[1]},c); else if(c[0]==='t') add({kind:'leaf',k:parseInt(c.slice(1),36)},c); }
  if(a.k==='tray') S.tray.forEach((d,k) => [...d].forEach((f,h) => { const c='f'+f+(d.length>1?'s':''); if(L.includes(c)) add(d.length>1?{kind:'food',k,h}:{kind:'food',k},c); })); if(a.brew&&L.includes('y')) add({kind:'hive'},'y');
  return [o,m];
}
// Touching the stone or the wading birds also starts the visit that goes there
const alsoStarts=t => S.ask.k!=='turn'||ui.sel?null:t.kind==='food'||t.kind==='shake'?'b0':t.kind==='wader'||t.kind==='mist'?'b2':null;
function codeAt(t){ if(!t||!mineNow()) return null; const c=offMap.get(key3(t)); if(c) return c; if((t.kind==='bird'||t.kind==='spot')&&(ui.sel||S.ask.k==='move'||t.kind==='spot')) return offMap.get('bed:'+t.b)||null; const s=alsoStarts(t); return s&&legalNow().includes(s)?s:null; }

// ---------- drawing ----------
const cost3=c => [...c.cost].map(k => fd(k)).join('')||'<em>free</em>', places3=c => `<span class="ch">${[0,1,2].map(b => c.beds.includes('cms'[b])?`<u class="h${b} on">${HAB[b]}</u>`:'').join('')}</span>`;
const pline=c => { const p=c.pow; if(!p) return '<em>No power</em>'; let t=''; try{ t=typeof DEEP!=='undefined'&&DEEP.line?DEEP.line(p):power(c.id); }catch(_){ t=''; } return `<b class="w-${p.on}">${WHEN[p.on]}</b> ${t}`; };
function tagHTML(id,q,note){ const c=C[id]; return `<button class="tag" data-act="journal" data-c="${id}" ${q?`data-i="${q.i}"`:''} aria-label="${esc(c.name)}. Open its page"><span class="ct"><b>${esc(c.name)}</b><i>${c.pts}</i></span><span class="cc">${q?`<span class="kv">${q.e} of ${c.eggs} ${ic('egg')}</span>${q.s?`<span class="kv">${q.s} stored</span>`:''}${q.u?`<span class="kv">flock of ${q.u}</span>`:''}`:`${cost3(c)}${places3(c)}<span class="kv">${ic(c.sh)}${c.eggs}${ic('egg')}</span>`}</span><span class="cp">${pline(c)}</span>${note?`<span class="note">${note}</span>`:''}</button>`; }
const yes=(k,t,main) => `<button class="btn ${main?'main':''}" data-act="code" data-k="${k}">${t}</button>`;
function whyNot(c){ if(!mineNow()||S.ask.k!=='turn') return ''; try{ return DEEP.why(S,{card:c,w:S.ask.w})||''; }catch(_){ return ''; } }
function panelHTML(){
  if(gate()) return `<div class="gate"><p>Pass the device to <b style="color:${HUE[V.cur]}">${nm(V.cur)}</b></p><button class="btn main" data-act="mine">I’m ${nm(V.cur)}</button></div>`;
  const L=legalNow(), a=live()?S.ask:null, w=looking(), away=w!==me()&&me()&&ui.look; if(a&&a.k==='keep'&&!isTable()) return (G.lesson?lessonHTML():'')+keep3(a);
  const les=G.lesson&&lessonWaits()?lessonHTML():'', say=les?'':sayText(), sub=!les&&!ui.cap&&prefs.explain&&a&&a.k!=='turn'&&typeof DEEP!=='undefined'?(() => { try{ return DEEP.ask(S); }catch(_){ return ''; } })():'', line=les||(say?`<div class="say ${ui.more?'all':''}"><span>${say}${sub&&sub!==say?`<small ${sub.length>64?'data-act="more"':''}>${sub}</small>`:''}</span></div>`:'');
  if(away) return `<div class="say"><span>${nm(w)}’s garden<small>${sN(V.P[w].hand.length,'bird')} in hand</small></span></div>${peekHTML()}<div class="yn"><button class="btn main" data-act="look" data-s="${me()}">Back to yours</button></div>`;
  if(ui.pay) return `<div class="say"><span>Pay for ${nameOf(ui.pay.c)} with</span></div><div class="pays">${ui.pay.list.map(c => { const n=E.openPay(c.slice(4)); return `<button class="btn" data-act="code" data-k="${c}">${[...E.FOODS,'h'].map((k,i) => fd(k).repeat(+n[i])).join('')||'nothing'}</button>`; }).join('')}<button class="btn" data-act="unsel">Not now</button></div>`;
  if(a&&a.k==='draw') return `${line}<div class="show3">${V.show.map((c,i) => c&&L.includes('d'+i)?`<button class="wc" data-act="code" data-k="d${i}" data-c="${c}"><span class="ct"><b>${esc(C[c].name)}</b><i>${C[c].pts}</i></span><span class="cc">${cost3(C[c])}</span>${places3(C[c])}<span class="cp">${pline(C[c])}</span></button>`:'<span></span>').join('')}</div>${L.includes('dd')?`<div class="yn">${yes('dd',`Call one out of the mist<small>${sN(V.deck.length,'bird')} there</small>`)}</div>`:''}`;
  if(ui.sel) return `${les}${tagHTML(ui.sel)}`;
  const pk=peekHTML(); if(pk) return les+pk;
  if(a&&(a.k==='yes'||L.includes('n'))) return `${line}${a.k==='yes'&&a.c?`<div class="mini">${pline(C[a.c])}</div>`:''}<div class="yn">${a.k==='yes'?yes('y','Yes',1):''}${yes('n','No thanks')}</div>`;
  if(a&&a.k==='lay') return `${line}<div class="yn"><span class="egg3" data-carry="egg" aria-hidden="true"></span></div>`;
  return line;
}
function peekHTML(){ const k=ui.peek; if(!k||!V) return ''; if(k.i!=null){ const q=birdAt(V,k.i)[0]; return q?tagHTML(q.c,q):''; } return sees(me())&&V.P[me()].hand.includes(k.c)?tagHTML(k.c,null,whyNot(k.c)):''; }
function keep3(a){ const p=V.P[a.w], k=ui.keep=ui.keep||{m:0,f:0,a:-1,at:-1}, bits=m => { let n=0; for(;m;m&=m-1) n++; return n; }, need=bits(k.m)-bits(k.f), ok=!need&&k.a>=0, c=k.at>=0?p.hand[k.at]:null;
  return `<div class="keep"><div class="say"><span>Touch the birds you want to keep<small>Each one costs you a food. Then choose one secret aim.</small></span></div>${c?tagHTML(c):''}<div class="aims">${p.aims.map((id,i) => { const z=AIMS.find(q => q.id===id); return `<button class="aim ${k.a===i?'sel':''}" data-act="ka" data-j="${i}" aria-pressed="${k.a===i}"><b>${esc(z.name)}</b>${esc(z.t)}</button>`; }).join('')}</div><div class="foods">${E.FOODS.map((f,i) => `<button class="fb ${k.f>>i&1?'out':'can'}" data-act="kf" data-j="${i}" aria-pressed="${!!(k.f>>i&1)}" aria-label="${k.f>>i&1?'Given up':'Keep'} ${FOOD[f]}">${fd(f)}</button>`).join('')}</div><button class="btn main" data-act="kgo" ${ok?'':'disabled'}>${need>0?`Give up ${need} more food`:need<0?`Take ${-need} food back`:k.a<0?'Pick one secret aim':`Begin with ${sN(bits(k.m),'bird')}`}</button></div>`; }
function basketHTML(){ const w=ui.look||(isTable()?V.on:me())||V.on, a=mineNow()?S.ask:null; if(gate()||a&&a.k==='keep') return ''; const on=a&&(a.k==='food'||a.k==='give')?legalNow():[], p=V.P[w];
  return `<div class="basket ${on.length?'ask':''}">${[...E.FOODS,...(V.x&2?['h']:[])].map(k => `<button class="fb ${on.includes('f'+k)?'can':''}" data-act="code" data-k="f${k}" ${on.includes('f'+k)?'':'aria-disabled="true"'} aria-label="${p.food[k]} ${FOOD[k]}">${fd(k)}<b>${p.food[k]}</b></button>`).join('')}</div>`; }
function branchList(){ const w=me(); if(!w||isTable()||gate()||!sees(w)||V.over) return null; const p=V.P[w], a=mineNow()?S.ask:null, L=a?legalNow():[], k=ui.keep; return p.hand.map((c,j) => ({c,can:!a||(a.k==='keep'?true:a.k==='turn'||a.k==='more'?L.some(x => x.startsWith('i'+c)):a.k==='hand'||a.k==='toss'?L.includes('h'+c):true),sel:a&&a.k==='keep'?!!(k&&k.m>>j&1):ui.sel===c||!!(ui.peek&&ui.peek.c===c)})); }
function renderValley(){ const dq=mineNow()&&S.ask.k==='draw'&&!playing; document.body.classList.toggle('q-draw',dq);
  put('top',topHTML()); put('board',''); put('say',''); put('deck',`<div id="panel" class="${ui.look?'away':''}">${panelHTML()}</div><div id="branch"></div>${basketHTML()}`); const h=dq?null:branchList(); handL=h||[]; WD.branch(h&&h.length?h:null); setModel(); const [o,m]=offersNow(); offMap=m; WD.offer(o); drawTags(); aimView(); fitValley(); pointOut();
}
let modK=''; function setModel(){ if(playing) return; const m=model(), k=JSON.stringify(m); if(k===modK) return; modK=k; WD.sync(m); }
// The view goes where the question is
function setView(k,ms=620){ if(viewK===k) return; viewK=k; ui.moved=false; const t=RM?0:prefs.fast?ms*.5:ms; if(k==='board') WD.board(t); else WD.look(k,t); }
function aimView(){ if(playing) return; const a=mineNow()?S.ask:null; setView(!a?'board':a.k==='tray'?'tray':a.k==='draw'?'show':a.k==='climb'?'trellis':'board'); }
// How much of the page the valley may use, and where the branch goes. Only sizes that don't change with the words count, so the view holds still.
let fitK=''; function fitValley(){ const top=$('#top'), br=$('#branch'); if(!top||!br) return; const W=innerWidth, H=innerHeight, side=W>H*1.08, t=top.getBoundingClientRect(), b=br.getBoundingClientRect(), y=Math.round(t.bottom), bot=side?H-8:document.body.classList.contains('q-draw')?Math.round($('#panel').getBoundingClientRect().top)-4:Math.round(b.top)-46, F={x:6,y,w:side?W*.55:W-12,h:Math.max(120,bot-y)}, k=[F.y,F.w,F.h,b.left,b.top,b.width,b.height].map(Math.round).join(); if(k===fitK) return; fitK=k; WD.frame(F); WD.frame2(handL.length?{x:b.left,y:b.top,w:b.width,h:b.height}:null); if(!handL.length) fitK=''; }

// ---------- labels that stay on their places while the view moves ----------
let tagL=[];
function drawTags(){ const L=[], a=mineNow()?S.ask:null, p=a&&S.P[a.w], say=(k,t,cls,act,x='') => L.push({k,h:`<button class="pin ${cls}" data-act="${act}" ${x}>${t}</button>`});
  if(a&&!playing){ if(ui.sel){ for(const b of [0,1,2]) if(offMap.has('bed:'+b)){ const j=p.beds[b].length, n=E.EGGCOST[j]; say(['spot',b,j],n?`${n}${ic('egg')}`:'Here','price','into',`data-b="${b}" aria-label="${HAB[b]}, ${n?sN(n,'egg'):'no eggs'}"`); } }
    else if(a.k==='turn') for(const b of [0,1,2]) say(['sign',b],`<b>${HAB[b]}</b><span>${E.POWER[b][p.beds[b].length]}${b===0?fd('*'):ic(b===1?'egg':'card')}</span>`,'sign h'+b,'visit',`data-b="${b}"`);
    else if(a.k==='move') for(const b of [0,1,2]){ if(offMap.has('bed:'+b)) say(['sign',b],`<b>${HAB[b]}</b>`,'sign h'+b,'code',`data-k="m${b}"`); }
    else if(a.k==='lay'||a.k==='unlay'||a.k==='again') offMap.forEach((c,k) => { if(k.startsWith('bird:')){ const q=birdAt(S,+k.slice(5))[0]; say(['bird',q.i],a.k==='again'?'Again':`${q.e}/${C[q.c].eggs}${ic('egg')}`,'egg','code',`data-k="${c}" aria-label="${esc(C[q.c].name)}, ${q.e} of ${C[q.c].eggs} eggs"`); } });
    else if(a.k==='tray'&&offMap.has('shake')) say(['shake'],'Shake it full again','price','code','data-k="r"'); }
  { const w=!playing&&G.lesson?lessonAt().w:null; if(w) L.push({k:Object.assign([...w],{arrow:1}),h:`<span class="arrow">${ARROW}</span>`}); }
  if(ui.moved) L.push({k:['fix'],h:`<button class="pin fix" data-act="recentre">Whole garden</button>`});
  tagL=L.map(o => o.k); put('tags',L.map(o => o.h).join('')); placeTags(); }
function placeTags(){ const el=$('#tags'); if(!el||!v3()||ui.home) return; [...el.children].forEach((e,i) => { const k=tagL[i]; if(!k||k[0]==='fix') return; let p=null, dx='-50%', dy='-50%', x, y; if(k.arrow){ p=WD.at(...k); if(p){ x=p.x; y=p.y-Math.min(p.r,54)-(k[0]==='bird'&&mineNow()&&/^(un)?lay$|again/.test(S.ask.k)?52:24); } } else if(k[0]==='sign'){ p=WD.at('bed',k[1]); if(p){ x=innerWidth>innerHeight*1.08?14:10; y=Math.max($('#top').getBoundingClientRect().bottom+20,p.y-p.r+(k[1]?-6:6)); dx='0'; } } else { p=WD.at(...k); if(p){ x=Math.max(34,Math.min(innerWidth-34,p.x)); y=p.y+(k[0]==='bird'?-p.r-8:k[0]==='shake'?6:0); } } e.style.display=p?'':'none'; if(p) e.style.transform=`translate(${Math.round(x)}px,${Math.round(y)}px) translate(${dx},${dy})`; });
  const br=$('#branch'); if(br&&handL.length){ const r=br.getBoundingClientRect(); const h=handL.map((o,k) => { const p=WD.at('hand',k); return p?`<button class="hb" data-act="hand3" data-k="${k}" style="left:${Math.round(p.x-r.left)}px;top:${Math.round(p.y-r.top)}px" aria-label="${esc(C[o.c].name)}${o.sel?', chosen':''}"></button>`:''; }).join(''); if(br.dataset.h!==h){ br.dataset.h=h; br.innerHTML=h; } } }
let tagT=0; const onValleyMove=() => { if(!tagT) tagT=requestAnimationFrame(() => { tagT=0; placeTags(); }); };

// ---------- fingers ----------
const fingers=new Map(); let hold=null, pinch=0;
const pickAt=(x,y) => { try{ return WD.pick(x,y); }catch(_){ return null; } };
function tapHand(k){ const o=handL[k]; if(!o) return; const c=o.c, L=mineNow()?legalNow():[], a=mineNow()?S.ask:null; sing(c); hap('light');
  if(a&&a.k==='keep'){ ui.keep=ui.keep||{m:0,f:0,a:-1,at:-1}; ui.keep.m^=1<<k; ui.keep.at=k; return render(); } if(L.includes('h'+c)) return void act('h'+c);
  if(ui.sel===c||ui.peek&&ui.peek.c===c) return openSheet({k:'bird',c}); const can=L.some(x => x.startsWith('i'+c)); clearPick(); if(can){ ui.sel=c; ui.look=null; } else ui.peek={c}; render(); }
function tapPlace(t,x,y){ if(t&&t.kind==='hand') return tapHand(t.k); const c=codeAt(t); if(c){ if(c.into!=null) return invite(ui.sel,c.into); return void act(c); }
  if(t&&t.kind==='bird'){ const q=birdAt(V,t.i)[0]; if(q){ sing(q.c); WD.lift(t.i); if(ui.peek&&ui.peek.i===t.i) return openSheet({k:'bird',c:q.c,q}); clearPick(); ui.peek={i:t.i}; return render(); } }
  if(t&&t.kind==='stone') return openSheet({k:'goals'}); if(t&&t.kind==='wader'&&V.show[t.k]){ sing(V.show[t.k]); return openSheet({k:'bird',c:V.show[t.k]}); } if(ui.sel||ui.peek){ clearPick(); render(); } }
function startCarry(c,x,y,egg){ endCarry(); const el=document.createElement('div'); el.id='ghost'; el.className=egg?'egg':''; document.body.appendChild(el); ghost={c,el,egg,over:null}; if(!egg&&typeof BIRDS!=='undefined') Promise.resolve(BIRDS.picture(c,240)).then(cv => { if(ghost&&ghost.el===el&&cv) el.appendChild(cv); }).catch(NOP); moveCarry(x,y); }
function moveCarry(x,y){ if(!ghost) return; ghost.el.style.transform=`translate(${x}px,${y}px)`; const t=pickAt(x,y-(ghost.egg?0:18)), c=codeAt(t), k=ghost.egg?(typeof c==='string'?c:null):c&&c.into!=null?c.into:null; if(k!==ghost.over){ ghost.over=k; ghost.el.classList.toggle('on',k!=null); if(k!=null){ hap('light'); WD.touch(x,y); } document.querySelectorAll('.pin.price').forEach(e => e.classList.toggle('on',+e.dataset.b===k)); } }
function endCarry(){ if(ghost){ ghost.el.remove(); ghost=null; } }
function dropCarry(x,y){ const g=ghost, k=g&&g.over; endCarry(); if(!g) return; if(k==null){ snd('no'); if(!g.egg){ clearPick(); } render(); return; } ui.from={x,y}; if(g.egg) act(k); else invite(g.c,k); }
function down(e){ if(ui.home||!v3()||!V) return; try{ SX.unlock(); }catch(_){} const x=e.clientX, y=e.clientY; fingers.set(e.pointerId,{x,y}); if(playing){ hurry(); }
  if(fingers.size===2){ clearTimeout(hold&&hold.t); endCarry(); hold=null; const [a,b]=[...fingers.values()]; pinch=Math.hypot(a.x-b.x,a.y-b.y); return; } if(fingers.size>2) return;
  const egg=e.target.closest&&e.target.closest('[data-carry]'), t=egg?{kind:'egg'}:pickAt(x,y); WD.touch(x,y); hold={id:e.pointerId,x,y,lx:x,ly:y,t,mode:'',was:playing}; if(!egg) hold.t0=setTimeout(() => { if(!hold||hold.mode) return; const c=t&&(t.kind==='hand'?handL[t.k]&&handL[t.k].c:t.kind==='bird'?(birdAt(V,t.i)[0]||{}).c:t.kind==='wader'?V.show[t.k]:null); if(c){ hold.mode='held'; hap('medium'); openSheet({k:'bird',c,q:t.kind==='bird'?birdAt(V,t.i)[0]:null}); } },520); }
function moveF(e){ const f=fingers.get(e.pointerId); if(!f) return; const x=e.clientX, y=e.clientY, ox=f.x, oy=f.y; f.x=x; f.y=y; if(fingers.size===2){ const [a,b]=[...fingers.values()], d=Math.hypot(a.x-b.x,a.y-b.y); if(pinch>0&&d>0){ WD.zoom(d/pinch,(a.x+b.x)/2,(a.y+b.y)/2); if(!ui.moved){ ui.moved=true; drawTags(); } } pinch=d; return; }
  if(!hold||hold.id!==e.pointerId) return; if(!hold.mode&&Math.hypot(x-hold.x,y-hold.y)>9){ clearTimeout(hold.t0); const t=hold.t; if(t&&t.kind==='egg'){ hold.mode='carry'; startCarry(null,x,y,true); } else if(t&&t.kind==='hand'){ const o=handL[t.k], can=o&&mineNow()&&legalNow().some(c => c.startsWith('i'+o.c)); if(can){ hold.mode='carry'; clearPick(); ui.sel=o.c; ui.look=null; render(); sing(o.c); startCarry(o.c,x,y); } else hold.mode='none'; } else hold.mode='drag'; }
  if(hold.mode==='carry') moveCarry(x,y); else if(hold.mode==='drag'){ if(playing||hold.was){ const t=pickAt(x,y); if(t&&t.kind==='bird'&&t.i!==hold.i){ hold.i=t.i; hurry(); } } else { WD.drag(x-ox,y-oy); if(!ui.moved){ ui.moved=true; drawTags(); } } } }
function up(e){ const had=fingers.delete(e.pointerId); if(!had) return; if(!hold||hold.id!==e.pointerId){ if(!fingers.size) WD.release(); return; } const h=hold; hold=null; clearTimeout(h.t0); if(h.mode==='carry') return e.type==='pointercancel'?(endCarry(),clearPick(),render()):dropCarry(e.clientX,e.clientY); if(h.mode==='drag') return WD.release(); if(!h.mode&&!h.was&&e.type==='pointerup'&&h.t&&h.t.kind!=='egg') tapPlace(h.t,h.x,h.y); else if(!h.mode&&!h.was&&!h.t&&(ui.sel||ui.peek)){ clearPick(); render(); } }
function wheel(e){ if(ui.home||!v3()) return; e.preventDefault(); WD.zoom(Math.exp(-e.deltaY*.0022),e.clientX,e.clientY); WD.release(); if(!ui.moved){ ui.moved=true; drawTags(); } }
function listenValley(){ const c=$('#world'); c.addEventListener('pointerdown',down); $('#deck').addEventListener('pointerdown',e => { if(e.target.closest('[data-carry]')) down(e); }); addEventListener('pointermove',moveF); addEventListener('pointerup',up); addEventListener('pointercancel',up); c.addEventListener('wheel',wheel,{passive:false}); c.addEventListener('contextmenu',e => e.preventDefault()); }
Object.assign(DO,{ hand3:d => tapHand(+d.k), recentre:() => { viewK=''; ui.moved=false; aimView(); drawTags(); }, journal:d => { const q=d.i!=null?birdAt(V,+d.i)[0]:null; openSheet({k:'bird',c:d.c,q}); } });
