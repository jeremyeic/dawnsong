// ===== LIVING CARDS: the birds on cards and pages move as they do in the valley, and take wing when they're touched. Needs birds.js. =====
// One small 3D surface draws every bird that can be seen, and each card gets its piece of it. The still picture comes first and stays wherever that isn't possible.
//   LB.wake()          there may be new cards on the page.   LB.sing(id,s) that bird sings for s seconds.   LB.hop(id)
//   LB.fly(card)       its bird leaves the card, circles over the page and lands wherever its picture is by then: back on the card, or where the move has taken it
const LB = (() => {
const FPS = 30, MAX = 16, SIZE = 1024;
let R=null, off=false, scene, cam, raf=0, last=0, seen=0, list=[], trips=[]; const live={};
function start(){
  if(R) return true; if(off||typeof THREE==='undefined') return false;
  try{ const c=document.createElement('canvas'); R=new THREE.WebGLRenderer({canvas:c,alpha:true,antialias:true,powerPreference:'low-power'}); R.setPixelRatio(1); R.setSize(SIZE,SIZE,false); R.setClearColor(0,0); R.autoClear=false; R.setScissorTest(true); scene=new THREE.Scene(); cam=new THREE.OrthographicCamera(-1,1,1,-1,-50,50);
    c.addEventListener('webglcontextlost',e => { e.preventDefault(); stop(); }); return true; }catch(_){ off=true; R=null; return false; }
}
// back to still pictures
function stop(){ off=true; trips.forEach(f => f.c.remove()); trips=[]; halt(); for(const id in live){ live[id].b.free(); delete live[id]; } R=null; document.querySelectorAll('canvas.bp').forEach(c => { const i=document.createElement('img'); i.className=c.className; Object.assign(i.dataset,c.dataset); i.alt=''; i.draggable=false; c.replaceWith(i); }); fillPics(); }
const shown = e => { const r=e.getBoundingClientRect(); return r.width>8&&r.bottom>0&&r.top<innerHeight&&r.right>0&&r.left<innerWidth?r:null; };
function look(t){                                             // which birds are on screen now. A card that has just been drawn again keeps its bird, and the bird its pose
  seen=t; list=[]; const dp=Math.min(2,devicePixelRatio||1);
  for(const e of document.querySelectorAll('img.bp[src],canvas.bp')){
    if(list.length>=MAX) break; const r=shown(e), id=e.dataset.bird; if(!r) continue;
    let l=live[id]; if(!l){ l=live[id]={b:BIRDS.make(id),ok:false}; l.b.obj.visible=false; scene.add(l.b.obj); l.b.ready.then(v => { l.ok=v; wake(); }); } l.t=t; if(!l.ok||!l.b.box) continue;
    let c=e; if(e.tagName==='IMG'){ c=document.createElement('canvas'); c.className=e.className; Object.assign(c.dataset,e.dataset); c.setAttribute('aria-hidden','true'); e.replaceWith(c); }
    const w=Math.min(700,Math.round(c.clientWidth*dp)), h=Math.min(700,Math.round(c.clientHeight*dp)); if(!w||!h) continue; if(c.width!==w||c.height!==h){ c.width=w; c.height=h; } list.push({c,l,w,h,g:c.getContext('2d')});
  }
  for(const id in live) if(t-live[id].t>4000&&!live[id].trip){ live[id].b.free(); delete live[id]; }
}
function draw(){                                              // fill the surface row by row; when it's full, hand the pieces out and begin again
  let x=0, y=0, row=0, part=[]; const out=() => { for(const p of part){ p.g.clearRect(0,0,p.w,p.h); p.g.drawImage(R.domElement,p.x,SIZE-p.y-p.h,p.w,p.h,0,0,p.w,p.h); } part=[]; x=y=row=0; }, wipe=() => { R.setScissor(0,0,SIZE,SIZE); R.clear(); };
  wipe();
  for(const p of [...list,...trips]){
    if(!p.on&&p.l.trip){ p.g.clearRect(0,0,p.w,p.h); continue; }            // it's out flying, and its card is only sky
    if(x+p.w>SIZE){ x=0; y+=row; row=0; } if(y+p.h>SIZE){ out(); wipe(); }
    const [bx,by,bw,bh]=p.l.b.box, k=p.on?p.l.b.reach*2/p.w:Math.max(bw/p.w,bh/p.h)*1.07, cx=p.on?p.l.b.mid[0]:bx+bw/2, cy=p.on?p.l.b.mid[1]:by+bh/2; cam.left=cx-k*p.w/2; cam.right=cx+k*p.w/2; cam.bottom=cy-k*p.h/2; cam.top=cy+k*p.h/2; cam.updateProjectionMatrix();
    p.l.b.obj.visible=true; R.setViewport(x,y,p.w,p.h); R.setScissor(x,y,p.w,p.h); R.render(scene,cam); p.l.b.obj.visible=false; part.push({...p,x,y}); x+=p.w; row=Math.max(row,p.h);
  }
  out();
}
// 30 times a second, 15 after 20 seconds without a touch or anything new on the page, and not at all after a minute: the birds hold still until
// something happens. Behind an open page 10 times, and ten seconds long. Between two pictures a timer runs. A bird on the wing has full speed.
const REST=60000, REST2=10000, LULL=2.5; let nap=0, lively=0, lull=0, air=0; const halt=() => { cancelAnimationFrame(raf); clearTimeout(nap); raf=nap=0; }, idle=() => performance.now()-lively;
function frame(t){
  raf=0; if(off) return; if(document.hidden){ last=0; return; } const began=performance.now(), dt=last?Math.min(.11,(t-last)/1000):.03; last=t; if(t-seen>240||list.some(p => !p.c.isConnected)) look(t); trips=trips.filter(f => onWing(f,dt));
  if(!list.length&&!trips.length&&!Object.keys(live).length){ last=0; return; }
  const top=document.querySelector('.scrim,#report-sheet'), cover=!!top&&!list.some(p => top.contains(p.c)); lull=Math.min(1,Math.max(0,lull+(!trips.length&&idle()>(cover?REST2:REST)-LULL*1000?dt/LULL:-dt/.4))); air+=dt*(1-lull);
  try{ BIRDS.alone(() => { new Set([...list,...trips].map(p => p.l)).forEach(l => l.b.tick(dt)); draw(); },air,lull); }catch(e){ console.warn('Cards stay still',e); return stop(); }
  if(raf||nap) return; if(trips.length) raf=requestAnimationFrame(frame); else if(lull<1) nap=setTimeout(() => { nap=0; if(!raf) raf=requestAnimationFrame(frame); },Math.max(1,(cover?100:idle()<20000?1000/FPS:66)-6-(performance.now()-began))); else last=0;
}
function wake(){ lively=performance.now(); if(off||raf||BIRDS.still||document.hidden||!document.querySelector('.bp')&&!Object.keys(live).length||!start()) return; seen=0; halt(); raf=requestAnimationFrame(frame); }
document.addEventListener('visibilitychange',() => { if(!document.hidden) wake(); }); addEventListener('scroll',() => { seen=0; wake(); },{capture:true,passive:true});
for(const k of ['pointerdown','pointermove','keydown','wheel']) addEventListener(k,() => { const s=idle(); lively=performance.now(); if(s>5000) wake(); },{capture:true,passive:true});

// ---------- flying off the card ----------
const ease = x => x*x*(3-2*x), mix = (a,b,t) => a+(b-a)*t, part = (x,a,b) => ease(Math.min(1,Math.max(0,(x-a)/(b-a))));
// where a bird stands on the page: the middle of its body, and how many pixels one of its units takes
function stand(l,e){ const r=e.getBoundingClientRect(), [bx,by,bw,bh]=l.b.box, k=1/(Math.max(bw/r.width,bh/r.height)*1.07); return {x:r.left+r.width/2+(l.b.mid[0]-bx-bw/2)*k,y:r.top+r.height/2-(l.b.mid[1]-by-bh/2)*k,k}; }
// its picture on the page now. An open page comes first, then one in sight, then one scrolled out of sight; of several the nearest
function home(f){ const all=[...document.querySelectorAll('.bp')].filter(e => e.dataset.bird===f.id&&e.offsetWidth), on=all.filter(shown), L=on.length?on:all, top=L.filter(e => e.closest('.sheet')), at=(document.querySelector('.sheet')?top:L).map(e => stand(f.l,e)); return at.sort((a,b) => Math.hypot(a.x-f.x,a.y-f.y)-Math.hypot(b.x-f.x,b.y-f.y))[0]||null; }
function fly(card){ wake();
  const e=card&&(card.matches('.bp')?card:card.querySelector('.bp')), id=e&&e.dataset.bird, l=id&&live[id]; if(off||!raf||BIRDS.still||!l||!l.ok||!l.b.box||l.trip||trips.length>3) return false;
  const s=stand(l,e), size=l.b.reach*2*s.k, c=document.createElement('canvas'), px=Math.min(700,Math.round(size*Math.min(2,devicePixelRatio||1)*1.25)); c.className='flyer'; c.width=c.height=px; c.style.width=c.style.height=size+'px'; c.setAttribute('aria-hidden','true'); document.body.appendChild(c);
  const W=innerWidth, H=innerHeight, side=q => Math.max(40,Math.min(W*.4,q-30)); l.trip=true; trips.push({id,l,c,g:c.getContext('2d'),w:px,h:px,n:size/2,near:mix(.45,-.52,Math.min(1,Math.max(0,(l.b.box[2]*s.k-110)/170))),on:true,t:0,ms:mix(1.9,2.7,Math.min(1,Math.max(W,H)/1100)),s,x:s.x,y:s.y,k:s.k,right:side(W-s.x),left:side(s.x),rise:s.y>H*.36?Math.min(H*.5,s.y-H*.14):-H*.3,side:1,tip:0,to:s});
  l.b.fly(true); return true;
}
function onWing(f,dt){                                        // one moment of the way: out to the right, over the top, and home from the left. A small bird comes nearer, a big one flies off into the distance
  f.t+=dt/f.ms; if(f.t>=1){ f.c.remove(); f.l.trip=false; return false; }
  const go=(q,g) => 1-Math.exp(-q*g), to=home(f)||(f.t>.4?{x:innerWidth+160,y:-120,k:f.k}:f.to), q9=go(9,dt); f.to={x:mix(f.to.x,to.x,q9),y:mix(f.to.y,to.y,q9),k:mix(f.to.k,to.k,q9)};      // nowhere to land any more: off into the sky
  const u=ease(f.t)*.6+f.t*.4, a=u*Math.PI*2, h=part(u,.3,1), x=mix(f.s.x,f.to.x,h)+Math.sin(a)*mix(f.right,f.left,part(u,.35,.65)), y=mix(f.s.y,f.to.y,h)-(1-Math.cos(a))/2*f.rise+Math.sin(f.t*19)*3*Math.sin(Math.PI*f.t), vx=(x-f.x)/Math.max(.001,dt), vy=(y-f.y)/Math.max(.001,dt), q=go(10,dt);
  f.x=x; f.y=y; f.k=mix(f.s.k,f.to.k,h); f.side+=((f.t>.88||Math.abs(vx)<30?1:Math.sign(vx))-f.side)*q; f.tip+=((f.t>.86?0:Math.max(-.5,Math.min(.5,Math.atan2(vy,Math.abs(vx)+60)*.6)))-f.tip)*q; if(f.t>.93&&!f.down){ f.down=true; f.l.b.fly(false); }
  const z=f.k/f.s.k*(1+f.near*Math.sin(Math.PI*f.t)), side=Math.abs(f.side)<.08?.08*(f.side<0?-1:1):f.side; f.c.style.transform=`translate(${(x-f.n).toFixed(1)}px,${(y-f.n).toFixed(1)}px) scale(${z.toFixed(3)}) rotate(${(f.tip*side).toFixed(3)}rad) scaleX(${side.toFixed(3)})`; return true;
}
document.addEventListener('click',e => { const q=e.target.closest&&e.target.closest('.card,.cm,.bird,.bigc .bp'); if(q&&fly(q)) snd('wings'); },true);
return {wake,fly,get flying(){ return trips.length; },sing:(id,s) => { const l=live[id]; if(l){ wake(); l.b.sing(s||1.4); } },hop:id => { const l=live[id]; if(l){ wake(); l.b.hop(); } },get on(){ return !!(raf||nap); },get lull(){ return lull; },age:ms => { lively=performance.now()-ms; },get n(){ return list.length; },stop};
})();
