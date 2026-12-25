#!/usr/bin/env python3
"""Test the computer players in macOS's jsc (no Node needed).

  python3 tests/run_ai.py                 everything: whole games on every mix, matches between levels, scores, times
  python3 tests/run_ai.py --quick         whole games only (legal, no peeking, the same every time)
  python3 tests/run_ai.py --alone         one player on every mix, 30 games each: do all end, and which targets should the season goals have (E.target)?
  python3 tests/run_ai.py --only 2v1 --seats 4 --games 60     one match: one player of level 2 among level 1, each deal from every seat
  python3 tests/run_ai.py --short         the short game alone (add --quick for whole games only); --only with --mix 32,96 plays its matches
"""
import argparse, collections, json, os, subprocess, sys, tempfile
from concurrent.futures import ThreadPoolExecutor
R = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); JSC = '/System/Library/Frameworks/JavaScriptCore.framework/Versions/Current/Helpers/jsc'
ap = argparse.ArgumentParser(); ap.add_argument('--quick', action='store_true'); ap.add_argument('--alone', action='store_true'); ap.add_argument('--short', action='store_true'); ap.add_argument('--only'); ap.add_argument('--seats', type=int, default=0); ap.add_argument('--games', type=int, default=0, help='deals in a match; each is played once from every seat')
ap.add_argument('--rounds', type=int, default=1, help='whole games for each seat count and mix'); ap.add_argument('--from', dest='frm', type=int, default=0); ap.add_argument('--mix', help='expansion mixes, such as 0,15'); ap.add_argument('--jobs', type=int, default=3); ap.add_argument('--ai', help='another ai.js to test'); opt = ap.parse_args()
rd = lambda *p: open(os.path.join(R, *p), encoding='utf-8').read()
code = '\n'.join([rd('src', 'cards.js'), rd('src', 'engine.js'), rd('src', 'short.js'), open(opt.ai, encoding='utf-8').read() if opt.ai else rd('src', 'ai.js')]); test = rd('tests', 'ai_test.js'); pool = ThreadPoolExecutor(min(3, opt.jobs)); bad = 0
xs = [int(v) for v in opt.mix.split(',')] if opt.mix else list(range(16)); ms, cnt, worst = collections.Counter(), collections.Counter(), {}
def run(part):
    with tempfile.NamedTemporaryFile('w', suffix='.js', delete=False, encoding='utf-8') as f: f.write('const PART=' + json.dumps(part) + ';\n' + code + '\n' + test)
    p = subprocess.run([JSC, f.name], capture_output=True, text=True); os.unlink(f.name); return p.stdout, p.stderr
def gather(parts):
    global bad
    for out, err in pool.map(run, parts):
        for l in out.split('\n'):
            if l.startswith('FAIL'): print(l)
        m = [l for l in out.split('\n') if l.startswith('RESULT ')]
        if not m: bad += 1; print('FAIL no result', out[:900], err[:900]); continue
        o = json.loads(m[0][7:]); bad += o['fails']; ms.update(o['ms']); cnt.update(o['cnt'])
        for k, v in o['worst'].items(): worst[k] = max(v, worst.get(k, 0))
        yield o
def whole():
    global bad
    games = [('w%d' % (1000 * r + 100 * x + n + opt.frm), n, x, [(j + r + x) % 3 for j in range(n)]) for r in range(opt.rounds) for x in xs for n in range(1, (7 if x & 8 else 5) + 1)]; met = collections.Counter(); tot = collections.Counter(); said = {}
    for o in gather([dict(part='whole', every=23, games=games[i:i + 4]) for i in range(0, len(games), 4)]): met.update(o['met']); tot.update({k: o[k] for k in ('games', 'moves', 'views', 'twice', 'later', 'tips')}); said.update(o.get('said', {}))
    print(f"whole games: {tot['games']} of {len(games)}, seats 1 to 7, {len(xs)} mixes, {tot['moves']} moves, all legal\n  no peeking: {tot['views']} views re-dealt twice; asked again: {tot['twice']}; in slices: {tot['later']}; advice read: {tot['tips']}\n  choices met: {dict(sorted(met.items()))}")
    if tot['games'] < len(games): bad += 1; print('FAIL games are missing')
    if opt.quick: print('  advice, for example:'); [print(f'    {k}: ' + ' | '.join(v)) for k, v in sorted(said.items())]
def match(a, b, seats, deals, xs=xs):
    size = max(1, min(4, deals // 6)); n = first = places = 0; pts = [0, 0]; k = [0, 0]
    for o in gather([dict(part='match', a=a, b=b, seats=seats, xs=xs, n=min(size, deals - i), **{'from': opt.frm + i}) for i in range(0, deals, size)]): n += o['games']; first += o['first']; places += o['places']; pts[0] += o['pts']['a']; pts[1] += o['pts']['b']; k[0] += o['na']; k[1] += o['nb']
    r = first / max(1, n); se = (r * (1 - r) / max(1, n)) ** .5; print(f"  one level {a} among level {b}, {seats} seats: wins {100 * r:.0f}% +-{100 * se:.0f} (even would be {100 / seats:.0f}%), average place {places / max(1, n):.2f}, points {pts[0] / max(1, k[0]):.1f} and {pts[1] / max(1, k[1]):.1f}, {n} games", flush=True); return r, se
def short():                                    # the short game: whole games, the order of the levels, who wins by seat, how long games are
    global bad
    games = [('b%d' % (1000 * r + x + n + opt.frm), n, x, [(j + r + x // 64) % 3 for j in range(n)]) for r in range(3 * opt.rounds) for x in (32, 96) for n in range(1, 6)]; tot = collections.Counter(); met = collections.Counter(); said = {}
    for o in gather([dict(part='whole', every=11, games=games[i:i + 5]) for i in range(0, len(games), 5)]): met.update(o['met']); tot.update({k: o[k] for k in ('games', 'moves', 'views', 'twice', 'later', 'tips')}); said.update(o.get('said', {}))
    print(f"short game: {tot['games']} of {len(games)} whole games, 1 to 5 seats, with and without goals, {tot['moves']} moves, all legal\n  no peeking: {tot['views']} views re-dealt twice; asked again: {tot['twice']}; in slices: {tot['later']}; advice read: {tot['tips']}\n  choices met: {dict(sorted(met.items()))}", flush=True)
    if tot['games'] < len(games): bad += 1; print('FAIL games are missing')
    if opt.quick: print('  advice, for example:'); [print(f'    {k}: ' + ' | '.join(v)) for k, v in sorted(said.items())]; return
    for a, b in ((1, 0), (2, 1)):
        for seats in (2, 3, 4, 5):
            r, se = match(a, b, seats, opt.games or 60 // seats * 2, (32, 96))
            if r - 1.65 * se <= 1 / seats: bad += 1; print(f'FAIL level {a} is not clearly better than level {b} at {seats} seats')
    for lv in (2,):
        for seats in (2, 3, 4, 5):
            n = opt.games or 72; L = []; T = []; seat = [0] * seats; parts = collections.Counter(); moved = dry = 0
            for o in gather([dict(part='score', a=lv, seats=seats, xs=[32, 96], n=6, **{'from': opt.frm + i}) for i in range(0, n, 6)]): L += o['pts']; T += o['turns']; seat = [a + b for a, b in zip(seat, o['seat'])]; parts.update(o['parts']); moved += o['moved']; dry += o['dry']
            T.sort(); k = len(T); print(f"  level {lv}, {seats} seats, {k} games: {sum(T) / k:.1f} turns each (nine in ten under {T[k * 9 // 10] + 1}, longest {T[-1]}), {moved / k / seats:.0f} touches each, first places by turn order {' '.join(f'{100 * s / k:.0f}%' for s in seat)}, {sum(L) / len(L):.1f} points: " + ' '.join(f'{a} {v / len(L):.1f}' for a, v in parts.items() if a in ('birds', 'eggs', 'swarm', 'goals')) + (f', {dry} ended with the cards used up' if dry else ''), flush=True)
            if T[-1] > 40: bad += 1; print('FAIL a game of', T[-1], 'turns')
def alone(n, lv=2):
    by = collections.defaultdict(lambda: [0, 0, 0]);idle = collections.defaultdict(lambda: [[], [], [], []]); pts = []; place = [0] * 4; games = moves = 0; gp = 0; size = 5
    for o in gather([dict(part='alone', a=lv, x=x, n=min(size, n - i), **{'from': opt.frm + i}) for x in xs for i in range(0, n, size)]):
        games += o['games']; moves += o['moves']; pts += o['pts']; gp += o['goalPts']; place = [a + b for a, b in zip(place, o['place'])]
        for g, L in (o.get('by') or {}).items(): by[g] = [by[g][0] + L[0], by[g][1] + L[1], max(by[g][2], L[2])]
        for g, L in o['idle'].items(): [idle[g][s].extend(v) for s, v in enumerate(L)]
    print(f"alone: {games} of {n * len(xs)} games ended on {len(xs)} mixes, {moves} moves; level {lv} scores {sum(pts) / len(pts):.1f} ({min(pts)} to {max(pts)}), {gp / games:.1f} from goals; first, second, third place and nothing: {' '.join(f'{100 * p / sum(place):.0f}%' for p in place)}")
    print('  what a goal reaches when it is not on the table (average for each season, rounded: the target):')
    for g in sorted(idle): m = [sum(L) / len(L) for L in idle[g]]; print(f"  '{g}':[{','.join(str(max(1, int(v + .5))) for v in m)}],   // " + ' '.join(f'{v:.2f}' for v in m) + f'  ({len(idle[g][0])} games)')
    print('  on the table, goal and season: games, first places, most reached'); print('   ' + '  '.join(f'{g}:{L[0]},{L[1]},{L[2]}' for g, L in sorted(by.items())))
    return games == n * len(xs)
if opt.alone: bad += not alone(opt.games or 30)
elif opt.short: short()
elif opt.only: a, b = map(int, opt.only.split('v')); match(a, b, opt.seats or 2, opt.games or 60)
else:
    whole(); short()
    if not opt.quick:
        print('matches')
        for a, b, seats, deals in ((1, 0, 2, 100), (2, 1, 2, 60), (1, 0, 4, 50), (2, 1, 4, 24)):
            r, se = match(a, b, seats, opt.games or deals)
            if r - 2 * se <= 1 / seats: bad += 1; print(f'FAIL level {a} is not clearly better than level {b} at {seats} seats')
        print('average scores')
        for lv in range(3):
            for seats in (1, 2, 4, 7):
                L = []; parts = collections.Counter(); birds = []; games = (12 if lv == 2 else 48) // (2 if seats > 2 else 1); mixes = [x for x in xs if x & 8] or [15] if seats == 7 else xs
                for o in gather([dict(part='score', a=lv, seats=seats, xs=mixes, n=2, **{'from': opt.frm + i}) for i in range(0, games, 2)]): L += o['pts']; parts.update(o['parts']); birds += o['over']
                print(f"  level {lv}, {seats} seats: {sum(L) / len(L):.1f} ({min(L)} to {max(L)}), {sum(birds) / len(birds):.1f} birds; " + ' '.join(f'{k} {v / len(L):.1f}' for k, v in parts.items() if k != 'total'), flush=True)
print('milliseconds a move: ' + '  '.join(f'{k} {1000 * ms[k] / cnt[k]:.1f} (most {1000 * worst[k]:.0f})' for k in sorted(ms)))
print('%d FAILED' % bad if bad else 'all passed'); sys.exit(1 if bad else 0)
