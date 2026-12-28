// ===== PROTOCOL: compact moves + messages, shared by internet, nearby and sound =====
const P = (() => {
const b36 = (n,w) => n.toString(36).padStart(w,'0'), UNDO_DEPTH = 40, SETS = 'abs';       // which cards: a the first ones, b with those added later, s the short game. A copy that doesn't know the letter must wait
const MOVE = /^(u|[ynr]|b[0-2]|m[0-2]|d[0-3d]|p[0-3]|f[sbgfn]s?|e[0-2][0-5]|[ht][0-9a-z]{2}|k[0-9a-v]{2}[01]|i[0-9a-z]{2}[0-2][0-9a-z]{4})$/;
// FNV-1a over everything that matters for play (not names, playback or whose screen it is)
function canon(S){
  if(S.x&E.X.SHORT) return JSON.stringify([S.n,S.x,S.rng,S.phase,S.on,S.first,S.P,S.deck,S.disc,S.show,S.tray,S.pile,S.goals,S.won,S.round,S.last,S.under,S.todo,S.ask,S.over]);
  return JSON.stringify([S.n,S.x,S.rng,S.season,S.phase,S.on,S.first,S.P,S.deck,S.disc,S.show,S.tray,S.goals,S.won,S.lamp,S.trellis||0,S.under,S.todo,S.ask,S.over]); }
function fnv(s){ let h=0x811c9dc5; for(let i=0;i<s.length;i++){ h^=s.charCodeAt(i); h=Math.imul(h,0x01000193)>>>0; } return h>>>0; }
const check = S => (fnv(canon(S))%36).toString(36), shortHash = s => b36(fnv('ds:'+s)%1679616,4), stateHash = S => b36(fnv(canon(S))%1679616,4).toUpperCase();
function rand(n){ let g=''; const a=new Uint8Array(n); crypto.getRandomValues(a); for(const x of a) g+=(x%36).toString(36); return g; }
const newGid = () => rand(5), rand3 = () => rand(3), cleanName = s => String(s||'').replace(/[^A-Za-z0-9 ._-]/g,'').trim().slice(0,8);
const seatsN = n => E.SEATS.slice(0,Math.max(1,Math.min(7,n||2)));
// A game is replayed as a short stack of states, so 'u' (take back) can go to the one before. A take-back is never refused here:
// lists of moves are replayed by other devices and saved games. Whether it is offered is up to the page.
const fresh = G => [E.newGame({gid:G.gid,n:G.n||2,x:G.x||0})];
function step(stack,code){
  if(!MOVE.test(code)) throw new Error('Unknown move code '+code);
  const top=stack[stack.length-1]; if(code==='u'){ if(stack.length<2) return stack; const back=Object.assign({},stack[stack.length-2],{v:top.v+1,fx:[{k:'undo',w:top.by}]}); return [...stack.slice(0,-2),back]; }
  return [...stack.slice(-UNDO_DEPTH),E.apply(top,code)];
}
// What a step from a to b brought to light that nobody could know before: a step that brought nothing may be taken back.
// Luck and new cards always come from S.rng or the deck, so it is enough to look at those. With an empty deck a lone card given up earlier can come
// back without either changing, so then every step stays.
const news = (a,b) => a.season!==b.season?'season':a.rng!==b.rng?'luck':!a.deck.length?'empty':a.deck.length!==b.deck.length||a.deck[a.deck.length-1]!==b.deck[b.deck.length-1]?'card':'';
function replay(G,upto){ let st=fresh(G); const n=upto==null?G.moves.length:upto; for(let i=0;i<n;i++) st=step(st,G.moves[i]); return st; }
// ---- messages: one line each, at most 20 characters, except the internet-only snapshot S. Move numbers have two base-36 digits
// (1295 at most): the shared SYNC block reads them that way.
// the set letter and one digit say which cards and expansions: the digit holds the four expansions, or for a short game its goals
const setOf = x => x&E.X.SHORT ? 's' : x&E.X.MORE ? 'b' : 'a', X1 = x => x&E.X.SHORT ? (x&E.X.AIMED?'1':'0') : (x&15).toString(16), bigX = (set,d) => set==='s' ? E.X.SHORT|(d&1?E.X.AIMED:0) : d|(set==='b'?E.X.MORE:0);
const bots = G => Object.keys(G.bots||{}).sort().map(s => s+G.bots[s]).join('');
const msgN = G => 'N'+G.gid+setOf(G.x)+(G.n||2)+X1(G.x)+G.hostSeat+cleanName(G.names[G.hostSeat]);          // the invite: card set, seats, expansions
const msgC = G => bots(G) ? ['C'+G.gid+bots(G)] : [];                                                // computer players: seat and level
const msgH = (G,name,seat) => 'H'+G.gid+G.nonce+(seat||'-')+cleanName(name);                          // a guest asks the host for a seat, perhaps a certain one
const msgK = (G,seat,nonce,name) => 'K'+G.gid+(seat||'-')+nonce+cleanName(name);                     // the host gives it one (- when full)
const msgM = (G,i,chk) => 'M'+G.gid+b36(i,2)+G.moves[i]+chk;
const msgX = (G,seat) => 'X'+G.gid+seat, msgY = (G,seat) => 'Y'+G.gid+seat, msgA = (G,seat,id) => 'A'+G.gid+seat+(id||'-');
const msgR = G => 'R'+G.gid+b36(Math.min(G.moves.length,1295),2)+rand3();                           // "I have this many moves"
const msgS = G => 'S'+G.gid+setOf(G.x)+(G.n||2)+X1(G.x)+(G.role==='local'?'L':G.hostSeat||'A')+'|'+(bots(G)||'-')+'|'+seatsN(G.n).map(s => cleanName(G.names[s])).join('|')+'|'+G.moves.join('.');
const readBots = (t,n) => { const o={}; if(t&&t!=='-') for(const [,s,l] of t.matchAll(/([A-G])([0-2])/g)) if(E.SEATS.indexOf(s)<n) o[s]=+l; return o; };
function head(rest){ const m=/^([a-z])([1-7])([0-9a-f])([A-GL])/.exec(rest); if(!m) return null; const n=+m[2], d=parseInt(m[3],16), newer=!SETS.includes(m[1])||m[1]==='s'&&d>1; if(newer) return {set:m[1],n,x:d,hostSeat:m[4],newer}; const x=bigX(m[1],d); if(n>E.maxSeats(x)||m[4]!=='L'&&E.SEATS.indexOf(m[4])>=n) return null; return {set:m[1],n,x,hostSeat:m[4],newer}; }
function parse(t){
  t=String(t||'').trim(); const type=t[0], gid=t.slice(1,6), rest=t.slice(6); if(!/^[0-9a-z]{5}$/.test(gid)) return null;
  if(type==='S'){
    const h=head(rest), q=rest.slice(4).split('|'); if(!h) return null; if(h.newer) return {type,gid,...h}; if(q[0]!==''||q.length!==h.n+3) return null;
    const moves=q[h.n+2]?q[h.n+2].split('.'):[]; if(moves.some(c => !MOVE.test(c))) return null;
    return {type,gid,...h,bots:readBots(q[1],h.n),names:Object.fromEntries(seatsN(h.n).map((s,i) => [s,cleanName(q[i+2])||'Player '+(i+1)])),moves};
  }
  if(t.length>20||t.length<7) return null; let m;
  if(type==='N'){ const h=head(rest); return h&&h.hostSeat!=='L'?{type,gid,...h,name:cleanName(rest.slice(4))||'Host'}:null; }
  if(type==='C') return /^([A-G][0-2]){1,6}$/.test(rest)?{type,gid,bots:readBots(rest,7)}:null;
  if(type==='H') return (m=/^([0-9a-z]{3})([A-G-])(.*)$/.exec(rest))?{type,gid,nonce:m[1],seat:m[2]==='-'?null:m[2],name:cleanName(m[3])||'Guest'}:null;
  if(type==='K') return (m=/^([A-G-])([0-9a-z]{3})(.*)$/.exec(rest))?{type,gid,seat:m[1]==='-'?null:m[1],nonce:m[2],name:cleanName(m[3])||'Guest'}:null;
  if(type==='M'){ const code=rest.slice(2,-1); return /^[0-9a-z]{2}/.test(rest)&&MOVE.test(code)?{type,gid,i:parseInt(rest.slice(0,2),36),code,chk:rest.slice(-1)}:null; }
  if(type==='X'||type==='Y') return /^[A-G]$/.test(rest)?{type,gid,seat:rest}:null;
  if(type==='A') return /^[A-G]([0-9a-z]{8}|-)$/.test(rest)?{type,gid,seat:rest[0],id:rest[1]==='-'?null:rest.slice(1)}:null;
  if(type==='R') return /^[0-9a-z]{5}$/.test(rest)?{type,gid,n:parseInt(rest.slice(0,2),36),nonce:rest.slice(2)}:null;
  return null;
}
return {SETS,setOf,X1,bigX,MOVE,UNDO_DEPTH,step,news,replay,fresh,seatsN,check,shortHash,stateHash,newGid,rand3,cleanName,msgN,msgC,msgH,msgK,msgM,msgX,msgY,msgA,msgR,msgS,parse,fnv};
})();
