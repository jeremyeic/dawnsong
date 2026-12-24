// ===== WORLD: the 3D valley at first light. Pictures only: it knows no rules, and the page works without it. =====
// An original place, every shape and colour made here in code. Front to back (+z is towards the viewer): a bank with the
// feeding stone, an arm of the lake with five stones, a rising meadow, an old spreading tree, then ridges in the mist.
// M is the model asked for; R holds the numbers being drawn and follows it. Positions on the page come from plain numbers
// (pose, project), so at() and pick() agree with each other and work with no picture at all.
const WORLD = (() => {
let T = null;
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), lerp = (a, b, t) => a + (b - a) * t, sm = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const ease = {io: t => .5 - Math.cos(Math.PI * t) / 2, out: t => 1 - Math.pow(1 - t, 3), in: t => t * t, lin: t => t, back: t => 1 + 2.2 * Math.pow(t - 1, 3) + 1.2 * Math.pow(t - 1, 2)};
const num = (v, d = 0) => Number.isFinite(+v) ? +v : d, RAD = Math.PI / 180, TAU = Math.PI * 2;
let seed = 7; const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; }, rr = (a, b) => a + rnd() * (b - a);
const hash = (x, y) => { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s); };
const vn = (x, y) => { const i = Math.floor(x), j = Math.floor(y), f = x - i, g = y - j, a = f * f * (3 - 2 * f), b = g * g * (3 - 2 * g); return lerp(lerp(hash(i, j), hash(i + 1, j), a), lerp(hash(i, j + 1), hash(i + 1, j + 1), a), b); };

let gl = null, canvas = null, scene, cam, W = 393, H = 852, dpr = 1, ready = false, lost = false, paused = false, still = false, area = null, onMove = null;
let level = 'auto', q = 1, raf = 0, last = 0, time = 0, dirty = true, busyUntil = 0, drawn = 0, clock = null;
const now = () => clock == null ? performance.now() : clock, live = () => ready && !lost && !paused && !document.hidden;
const X = {}, uni = {};

// ================= the lie of the land =================
// Left to right: goal stones on a rise, the garden in the middle, open lake with the waders on the right. In front: a bank
// with the feeding stone, the hive beside it, and the vine's frame further left.
const EDGE = x => .72 + .3 * Math.sin(x * .9 + .6) + .14 * Math.sin(x * 2.3), BANK = x => 4.42 + .22 * Math.sin(x * .7 + 2) - .01 * x * x;
const TREE = [-.35, -7.1];
function land(x, z){                                         // height of the ground; the water lies at 0
  const e = EDGE(x), inW = sm(e - .45, e + .85, z), bk = sm(BANK(x) - .5, BANK(x) + .8, z);
  let y = lerp(.13 + 1.0 * sm(e, -6.6, z) + (.1 * Math.sin(x * .8 + z * .5) + .16 * (vn(x * .8, z * .8) - .5)) * sm(e, -1.6, z), -.42 - .35 * sm(3, 9, Math.abs(x)) - .1 * vn(x * 1.3, z * 1.3), inW);
  y += .55 * Math.exp(-((x + 6.9) ** 2 / 5 + (z + 2.4) ** 2 / 3)) * (1 - inW);
  y = lerp(y, -.95, sm(4.7, 6.6, x + .6 * Math.sin(z * .55 + 1)) * sm(-19, -13, z)); y = lerp(y, .36 + .12 * vn(x * .9, z * .9) + .05 * (z - 4.6), bk);
  y += .42 * Math.exp(-((x - TREE[0]) ** 2 / 4.5 + (z - TREE[1]) ** 2 / 2.6)); return y - 2.4 * sm(-9.5, -17, z);
}
// five places in each habitat: canopy (on the limbs), meadow (clearings), shore (stones)
const SPOT = [[[-3.05, 3.6, -4.9], [-1.55, 2.78, -4], [.05, 3.8, -4.7], [1.6, 2.86, -3.9], [3.1, 3.68, -4.9]],
  [[-2.95, 0, -2.55], [-1.5, 0, -.95], [-.05, 0, -2.75], [1.45, 0, -1.05], [2.95, 0, -2.45]], [[-2.72, .2, 1.62], [-1.38, .18, 3.0], [0, .2, 1.7], [1.38, .18, 3.05], [2.72, .2, 1.66]]];
SPOT[1].forEach(s => { s[1] = land(s[0], s[2]) + .02; });
const STONE = [0, 5.55], WADER = [[6.3, -.02, .5], [7.75, -.02, 1.35], [9.2, -.02, .45]], MIST = [7.8, .95, -2.6], HIVE = [-3.42, .42, 4.98], GOAL = [0, 1, 2, 3].map(k => { const x = -8.55 + k * 1.12, z = -2.1 - .55 * Math.sin((k + .5) / 4 * Math.PI); return [x, land(x, z), z]; });
const VINE = {x: -7.9, z: 5.5, dx: .52, dy: .56}, vineRows = () => { const t = M.trellis; return t && t.cols ? Math.max(1, Math.ceil((t.leaf || []).length / t.cols)) : 6; };
const vineLeaf = (k, t) => { const c = t.cols, r = Math.floor(k / c), i = k % c; return [VINE.x + (i - (c - .5) / 2 + (r % 2) * .5) * VINE.dx, land(VINE.x, VINE.z) + .5 + r * VINE.dy + .06 * Math.sin(i * 1.9 + r), VINE.z + .05 * Math.cos(i * 1.3 + r * 2)]; };
const trayN = () => (M.tray || []).length > 5 || num(M.x) & 8 ? 7 : 5, traySlot = (k, n) => { const o = k - (n - 1) / 2; return [o * (n > 5 ? .885 : 1.06), .78, STONE[1] + .07 - .035 * o * o + (n > 5 ? (k % 2 ? .2 : -.16) : 0)]; };
const lampSpot = b => b === 0 ? [-.72, 4.55, -4.2] : b === 1 ? [.72, land(.72, -2) + 1.75, -2] : [.68, 1.6, 2.35];
const FOODS = {s: '#d9a53c', b: '#c23a66', g: '#8fb75a', f: '#4f9cc9', n: '#f08a4e', h: '#f5b638'};

// ================= where the camera stands =================
// The page leaves this much free: the top 60% held upright, the left 55% held sideways. frame() says it exactly.
const region = () => { if (area) return area; const m = Math.min(W, H) * .016;
  if (W > H) return {x: m, y: H < 500 ? 44 : 64, w: W * .55 - 2 * m, h: H - (H < 500 ? 44 : 64) - m}; const top = clamp(H * .062, 40, 70); return {x: m, y: top, w: W - 2 * m, h: H * .6 - top - 4}; };
const unit = (c, x, y, z) => { x -= c.x; y -= c.y; z -= c.z; const cy = Math.cos(c.yaw), sy = Math.sin(c.yaw), x1 = x * cy - z * sy, z1 = x * sy + z * cy, cp = Math.cos(c.pitch), sp = Math.sin(c.pitch), d = Math.max(.05, -(z1 * cp + y * sp)); return [x1 / d, -(y * cp - z1 * sp) / d, d]; };
const project = (c, p) => { const u = unit(c, p[0], p[1], p[2]); return {x: c.cx + u[0] * c.f, y: c.cy + u[1] * c.f, s: c.f / u[2], d: u[2]}; };
function rayFrom(c, px, py){ const X1 = (px - c.cx) / c.f, Y1 = -(py - c.cy) / c.f, cp = Math.cos(c.pitch), sp = Math.sin(c.pitch), y = Y1 * cp - sp, z1 = -cp - Y1 * sp, cy = Math.cos(c.yaw), sy = Math.sin(c.yaw), l = Math.hypot(X1, Y1, 1); return [(X1 * cy + z1 * sy) / l, y / l, (-X1 * sy + z1 * cy) / l]; }
function fit(A, t, dist, yaw, pitch, pts, o = {}){            // stand at a distance from t and choose the zoom that shows every point inside A
  const p = pitch * RAD, a = yaw * RAD, c = {x: t[0] + dist * Math.sin(a) * Math.cos(p), y: t[1] + dist * Math.sin(p), z: t[2] + dist * Math.cos(a) * Math.cos(p), yaw: a, pitch: p, f: 1, cx: 0, cy: 0};
  let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9; for (const k of pts) { const u = unit(c, k[0], k[1], k[2]); x0 = Math.min(x0, u[0]); x1 = Math.max(x1, u[0]); y0 = Math.min(y0, u[1]); y1 = Math.max(y1, u[1]); }
  c.f = Math.min(A.w / (x1 - x0), A.h / (y1 - y0), o.max || 1e9); c.cx = A.x + A.w / 2 - (x0 + x1) / 2 * c.f; c.cy = A.y + A.h - y1 * c.f - (A.h - (y1 - y0) * c.f) * (o.low == null ? .3 : o.low); c.t = t; c.dist = dist; return c;
}
const around = (s, w = .64, h = 1.2, d = .1) => [[s[0] - w, s[1] - d, s[2]], [s[0] + w, s[1] - d, s[2]], [s[0], s[1] + h, s[2]]];
const wide = A => clamp((A.w / A.h - .8) / .6);
const VIEWS = {
  board: A => fit(A, [0, 1.6, -.6], 21, 0, lerp(25, 19, wide(A)), SPOT.flatMap(b => b.flatMap(s => around(s, .62, 1.12)))),
  home: A => { const up = H > W, B = {x: W * -.12, y: up ? H * .19 : H * .16, w: W * 1.24, h: up ? H * .43 : H * .66}; return fit(B, [0, 2.2, -4], 19, -7, 7.5, [[-4.6, -.2, 1], [4.6, -.2, 1], [0, 7.6, -7]], {low: .1}); },
  look: (A, b) => b === 'tray' ? fit(A, [0, .7, STONE[1]], 9, 0, 30, [...around(traySlot(0, trayN()), num(M.x) & 2 ? 1 : .5, .7), ...around(traySlot(trayN() - 1, trayN()), .5, .7), ...(num(M.x) & 2 ? around(HIVE, .45, 1.1) : [])], {low: .55}) :
    b === 'show' ? fit(A, [7.7, .8, 0], 12, 9, 12, [...WADER.flatMap(s => around(s, .75, 1.75, .3)), [7.8, 2.2, -2.6]], {low: .4}) :
    b === 'goals' ? fit(A, [-6.9, 1.3, -2.4], 11, -8, 12, GOAL.flatMap(s => around(s, .62, 1.95, .3)), {low: .45}) :
    b === 'trellis' ? fit(A, [VINE.x, 1.6, VINE.z], 11, -5, 7, (t => [0, t.cols - 1, t.cols * (vineRows() - 1), t.cols * vineRows() - 1].flatMap(k => around(vineLeaf(k, t), .34, .34, .34)))(M.trellis && M.trellis.cols ? M.trellis : {cols: 5}), {low: .45}) :
    fit(A, [[0, 3.4, -4.6], [0, 1, -1.8], [0, .5, 2.2]][b] || [0, 1, -1.8], [13, 13, 12][b] || 13, [5, -6, 5][b] || 0, [10, 24, 25][b] || 20, (SPOT[b] || SPOT[1]).flatMap(s => around(s, .6, b ? 1.3 : 1.15)), {low: .42}),
  bird: (A, i) => { const o = birdAt(i); if (!o) return VIEWS.board(A); const s = o.pos, h = o.h || 1.2; return fit(A, [s[0], s[1] + h * .5, s[2]], 6.4, s[0] * -3 + 6, s[1] > 2 ? 6 : 13, [[s[0] - h * .8, s[1] - .25, s[2]], [s[0] + h * .8, s[1] - .25, s[2]], [s[0], s[1] + h * 1.12, s[2]]], {low: .4}); }
};
let view = {k: 'home', b: 0}, from = null, fromAt = 0, fromMs = 0;                                    // the view asked for, and the one being left
const free = {yaw: 0, pitch: 0, z: 1, px: 0, py: 0, vy: 0, vp: 0, vx: 0, vz: 0, held: false};           // what the finger has added to it
const LIM = {yaw: 17, up: 9, dn: 11, z: 2.6};
const mixCam = (a, b, k) => { if (k >= 1) return b; const o = {}; for (const i of ['x', 'y', 'z', 'yaw', 'pitch', 'cx', 'cy']) o[i] = lerp(a[i], b[i], k); o.f = a.f * Math.pow(b.f / a.f, k); return o; };
let memo = null, memoKey = '';
function goalCam(){                                          // the view asked for, with nothing added
  const A = region(), o = view.k === 'bird' && birdAt(view.b), key = [view.k, view.b, W, H, A.x, A.y, A.w, A.h, trayN(), o ? o.pos.join() : ''].join('|'); if (key === memoKey) return memo; memoKey = key; return memo = VIEWS[view.k](A, view.b);
}
function camNow(settled){
  let c = goalCam(); const A = region();
  if (free.yaw || free.pitch || free.z !== 1 || free.px || free.py) {                                  // turn about the middle of the free area, then enlarge about it
    const mx = A.x + A.w / 2, my = A.y + A.h / 2, r = rayFrom(c, mx, my), t = c.t || [0, 1.6, -.6], d = Math.max(2, (t[0] - c.x) * r[0] + (t[1] - c.y) * r[1] + (t[2] - c.z) * r[2]), P = [c.x + r[0] * d, c.y + r[1] * d, c.z + r[2] * d];
    const yaw = c.yaw + free.yaw * RAD, pitch = clamp(c.pitch + free.pitch * RAD, 3 * RAD, 40 * RAD), hd = Math.hypot(c.x - P[0], c.z - P[2]), dv = Math.hypot(hd, c.y - P[1]), e = Math.atan2(c.y - P[1], hd) + (pitch - c.pitch), a = Math.atan2(c.x - P[0], c.z - P[2]) + free.yaw * RAD;
    c = {x: P[0] + dv * Math.cos(e) * Math.sin(a), y: P[1] + dv * Math.sin(e), z: P[2] + dv * Math.cos(e) * Math.cos(a), yaw, pitch, f: c.f * free.z, cx: 0, cy: 0}; const u = unit(c, P[0], P[1], P[2]); c.cx = mx - u[0] * c.f + free.px; c.cy = my - u[1] * c.f + free.py;
  }
  if (!settled && from) { const k = clamp((now() - fromAt) / fromMs); if (k >= 1) from = null; else c = mixCam(from, c, ease.io(k)); }
  return c;
}
function go(k, b, ms = 0){ const was = ready ? camNow() : null; Object.assign(free, {yaw: 0, pitch: 0, z: 1, px: 0, py: 0, vy: 0, vp: 0, vx: 0, vz: 0, held: false}); view = {k, b}; memoKey = ''; dirty = true;
  if (!was || ms <= 0 || still || !live()) { from = null; moved(); return Promise.resolve(); } from = was; fromAt = now(); fromMs = ms; wake(ms + 200); return wait(ms); }
function limits(hard){ const c = goalCam(), A = region(), over = hard ? 0 : 1, soft = (v, lo, hi, k) => v < lo ? lo + (v - lo) * k : v > hi ? hi + (v - hi) * k : v, k = over * .0; free.yaw = soft(free.yaw, -LIM.yaw, LIM.yaw, k); free.pitch = soft(free.pitch, -LIM.dn, LIM.up, k); free.z = clamp(free.z, 1, LIM.z);
  const mx = A.w * .5 * (free.z - 1), my = A.h * .5 * (free.z - 1); free.px = clamp(free.px, -mx, mx); free.py = clamp(free.py, -my, my); return c; }
function drag(dx, dy){ if (!dx && !dy) return; free.held = true; const k = clamp((free.z - 1) / .5), s = 26 / Math.max(260, region().w);
  free.yaw -= dx * s * (1 - k * .75); free.pitch += dy * s * .8 * (1 - k * .75); free.px += dx * k; free.py += dy * k; free.vy = lerp(free.vy, -dx * s * (1 - k * .75), .5); free.vp = lerp(free.vp, dy * s * .8 * (1 - k * .75), .5); free.vx = lerp(free.vx, dx * k, .5); free.vz = lerp(free.vz, dy * k, .5); limits(); dirty = true; wake(300); moved(); }
function zoom(k, x, y){ if (!(k > 0)) return; free.held = true; const A = region(), z0 = free.z, z1 = clamp(z0 * k, 1, LIM.z), g = z1 / z0, mx = A.x + A.w / 2, my = A.y + A.h / 2, fx = (x == null ? mx : x - box().left) - mx, fy = (y == null ? my : y - box().top) - my; free.px = (free.px - fx) * g + fx; free.py = (free.py - fy) * g + fy; free.z = z1; limits(); dirty = true; wake(300); moved(); }
function release(){ if (!free.held) return; free.held = false; if (still) free.vy = free.vp = free.vx = free.vz = 0; wake(900); }
function glide(dt){ if (free.held || !(Math.abs(free.vy) + Math.abs(free.vp) > .004 || Math.abs(free.vx) + Math.abs(free.vz) > .05)) return false; const k = Math.pow(.02, dt); free.yaw += free.vy * dt * 60; free.pitch += free.vp * dt * 60; free.px += free.vx * dt * 60; free.py += free.vz * dt * 60; free.vy *= k; free.vp *= k; free.vx *= k; free.vz *= k; limits(); return true; }
const moved = () => { if (onMove) try { onMove(); } catch (e) { console.warn('WORLD onMove', e); } };
const box = () => canvas && canvas.getBoundingClientRect ? canvas.getBoundingClientRect() : {left: 0, top: 0};

// ================= what is being shown =================
const blank = () => ({seat: 'A', x: 0, season: 0, lamp: null, tray: [], beds: [[], [], []], first: false, colour: '', show: [null, null, null], deck: 0, basket: {}, goals: [], trellis: null});
let M = blank(); const live3 = {birds: new Map()};
const birdAt = i => live3.birds.get(i) || null;
const R = {se: 0, lampX: 0, lampY: 3, lampZ: 0, lampK: 0, sing: 0, gust: 0, glow: 0, bloom: 0, dawn: 0};

// ================= what a finger can be on =================
// One list of targets gives both at() and pick(), so they can't disagree. A bird stands on its spot: a finger there finds the bird (with its b and j).
const offers = new Map(), keyOf = o => { const k = o.kind; return k + ':' + (k === 'bed' ? o.b : k === 'spot' ? o.b + ',' + o.j : k === 'bird' ? o.i : k === 'food' ? o.k + (o.h == null ? '' : ',' + o.h) : k === 'wader' || k === 'stone' || k === 'leaf' ? o.k : ''); };
const OKIND = new Set(['bed', 'spot', 'bird', 'food', 'shake', 'wader', 'mist', 'stone', 'hive', 'leaf', 'lamp']);
function offer(list){ offers.clear(); for (const o of list || []) if (o && OKIND.has(o.kind)) { offers.set(keyOf(o), o); } dirty = true; if (ready) glows(); wake(300); }
const offered = t => offers.has(keyOf(t)) || t.kind === 'food' && t.h != null && offers.has('food:' + t.k);
function places(){                                           // every target: where its middle is, and its size, in the valley's own measure
  const L = [], add = (kind, p, w, o) => L.push(Object.assign({kind, p, w}, o));
  M.beds.forEach((bed, b) => SPOT[b].forEach((s, j) => { const c = bed[j]; if (c) { const o = birdAt(c.i), h = o ? o.h : sizeOf(c.c).h, q1 = o ? o.pos : s; add('bird', [q1[0], q1[1] + Math.min(h * .5, .72), q1[2]], .62, {b, j, i: c.i}); } else add('spot', [s[0], s[1] + .3, s[2]], .62, {b, j}); }));
  const n = trayN(); M.tray.forEach((d, k) => { const p = traySlot(k, n), s = String(d); if (s.length > 1) { add('food', [p[0] - .24, p[1] + .12, p[2]], .28, {k, h: 0}); add('food', [p[0] + .24, p[1] + .12, p[2]], .28, {k, h: 1}); } else add('food', [p[0], p[1] + .12, p[2]], .42, {k}); });
  add('shake', [STONE[0], .3, STONE[1] + 1.05], .5, {}); M.show.forEach((c, k) => { if (c || k < 3) add('wader', [WADER[k][0], WADER[k][1] + .62, WADER[k][2]], .74, {k, none: !c}); }); add('mist', MIST, 1.1, {}); GOAL.forEach((g, k) => add('stone', [g[0], g[1] + .85, g[2]], .62, {k}));
  if (num(M.x) & 2) add('hive', [HIVE[0], HIVE[1] + .45, HIVE[2]], .5, {}); if (num(M.x) & 1 && M.lamp != null) add('lamp', lampSpot(M.lamp), .3, {}); if (M.trellis && M.trellis.cols) M.trellis.leaf.forEach((_, k) => add('leaf', vineLeaf(k, M.trellis), .3, {k}));
  return L;
}
const bedBox = (c, b) => { const P = SPOT[b].flatMap(s => around(s, .6, 1.2, .25)).map(p => project(c, p)), x0 = Math.min(...P.map(p => p.x)), x1 = Math.max(...P.map(p => p.x)), y0 = Math.min(...P.map(p => p.y)), y1 = Math.max(...P.map(p => p.y)); return {x0, x1, y0, y1, x: (x0 + x1) / 2, y: (y0 + y1) / 2, r: Math.max(22, Math.min(x1 - x0, y1 - y0) / 2)}; };
function targets(settled){                                   // the same list on the page: middle and radius in pixels
  const c = camNow(settled), L = places().map(t => { const p = project(c, t.p); return Object.assign(t, {x: p.x, y: p.y, d: p.d, r: t.w * p.s, on: p.d > .5}); });
  for (const t of L) { let n = 1e9; for (const u of L) if (u !== t && !(t.kind === 'food' && u.k === t.k && u.kind === 'food')) n = Math.min(n, Math.hypot(u.x - t.x, u.y - t.y)); t.r = Math.min(t.r, Math.max(n / 2, 14)); t.offer = offered(t); t.r = Math.max(t.r, t.offer ? 22 : 14); } return L;
}
function at(kind, a, b, settled){                            // where something is, in page pixels, right now (or where the view will come to rest); null if it isn't there
  measure(); const o = box(); if (kind === 'bed') { if (!SPOT[a]) return null; const r = bedBox(camNow(settled), a); return {x: r.x + o.left, y: r.y + o.top, r: r.r}; }
  if (kind === 'spot') { const s = SPOT[a] && SPOT[a][b]; if (!s) return null; const t = targets(settled).find(t1 => t1.b === a && t1.j === b); return t ? {x: t.x + o.left, y: t.y + o.top, r: t.r} : null; }
  const t = targets(settled).find(t1 => t1.kind === kind && (kind === 'bird' ? t1.i === a : kind === 'food' ? t1.k === a && (b == null || t1.h == null || t1.h === b) : t1.k == null || t1.k === a)); if (!t) return null;
  if (kind === 'food' && b == null && t.h === 0) { const u = targets(settled).find(t1 => t1.kind === 'food' && t1.k === a && t1.h === 1); return {x: (t.x + u.x) / 2 + o.left, y: (t.y + u.y) / 2 + o.top, r: Math.max(t.r, 22)}; }
  return t.on ? {x: t.x + o.left, y: t.y + o.top, r: t.r} : null;
}
function pick(x, y){                                         // what is under a finger. What is on offer wins over what isn't
  measure(); const o = box(), px = x - o.left, py = y - o.top; let best = null, score = 1e9;
  for (const t of targets()) { if (!t.on || t.none && !t.offer) continue; const k = Math.hypot(t.x - px, t.y - py) / t.r; if (k > 1) continue; const s = k + (t.offer ? 0 : 10); if (s < score) { score = s; best = t; } }
  if (score > 1) { const c = camNow(); let bk = 1e9, bb = -1; for (let b = 0; b < 3; b++) { const r = bedBox(c, b); if (px < r.x0 || px > r.x1 || py < r.y0 || py > r.y1) continue; const k = Math.abs(py - r.y) / (r.y1 - r.y0) + (offers.has('bed:' + b) ? 0 : 10); if (k < bk) { bk = k; bb = b; } } if (bb >= 0 && (!best || bk < 10)) best = {kind: 'bed', b: bb}; }
  if (!best) return null; const out = {kind: best.kind}; for (const k of ['b', 'j', 'i', 'k', 'h']) if (best[k] != null) out[k] = best[k]; return out;
}
const seenIds = new Set(), see = id => { if (typeof id === 'string' && id) seenIds.add(id); }, seen = () => [...seenIds];
function sizeOf(id){                                         // how tall and wide a bird stands: small ones a little larger than life, tall ones held in, so all can be read
  if (sizes.has(id)) return sizes.get(id); let top = 88, w = 92; try { if (typeof ART !== 'undefined' && ART.SP[id]) { const b = ART.box(id); top = b.top; w = b.left + b.right; } } catch (_) {}
  const h = 1.04 * Math.pow(top / 90, .56), k = h / top, o = {h, w: w * k, k}; if (o.w > 1.62) { const f = 1.62 / o.w; o.h *= f; o.w *= f; o.k *= f; } sizes.set(id, o); return o;
}
const sizes = new Map(), measure = () => { if (!canvas) return; const w = canvas.clientWidth || self.innerWidth || W, h = canvas.clientHeight || self.innerHeight || H; if (w !== W || h !== H) { W = Math.max(1, w); H = Math.max(1, h); memoKey = ''; } };

// ---- tweens: one per value, so a new target always replaces the old one
const tw = new Map(); let plays = [], seq = 0;
function to(key, v, ms, e = ease.io, delay = 0){ if (still || ms <= 0 || !live()) { tw.delete(key); R[key] = v; dirty = true; return; } if (R[key] === v && !tw.has(key)) return; tw.set(key, {t0: now() + delay, ms, a: R[key], b: v, e}); wake(ms + delay + 300); }
function wave(key, amp, ms, delay = 0){ if (still || !live()) { tw.delete(key); R[key] = 0; return; } tw.set(key, {t0: now() + delay, ms, a: 0, b: 0, e: k => Math.sin(Math.PI * k), amp}); wake(ms + delay + 300); }
function run(ms, f, done, delay = 0){ if (still || !live()) { f && f(1); done && done(); return; } tw.set('x' + (++seq), {t0: now() + delay, ms, f, done}); wake(ms + delay + 300); }
function tick(t){ for (const [k, w] of [...tw]) { if (tw.get(k) !== w) continue; const x = (t - w.t0) / w.ms; if (x < 0) continue; const c = Math.min(1, x); if (w.f) w.f(c); else if (w.done == null) R[k] = w.amp != null ? (c >= 1 ? 0 : w.amp * w.e(c)) : lerp(w.a, w.b, w.e(c)); if (c >= 1) { tw.delete(k); if (w.done) w.done(); } } }
function settle(){ for (const [k, w] of [...tw]) { if (tw.get(k) !== w) continue; tw.delete(k); if (w.f) w.f(1); else if (w.done == null) R[k] = w.amp != null ? 0 : w.b; if (w.done) w.done(); } R.gust = R.glow = R.bloom = 0; from = null; const p = plays; plays = []; p.forEach(f => f()); }
const wake = ms => { busyUntil = Math.max(busyUntil, now() + ms); if (still && live() && !raf) start(); };
function wait(ms){ if (!live()) return Promise.resolve(); if (still) ms = Math.min(ms, 160); return new Promise(res => { let id = 0; const f = () => { clearTimeout(id); plays = plays.filter(x => x !== f); res(); }; id = setTimeout(f, ms); plays.push(f); }); }   // by the clock, so a stopped picture never holds the page up

// ================= starting, showing, acting out =================
const glows = () => {}, start = () => {}, stop = () => {};
const FXMS = {keep: 300, visit: 900, wake: 1000, food: 650, pay: 420, egg: 600, unlay: 450, draw: 700, store: 650, swarm: 850, hunt: 1200, invite: 1150, move: 1000, toss: 500, climb: 800, brew: 900, roll: 900, goal: 1200, season: 3000, over: 3000};
function init(c, o = {}){ canvas = c; still = !!o.still; level = o.gfx || 'auto'; onMove = o.onMove || null; measure(); return true; }
function sync(m, o = {}){
  const n = blank(); for (const k in n) if (m && m[k] !== undefined) n[k] = m[k]; n.beds = [0, 1, 2].map(b => ((n.beds || [])[b] || []).filter(Boolean).slice(0, 5)); n.tray = (n.tray || []).slice(0, 7); n.show = [0, 1, 2].map(k => (n.show || [])[k] || null); n.season = clamp(num(n.season), 0, 3); M = n;
  M.beds.forEach(b => b.forEach(q1 => see(q1.c))); M.show.forEach(see); memoKey = ''; dirty = true;
}
function play(f, o = {}){ if (!f || !FXMS[f.k]) return Promise.resolve(); if (f.c) see(f.c); if (f.w != null && M.seat != null && f.w !== M.seat && !(f.k === 'food' && f.tray)) return Promise.resolve(); return wait(FXMS[f.k]); }
function touch(x, y){ dirty = true; } function lift(i){ dirty = true; }
return {init, sync, play, offer, at, pick, seen, touch, lift, drag, zoom, release, rush: settle, gfx(l){ level = l; }, resize(){ measure(); memoKey = ''; dirty = true; moved(); }, pause(p){ paused = !!p; p ? stop() : start(); },
  frame(a){ area = a && a.w > 40 && a.h > 40 ? {x: +a.x || 0, y: +a.y || 0, w: +a.w, h: +a.h} : null; memoKey = ''; dirty = true; moved(); },
  home: (ms = 0) => go('home', 0, ms), board: (ms = 0) => go('board', 0, ms), look: (b, ms = 0) => go('look', b, ms), bird: (i, ms = 0) => go('bird', i, ms),
  _t: {targets, project, camNow, sizeOf, SPOT, region, free, LIM, get M(){ return M; }}};
})();
