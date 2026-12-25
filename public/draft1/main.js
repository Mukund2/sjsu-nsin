// Scroll is the play button. The page is a list of scenes; the dots hold a shape while a scene is read, then travel to the next one.
import { createDots } from './dots.js';
import { build, random, SJ, WDC } from './shapes.js';

const $ = (q, r = document) => r.querySelector(q), $$ = (q, r = document) => [...r.querySelectorAll(q)], root = document.documentElement;
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches, clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), smooth = (a, b, x) => { x = clamp((x - a) / (b - a)); return x * x * (3 - 2 * x); };
const canvas = $('#dots'), scenes = $$('main > section'), D = Math.PI / 180;

// One view per scene. x, y: place on screen (-1..1). s: size. rx: tilt. ry: turn. sway: how far it turns by itself. m: the same for phones [x, y, size].
const VIEWS = [
  { x: 0.44, y: -0.4, s: 0.62, rx: 32, ry: -30, sway: 8,  m: [0, -0.4, 0.46] },  // jet
  { x: 0.45, y: -0.14, s: 0.76, rx: 40, ry: 24,  sway: 7,  m: [0, -0.38, 0.6] },  // campus
  { x: 0.47, y: -0.02, s: 0.56, rx: 20, ry: -33, sway: 7,  m: [0, -0.4, 0.34] },  // laptop
  { x: 0.48, y: -0.03, s: 0.74, rx: 30, ry: 4,   sway: 9,  m: [0, -0.42, 0.5] },  // globe
  { x: 0.47, y: 0.02, s: 0.68, rx: 6,  ry: -24, sway: 12, m: [0, -0.36, 0.4] },  // logo
  { x: 0.47, y: 0.0, s: 0.76, rx: 8,  ry: 20,  sway: 14, m: [0, -0.4, 0.5] },  // microphone
  { x: 0.47, y: 0.02, s: 0.53, rx: 22, ry: -28, sway: 11, m: [0, -0.36, 0.34] },  // satellite
  { x: 0.48, y: -0.02, s: 0.52, rx: 28, ry: 30,  sway: 13, m: [0, -0.38, 0.34] },  // quadcopter
  { x: 0.49, y: -0.04, s: 0.47, rx: 12, ry: -26, sway: 7,  m: [0, -0.38, 0.31] },  // Capitol
  { x: .0,  y: -.62, s: 1.0, rx: 16, ry: 0,   sway: 3,  m: [.0, -.72, .9] },   // field
  { x: 0.46, y: -0.12, s: 0.76, rx: 42, ry: -28, sway: 7,  m: [0, -0.36, 0.6] },  // campus again
];
const mat = (rx, ry) => { const a = Math.cos(rx), b = Math.sin(rx), c = Math.cos(ry), d = Math.sin(ry); return [c, b * d, -a * d, 0, a, b, d, -b * c, a * c]; }; // columns

let W = 1, H = 1, tall = false, dots = null, ready = 0, s = scrollY, last = performance.now(), born = 0, tops = [], raf = 0;
const ptr = [0, 0, 0], aim = [0, 0, 0];

function resize() { W = innerWidth; H = canvas.clientHeight; tall = W <= 820 || W / H < 1; dots?.size(W, H, Math.min(devicePixelRatio || 1, 2)); tops = scenes.map(e => e.getBoundingClientRect().top + scrollY); if (calm) loop(); }

function view(i, now) {
  const v = VIEWS[i], u = dots.unit, [x, y, k] = tall ? v.m : [v.x, v.y, v.s], fit = tall ? Math.min(1, W / H / .46) : Math.min(1, W / H / 1.45), sw = calm ? 0 : Math.sin(now / 5200 + i) * v.sway * D;
  return { r: mat(v.rx * D, v.ry * D + sw), o: [x * u * W / H, y * u, 0, k * u * fit] };
}
function label(el, p, v, on) { // pin a label to a point of the shape
  if (on < .02) { el.style.opacity = 0; return; }
  const q = [0, 1, 2].map(i => (v.r[i] * p[0] + v.r[i + 3] * p[1] + v.r[i + 6] * p[2]) * v.o[3] + v.o[i]), z = 4.6 / (4.6 - q[2]), u = dots.unit;
  const x = (q[0] * z / u / (W / H) + 1) / 2 * W, y = (1 - q[1] * z / u) / 2 * H, w = el.firstElementChild.offsetWidth;
  el.classList.toggle('left', el.dataset.side === 'left' ? x > w + 12 : x + w > W - 12); el.style.opacity = on; el.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px)`;
}

function frame(now) {
  raf = 0; const dt = Math.min(64, now - last), vh = innerHeight; last = now;
  s = calm ? scrollY : scrollY + (s - scrollY) * Math.exp(-dt / 110); if (Math.abs(s - scrollY) < .3) s = scrollY;
  let i = 0; while (i < tops.length - 1 && s >= tops[i + 1]) i++;
  const span = i < tops.length - 1 ? tops[i + 1] - tops[i] : 1, go = i < tops.length - 1 ? clamp((s - tops[i] - vh * .22) / (span - vh * .3)) : 0;
  scenes.forEach((e, n) => { const inner = e.firstElementChild, a = n === i ? 1 - smooth(.06, .42, go) : n === i + 1 ? smooth(.66, .97, go) : 0, d = n === i ? -smooth(.06, .5, go) * 40 : (1 - smooth(.6, 1, go)) * 40;
    inner.style.opacity = a; inner.style.visibility = a > .01 ? 'visible' : 'hidden'; inner.style.transform = calm ? 'none' : `translateY(${d.toFixed(1)}px)`; });
  if (dots && ready) {
    const j = Math.min(i + 1, VIEWS.length - 1), A = view(i, now), B = view(j, now), have = j < ready, first = born ? clamp((now - born) / 2600) : 1, intro = calm ? 1 : first;
    for (let k = 0; k < 3; k++) ptr[k] += (aim[k] - ptr[k]) * (1 - Math.exp(-dt / 90)); aim[2] *= Math.exp(-dt / 700);
    const u = dots.unit, common = { t: now / 1000, ptr: [ptr[0] * u * W / H, ptr[1] * u, calm ? 0 : ptr[2]], turb: calm ? 0 : 1, gain: (tall ? .92 : .8) * smooth(0, .3, intro) };
    // on load the dots gather out of the field into the first shape
    if (intro < 1 && i === 0 && go === 0) dots.draw({ ...common, a: 9, b: 0, m: .35 + .65 * smooth(0, 1, intro), ra: view(9, now).r, rb: A.r, oa: view(9, now).o, ob: A.o });
    else dots.draw({ ...common, a: Math.min(i, ready - 1), b: have ? j : Math.min(i, ready - 1), m: have ? go : 0, ra: A.r, rb: B.r, oa: A.o, ob: B.o });
    const g = i === 3 ? 1 - smooth(.02, .2, go) : i === 2 ? smooth(.88, 1, go) : 0, gv = i === 3 ? A : B; label(pins.sj, SJ, gv, g); label(pins.dc, WDC, gv, g);
    const r = i === 10 ? 1 : i === 9 ? smooth(.88, 1, go) : 0; label(pins.room, ROOM, i === 10 ? A : B, r);
  }
  if (!calm || s !== scrollY) loop();
}
const loop = () => { if (!raf && !document.hidden) raf = requestAnimationFrame(frame); };
const pins = Object.fromEntries($$('.pin').map(e => [e.dataset.pin, e])), ROOM = [(.0575 + .02) / .56, .01, -(.169 - .04) / .56];

addEventListener('resize', resize); addEventListener('scroll', loop, { passive: true }); document.addEventListener('visibilitychange', () => { last = performance.now(); loop(); });
addEventListener('pointermove', e => { aim[0] = e.clientX / W * 2 - 1; aim[1] = 1 - e.clientY / H * 2; aim[2] = 1; }, { passive: true });
$$('a[href^="#"]').forEach(a => a.addEventListener('click', () => requestAnimationFrame(() => { s = scrollY; loop(); }))); // links jump, they do not play every scene
new ResizeObserver(resize).observe($('main')); resize(); loop();

(async () => {
  const N = Math.min(screen.width, screen.height) < 820 ? 60000 : 130000, get = async n => { const r = await fetch(new URL('data/' + n, import.meta.url)); if (!r.ok) throw Error(n); return r.arrayBuffer(); };
  const [b, g] = await Promise.all([get('buildings.bin'), get('globe.bin')]), d = createDots(canvas, N, VIEWS.length, 3), make = build(N, b, g), rest = () => new Promise(r => setTimeout(r));
  d.layer(VIEWS.length, random(N)); d.layer(9, make[9]()); d.layer(0, make[0]()); dots = d; resize(); ready = 1; born = performance.now(); root.classList.add('live'); loop();
  for (let i = 1; i < make.length; i++) { await rest(); if (i !== 9) d.layer(i, make[i]()); ready = i + 1; loop(); }
  root.classList.add('ready');
})().catch(e => { console.warn('The dots need WebGL2. Showing the words only.', e); root.classList.add('ready'); });
