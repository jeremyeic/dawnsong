// ===== LIVING CARDS: the birds on cards and pages move as they do in the valley. Needs birds.js. =====
// One small 3D surface draws every bird that can be seen, and each card gets its piece of it. The still picture comes first and stays wherever that isn't possible.
//   LB.wake()          there may be new cards on the page.   LB.sing(id,s) that bird sings for s seconds.   LB.hop(id)
const LB = (() => {
const FPS = 30, MAX = 16, SIZE = 1024;
let R=null, off=false, scene, cam, raf=0, last=0, seen=0, list=[]; const live={};
function start(){
  if(R) return true; if(off||typeof THREE==='undefined') return false;
  try{ const c=document.createElement('canvas'); R=new THREE.WebGLRenderer({canvas:c,alpha:true,antialias:true,powerPreference:'low-power'}); R.setPixelRatio(1); R.setSize(SIZE,SIZE,false); R.setClearColor(0,0); R.autoClear=false; R.setScissorTest(true); scene=new THREE.Scene(); cam=new THREE.OrthographicCamera(-1,1,1,-1,-50,50);
    c.addEventListener('webglcontextlost',e => { e.preventDefault(); stop(); }); return true; }catch(_){ off=true; R=null; return false; }
}
// back to still pictures
function stop(){ off=true; cancelAnimationFrame(raf); raf=0; for(const id in live){ live[id].b.free(); delete live[id]; } R=null; document.querySelectorAll('canvas.bp').forEach(c => { const i=document.createElement('img'); i.className=c.className; Object.assign(i.dataset,c.dataset); i.alt=''; i.draggable=false; c.replaceWith(i); }); fillPics(); }
const shown = e => { const r=e.getBoundingClientRect(); return r.width>8&&r.bottom>0&&r.top<innerHeight&&r.right>0&&r.left<innerWidth?r:null; };
function look(t){                                             // which birds are on screen now. A card that has just been drawn again keeps its bird, and the bird its pose
  seen=t; list=[]; const dp=Math.min(2,devicePixelRatio||1);
  for(const e of document.querySelectorAll('img.bp[src],canvas.bp')){
    if(list.length>=MAX) break; const r=shown(e), id=e.dataset.bird; if(!r) continue;
    let l=live[id]; if(!l){ l=live[id]={b:BIRDS.make(id),ok:false}; l.b.obj.visible=false; scene.add(l.b.obj); l.b.ready.then(v => { l.ok=v; }); } l.t=t; if(!l.ok||!l.b.box) continue;
    let c=e; if(e.tagName==='IMG'){ c=document.createElement('canvas'); c.className=e.className; Object.assign(c.dataset,e.dataset); c.setAttribute('aria-hidden','true'); e.replaceWith(c); }
    const w=Math.min(700,Math.round(c.clientWidth*dp)), h=Math.min(700,Math.round(c.clientHeight*dp)); if(!w||!h) continue; if(c.width!==w||c.height!==h){ c.width=w; c.height=h; } list.push({c,l,w,h,g:c.getContext('2d')});
  }
  for(const id in live) if(t-live[id].t>4000){ live[id].b.free(); delete live[id]; }
}
function draw(){                                              // fill the surface row by row; when it's full, hand the pieces out and begin again
  let x=0, y=0, row=0, part=[]; const out=() => { for(const p of part){ p.g.clearRect(0,0,p.w,p.h); p.g.drawImage(R.domElement,p.x,SIZE-p.y-p.h,p.w,p.h,0,0,p.w,p.h); } part=[]; x=y=row=0; }, wipe=() => { R.setScissor(0,0,SIZE,SIZE); R.clear(); };
  wipe();
  for(const p of list){
    if(x+p.w>SIZE){ x=0; y+=row; row=0; } if(y+p.h>SIZE){ out(); wipe(); }
    const [bx,by,bw,bh]=p.l.b.box, k=Math.max(bw/p.w,bh/p.h)*1.07, cx=bx+bw/2, cy=by+bh/2; cam.left=cx-k*p.w/2; cam.right=cx+k*p.w/2; cam.bottom=cy-k*p.h/2; cam.top=cy+k*p.h/2; cam.updateProjectionMatrix();
    p.l.b.obj.visible=true; R.setViewport(x,y,p.w,p.h); R.setScissor(x,y,p.w,p.h); R.render(scene,cam); p.l.b.obj.visible=false; part.push({...p,x,y}); x+=p.w; row=Math.max(row,p.h);
  }
  out();
}
function frame(t){
  raf=0; if(off) return; if(document.hidden){ last=0; return; } if(t-last<1000/FPS-4){ raf=requestAnimationFrame(frame); return; }
  const dt=last?Math.min(.06,(t-last)/1000):.03; last=t; if(t-seen>240||list.some(p => !p.c.isConnected)) look(t);
  if(!list.length&&!Object.keys(live).length){ last=0; return; }
  try{ BIRDS.alone(() => { new Set(list.map(p => p.l)).forEach(l => l.b.tick(dt)); draw(); }); }catch(e){ console.warn('Cards stay still',e); return stop(); }
  raf=requestAnimationFrame(frame);
}
function wake(){ if(off||raf||BIRDS.still||document.hidden||!document.querySelector('.bp')||!start()) return; seen=0; raf=requestAnimationFrame(frame); }
document.addEventListener('visibilitychange',() => { if(!document.hidden) wake(); }); addEventListener('scroll',() => { seen=0; wake(); },{capture:true,passive:true});
return {wake,sing:(id,s) => { const l=live[id]; if(l) l.b.sing(s||1.4); },hop:id => { const l=live[id]; if(l) l.b.hop(); },get on(){ return !!raf; },get n(){ return list.length; },stop};
})();
