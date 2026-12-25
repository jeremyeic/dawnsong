#!/usr/bin/env python3
"""Is the card list fair? Whole games between computer players in macOS's jsc (no Node needed).
  run_balance.py [--games 600] [--seats 2] [--x 0] [--level 1] [--lean] [--cards]     --lean: does one action always win?  --cards: every bird
  --x: the expansions. 16, the birds every new game has, is always added;  --first: a game from before those came
  run_balance.py --check       only the card list itself (tests/cards_test.js)"""
import argparse, collections, json, os, subprocess, sys, tempfile
from concurrent.futures import ThreadPoolExecutor
R = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); JSC = '/System/Library/Frameworks/JavaScriptCore.framework/Versions/Current/Helpers/jsc'
ap = argparse.ArgumentParser(); ap.add_argument('--games', type=int, default=600); ap.add_argument('--seats', type=int, default=2); ap.add_argument('--x', type=int, default=0); ap.add_argument('--level', type=int, default=1)
ap.add_argument('--lean', action='store_true'); ap.add_argument('--cards', action='store_true'); ap.add_argument('--check', action='store_true'); ap.add_argument('--jobs', type=int, default=4); ap.add_argument('--first', action='store_true'); ap.add_argument('--out'); o = ap.parse_args(); o.x = o.x & ~16 if o.first else o.x | 16
rd = lambda *p: open(os.path.join(R, *p), encoding='utf-8').read()
def jsc(js):
    with tempfile.NamedTemporaryFile('w', suffix='.js', delete=False, encoding='utf-8') as t: t.write(js)
    p = subprocess.run([JSC, t.name], capture_output=True, text=True); os.unlink(t.name); return p.stdout + p.stderr
t = jsc('\n'.join([rd('src', 'cards.js'), rd('src', 'art.js'), rd('src', 'art1.js'), rd('src', 'art2.js'), rd('src', 'engine.js'), rd('tests', 'cards_test.js')])); print('== cards_test.js\n' + t); ok = 'all passed' in t
if o.check or not ok: sys.exit(0 if ok else 1)
code = '\n'.join([rd('src', 'cards.js'), rd('src', 'engine.js'), rd('src', 'ai.js')]); test = rd('tests', 'balance.js')
def play(games, lean=None):
    size = max(1, min(25, games // o.jobs)); parts = [dict({'from': i, 'games': min(size, games - i), 'n': o.seats, 'x': o.x, 'level': o.level}, **({} if lean is None else {'lean': lean})) for i in range(0, games, size)]; T = None
    def add(a, b):
        if isinstance(b, dict): return {k: add(a.get(k), b[k]) if k in b and k in a else a.get(k, b.get(k)) for k in {**a, **b}}
        if isinstance(b, list): return a + b if len(b) > 9 or len(a) > 9 else [(x or 0) + (y or 0) for x, y in zip(a + [0] * (len(b) - len(a)), b + [0] * (len(a) - len(b)))]
        return a + b
    with ThreadPoolExecutor(o.jobs) as pool:
        for out in pool.map(lambda p: jsc('const PART=' + json.dumps(p) + ';\n' + code + '\n' + test), parts):
            m = [l for l in out.split('\n') if l.startswith('RESULT ')]
            if not m: print('FAIL', out[-600:]); sys.exit(1)
            r = json.loads(m[0][7:]); T = r if T is None else add(T, r)
    return T
info = json.loads(jsc(rd('src', 'cards.js') + '\nprint(JSON.stringify({c:Object.fromEntries(CARDS.map(a=>[a[0],{name:C[a[0]].name,pts:C[a[0]].pts,cost:C[a[0]].cost.length,beds:C[a[0]].beds,on:C[a[0]].pow?C[a[0]].pow.on:"none",x:C[a[0]].x}])),g:Object.fromEntries(GOALS.map(g=>[g.id,g.t])),a:Object.fromEntries(AIMS.map(g=>[g.id,g.name]))}))'))
T = play(o.games); N = T['games']; A = sorted(T['all']); pct = lambda p: A[min(len(A) - 1, int(len(A) * p))]
print(f"== {N} games, {o.seats} seats, expansions {o.x & 15}{'' if o.x & 16 else ' (first birds only)'}, level {o.level}\nscores: average {sum(A) / len(A):.1f}, middle four fifths {pct(.1)} to {pct(.9)}, best {A[-1]}")
print('  made of: ' + ', '.join(f"{k} {v['v'] / v['n']:.1f}" for k, v in T['parts'].items() if k != 'total'))
print('  turns spent: ' + ', '.join(f'{k} {100 * v / sum(T["act"]):.0f}%' for k, v in zip(['canopy', 'meadow', 'shore', 'inviting'], T['act'])))
print('  by seat, first to last: ' + ', '.join(f'{v / N:+.1f} points, {100 * w / N:.0f}% wins' for v, w in zip(T['seat'], T['win'])))
L = {k: v for k, v in T['card'].items() if v['n'] >= max(12, N // 40)}; by = collections.defaultdict(list)
for k, v in L.items(): by[info['c'][k]['cost']].append((v['v'] / v['n'], v['r'] / v['n'], k))
print('birds by cost, worth when played (points, stores, flock, nest room, and what its song brought):')
for c, z in sorted(by.items()):
    m = sum(v[0] for v in z) / len(z); hi = sorted(z, reverse=True)[:4]; lo = sorted(z)[:3]
    print(f"  {c} food: average {m:.1f} over {len(z)} birds; most " + ', '.join(f"{info['c'][k]['name']} {v / m:.2f}x" for v, r, k in hi) + '; least ' + ', '.join(f"{info['c'][k]['name']} {v / m:.2f}x" for v, r, k in lo))
R1 = sorted(((v['r'] / v['n'], v['n'], k) for k, v in L.items()), reverse=True); show = lambda z: ', '.join(f"{info['c'][k]['name']} {r:+.1f} ({n})" for r, n, k in z)
print('owners did best with: ' + show(R1[:12]) + '\nowners did worst with: ' + show(R1[-12:]))
kinds = collections.defaultdict(lambda: [0, 0]); [(kinds[info['c'][k]['on']].__setitem__(0, kinds[info['c'][k]['on']][0] + v['r']), kinds[info['c'][k]['on']].__setitem__(1, kinds[info['c'][k]['on']][1] + v['n'])) for k, v in T['card'].items()]
print('by when they sing: ' + ', '.join(f'{k} {a / n:+.2f} ({n})' for k, (a, n) in kinds.items())); print(f"birds seen: {len(T['card'])} of {sum(1 for v in info['c'].values() if not v['x'] or v['x'] & o.x)}")
if o.x & 16:                                                       # do the birds of set b hold their own beside the first ones?
    def group(ok):
        z = [(info['c'][k], v) for k, v in T['card'].items() if ok(info['c'][k])]; n = sum(v['n'] for _, v in z); k = len(z)
        return f"{k:3} birds, each in {n / max(1, k) / N * 100:4.1f}% of games, worth {sum(v['v'] for _, v in z) / max(1, n):4.1f}, owners {sum(v['r'] for _, v in z) / max(1, n):+.1f}" if k else 'none'
    print('the first birds against more birds (16):')
    for name, ok in [('all', lambda c: 1)] + [(w, lambda c, h=h: h in c['beds']) for h, w in zip('cms', ('canopy', 'meadow', 'shore'))] + [(f'{k} food', lambda c, k=k: c['cost'] == k) for k in (1, 2, 3)] + [(w, lambda c, w=w: c['on'] == w) for w in ('visit', 'arrive', 'watch', 'season', 'last', 'none')]:
        print(f"  {name:7} {group(lambda c: c['x'] == 0 and ok(c))}  |  {group(lambda c: c['x'] == 16 and ok(c))}")
print('aims, average points (share that gave nothing): ' + ', '.join(f"{info['a'][k]} {v['v'] / v['n']:.1f} ({100 * v['z'] / v['n']:.0f}%)" for k, v in sorted(T['aim'].items(), key=lambda q: -q[1]['v'] / q[1]['n'])))
print('goals, average count (nobody had any, all level): ' + ', '.join(f"{info['g'][k]} {v['v'] / v['n']:.1f} ({100 * v['z'] / v['n']:.0f}%, {100 * v['r'] / v['n']:.0f}%)" for k, v in T['goal'].items()))
if o.cards: [print(f"  {k} {info['c'][k]['name']}: {r:+.1f} over {n}, worth {T['card'][k]['v'] / n:.1f}, cost {info['c'][k]['cost']}, points {info['c'][k]['pts']}") for r, n, k in R1]
if o.lean:
    for i, name in enumerate(['canopy', 'meadow', 'shore', 'inviting']):
        q = play(max(40, o.games // 4), i)['parts']; print(f"a player who leans on {name}: {q['lean']['v'] / q['lean']['n']:.1f} against {q['rest']['v'] / q['rest']['n']:.1f}")
if o.out: json.dump(dict(T, info=info), open(o.out, 'w'))
