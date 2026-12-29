// ===== LINK: one game on several devices: seats, messages, joining by code, a device as the table, alerts, rematches =====
// Seats: the host gives them out. A guest asks (H, with the seat it would like), the host answers (K). `roster` holds who has one;
// a seat without an entry and without a computer player is open. K with nonce 000 only says the name kept for an open seat.
// Computer players: the host's device plays them; if it stays silent another device does (the same move, since they think in counted steps).
const SITE='https://jeremyeic.github.io/dawnsong/', HOST='---', NAMED='000', quiet=() => Date.now()<ui.quietUntil, lastOf=st => st[st.length-1];
const isOpen=(g,s) => g.role!=='local'&&!(g.bots&&s in g.bots)&&!(g.roster&&g.roster[s]), openSeats=g => P.seatsN(g.n).filter(s => isOpen(g,s)), botName=s => P.cleanName(BN[(E.SEATS.indexOf(s)+6)%7]);
const looking4=g => !!(g&&g.role==='join'&&!g.mySeat&&!g.awaitSeat&&!g.table);      // knows a code, but not yet who it is
function alertId(){ let id=LS.get('alertId',null); if(!/^[0-9a-z]{8}$/.test(id||'')){ id=[...crypto.getRandomValues(new Uint8Array(8))].map(x => (x%36).toString(36)).join(''); LS.set('alertId',id); } return id; }
const myAlert=() => prefs.alerts?alertId():null; if(NEAR.alertsDefault()&&prefs.alerts==null) prefs.alerts=true; NEAR.alertTopic=() => prefs.alerts?ALERT.topic(alertId()):'';
function makeGame(o){ const g=Object.assign({gid:P.newGid(),created:Date.now(),updated:Date.now(),n:2,x:0,names:{},bots:{},moves:[],role:'local',hostSeat:null,mySeat:null,oneSeat:null,hadX:false,roster:{},exp:{},net:{internet:false,sound:false}},o); P.seatsN(g.n).forEach((s,i) => { g.names[s]=g.names[s]||(s in g.bots?botName(s):'Player '+(i+1)); }); if(o.known==null) g.known=g.role!=='join'; return g; }
function summarize(g,s){ if(!g.known){ g.sum='Looking for the game'; return; } try{ s=s||lastOf(P.replay(g)); }catch(_){ return; } g.done=!!s.over; g.sum=isShort(s)&&!s.over?sumS(s):s.over?`Finished. ${s.over.win.map(w => g.names[w]).join(' and ')} won`:`${SEASON[s.season]}, ${s.phase==='setup'?'getting ready':sN(s.P[s.on].left,'turn')+' left'}`; }

// ---------- what this device says ----------
const inviteLines=g => [P.msgN(g),...P.msgC(g),...(g.named?openSeats(g).map(s => P.msgK(g,s,NAMED,g.names[s])):[]),...Object.keys(g.roster).filter(s => /^[0-9a-z]{3}$/.test(g.roster[s].nonce)).map(s => P.msgK(g,s,g.roster[s].nonce,g.names[s]))];
function alertLine(g,force){ g=g||G; if(!g||!g.mySeat||g.role==='local') return null; const w=myAlert()||'-'; if(!force&&(g.sentA===w||w==='-'&&!g.sentA)) return null; g.sentA=w; return P.msgA(g,g.mySeat,myAlert()); }
function checksOf(g){ let st=P.fresh(g); return g.moves.map(c => P.check(lastOf(st=P.step(st,c)))); }
function fullSync(from=0){ if(!G.hostSeat||!G.known) return []; const ch=checksOf(G), l=inviteLines(G); if(G.awaitSeat) l.push(P.msgH(G,G.joinName,G.wish)); for(let i=from;i<G.moves.length;i++) l.push(P.msgM(G,i,ch[i])); if(G.oneSeat) l.push(P.msgX(G,G.oneSeat)); else if(G.hadX) l.push(P.msgY(G,G.mySeat||G.hostSeat)); if(G.mySeat&&(prefs.alerts||G.sentA)) l.push(alertLine(G,true)); return l; }
const asG=(g,f) => { const was=G; G=g; try{ return f(); }finally{ G=was; } };
function chirp(l){ const out=[]; let c=''; for(const x of l){ if(c&&c.length+1+x.length>120){ out.push(c); c=''; } c=c?c+'\n'+x:x; } if(c) out.push(c); out.forEach(x => SND.send(x)); }
function tellG(g,l){ l=l.filter(Boolean); if(!l.length) return; if(g.net.internet) NET.publish(g.gid,l); if(g.net.sound&&g===G&&SND.started) chirp(l); }
const sendAll=l => tellG(G,l);
function sendMove(before){ G.mineAt=G.moves.length-1; if(!isNet()) return; sendAll([alertLine(),P.msgM(G,G.moves.length-1,P.check(S))]); turnAlert(before,S); }
function alertUrl(s){ return (NEAR.on?SITE:location.origin+location.pathname)+'?'+new URLSearchParams(P.setOf(G.x)==='a'?{g:G.gid,s,h:G.hostSeat||'A',n:G.n,x:G.x}:{g:G.gid,j:G.gid,s,h:G.hostSeat||'A',c:G.n,v:P.setOf(G.x),x:P.X1(G.x)}); }      // the app and the relay know the game by g. With a newer card set the number of players is called c, not n: an older copy then can't open it by g, looks it up by its code (j) and says it needs an update
function turnAlert(b,N){ if(!G.net.internet||G.oneSeat) return; const ids=G.alertIds||{}, to=(N.over?people():N.cur!==b.cur&&!bot(N.cur)?[N.cur]:[]).filter(s => s!==G.mySeat&&ids[s]&&!NET.here(s)); if(!to.length) return;
  const t=N.over?`${N.over.win.map(w => G.names[w]).join(' and ')} won, ${Math.max(...E.seatsOf(N).map(w => E.score(N,w).total))} points.`:N.phase==='setup'?'Choose the birds you start with.':N.fx.map(f => said(f,N)).filter(Boolean).slice(-2).join('. ')||`${G.names[b.cur]||'Someone'} has played.`; for(const s of to) ALERT.push(ids[s],N.over?'Dawnsong: the last song':'Dawnsong: your turn',t.replace(/&[^;]+;/g,"'"),alertUrl(s)); }

// ---------- what it hears ----------
function learn(g,m){ if(g.known) return false; if(m.newer){ g.newer=true; return false; } Object.assign(g,{n:m.n,x:m.x,hostSeat:m.hostSeat,known:true,names:{},bots:{},roster:{[m.hostSeat]:{nonce:HOST}}}); delete g.newer; P.seatsN(m.n).forEach((s,i) => { g.names[s]='Player '+(i+1); }); g.names[m.hostSeat]=m.name; SYNC.reset(g); return true; }
function onText(text,via,time){
  if(SYNC.line(text)) return; const m=P.parse(text); if(!m) return; let g=games[m.gid]; if(ui.quietUntil>Date.now()) ui.quietUntil=Math.min(ui.quietCap,Math.max(ui.quietUntil,Date.now()+1500));
  if(!g){ if(m.type!=='N') return;
    if(ui.joining&&via==='sound'){ g=games[m.gid]=makeGame({gid:m.gid,role:'join',net:{internet:false,sound:true}}); learn(g,m); ui.joining=ui.sheet=null; if(g.known) askSeat(g); openGame(m.gid); return; }
    if(G&&isNet()&&!ui.home&&!m.newer&&!(G.inv||[]).includes(m.gid)){ ui.invite=Object.assign({},m,{via}); if(isTable()&&S.over&&!quiet()) DO.invjoin(); else renderLayer(); } return; }
  if(!g.known&&m.type!=='N'){ if(m.type!=='R') (g.held=g.held||[]).push([text,via,time]); return; }
  const cur=g===G&&!ui.home; let ch=false, rw=false;
  if(m.type==='N'){ if(learn(g,m)){ ch=true; rw=cur; } else if(g.newer){ if(cur) renderLayer(); return; } }
  else if(m.type==='C'){ if(g.role!=='host'&&JSON.stringify(g.bots)!==JSON.stringify(m.bots)){ g.bots=m.bots; for(const s in m.bots) g.names[s]=botName(s); ch=true; } }
  else if(m.type==='H'){ if(g.role!=='host') return; let s=P.seatsN(g.n).find(t => (g.roster[t]||{}).nonce===m.nonce); const first=!s; if(first) s=m.seat&&isOpen(g,m.seat)?m.seat:openSeats(g)[0];
    if(s&&first){ g.roster[s]={nonce:m.nonce}; g.names[s]=m.name; ch=true; if(cur&&!quiet()){ const k=openSeats(g).length; snd('join'); toast(`${esc(m.name)} is here`,k?`${sN(k,'seat')} still open.`:'Everybody is here.'); } }
    if(first||via!=='internet'||!time||Date.now()/1000-time<120) tellG(g,[s?P.msgK(g,s,m.nonce,m.name):P.msgK(g,null,m.nonce,'')]); }
  else if(m.type==='K'){ if(m.nonce===NAMED){ g.named=true; if(m.seat&&isOpen(g,m.seat)&&g.names[m.seat]!==m.name){ g.names[m.seat]=m.name; ch=true; } }
    else { if(m.seat){ for(const t of Object.keys(g.roster)) if(t!==m.seat&&g.roster[t].nonce===m.nonce) delete g.roster[t]; if((g.roster[m.seat]||{}).nonce!==m.nonce&&(g.roster[m.seat]||{}).nonce!==HOST){ g.roster[m.seat]={nonce:m.nonce}; ch=true; } if(m.seat!==g.mySeat&&g.names[m.seat]!==m.name){ g.names[m.seat]=m.name; ch=true; } }
      if(g.awaitSeat&&m.nonce===g.nonce){ g.awaitSeat=false; ch=true; if(m.seat){ g.mySeat=m.seat; g.names[m.seat]=g.joinName||m.name; tellG(g,[alertLine(g)]); if(cur){ snd('join'); toast('You’re in',`${sN(g.n,'player')}, and you are ${esc(g.names[m.seat])}.`); } } else { delete games[g.gid]; if(cur) goHome(); else LS.set('games',games); toast('That game is full','Every seat is taken. You can still open it as the table.'); return; } } } }
  else if(m.type==='M'){ const r=SYNC.move(g,m,via); if(r&&r.disagree!==undefined) toast('The devices disagree','Tap Resend everything on either one.'); else if(r){ ch=true; rw=r.rewrite; if(cur&&(r.mine||r.crossed)&&lastOf(g.moves)!=='u') toast(r.crossed?'Take-back cancelled':'Already played',r.crossed?'It crossed with the next move, so that move stands.':'That had just been played on another device.'); } }
  else if(m.type==='X'){ if(g.oneSeat!==m.seat){ g.oneSeat=m.seat; g.hadX=true; ch=true; if(cur&&!quiet()&&g.mySeat&&g.mySeat!==m.seat) toast(`${esc(g.names[m.seat])} plays every seat now`,'You’ll see each move here.'); } }
  else if(m.type==='Y'){ if(g.oneSeat){ g.oneSeat=null; ch=true; } } else if(m.type==='A'){ if(m.seat!==g.mySeat){ (g.alertIds=g.alertIds||{})[m.seat]=m.id; ch=true; } } else if(m.type==='R') return handleR(g,m,via,time);
  if(looking4(g)&&LOOK[g.gid]&&LOOK[g.gid].read){ const K=LOOK[g.gid]; clearTimeout(K.t); K.t=setTimeout(() => decide(g),250); }
  if(ch){ if(m.type!=='M') NEAR.relabel(); if(cur) syncCurrent(rw); else { summarize(g); LS.set('games',games); } }
  if(g.held&&g.known){ const h=g.held; delete g.held; h.forEach(x => onText(...x)); }
}
function handleR(g,m,via,time){ if(via==='internet'&&time&&Date.now()/1000-time>120||!g.hostSeat||!g.mySeat&&!g.table) return; const send=l => { if(g.net.internet) NET.publish(g.gid,l); if(via==='sound'&&g===G&&SND.started) chirp(l); }; if(m.n<g.moves.length||!m.n) send(asG(g,() => fullSync(m.n))); else if(m.n>g.moves.length&&Date.now()-(g.lastR||0)>30000){ g.lastR=Date.now(); send([P.msgR(g)]); } }
function syncCurrent(rw){ let st=rw?P.fresh(G):stack; const news=[]; for(let i=rw?0:applied;i<G.moves.length;i++){ try{ st=P.step(st,G.moves[i]); }catch(_){ G.moves.length=i; toast('A move didn’t fit','Tap Resend everything on another device.'); break; } news.push(lastOf(st)); }
  applied=G.moves.length; stack=st; if(rw||news.length>8||quiet()&&news.length) jump(); else if(news.length){ S=lastOf(st); clearPick(); Q.push(...news); saveStore(); hap('medium'); pump(); } else { saveStore(); if(!playing){ render(); after(); } } }

// ---------- joining: read the game first, then take a seat, or ask who this is ----------
const LOOK={};
async function startLook(g){ const K=LOOK[g.gid]={}; renderLayer(); const h=await NET.history(g.gid); if(LOOK[g.gid]!==K||!looking4(g)) return; if(h) h.forEach(r => r.lines.forEach(t => onText(t,'internet',r.time))); else await new Promise(r => setTimeout(r,3000)); if(LOOK[g.gid]===K){ K.read=true; decide(g); } }
function decide(g){ const K=LOOK[g.gid]; if(!K||!K.read||!looking4(g)) return; if(g.known){ if(!g.named&&!g.hadX&&openSeats(g).length&&!P.seatsN(g.n).some(s => !isOpen(g,s)&&!(s in g.bots)&&g.names[s]===myName)){ askSeat(g); if(g===G) renderLayer(); } else if(g===G){ ui.sheet={k:'seat'}; render(); } return; } if(!K.none){ K.none=true; NET.publish(g.gid,[P.msgR(g)]); } if(g===G) renderLayer(); }
function askSeat(g,wish){ delete LOOK[g.gid]; let c=g.nonce; while(!c||c===NAMED) c=P.rand3(); Object.assign(g,{awaitSeat:true,nonce:c,joinName:P.cleanName(myName)||'Guest',wish:wish||null}); tellG(g,[P.msgH(g,g.joinName,g.wish)]); LS.set('games',games); }
function resumeSeat(s){ const g=G; if(!g) return; delete LOOK[g.gid]; ui.sheet=null; if(isOpen(g,s)){ askSeat(g,s); openGame(g.gid); return; } Object.assign(g,{role:s===g.hostSeat?'host':'join',mySeat:s}); openGame(g.gid); toast(`Welcome back, ${esc(g.names[s])}`); }
function joinCode(c,near){ const had=games[c], t=ui.asTable; if(near) NEAR.mark(c); if(!had) games[c]=makeGame({gid:c,role:'join',net:{internet:true,sound:false},...(t?{table:true}:{})}); else if(had.role!=='local') had.net.internet=true; openGame(c); if(had&&t&&!had.table) toast('You already have a seat here','So this device can’t be the table.'); }
const joinBox=(t,p,x='') => `<div class="scrim mid"><div class="sheet"><h2>${t}</h2><p>${p}</p>${x}<div class="stack">${btn('joincancel','Cancel')}</div></div></div>`;
function joinHTML(){ if(!G||ui.home||G.role!=='join'||G.known&&(G.mySeat||G.table)||ui.sheet) return ''; const K=LOOK[G.gid], near=NEAR.has(G.gid), st=`<p id="netst">${netLine()}</p>`;
  if(G.newer) return joinBox('Update needed','This game uses birds this copy doesn’t know. Close Dawnsong and open it again to update it.'); if(G.awaitSeat) return joinBox('Taking a seat…',`Waiting for ${nm(G.hostSeat)}’s device to answer. It has to be open.`,st);
  return K&&!K.none?joinBox(`Looking for ${G.gid}…`,'Reading the game so far.'):joinBox(`Waiting for ${G.gid}`,near?'Keep the game open on the other device, close by.':'Check the code, and keep the game open on the other device.',st); }

// ---------- hosting ----------
const readName=() => { const e=$('#myname'); if(e){ myName=P.cleanName(e.value); LS.set('name',myName); clearTimeout(nameT); nameT=setTimeout(tellName,700); } };
// Pocket Table's one name for every game (games-ios/docs/LAYOUT.md section 6): window.__appPlayer.name, when it has one, is this device's own name here
// too, cleaned as the name box cleans it (P.cleanName) and saved as it saves it; 'appplayer' says it changed, and the box follows unless it is being
// typed in. Names in games already started stay. A name typed in the box goes to the app once the typing stops; a saved name goes once at start
// while the app has none. The website has no __appPlayer: nothing changes there.
let toldName='', nameT=0; const toApp=m => { try{ const a=window.webkit&&window.webkit.messageHandlers&&window.webkit.messageHandlers.app; if(a) a.postMessage(m); }catch(_){} };
function tellName(){ clearTimeout(nameT); if(myName&&myName!==toldName&&window.__appPlayer){ toldName=myName; toApp({op:'name',name:myName}); } }
function appName(){ const raw=String((window.__appPlayer||{}).name||'').trim(), n=P.cleanName(raw), e=$('#myname'); if(!raw) return false;
  if(!n){ toldName=myName; return true; }      // the app has a name, but none of its letters fit the box: the name here stays, and isn't sent over the app's
  toldName=n; if(e&&document.activeElement===e) return true;
  if(n!==myName){ myName=n; LS.set('name',n); } if(e) e.value=n; return true; }
if(!appName()) tellName(); addEventListener('appplayer',appName);
function startGame(){ readName(); const via=ui.via, here=via==='here', kinds=here?prefs.seats:prefs.nseats, sg=prefs.short, n=Math.min(sg?5:7,here&&!sg?ui.n:Math.max(2,via==='sound'?2:ui.n)), names={}, bots={}; for(let i=1;i<n;i++){ const s=E.SEATS[i], k=kinds[i]||(here?'1':'p'); if(k!=='p') bots[s]=+k; }
  names.A=myName||(here?Object.keys(bots).length===n-1?'You':'Player 1':'Host');
  const g=makeGame({n,x:sg?E.X.SHORT|(prefs.sgoals?E.X.AIMED:0):ui.x|E.X.MORE,names,bots,...(here?{}:{role:'host',hostSeat:'A',mySeat:'A',roster:{A:{nonce:HOST}},net:{internet:via!=='sound',sound:via==='sound'}})}); if(via==='nearby') NEAR.mark(g.gid,true); games[g.gid]=g; openGame(g.gid); if(!here){ sendAll([...inviteLines(g),alertLine(g)]); openSheet({k:'link'}); } }
function rematch(){ if(!G||isTable()||isNet()&&!G.mySeat) return; if(isNet()&&ui.invite&&!games[ui.invite.gid]) return DO.invjoin(); const old=G, net=isNet(), s=old.mySeat;
  const g=makeGame({n:old.n,x:old.x&E.X.SHORT?old.x:old.x|E.X.MORE,names:{...old.names},bots:{...old.bots},net:{...old.net},...(net?{role:'host',hostSeat:s,mySeat:s,named:true,roster:{[s]:{nonce:HOST}}}:{})}); games[g.gid]=g; old.inv=(old.inv||[]).concat(g.gid); if(NEAR.has(old.gid)) NEAR.mark(g.gid,true); if(net&&old.net.internet) NET.publish(old.gid,[P.msgN(g)]); openGame(g.gid); if(net) sendAll(inviteLines(g));
  if(net&&old.net.internet) SYNC.rematch(old.gid,g.gid,line => { const m=P.parse(line); if(!m||m.type!=='N'||Object.keys(g.roster).length>1) return; delete games[g.gid]; ui.invite=Object.assign(m,{via:'internet',from:old.gid,wish:s,near:NEAR.has(old.gid)}); DO.invjoin(); toast('Same rematch',`${esc(m.name)} had just started it too.`); }); }
async function soundOn(){ SX.hold(true); const ok=await SND.start(); if(!ok){ SX.hold(false); toast('Sound didn’t start',esc(SND.err||'The microphone isn’t available.')); } return ok; }
const browse=() => { ui.nearBox=true; NEAR.browse(() => { const e=$('#nearlist'); if(e) e.innerHTML=nearListHTML(); }); }, nearListHTML=() => NEAR.rooms.length?NEAR.rooms.map(r => `<div class="gl"><div><b>${esc(r.label||'A game')}</b><small>code ${esc(r.gid)}</small></div>${btn('nearjoin','Join','','',`data-g="${esc(r.gid)}"`)}</div>`).join(''):'<p class="sub">Looking for games nearby…</p>';

// ---------- the connection, on screen ----------
const netLine=() => !G||!G.net.internet?'Off':NEAR.has(G.gid)?NEAR.line():({online:'Connected',connecting:'Connecting…',off:'Off'}[NET.status]||'Reconnecting…')+(NET.pending?`, ${NET.pending} waiting to send`:'')+(NET.lastErr?', '+esc(NET.lastErr):'');
function linkDot(){ if(!isNet()) return ''; const st=NEAR.has(G.gid)?NEAR.status:G.net.internet?NET.status:'off', ok=st==='online'||G.net.sound&&SND.started; return `<button class="ib dot ${ok?'on':'warn'}" data-act="link" aria-label="Connection: ${ok?'connected':'not connected'}"><i></i></button>`; }
const netBar=() => isNet()?SYNC.banner((t,a,l) => `<div class="nbar"><span>${t}</span>${l?`<button class="btn" ${a}>${l}</button>`:''}</div>`):'';
const sw=(on,act,l,x='') => `<button class="swt ${on?'on':''}" data-act="${act}" ${x} role="switch" aria-checked="${!!on}" aria-label="${l}"></button>`;
function alertsHTML(){ const s=sw(prefs.alerts,'talert','Turn alerts'); if(NEAR.on) return `<div class="set"><span>Turn alerts<small>A notification when it’s your turn</small></span>${s}</div>${prefs.alerts?`<div class="box">${NEAR.alertsBox()}</div>`:''}`; return `<div class="set"><span>Turn alerts<small>A push from the free ntfy app when it’s your turn</small></span>${s}</div>${prefs.alerts?`<div class="box">In the ntfy app, subscribe to <b class="code">${ALERT.topic(alertId())}</b><div class="stack two">${btn('acopy','Copy')}${btn('atest','Test')}</div></div>`:''}`; }
const seatRow=s => { const g=G, op=isOpen(g,s); return `<div class="who sm" style="--h:${HUE[s]}"><b>${op&&!g.named?'Open seat':nm(s)}</b><small>${bot(s)?'Computer, '+lv(g.bots[s])[0].toLowerCase():s===g.mySeat?'This device':op?'Not here yet':NET.here(s)?'Looking at the game':s===g.hostSeat?'Host':'Has a seat'}</small></div>`; };
Object.assign(SHEET,{
  link:() => { if(!isNet()) return SHEET.upgrade(); const near=NEAR.has(G.gid), op=openSeats(G); return `<h2>${op.length?'Invite the others':'Connection'}</h2><div class="codebox"><small>Game code</small><b class="code big">${G.gid}</b>${G.net.internet&&!near?btn('share','Share a link'):''}</div>${op.length?`<p>On the other device, open Dawnsong and ${near?'choose <b>Nearby</b> under Join a game':G.net.internet?'type this code under <b>Join a game</b>':'choose <b>Listen</b> under Join a game'}. You can start choosing your birds already.</p>`:''}${seats().map(seatRow).join('')}
    ${op.length&&G.role==='host'?`<div class="stack">${btn('fill',op.length>1?'Give the open seats to the computer':'Give the open seat to the computer')}</div>`:''}<div class="set"><span>${near?'Nearby':'Internet'}<small id="netst">${netLine()}</small></span>${near?'':sw(G.net.internet,'tnet','Internet')}</div>${SYNC.modeRow()}${isTable()?'':alertsHTML()}${SND.available()&&!isTable()&&G.n===2?`<div class="set"><span>Sound<small>Chirps between devices held close</small></span>${sw(G.net.sound,'tsnd','Sound')}</div>`:''}<div class="set"><span>Game check<small>Move ${G.moves.length}. Every device should show the same.</small></span><b class="code" id="shash">${P.stateHash(S)}</b></div><div class="stack">${btn('resend','Resend everything')}</div>`; },
  upgrade:() => { const L=people(), s=L.includes(ui.upSeat)?ui.upSeat:L[0], via=ui.upVia||(NEAR.on?'nearby':'internet'), v=(k,t) => `<button data-act="upvia" data-v="${k}" class="${via===k?'on':''}">${t}</button>`; return `<h2>Play on several devices</h2><p>The others catch up on every move so far, and each takes a seat.</p><h3>Who is holding this one?</h3><div class="seg wrap">${L.map(w => `<button data-act="upseat" data-s="${w}" class="${s===w?'on':''}">${nm(w)}</button>`).join('')}</div>${NEAR.on?`<h3>Connect</h3><div class="seg">${v('nearby','Nearby')}${v('internet','Online')}</div>`:''}<div class="stack">${btn('upgo','Get a code','','main')}</div>`; },
  seat:() => { const op=openSeats(G), L=P.seatsN(G.n).filter(s => !(s in G.bots)), mine=L.filter(s => !op.includes(s)); return `<h2>Found ${G.gid}</h2><p>${sN(G.moves.length,'move')} so far. Who are you?</p><div class="stack">${op.map((s,i) => btn('seatpick',G.named?nm(s):'Someone new',G.named?'This seat is waiting':'Take an open seat',i?'':'main',`data-s="${s}"`)).slice(0,G.named?9:1).join('')}${mine.map(s => btn('seatpick',nm(s),s===G.hostSeat?'The host, on this device now':'Carry on, on this device','',`data-s="${s}"`)).join('')}${btn('joincancel','Cancel')}</div>`; },
  listen:() => `<h2>Listening…</h2><p>On the other device choose <b>By sound</b> and start the game. Hold them close.</p><div class="meter"><i id="lvl"></i></div><div class="stack">${btn('joinsndcancel','Cancel')}</div>`,
  confirm:s => `<h2>${s.title}</h2><p>${s.text}</p><div class="stack two">${btn('close','Cancel')}${btn('confirmok',s.ok,'','main')}</div>`,
  names:() => `<h2>Names</h2>${people().map(s => `<div class="who" style="--h:${HUE[s]}"><input data-name="${s}" maxlength="8" value="${nm(s)}" aria-label="Name"></div>`).join('')}<div class="stack">${btn('rename','Save','','main')}</div>`,
  log:() => { let st=P.fresh(G); const out=[]; for(const c of G.moves){ st=P.step(st,c); const N=lastOf(st); for(const f of N.fx){ const t=f.k==='undo'?`${nm(f.w)} ${vb(f.w,'take')} a step back`:said(f,N); if(t) out.push([f,t]); } } return `<h2>What happened</h2>${out.slice(-160).reverse().map(([f,t]) => `<div class="lg ${f.k}" ${f.w?`style="--h:${HUE[f.w]}"`:''}>${t}</div>`).join('')||'<p>Nothing yet.</p>'}`; }
});
const inviteHTML=() => ui.invite&&!ui.home?`<div class="toast inv"><b>${esc(ui.invite.name)} started a new game</b>${sN(ui.invite.n,'player')}, same company.<div class="stack two">${btn('invno','Not now')}${btn('invjoin','Join','','main')}</div></div>`:'';
const ask=(title,text,ok,f) => { ui.pending=f; openSheet({k:'confirm',title,text,ok}); };
Object.assign(DO,{
  link:() => openSheet({k:'link'}),log:() => openSheet({k:'log'}),names:() => openSheet({k:'names'}),confirmok:() => { const f=ui.pending; ui.pending=null; closeSheet(); if(f) f(); },rematch,askagain:() => ask('Start a new game?','The same players and expansions. This one stays in your list.','Start',rematch),
  via:d => { readName(); ui.via=prefs.via=d.v; if(d.v!=='here') ui.n=Math.max(2,d.v==='sound'?2:ui.n); savePrefs(); snd('tap'); render(); },apphome:() => NEAR.home(),
  joingo:() => { readName(); const c=($('#jcode').value||'').trim().toLowerCase(); if(!/^[0-9a-z]{5}$/.test(c)){ snd('no'); toast('Check the code','It’s 5 letters or numbers.'); return; } ui.jcode=''; joinCode(c); },joinnear:() => { readName(); if(ui.nearBox){ ui.nearBox=false; NEAR.browse(null); } else browse(); render(); },nearjoin:d => { readName(); if(/^[0-9a-z]{5}$/.test(d.g)) joinCode(d.g,true); },astable:() => { readName(); ui.asTable=!ui.asTable; snd('tap'); if(NEAR.on&&ui.asTable&&!ui.nearBox) browse(); render(); },
  joinsnd:() => { readName(); soundOn().then(ok => { if(ok){ ui.joining=true; openSheet({k:'listen'}); } }); },joinsndcancel:() => { ui.joining=null; SND.stop(); SX.hold(false); closeSheet(); },
  joincancel:() => { const g=G; if(g&&!g.mySeat){ delete games[g.gid]; delete LOOK[g.gid]; } goHome(); },seatpick:d => resumeSeat(d.s),
  share:() => { const url=(NEAR.on?SITE:location.origin+location.pathname)+'?j='+G.gid; if(navigator.share) navigator.share({title:'Dawnsong',text:`Join my game of Dawnsong. Code ${G.gid}`,url}).catch(NOP); else (navigator.clipboard?navigator.clipboard.writeText(url):Promise.reject()).then(() => toast('Link copied'),() => toast(esc(url))); },
  fill:() => { openSeats(G).forEach(s => { G.bots[s]=+(prefs.lvl||1); G.names[s]=botName(s); }); sendAll(P.msgC(G)); saveStore(); render(); after(); },
  talert:() => { prefs.alerts=!prefs.alerts; savePrefs(); NEAR.alertsChanged(); if(isNet()){ sendAll([alertLine()]); saveStore(); } renderLayer(); },acopy:() => { const t=ALERT.topic(alertId()); (navigator.clipboard?navigator.clipboard.writeText(t):Promise.reject()).then(() => toast('Copied'),() => toast(esc(t))); },atest:() => ALERT.push(alertId(),'Dawnsong: test','Turn alerts work.',location.origin+location.pathname).then(ok => toast(ok?'Test sent':'Couldn’t send it')),
  tnet:() => { if(!isNet()||NEAR.has(G.gid)) return; G.net.internet=!G.net.internet; if(G.net.internet){ NET.connect(G.gid); NET.publish(G.gid,[...fullSync(),P.msgR(G)]); } else NET.disconnect(); saveStore(); render(); },tsnd:() => { if(G.net.sound){ G.net.sound=false; SND.stop(); SX.hold(false); saveStore(); render(); } else soundOn().then(ok => { if(ok&&G){ G.net.sound=true; saveStore(); render(); } }); },
  resend:() => { if(G.net.internet) SYNC.force(G); if(G.net.sound&&SND.started) chirp(fullSync()); toast('Sent again'); },
  onedev:() => { G.oneSeat=G.mySeat; G.hadX=true; sendAll([P.msgX(G,G.mySeat)]); saveStore(); closeSheet(); render(); after(); },manydev:() => { G.oneSeat=null; sendAll([P.msgY(G,G.mySeat)]); saveStore(); closeSheet(); render(); after(); },
  rename:() => { document.querySelectorAll('[data-name]').forEach(e => { G.names[e.dataset.name]=P.cleanName(e.value)||G.names[e.dataset.name]; }); saveStore(); closeSheet(); render(); },upseat:d => { ui.upSeat=d.s; renderLayer(); },upvia:d => { ui.upVia=d.v; renderLayer(); },
  upgo:() => { const L=people(), s=L.includes(ui.upSeat)?ui.upSeat:L[0], near=(ui.upVia||(NEAR.on?'nearby':''))==='nearby'; Object.assign(G,{role:'host',hostSeat:s,mySeat:s,oneSeat:null,named:true,roster:{[s]:{nonce:HOST}},net:{internet:true,sound:false}}); if(near) NEAR.mark(G.gid,true); NET.connect(G.gid); sendAll(fullSync()); saveStore(); render(); openSheet({k:'link'}); },
  invno:() => { G.inv=(G.inv||[]).concat(ui.invite.gid); ui.invite=null; saveStore(); renderLayer(); },
  invjoin:() => { const m=ui.invite, old=games[m&&m.from]||G; ui.invite=null; if(!m) return; if(m.near||old&&NEAR.has(old.gid)) NEAR.mark(m.gid); if(!games[m.gid]){ const g=games[m.gid]=makeGame({gid:m.gid,role:'join',net:{...old.net},...(old.table?{table:true}:{})}); learn(g,m); if(!g.table) askSeat(g,m.wish||old.mySeat); } openGame(m.gid); }
});

if(ui.w3) listenValley();
// ---------- hooks for the shared blocks ----------
NET.onText=onText; SND.onText=onText;
SYNC.setup({games:() => games,cur:() => ui.home?null:G,start:g => P.fresh(g),step:(st,c) => P.step(st,c),hash:st => P.stateHash(lastOf(st)),undo:c => c==='u',moves:(g,from) => { const ch=checksOf(g); return g.moves.slice(from).map((_,k) => P.msgM(g,from+k,ch[from+k])); },full:g => asG(g,() => fullSync()),ask:g => P.msgR({gid:g.gid,moves:[]}),
  connect:g => { ui.quietUntil=Date.now()+4000; ui.quietCap=Date.now()+6000; NET.connect(g.gid); NEAR.relabel(); NET.publish(g.gid,[alertLine(g),g.awaitSeat?P.msgH(g,g.joinName,g.wish):null,P.msgR(g)].filter(Boolean)); },renew:g => { g.sentA=null; },busy:() => quiet(),save:() => saveStore(),refresh:() => { if(!ui.home&&S&&!playing) render(); },toast});
NEAR.describe=gid => { const g=games[gid]; if(!g||!g.hostSeat) return ''; const k=openSeats(g).length; return `${g.names[g.hostSeat]}’s game, ${g.n} players`+(k?`, ${k} open`:''); };
const live2=() => { if(V&&!ui.home) put('top',topHTML()); const n=$('#netst'); if(n) n.innerHTML=netLine(); }; NET.onStatus=live2; SND.onStatus=live2; SND.onLevel=v => { const e=$('#lvl'); if(e) e.style.width=Math.min(100,Math.round(v*500))+'%'; };
NET.me=() => (G&&G.gid===NET.gid&&G.net.internet&&!G.oneSeat&&G.mySeat)||'';

// ---------- start ----------
document.addEventListener('input',e => { if(e.target.id==='myname') readName(); if(e.target.id==='jcode') ui.jcode=e.target.value; });
document.addEventListener('keydown',e => { if(e.key==='Enter'&&e.target.id==='jcode') DO.joingo(); if(e.key==='Escape'&&!ui.home){ if(ui.sheet&&ui.sheet.k!=='seat'||ui.over) closeSheet(); else if(ui.pre) backOff(); else if(ui.sel||ui.pay||ui.peek) DO.unsel(); } });
// Pocket Table opens a game from its list of games in progress, as its Open button in Your games does, from whatever is showing
window.__openSaved=id => { const g=games[id]; if(!g||g.lesson) return false; ui.sheet=null; ui.over=false; ui.invite=null;
  if(G&&G.gid===id&&!ui.home){ render(); return true; }
  if(!ui.home) goHome(); openGame(id); return true; };
// Pocket Table deletes a game from its list of games in progress, as Delete in Your games does (the app has asked): the open
// game goes home first, as a player would; anything else on the screen stays. Then the new list goes to the app at once.
window.__deleteSaved=id => { const g=games[id]; if(!g||g.lesson||!Object.prototype.hasOwnProperty.call(games,id)) return false;
  if(G&&G.gid===id&&!ui.home) goHome();
  if(ui.sheet&&ui.sheet.del===id){ ui.pending=null; closeSheet(); }      // its own "Delete this game?" is answered
  delGame(id); tellNow(); return true; };
window.__DS={get S(){ return S; },get V(){ return V; },get G(){ return G; },get games(){ return games; },get stack(){ return stack; },get playing(){ return playing; },ui,prefs,act,canAct,sees,tableMay,openGame,goHome,legal:legalNow,onText,NET,NEAR,SND,SYNC,P,E,DO,artOf}; window.NET=NET; window.NEAR=NEAR;
{ const q=new URLSearchParams(location.search), j=(q.get('j')||'').toLowerCase(), v=q.get('v')||'', set=v.length===1&&P.SETS.includes(v), g=q.get('g')||'', s=q.get('s')||'', h=q.get('h')||'', n=+q.get(set?'c':'n'), x=set?P.bigX(v,parseInt(q.get('x'),16)||0):+q.get('x'); if(g||j) try{ history.replaceState(null,'',location.pathname); }catch(_){}
  if(/^[0-9a-z]{5}$/.test(g)&&/^[A-G]$/.test(s)&&/^[A-G]$/.test(h)&&n>1&&n<=E.maxSeats(x)){ if(!games[g]) games[g]=makeGame({gid:g,n,x,role:s===h?'host':'join',hostSeat:h,mySeat:s,known:true,roster:{[h]:{nonce:HOST},[s]:{nonce:HOST}},net:{internet:true,sound:false}}); else if(games[g].role!=='local') games[g].net.internet=true; openGame(g); }
  else if(/^[0-9a-z]{5}$/.test(j)){ if(games[j]) openGame(j); else { ui.jcode=j; render(); if(myName) joinCode(j); else { const e=$('#jcode'); if(e) e.scrollIntoView({block:'center'}); toast('You’re invited','Type your name, then tap Join.'); } } }
  else if(q.has('open')){ const o=q.get('open')||''; if(games[o]&&!games[o].lesson) openGame(o); else { SX.music('home'); render(); } }      // the app's list of games in progress: this one, not the last one open
  else { const c=LS.get('cur',null); if(c&&games[c]) openGame(c); else { SX.music('home'); render(); } }
  tellNow(); }
