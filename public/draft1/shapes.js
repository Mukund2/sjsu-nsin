// Where the dots sit in each scene. Every function returns x, y, z, weight for N dots. Weight is brightness in the dark and dot size on paper.
let seed = 7; const R = () => { seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const G = () => Math.sqrt(-2 * Math.log(1 - R())) * Math.cos(6.2831853 * R()), clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), sm = (a, b, x) => { x = clamp((x - a) / (b - a)); return x * x * (3 - 2 * x); };
const hash = (x, y) => { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s); };
const noise = (x, y) => { const i = Math.floor(x), j = Math.floor(y), u = sm(0, 1, x - i), v = sm(0, 1, y - j), l = (a, b, t) => a + (b - a) * t; return l(l(hash(i, j), hash(i + 1, j), u), l(hash(i, j + 1), hash(i + 1, j + 1), u), v) * 2 - 1; };
export const random = N => { const a = new Float32Array(N * 4); for (let i = 0; i < a.length; i++) a[i] = R(); return a; };
const put = (o, i, x, y, z, w) => { o[i * 4] = x; o[i * 4 + 1] = y; o[i * 4 + 2] = z; o[i * 4 + 3] = w; };

// Pixels inside lettering that is on the page now, as points in front of the lens (screen space)
export function letters(els, W, H, F) {
  const c = document.createElement('canvas'), q = Math.min(1, 1400 / W); c.width = W * q; c.height = H * q; const x = c.getContext('2d', { willReadFrequently: true }); x.scale(q, q); x.fillStyle = '#fff'; x.textBaseline = 'alphabetic';
  for (const e of els) { const cs = getComputedStyle(e), r = e.getBoundingClientRect(); x.font = `${cs.fontSize} ${cs.fontFamily}`; x.letterSpacing = cs.letterSpacing; const m = x.measureText(e.textContent); // the span's box is one line tall: centre the font box in it
    x.fillText(e.textContent, r.left, r.top + (r.height - (m.fontBoundingBoxAscent + m.fontBoundingBoxDescent)) / 2 + m.fontBoundingBoxAscent); }
  const d = x.getImageData(0, 0, c.width, c.height).data, p = []; for (let i = 0; i < c.width * c.height; i++) if (d[i * 4 + 3] > 250) p.push(i);
  return () => { const i = p.length ? p[R() * p.length | 0] : 0, X = (i % c.width + R()) / q, Y = (Math.floor(i / c.width) + R()) / q; return [(X / W * 2 - 1) * W / H * 4.6 / F, (1 - Y / H * 2) * 4.6 / F, -4.6]; };
}

// 1. The valley: real heights from San José to the Golden Gate, drawn as rows of dots. The first k dots are the club name.
export function valley(N, buf, k, name) {
  const h = new Int16Array(buf), n = 280, o = new Float32Array(N * 4), rows = 120, S = 16 / 66, at = (u, v) => { const x = clamp(u) * (n - 1.001), y = clamp(v) * (n - 1.001), i = x | 0, j = y | 0, a = x - i, b = y - j; return (h[j * n + i] * (1 - a) + h[j * n + i + 1] * a) * (1 - b) + (h[(j + 1) * n + i] * (1 - a) + h[(j + 1) * n + i + 1] * a) * b; };
  for (let i = 0; i < N; i++) { if (i < k) { const p = name(); put(o, i, p[0], p[1], p[2], .95); continue; }
    const v = Math.pow(Math.floor(R() * rows) / rows, 1.35), u = R(), m = at(u, v); put(o, i, (u - .5) * 16, m / 1000 * S * 4.4 + G() * .003, 3.4 - v * 72 * S, clamp(.34 + m / 380, .34, 1.5)); }
  return o;
}
// 2. The city: every building outline around campus, at its real height
export function city(N, buf) {
  const d = new DataView(buf), parts = [], K = 5; let q = 4, sum = 0;
  for (let k = d.getUint32(0, true); k--;) { const c = d.getUint16(q, true), h = d.getUint16(q + 2, true) / 10000 * K * 1.5; q += 6; const p = []; for (let i = 0; i < c; i++, q += 4) p.push([d.getInt16(q, true) / 1e4 * K, -d.getInt16(q + 2, true) / 1e4 * K]);
    const x = p.reduce((s, a) => s + a[0], 0) / c, z = p.reduce((s, a) => s + a[1], 0) / c; if (Math.abs(z) > 5.5 || x > 4.2) continue; const near = 1 / (1 + .22 * Math.hypot(x - 1.2, z * 1.3));
    for (let i = 0; i < c; i++) { const a = p[i], b = p[(i + 1) % c], l = Math.hypot(b[0] - a[0], b[1] - a[1]); sum += l * near * 1.5; parts.push([sum, 0, a, b, h]); sum += h * near * 2; parts.push([sum, 1, a, b, h]); sum += l * h * near * 5; parts.push([sum, 2, a, b, h]); sum += l * near * .4; parts.push([sum, 3, a, b, h]); } }
  const o = new Float32Array(N * 4);
  for (let i = 0; i < N; i++) { const t = R() * sum; let a = 0, b = parts.length - 1; while (a < b) { const m = a + b >> 1; parts[m][0] < t ? a = m + 1 : b = m; } const [, kind, A, B, h] = parts[a], u = R(), x = A[0] + (B[0] - A[0]) * u, z = A[1] + (B[1] - A[1]) * u, j = G() * .0022;
    if (kind === 0) put(o, i, x + j, h, z + j, 1.3); else if (kind === 1) put(o, i, A[0] + j, R() * h, A[1] + j, 1); else if (kind === 2) put(o, i, x, Math.round(R() * h / .055) * .055, z, .45); else put(o, i, x + j, 0, z + j, .5);
    if (R() < .05) { o[i * 4 + 1] += Math.abs(G()) * .5; o[i * 4 + 3] = .3; } }
  return o;
}
// 3 and 4. The gap: one plain torn in two, and the same plain closed. Both walls share one ragged edge, so they fit.
const tear = (z, y) => .42 * noise(z * .55, 3) + .15 * noise(z * 2.1, 9) + .06 * noise(z * 7, y * 5);
export function gap(N, open) {
  const o = new Float32Array(N * 4), g = open ? 1.42 : 0; const S = seed; seed = 4242;
  for (let i = 0; i < N; i++) { const s = i & 1 ? 1 : -1, z = 3.6 - Math.pow(R(), 1.25) * 19, wall = R() < .46; let x, y, w;
    if (wall) { const lv = Math.pow(Math.floor(R() * 34) / 34, 1.3) * 5; y = -lv + noise(z * .9, lv * 3) * .05; x = s * g + tear(z, lv) + s * lv * .05; w = 1.3 * Math.exp(-lv * .36) + .1; }
    else { const c = Math.pow(R(), 1.7) * 7.5, row = Math.round(z * 9) / 9; x = s * (g + c) + tear(z, 0); y = noise(x * .5 + s * g, row * .5) * .16 * sm(0, 2, c) + noise(x * 2, row * 2) * .03; w = .5 + .9 * Math.exp(-c * 3.4); put(o, i, x, y, row + G() * .004, w); if (!open && c < .035) o[i * 4 + 3] = 1.8; continue; }
    if (!open) { w *= .5; if (y > -.12) w = 1.8; } put(o, i, x, y, z, w); }
  seed = S; return o;
}
// 5 to 8. A photograph as a printed halftone: a grid turned 45 degrees, one dot a cell, dot size from the tone
export async function photo(url) { const im = new Image(); im.src = url; await im.decode(); const c = document.createElement('canvas'); c.width = im.naturalWidth; c.height = im.naturalHeight; const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(im, 0, 0); const d = x.getImageData(0, 0, c.width, c.height).data, a = new Float32Array(c.width * c.height); for (let i = 0; i < a.length; i++) a[i] = d[i * 4] / 255; return { a, w: c.width, h: c.height }; }
export function halftone(N, { a, w, h }, mask, gamma = 1.25) {
  const asp = w / h, s = Math.sqrt(4 * asp / N) * 1.006, o = new Float32Array(N * 4), order = Uint32Array.from({ length: N }, (_, i) => i), c = Math.SQRT1_2; let n = 0;
  for (let i = N - 1; i > 0; i--) { const j = R() * (i + 1) | 0, t = order[i]; order[i] = order[j]; order[j] = t; }
  const L = Math.ceil((asp + 1) / s) + 1; for (let i = -L; i <= L && n < N; i++) for (let j = -L; j <= L && n < N; j++) { const x = (i - j) * c * s, y = (i + j) * c * s; if (Math.abs(x) > asp || Math.abs(y) > 1) continue;
    const X = Math.min(w - 1, (x / asp + 1) / 2 * w | 0), Y = Math.min(h - 1, (1 - y) / 2 * h | 0), l = a[Y * w + X], k = mask(x / asp, y, hash(i, j)); put(o, order[n++], x, y, (l - .5) * .035, Math.pow(1 - l, gamma) * k); }
  while (n < N) put(o, order[n++], (R() * 2 - 1) * asp, R() * 2 - 1, 0, 0); return { data: o, cell: s, asp };
}
// 9. The list: the picture falls and settles into the rules between the rows
export function rules(N, rows, W, H, F) {
  const o = new Float32Array(N * 4), u = 4.6 / F; for (let i = 0; i < N; i++) { const r = rows[i % rows.length]; put(o, i, ((r.left + R() * r.width) / W * 2 - 1) * W / H * u, (1 - (Math.round(r.y) + .5) / H * 2) * u, -4.6, i < N * .3 ? 1 : 0); } return o;
}
// 10. The room number, cut deep
export function number(N, text, font) {
  const c = document.createElement('canvas'); c.width = 1200; c.height = 700; const x = c.getContext('2d', { willReadFrequently: true }); x.font = `620px ${font}`; x.textAlign = 'center'; x.fillStyle = '#fff'; x.fillText(text, 600, 520);
  const d = x.getImageData(0, 0, 1200, 700).data, A = i => d[i * 4 + 3] > 128, fill = [], edge = []; let x0 = 1200, x1 = 0, y0 = 700, y1 = 0;
  for (let j = 2; j < 698; j++) for (let i = 2; i < 1198; i++) { const k = j * 1200 + i; if (!A(k)) continue; fill.push(k); x0 = Math.min(x0, i); x1 = Math.max(x1, i); y0 = Math.min(y0, j); y1 = Math.max(y1, j); if (!A(k - 2) || !A(k + 2) || !A(k - 2400) || !A(k + 2400)) edge.push(k); }
  const o = new Float32Array(N * 4), S = 2 / (y1 - y0), cx = (x0 + x1) / 2, cy = (y0 + y1) / 2;
  for (let i = 0; i < N; i++) { const e = R(), p = e < .62 ? edge : fill, k = p[R() * p.length | 0], face = R(), z = e < .3 ? (R() < .5 ? .3 : -.3) : e < .62 ? Math.round((R() - .5) * 11) / 11 * .6 : (face < .75 ? .3 : -.3); put(o, i, (k % 1200 + R() - cx) * S, (cy - Math.floor(k / 1200) - R()) * S, z, e < .3 ? 1 : e < .62 ? .34 : .3);
    if (R() < .07) { o[i * 4] += G() * .5; o[i * 4 + 1] += G() * .5; o[i * 4 + 2] += G() * .5; o[i * 4 + 3] = .35; } }
  return { data: o, asp: (x1 - x0) / (y1 - y0) };
}

// Give each dot the nearest job in the next scene: both scenes are read in the same order (columns, then height), so dots flow instead of scattering
export function follow(prev, vp, kp, next, vn, kn, F, asp) {
  const N = prev.length / 4, key = (d, v, k) => { const o = new Float64Array(N); for (let i = 0; i < N; i++) { let x = d[i * 4], y = d[i * 4 + 1], z = d[i * 4 + 2]; if (i >= k) { const X = v[0] * x + v[4] * y + v[8] * z + v[12], Y = v[1] * x + v[5] * y + v[9] * z + v[13]; z = v[2] * x + v[6] * y + v[10] * z + v[14]; x = X; y = Y; } z = Math.max(-z, .3);
      const a = clamp(x * F / z / asp, -1.6, 1.59), b = clamp(y * F / z, -1.6, 1.6); o[i] = (Math.floor((a + 1.6) * 24) * 4096 + Math.floor((b + 1.6) * 1200)) * 262144 + i; } return o.sort(); };
  const a = key(prev, vp, kp), b = key(next, vn, kn), o = new Uint32Array(N); for (let i = 0; i < N; i++) o[a[i] % 262144] = b[i] % 262144; return o;
}
export const reorder = (d, o) => { const r = new Float32Array(d.length); for (let i = 0; i < o.length; i++) r.set(d.subarray(o[i] * 4, o[i] * 4 + 4), i * 4); return r; };
