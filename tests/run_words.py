#!/usr/bin/env python3
"""The guide, the lessons and "Explain everything", held against the engine, in macOS's jsc (no Node needed).
  run_words.py [rounds]     every test; rounds = random games for each number of players (default 2). Exits 1 on any failure
  run_words.py find [id]    look for new game codes when the card list or the deal has changed, and write them into src/lessons.js
  run_words.py read         print the lessons, the powers and the bird pages as plain text
  run_words.py shots        pictures of tests/words.html in shots/ (needs Playwright: ../games-ios/.venv/bin/python)"""
import functools, http.server, json, os, re, subprocess, sys, tempfile, threading
R = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
JSC = '/System/Library/Frameworks/JavaScriptCore.framework/Versions/Current/Helpers/jsc'
SRC = ('src/cards.js', 'src/engine.js', 'src/short.js', 'src/deep.js', 'src/guide.js', 'src/shortsay.js', 'src/lessons.js')
read = lambda f: open(os.path.join(R, f), encoding='utf-8').read()
def run(tail, head='', quiet=False):
    with tempfile.NamedTemporaryFile('w', suffix='.js', delete=False, encoding='utf-8') as t: t.write(head + '\n'.join(map(read, SRC)) + '\n' + tail)
    p = subprocess.run([JSC, t.name], capture_output=True, text=True); os.unlink(t.name)
    if not quiet: print(p.stdout + p.stderr)
    return p

FIND = r'''
const NAMES=['first','chorus','goals','short']; const t0=Date.now(), got=[];
for(let i=0;i<NAMES.length;i++){ let k=0, r; if(ONLY&&NAMES[i]!==ONLY){ got.push(LESSONS[i].gid); continue; } const why={}; for(;Date.now()-t0<(ONLY?60000:600000);k++){ const g=NAMES[i]+'-'+k; r=LESSONS.fits(i,g); if(r===true){ got.push(g); break; } why[r]=(why[r]||0)+1; } if(r!==true) print('NONE for '+NAMES[i]+' in '+k+' deals: '+JSON.stringify(why)); }
print('FOUND '+JSON.stringify(got)+' in '+Math.round((Date.now()-t0)/1000)+' s');'''
READ = r'''
const strip=h=>h.replace(/<\/(p|li|h3|h4)>/g,'\n').replace(/<[^>]+>/g,'');
for(const L of LESSONS){ print('\n== '+L.title+' ('+L.gid+', '+L.start.length+' codes before it starts)'+(L.broken?' BROKEN: '+L.broken:'')); L.steps.forEach((s,i)=>print((i+1)+'. ['+s.at+(s.want?' -> '+s.want:'')+(s.reply.length?' then '+s.reply.join(' '):'')+'] '+s.say)); }
print('\n== Powers'); for(const id in C) if(!C[id].short) print(id+' '+C[id].name+': '+DEEP.power(C[id].pow));
print('\n== The short game'); for(const [id] of SHORT_CARDS) if(C[id]) print(id+' '+C[id].name+' ('+SAY.costWords(C[id])+', '+C[id].pts+(C[id].pts===1?' point': ' points')+'): '+SAY.line(C[id].pow));
print('\n== Birds'); for(const id in C) if(!C[id].short) print(C[id].name+'\n'+strip(GUIDE.card(id)));'''

def shots():
    from playwright.sync_api import sync_playwright
    class H(http.server.SimpleHTTPRequestHandler):
        def log_message(self, *a): pass
    srv = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(H, directory=R)); threading.Thread(target=srv.serve_forever, daemon=True).start()
    base, out = f'http://127.0.0.1:{srv.server_address[1]}/tests/words.html', os.path.join(R, 'shots'); os.makedirs(out, exist_ok=True); errs = []
    with sync_playwright() as p:
        b = p.chromium.launch(channel='chrome')
        for part, w in (('guide', 393), ('birds', 1180), ('powers', 1180), ('lessons', 820), ('deep', 820)):
            pg = b.new_page(viewport={'width': w, 'height': 852}, device_scale_factor=1); pg.on('pageerror', lambda e: errs.append(str(e))); pg.on('console', lambda m: errs.append(m.text) if m.type == 'error' else None)
            pg.goto(f'{base}?part={part}', wait_until='networkidle'); pg.wait_for_timeout(300); pg.screenshot(path=os.path.join(out, f'words-{part}.png'), full_page=True)
            wide = pg.evaluate('document.documentElement.scrollWidth - innerWidth');
            if wide > 0: errs.append(f'{part} is {wide} px too wide')
            pg.close()
        for name, q, to in (('guide', 'part=guide', '#g-wake'), ('bird', 'part=birds&c=0u', ''), ('lesson', 'part=lessons', '')):     # phone size, for showing
            pg = b.new_page(viewport={'width': 393, 'height': 852}, device_scale_factor=2); pg.goto(f'{base}?{q}{to}', wait_until='networkidle'); pg.wait_for_timeout(300); pg.screenshot(path=os.path.join(out, f'words-phone-{name}.png')); pg.close()
        b.close()
    print('pictures in', out, '· errors:', errs or 'none'); return 1 if errs else 0

mode = sys.argv[1] if sys.argv[1:] else ''
if mode == 'find':
    p = run(FIND, f'const ONLY={json.dumps(sys.argv[2] if sys.argv[2:] else "")};\n'); m = re.search(r'FOUND (\[.*?\])', p.stdout); got = json.loads(m.group(1)) if m else []
    if len(got) != 4: sys.exit('no new codes written: a lesson found no deal that suits it')
    f = os.path.join(R, 'src/lessons.js'); s = read('src/lessons.js'); t, n = re.subn(r"/\*PINNED\*/.*?/\*END\*/", "/*PINNED*/const PINNED = [" + ','.join(f"'{g}'" for g in got) + "];/*END*/", s); assert n == 1
    open(f, 'w', encoding='utf-8').write(t); print('written into src/lessons.js'); sys.exit(0)
if mode == 'read': sys.exit(run(READ).returncode)
if mode == 'shots': sys.exit(shots())
# the test needs the engine's own text: every question and every happening in it must have words
p = run(read('tests/lessons_test.js'), f'const ROUNDS={int(mode or 2)}, SOURCE={json.dumps(read("src/engine.js"))};\n')
sys.exit(0 if p.returncode == 0 and 'all passed' in p.stdout and 'FAIL' not in p.stdout else 1)
