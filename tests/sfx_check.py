#!/usr/bin/env python3
"""Renders every sound, every bird, choruses and the music, measures them, then works the switches in a live page. Nothing is played aloud.
  ../games-ios/.venv/bin/python tests/sfx_check.py           everything (about three minutes)
  ... levels    just the effects' loudness, with the LV each would need
  ... birds     just the songs and choruses      ... music   just the music      ... live   just the live page
  ... pictures  just the pictures in shots/ (sfx-songs-N.png, sfx-chorus.png, sfx-effects.png, sfx-music.png)"""
import base64, functools, http.server, json, os, re, sys, threading
from playwright.sync_api import sync_playwright
R = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); WHAT = sys.argv[1] if sys.argv[1:] else 'all'
# loudness wanted, in dB: the loudest 125 ms above 250 Hz, which is about what a phone speaker plays
WANT = {'tap': -28, 'page': -27, 'draw': -25, 'pay': -23.5, 'no': -24.5, 'unlay': -23.5, 'move': -22.5, 'food': -22, 'store': -22.5, 'egg': -21, 'miss': -22, 'flock': -21, 'roll': -21.5, 'hunt': -20, 'brew': -20.5,
        'invite': -18.5, 'turn': -18.5, 'join': -19, 'goal': -17.5, 'season': -17.5, 'over': -16}
LEN = {'tap': (.02, .3), 'page': (.08, .4), 'season': (2, 4), 'over': (3.8, 6.5), 'goal': (.8, 2.4)}            # seconds; anything else .1 to 1.7
MUSIC = -37                                                       # and the music's average, over two minutes
class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
srv = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(Quiet, directory=R)); threading.Thread(target=srv.serve_forever, daemon=True).start()
# counts audio contexts, and records everything that reaches a live page's speaker
TAP = """(() => { const C = AudioContext; window.MADE = 0; window.AudioContext = class extends C { constructor(...a){ super(...a); window.MADE++; } };
  const con = AudioNode.prototype.connect; window.REC = []; window.CTX = null;
  const REC_JS = "registerProcessor('rec', class extends AudioWorkletProcessor { process([i]){ const L = i[0], R = i[1] || L, o = new Float32Array(128); if (L) for (let k = 0; k < 128; k++) o[k] = (L[k] + R[k]) / 2; this.port.postMessage({t: currentTime, a: o}); return true; } })";
  AudioNode.prototype.connect = function(d, ...a){ const c = this.context;      // recorded on the audio thread, so a busy page can't tear it
    if (d instanceof AudioDestinationNode && !(c instanceof OfflineAudioContext) && !c.__rec && this instanceof WaveShaperNode){ c.__rec = true; window.CTX = c;
      c.audioWorklet.addModule(URL.createObjectURL(new Blob([REC_JS], {type: 'text/javascript'}))).then(() => { const n = new AudioWorkletNode(c, 'rec', {numberOfOutputs: 0}); n.port.onmessage = e => { REC.push(e.data); if (REC.length > 12000) REC.shift(); }; con.call(this, n); }); }
    return con.call(this, d, ...a); };
  window.span = (t0, t1) => { let e = 0, n = 0, j = 0, pk = 0, p = null; for (const r of REC) if (r.t >= t0 && r.t < t1) for (const x of r.a){ e += x * x; n++; pk = Math.max(pk, Math.abs(x)); if (p !== null) j = Math.max(j, Math.abs(x - p)); p = x; } return {rms: 20 * Math.log10(Math.max(1e-7, Math.sqrt(e / Math.max(1, n)))), jump: j, peak: pk, n}; };
})();"""
bad = []
def ok(c, what):
    print(('ok    ' if c else 'FAIL  ') + what)
    if not c: bad.append(what)
with sync_playwright() as p:
    b = p.chromium.launch(channel='chrome', headless=True, args=['--mute-audio']); pg = b.new_page(); errs = []
    pg.on('console', lambda m: errs.append(m.text) if m.type in ('error', 'warning') else None); pg.on('pageerror', lambda e: errs.append(str(e)))
    pg.on('request', lambda r: errs.append('asked for ' + r.url) if not re.search(r'/tests/sfx\.html|/src/(sfx|cards)\.js|favicon|^blob:', r.url) else None)
    pg.route('**/favicon.ico', lambda r: r.fulfill(status=204)); pg.add_init_script(TAP)
    pg.goto(f'http://127.0.0.1:{srv.server_port}/tests/sfx.html'); J = pg.evaluate; pg.set_default_timeout(120000)
    names, ids = J('SFX.names'), J('CARDS.map(c => c[0])'); src = open(os.path.join(R, 'src/sfx.js'), encoding='utf-8').read(); do = lambda k: WHAT in ('all', k)
    raw = lambda x, s, **o: J('a => measure(...a)', [x, s, dict(raw=True, **o)]); cooked = lambda x, s, **o: J('a => measure(...a)', [x, s, o])
    def save(name, items, sec, cols, w, h):
        with open(os.path.join(R, 'shots', name), 'wb') as f: f.write(base64.b64decode(J('a => sheet(...a)', [items, sec, cols, w, h])))

    # ---- effects ----
    if WHAT in ('all', 'levels', 'effects'):
        asked = re.search(r'Names: (tap[^.]*)\.', open(os.path.join(R, 'DESIGN.md'), encoding='utf-8').read()).group(1).split(', '); lv = {}
        ok(sorted(names) == sorted(asked) and sorted(WANT) == sorted(names), 'the effects are the ones in DESIGN.md')
        print(f"{'':10} {'raw peak':>8} {'peak':>6} {'all':>6} {'phone':>6} {'want':>6} {'length':>6}   level to use")
        for n in names:
            s = 8 if n in ('over', 'season') else 4; four = [raw(n, s, seed=k) for k in range(1, 5)]; m = cooked(n, s); ph = sum(x['phone'] for x in four) / 4; rp = max(x['peak'] for x in four)
            now = float(re.search(r"[{ ]" + n + r": \[([\d.]+),", src).group(1)); lv[n] = float(f"{now * 10 ** ((WANT[n] - ph) / 20):.3g}"); lo, hi = LEN.get(n, (.1, 1.7))
            print(f"{n:10} {rp:8.3f} {m['peak']:6.3f} {m['full']:6.1f} {ph:6.1f} {WANT[n]:6.1f} {m['len']:6.2f}   {lv[n]:.3g}")
            t = [w for w, c in {'NaN': m['nan'], 'silent': m['peak'] < .01, 'peak': m['peak'] >= .95, 'leans on the limiter': rp > .75, 'loudness': abs(ph - WANT[n]) > 1.5, 'length': not lo <= m['len'] <= hi, 'starts late': m['first'] > .06, 'never ends': m['tail'] > -66, 'clicks at the ends': max(x['ends'] for x in four) > .02, 'offset': abs(m['dc']) > .002}.items() if c]
            if t and WHAT != 'levels': ok(False, f'{n}: ' + ', '.join(t))
        if WHAT == 'levels': print(json.dumps(lv)); b.close(); sys.exit()
        ok(True, 'every effect measured')

    # ---- birds ----
    if do('birds'):
        own, no = J('CARDS.filter(c => SFX.has(c[0])).length'), J('CARDS.filter(c => !SFX.has(c[0])).map(c => c[0] + " " + c[1])')
        print(f'{len(ids)} birds: {own} written by hand, {len(no)} worked out' + (': ' + ', '.join(no) if no else '')); J('ids => { for (const i of ids) dry(i, 0, 0); }', ids[:20])
        JUDGE = '''own => { const out = []; for (const c of CARDS) for (const k of c[4]) for (let s = 0; s < 3; s++){ const b = 'cms'.indexOf(k), d = dry(c[0], b, s, own), p = SFX.plan(c[0], {b, seed: s, own}), set = [[2,4,7,9,11],[0,2,4,7,9],[0,2,5,7,10]][b];
              d.name = c[1]; d.b = b; d.odd = p.odd; d.out = 0; for (const n of p.notes) if (n.c != null){ const g = ((n.c * 12 - Math.log2(293.6648) * 12) % 12 + 12) % 12, e = Math.min(...set.map(x => Math.min(Math.abs(g - x), 12 - Math.abs(g - x)))); d.out = Math.max(d.out, e); }
              const f = p.notes.flatMap(n => n.y.map(q => 2 ** q[1])); d.lo = Math.min(...f); d.hi = Math.max(...f); out.push(d); } return out; }'''
        def judge(D):
          fail = {}
          for d in D:
              for w, c in {'NaN': d['nan'], 'silent': d['peak'] < .05, 'too high a peak': d['peak'] > .76, 'length ' + f"{d['len']:.2f}": not .599 <= d['len'] <= 1.801, 'offset': abs(d['dc']) > .002, 'click at the start': d['start'] > .01, 'click at the end': d['end'] > .01, 'loudness ' + f"{d['loud']:.0f}": not -23 <= d['loud'] <= -10, 'out of key': d['out'] > .05, 'words not understood ' + ' '.join(d['odd']): bool(d['odd']), f"pitch {d['lo']:.0f} to {d['hi']:.0f}": d['lo'] < 90 or d['hi'] > 9000}.items():
                if c: fail.setdefault(d['id'] + ' ' + d['name'], set()).add(w)
          return fail
        D = J(JUDGE, True); fail = judge(D)
        for k, v in fail.items(): ok(False, f"{k}: {', '.join(sorted(v))}")
        ls = sorted(d['len'] for d in D); ms = sorted(d['ms'] for d in D); ok(not fail, f"{len(D)} performances: in key, right length ({ls[0]:.2f} to {ls[-1]:.2f} s, middle {ls[len(ls) // 2]:.2f}), level, clean ends; made in {ms[len(ms) // 2]:.1f} ms, slowest {ms[-1]:.1f}")
        G = J(JUDGE, False); fail = judge(G)      # and what a card without a line of its own would get
        for k, v in fail.items(): ok(False, f"worked out, {k}: {', '.join(sorted(v))}")
        kin = J('CARDS.map(c => [c[1], SFX.kin(c[0])])'); by = {}; [by.setdefault(k[:34] or 'a small phrase of its own', []).append(n) for n, k in kin]; ok(not fail, f'the {len(G)} worked-out performances pass the same checks'); [print(f"      {k}: {', '.join(v)}") for k, v in by.items()]
        K = dict(kin); ok('heron' in K['Bittern'] and 'crane' in K['Grey Crowned Crane'] and 'owl' in K['Eurasian Eagle-Owl'] and 'tern' in K['Inca Tern'] and K['Eastern Bluebird'] == K['Western Meadowlark'] == '', 'families go by whole words')
        ok(J("['0k', '0v', '02', '0u', '03', '1x', '68', '69', '7i', '7z'].map(i => C[i].name)") == ['Cuckoo', 'Tawny Owl', 'Wren', 'Common Crane', 'Nightingale', 'Bittern', 'Rosy-faced Lovebird', 'Blue-and-yellow Macaw', 'African Emerald Cuckoo', 'Mrs Gould’s Sunbird'], 'the ids still belong to the birds the songs were written for')
        cdp = pg.context.new_cdp_session(pg); cdp.send('Emulation.setCPUThrottlingRate', {'rate': 6}); slow = J("CARDS.slice(0, 40).map(c => dry(c[0], undefined, 5).ms).sort((a, b) => a - b)"); cdp.send('Emulation.setCPUThrottlingRate', {'rate': 1}); ok(slow[-3] < 40, f'on a device six times slower: {slow[len(slow) // 2]:.0f} ms, slowest {slow[-1]:.0f}')
        x = J('''async () => { const o = []; for (const c of CARDS){ const m = await measure('song:' + c[0], 3.4, {raw: true}); if (m.nan || m.peak < .02 || m.peak > .9 || m.tail > -55 || m.first > .3) o.push([c[1], m.peak, m.tail, m.first]); } return o; }'''); ok(not x, f'every card sounds in its habitat, below the limiter {x or ""}')
        same = J('''async () => { let e = 0, d = 0; for (const id of ['02', '03', '06', '0n', '0k']){ const a = SFX.bake(SFX.plan(id, {seed: 1})), b = SFX.bake(SFX.plan(id, {seed: 1})), c = SFX.bake(SFX.plan(id, {seed: 2})); if (a.length !== b.length || a.some((x, i) => x !== b[i])) e++; if (a.length === c.length && !a.some((x, i) => x !== c[i])) d++; } return [e, d]; }'''); ok(same == [0, 0], 'the same seed sings the same, another seed sings differently')
        # a few everyone knows, heard back from the sound itself: the strongest pitch every 5 ms
        def heard(i, bed):
            t = J('a => track(...a)', [i, {'b': bed, 'seed': 1}]); top = max(x[2] for x in t['L']); return t, [x for x in t['L'] if x[2] > top - 18]
        mid = lambda L: sorted(L)[len(L) // 2]; import math; st = lambda a, c: 12 * math.log2(a / c)
        for bed in (0, 1, 2):
            t, L = heard('0k', bed); n = t['notes']; f = [mid([x[1] for x in L if a + .02 < x[0] < a + d - .03]) for a, d in n]; ok(len(n) == 4 and 2.8 < st(f[0], f[1]) < 4.2 and 450 < f[1] < f[0] < 850, f'cuckoo, {J("SFX.places")[bed]}: two notes, the second a third lower ({f[0]} Hz, {f[1]} Hz, {st(f[0], f[1]):.1f} semitones)')
        t, L = heard('0v', 0); n = t['notes']; ok(max(x[1] for x in L) < 1000 and n[0][1] > .3 and n[1][1] < .12 and n[2][1] > .55 and n[1][0] - n[0][0] - n[0][1] > .2, f"tawny owl: below 1 kHz ({mid([x[1] for x in L])} Hz), a long note, a pause, a short one and a long wavering one")
        t, L = heard('02', 0); ok(len(t['notes']) / t['len'] > 13 and 3300 < mid([x[1] for x in L]) < 6000, f"wren: {len(t['notes']) / t['len']:.0f} notes a second around {mid([x[1] for x in L])} Hz")
        h = J('''() => { const o = {}; for (const id of ['0u', '0k']){ const a = SFX.bake(SFX.plan(id, {seed: 1})), F = frames(a, 2048, 1024); let lo = 0, hi = 0; for (const m of F) for (let i = 20; i < 900; i++) (i * 44100 / 2048 < 1300 ? lo += m[i] * m[i] : hi += m[i] * m[i]); o[id] = hi / lo; } return o; }'''); t, L = heard('0u', 1); ok(600 < mid([x[1] for x in L]) < 1900 and h['0u'] > 10 * h['0k'], f"crane: a low trumpet, rich in harmonics ({mid([x[1] for x in L])} Hz; {h['0u']:.2f} of it above 1.3 kHz, the cuckoo {h['0k']:.3f})")
        t, L = heard('03', 0); g = [x[2] for x in t['L']]; n = t['notes']; lv = [max(x[2] for x in t['L'] if a <= x[0] < a + d) for a, d in n[:4]]; ok(lv[0] < lv[1] < lv[2] and lv[0] < max(g) - 6, f'nightingale: slow whistles swell before the rush ({", ".join(f"{x:.0f}" for x in lv)} dB)')
        # choruses
        P = J('''async () => { const out = [], pick = (L, n) => L.sort((a, b) => (Math.sin(a.charCodeAt(1) * 99 + a.charCodeAt(0) * 7 + n) - Math.sin(b.charCodeAt(1) * 99 + b.charCodeAt(0) * 7 + n))).slice(0, 5);
            for (let b = 0; b < 3; b++){ const L = lives(b), all = L.map(id => dry(id, b, 0)), by = k => [...all].sort((x, y) => y[k] - x[k]).slice(0, 5).map(x => x.id), hi = L.map(id => [id, Math.max(...SFX.plan(id, {b, seed: 0}).notes.map(n => n.c || 0))]).sort((x, y) => y[1] - x[1]).slice(0, 5).map(x => x[0]);
              const sets = [['the loudest', by('loud')], ['the sharpest peaks', by('peak')], ['the highest', hi], ...[1, 2, 3, 4].map(n => ['any five', pick([...L], n)])];
              for (const [w, five] of sets){ const s = 'chorus:' + five.join(','), r = await SFX.render(s, 7, {b, raw: true, seed: 3}), m = await SFX.render(s + '+music:day+invite@1+egg@1.5', 7, {b, seed: 3}); out.push([b, w, five.map(i => C[i].name).join(', '), r.peak, m.peak, dB(rms(r, 0, 3 * R)), m.some(x => x !== x)]); } } return out; }''')
        for q in P: print(f"      {J('SFX.places')[q[0]]:7} {q[1]:18} {q[3]:.2f} before the limiter, {q[4]:.2f} with music and effects   {q[2]}")
        ok(all(q[4] < .95 and q[3] < 1.35 and not q[6] for q in P), f'five-bird choruses: never past {max(q[4] for q in P):.2f}'); ok(sum(q[3] > .9 for q in P) <= len(P) // 4, 'and hardly any lean on the limiter')
        q = J('''async () => { const go = async (o, s) => { const a = await SFX.render(s, 5, Object.assign({seed: 4, b: 1}, o)); let e = 0; for (let i = 0; i < 3 * R; i++) e += a[i] * a[i]; return Math.sqrt(e); }; return await go({v: .1}, 'song:06') / await go({v: .1, raw: true}, 'song:06'); }'''); ok(.93 < q < 1.07, f'the limiter leaves quiet sounds alone (x{q:.3f})')
        q = J('''async () => { const bands = async s => { const a = high(await SFX.render(s, 14, {seed: 9, b: 1}), 200, R), low = new Float32Array(a.length); let y = 0, z = 0; for (let i = 0; i < a.length; i++){ y += .06 * (a[i] - y); z += .06 * (y - z); low[i] = z; } return [[3.2, 5.4], [11, 14]].map(([x, w]) => dB(rms(low, x * R | 0, w * R | 0))); };
            const alone = await bands('music:day'), sung = await bands('music:day+song:08@3+song:02@4'); return [alone, sung]; }'''); ok(q[1][0] < q[0][0] - 3 and abs(q[1][1] - q[0][1]) < 1.5, f"the music steps back for the birds ({q[0][0]:.0f} to {q[1][0]:.0f} dB) and comes forward again ({q[0][1]:.0f}, {q[1][1]:.0f})")

    # ---- music ----
    if do('music'):
        for m in J('SFX.moods'):
            q = J('''async m => { const a = await SFX.render('music:' + m, 180, {seed: 5}), r = await SFX.render('music:' + m, 60, {seed: 5, raw: true}), h = high(a, 250, R), w = []; for (let t = 2; t < 176; t += 4) w.push(dB(rms(a, t * R, (t + 4) * R)));
                const hop = R / 4 | 0, G = frames(a, 4096, hop).map(f => { const v = new Float32Array(36); for (let i = 12; i < 140; i++){ const k = Math.floor(12 * Math.log2(i * R / 4096 / 125)); if (k >= 0 && k < 36) v[k] += f[i]; } return v; }), mean = G[0].map((_, k) => G.reduce((s, v) => s + v[k], 0) / G.length); for (const v of G) for (let k = 0; k < 36; k++) v[k] -= mean[k];
                const like = (i, j, n) => { let s = 0, p = 0, q = 0; for (let t = 0; t < n; t++) for (let k = 0; k < 36; k++){ const x = G[i + t][k], y = G[j + t][k]; s += x * y; p += x * x; q += y * y; } return s / Math.sqrt(p * q); }; let again = -1, at = 0; for (let i = 8; i < 400; i += 40) for (let j = i + 40; j + 80 < G.length; j++){ const c = like(i, j, 80); if (c > again){ again = c; at = (j - i) / 4; } }      // any twenty seconds against any later twenty
                const F = frames(a.slice(0, 60 * R), 2048, 4096); let lo = 0, up = 0; for (const f of F) for (let i = 1; i < 1024; i++) (i * R / 2048 < 1800 ? lo += f[i] * f[i] : up += f[i] * f[i]); let jump = 0; for (let i = 1; i < a.length; i++) jump = Math.max(jump, Math.abs(a[i] - a[i - 1]));
                return {nan: a.some(x => x !== x), all: dB(rms(h)), low: Math.min(...w), top: Math.max(...w), again, at, up: dB(Math.sqrt(up / lo)), peak: a.peak, raw: r.peak, jump}; }''', m)
            print(f"      music {m:5} average {q['all']:.1f} dB (phone), four-second stretches {q['low']:.0f} to {q['top']:.0f}, most like itself {q['again']:.2f} at {q['at']:.0f} s, above 1.8 kHz {q['up']:.0f} dB, peak {q['peak']:.2f}")
            ok(not q['nan'] and abs(q['all'] - MUSIC) < 2 and q['top'] - q['low'] < 14 and q['jump'] < .05, f'{m}: level, no holes, no outbursts, no clicks'); ok(q['again'] < .75, f'{m}: no twenty seconds come round again in three minutes'); ok(q['up'] < -14, f'{m}: leaves the high air to the birds')
        q = J('''async () => { const o = []; for (const b of [0, 1, 2]){ const a = await SFX.render('air:' + b, 30, {seed: 3}), F = frames(a, 1024, 4096), k = [0, 0, 0]; for (const f of F) for (let i = 1; i < 512; i++){ const z = i * R / 1024; k[z < 450 ? 0 : z < 1600 ? 1 : 2] += f[i] * f[i]; } o.push([dB(rms(a)), ...k.map(x => +(x / (k[0] + k[1] + k[2])).toFixed(2))]); } return o; }'''); print(f'      air [level, below 450 Hz, middle, above 1.6 kHz]: {q}'); ok(q[0][3] > q[2][3] and q[2][2] > q[0][2] and q[1][1] > q[2][1] and all(-62 < x[0] < -38 for x in q), 'the air: leaves in the canopy, wind over the meadow, water on the shore')

    if do('pictures'):
        its = J('CARDS.map(c => ["song:" + c[0], c[0] + " " + c[1] + (SFX.has(c[0]) ? "" : " (worked out)")])')
        for k in range(0, len(its), 24): save(f'sfx-songs-{k // 24 + 1}.png', its[k:k + 24], 2, 4, 340, 170)
        save('sfx-effects.png', [[n, n] for n in names], 2.2, 4, 340, 170); save('sfx-music.png', [['music:' + m, f'{m}, {w}', {'b': k}] for m in J('SFX.moods') for k, w in enumerate(J('SFX.places'))], 24, 2, 700, 200)
        save('sfx-chorus.png', [['chorus:02,06,0n,0i,08', 'canopy: wren, robin, blackbird, nuthatch, blue tit', {'b': 0}], ['chorus:0u,0k,03,0a,01', 'meadow: crane, cuckoo, nightingale, sparrow, goldfinch', {'b': 1}], ['chorus:0e,0p,0q,0s,05', 'shore: avocet, tern, mallard, osprey, kingfisher', {'b': 2}]], 7, 1, 1300, 240); print('pictures are in shots/')

    # ---- a live page ----
    if do('live'):
        pg.reload(); L1 = J("[SFX.song('02'), SFX.song('nope'), SFX.song(null), SFX.song('0k', {b: 2, when: 3}), SFX.chorus(['02', '06', '0n']), SFX.chorus([]), SFX.chorus(null)]"); ok(all(isinstance(x, (int, float)) and .5 < x < 6 for x in L1[:5]) and L1[5:] == [0, 0], f'songs answer with their length before any sound: {[round(x, 2) for x in L1]}')
        J("SFX.play('invite'); SFX.music('home'); SFX.hold(false); SFX.place(1)"); pg.wait_for_timeout(200)
        ok(J('MADE') == 0 and J('SFX.stats().state') == 'none', 'nothing exists before the first tap')
        pg.mouse.click(5, 5); pg.wait_for_timeout(4500); ok(J('MADE') == 1 and J('SFX.stats().state') == 'running', 'a tap starts it'); now = lambda: J('CTX.currentTime')
        ok(J('span(CTX.currentTime - 2, CTX.currentTime).rms') > -62, 'music asked for before the tap is playing')
        def silent(js, what, back):
            J("SFX.play('goal'); SFX.song('0k'); SFX.play('over')"); pg.wait_for_timeout(300); loud = J('span(CTX.currentTime - .15, CTX.currentTime).rms')
            t = J(f'(() => {{ const t = CTX.currentTime; {js}; return t; }})()'); pg.wait_for_timeout(700); s = J(f'span({t} + .075, {t} + .6)'); st = J('SFX.stats()')
            ok(loud > -45 and s['rms'] < -75, f"{what}: {loud:.0f} dB, then {s['rms']:.0f} within 75 ms"); n = J("SFX.song('02')"); ok(.5 < n < 2.2, 'and a song still answers with its length'); J(back); pg.wait_for_timeout(2600); return st
        J('SFX.musicOn(false)'); pg.wait_for_timeout(300); st = J('SFX.stats()'); ok(st['music'] == 0 and st['air'] == 0, 'musicOn(false): music and air gone'); st = silent('SFX.on(false)', 'on(false) with no music', 'SFX.on(true)'); ok(st['fx'] + st['birds'] == 0, 'and its voices are freed'); pg.wait_for_timeout(3000)
        J("SFX.musicOn(true)"); pg.wait_for_timeout(4500); a = J('span(CTX.currentTime - 2, CTX.currentTime).rms'); t = J("(() => { const t = CTX.currentTime; SFX.musicOn(false); return t; })()"); pg.wait_for_timeout(700); s = J(f'span({t} + .06, {t} + .6)')
        ok(a > -62 and s['rms'] < -72, f"musicOn(false) alone: {a:.0f} dB, then {s['rms']:.0f}"); J("SFX.musicOn(true); SFX.music('day')"); pg.wait_for_timeout(5000)
        base = J('span(CTX.currentTime - 3, CTX.currentTime)'); J("SFX.song('0k'); SFX.play('goal')"); pg.wait_for_timeout(500); a = J('span(CTX.currentTime - .2, CTX.currentTime).rms'); t = J("(() => { const t = CTX.currentTime; SFX.on(false); return t; })()"); pg.wait_for_timeout(2700); s = J(f'span({t} + .1, {t} + .6)')
        ok(a > base['rms'] + 8 and s['rms'] < base['rms'] + 6 and J('SFX.stats().birds + SFX.stats().fx') == 0, f"on(false) with music on: {a:.0f} dB, then {s['rms']:.0f}, against {base['rms']:.0f} for the music alone"); J('SFX.on(true)')
        st = silent('SFX.hold(true)', 'hold(true)', "SFX.play('goal'); SFX.song('02'); SFX.unlock(); 0"); ok(st['fx'] + st['music'] + st['birds'] + st['air'] == 0 and st['state'] == 'suspended', 'held: suspended, nothing left over'); ok(J('SFX.stats().state') == 'suspended' and J('MADE') == 1 and J('SFX.stats().nodes') == 0, 'a tap or a song while held does nothing')
        J('SFX.hold(false)'); pg.wait_for_timeout(4000); ok(J('SFX.stats().state') == 'running' and J('span(CTX.currentTime - 2, CTX.currentTime).rms') > -62, 'let go: the music comes back')
        J('for (let i = 0; i < 7; i++) SFX.hold(i % 2 === 0)'); pg.wait_for_timeout(600); ok(J('SFX.stats().state') == 'suspended', 'hold flicked on and off ends held'); J('SFX.hold(false)'); pg.wait_for_timeout(1500)
        J("Object.defineProperty(document, 'hidden', {value: true, configurable: true}); document.dispatchEvent(new Event('visibilitychange'))"); pg.wait_for_timeout(500); x = J('SFX.stats()'); J("Object.defineProperty(document, 'hidden', {value: false, configurable: true}); document.dispatchEvent(new Event('visibilitychange'))"); pg.wait_for_timeout(2500); ok(x['state'] == 'suspended' and x['nodes'] == 0 and J('SFX.stats().state') == 'running', 'the page hidden: suspended; shown again: running')
        J('CTX.suspend()'); pg.wait_for_timeout(900); ok(J('SFX.stats().state') == 'running', 'an interruption from outside: it picks itself up')
        for a, c in (('day', 'late'), ('late', 'dawn'), ('dawn', 'home')):
            J(f"SFX.music('{a}')"); pg.wait_for_timeout(7000); t = now(); J(f"SFX.music('{c}')"); pg.wait_for_timeout(6000)
            w = [J(f'span({t} + {i}, {t} + {i + 1})') for i in range(6)]; ref = J(f'span({t} - 4, {t})'); ok(min(x['rms'] for x in w) > ref['rms'] - 20 and max(x['jump'] for x in w) < .03, f"{a} to {c}: {' '.join(str(round(x['rms'])) for x in w)} dB, before {ref['rms']:.0f}")
        ok(J('SFX.stats().playing') == 'home', 'and the mood is the last one asked for'); t = now(); J('for (let i = 0; i < 9; i++) SFX.place([0, 1, 2, null][i % 4])'); pg.wait_for_timeout(1500); ok(J(f'span({t}, {t} + 1.4)')['jump'] < .03, 'looking from habitat to habitat makes no clicks'); J('SFX.place(1)')
        # a row waking as in the game: it grows, and each wake-up costs little
        row = J('''async () => { const out = []; for (const [i, id] of ['02', '06', '0n', '0k', '03'].entries()){ const t0 = performance.now(), s = SFX.song(id, {b: 1, pan: -.6 + i * .3}), ms = performance.now() - t0; await sleep(300); out.push([+s.toFixed(2), +ms.toFixed(1), SFX.stats().birds]); await sleep(Math.min(1100, s * 800) - 300); } return out; }'''); x = J('span(CTX.currentTime - 5, CTX.currentTime)'); ok(row[-1][2] > row[0][2] and x['peak'] < .95 and max(r[1] for r in row) < 60, f"five birds waking: [seconds, ms to start, voices] {row}, peak {x['peak']:.2f}")
        J('SFX.ready(["01", "0s", "0i"], 0)'); pg.wait_for_timeout(800); ok(J('(() => { const m = SFX.stats().made; const t = performance.now(); SFX.song("0s", {b: 0}); return performance.now() - t < 4 && SFX.stats().made === m; })()'), 'ready() has the song made beforehand'); pg.wait_for_timeout(2500)
        J("SFX.music(null)"); pg.wait_for_timeout(11000); st = J('SFX.stats()'); ok(st['nodes'] == 0 and st['air'] == 0, f'music(null) fades out and frees everything {st["nodes"]}')
        J("for (let i = 0; i < 5; i++){ for (const n of SFX.names) SFX.play(n); for (const c of CARDS.slice(0, 20)) SFX.song(c[0], {b: 0}); SFX.chorus(['02', '06', '0n', '08', '0t']); }"); st = J('SFX.stats()'); pg.wait_for_timeout(600); x = J('span(CTX.currentTime - .6, CTX.currentTime)'); ok(st['fx'] <= 12 and st['birds'] <= 20 and x['peak'] < .95, f"everything asked for at once: {st['fx']} effects, {st['birds']} birds, {st['nodes']} nodes, peak {x['peak']:.2f}")
        pg.wait_for_timeout(9000); ok(J('SFX.stats().nodes') == 0, 'and all of it is freed'); ok(J('SFX.stats().made') <= 40, 'songs kept in memory stay few')
        J("for (const x of [undefined, null, 'nope', '__proto__', 'constructor', 7, {}]){ SFX.play(x); SFX.music(x); SFX.song(x); SFX.place(x); SFX.ready(x); SFX.chorus(x); SFX.chorus([x]); } SFX.play('tap', null); SFX.play('tap', {v: 'x', pan: NaN}); SFX.song('02', {v: -4, pan: 99, when: 'x', b: 9}); SFX.song('02', null); SFX.hold(); SFX.on(true); SFX.musicOn(true); SFX.init(); SFX.unlock()"); r = J("Promise.all([SFX.render('nope', 1), SFX.render(null, 'x'), SFX.render('music:zz', 1)]).then(a => a.map(x => x.length + ':' + x.peak))"); ok(all(x.endswith(':0') for x in r), 'odd arguments are shrugged off')
        J("SFX.music('day')"); pg.wait_for_timeout(12000); st = J('SFX.stats()'); ok(st['nodes'] < 500, f"the day in full swing: {st['music']} voices, {st['nodes']} nodes")
        pg.close(run_before_unload=False); pg2 = b.new_page(); pg2.on('pageerror', lambda e: errs.append(str(e))); pg2.add_init_script('delete window.AudioContext; delete window.webkitAudioContext; delete window.OfflineAudioContext; delete window.StereoPannerNode;')
        pg2.goto(f'http://127.0.0.1:{srv.server_port}/tests/sfx.html'); pg2.mouse.click(5, 5); pg2.evaluate("SFX.play('goal')"); ok(pg2.evaluate("SFX.render('goal', 1).then(a => a.length)") == 44100 and pg2.evaluate("SFX.song('02')") > .5, 'a browser with no WebAudio: silent, no errors')
    ok('</scr' + 'ipt' not in src and 'fetch(' not in src and 'import ' not in src and 'http' not in src, 'plain script, no network'); ok(not errs, 'no console errors ' + str(errs[:4])); b.close()
print('SFX CHECK: ' + ('all passed' if not bad else f'{len(bad)} FAILED: ' + ' | '.join(x[:60] for x in bad))); sys.exit(1 if bad else 0)
