// Every message there and back, take-backs, and how long a full game takes to rebuild.
if(typeof crypto==='undefined') globalThis.crypto={getRandomValues:a=>{ for(let i=0;i<a.length;i++) a[i]=Math.floor(Math.random()*256); return a; }};
let bad=0; const ok=(c,m)=>{ if(!c){ bad++; print('FAIL '+m); } }, same=(a,b,m)=>ok(JSON.stringify(a)===JSON.stringify(b),m+': '+JSON.stringify(a)+' / '+JSON.stringify(b));
let r=99; const pick=L=>{ r=(Math.imul(r,1103515245)+12345)>>>0; return L[Math.floor(r/4294967296*L.length)]; };
let worst=0, longest=0, bytes=0;
for(const [n,x] of [[1,0],[2,0],[2,15],[3,4],[5,7],[7,15],[2,16],[7,31],[1,32],[2,96],[5,32]]) for(let k=0;k<3;k++){
  const G={gid:(n*50+x*7+k).toString(36).padStart(5,'z'),n,x,names:{},moves:[],hostSeat:'A',role:'host',bots:n>2?{C:1}:{}}; P.seatsN(n).forEach((s,i)=>G.names[s]='Pl '+i);
  let st=P.fresh(G); while(st[st.length-1].phase!=='over'){ const S=st[st.length-1], L=E.legal(S), inv=L.filter(c=>c[0]==='i'), c=inv.length&&pick([0,1])?pick(inv):pick(L);
    if(G.moves.length%23===7){ const h=P.stateHash(S), t=P.step(P.step(st,c),'u'); ok(P.stateHash(t[t.length-1])===h,'a take-back gives another state'); G.moves.push(c,'u'); st=t; }
    G.moves.push(c); st=P.step(st,c); }
  const S=st[st.length-1], i=G.moves.length-1, line=P.msgM(G,i,P.check(S)); longest=Math.max(longest,...G.moves.map((_,j)=>P.msgM(G,j,'0').length));
  same(P.parse(line),{type:'M',gid:G.gid,i,code:G.moves[i],chk:P.check(S)},'M'); const s=P.parse(P.msgS(G)); same(s&&s.moves,G.moves,'S moves'); same(s&&s.names,G.names,'S names'); same(s&&s.bots,G.bots,'S bots'); ok(s&&s.n===n&&s.x===x,'S setup'); bytes=Math.max(bytes,P.msgS(G).length);
  const t0=Date.now(), z=P.replay(G); worst=Math.max(worst,Date.now()-t0); ok(P.stateHash(z[z.length-1])===P.stateHash(S),'a rebuilt game differs');
  const N=P.parse(P.msgN(G)); ok(N&&N.n===n&&N.x===x&&N.hostSeat==='A'&&N.name==='Pl 0'&&!N.newer,'N'); if(n>2) same(P.parse(P.msgC(G)[0]).bots,G.bots,'C');
}
// Which steps may be taken back: only those after which nothing hidden is known. Several in a row lead back through the same states.
{ let free=0, all=0, deep=0; const bag=L=>{ const o={}; for(const z of L) if(z!=null) o[z]=(o[z]||0)+1; return o; }, within=(a,b)=>{ const x=bag(a), y=bag(b); return Object.keys(x).every(k=>x[k]<=(y[k]||0)); };
for(const [n,x] of [[1,0],[2,0],[2,15],[3,31],[5,31],[2,16],[1,32],[2,96],[5,32]]) for(let k=0;k<4;k++){ let st=P.fresh({gid:'u'+n+(x<10?'0':'')+x+k,n,x}), run=[];
  while(st[st.length-1].phase!=='over'){ const S=st[st.length-1], L=E.legal(S), inv=L.filter(c=>c[0]==='i'), c=inv.length&&pick([0,1,1])?pick(inv):pick(L); st=P.step(st,c); const T=st[st.length-1]; all++;
    if(S.phase!=='turn'||T.phase!=='turn'||T.by!==T.cur||S.cur!==T.cur||P.news(S,T)){ run=[]; continue; } free++; run.push(P.stateHash(S)); deep=Math.max(deep,run.length); const w=T.cur, m=n+'/'+x+' '+S.ask.k+' '+c;
    same(T.deck,S.deck,'the deck changed: '+m); same(T.pile||0,S.pile||0,'a pile changed: '+m); same(T.tray.filter(z=>!within([z],S.tray)),[],'new food: '+m); ok(within(T.show,S.show),'a new bird on show: '+m); ok(within(T.P[w].hand,[...S.P[w].hand,...S.show]),'a new card in hand: '+m);
    for(const v of E.seatsOf(S)) if(v!==w) ok(within(T.P[v].hand,S.P[v].hand),'somebody else got a card: '+m);
    ok(!T.fx.some(z=>(z.k==='hunt'||z.k==='draw')&&z.from==null),'a card came off the deck: '+m);
    if(run.length>1&&pick([0,0,1])){ let b=st; const h=[...run]; while(h.length){ b=P.step(b,'u'); ok(P.stateHash(b[b.length-1])===h.pop(),'taking back '+run.length+' steps leads elsewhere: '+m); } } } }
ok(free>all*.15&&deep>2,'hardly anything can be taken back: '+free+' of '+all+', '+deep+' in a row'); { const S=P.fresh({gid:'uempt',n:2,x:0})[0], a={...S,deck:[],disc:['05']}, b={...a,disc:[]}; ok(P.news(a,b)==='empty'&&P.news({...S,deck:['05','06']},{...S,deck:['05','06']})==='','a lone card given up earlier comes back unnoticed'); }
 print('may be taken back: '+free+' of '+all+' steps, up to '+deep+' in a row'); }
const G={gid:'abcde',n:3,x:2,nonce:'q1z',moves:[],names:{A:'Ana'},hostSeat:'A'};
same(P.parse(P.msgH(G,'Bo')),{type:'H',gid:'abcde',nonce:'q1z',seat:null,name:'Bo'},'H'); same(P.parse(P.msgH(G,'Bo','C')),{type:'H',gid:'abcde',nonce:'q1z',seat:'C',name:'Bo'},'H with a wish'); same(P.parse(P.msgK(G,'B','q1z','Bo')),{type:'K',gid:'abcde',seat:'B',nonce:'q1z',name:'Bo'},'K'); ok(P.parse(P.msgK(G,null,'q1z','Bo')).seat===null,'K when full');
for(const t of ['Nabcdec32AAna','Nabcdes22AAna']) ok(P.parse(t).newer===true,'a newer card list must be noticed'); same([P.parse('Nabcdea32AAna').x,P.parse('Nabcdeb32AAna').x,P.parse('Nabcdes30AAna').x,P.parse('Nabcdes31AAna').x],[2,18,32,96],'what the set letter stands for'); ok(P.parse(P.msgR(G)).n===0,'R'); same(P.parse(P.msgA(G,'C','12345678')),{type:'A',gid:'abcde',seat:'C',id:'12345678'},'A');
for(const t of ['','N','Mabcde','Mabcde000zz1','Nabcdea60AAna','Nabcdes60AAna','Nabcdeb60AAna','Nabcdea92AAna','Kabcde?','Sabcdea20A|x','M'+'a'.repeat(40)]) ok(P.parse(t)===null,'should not be read: '+t);
print('longest move line '+longest+' characters, longest snapshot '+bytes+', slowest rebuild '+worst+' ms'); print(bad?bad+' FAILED':'all passed');
