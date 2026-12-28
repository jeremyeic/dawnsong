#!/usr/bin/env python3
"""Plays the four lessons on the real page, in the valley and in the simple view: learn.py [WxH]. Also opens the guide and a bird page. Pictures: shots/learn-*.png"""
import functools, http.server, os, sys, threading
from playwright.sync_api import sync_playwright
R = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); OUT = os.path.join(R, 'shots')
class H(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
srv = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(H, directory=R)); threading.Thread(target=srv.serve_forever, daemon=True).start()
W, HH = map(int, (sys.argv[1] if len(sys.argv) > 1 else '393x852').split('x')); fails = []
def check(n, ok, d=''): print(('ok   ' if ok else 'FAIL ') + n + ('' if ok else f'  {d}'), flush=True); ok or fails.append(n)
READY = "() => { const D=__DS; return D.ui.sheet || (D.S&&!D.playing&&document.querySelector('.less')); }"
with sync_playwright() as p:
    b = p.chromium.launch(channel='chrome', args=['--use-angle=metal'])
    for view in ('valley', 'plain'):
        c = b.new_context(viewport={'width': W, 'height': HH}, device_scale_factor=2, has_touch=True, reduced_motion='reduce'); c.add_init_script("localStorage.setItem('dawnsong.prefs','{\"fast\":true,\"simple\":%s}')" % ('true' if view == 'plain' else 'false')); pg = c.new_page(); errs = []
        pg.on('pageerror', lambda e: errs.append(str(e))); pg.on('console', lambda m: errs.append(m.text[:200]) if m.type in ('error', 'warning') and '404' not in m.text and 'GPU stall' not in m.text else None)
        pg.goto(f'http://127.0.0.1:{srv.server_address[1]}/index.html'); pg.wait_for_timeout(900 if view == 'valley' else 200)
        if view == 'valley': pg.screenshot(path=f'{OUT}/learn-home.png')
        pg.locator('[data-act=learn]').first.tap(); pg.wait_for_timeout(250); view == 'valley' and pg.screenshot(path=f'{OUT}/learn-list.png'); check(f'{view}: four lessons on the list', pg.locator('[data-act=lesson]').count() == 4)
        for k, l in enumerate(pg.evaluate('LESSONS.map(l=>l.id)')):
            if k and pg.locator(f'[data-act=lesson][data-l="{l}"]').count(): pg.locator(f'[data-act=lesson][data-l="{l}"]').first.tap()
            elif k: pg.evaluate("l => __DS.DO.lesson({l})", l)
            else: pg.locator('[data-act=lesson]').first.tap()
            n = pg.evaluate(f'LESSONS[{k}].steps.length'); stuck = ''; blind = []
            for i in range(n):
                try: pg.wait_for_function(READY, timeout=15000)
                except Exception: stuck = f'step {i} never came'; break
                g = pg.evaluate('__DS.G.step'); t = pg.evaluate(f'(({{say,at,want}})=>({{say,at,want}}))(LESSONS[{k}].steps[{i}])')
                if g != i: stuck = f'at step {g}, expected {i}'; break
                pg.wait_for_timeout(500 if view == 'valley' else 60); box = pg.locator('.less').bounding_box()
                if not box or box['x'] < 0 or box['y'] < 60 or box['y'] + box['height'] > HH: blind.append(('text off the page', i, box))
                if t['at'] and t['at'] not in ('garden',) and not pg.evaluate("document.querySelector('.point,.arrow')"): blind.append(('nothing points', i, t['at']))
                if view == 'valley' and (k == 0 or i in (1, 5, 9)): pg.screenshot(path=f'{OUT}/learn-{k + 1}-{i:02d}.png')
                if t['want'] is None: pg.locator('[data-act=lnext]').tap()
                else:
                    other = pg.evaluate('w => __DS.legal().find(c => c!==w)||null', t['want']); m = pg.evaluate('__DS.G.moves.length')
                    if other: pg.evaluate('c => __DS.act(c)', other); assert pg.evaluate('__DS.G.moves.length') == m, 'a wrong move went through'
                    # the way a finger goes: first a look at it, and then the hint has to be on the button that does it
                    if t['want'][0] not in 'kny':
                        pg.evaluate("w => { const D=__DS; if(w[0]==='i'){ D.ui.sel=w.slice(1,3); D.DO.into({b:w[3]}); } else { if(w[0]==='e'&&D.S.ask.k==='turn'&&D.DO.layeggs) D.DO.layeggs(); D.DO.pick({k:w}); } }", t['want']); pg.wait_for_timeout(420 if view == 'valley' else 60); assert pg.evaluate('__DS.G.moves.length') == m, 'a look went through as a move'
                        q = pg.evaluate("w => { const e=[...document.querySelectorAll('.point')], g=e.find(z => z.dataset.act==='code'&&z.dataset.k===w), r=g&&g.getBoundingClientRect(), l=document.querySelector('.less').getBoundingClientRect(); return {n:e.length,ok:!!g&&r.top>=0&&r.bottom<=innerHeight&&r.left>=0&&r.right<=innerWidth&&l.top>=50,arrow:!!document.querySelector('.arrow'),over:!!g&&document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)===g}; }", t['want'])
                        if not (q['ok'] and q['over'] and q['n'] == 1 and not q['arrow']): blind.append(('the button is not pointed at', i, t['want'], q))
                        if view == 'valley' and (k in (0, 3) and i % 3 == 2): pg.screenshot(path=f'{OUT}/learn-{k + 1}-{i:02d}-look.png')
                    pg.evaluate('c => __DS.act(c)', t['want'])
            check(f'{view}: lesson {k + 1} runs to its end ({n} steps)', not stuck and pg.evaluate("!!__DS.ui.sheet&&__DS.ui.sheet.k==='ldone'"), stuck); check(f'{view}: every hint is on the page and points at something', not blind, blind[:6])
        blank = pg.evaluate("[...document.querySelectorAll('img[data-bird]')].filter(e=>!e.naturalWidth).length"); check(f'{view}: no card without its painting', not blank, blank); check(f'{view}: lessons stay out of the saved games', pg.evaluate('Object.keys(__DS.games).length') == 0); pg.locator('[data-act=lhome]').tap(); pg.wait_for_timeout(300)
        pg.evaluate("__DS.DO.guide()"); pg.wait_for_timeout(250); view == 'valley' and pg.screenshot(path=f'{OUT}/learn-guide.png'); check(f'{view}: the guide has its chapters', pg.locator('.guide section').count() > 6 and pg.locator('.toc button').count() > 6)
        pg.evaluate("__DS.DO.gcard({c:'05'})"); pg.wait_for_timeout(500); view == 'valley' and pg.screenshot(path=f'{OUT}/learn-bird.png'); check(f'{view}: a bird page opens and leads back', pg.locator('.gcard').count() == 1); check(f'{view}: its painting is there', pg.evaluate("(document.querySelector('.bigc img')||{}).naturalWidth>100")); pg.locator('[data-act=gback]').tap(); check(f'{view}: back in the guide', pg.locator('.toc').count() == 1)
        check(f'{view}: no page errors', not errs, list(dict.fromkeys(errs))[:5]); c.close()
    b.close()
print('all passed' if not fails else f'{len(fails)} failed: {fails}'); sys.exit(bool(fails))
