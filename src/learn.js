// ===== LEARN: the guide, full bird pages, and lessons played in the real valley. The words point; the player makes every move. =====
const lessonOf=() => G&&G.lesson?LESSONS.find(l => l.id===G.lesson):null, stepNow=() => { const l=lessonOf(); return l?l.steps[G.step]||null:null; };
let replies=[], lessonT=0;

// ---------- playing a lesson ----------
function startLesson(id){ const L=LESSONS.find(l => l.id===id); if(!L||L.broken) return toast('This lesson is resting','It will be back soon.'); if(G&&!ui.home) saveStore(); const bots={}; E.SEATS.slice(1,L.n).forEach(s => { bots[s]=1; });
  replies=[]; openGame(null,Object.assign(makeGame({n:L.n,x:L.x,names:Object.assign({A:myName||'You'},L.names),bots}),{gid:L.gid,moves:[...L.start],lesson:id,step:0})); }
// The one move a step waits for. Paying another way or touching something else only repeats the hint
function lessonMay(code){ const t=stepNow(); if(!t) return false; if(t.want===code) return true; ui.nudge=(ui.nudge||0)+1; snd('no'); hap('light'); render(); return false; }
function lessonMoved(){ const t=stepNow(); replies=[...(t&&t.reply||[])]; G.step++; ui.nudge=0; }
function lessonAfter(){ clearTimeout(lessonT); if(replies.length){ const g=G; lessonT=setTimeout(() => { if(G===g&&!ui.home&&!playing&&replies.length) commit(replies.shift()); },RM?120:480); } else { if(S.cur==='A') ui.lastMe='A'; render(); } }
const lessonWaits=() => !!stepNow()&&!playing&&!replies.length;
function lessonHTML(){ const L=lessonOf(), t=stepNow(); if(!L||!lessonWaits()) return ''; const n=L.steps.length;
  return `<div class="less ${ui.nudge?'again':''}" data-n="${ui.nudge||0}" role="status"><div class="lt"><b>${L.title}</b><i style="--p:${Math.round(100*(G.step+1)/n)}%"></i></div><p>${t.say}</p>${t.want==null?`<button class="btn main" data-act="lnext">${G.step+1<n?'Next':'Done'}</button>`:''}</div>`; }
// Where the hint points: a place in the valley gets an arrow, a part of the page a glow
function lessonAt(){ const t=lessonWaits()?stepNow():null, a=t&&t.at?String(t.at).split(':'):null; if(t&&t.want&&(ui.pre||ui.pay||ui.peek)){ const g=`[data-act=code][data-k="${t.want}"]`; if(document.querySelector(g)) return {q:g}; } if(!a) return {}; const p=S.P.A, k=a[0], n=+a[1];
  if(k==='card'){ const j=p.hand.indexOf(a[1]); return j<0?{}:{w:['hand',j],q:`.card[data-c="${a[1]}"]`}; } if(k==='bed') return {q:v3()&&S.ask&&S.ask.k==='turn'?`.sign[data-b="${n}"]`:`.bed.h${n} .do`,w:ui.sel?['spot',n,p.beds[n].length]:null};
  if(k==='lay'&&S.ask&&S.ask.k==='turn'&&!ui.lay) return {q:'[data-act=layeggs]'};
  if(k==='bird'||k==='lay'){ const q=(p.beds[n]||[])[+a[2]]; return q?{w:['bird',q.i],q:`.bird[data-i="${q.i}"]`}:{}; } if(k==='food'){ const j=S.tray.findIndex(d => d&&d.includes(a[1]||'')); return {w:['food',Math.max(0,j)],q:!a[1]?'.tray':short()?`.tray [data-k="p${j}"]`:`.tray [data-k^="f${a[1]}"]`}; }
  return {wader:{w:['wader',n],q:`.show3 [data-k=d${n}],.show [data-k=d${n}],.show [data-act=shown][data-k="${n}"]`},mist:{q:'[data-k=dd]'},stone:{w:['stone',n],q:'.goal'},hand:{q:'#branch,.hand'},basket:{q:'.basket,.foods'},aim:{q:'.aims,.goal'},turns:{q:'.ttl'},ask:{q:'.yn'},score:{q:'.pls'}}[k]||{}; }
function pointOut(){ document.querySelectorAll('.point').forEach(e => e.classList.remove('point')); const q=lessonAt().q; if(q) document.querySelectorAll(q).forEach(e => e.classList.add('point')); }
const ARROW='<svg viewBox="0 0 34 40" aria-hidden="true"><path d="M17 38L3 20h8V3h12v17h8z" fill="#ffd07a" stroke="#2c1c06" stroke-width="2.500" stroke-linejoin="round"/></svg>';

// ---------- the sheets ----------
const lessonRow=(L,i) => `<button class="btn lrow" data-act="lesson" data-l="${L.id}"><span><b>${i+1}. ${L.title}</b><small>${L.line}</small></span>${prefs.seen['l-'+L.id]?'<em>Done</em>':''}</button>`;
Object.assign(SHEET,{
  learn:() => `<h2>Learn to play</h2><p>Each lesson is a short real game. The words point, and you make every move.</p><div class="stack">${LESSONS.map((L,i) => L.broken?'':lessonRow(L,i)).join('')}</div><div class="stack">${btn('guide','The full guide')}</div>`,
  ldone:s => { const i=LESSONS.findIndex(l => l.id===s.l), nx=LESSONS[i+1]; return `<h2>${nx?'Lesson finished':'You know the valley'}</h2><p>${nx?'Carry on, or start a game of your own.':'That was the last lesson. The guide has the rest whenever you want it.'}</p><div class="stack">${nx&&!nx.broken?lessonRow(nx,i+1):''}${btn('lhome','Start a game','',nx?'':'main')}</div>`; },
  guide:() => { if(G?isShort(G):prefs.short) return `<h2>The short game</h2><nav class="toc" aria-label="Chapters">${SAY.toc.map(t => `<button data-act="gto" data-g="${t.id}">${t.title}</button>`).join('')}</nav><div class="guide">${SAY.guide(G?G.x:prefs.sgoals?E.X.AIMED:0)}</div>`; const g=G||{x:ui.x,n:ui.n}; return `<h2>How to play</h2><nav class="toc" aria-label="Chapters">${GUIDE.toc.map(t => `<button data-act="gto" data-g="${t.id}">${t.title}</button>`).join('')}</nav><div class="guide">${GUIDE.html({x:g.x,n:Math.max(1,g.n)})}</div>`; },
  bird:s => { const c=C[s.c]; return `${s.back?'<button class="tx gback" data-act="gback">‹ Back</button>':''}${big(s.c,s.q)}${prefs.explain?`<div class="guide">${c.short?SAY.card(s.c):GUIDE.card(s.c)}</div>`:''}`; }
});
const sheetTop=() => { const e=$('#lsheet .sheet'); return e?e.scrollTop:0; };
Object.assign(DO,{
  learn:() => openSheet({k:'learn'}), guide:() => openSheet({k:'guide'}), gto:d => { const e=document.getElementById(d.g); if(e) e.scrollIntoView({behavior:RM?'auto':'smooth',block:'start'}); },
  gcard:d => { if(!C[d.c]) return; const from=ui.sheet; if(from) from.top=sheetTop(); openSheet({k:'bird',c:d.c,back:from}); }, gback:() => { const b=ui.sheet&&ui.sheet.back; if(!b) return closeSheet(); openSheet(b); const e=$('#lsheet .sheet'); if(e) e.scrollTop=b.top||0; },
  hear:d => { try{ SX.unlock(); }catch(_){} sing(d.c); }, lesson:d => { closeSheet(); startLesson(d.l); }, lagain:() => { const l=G.lesson; closeSheet(); startLesson(l); }, lhome:() => { closeSheet(); goHome(); },
  lnext:() => { const L=lessonOf(); if(!L||!lessonWaits()||stepNow().want!=null) return; G.step++; ui.nudge=0; snd('tap'); if(G.step>=L.steps.length){ prefs.seen['l-'+L.id]=1; savePrefs(); openSheet({k:'ldone',l:L.id}); } render(); },
  more:() => { ui.more=!ui.more; render(); }
});
