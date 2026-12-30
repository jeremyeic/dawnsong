// ===== UI 1: state on this device, who may see and do what, and playing moves out one by one =====
const $ = s => document.querySelector(s);
const esc = s => String(s==null?'':s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const RM = matchMedia('(prefers-reduced-motion: reduce)').matches;
const LS = {get(k,d){ try{ const v=localStorage.getItem('dawnsong.'+k); return v==null?d:JSON.parse(v); }catch(e){ return d; } }, set(k,v){ try{ localStorage.setItem('dawnsong.'+k,JSON.stringify(v)); }catch(e){} if(k==='games') soonTell(); }};
const prefs = Object.assign({simple:false,short:false,sgoals:false,follow:true,hide:true,explain:true,alerts:null,nseats:{},via:'here',seen:{},fx:true,music:true,haptic:true,gfx:'auto',fast:false,lvl:1,n:2,x:0,seats:{}},LS.get('prefs',{})||{});
const savePrefs = () => LS.set('prefs',prefs);
const NOP = () => {}, WD = typeof WORLD!=='undefined'?WORLD:null, SX = typeof SFX!=='undefined'?SFX:{init:NOP,unlock:NOP,play:NOP,song:()=>0,music:NOP,on:NOP,musicOn:NOP,hold:NOP,place:NOP,ready:NOP,chorus:()=>0};
const snd = (n,o) => { try{ SX.play(n,o); }catch(_){} }, sing = (c,o) => { let s=0; try{ s=SX.song(artOf(c),o)||0; }catch(_){} LB.sing(artOf(c),s>50?s/1000:s); return s; };
function hap(kind){ if(!prefs.haptic) return; try{ if(NEAR.on){ window.webkit.messageHandlers.app.postMessage({op:'haptic',kind}); return; } }catch(_){} try{ if(navigator.userActivation&&navigator.userActivation.hasBeenActive&&navigator.vibrate) navigator.vibrate({light:8,medium:18,ok:[12,40,18]}[kind]||10); }catch(_){} }

// S is the real state, always up to date. V is what the screen shows: it follows S as each move is played out.
const isShort = st => !!st&&!!(st.x&E.X.SHORT), short = () => isShort(V||S);          // the short game: its own screens are in ui5.js
let games = LS.get('games',{})||{}, G=null, S=null, V=null, stack=[], applied=0, myName=LS.get('name','');
// Pocket Table's clock corner (games-ios/docs/LAYOUT.md): 'sboxed' while there is one, so the players' row wraps instead of running under it
const markCorner=() => { const k=window.__sbox||{}; document.documentElement.classList.toggle('sboxed',!!(+k.h&&(+k.r||+k.l))); }; markCorner(); addEventListener('sbox',markCorner);
// Pocket Table's list of games in progress (ONGOING, in dawnsong.src.html): told again a moment after the saved games change
let tellT=0; const soonTell=() => { clearTimeout(tellT); tellT=setTimeout(tellNow,250); };
function tellNow(){ clearTimeout(tellT); for(const g of Object.values(games)) if(g&&g.sum==null&&!g.lesson) summarize(g); ONGOING.tell(ONGOING.list(games,{g:G,s:S})); }
const ui = {home:true,sheet:null,sel:null,pay:null,keep:null,peek:null,from:null,look:null,follow:null,moved:false,w3:false,open:-1,toastQ:[],over:false,overSeen:null,cap:'',wake:null,n:prefs.n,x:prefs.x,via:prefs.via==='sound'?'here':prefs.via,joining:null,invite:null,jcode:'',nearBox:false,asTable:false,quietUntil:0,quietCap:0};
// Report a problem (REPORT, games-ios/docs/LAYOUT.md section 7): the open game's record, the settings and what is on screen go with it
REPORT.setup({game:'dawnsong',name:() => myName,state:() => ({home:ui.home,sheet:ui.sheet&&ui.sheet.k,over:!!ui.over,seat:me(),picked:{sel:ui.sel,pre:ui.pre||null,pay:ui.pay,keep:ui.keep,peek:ui.peek},valley:!!ui.w3,applied,ask:S?S.ask:null,prefs,game:G?{...G,sentA:G.sentA?'set':G.sentA,held:G.held?G.held.length:undefined}:null,count:Object.keys(games).length})});
// ---------- who is who ----------
const seats = () => E.seatsOf(V||S), bot = s => !!(G&&G.bots&&G.bots[s]!=null), isNet = () => !!(G&&G.role!=='local'), isTable = () => !!(G&&G.table);
const people = () => seats().filter(s => !bot(s)), oneHere = () => !!(G&&G.oneSeat&&G.oneSeat===G.mySeat), shared = () => !!(G&&(G.role==='local'||oneHere())&&people().length>1);       // several people on this device
const me = () => !G?null:isNet()&&!oneHere()?G.mySeat:shared()?(bot(V.cur||'A')?ui.lastMe||people()[0]:V.cur||ui.lastMe||people()[0]):people()[0];
// The table device plays only what everybody may see: never a card out of somebody's hand.
const tableMay = c => !/^[kih]/.test(c);
const canAct = () => !S||!G||S.over||!S.cur||bot(S.cur)?false:G.role==='local'||oneHere()?true:isTable()?!isOpen(G,S.cur)&&E.legal(S).some(tableMay):!G.oneSeat&&S.cur===G.mySeat, live = () => !playing&&V===S&&canAct();
// May this screen show w's hand and aims? On a shared device only on that player's turn, after they have said they're holding it.
const sees = w => !!V&&(short()||!isTable()&&(!!V.over||(shared()?w===V.cur&&(!prefs.hide||ui.open===w):w===me())));
const gate = () => !short()&&shared()&&prefs.hide&&!V.over&&V.cur&&!bot(V.cur)&&ui.open!==V.cur&&!playing;
const nm = w => esc(G&&G.names[w]||w), whose = w => nm(w)==='You'?'Your':nm(w)+'’s', looking = () => ui.look&&seats().includes(ui.look)?ui.look:ui.follow||me()||V.on, HUE = {A:'#f0b450',B:'#6cc7d8',C:'#e2788f',D:'#9fcf6a',E:'#b79af0',F:'#f08f55',G:'#d8d2c0'};

// ---------- playing moves out ----------
const Q=[]; let playing=false, tok=0;
let hurryF=() => {}; const wait = ms => new Promise(r => { const t=setTimeout(r,ms*(prefs.fast?.45:1)); hurryF=() => { clearTimeout(t); r(); }; });
const hurry = () => { if(!playing) return; if(WD) WD.rush(); hurryF(); };       // a finger on the valley hurries what is being shown, one thing at a time
// With one other player, the view goes along to their garden while they play
const goesAlong = w => w&&prefs.follow&&!prefs.fast&&!isTable()&&!ui.look&&!shared()&&seats().length===2&&w!==me()?w:null; let followT=0;
const HAB = ['Canopy','Meadow','Shore'], FOOD = {s:'seed',b:'berry',g:'grub',f:'fish',n:'nectar',h:'honey'}, nameOf = c => esc(C[c].name), sN = (n,w) => n+' '+w+(n===1?'':'s');
const birdAt = (st,i) => { for(const w of E.seatsOf(st)) for(const b of [0,1,2]) for(const q of st.P[w].beds[b]) if(q.i===i) return [q,w,b]; return [null]; };
const vb = (w,v) => nm(w)==='You'?v:v+'s', aAn = n => (/^([AIO]|E(?!u)|U(?!ni))/.test(n)?'an ':'a ')+n;       // someone who gave no name is spoken to
function said(f,st=V){ const w=f.w?nm(f.w):'', q=f.i!=null?birdAt(st,f.i)[0]:null, t=q?nameOf(q.c):'', own=isShort(st)?saidS(f,st,w,t):null; if(own) return own();
  return {visit:()=>`${w} ${vb(f.w,'visit')} the ${HAB[f.b].toLowerCase()}`,wake:()=>`${t} sings`,hunt:()=>f.ok?`${t} catches ${aAn(nameOf(f.c))}`:`${t} misses: ${aAn(nameOf(f.c))} is too big`,invite:()=>`${w} ${vb(f.w,'invite')} ${aAn(nameOf(f.c))}`,season:()=>`Season ${f.s+1} begins`,goal:()=>'Season goal scored',brew:()=>`${w} ${vb(f.w,'make')} honey`,roll:()=>'The feeding stone is filled again',swarm:()=>`${t}’s flock grows`,store:()=>`${t} stores ${{s:'a seed',b:'a berry',g:'a grub',f:'a fish',n:'nectar',h:'honey'}[f.f]}`}[f.k]?.()||''; }
const CUE = {visit:'move',food:'food',pay:'pay',egg:'egg',unlay:'unlay',draw:'draw',store:'store',swarm:'flock',hunt:f=>f.ok?'hunt':'miss',invite:'invite',move:'move',toss:'pay',brew:'brew',roll:'roll',goal:'goal',season:'season',over:'over',climb:'move',nest:f=>f.n>0?'egg':'unlay',last:'season'};
const DUR = {visit:420,wake:620,hunt:800,invite:600,season:1300,goal:900,over:900,swarm:380,store:380,egg:240,food:240,draw:240,climb:500,nest:300,last:1500};
async function pump(){
  if(playing) return; playing=true; const t=tok;
  while(Q.length&&t===tok){
    const N=Q.shift(), was=ui.follow; clearTimeout(followT); V=N; ui.follow=goesAlong(N.by||(N.fx[0]||{}).w); if(was!==ui.follow&&v3()){ playing=false; setModel(); playing=true; } render();
    for(const f of N.fx){
      if(t!==tok) return; const c=typeof CUE[f.k]==='function'?CUE[f.k](f):CUE[f.k]; if(c) snd(c); const cap=said(f); if(cap){ ui.cap=cap; drawSay(); } if(f.k==='visit') SX.place(f.b); if(f.k==='season') wakeAll();
      if(f.k==='wake'){ const [q,w,b]=birdAt(V,f.i); ui.wake=f.i; markWake(); if(q) sing(q.c,{b,v:w===me()||isTable()?1:.7}); }
      const slow=short()&&f.w!==me()&&/^(food|draw|nest)$/.test(f.k)?420:0, ms=RM?Math.min(200,DUR[f.k]||0):(DUR[f.k]||0)+slow; if(!v3()){ await wait(ms); continue; }
      if(!(f.k==='food'&&f.tray||f.k==='draw'||f.k==='roll'||f.k==='pay'||f.k==='climb')) setView('board',420); else if(f.k==='climb'&&f.w===looking()) setView('trellis',420);
      const from=f.k==='invite'?ui.from:null; if(from) ui.from=null; const shown=WD.play(open4(f),from?{from}:undefined).catch(NOP); await (prefs.fast||RM?wait(ms).then(() => WD.rush()):Promise.all([shown,wait(ms)]));
    }
    if(v3()&&t===tok){ playing=false; setModel(); playing=true; }
  }
  if(t!==tok) return; playing=false; ui.cap=''; ui.wake=null; if(ui.follow){ const go=() => { ui.follow=null; if(!playing&&!ui.home) render(); }; if(V.on===me()||V.over) ui.follow=null; else followT=setTimeout(go,2600); } render(); after();
}
// What the valley is told to act out. A card id stays in only when everybody at the table saw it, or this screen may see that player's hand.
const open4 = f => { if(f.c==null||f.k==='invite'||f.k==='hunt'||(f.k==='draw'&&f.from!=null&&f.from!=='d')||(f.w&&sees(f.w))) return f; const o=Object.assign({},f); delete o.c; return o; };
const model = () => { if(short()) return modelS(); const w=looking(), p=V.P[w]; return {seat:w,x:V.x,season:Math.min(3,V.season),lamp:V.lamp,tray:V.tray,beds:p.beds,first:V.first===w,colour:HUE[w],show:V.show,deck:V.deck.length,basket:p.food,goals:V.goals.map((_,i) => ({state:i<V.season||V.over?'past':i===V.season?'now':'next'})),trellis:V.trellis||null}; };
function jump(){ tok++; Q.length=0; playing=false; ui.cap=''; ui.wake=null; S=V=stack[stack.length-1]; ui.follow=null; clearTimeout(followT); clearPick(); if(v3()){ WD.rush(); modK=JSON.stringify(model()); WD.sync(model(),{quiet:true}); } saveStore(); render(); after(); }
function clearPick(){ ui.sel=ui.pay=ui.keep=ui.peek=ui.pre=null; ui.at=0; ui.lay=false; }
// A season ends with the whole garden singing, softly, over the next thing that happens
const wakeAll = () => { const w=looking(), b=[0,1,2].sort((x,y) => V.P[w].beds[y].length-V.P[w].beds[x].length)[0], ids=V.P[w].beds[b].map(q => q.c); if(ids.length>1) try{ SX.chorus(ids.map(artOf),{b,v:.6}); }catch(_){} };
let botT=0, botOff=null, turnSeen='';
function after(){                                           // things that wait until the valley is still
  if(!S||ui.home||playing||V!==S) return; const far=short()?Math.max(...seats().map(w => S.P[w].beds[0].length))/1.7|0:S.season; SX.music(far>2?'late':far?'day':'dawn'); if(!mineNow()||S.ask.k==='turn') SX.place(null); if(G.lesson) return lessonAfter();
  if(S.over){ if(ui.overSeen!==G.gid){ ui.overSeen=G.gid; ui.over=true; renderLayer(); } return; }
  if(!bot(S.cur)){ if(!shared()||ui.open===S.cur) ui.lastMe=S.cur; const k=S.cur+S.season+S.P[S.cur].left+S.phase; if(canAct()&&S.ask.k==='turn'&&k!==turnSeen){ turnSeen=k; if(S.v) snd('turn'); } return; }
  clearTimeout(botT); if(botOff){ botOff(); botOff=null; } if(quiet()){ botT=setTimeout(after,900); return; } const lead=G.role==='local'||(G.oneSeat?oneHere():G.role==='host'), wait0=lead?0:isTable()?9000:5000+1500*Math.max(0,seats().indexOf(G.mySeat)); const g=G, s=S, w=S.cur;
  botT=setTimeout(() => { if(G!==g||S!==s||ui.home) return; const done=c => { botOff=null; if(G!==g||S!==s||ui.home) return; const L=E.legal(s); commit(L.includes(c)?c:simple(s,L)); };
    try{ botOff=AI.moveAsync(AI.view(s,w),g.bots[w],done); }catch(e){ console.warn('computer player',e); done(); } },(S.ask.k==='turn'?(RM?250:600):140)*(prefs.fast?.4:1)+wait0);
}
// a plain stand-in for when the computer player can't answer: invite the best bird it can, else do what it has least of
function simple(s,L){ if(isShort(s)) return simpleS(s,L); const p=s.P[s.cur], inv=L.filter(c => c[0]==='i').sort((a,b) => C[b.slice(1,3)].pts-C[a.slice(1,3)].pts); if(inv.length) return inv[0]; if(s.ask.k==='turn') return Object.values(p.food).reduce((a,b) => a+b)<3?'b0':p.hand.length<2?'b2':'b1'; return L[(s.v*7)%L.length]; }
function commit(code){ const before=S; stack=P.step(stack,code); G.moves.push(code); applied=G.moves.length; S=stack[stack.length-1]; clearPick(); Q.push(S); sendMove(before); saveStore(); pump(); }
function act(code){ if(!live()||!legalNow().includes(code)){ snd('no'); return false; } if(G.lesson&&!lessonMay(code)) return false; hap('light'); if(G.lesson) lessonMoved(); commit(code); return true; }
let toastT=0; function toast(t,p){ ui.toastQ.push({t,p:p||''}); if(ui.toastQ.length>3) ui.toastQ.shift(); nextToast(); }
function nextToast(){ clearTimeout(toastT); renderLayer(); if(ui.toastQ.length) toastT=setTimeout(() => { ui.toastQ.shift(); nextToast(); },ui.toastQ[0].p?4600:2400); }
