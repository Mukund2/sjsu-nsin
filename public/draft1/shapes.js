// Every shape is the same set of dots in a new place. A shape is a list of parts (lines, faces, curves); each part gets dots by weight.
// Output per dot: x, y, z, brightness. Loose dust has a negative brightness.
let seed = 7; const R = () => { seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const G = () => Math.sqrt(-2 * Math.log(1 - R())) * Math.cos(6.2831853 * R()), TAU = Math.PI * 2;
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], len = a => Math.hypot(...a), at = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];

const line = (a, b, k = 1, b0 = 1) => ({ w: len(sub(b, a)) * k, b: b0, f: () => at(a, b, R()) });
const tri = (a, b, c, k = 1, b0 = .3) => ({ w: len(cross(sub(b, a), sub(c, a))) / 2 * k * 11, b: b0 * 1.7, f: () => { let u = R(), v = R(); if (u + v > 1) { u = 1 - u; v = 1 - v; } return [0, 1, 2].map(i => a[i] + (b[i] - a[i]) * u + (c[i] - a[i]) * v); } });
const quad = (a, b, c, d, k, b0) => [tri(a, b, c, k, b0), tri(a, c, d, k, b0)];
const loop = (p, k, b0) => p.map((a, i) => line(a, p[(i + 1) % p.length], k, b0));
const curve = (f, w, b0 = 1) => ({ w, b: b0, f: () => f(R()) });
const ring = (c, r, k = 1, b0 = 1, ax = 1) => curve(t => { const a = t * TAU, u = Math.cos(a) * r, v = Math.sin(a) * r; return ax === 1 ? [c[0] + u, c[1], c[2] + v] : ax === 0 ? [c[0], c[1] + u, c[2] + v] : [c[0] + u, c[1] + v, c[2]]; }, r * TAU * k, b0);
const box = (c, s, k = 1, fill = 1, b0 = 1, bf = .28) => { // c centre, s size
  const p = (x, y, z) => [c[0] + x * s[0] / 2, c[1] + y * s[1] / 2, c[2] + z * s[2] / 2], o = [];
  for (const [i, j] of [[-1, -1], [-1, 1], [1, -1], [1, 1]]) o.push(line(p(-1, i, j), p(1, i, j), k, b0), line(p(i, -1, j), p(i, 1, j), k, b0), line(p(i, j, -1), p(i, j, 1), k, b0));
  if (fill) for (const q of [-1, 1]) o.push(...quad(p(q, -1, -1), p(q, 1, -1), p(q, 1, 1), p(q, -1, 1), fill, bf), ...quad(p(-1, q, -1), p(1, q, -1), p(1, q, 1), p(-1, q, 1), fill, bf), ...quad(p(-1, -1, q), p(1, -1, q), p(1, 1, q), p(-1, 1, q), fill, bf));
  return o;
};
const lathe = (prof, k = 1, b0 = .35) => prof.slice(1).map((q, i) => { const p = prof[i], l = Math.hypot(q[0] - p[0], q[1] - p[1]); return { w: l * (p[0] + q[0]) / 2 * TAU * k * 8, b: b0 * 1.5, f: () => { const t = R(), a = R() * TAU, r = p[0] + (q[0] - p[0]) * t; return [Math.cos(a) * r, p[1] + (q[1] - p[1]) * t, Math.sin(a) * r]; } }; });
const map = (parts, f) => parts.flat(9).map(p => ({ ...p, f: () => f(p.f()) }));
const rot = (ax, a) => { const c = Math.cos(a), s = Math.sin(a); return ([x, y, z]) => ax === 0 ? [x, y * c - z * s, y * s + z * c] : ax === 1 ? [x * c + z * s, y, z * c - x * s] : [x * c - y * s, x * s + y * c, z]; };

function fill(parts, N, dust, spread, thick = .006) {
  const out = new Float32Array(N * 4), cum = []; let sum = 0; for (const p of parts.flat(9)) if (p.w > 0) cum.push([sum += p.w, p]);
  const pick = () => { const x = R() * sum; let a = 0, b = cum.length - 1; while (a < b) { const m = a + b >> 1; cum[m][0] < x ? a = m + 1 : b = m; } return cum[a][1]; };
  for (let i = 0; i < N; i++) { const p = pick(), v = p.f(), d = R() < dust, s = d ? spread * (.25 - Math.log(1 - R()) * .75) : thick;
    out[i * 4] = v[0] + G() * s; out[i * 4 + 1] = v[1] + G() * s; out[i * 4 + 2] = v[2] + G() * s; out[i * 4 + 3] = d ? -.62 : Math.max(.2, p.b * (.35 + .65 * R())); }
  return out;
}

function jet() { // a faceted stealth aircraft, nose at +z
  const o = [], m = p => [-p[0], p[1], p[2]], N = [0, -.02, 1.12], T = [0, .25, .2], A = [.35, 0, .3], S = [.21, .13, -.12], B = [.08, .1, -.6], L = [.86, 0, -.62], W = [.8, 0, -.8], K = [.34, 0, -.42], C = [.16, 0, -.74], E = [0, 0, -.58], C0 = [0, .12, .62], C1 = [.12, .09, .42];
  const V = [[.05, .1, -.4], [.1, .08, -.86], [.36, .36, -1.1], [.3, .36, -.84]];
  for (const f of [p => p, m]) {
    const F = (...p) => { const q = p.map(f), n = cross(sub(q[1], q[0]), sub(q[2], q[0])), l = Math.abs(n[0] * .75 + n[1] * .25 + n[2] * .6 * Math.sign(n[1] || 1) * (f === m ? -1 : 1)) / (len(n) || 1), g = .25 + l * 1.1; /* each facet catches the light */ o.push(tri(q[0], q[1], q[2], g, .2 + g * .3)); if (q[3]) o.push(tri(q[0], q[2], q[3], g, .2 + g * .3)); o.push(loop(q, .55, .55)); };
    F(N, C0, C1); F(N, C1, A); F(C0, T, C1); F(C1, T, S, A); F(T, B, S); F(A, L, K, S); F(L, W, K); F(S, K, C, B); F(B, C, E); F(...V);
    [[N, A], [A, L], [L, W], [W, K], [K, C], [C, E], [N, T], [T, B]].forEach(([a, b]) => o.push(line(f(a), f(b), 2.1, 1))); V.forEach((a, i) => o.push(line(f(a), f(V[(i + 1) % 4]), 1.4, .9)));
    o.push(tri(f(N), f(A), f([0, -.03, -.5]), .5, .2), tri(f(A), f(L), f(K), .5, .2));
  }
  return o;
}
function laptop() {
  const o = [], w = 1.0, d = .7, y = -.42, t = .05, open = rot(0, -.36);
  o.push(box([0, y, .1], [w * 2, t, d * 2], 1.3, .25));
  for (let r = 0; r < 5; r++) for (let c = 0; c < 13; c++) { const x = -.84 + c * .14, z = -.42 + r * .125, q = [[x, 0, z], [x + .105, 0, z], [x + .105, 0, z + .09], [x, 0, z + .09]].map(p => [p[0], y + .03, p[2]]); o.push(quad(...q, .9, .42), loop(q, .5, .6)); }
  o.push(loop([[-.26, y + .03, .3], [.26, y + .03, .3], [.26, y + .03, .66], [-.26, y + .03, .66]], .8, .7));
  const s = p => { const q = open([p[0], p[1], p[2]]); return [q[0], q[1] + y + .02, q[2] - .6]; }, P = (x, v, z = 0) => s([x, v, z]);
  o.push(loop([P(-w, 0), P(w, 0), P(w, 1.3), P(-w, 1.3)], 3, 1), loop([P(-w, 0, -.04), P(w, 0, -.04), P(w, 1.3, -.04), P(-w, 1.3, -.04)], .8, .6), quad(P(-w, 0), P(w, 0), P(w, 1.3), P(-w, 1.3), .55, .2));
  [[0, .34], [.1, .62], [.2, .7], [.2, .5], [.1, .8], [.2, .4], [.3, .66], [.3, .28], [.1, .55], [0, .2], [0, .74]].forEach(([i, l], k) => { const v = 1.17 - k * .1, x = -.84 + i; o.push(line(P(x, v), P(x + l * 1.35, v), 2.6, 1), line(P(x, v - .014), P(x + l * 1.35, v - .014), 1.6, .8)); });
  return o;
}
function logo() { // the club mark, cut from the logo file
  const o = [], c = p => [(p[0] - 400) / 210, (299 - p[1]) / 210], H = [[396, 150], [180, 432], [235, 448], [318, 416], [396, 438]], I = [[404, 150], [620, 432], [565, 448], [482, 416], [404, 438]];
  for (const h of [H, I]) { const p = h.map(c), f = z => p.map(q => [q[0], q[1], z]), a = f(.11), b = f(-.11);
    for (const [s, k] of [[a, 1], [b, .55]]) { o.push(loop(s, 2.6 * k, 1)); o.push(tri(s[0], s[1], s[3], 1.25 * k, .4), tri(s[1], s[2], s[3], 1.25 * k, .4), tri(s[0], s[3], s[4], 1.25 * k, .4)); }
    p.forEach((_, i) => { const j = (i + 1) % 5; o.push(line(a[i], b[i], 1.6, .9), quad(a[i], a[j], b[j], b[i], .5, .25)); }); }
  return o;
}
function mic() {
  const o = [], r = .43, c = .62; // grille: a woven ball
  for (let i = 0; i < 26; i++) { const a = i / 26 * TAU; for (const s of [1, -1]) o.push(curve(t => { const p = t * Math.PI * .86, q = a + s * t * 1.7; return [Math.sin(p) * Math.cos(q) * r, c + Math.cos(p) * r, Math.sin(p) * Math.sin(q) * r]; }, .55, .55)); }
  o.push(ring([0, c - .06, 0], r * 1.02, 2.2, 1), ring([0, c + .0, 0], r * 1.02, 2.2, 1), ring([0, c - .36, 0], .27, 2.4, 1), ring([0, c - .44, 0], .27, 2.4, 1));
  o.push(lathe([[.27, c - .36], [.27, c - .44], [.235, c - .5], [.15, -1.02], [.12, -1.08]], .8, .34), ring([0, -1.02, 0], .15, 2.6, 1), ring([0, -1.08, 0], .12, 2, .9));
  for (let i = 0; i < 10; i++) { const a = i / 10 * TAU; o.push(line([Math.cos(a) * .235, c - .5, Math.sin(a) * .235], [Math.cos(a) * .15, -1.02, Math.sin(a) * .15], .5, .6)); }
  o.push(box([0, -.12, .215], [.07, .2, .02], 2, 1));
  return map(o, rot(2, -.5));
}
function satellite() {
  const o = [box([0, 0, 0], [.36, .5, .36], 1.8, .9), box([0, .05, .19], [.22, .28, .02], 1.2, .6)];
  for (const s of [-1, 1]) { const x0 = s * .3, x1 = s * 1.32, h = .27; o.push(line([s * .18, 0, 0], [x0, 0, 0], 3, 1));
    for (let p = 0; p < 3; p++) { const a = x0 + (x1 - x0) * p / 3 + s * .012, b = x0 + (x1 - x0) * (p + 1) / 3 - s * .012; o.push(loop([[a, -h, 0], [b, -h, 0], [b, h, 0], [a, h, 0]], 2.4, 1), quad([a, -h, 0], [b, -h, 0], [b, h, 0], [a, h, 0], .8, .3));
      for (let i = 1; i < 4; i++) o.push(line([a + (b - a) * i / 4, -h, 0], [a + (b - a) * i / 4, h, 0], .8, .55)); for (let i = 1; i < 6; i++) o.push(line([a, -h + h * 2 * i / 6, 0], [b, -h + h * 2 * i / 6, 0], .8, .55)); } }
  const D = rot(0, .5), dish = [{ w: 1.3, b: .45, f: () => { const r = Math.sqrt(R()) * .34, a = R() * TAU; return [Math.cos(a) * r, r * r * 1.3, Math.sin(a) * r]; } }, ring([0, .15, 0], .34, 3, 1), line([0, 0, 0], [0, .3, 0], 2, 1), ...[0, 1, 2].map(i => line([Math.cos(i * 2.094) * .34, .15, Math.sin(i * 2.094) * .34], [0, .3, 0], 1.2, .8))];
  o.push(map(dish, p => { const q = D(p); return [q[0], q[1] + .3, q[2]]; }), line([0, -.25, 0], [0, -.62, 0], 2, 1), ring([0, -.62, 0], .05, 3, 1), line([.1, -.25, .1], [.2, -.5, .2], 1.5, .9), line([-.1, -.25, .1], [-.2, -.5, .2], 1.5, .9));
  return map(o, rot(2, .32));
}
function quadcopter() {
  const o = [box([0, 0, 0], [.42, .13, .56], 1.8, 1), box([0, .1, -.02], [.26, .07, .36], 1.6, .9), box([0, -.13, .22], [.14, .12, .14], 2, 1.2), ring([0, -.13, .3], .045, 4, 1, 2)];
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) { const h = [sx * .78, .05, sz * .7];
    for (const e of [-.025, .025]) o.push(line([sx * .19, e, sz * .2], [h[0], h[1] + e, h[2]], 2.2, 1));
    o.push(box([h[0], .06, h[2]], [.1, .12, .1], 1.8, 1), ring([h[0], .15, h[2]], .42, 2.4, 1), ring([h[0], .13, h[2]], .42, 1, .6), { w: .75, b: .22, f: () => { const r = Math.sqrt(R()) * .41, a = R() * TAU; return [h[0] + Math.cos(a) * r, .15, h[2] + Math.sin(a) * r]; } });
    const a = sx * sz * .7; for (const q of [0, Math.PI]) o.push(tri([h[0], .15, h[2]], [h[0] + Math.cos(a + q) * .4, .15, h[2] + Math.sin(a + q) * .4], [h[0] + Math.cos(a + q + .16) * .4, .16, h[2] + Math.sin(a + q + .16) * .4], 5, .9));
    o.push(line([sx * .16, -.06, sz * .2], [sx * .26, -.34, sz * .26], 1.6, .9)); }
  for (const s of [-1, 1]) o.push(line([s * .26, -.34, -.4], [s * .26, -.34, .4], 2, 1));
  return o;
}
function capitol() {
  const o = [], y0 = -.62; // dome, drum, body and wings
  const dome = []; for (let i = 0; i <= 12; i++) { const a = i / 12 * Math.PI / 2; dome.push([Math.cos(a) * .3 + .035 * (i / 12), .36 + Math.sin(a) * .38]); }
  o.push(lathe(dome, .8, .32)); for (let k = 0; k < 24; k++) { const a = k / 24 * TAU; o.push(curve(t => { const q = t * Math.PI / 2, r = Math.cos(q) * .3 + .035 * t; return [Math.cos(a) * r, .36 + Math.sin(q) * .38, Math.sin(a) * r]; }, .55, .8)); }
  for (const [y, r, b] of [[.36, .31, 1], [.33, .35, 1], [.1, .36, 1], [.07, .4, 1], [-.02, .42, .9]]) o.push(ring([0, y, 0], r, 2, b)); o.push(lathe([[.3, .08], [.3, .34]], .5, .22));
  for (let k = 0; k < 28; k++) { const a = k / 28 * TAU, x = Math.cos(a) * .345, z = Math.sin(a) * .345; o.push(line([x, .1, z], [x, .33, z], 1.8, .9)); }
  o.push(ring([0, .75, 0], .065, 4, 1), ring([0, .86, 0], .055, 4, 1), line([0, .9, 0], [0, 1.06, 0], 3, 1)); for (let k = 0; k < 8; k++) { const a = k / 8 * TAU; o.push(line([Math.cos(a) * .06, .75, Math.sin(a) * .06], [Math.cos(a) * .05, .86, Math.sin(a) * .05], 1.6, 1)); }
  const block = (x, w, h, d) => { o.push(box([x, y0 + h / 2, 0], [w, h, d], 1.7, .32, 1, .22)); const n = Math.round(w / .058); for (let i = 1; i < n; i++) { const q = x - w / 2 + w * i / n; o.push(line([q, y0 + .13, d / 2], [q, y0 + h - .06, d / 2], 1.2, .75)); } o.push(line([x - w / 2, y0 + .13, d / 2], [x + w / 2, y0 + .13, d / 2], 1.4, .9), line([x - w / 2, y0 + h - .06, d / 2], [x + w / 2, y0 + h - .06, d / 2], 1.4, .9)); };
  block(0, .92, .58, .62); block(-.68, .44, .44, .4); block(.68, .44, .44, .4); block(-1.12, .44, .52, .64); block(1.12, .44, .52, .64);
  for (const [x, w, y, z] of [[0, .5, y0 + .58, .33], [-1.12, .3, y0 + .52, .33], [1.12, .3, y0 + .52, .33]]) { const p = [[x - w / 2, y, z], [x + w / 2, y, z], [x, y + w * .22, z]]; o.push(loop(p, 2.4, 1), tri(...p, 1.4, .35)); }
  for (let i = 0; i < 7; i++) o.push(line([-.32, y0 + .1 - i * .02, .33 + i * .045], [.32, y0 + .1 - i * .02, .33 + i * .045], 1.6, .8));
  o.push(loop([[-1.5, y0 - .04, .72], [1.5, y0 - .04, .72], [1.5, y0 - .04, -.5], [-1.5, y0 - .04, -.5]], .5, .5));
  return o;
}
function field() { return [{ w: 1, b: .8, f: () => { const x = (R() * 2 - 1) * 3.2, z = (R() * 2 - 1) * 2.2, g = R() < .6; const X = g ? Math.round(x * 14) / 14 : x, Z = g ? z : Math.round(z * 14) / 14; return [X, Math.sin(X * 1.5 + Z) * .16 + Math.cos(Z * 1.9 - X * .6) * .12, Z]; } }]; }
function campus(buf, room) { // real building outlines around San José State
  const d = new DataView(buf), o = [], K = 1 / .56, cx0 = -.02, cy0 = .04; let q = 4;
  for (let k = d.getUint32(0, true); k--;) { const c = d.getUint16(q, true), h = d.getUint16(q + 2, true) / 10000 * K * 1.5; q += 6; const p = []; let cx = 0, cy = 0;
    for (let i = 0; i < c; i++, q += 4) { const x = d.getInt16(q, true) / 1e4, y = d.getInt16(q + 2, true) / 1e4; p.push([(x - cx0) * K, -(y - cy0) * K]); cx += x / c; cy += y / c; }
    const dist = Math.hypot(cx - cx0, cy - cy0); if (dist > .6) continue; const hit = room && Math.hypot(cx - .0575, cy - .169) < .036, near = 1 - dist / .75, e = hit ? 5 : .55 + near * .9;
    const T = p.map(a => [a[0], h, a[1]]), B = p.map(a => [a[0], 0, a[1]]);
    o.push(loop(T, 1.5 * e, hit ? 1.6 : .85), loop(B, .35 * e, .45)); p.forEach((_, i) => o.push(line(B[i], T[i], (h > .1 ? 1.6 : .7) * e, .7)));
    for (let i = 1; i < T.length - 1; i++) o.push(tri(T[0], T[i], T[i + 1], hit ? 5 : .16, hit ? .9 : .2)); }
  o.push({ w: 9, b: .16, f: () => { const r = Math.sqrt(R()) * 1.12, a = R() * TAU; return [Math.cos(a) * r, 0, Math.sin(a) * r]; } });
  return map(o, p => [p[0], p[1] - .12, p[2]]);
}
const D = Math.PI / 180, S2 = (lon, lat, r = 1) => { const a = (lon + 98) * D, b = lat * D; return [Math.cos(b) * Math.sin(a) * r, Math.sin(b) * r, Math.cos(b) * Math.cos(a) * r]; };
export const SJ = S2(-121.88, 37.335), WDC = S2(-77.035, 38.89);
function globe(buf) {
  const P = new Int16Array(buf), n = P.length / 2, L = 26000, pt = i => S2(P[i * 2] / 180, P[i * 2 + 1] / 180), o = [];
  o.push({ w: 5, b: .42, f: () => pt(R() * L | 0) }, { w: 7, b: .95, f: () => pt(L + (R() * (n - L) | 0)) });
  for (let a = -180; a < 180; a += 20) o.push(curve(t => S2(a, t * 180 - 90), .22, .32)); for (let b = -60; b <= 60; b += 20) o.push(curve(t => S2(t * 360, b), .32 * Math.cos(b * D), .32));
  o.push(curve(t => S2(t * 360, 0, 0).map((_, i) => i === 2 ? 0 : i ? Math.sin(t * TAU) * 1.0 : Math.cos(t * TAU) * 1.0), 0, .5));
  const w = Math.acos(SJ[0] * WDC[0] + SJ[1] * WDC[1] + SJ[2] * WDC[2]);
  o.push(curve(t => { const a = Math.sin((1 - t) * w) / Math.sin(w), b = Math.sin(t * w) / Math.sin(w), h = 1.01 + .16 * Math.sin(Math.PI * t); return [0, 1, 2].map(i => (SJ[i] * a + WDC[i] * b) * h); }, 1.1, 1.9));
  for (const c of [SJ, WDC]) o.push({ w: .28, b: 1.8, f: () => { const r = .028 * Math.cbrt(R()), v = [G(), G(), G()], l = len(v); return c.map((x, i) => x * 1.01 + v[i] / l * r); } });
  return o;
}
export function build(N, buildings, land) {
  return [ // built one at a time, so the page never freezes
    () => fill(jet(), N, .3, .15), () => fill(campus(buildings), N, .14, .07, .0022), () => fill(laptop(), N, .34, .16), () => fill(globe(land), N, .2, .12, .004), () => fill(logo(), N, .3, .15),
    () => fill(mic(), N, .28, .13), () => fill(satellite(), N, .28, .14, .005), () => fill(quadcopter(), N, .28, .14, .005), () => fill(capitol(), N, .24, .11, .0035), () => fill(field(), N, .2, .12, .006), () => fill(campus(buildings, true), N, .14, .07, .0022)];
}
export const random = N => { const a = new Float32Array(N * 4); for (let i = 0; i < a.length; i++) a[i] = R(); return a; };
