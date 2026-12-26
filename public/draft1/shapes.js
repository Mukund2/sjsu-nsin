// Where the dots sit in each scene. Every function returns x, y, z, weight for N dots. Weight is brightness.
// The first RED dots are the one red light that leads the eye through every scene. The next JETS dots can grow into the club mark.
export const RED = 1200, JETS = 2600;
let seed = 7; const R = () => { seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const G = () => Math.sqrt(-2 * Math.log(1 - R())) * Math.cos(6.2831853 * R()), clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), sm = (a, b, x) => { x = clamp((x - a) / (b - a)); return x * x * (3 - 2 * x); };
const hash = (x, y) => { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s); };
const noise = (x, y) => { const i = Math.floor(x), j = Math.floor(y), u = sm(0, 1, x - i), v = sm(0, 1, y - j), l = (a, b, t) => a + (b - a) * t; return l(l(hash(i, j), hash(i + 1, j), u), l(hash(i, j + 1), hash(i + 1, j + 1), u), v) * 2 - 1; };
export const random = N => { const a = new Float32Array(N * 4); for (let i = 0; i < a.length; i++) a[i] = R(); return a; };
const put = (o, i, x, y, z, w) => { o[i * 4] = x; o[i * 4 + 1] = y; o[i * 4 + 2] = z; o[i * 4 + 3] = w; };

// Lettering that is on the page now, as M dots in front of the lens (screen space). The dots are spread evenly, so the letters look solid and sharp
export function letters(els, W, H, F, M) {
  const c = document.createElement('canvas'), q = Math.min(2, 2400 / W, 2400 / H); c.width = W * q; c.height = H * q; const x = c.getContext('2d', { willReadFrequently: true }); x.scale(q, q); x.fillStyle = '#fff'; x.textBaseline = 'alphabetic';
  for (const e of els) { const cs = getComputedStyle(e), r = e.getBoundingClientRect(); x.font = `${cs.fontSize} ${cs.fontFamily}`; x.letterSpacing = cs.letterSpacing; const m = x.measureText(e.textContent); // the span's box is one line tall: centre the font box in it
    x.fillText(e.textContent, r.left, r.top + (r.height - (m.fontBoundingBoxAscent + m.fontBoundingBoxDescent)) / 2 + m.fontBoundingBoxAscent); }
  const w = c.width, d = x.getImageData(0, 0, w, c.height).data, p = [], spread = v => { v = (v | v << 8) & 0x00FF00FF; v = (v | v << 4) & 0x0F0F0F0F; v = (v | v << 2) & 0x33333333; return (v | v << 1) & 0x55555555; };
  for (let i = 0; i < w * c.height; i++) if (d[i * 4 + 3] > 150) { const a = i % w, b = (i / w) | 0; p.push((spread(a) + spread(b) * 2) * 8388608 + i); }
  const P = Float64Array.from(p).sort(), o = new Float32Array(M * 4), u = 4.6 / F / H * 2; // neighbours on the page are neighbours in the list, so equal steps give an even spread
  for (let k = 0; k < M && P.length; k++) { const i = P[Math.min(P.length - 1, Math.floor((k + R()) / M * P.length))] % 8388608; put(o, k, ((i % w + R()) / q - W / 2) * u, (H / 2 - (Math.floor(i / w) + R()) / q) * u, -4.6, 1.25); }
  return { data: o, dot: 1.62 * Math.sqrt(P.length / q / q / M) * u };
}


const mixv = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t), dist = (a, b) => Math.hypot(...a.map((v, i) => v - b[i]));
const line = (a, b, k = 1, w = 1) => ({ k: dist(a, b) * k, w, f: () => mixv(a, b, R()) });
const tri = (a, b, c, k = 1, w = .3) => { const u = b.map((v, i) => v - a[i]), v = c.map((q, i) => q - a[i]), n = Math.hypot(u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]); return { k: n * k * 4, w, f: () => { let s = R(), t = R(); if (s + t > 1) { s = 1 - s; t = 1 - t; } return a.map((q, i) => q + u[i] * s + v[i] * t); } }; };
const quad = (a, b, c, d, k, w) => [tri(a, b, c, k, w), tri(a, c, d, k, w)], loop = (p, k, w) => p.map((a, i) => line(a, p[(i + 1) % p.length], k, w)), curve = (f, k, w = 1) => ({ k, w, f: () => f(R()) });
const box = (c, s, k, w, fk = 0, fw = .2) => { const p = (x, y, z) => [c[0] + x * s[0] / 2, c[1] + y * s[1] / 2, c[2] + z * s[2] / 2], o = []; for (const [i, j] of [[-1, -1], [-1, 1], [1, -1], [1, 1]]) o.push(line(p(-1, i, j), p(1, i, j), k, w), line(p(i, -1, j), p(i, 1, j), k, w), line(p(i, j, -1), p(i, j, 1), k, w));
  if (fk) for (const q of [-1, 1]) o.push(...quad(p(q, -1, -1), p(q, 1, -1), p(q, 1, 1), p(q, -1, 1), fk, fw), ...quad(p(-1, -1, q), p(1, -1, q), p(1, 1, q), p(-1, 1, q), fk, fw)); return o; };
function picker(parts) { const P = [], C = []; let s = 0; for (const p of parts.flat(9)) if (p.k > 0) { P.push(p); C.push(s += p.k); } return () => { const t = R() * s; let a = 0, b = C.length - 1; while (a < b) { const m = a + b >> 1; C[m] < t ? a = m + 1 : b = m; } return P[a]; }; }
// n dots over some parts, starting at dot i
function lay(o, i, n, parts, j = .003, up = p => p) { const pick = picker(parts); for (const e = i + n; i < e; i++) { const p = pick(), v = up(p.f()); put(o, i, v[0] + G() * j, v[1] + G() * j, v[2] + G() * j, p.w * (.75 + .5 * R())); } return i; }
const ball = (o, c, r) => { for (let i = 0; i < RED; i++) { const a = [G(), G(), G()], l = Math.hypot(...a), q = r * Math.cbrt(R()); put(o, i, c[0] + a[0] / l * q, c[1] + a[1] / l * q, c[2] + a[2] / l * q, 1.4); } };

// Downtown San Francisco: every building outline at its real height. S = size of 1 km, V = how much taller, [ox, oz] = the new middle
function towers(buf, S, V, ox, oz, keep) {
  const d = new DataView(buf), out = []; let q = 4;
  for (let k = d.getUint32(0, true); k--;) { const c = d.getUint16(q, true), h = d.getUint16(q + 2, true) / 1e4, g = Math.max(0, d.getInt16(q + 4, true)) / 1e3; q += 6; const p = []; for (let i = 0; i < c; i++, q += 4) p.push([(d.getInt16(q, true) / 2000 - ox) * S, (-d.getInt16(q + 2, true) / 2000 - oz) * S]);
    const x = p.reduce((s, a) => s + a[0], 0) / c, z = p.reduce((s, a) => s + a[1], 0) / c, near = keep(x, z, h); if (near <= 0) continue; const y0 = g * V * S, y1 = (g + h) * V * S;
    const spire = Math.hypot(x / S + ox - 6.70, z / S + oz - 2.72) < .035 && h > .15; // the Transamerica Pyramid
    if (spire) { const t = [x, y0 + .26 * V * S, z]; p.forEach((a, i) => { const b = p[(i + 1) % c]; out.push(line([a[0], y0, a[1]], t, 3 * near, 1.2), tri([a[0], y0, a[1]], [b[0], y0, b[1]], t, near, .35)); }); continue; }
    p.forEach((a, i) => { const b = p[(i + 1) % c], A = [a[0], y1, a[1]], B = [b[0], y1, b[1]]; out.push(line(A, B, 1.5 * near, 1.25), line([a[0], y0, a[1]], A, 1.9 * near, 1), line([a[0], y0, a[1]], [b[0], y0, b[1]], .35 * near, .5)); const n = Math.max(1, Math.round(h * 1000 / 11)), l = dist(A, B); out.push({ k: l * n * near * .45, w: .45, f: () => { const u = R(), y = y0 + (y1 - y0) * Math.floor(R() * n) / n; return [A[0] + (B[0] - A[0]) * u, y, A[2] + (B[2] - A[2]) * u]; } }); }); }
  return out;
}
const grid = (buf, W, H) => { const g = new Int16Array(buf); return { W, H, at: (i, j) => g[clamp(Math.floor(j), 0, H - 1) * W + clamp(Math.floor(i), 0, W - 1)] }; };

// 1. San Francisco from the Marin side. 1 km = 3 units, the middle of the bridge is the origin
export function sanFrancisco(N, sf, down) {
  const o = new Float32Array(N * 4), S = 3, g = grid(sf, 350, 267), X = i => (i / 350 * .21 - .0814) * 87.94 * S, Z = j => -(.0403 - j / 267 * .16) * 111.13 * S, br = [];
  // Golden Gate Bridge, true to size: towers 1,280 m apart and 227 m tall, deck at 72 m, side spans 343 m
  const n = [-.075, -.64], s = [.075, .64], L = .643, ax = [(s[0] - n[0]) / (2 * L), (s[1] - n[1]) / (2 * L)], P = (t, y, off = 0) => [(ax[0] * t - ax[1] * off) * S, y * S, (ax[1] * t + ax[0] * off) * S], top = .227, dk = .072, w = .0137;
  for (const e of [-1, 1]) { const t = e * L; for (const f of [-1, 1]) { for (const [a, b, r] of [[0, .072, .0085], [.072, .112, .0075], [.112, .152, .0065], [.152, .192, .0055], [.192, .227, .0045]]) for (const q of [-r, r]) for (const k of [-.004, .004]) br.push(line(P(t + q, a, f * w + k), P(t + q, b, f * w + k), 16, 1.5)); }
    for (const y of [.108, .149, .189, .223]) for (const q of [-.006, .006]) br.push(line(P(t + q, y, -w), P(t + q, y, w), 22, 1.4), line(P(t + q, y - .012, -w), P(t + q, y - .012, w), 18, 1.2)); for (const [a, b] of [[.004, .034], [.034, .064]]) br.push(line(P(t, a, -w), P(t, b, w), 10, 1), line(P(t, b, -w), P(t, a, w), 10, 1)); }
  const cable = t => Math.abs(t) <= L ? dk + .004 + (top - dk - .004) * (t / L) ** 2 : dk + (top - dk) * Math.pow(clamp(1 - (Math.abs(t) - L) / .343), 1.12);
  for (const f of [-1, 1]) { br.push(curve(u => { const t = (u * 2 - 1) * (L + .343); return P(t, cable(t), f * w); }, 38, 1.5)); for (let t = -(L + .335); t < L + .34; t += .01524) if (cable(t) - dk > .002) br.push(line(P(t, dk, f * w), P(t, cable(t), f * w), 5, .62));
    for (const y of [dk, dk - .0076]) br.push(line(P(-L - .42, y, f * w), P(L + .42, y, f * w), 15, 1.15)); for (let t = -L - .34, k = 0; t < L + .34; t += .0076, k++) br.push(line(P(t, k & 1 ? dk : dk - .0076, f * w), P(t + .0076, k & 1 ? dk - .0076 : dk, f * w), 5, .6)); }
  let i = RED; ball(o, P(-L, top + .012), .018); i = lay(o, i, N * .24 | 0, br, .0012);
  const T = towers(down, S, 3.25, 0, 0, (x, z, h) => h > .028 ? .4 + h * 10 : 0).map(p => ({ ...p, w: p.w * 1.7 })); i = lay(o, i, N * .27 | 0, T, .003);
  const tw = [(-122.4528 + 122.4786) * 87.94 * S, (37.8197 - 37.7552) * 111.13 * S]; i = lay(o, i, N * .006 | 0, [-1, 0, 1].map(a => line([tw[0] + a * .05, .5 * S, tw[1]], [tw[0] + a * .05, 1.02 * S, tw[1]], 1, 1.1)).concat(line([tw[0] - .06, .86 * S, tw[1]], [tw[0] + .06, .86 * S, tw[1]], 3, 1)), .004); // Sutro Tower
  for (const e = i + (N * .3 | 0); i < e;) { const a = R() * 350, b = Math.floor(R() * 267 * 2) / 2, h = g.at(a, b); if (h < 0) continue; const shore = g.at(a - 1.2, b) < 0 || g.at(a + 1.2, b) < 0 || g.at(a, b - 1.2) < 0 || g.at(a, b + 1.2) < 0, city = b > 78 && a > 85, x = X(a), z = Z(b); const far = Math.hypot(x + 4, z + 4); if (R() > clamp(9 / (far + 2), .12, 1) * (shore ? 1 : .8)) continue; put(o, i++, x, h / 1000 * S * 2 + (city && R() < .5 ? R() * .055 : 0) + G() * .003, z + G() * .004, shore ? 1.6 : city ? .5 + R() * R() * 1.5 : .6 + h / 260); }
  for (; i < N; i++) { const far = Math.pow(R(), 2.2) * 26, a = R() * Math.PI * 2, x = -5 + Math.cos(a) * far, z = Math.round((-3 + Math.sin(a) * far) * 7) / 7, gi = (x / S / 87.94 + .0814) / .21 * 350, gj = (z / S / 111.13 + .0403) / .16 * 267; const on = gi > 0 && gi < 350 && gj > 0 && gj < 267 && g.at(gi, gj) >= 0; // water, in rows, with fog lying in the strait
    if (R() < .2) { const u = G() * 1.5, v = G() * 1.1; put(o, i, 1.4 + u * 1.7, .1 + Math.abs(G()) * .06 + .05 * noise(u * 2, v * 2), .6 + v * 1.4, .2 + .22 * R()); } else put(o, i, x, on ? -.5 : 0, z, on ? 0 : .2 + .5 * Math.pow(Math.max(0, noise(x * 1.3, z * 2.2)), 2) + (R() < .04 ? .5 : 0)); }
  return o;
}
// 2. The Bay Area as a map, with one red pin in San José. 1 km = .1 unit, the middle of the grid is the origin
export const PIN = [(-121.8811 + 122.15) * 88.4 * .1, .012, -(37.3352 - 37.575) * 111.1 * .1];
export function bay(N, buf) {
  const o = new Float32Array(N * 4), W = 340, H = 288, g = grid(buf, W, H), q = .1, X = i => ((i + .5) / W * 1.7 - .85) * 88.4 * q, Z = j => -(.71875 - (j + .5) / H * 1.4375) * 111.1 * q; let i = RED;
  for (let k = 0; k < RED; k++) { const u = R(), a = R() * Math.PI * 2; let r, y; if (u < .62) { const p = Math.acos(1 - 2 * R()), v = Math.cos(p); r = Math.sin(p) * .23; y = .84 + v * .23; } else { const v = R(); r = .21 * v; y = .02 + .72 * v; } put(o, k, PIN[0] + Math.cos(a) * r, PIN[1] + y, PIN[2] + Math.sin(a) * r, 1.4); }
  const valley = (x, z) => { const a = x - PIN[0] + .9, b = z - PIN[2] + .85, u = (a + b) * .7071, v = (a - b) * .7071; return Math.exp(-(u * u) / 1.9 - (v * v) / .16); };
  while (i < N) { const a = R() * W, b = Math.floor(R() * H * 1.5) / 1.5, h = g.at(a, b); if (h < 0) continue; const edge = g.at(a - 1, b) < 0 || g.at(a + 1, b) < 0 || g.at(a, b - 1) < 0 || g.at(a, b + 1) < 0, x = X(a), z = Z(b), s = valley(x, z), slope = (g.at(a + 1, b) - g.at(a - 1, b)) / 260;
    if (!edge && R() > .5 + s * .5 + clamp(Math.abs(slope)) * .3) continue; put(o, i++, x, Math.max(0, h) / 1000 * q * 4.2 + G() * .002, z + G() * .003, edge ? 2 : clamp(.55 + slope * 1.7 + h / 1000, .3, 1.7) + s * 1.2); }
  return o;
}
// 3. The inflection point: a plain that stops falling and starts to climb. The red light sits on the bend
export const bend = (x, z) => { const k = 1.25 + z * .05, c = 1 + .05 * noise(z * .8, 2); return 2.6 * c / (1 + Math.exp(-(x - .1 * z - .4) * k)) - .055 * (x + 4) * (x < 0 ? 1 : 1 / (1 + x)); };
export function inflection(N) {
  const o = new Float32Array(N * 4), z0 = 1.6; ball(o, [.56, bend(.56, z0), z0], .045);
  for (let i = RED; i < N; i++) { const front = R() < .16, row = front ? 0 : Math.pow(Math.floor(R() * 90) / 90, 1.5), z = z0 - row * 16, x = (R() * 2 - 1) * (5 + row * 10); put(o, i, x, bend(x, z) + (front ? G() * .004 : noise(x * 1.4, z * 1.1) * .06 * row + G() * .003), z, front ? 1.5 : .22 + .95 * Math.exp(-row * 5) * (.55 + .45 * Math.tanh(bend(x, z) - 1)) + .25 * clamp(bend(x, z) / 3)); }
  return o;
}
// 4. Land: low over downtown San Francisco. 1 km = 7 units, the middle is Market Street
export function landScene(N, down) {
  const o = new Float32Array(N * 4), S = 7, V = 1.7; ball(o, [(7.18 - 6.87) * S, .332 * V * S + .06, (3.33 - 3.13) * S], .05); lay(o, RED, N - RED, towers(down, S, V, 6.87, 3.13, (x, z, h) => (h > .1 ? 1.5 + h * 4 : h > .055 ? .8 : h > .03 ? .22 : .07) / (1 + .04 * Math.hypot(x - 3, z + 1))), .003); return o;
}
// 5. Sea: a carrier in a swell. The dots of the swell move in the shader. The jets wait on the deck
export function sea(N) {
  const o = new Float32Array(N * 4), p = [], Y = .42, H = [[-2.75, .3], [-2.3, .34], [-1.1, .34], [-.2, .62], [1.3, .62], [1.55, .36], [2.7, .3], [2.95, .12], [2.95, -.12], [2.7, -.3], [.4, -.36], [-1.4, -.44], [-2.75, -.36]], D = H.map(([x, z]) => [x, Y, z]), K = H.map(([x, z]) => [x * .93 + (x > 2.5 ? -.05 : 0), .02, z * .42]);
  p.push(loop(D, 3.4, 1.4), loop(D.map(a => [a[0], a[1] - .045, a[2]]), 1.8, .9), loop(K, 1.2, .7)); D.forEach((a, i) => { const j = (i + 1) % D.length; p.push(line(a, K[i], 1.3, .7), quad(a, D[j], K[j], K[i], 1.1, .26)); });
  for (let i = 1; i < D.length - 1; i++) p.push(tri(D[0], D[i], D[i + 1], .8, .3)); p.push(line([-2.6, Y, .2], [1.4, Y, .5], 2, 1.1), line([-2.6, Y, -.05], [1.4, Y, .25], 2, 1.1)); for (let t = -2.4; t < 2.7; t += .22) p.push(line([t, Y, -.06], [t + .1, Y, -.06], 2.2, 1.2));
  p.push(box([.35, Y + .2, -.24], [.52, .4, .16], 2.6, 1.3, 1.6, .4), box([.32, Y + .47, -.24], [.32, .14, .13], 2.6, 1.3, 1.6, .4), line([.3, Y + .54, -.24], [.3, Y + .96, -.24], 4, 1.4), line([.2, Y + .78, -.24], [.4, Y + .78, -.24], 4, 1.2), line([.24, Y + .68, -.24], [.36, Y + .68, -.24], 4, 1.2));
  for (const y of [.12, .28, .36]) p.push(loop([[.09, Y + y, -.16], [.61, Y + y, -.16], [.61, Y + y, -.32], [.09, Y + y, -.32]], 1.6, .9));
  ball(o, [.3, Y + .99, -.24], .03); const e = RED + JETS; for (let i = RED; i < e; i++) { const k = i % 26, s = k < 13 ? [-2.5 + k * .2, -.27 + .02 * (k % 2)] : [-1.2 + (k - 13) * .2, .3 + (k > 18 ? .18 : -.02)]; put(o, i, s[0] + G() * .02, Y + .03 + R() * .03, s[1] + G() * .014, 1.2); }
  let i = lay(o, e, N * .3 | 0, p, .0028); // wake first, then the open sea in rows
  for (; i < N; i++) { const wake = R() < .1; if (wake) { const t = R() * 5, s = R() < .5 ? 1 : -1; put(o, i, 2.7 - t, .015, s * (.08 + t * .17) + G() * (.02 + t * .03), .9 * Math.exp(-t * .28)); continue; } const r = Math.pow(R(), 1.9), x = (R() * 2 - 1) * (6 + r * 26), z = 5.4 - Math.round(r * 150) / 150 * 30; put(o, i, x, 0, z, .26 + .5 * R() * R()); }
  return o;
}
// 6. Air: three different fighters cross the sky above the clouds, pulled along by the scroll.
// A weight of 4 or more marks the dots that fly: 4 is the first aircraft, 8 the second, 12 the third. Each has its own speed
export const SPEED = [0, 1, .84, 1.12];
const nrm = a => { const l = Math.hypot(...a); return a.map(v => v / l); }, crs = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
// x: wing, y: up, z: nose. Each aircraft is one half, mirrored
const FIGHTERS = {
  raptor(face, edge) { // stealthy: diamond wings, two leaning tails
    const nose = [0, 0, 1.3], chin = [.1, .01, .84], neck = [.2, .02, .5], root = [.25, .02, .4], tip = [.94, 0, -.3], tipB = [.94, 0, -.47], back = [.32, .01, -.6], tail = [.64, 0, -.9], tailB = [.62, 0, -1.04], end = [.22, .01, -.94], pipe = [.08, .02, -.98], mid = [0, .02, -.9], top = [0, .19, .62], top0 = [0, .07, .98], spine = [0, .15, .1], spineB = [0, .1, -.8], side = [.17, .1, .1], sideB = [.17, .08, -.8], fin = [[.16, .08, -.36], [.4, .5, -.76], [.41, .5, -.94], [.2, .07, -.86]];
    face(.5, nose, chin, top0); face(.62, chin, neck, side, top, top0); face(.42, top, side, spine); face(.55, spine, side, sideB, spineB); face(.34, root, tip, tipB, back); face(.42, side, neck, root, back, sideB); face(.3, back, tail, tailB, end); face(.48, sideB, back, end, pipe, mid, spineB); face(.6, ...fin);
    edge(4.2, 1.5, nose, chin, neck, root, tip, tipB, back, tail, tailB, end, pipe, mid); edge(2.2, 1.1, nose, top0, top, spine, spineB); edge(1.5, .9, top, side, sideB, spineB); edge(1.3, .8, top0, chin); edge(1.2, .8, side, neck); edge(1.1, .7, [.46, .01, -.06], [.44, .01, -.55]); edge(3.4, 1.4, ...fin, fin[0]); },
  falcon(face, edge) { // light: slim body, cropped wing, one tall tail, a bubble canopy, the intake under the chin
    const nose = [0, 0, 1.34], a = [.07, .01, .98], b = [.1, .01, .62], strake = [.2, .01, .24], tip = [.8, .01, -.3], tipB = [.8, .01, -.5], back = [.13, .01, -.5], hip = [.12, .01, -.72], st = [.47, 0, -.98], stB = [.46, 0, -1.13], end = [.1, .01, -1.02], pipe = [.06, .04, -1.12], c0 = [0, .08, .98], c1 = [0, .24, .72], c2 = [0, .23, .56], c3 = [0, .15, .28], sp = [0, .13, -.4], spB = [0, .1, -1.1], sd = [.08, .11, .2], sdB = [.08, .09, -1.04], lip = [0, -.17, .46], lipS = [.08, -.14, .46], bel = [.08, -.12, -.9], belC = [0, -.13, -.9], fin = [[0, .12, -.36], [0, .68, -.86], [0, .68, -1.08], [0, .1, -1.0]];
    face(.5, nose, a, c0); face(.6, a, b, c2, c1, c0); face(.5, b, sd, c3, c2); face(.5, c3, sd, sdB, spB, sp); face(.34, strake, tip, tipB, back); face(.4, b, strake, back, hip, end, sdB, sd); face(.3, hip, st, stB, end); face(.4, lipS, bel, end, b); face(.6, ...fin);
    edge(4.2, 1.5, nose, a, b, strake, tip, tipB, back, hip, st, stB, end, pipe); edge(2.3, 1.1, nose, c0, c1, c2, c3, sp, spB); edge(1.4, .9, c1, b); edge(1.4, .9, c3, sd, sdB); edge(2, 1.1, lip, lipS, bel, belC); edge(1.6, .9, lipS, b); edge(3.4, 1.4, ...fin, fin[0]); },
  hornet(face, edge) { // carrier jet: long curved shoulders, straight wings, two tails set forward
    const nose = [0, 0, 1.38], a = [.08, .01, 1.0], b = [.13, .02, .84], lex = [.17, .02, .62], lex2 = [.31, .02, .2], tip = [.95, .01, -.12], tipB = [.95, .01, -.4], back = [.27, .01, -.44], hip = [.24, .01, -.7], st = [.63, 0, -1.02], stB = [.62, 0, -1.17], end = [.2, .01, -1.02], pipe = [.08, .02, -1.12], mid = [0, .02, -1.0], c0 = [0, .09, 1.0], c1 = [0, .23, .74], c2 = [0, .2, .46], sp = [0, .16, 0], spB = [0, .09, -.98], sd = [.15, .12, .1], sdB = [.16, .09, -.96], fin = [[.19, .1, -.3], [.38, .58, -.64], [.39, .58, -.83], [.21, .09, -.74]];
    face(.5, nose, a, c0); face(.6, a, b, lex, c2, c1, c0); face(.5, c2, lex, sd, sp); face(.52, sp, sd, sdB, spB); face(.34, lex2, tip, tipB, back); face(.42, lex, lex2, back, hip, sdB, sd); face(.3, hip, st, stB, end); face(.46, sdB, hip, end, pipe, mid, spB); face(.6, ...fin);
    edge(4.2, 1.5, nose, a, b, lex, lex2, tip, tipB, back, hip, st, stB, end, pipe, mid); edge(2.2, 1.1, nose, c0, c1, c2, sp, spB); edge(1.5, .9, c2, sd, sdB, spB); edge(1.4, .9, c1, lex); edge(1.2, .7, [.62, .01, .02], [.61, .01, -.42]); edge(3.4, 1.4, ...fin, fin[0]); },
};
function pose(kind, K, roll, dir, base) { // the parts of one aircraft, and the function that puts them in the sky
  const parts = [], F = nrm(dir), r0 = nrm(crs(F, [0, 1, 0])), u0 = crs(r0, F), c = Math.cos(roll), s = Math.sin(roll), Rw = r0.map((v, i) => v * c - u0[i] * s), Up = u0.map((v, i) => v * c + r0[i] * s);
  for (const k of [1, -1]) { const m = a => [a[0] * k, a[1], a[2]]; FIGHTERS[kind]((w, ...q) => { for (let i = 1; i < q.length - 1; i++) parts.push(tri(m(q[0]), m(q[i]), m(q[i + 1]), 1.5, w)); }, (d, w, ...q) => { for (let i = 0; i < q.length - 1; i++) parts.push(line(m(q[i]), m(q[i + 1]), d, w)); }); }
  return { parts, at: ([x, y, z]) => [0, 1, 2].map(i => (Rw[i] * x + Up[i] * y + F[i] * z) * K + base[i]) };
}
export function air(N, tall) {
  const o = new Float32Array(N * 4), wing = [pose('raptor', 1.16, .95, [1, .14, .2], [0, 0, 0]), pose('falcon', 1.2, .62, [1, .12, .16], [tall ? -1.7 : -3.3, 1.6, -3.6]), pose('hornet', 1.3, 1.18, [1, .13, .22], [tall ? -3.6 : -5.2, -.25, -4.6])], lead = wing[0].at;
  for (let i = 0; i < RED; i++) { const t = Math.pow(R(), 1.3), a = R() * Math.PI * 2, q = .055 * Math.sqrt(R()) * (1 - t * .9), v = lead([Math.cos(a) * q, .02 + Math.sin(a) * q, -.99 - t * .42]); put(o, i, v[0], v[1], v[2], 5.4); } // the red light is the engine of the first one
  let i = RED; wing.forEach(({ parts, at }, g) => { const from = i; i = lay(o, i, N * [.22, .11, .11][g] | 0, parts, [.0022, .0014, .0014][g], at); for (let k = from; k < i; k++) o[k * 4 + 3] = Math.min(3.6, o[k * 4 + 3]) + 4 * (g + 1); });
  wing.forEach(({ at }, g) => { for (const e = i + (N * [.1, .05, .05][g] | 0); i < e; i++) { const t = Math.pow(R(), 1.5), k = g === 1 ? 0 : R() < .5 ? -.09 : .09, w = .012 + t * .1, v = at([k + G() * w, .02 + G() * w, -1.12 - t * 13]); put(o, i, v[0], v[1], v[2], 4 * (g + 1) + .05 + .75 * Math.pow(1 - t, 1.3) * clamp(t * 30 + (g ? .4 : 0))); } });
  for (; i < N; i++) { const high = R() < .16; if (high) { const x = (R() * 2 - 1) * 15, z = -7 - R() * 10, a = noise(x * .16, z * .55 + 3); if (a < .12) { i--; continue; } put(o, i, x, 4.9 + z * .06 + G() * .05 + a * .4, z, .12 + a * .6); continue; } // thin cloud above, a deep deck below
    const r = Math.pow(R(), 1.5), x = (R() * 2 - 1) * (5 + r * 16), z = 3.4 - r * 24, a = noise(x * .42, z * .42), b = noise(x * 1.1 + 7, z * 1.1), h = Math.max(0, a * .8 + b * .35 + .25), top = Math.pow(R(), .5); put(o, i, x + G() * .02, -1.6 + h * 1.35 * top, z + G() * .02, h < .05 ? .16 : .34 + 1.9 * top * top * h); }
  return o;
}
// The club mark as rows of small marks, mirrored about the spine
const HALF = [[.018, .677], [1, -.605], [.75, -.677], [.373, -.532], [.018, -.632]], inMark = (x, y) => { x = Math.abs(x); let c = false; for (let i = 0, j = 4; i < 5; j = i++) { const [a, b] = HALF[i], [p, q] = HALF[j]; if (b > y !== q > y && x < (p - a) * (y - b) / (q - b) + a) c = !c; } return c && x > .018; };
function marks(n) { let s = .3, p; do { s *= .97; p = []; for (let y = .66, j = 0; y > -.7; y -= s * .8, j++) for (let i = 0; i * s < 1.1; i++) for (const k of [-1, 1]) { const x = k * (i + .62) * s; if (inMark(x, y)) p.push([x, y]); } } while (p.length < n); return p; }
// 7 and 8. The gap: one plain torn in two, and the same plain closed. Both walls share one ragged edge, so they fit.
const tear = (z, y) => .42 * noise(z * .55, 3) + .15 * noise(z * 2.1, 9) + .06 * noise(z * 7, y * 5);
export function gap(N, open) {
  const o = new Float32Array(N * 4), g = open ? 1.42 : 0; const S = seed; seed = 4242; ball(o, open ? [0, .34, -2.4] : [tear(-9, 0), .06, -9], open ? .035 : .06);
  for (let i = RED; i < N; i++) { const s = i & 1 ? 1 : -1, z = 3.6 - Math.pow(R(), 1.25) * 19, wall = R() < .46; let x, y, w;
    if (wall) { const lv = Math.pow(Math.floor(R() * 34) / 34, 1.3) * 5; y = -lv + noise(z * .9, lv * 3) * .05; x = s * g + tear(z, lv) + s * lv * .05; w = 1.3 * Math.exp(-lv * .36) + .1; }
    else { const c = Math.pow(R(), 1.7) * 7.5, row = Math.round(z * 9) / 9; x = s * (g + c) + tear(z, 0); y = noise(x * .5 + s * g, row * .5) * .16 * sm(0, 2, c) + noise(x * 2, row * 2) * .03; w = .5 + .9 * Math.exp(-c * 3.4); put(o, i, x, y, row + G() * .004, w); if (!open && c < .035) o[i * 4 + 3] = 1.8; continue; }
    if (!open) { w *= .5; if (y > -.12) w = 1.8; } put(o, i, x, y, z, w); }
  seed = S; return o;
}

// 9. The club mark, flown by a few hundred small ones, climbing out of the page
export const CREW = 460;
export function mark(N) {
  const o = new Float32Array(N * 4), M = marks(CREW).sort((a, b) => b[1] - a[1]); ball(o, [0, .78, 0], .024);
  for (let i = RED; i < RED + JETS; i++) { const k = i - RED, m = M[k % M.length]; put(o, i, m[0], m[1], 0, k < M.length ? 1.2 : 0); }
  const low = M.filter(([x, y]) => !inMark(x, y - .1)); for (let i = RED + JETS; i < N; i++) { const m = low[R() * low.length | 0], t = R(); put(o, i, m[0] + G() * .0035 * (1 + t * 3), m[1] - .085 - t * .5, 0, .5 * Math.pow(1 - t, 2)); }
  return o;
}
// Give each dot the nearest job in the next scene: both scenes are read in the same order (columns, then height), so dots flow instead of scattering
export function follow(prev, vp, kp, next, vn, kn, F, asp, cuts = [], mp = [0, 0, 0], mn = mp) {
  const N = prev.length / 4, key = (d, v, k, from, to, mv) => { const o = new Float64Array(to - from); for (let i = from; i < to; i++) { let x = d[i * 4], y = d[i * 4 + 1], z = d[i * 4 + 2]; const g = d[i * 4 + 3] >> 2; if (g) { x += mv[0] * SPEED[g]; y += mv[1]; z += mv[2]; } if (i >= k) { const X = v[0] * x + v[4] * y + v[8] * z + v[12], Y = v[1] * x + v[5] * y + v[9] * z + v[13]; z = v[2] * x + v[6] * y + v[10] * z + v[14]; x = X; y = Y; } z = Math.max(-z, .3);
      const a = clamp(x * F / z / asp, -1.6, 1.59), b = clamp(y * F / z, -1.6, 1.6); o[i - from] = (Math.floor((a + 1.6) * 24) * 4096 + Math.floor((b + 1.6) * 1200)) * 262144 + i; } return o.sort(); };
  const o = new Uint32Array(N), C = [0, ...cuts, N]; for (let c = 0; c < C.length - 1; c++) { const a = key(prev, vp, kp, C[c], C[c + 1], mp), b = key(next, vn, kn, C[c], C[c + 1], mn); for (let i = 0; i < a.length; i++) o[a[i] % 262144] = b[i] % 262144; } return o;
}
export const reorder = (d, o) => { const r = new Float32Array(d.length); for (let i = 0; i < o.length; i++) r.set(d.subarray(o[i] * 4, o[i] * 4 + 4), i * 4); return r; };
