// ===== EVERY CARD AT ONCE: the whole hand and the birds on show, one under the other, each with all it says. Two buttons that stay in one place whatever is being asked. =====
// The sheet is {k:'cards',t:'hand'|'show'}. It never remembers whose hand it is: who may see what decides that each time it is drawn.
const asked=() => live()&&!gate()?S.ask:null;
function handW(){ if(!V||gate()) return null; const at=ui.look&&looking(), w=short()?at||(isTable()?null:me()):isTable()?null:me(); return w&&V.P[w]&&sees(w)?w:null; }
const keeping=(a,w) => !!a&&a.k==='keep'&&a.w===w, ofHand=w => w===me()&&!isTable()?'Your cards':whose(w)+' cards';
function cardsB(){ if(!V||V.over||gate()) return ''; const w=handW(), n=w?V.P[w].hand.length:0, m=V.show.filter(Boolean).length, b=(t,s,k) => `<button class="pk" data-act="cards" data-t="${t}"><span>${s}</span>${k?`<b>${k}</b>`:''}</button>`;
  return `<div class="peeks">${n?b('hand',...(keeping(asked(),w)?[`Show all ${n} cards`]:[ofHand(w),n])):''}${m?b('show','Birds on show',m):''}</div>`; }

// One card, as a row: touching it does what touching the bird itself would do, and the round button opens its page
function rowH(c,o={}){ const z=C[c], act=o.act||'gcard';
  return `<div class="cr ${o.on?'on':''} ${o.off?'off':''}"><button class="cm" data-act="${act}" data-c="${c}" ${o.x||''} ${o.act?`aria-pressed="${!!o.on}"`:''}>${pimg(c)}<span class="cb"><span class="ct"><b>${esc(z.name)}</b><i>${z.pts}</i></span><span class="cc"><span class="co">${cost3(z)}</span>${z.short?'':places3(z)}<span class="kv">${ic(z.sh)}${z.eggs}${ic('egg')}</span><span class="kv">${z.w} cm</span></span><span class="cp">${pline(z)}</span>${o.note?`<span class="note">${o.note}</span>`:''}</span></button><button class="ci" data-act="gcard" data-c="${c}" aria-label="More about ${esc(z.name)}">i</button></div>`; }
const keptAt=j => { const k=ui.keep; return !!k&&(k.l?k.l.includes(j):!!(k.m>>j&1)); };
// Why a bird can't be invited now, in a few words: what it costs is on the card already
function notYet(c){ if(short()||!mineNow()||S.ask.k!=='turn') return whyNot(c); const p=S.P[S.ask.w], z=C[c], L=[0,1,2].filter(b => z.beds.includes('cms'[b])&&p.beds[b].length<E.ROOM); if(!L.length) return 'No room left where it could live';
  const f=DEEP.lacks(p,z).short, e=Math.max(0,Math.min(...L.map(b => E.EGGCOST[p.beds[b].length]))-E.eggsOf(p)), t=[f?sN(f,'food'):'',e?sN(e,'egg'):''].filter(Boolean); return t.length?`Not yet: you’re ${t.join(' and ')} short`:''; }
function handRows(w){ const a=asked(), mine=!!a&&a.w===w, L=mine?legalNow():[];
  return V.P[w].hand.map((c,j) => { if(keeping(a,w)){ const on=keptAt(j); return rowH(c,{act:'keepc',x:`data-j="${j}"`,on,note:on?'You keep it':short()?`If you don’t keep it: ${fd(backOf(c))}`:''}); }
    if(L.includes('h'+c)) return rowH(c,{act:'pick',x:`data-k="h${c}"`,on:ui.pre==='h'+c}); if(L.some(k => k.startsWith('i'+c))) return rowH(c,{act:'cardsel',on:ui.sel===c});
    return rowH(c,{note:mine?notYet(c):''}); }).join(''); }
function showRows(){ const a=asked(), L=a?legalNow():[], cm=a&&a.k==='hunt'?SHORT.reach(S.P[a.w],a.cm):0;
  return V.show.map((c,k) => !c?'':L.includes('d'+k)?rowH(c,{act:'pick',x:`data-k="d${k}"`,on:ui.pre==='d'+k}):rowH(c,{off:!!cm,note:cm?`Too big: only wings under ${cm} cm`:''})).join(''); }
// What stands under the list: the look at what has been touched, with its button, or a word on what a touch does
function footH(t,w){ const a=asked(), L=a?legalNow():[], c=PRE(), hint=s => `<p class="hint">${s}</p>`;
  if(t==='show') return c&&c[0]==='d'&&c!=='dd'?preHTML(true):L.some(k => /^d\d/.test(k))?hint(a.k==='hunt'?'Touch the bird you want to catch.':'Touch the bird you want.'):a&&a.k==='turn'&&!short()?hint('To take one of these, visit the shore.'):'';
  if(!a||a.w!==w) return ''; if(a.k==='keep') return short()?beginS(a):'<button class="btn main" data-act="close">Next: food and secret aim</button>'; if(c&&c[0]==='h') return preHTML(true);
  if(ui.sel&&V.P[w].hand.includes(ui.sel)){ const z=C[ui.sel], b=[0,1,2].filter(q => L.some(k => k.startsWith('i'+z.id+q))); const no=`<button class="btn no" data-act="unsel" aria-label="Not now">${ic('x')}</button>`, go=q => `<button class="btn main" data-act="cinto" data-b="${q}">${z.short?'Invite':HAB[q]}</button>`, say=x => `<span class="pt"><b>Invite ${esc(z.name)}</b><small>${x}</small></span>`;
    return z.short?`<div class="pre">${say('The price comes first.')}<span class="pb">${go(0)}${no}</span></div>`:`<div class="pre inv">${say('Where should it live? The price comes next.')}</div><div class="pays">${b.map(go).join('')}${no}</div>`; }
  return L.some(k => k[0]==='i')?hint('Touch a bird to invite it.'):L.some(k => k[0]==='h')?hint('Touch the card you want to give.'):''; }
SHEET.cards=s => { const w=handW(), n=w?V.P[w].hand.length:0, m=V&&!gate()?V.show.filter(Boolean).length:0, t=s.t==='hand'&&n?'hand':'show', tab=(k,x,q) => `<button data-act="ctab" data-t="${k}" class="${t===k?'on':''}" aria-pressed="${t===k}">${x} <b>${q}</b></button>`;
  return `<div class="seg ctabs">${n?tab('hand',ofHand(w),n):''}${m?tab('show','Birds on show',m):''}</div><div class="cl">${t==='hand'?handRows(w):m?showRows():''}</div>${(f => f?`<div class="cfoot">${f}</div>`:'')(t==='hand'?footH('hand',w):footH('show'))}`; };
// A card that has just been touched stays in sight, also when something comes up under the list
$('#lsheet').addEventListener('click',e => { const q=e.target.closest('.cm'); if(q&&ui.sheet) ui.sheet.c=q.dataset.c; },true);
function inSight(s){ const c=s.c, b=listBox(), e=c&&b&&b.querySelector(`.cm[data-c="${c}"]`); s.c=null; if(!e) return; const r=e.getBoundingClientRect(), q=b.getBoundingClientRect(); if(r.bottom>q.bottom-3) b.scrollTop+=Math.min(r.bottom-q.bottom+3,r.top-q.top); else if(r.top<q.top+3) b.scrollTop-=q.top-r.top+3; }
Object.assign(DO,{ cards:d => openSheet({k:'cards',t:d.t}), ctab:d => { if(ui.sheet&&ui.sheet.t!==d.t) openSheet({k:'cards',t:d.t}); },
  keepc:d => { const a=asked(), j=+d.j; if(!a||a.k!=='keep') return; if(short()) keepPick(j); else { ui.keep=ui.keep||{m:0,f:0,a:-1}; ui.keep.m^=1<<j; ui.keep.at=j; } sing(d.c); hap('light'); render(); },
  cardsel:d => { const off=ui.sel===d.c; clearPick(); if(!off){ ui.sel=d.c; ui.look=null; sing(d.c); } snd('tap'); render(); },
  cinto:d => { const c=ui.sel; if(!c) return; ui.sheet=null; invite(c,+d.b); renderLayer(); } });
