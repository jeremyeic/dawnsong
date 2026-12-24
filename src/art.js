// ===== ART: every bird is painted from a short description of its build, colours and markings. Drawn in code, all ours. =====
const ART = (() => {
// b body [half length, half depth, lean], n neck [forward, up, bend, thickness], h head radius, k beak [kind, length, colour], t tail [length, width, kind],
// l leg length, lc leg colour, c colours {k back, y belly, r breast, h head, w wing, e wing edge, t tail}, m markings, i eye colour
const SP = {
 '01':{b:[33,22,28],n:[24,22,0,15],h:15,k:['cone',13,'#e9d3bd'],t:[34,9,'fork'],l:17,lc:'#b98a72',c:{k:'#b98855',y:'#f6ece0',r:'#d9b48c',h:'#f8f0e6',w:'#26221f',e:'#f7c325',t:'#26221f'},m:[['face','#c8252b'],['cap','#25201e'],['bar','#f7c325']]},
 '02':{b:[27,20,34],n:[20,19,0,14],h:14,k:['thin',14,'#8a6a4a'],t:[24,8,'cock'],l:18,lc:'#a9775a',c:{k:'#8d5630',y:'#d9b48c',r:'#c99b70',h:'#95603a',w:'#7a4726',e:'#c18c5e',t:'#7a4726'},m:[['brow','#ecd3ae'],['barred','#5a3218']]},
 '03':{b:[33,21,30],n:[24,22,0,14],h:14,k:['thin',13,'#7d6248'],t:[38,10,'round'],l:21,lc:'#b08a75',c:{k:'#9a6840',y:'#ece0cd',r:'#d9c3a4',h:'#96683f',w:'#86552f',e:'#b98757',t:'#b4552a'},m:[['open','#c4574a']]},
 '04':{b:[40,25,52],n:[20,34,0,21],h:18,k:['hook',12,'#5c6670'],t:[36,14,'square'],l:15,lc:'#e2b32c',c:{k:'#4f6178',y:'#f3efe6',r:'#f6ead6',h:'#33414f',w:'#465a72',e:'#6e849b',t:'#52657a'},m:[['moustache','#2a3541'],['barred','#5b6470'],['ring','#edc63d']]},
 '05':{b:[29,21,42],n:[20,24,0,17],h:17,k:['dagger',34,'#20242a'],t:[13,9,'square'],l:9,lc:'#e0532f',c:{k:'#1593b8',y:'#ea7a2c',r:'#ee8631',h:'#0f7ea6',w:'#0c6f93',e:'#5fd6e8',t:'#1280a8'},m:[['throat','#fbf4e8'],['cheek','#ee8631'],['spots','#8fe6f0']]},
 '06':{b:[30,24,32],n:[20,22,0,17],h:16,k:['thin',11,'#4a3b30'],t:[30,9,'square'],l:22,lc:'#8a5f49',c:{k:'#8b7350',y:'#f1ebe0',r:'#e5682a',h:'#8b7350',w:'#7a6343',e:'#a78e68',t:'#7a6343'},m:[['bib','#e5682a']]},
 '07':{b:[42,27,28],n:[28,26,0,20],h:19,k:['stout',17,'#34302f'],t:[44,14,'square'],l:22,lc:'#a07a66',c:{k:'#c59a86',y:'#dcbfae',r:'#cfa592',h:'#d3ad9b',w:'#2b2a30',e:'#f3efe8',t:'#25242a'},m:[['moustache','#25242a'],['patch','#3f8fdb'],['streakcap','#4a3b36']]},
 '08':{b:[27,20,32],n:[18,20,0,16],h:15,k:['cone',8,'#3b4048'],t:[27,8,'square'],l:15,lc:'#5b7486',c:{k:'#8fae5a',y:'#f4d94a',r:'#f3d743',h:'#fbf8ef',w:'#3f86c4',e:'#f4f2ea',t:'#4a8fca'},m:[['cap','#3a86cc'],['stripe','#22344c'],['bar','#f7f5ec']]},
 '09':{b:[36,21,30],n:[27,24,0,14],h:14,k:['curve',36,'#4d4239'],t:[36,11,'square'],l:15,lc:'#7b6a5c',c:{k:'#e2a274',y:'#f3e0cd',r:'#e3a578',h:'#e2a274',w:'#24201f',e:'#f6f0e6',t:'#24201f'},m:[['fan','#e8a878'],['zebra','#f8f3ea']]},
 '0a':{b:[29,21,28],n:[20,19,0,17],h:15,k:['cone',11,'#3d3732'],t:[29,9,'square'],l:15,lc:'#b48770',c:{k:'#9a6a42',y:'#dcd4c8',r:'#cfc6b9',h:'#8f8a86',w:'#8a5830',e:'#e3c9a2',t:'#5f4632'},m:[['bib2','#2a2522'],['nape','#8a4c26'],['streaks','#3c2718'],['bar','#f2ead9']]},
 '0b':{b:[54,31,12],n:[34,44,-10,14],h:14,k:['stout',14,'#23262b'],t:[23,14,'round'],l:29,lc:'#25282c',c:{k:'#8b98a4',y:'#eceef0',r:'#1f2226',h:'#f6f1df',w:'#7f8e9b',e:'#dfe6eb',t:'#22262b'},m:[['blackneck','#1f2226'],['barred2','#3b454e']]},
 '0c':{b:[36,26,62],n:[8,37,0,26],h:25,k:['tiny',6,'#e8cfae'],t:[20,14,'square'],l:21,lc:'#e9dcc8',c:{k:'#dba95c',y:'#fdf8ee',r:'#fbf3e4',h:'#e0b26a',w:'#d39f52',e:'#f3dcae',t:'#dcab60'},m:[['disc','#fffaf0'],['spots','#8f7c66']],i:'#1b1512'},
 '0d':{b:[42,25,18],n:[29,27,0,15],h:15,k:['stout',12,'#25282c'],t:[25,13,'square'],l:33,lc:'#a8584c',c:{k:'#2f6b57',y:'#fbf8f1',r:'#1d2326',h:'#f3efe4',w:'#2a5f55',e:'#7b5a94',t:'#f1ece0'},m:[['cap','#1d2326'],['wisp','#1d2326'],['chest','#1d2326']]},
 '0e':{b:[41,20,14],n:[29,31,-7,11],h:12,k:['up',41,'#1b1c1f'],t:[20,10,'square'],l:50,lc:'#8fa9ba',c:{k:'#f7f7f4',y:'#ffffff',r:'#fbfbf8',h:'#fafaf6',w:'#f2f2ee',e:'#1f2125',t:'#f3f3ef'},m:[['cap','#1b1c1f'],['nape','#1b1c1f'],['band','#1f2125']]},
 '0f':{b:[40,25,30],n:[26,25,0,18],h:17,k:['stout',18,'#1b1c20'],t:[74,13,'wedge'],l:25,lc:'#1f2024',c:{k:'#1d2026',y:'#fbfaf6',r:'#1b1e24',h:'#1b1e24',w:'#1f3d63',e:'#f8f7f2',t:'#1c5a57'},m:[['shoulder','#fbfaf6'],['chest','#1b1e24']]},
 '0g':{b:[36,23,48],n:[18,31,0,20],h:18,k:['parrot',14,'#f0502c'],t:[46,11,'wedge'],l:10,lc:'#77716a',c:{k:'#3da24a',y:'#2f4fc2',r:'#f2672a',h:'#2b58cf',w:'#2f9645',e:'#8fd64a',t:'#49b04c'},m:[['collar','#c9e04a'],['scales','#e33b2c']],i:'#d8331f'},
 '0h':{b:[33,23,34],n:[21,24,0,17],h:15,k:['stout',10,'#2b2726'],t:[27,10,'tip'],l:12,lc:'#3b3634',c:{k:'#b8917a',y:'#d6b7a2',r:'#c69c84',h:'#c98f6d',w:'#57505a',e:'#f4d649',t:'#6c6670'},tip:'#f6d63e',m:[['crest','#c98f6d'],['mask','#221e1f'],['bib2','#221e1f'],['wax','#e2382f']]},
 '0i':{b:[31,20,-20],n:[24,2,0,16],h:15,k:['dagger',17,'#4d5a66'],t:[17,10,'square'],l:13,lc:'#a98a68',c:{k:'#6f8fae',y:'#e8b489',r:'#f0c9a2',h:'#6f8fae',w:'#5f7f9e',e:'#93aec7',t:'#4b6480'},m:[['stripe','#1f2429'],['throat','#fbf5ea']]},
 '0j':{b:[49,31,22],n:[29,31,0,17],h:15,k:['stout',11,'#ec9a4b'],t:[44,16,'tip'],l:17,lc:'#cf5a62',c:{k:'#8795a5',y:'#d2cfd4',r:'#c99aa6',h:'#8697a8',w:'#7b8a9a',e:'#f4f3ef',t:'#6f7d8b'},m:[['neckpatch','#f7f5ef'],['bar','#f4f3ef'],['sheen','#5faa8c']],i:'#efe08a'},
 '0k':{b:[42,20,20],n:[25,23,0,14],h:14,k:['thin',14,'#4c4a44'],t:[56,12,'tip'],l:11,lc:'#e6b730',c:{k:'#7c8b9a',y:'#f6f4ee',r:'#93a1ae',h:'#8392a1',w:'#6a7988',e:'#93a1ae',t:'#4b5763'},m:[['barred','#5a6672'],['ring','#f0c93c']],i:'#efc43a'},
 '0l':{b:[51,30,26],n:[32,30,0,24],h:20,k:['stout',28,'#17181c'],t:[49,17,'wedge'],l:27,lc:'#17181c',c:{k:'#20222b',y:'#262833',r:'#23252f',h:'#1e2029',w:'#1b1d26',e:'#47527a',t:'#1b1d26'},m:[['beard','#343849'],['sheen','#5b6fae']]},
 '0m':{b:[33,16,24],n:[23,17,0,14],h:13,k:['tiny',7,'#1d2026'],t:[68,9,'stream'],l:7,lc:'#3b3533',c:{k:'#20396f',y:'#f7ecdd',r:'#f4e3cd',h:'#1e3566',w:'#1b2f5c',e:'#4a6cb4',t:'#1b2d57'},m:[['bib','#a8402a'],['chest','#1e3566'],['sheen','#6d8fdd']]},
 '0n':{b:[38,24,26],n:[25,23,0,17],h:16,k:['thin',19,'#f2a01e'],t:[46,13,'round'],l:24,lc:'#4b3d35',c:{k:'#24232a',y:'#2b2a32',r:'#28272f',h:'#212027',w:'#1d1c23',e:'#42404e',t:'#1c1b22'},m:[['ring','#f2a01e']]},
 '0o':{b:[35,25,58],n:[13,34,0,20],h:19,k:['cone',13,'#f3cf3a'],t:[112,11,'plume'],l:9,lc:'#8b7a5e',c:{k:'#0f9c6d',y:'#d8262f',r:'#0fa874',h:'#12a971',w:'#0c8a63',e:'#5fe0ae',t:'#12a77c'},m:[['fluff','#1cb981'],['scales','#7af0c4']]},
 '0p':{b:[38,17,12],n:[27,18,0,13],h:13,k:['dagger',21,'#cf2f2b'],t:[62,8,'stream'],l:9,lc:'#cf2f2b',c:{k:'#c8d2da',y:'#eff2f4',r:'#e3e9ed',h:'#f4f6f7',w:'#b6c3cd',e:'#eef2f4',t:'#f4f6f7'},m:[['cap','#1d2024']]},
 '0q':{b:[56,29,8],n:[36,33,-5,16],h:18,k:['duck',25,'#e6c63c'],t:[21,12,'curl'],l:17,lc:'#ef7a2c',c:{k:'#a59c92',y:'#dcd8d1',r:'#6d3f2a',h:'#15714c',w:'#a69a8d',e:'#4a62c2',t:'#2a2827'},m:[['collar','#f7f5ee'],['patch','#4b63c9'],['sheen','#4fd6a0']]},
 '0r':{b:[51,27,20],n:[36,55,-12,12],h:15,k:['dagger',50,'#dd3f2a'],t:[23,14,'square'],l:62,lc:'#dd4a34',c:{k:'#fbfaf5',y:'#ffffff',r:'#fdfcf8',h:'#fdfcf8',w:'#f4f3ee',e:'#1d1e22',t:'#f6f5f0'},m:[['band','#1d1e22'],['ring','#1d1e22']]},
 '0s':{b:[46,26,50],n:[24,38,0,21],h:18,k:['hook',15,'#25282d'],t:[36,15,'square'],l:21,lc:'#c9d2d8',c:{k:'#5f4632',y:'#fbf7ee',r:'#efe3d0',h:'#fbf6ec',w:'#553d2b',e:'#8d6d50',t:'#6c523d'},m:[['stripe','#4a3525'],['crest2','#5f4632'],['ring','#f0cf3a']],i:'#f0cf3a'},
 '0t':{b:[34,22,30],n:[23,22,0,15],h:14,k:['dagger',18,'#efc64a'],t:[21,10,'square'],l:20,lc:'#b9705a',c:{k:'#2b3040',y:'#2d3244',r:'#2f3a4e',h:'#2a3346',w:'#2f2e38',e:'#a87d52',t:'#2b2a33'},m:[['spots','#ece2c4'],['sheen','#8a5fc9'],['sheen2','#3fbf95']]},
 '0u':{b:[55,29,16],n:[39,64,-14,11],h:13,k:['dagger',27,'#8f8a72'],t:[36,21,'bustle'],l:66,lc:'#2f3237',c:{k:'#a3aeb8',y:'#b9c2ca',r:'#adb7c0',h:'#23262b',w:'#96a2ad',e:'#3a4048',t:'#4a525b'},m:[['blackneck2','#23262b'],['nape','#f6f5f0'],['crown','#c93431']],i:'#d9612d'},
 '0v':{b:[37,30,64],n:[6,37,0,30],h:28,k:['tiny',7,'#d9c98d'],t:[17,14,'square'],l:12,lc:'#cbb89c',c:{k:'#86603c',y:'#e6d3b4',r:'#d8bd95',h:'#8d6641',w:'#75512f',e:'#dec59c',t:'#7a5635'},m:[['disc','#c9aa7e'],['streaks','#50341c'],['spots','#efdcb6']],i:'#1a120e'},
 '0w':{b:[45,16,6],n:[26,9,0,18],h:14,k:['tiny',6,'#38302a'],t:[41,12,'round'],l:4,lc:'#8a7360',c:{k:'#8b7763',y:'#a8937b',r:'#947f69',h:'#86725d',w:'#75614e',e:'#cbb698',t:'#7e6a56'},m:[['streaks','#3a2d23'],['spots','#dccaae'],['throat','#efe5d1']],i:'#17110d'},
 '0x':{b:[33,20,36],n:[21,23,0,15],h:14,k:['cone',9,'#e9a8a0'],t:[34,10,'tip'],l:11,lc:'#77706a',c:{k:'#8a8272',y:'#f0ece2',r:'#e4dfd3',h:'#6f6a60',w:'#756c5a',e:'#d8c35a',t:'#6b6252'},m:[['cheek','#f7f4ec'],['throat','#23211f'],['shoulder','#e6c93c']]},
};
const R = Math.PI/180, f = n => +n.toFixed(1);
function mix(a,b,t){ const p=s => [1,3,5].map(i => parseInt(s.slice(i,i+2),16)), x=p(a), y=p(b); return '#'+x.map((v,i) => Math.round(v+(y[i]-v)*t).toString(16).padStart(2,'0')).join(''); }
function hull(a,b){                                         // the skin round two circles [x,y,r]
  const dx=b[0]-a[0], dy=b[1]-a[1], d=Math.hypot(dx,dy)||1, g=Math.atan2(dy,dx), q=Math.acos(Math.max(-1,Math.min(1,(a[2]-b[2])/d))), P=(c,t) => f(c[0]+c[2]*Math.cos(t))+' '+f(c[1]+c[2]*Math.sin(t));
  return `M${P(a,g+q)}L${P(b,g+q)}L${P(b,g-q)}L${P(a,g-q)}Z`; }
const circ = ([x,y,r]) => `M${f(x-r)} ${f(y)}a${f(r)} ${f(r)} 0 1 0 ${f(2*r)} 0a${f(r)} ${f(r)} 0 1 0 ${f(-2*r)} 0Z`;
let uid=0;
function bird(id){                                          // the bird alone, facing right, standing at 0,0
  const s=SP[id]; if(!s) return ''; const u='a'+(++uid), c=s.c, M=Object.fromEntries(s.m), [L,D,lean]=s.b, a=-lean*R, ca=Math.cos(a), sa=Math.sin(a);
  const T=(x,y) => [x*ca-y*sa, x*sa+y*ca], cy=-s.l-D*.93, at=(x,y) => { const [p,q]=T(x,y); return [p,q+cy]; }, pt=(x,y) => at(x,y).map(f).join(' ');
  const sh=at(L*.36,0), H=[sh[0]+s.n[0]*.72, sh[1]-s.n[1]], N=24, chain=[];
  for(let i=0;i<=N;i++){ const t=i/N, bx=(sh[0]+H[0])/2+s.n[2]*2, by=(sh[1]+H[1])/2, r=D*.9+(s.n[3]*.8-D*.9)*Math.min(1,t*1.7), x=(1-t)**2*sh[0]+2*t*(1-t)*bx+t*t*H[0], y=(1-t)**2*sh[1]+2*t*(1-t)*by+t*t*H[1]; chain.push([x,y,t>.86?Math.max(r,s.h*.86):r]); }
  const body=[[...at(-L*.62,D*.02),D*.56],[...at(-L*.24,0),D*.92],[...at(L*.16,0),D],[...sh,D*.9]], sk=[...body,...chain,[...H,s.h]];
  const skin=sk.map(circ).join('')+sk.slice(1).map((q,i) => hull(sk[i],q)).join(''), [hx,hy]=H, h=s.h;
  // tail
  const [tl,tw,tk]=s.t, up=tk==='cock'?1.15:0, tb=at(-L*.72,-D*.05), td=(l,w) => { const g=Math.PI-(-a)+up, x=tb[0]+l*Math.cos(g), y=tb[1]+l*Math.sin(g)*-1*(up?1:-1)*(up?1:1); return up?[tb[0]-l*.45+w*.6,tb[1]-l*.95+w*.3]:[tb[0]-l*ca-w*sa*-1, tb[1]-l*sa+w*ca]; };
  const feather=(l,w0,w1,col) => { const e=td(l,w1), r=td(0,w0), r2=td(0,w0+tw*.7), e2=td(l*.94,w1+tw*.42); return `<path d="M${r.map(f).join(' ')}Q${td(l*.6,w1-tw*.16).map(f).join(' ')} ${e.map(f).join(' ')}Q${td(l*1.03,w1+tw*.22).map(f).join(' ')} ${e2.map(f).join(' ')}Q${td(l*.5,w1+tw*.7).map(f).join(' ')} ${r2.map(f).join(' ')}Z" fill="${col}" stroke="${mix(col,'#000000',.32)}" stroke-width=".6"/>`; };
  let tail=''; const nF=5; for(let i=0;i<nF;i++){ const o=(i-2)/2, len=tl*({fork:.8+.2*Math.abs(o),stream:Math.abs(o)===1?1:.42,wedge:1-.2*Math.abs(o),plume:Math.abs(o)<.6?1-.1*Math.abs(o):.34,round:1-.08*Math.abs(o)}[tk]||1); tail+=feather(len,o*tw*.3-tw*.3,o*tw*(tk==='stream'||tk==='fork'?1:tk==='bustle'?1.2:.6)-tw*.2,mix(c.t,i%2?'#ffffff':'#000000',.07)); }
  if(tk==='tip') for(let i=0;i<5;i++){ const o=(i-2)/2, y=o*tw*.6-tw*.2+tw*.1; tail+=`<path d="M${td(tl*.84,y).map(f).join(' ')}L${td(tl*.97,y).map(f).join(' ')}" stroke="${s.tip||'#f3efe6'}" stroke-width="${f(tw*.36)}" stroke-linecap="round"/>`; }
  // folded wing: coverts, then long feathers toward the tail
  const wp=[[L*.5,-D*.5],[-L*.1,-D*.98],[-L*1.02,-D*.34],[-L*1.16,D*.04],[-L*.36,D*.52],[L*.36,D*.36]].map(([x,y]) => pt(x,y)), wing=`M${wp[0]}C${wp[1]} ${pt(-L*.7,-D*.7)} ${wp[2]}L${wp[3]}C${pt(-L*.7,D*.34)} ${wp[4]} ${pt(0,D*.6)}C${pt(L*.3,D*.6)} ${pt(L*.58,D*.12)} ${wp[0]}Z`;
  let fe=''; for(let i=0;i<7;i++){ const y=D*(-.34+.13*i); fe+=`<path d="M${pt(L*(.02-.03*i),y+D*.04)}Q${pt(-L*.5,y+D*.06)} ${pt(-L*(1.14-.09*i),-D*.12+D*.075*i)}" fill="none" stroke="${i%2?mix(c.w,'#000000',.4):c.e}" stroke-width="${i%2?1:1.3}" opacity="${i%2?.75:.65}"/>`; }
  let sc=''; for(let r=0;r<4;r++) for(let j=0;j<6;j++) sc+=`<path d="M${pt(L*(.44-.15*r),D*(-.5+.19*j))}q-3.500 1.300 -4 4.600" fill="none" stroke="${mix(c.w,'#ffffff',.42)}" stroke-width=".9" opacity=".5"/>`;
  const has=k => M[k], hp=(x,y) => f(hx+x*h)+' '+f(hy+y*h); let head='', on='', wg='', late='';
  if(has('blackneck')||has('blackneck2')) on+=chain.slice(has('blackneck')?0:9,24).map(q => `<circle cx="${f(q[0])}" cy="${f(q[1])}" r="${f(q[2]+1)}" fill="${M.blackneck||M.blackneck2}"/>`).join('');
  if(has('collar')){ const q=chain[15]; on+=`<path d="M${f(q[0]-q[2])} ${f(q[1]-2)}Q${f(q[0])} ${f(q[1]+7)} ${f(q[0]+q[2]+3)} ${f(q[1]+1)}" stroke="${M.collar}" stroke-width="5" fill="none"/>`; }
  if(has('bib')) on+=`<path d="M${hp(.2,-.62)}Q${hp(1.4,-.3)} ${hp(1.2,.6)}L${pt(L*1.05,D*.7)}Q${pt(L*.6,D*.98)} ${pt(L*.42,D*.42)}Q${hp(-.7,1.2)} ${hp(-.12,.1)}Z" fill="${M.bib}"/>`;
  if(has('open')) late+=`<path d="M${hp(.86,.02)}l9 -4.500l-3 5.500l2 5z" fill="${M.open}"/>`;
  if(has('chest')) on+=`<path d="M${hp(-.4,.9)}L${hp(1.2,.6)}L${pt(L*1.25,-D*.1)}Q${pt(L*1.02,D*.72)} ${pt(L*.5,D*.5)}Z" fill="${M.chest}"/>`;
  if(has('cap')) head+=`<path d="M${hp(-1.1,.05)}Q${hp(-.6,-.18)} ${hp(1.05,-.1)}L${hp(1.1,-1.2)}L${hp(-1.1,-1.2)}Z" fill="${M.cap}"/>`;
  if(has('face')) head+=`<ellipse cx="${f(hx+h*.62)}" cy="${f(hy+h*.1)}" rx="${f(h*.56)}" ry="${f(h*.74)}" fill="${M.face}"/>`;
  if(has('cheek')) head+=`<ellipse cx="${f(hx-h*.2)}" cy="${f(hy+h*.36)}" rx="${f(h*.56)}" ry="${f(h*.3)}" fill="${M.cheek}"/>`;
  if(has('throat')) head+=`<ellipse cx="${f(hx+h*.42)}" cy="${f(hy+h*.84)}" rx="${f(h*.55)}" ry="${f(h*.36)}" fill="${M.throat}"/>`;
  if(has('stripe')||has('mask')) head+=`<path d="M${hp(1.05,.02)}Q${hp(.3,-.3)} ${hp(-1.1,.12)}L${hp(-1.05,.4)}Q${hp(.2,.12)} ${hp(1.05,.22)}Z" fill="${M.stripe||M.mask}"/>`;
  if(has('moustache')) head+=`<path d="M${hp(.7,.18)}Q${hp(.52,.9)} ${hp(.16,1.05)}Q${hp(-.02,.66)} ${hp(.22,.14)}Z" fill="${M.moustache}"/>`;
  if(has('brow')) head+=`<path d="M${hp(.8,-.2)}Q${hp(.1,-.62)} ${hp(-.9,-.16)}" stroke="${M.brow}" stroke-width="2.600" fill="none"/>`;
  if(has('bib2')) head+=`<ellipse cx="${f(hx+h*.56)}" cy="${f(hy+h*.86)}" rx="${f(h*.42)}" ry="${f(h*.44)}" fill="${M.bib2}"/>`;
  if(has('nape')) head+=`<path d="M${hp(-.3,-.95)}Q${hp(-1.5,-.3)} ${hp(-1.1,1.3)}L${hp(-.5,1.2)}Q${hp(-.8,.1)} ${hp(-.1,-.6)}Z" fill="${M.nape}"/>`;
  if(has('crown')) head+=`<ellipse cx="${f(hx)}" cy="${f(hy-h*.8)}" rx="${f(h*.55)}" ry="${f(h*.26)}" fill="${M.crown}"/>`;
  if(has('streakcap')) for(let i=0;i<5;i++) head+=`<path d="M${hp(.4-.24*i,-.92)}l-2 5" stroke="${M.streakcap}" stroke-width="1.300"/>`;
  if(has('neckpatch')){ const q=chain[12]; on+=`<ellipse cx="${f(q[0]-q[2]*.4)}" cy="${f(q[1])}" rx="7" ry="4.500" fill="${M.neckpatch}" transform="rotate(-50 ${f(q[0])} ${f(q[1])})"/>`; }
  let seed=7; const rn=() => (seed=(seed*16807)%2147483647)/2147483647, dots=(col,n,r,op) => Array.from({length:n},() => { const [x,y]=at(L*(rn()*1.7-.95),D*(rn()*1.7-.85)); return `<circle cx="${f(x)}" cy="${f(y)}" r="${f(r*(.6+rn()*.7))}" fill="${col}" opacity="${op}"/>`; }).join('');
  if(has('barred')) for(let i=0;i<8;i++) on+=`<path d="M${pt(L*(.7-.2*i),D*.34)}Q${pt(L*(.66-.2*i),D*.8)} ${pt(L*(.5-.2*i),D*1.05)}" stroke="${M.barred}" stroke-width="1.500" fill="none" opacity=".6"/>`;
  if(has('streaks')) for(let i=0;i<26;i++){ const [x,y]=at(L*(rn()*1.7-.9),D*(rn()*1.6-.8)); wg+=`<path d="M${f(x)} ${f(y)}l-4.500 1.800" stroke="${M.streaks}" stroke-width="1.700" stroke-linecap="round" opacity=".7"/>`; }
  if(has('spots')) wg+=dots(M.spots,30,1.5,.9); if(has('scales')) on+=dots(M.scales,24,1.8,.5);
  if(has('bar')) wg+=`<path d="M${pt(L*.12,-D*.62)}Q${pt(-L*.06,-D*.05)} ${pt(-L*.05,D*.48)}" stroke="${M.bar}" stroke-width="5" fill="none"/>`;
  if(has('band')) wg+=`<path d="M${pt(-L*.2,-D*.2)}L${pt(-L*1.2,-D*.1)}L${pt(-L*.5,D*.6)}Z" fill="${M.band}"/>`;
  if(has('zebra')||has('barred2')) for(let i=0;i<6;i++) wg+=`<path d="M${pt(L*(.24-.2*i),-D*.9)}L${pt(L*(.1-.2*i),D*.6)}" stroke="${M.zebra||M.barred2}" stroke-width="3.200" opacity=".85"/>`;
  if(has('patch')) wg+=`<path d="M${pt(L*.02,D*.12)}L${pt(-L*.34,D*.08)}L${pt(-L*.36,D*.46)}L${pt(0,D*.52)}Z" fill="${M.patch}"/>`;
  if(has('shoulder')) wg+=`<ellipse cx="${pt(L*.22,-D*.2).split(' ')[0]}" cy="${pt(L*.22,-D*.2).split(' ')[1]}" rx="${f(L*.3)}" ry="${f(D*.24)}" fill="${M.shoulder}" transform="rotate(${-lean} ${pt(L*.22,-D*.2)})"/>`;
  if(has('wax')) for(let i=0;i<4;i++) wg+=`<circle cx="${pt(-L*(.3+.1*i),D*(.34-.05*i)).split(' ')[0]}" cy="${pt(-L*(.3+.1*i),D*(.34-.05*i)).split(' ')[1]}" r="1.900" fill="${M.wax}"/>`;
  let back='';                                              // crests stand behind the head
  if(has('crest')) back+=`<path d="M${hp(.6,-.7)}Q${hp(-.6,-1.9)} ${hp(-1.9,-1.5)}Q${hp(-1.3,-.7)} ${hp(-.8,.1)}Z" fill="${M.crest}"/>`;
  if(has('crest2')) back+=`<path d="M${hp(-.2,-.8)}L${hp(-1.5,-.7)}L${hp(-1.1,-.1)}L${hp(-1.4,.4)}L${hp(-.6,.6)}Z" fill="${M.crest2}"/>`;
  if(has('wisp')) back+=`<path d="M${hp(-.2,-.8)}Q${hp(-1.6,-1.2)} ${hp(-2.5,-2)}Q${hp(-1.7,-.8)} ${hp(-.7,-.2)}Z" fill="${M.wisp}"/>`;
  if(has('fluff')) back+=`<path d="M${hp(1.05,-.2)}Q${hp(1,-1.5)} ${hp(-.1,-1.35)}Q${hp(-1.3,-1.2)} ${hp(-1,.1)}Z" fill="${M.fluff}"/>`;
  if(has('fan')) for(let i=0;i<7;i++){ const g=(-62-i*17)*R, x=hx+Math.cos(g)*h*2.5, y=hy+Math.sin(g)*h*2.5; back+=`<path d="M${hp(-.1,-.2)}L${f(x)} ${f(y)}" stroke="${M.fan}" stroke-width="6" stroke-linecap="round"/><circle cx="${f(x)}" cy="${f(y)}" r="3.200" fill="#231d1b"/>`; }
  // beak
  const [bk,bl,bc]=s.k, bx=hx+h*.62, by=hy+h*.1, bd=mix(bc,'#000000',.35), P=d => `<path d="${d}" fill="${bc}" stroke="${bd}" stroke-width=".7" stroke-linejoin="round"/>`, bw={cone:h*.42,stout:h*.34,thin:h*.2,dagger:h*.27,duck:h*.34,hook:h*.42,parrot:h*.52,tiny:h*.2,up:h*.16,curve:h*.17}[bk];
  let beak = bk==='curve' ? P(`M${f(bx)} ${f(by-bw)}Q${f(bx+bl*.6)} ${f(by-bw)} ${f(bx+bl)} ${f(by+bl*.36)}Q${f(bx+bl*.5)} ${f(by+bw*1.4)} ${f(bx)} ${f(by+bw)}Z`)
    : bk==='up' ? P(`M${f(bx)} ${f(by-bw)}Q${f(bx+bl*.6)} ${f(by+bw)} ${f(bx+bl)} ${f(by-bl*.2)}Q${f(bx+bl*.6)} ${f(by+bw*2.6)} ${f(bx)} ${f(by+bw)}Z`)
    : bk==='hook'||bk==='parrot' ? P(`M${f(bx-2)} ${f(by-bw)}Q${f(bx+bl*1.3)} ${f(by-bw)} ${f(bx+bl*1.15)} ${f(by+bw*1.5)}Q${f(bx+bl*.6)} ${f(by+bw*.5)} ${f(bx-2)} ${f(by+bw*.7)}Z`)
    : bk==='duck' ? P(`M${f(bx-3)} ${f(by-bw)}Q${f(bx+bl*.4)} ${f(by-bw*.1)} ${f(bx+bl)} ${f(by+bw*.1)}Q${f(bx+bl*1.12)} ${f(by+bw)} ${f(bx+bl*.8)} ${f(by+bw*1.1)}L${f(bx-3)} ${f(by+bw)}Z`)
    : P(`M${f(bx-1)} ${f(by-bw)}Q${f(bx+bl*.5)} ${f(by-bw*.7)} ${f(bx+bl)} ${f(by+bw*.2)}Q${f(bx+bl*.5)} ${f(by+bw*.9)} ${f(bx-1)} ${f(by+bw)}Z`)+(bk==='tiny'?'':`<path d="M${f(bx)} ${f(by+.5)}L${f(bx+bl*.86)} ${f(by+bw*.2)}" stroke="${bd}" stroke-width=".8"/>`);
  // eyes
  const eye=(x,y,r) => `<circle cx="${f(x)}" cy="${f(y)}" r="${f(r*1.34)}" fill="${M.ring||s.i||mix(c.h,'#000000',.45)}"/><circle cx="${f(x)}" cy="${f(y)}" r="${f(r)}" fill="#100d10"/><circle cx="${f(x+r*.34)}" cy="${f(y-r*.4)}" r="${f(r*.36)}" fill="#fff"/><circle cx="${f(x-r*.3)}" cy="${f(y+r*.4)}" r="${f(r*.18)}" fill="#ffdca0" opacity=".8"/>`;
  let eyes=eye(hx+h*.32,hy-h*.14,Math.max(2.5,h*.19));
  if(has('disc')){ const d=M.disc, o=x => `<ellipse cx="${f(hx+x*h)}" cy="${f(hy+h*.06)}" rx="${f(h*.53)}" ry="${f(h*.74)}" fill="${d}" stroke="${mix(d,'#6b4522',.5)}" stroke-width="1.300"/>`; head+=o(-.24)+o(.5); eyes=eye(hx-h*.17,hy-h*.04,h*.17)+eye(hx+h*.46,hy-h*.04,h*.17); beak=`<path d="M${hp(.05,.08)}Q${hp(.17,-.04)} ${hp(.28,.08)}Q${hp(.24,.42)} ${hp(.16,.5)}Q${hp(.08,.42)} ${hp(.05,.08)}Z" fill="${bc}" stroke="${bd}" stroke-width=".7"/>`; }
  // legs
  const leg=(x,o) => { const [x0]=at(x,D*.8); return `<g stroke="${mix(s.lc,'#000000',o)}" stroke-width="${f(Math.max(2,D*.1))}" stroke-linecap="round" fill="none"><path d="M${f(x0)} ${f(-s.l-3)}L${f(x0-(s.l>28?2.5:0))} ${f(-s.l*.5)}L${f(x0+1)} 0M${f(x0-5)} 1L${f(x0+8)} 1M${f(x0+1)} 0L${f(x0+6)} 3.500"/></g>`; };
  const sheen=['sheen','sheen2'].filter(has).map((k,i) => `<ellipse cx="${f(i?sh[0]:hx)}" cy="${f(i?sh[1]:hy+h*.7)}" rx="${f(D*.8)}" ry="${f(D*.6)}" fill="${M[k]}" opacity=".45" filter="url(#${u}b)"/>`).join('');
  return `<defs><clipPath id="${u}c"><path d="${skin}"/></clipPath><clipPath id="${u}w"><path d="${wing}"/></clipPath><filter id="${u}b" x="-60%" y="-60%" width="220%" height="220%"><feGaussianBlur stdDeviation="4"/></filter>
<linearGradient id="${u}s" x1=".3" y1="0" x2=".62" y2="1"><stop offset="0" stop-color="#fff3d0" stop-opacity=".42"/><stop offset=".42" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#1b1038" stop-opacity=".42"/></linearGradient></defs>
${tail}${leg(-L*.02,.28)}${leg(L*.2,0)}${back}${has('disc')?'':beak}<path d="${skin}" fill="${c.k}" stroke="${mix(c.k,'#0a0614',.5)}" stroke-width="1.600"/>
<g clip-path="url(#${u}c)"><path d="M${pt(-L*1.3,D*.24)}Q${pt(L*.1,D*.1)} ${pt(L*1.5,-D*.5)}L${pt(L*1.7,D*2)}L${pt(-L*1.3,D*1.6)}Z" fill="${c.y}"/><ellipse cx="${pt(L*.72,D*.16).split(' ')[0]}" cy="${pt(L*.72,D*.16).split(' ')[1]}" rx="${f(D*.86)}" ry="${f(D*.9)}" fill="${c.r}" filter="url(#${u}b)"/>
${on}<circle cx="${f(hx)}" cy="${f(hy)}" r="${f(h*1.02)}" fill="${c.h}"/>${head}${sheen}</g>
<path d="${wing}" fill="${c.w}" stroke="${mix(c.w,'#000000',.45)}" stroke-width="1"/><g clip-path="url(#${u}w)">${sc}${wg}${fe}</g>
<g clip-path="url(#${u}c)"><path d="${skin}" fill="url(#${u}s)"/></g>${has('disc')?beak:''}${late}${eyes}`;
}
// how much room a bird takes, so every one fills its picture
function box(id){ const s=SP[id], [L,D]=s.b, a=s.b[2]*R, top=s.l+D*.93+L*.36*Math.sin(a)+s.n[1]+s.h*(s.m.some(q => q[0]==='fan')?2.7:1.25), right=L*.36*Math.cos(a)+s.n[0]*.72+s.h*.8+s.k[1], left=L*.72*Math.cos(a)+Math.max(D*.6,s.t[0]*Math.cos(a)), below=Math.max(4,s.t[0]*Math.sin(a)-s.l-D*.93+L*.72*Math.sin(a)); return {top,right,left,below}; }
const SKY = {c:['#1d3b3c','#6f9a6a','#f7cf8a'], m:['#3b3a5c','#c98f7a','#ffd98f'], s:['#20385a','#6fa3b4','#ffdcae']};
function scene(hab,seed){                                   // first light behind the bird: canopy, meadow or shore
  let q=seed*7919+13; const r=() => (q=(q*16807)%2147483647)/2147483647, u='s'+(++uid), k=SKY[hab]; let o='';
  if(hab==='c') for(let i=0;i<34;i++) o+=`<ellipse cx="${f(r()*200)}" cy="${f(r()*r()*96)}" rx="${f(7+r()*15)}" ry="${f(4+r()*8)}" fill="${['#173a30','#28573d','#4b7f4a','#86a955'][i%4]}" opacity="${f(.3+r()*.4)}" transform="rotate(${f(r()*70-35)} 100 40)"/>`;
  if(hab==='m') for(let i=0;i<58;i++){ const x=r()*200, h=18+r()*48; o+=`<path d="M${f(x)} 152q${f(r()*8-4)} ${f(-h*.6)} ${f(r()*16-8)} ${f(-h)}" stroke="${['#3f5a3a','#6b7f42','#b39a4c'][i%3]}" stroke-width="1.500" fill="none" opacity=".7"/>${i%5?'':`<circle cx="${f(x)}" cy="${f(152-h)}" r="${f(1.6+r()*2)}" fill="${['#f0a3b2','#fbe08a','#b9a5ea'][i%3]}"/>`}`; }
  if(hab==='s'){ for(let i=0;i<16;i++) o+=`<path d="M${f(r()*180)} ${f(108+i*2.8)}h${f(14+r()*50)}" stroke="${i%2?'#ffe3b5':'#2e5c78'}" stroke-width="${f(1+i*.09)}" opacity="${f(.2+r()*.35)}" stroke-linecap="round"/>`; for(let i=0;i<9;i++) o+=`<path d="M${f(6+r()*26+(i%2?160:0))} 152q${f(r()*6-3)} -28 ${f(r()*12-6)} ${f(-34-r()*30)}" stroke="#4d6a4a" stroke-width="2" fill="none"/>`; }
  return `<defs><linearGradient id="${u}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${k[0]}"/><stop offset=".62" stop-color="${k[1]}"/><stop offset="1" stop-color="${k[2]}"/></linearGradient><radialGradient id="${u}g"><stop offset="0" stop-color="#fff2c8" stop-opacity=".95"/><stop offset=".3" stop-color="#ffdf9a" stop-opacity=".5"/><stop offset="1" stop-color="#ffdf9a" stop-opacity="0"/></radialGradient></defs><rect width="200" height="150" fill="url(#${u})"/><circle cx="${f(130+r()*40)}" cy="${f(50+r()*22)}" r="66" fill="url(#${u}g)"/>${o}`;
}
const ground = (hab) => hab==='c' ? `<path d="M-6 136Q60 126 120 131T206 122L206 131Q150 139 110 139T-6 146Z" fill="#4a3527"/><path d="M-6 136Q60 126 120 131T206 122" stroke="#c99a62" stroke-width="1.600" fill="none" opacity=".8"/>` : hab==='m' ? `<path d="M0 134Q50 126 104 131T200 128V150H0Z" fill="#33472f"/><path d="M0 134Q50 126 104 131T200 128" stroke="#c9bf6a" stroke-width="1.500" fill="none" opacity=".7"/>` : `<path d="M30 132Q70 122 112 126T182 134Q150 144 100 143T30 132Z" fill="#5b5763"/><path d="M34 131Q70 122 112 126T178 133" stroke="#ffe0b0" stroke-width="1.600" fill="none" opacity=".8"/>`;
function picture(id,hab){                                   // a card's picture, 200 by 150
  hab=hab||C[id].beds[0]; const b=box(id), k=Math.min(116/(b.top+b.below*.4),168/(b.left+b.right),1.75), x=100+(b.left-b.right)*k/2, y=hab==='s'?128:131;
  return `<svg viewBox="0 0 200 150" preserveAspectRatio="xMidYMid slice" role="img" aria-label="${C[id].name}">${scene(hab,parseInt(id,36))}${ground(hab)}<ellipse cx="${f(x)}" cy="${y+3}" rx="${f(b.left*k*.6)}" ry="3.500" fill="#0c0a18" opacity=".3"/><g transform="translate(${f(x)} ${y}) scale(${f(k*10)/10})">${bird(id)}</g></svg>`;
}
return {bird,picture,scene,box,SP};
})();
