#!/usr/bin/env python3
"""The website without internet, and what an update downloads: offline.py. Works on a copy, so the real build isn't touched."""
import functools, http.server, os, shutil, sys, tempfile, threading, time
from collections import Counter
from playwright.sync_api import sync_playwright
R = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); T = tempfile.mkdtemp(prefix='ds-offline-'); fails = []; hits = Counter()
for f in os.listdir(R):
    if f.endswith(('.webp', '.png', '.html', '.js', '.webmanifest')): shutil.copy(os.path.join(R, f), T)
def check(n, ok, d=''): print(('ok   ' if ok else 'FAIL ') + n + ('' if ok else f'  {d}'), flush=True); ok or fails.append(n)
class H(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
    def do_GET(self): hits[self.path.lstrip('/')] += 1; super().do_GET()
    def end_headers(self): self.send_header('Cache-Control', 'no-store'); super().end_headers()
srv = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(H, directory=T)); threading.Thread(target=srv.serve_forever, daemon=True).start(); U = f'http://127.0.0.1:{srv.server_address[1]}/index.html'
N = "caches.open('dawnsong-birds').then(c=>c.keys()).then(k=>k.length)"; birds = lambda: sum(v for k, v in hits.items() if 'bird-' in k)
def until(f, secs=120):
    end = time.time() + secs
    while time.time() < end and not f(): pg.wait_for_timeout(400)
ALL = len([f for f in os.listdir(R) if f.startswith('bird-') and f.endswith('.webp')])
with sync_playwright() as p:
    b = p.chromium.launch(channel='chrome', args=['--use-angle=metal']); c = b.new_context(viewport={'width': 393, 'height': 852}, has_touch=True, reduced_motion='reduce'); c.add_init_script('window.DS_SW=1'); errs = []
    c.route('**/*', lambda r: r.continue_() if '127.0.0.1' in r.request.url else r.abort()); pg = c.new_page(); pg.on('pageerror', lambda e: errs.append(str(e)))
    pg.goto(U); pg.wait_for_function("navigator.serviceWorker&&navigator.serviceWorker.controller", timeout=20000); pg.reload(); until(lambda: pg.evaluate(N) >= ALL); check(f'all {ALL} bird pictures are kept', pg.evaluate(N) == ALL); check('each was fetched only a few times at most', max([v for k, v in hits.items() if 'bird-' in k]) <= 2, Counter(v for k, v in hits.items() if 'bird-' in k))
    srv.shutdown(); srv.server_close(); pg.reload(); pg.wait_for_timeout(1500); check('the page opens with the server gone', pg.locator('[data-act=start]').count() == 1)
    pg.locator('[data-act=start]').tap(); pg.wait_for_function("__DS.S&&!__DS.playing&&__DS.legal().length"); pg.evaluate("__DS.DO.gcard({c:'5z'})"); pg.wait_for_timeout(2500); check('a bird nobody has looked at yet shows its painting', pg.evaluate("(document.querySelector('.bigc img')||{}).naturalWidth>100"), [pg.evaluate("[__DS.ui.sheet&&__DS.ui.sheet.k,(document.querySelector('.bigc')||{}).innerHTML?.slice(0,200),caches.keys&&1]"), pg.evaluate("fetch('bird-5z.webp?v=x').then(r=>r.status,e=>String(e))"), pg.evaluate("caches.open('dawnsong-birds').then(c=>c.keys()).then(k=>k.filter(r=>r.url.includes('5z')).map(r=>r.url))"), errs[:3]]); pg.evaluate("__DS.DO.close()")
    for _ in range(12):
        pg.wait_for_function("__DS.S.over||(__DS.V===__DS.S&&!__DS.playing&&__DS.legal().length)", timeout=30000); pg.evaluate("() => { const L=__DS.legal(); __DS.act(L[(__DS.S.v*7)%L.length]); }")
    check('a game goes on without internet', pg.evaluate("__DS.G.moves.length") > 12); check('no page errors', not errs, errs[:4])
    # an update: a new page, one changed bird
    port = int(U.split(':')[2].split('/')[0]); hits.clear(); s = open(os.path.join(T, 'index.html'), encoding='utf-8').read(); i = s.index('"5z":"', s.index('const BIRDV=')); s = s[:i] + '"5z":"new123' + s[i + 12:]; open(os.path.join(T, 'index.html'), 'w', encoding='utf-8').write(s)
    w = open(os.path.join(T, 'sw.js')).read(); w = w.replace("CACHE = 'dawnsong-", "CACHE = 'dawnsong-next-"); open(os.path.join(T, 'sw.js'), 'w').write(w)
    srv = http.server.ThreadingHTTPServer(('127.0.0.1', port), functools.partial(H, directory=T)); threading.Thread(target=srv.serve_forever, daemon=True).start()
    pg.evaluate("__DS.goHome()"); pg.reload(); pg.wait_for_timeout(2500); pg.reload(); until(lambda: pg.evaluate("caches.open('dawnsong-birds').then(c=>c.keys()).then(k=>k.some(r=>r.url.endsWith('5z.webp?v=new123')))"), 60); pg.wait_for_timeout(1200)
    k = pg.evaluate("caches.open('dawnsong-birds').then(c=>c.keys()).then(k=>k.map(r=>r.url.split('/').pop()))"); check('after an update only the changed bird is downloaded', birds() == 1, {k: v for k, v in hits.items() if 'bird-' in k}); check('and its old picture is gone', len(k) == ALL and sum('bird-5z' in q for q in k) == 1, len(k)); check('the old page’s store is gone', pg.evaluate("caches.keys()") and all('next' in q or q == 'dawnsong-birds' for q in pg.evaluate("caches.keys()")), pg.evaluate("caches.keys()")); b.close()
shutil.rmtree(T); print('all passed' if not fails else f'{len(fails)} failed'); sys.exit(bool(fails))
