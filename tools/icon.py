#!/usr/bin/env python3
"""Draws src/icon.png (1024): a painted kingfisher in front of the rising sun. Needs a built index.html. icon.py [bird id]"""
import base64, functools, http.server, os, sys, threading
from playwright.sync_api import sync_playwright
R = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); ID = sys.argv[1] if len(sys.argv) > 1 else '05'
class H(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
srv = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(H, directory=R)); threading.Thread(target=srv.serve_forever, daemon=True).start()
DRAW = """async (id) => { const c=document.createElement('canvas'); c.width=c.height=1024; const g=c.getContext('2d'), T=Math.PI*2; let s=7; const rnd=() => (s=(s*16807)%2147483647)/2147483647;
  const lin=(x0,y0,x1,y1,st) => { const q=g.createLinearGradient(x0,y0,x1,y1); st.forEach(([k,v]) => q.addColorStop(k,v)); return q; }, rad=(x,y,r,st) => { const q=g.createRadialGradient(x,y,0,x,y,r); st.forEach(([k,v]) => q.addColorStop(k,v)); return q; };
  g.fillStyle=lin(0,0,0,1024,[[0,'#2b5b9e'],[.28,'#6f9fd0'],[.5,'#f7c6a0'],[.68,'#ffd98a'],[1,'#ffe9b4']]); g.fillRect(0,0,1024,1024);
  const X=560, Y=520; g.save(); g.translate(X,Y); for(let i=0;i<18;i++){ g.rotate(T/18); g.fillStyle=lin(0,0,0,-900,[[0,'#fff6cfb0'],[.5,'#fff1b84a'],[1,'#fff1b800']]); g.beginPath(); g.moveTo(-26,0); g.lineTo(-86,-900); g.lineTo(86,-900); g.lineTo(26,0); g.fill(); } g.restore();
  g.fillStyle=rad(X,Y,620,[[0,'#fffbe6'],[.42,'#fff0b0'],[.62,'#ffd87a88'],[1,'#ffcf7000']]); g.fillRect(0,0,1024,1024); g.fillStyle=rad(X,Y,345,[[0,'#fffef4'],[.8,'#fff3bd'],[1,'#ffe184']]); g.beginPath(); g.arc(X,Y,335,0,T); g.fill();
  const hill=(y,a,col,f) => { g.fillStyle=col; g.beginPath(); g.moveTo(0,1024); for(let x=0;x<=1024;x+=8) g.lineTo(x,y+Math.sin(x*f+a)*34+Math.sin(x*f*2.3+a*2)*15); g.lineTo(1024,1024); g.fill(); }; hill(770,1,'#a9b7c9',.006); hill(824,3,'#7fae97',.008); hill(884,5,lin(0,850,0,1024,[[0,'#5f9f5c'],[1,'#2f6b3d']]),.007);
  // the branch, with blossom
  g.lineCap='round'; for(const [w,col,dy] of [[60,'#4a3426',6],[46,'#6d4d36',0],[16,'#93704f',-13]]){ g.strokeStyle=col; g.lineWidth=w; g.beginPath(); g.moveTo(-40,905+dy); g.bezierCurveTo(260,850+dy,560,905+dy,1064,820+dy); g.stroke(); }
  const petal=(x,y,r,col) => { g.save(); g.translate(x,y); g.rotate(rnd()*T); for(let i=0;i<5;i++){ g.rotate(T/5); g.fillStyle=col; g.beginPath(); g.ellipse(0,-r*.62,r*.42,r*.6,0,0,T); g.fill(); } g.fillStyle='#ffd24d'; g.beginPath(); g.arc(0,0,r*.24,0,T); g.fill(); g.restore(); }, leaf=(x,y,r,a) => { g.save(); g.translate(x,y); g.rotate(a); g.fillStyle=lin(0,-r,0,r,[[0,'#8fd05a'],[1,'#3f8f3c']]); g.beginPath(); g.moveTo(0,r); g.bezierCurveTo(r*.75,r*.2,r*.5,-r*.7,0,-r); g.bezierCurveTo(-r*.5,-r*.7,-r*.75,r*.2,0,r); g.fill(); g.restore(); };
  for(let i=0;i<26;i++){ const x=rnd()*1024, y=rnd()*760; g.fillStyle='#fffbe0'+['55','88','bb'][i%3]; g.beginPath(); g.arc(x,y,2+rnd()*5,0,T); g.fill(); }
  const bird=await BIRDS.picture(id,790), w=bird.width, h=bird.height, bx=500-w/2, by=898-h;
  for(const [x,y,r,a] of [[90,850,50,-.7],[178,930,44,2.3],[868,800,52,.8],[950,872,46,2.6],[1000,770,46,.2]]) leaf(x,y,r,a);
  g.save(); g.shadowColor='#5a320c66'; g.shadowBlur=34; g.shadowOffsetY=14; g.drawImage(bird,bx,by); g.restore();
  for(const [x,y,r] of [[60,905,44],[140,868,52],[222,916,38],[846,868,42],[916,824,56],[986,866,44]]) petal(x,y,r,rnd()<.5?'#ffe6ee':'#ffd0e0');
  return c.toDataURL('image/png'); }"""
PAGE = open(os.path.join(R, 'index.html'), encoding='utf-8').read().replace('window.__DS={', 'window.__IN=s=>eval(s); window.__DS={')
with sync_playwright() as p:
    b = p.chromium.launch(channel='chrome'); pg = b.new_page(); pg.route('**/index.html', lambda r: r.fulfill(body=PAGE, content_type='text/html')); pg.goto(f'http://127.0.0.1:{srv.server_address[1]}/index.html'); pg.wait_for_timeout(500)
    d = pg.evaluate('([f,a]) => __IN("("+f+")")(a)', [DRAW, ID]); open(os.path.join(R, 'src', 'icon.png'), 'wb').write(base64.b64decode(d.split(',')[1])); b.close()
print('src/icon.png')
