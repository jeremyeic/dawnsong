#!/usr/bin/env python3
"""Paint every bird in ART.SP into bird-<id>.webp, and write where its parts are into src/places.js.

  paint.py            only the birds whose description or the painter changed (tools/painted.json remembers)
  paint.py --all      everything
  paint.py 05 0u      just these
  paint.py --same     paints nothing: the painter changed, but it was checked that these pictures come out the same
Runs a few headless Chromes side by side. Takes about a second a bird."""
import base64, concurrent.futures as cf, hashlib, json, os, sys
from playwright.sync_api import sync_playwright
R = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); J = lambda *p: os.path.join(R, *p); PAGE = 'file://' + J('tests/painter.html')
def work(ids):
    out = {}
    with sync_playwright() as p:
        b = p.chromium.launch(channel='chrome'); pg = b.new_page(); pg.goto(PAGE)
        for i in ids:
            d, at = pg.evaluate('id => one(id)', i); raw = base64.b64decode(d); open(J(f'bird-{i}.webp'), 'wb').write(raw); out[i] = (at, len(raw))
        b.close()
    return out
if __name__ == '__main__':
    with sync_playwright() as p:
        b = p.chromium.launch(channel='chrome'); pg = b.new_page(); er = []; pg.on('pageerror', lambda e: er.append(str(e))); pg.goto(PAGE); assert not er, er
        ids = pg.evaluate('ids()'); about = {i: pg.evaluate('id => about(id)', i) for i in ids}; b.close()
    brush = open(J('src/paint.js')).read() + open(J('src/birds.js')).read().split('// ---- pictures')[0]
    mark = {i: hashlib.sha1((brush + about[i]).encode()).hexdigest()[:12] for i in ids}; f = J('tools/painted.json'); old = json.load(open(f)) if os.path.exists(f) else {}
    only = [a for a in sys.argv[1:] if not a.startswith('-')]; todo = only or [i for i in ids if '--all' in sys.argv or old.get(i, {}).get('mark') != mark[i] or not os.path.exists(J(f'bird-{i}.webp'))]
    if '--same' in sys.argv: todo = []; [old[i].update(mark=mark[i]) for i in ids if i in old]
    n = min(4, max(1, len(todo) // 6)); done = {}
    if todo:
        with cf.ProcessPoolExecutor(n) as ex:
            for r in ex.map(work, [todo[k::n] for k in range(n)]): done.update(r)
    for i, (at, size) in done.items(): old[i] = {'mark': mark[i], 'at': at, 'size': size}
    for i in [k for k in old if k not in ids]:
        old.pop(i); os.path.exists(J(f'bird-{i}.webp')) and os.remove(J(f'bird-{i}.webp'))
    json.dump(old, open(f, 'w'), separators=(',', ':'), sort_keys=True)
    open(J('src/places.js'), 'w').write('// Made by tools/paint.py: where each bird’s three paintings are on its picture, and where its neck, eyes and wings are. Don’t edit.\nconst PLACES=' + json.dumps({k: old[k]['at'] for k in sorted(old)}, separators=(',', ':')) + ';\n')
    s = [v['size'] for v in old.values()]; print(f'painted {len(done)} of {len(ids)} birds; all pictures {sum(s) // 1024} KB, largest {max(s) // 1024} KB')
