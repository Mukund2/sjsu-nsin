// Scroll is the play button. One eased value `s` (scroll, in screens) drives the camera, the sky, the lines and the words.
import { createScene, DC, STANFORD, ROOM, CAMPUS } from './scene.js';

const $ = (q, r = document) => r.querySelector(q), $$ = (q, r = document) => [...r.querySelectorAll(q)];
const root = document.documentElement, stage = $('#stage'), canvas = $('#map'), title = $('#title');
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), mix = (a, b, t) => a + (b - a) * t;
const smooth = (a, b, x) => { x = clamp((x - a) / (b - a)); return x * x * (3 - 2 * x); };

// Camera poses. s: screens scrolled. x,y: map target in km from campus. d: distance in km. p: tilt (0 = straight down). b: compass bearing.
// sx,sy: where the target sits on screen, away from the centre. The pairs that hold still are where people read.
const M = [1700, 620];
const KEYS = [
  { s: 0,    x: -.10, y: .06, d: 1.12, p: 78,   b: 284, sx: 0,   sy: .40, haze: 24,  night: 0, sky: [255, 255, 255] },
  { s: 1.05, x: -.35, y: .15, d: 3.0,  p: 76.5, b: 296, sx: .04, sy: .30, haze: 26,  night: 0, sky: [255, 255, 255] },
  { s: 1.85, x: -.55, y: .25, d: 3.9,  p: 76.5, b: 301, sx: .04, sy: .30, haze: 28,  night: 0, sky: [255, 255, 255] },
  { s: 2.85, x: -11,  y: 5,   d: 44,   p: 74,   b: 303, sx: .05, sy: .24, haze: 95,  night: 0, sky: [255, 255, 255] },
  { s: 3.6,  x: -12,  y: 5.6, d: 49,   p: 73.6, b: 305, sx: .05, sy: .24, haze: 105, night: 0, sky: [255, 255, 255] },
  { s: 4.2,  x: 260,  y: 110, d: 1100, p: 40,   b: 344, sx: .1,  sy: .1,  haze: 3200, night: 0, sky: [10, 49, 97] },
  { s: 4.8,  x: M[0], y: M[1], d: 11200, p: 20, b: 367, sx: .215, sy: .03, haze: 60000, night: 0, sky: [6, 20, 40] },
  { s: 5.6,  x: M[0], y: M[1], d: 11900, p: 19, b: 368, sx: .215, sy: .03, haze: 90000, night: 0, sky: [5, 13, 26] },
  { s: 6.9,  x: 1500, y: 100, d: 19500, p: 8,   b: 372, sx: .23, sy: .0,  haze: 1e6, night: 1, sky: [6, 7, 9] },
  { s: 8.6,  x: 1500, y: 100, d: 22500, p: 6,   b: 378, sx: .23, sy: .0,  haze: 1e6, night: 1, sky: [6, 7, 9] },
];
const HOME = { x: ROOM[0], y: ROOM[1], d: .8, p: 77, b: 258, sx: .1, sy: .35, haze: 24, night: 0, sky: [255, 255, 255] };

// Monotone cubic tracks: they settle into each pose and never overshoot.
const LOG = new Set(['d', 'haze']);
function track(get) {
  const X = KEYS.map(k => k.s), Y = KEYS.map(get), n = X.length, D = [], T = new Array(n).fill(0);
  for (let i = 0; i < n - 1; i++) D.push((Y[i + 1] - Y[i]) / (X[i + 1] - X[i]));
  for (let i = 1; i < n - 1; i++) T[i] = D[i - 1] * D[i] <= 0 ? 0 : 2 / (1 / D[i - 1] + 1 / D[i]);
  return s => { if (s <= X[0]) return Y[0]; if (s >= X[n - 1]) return Y[n - 1]; let i = 0; while (s > X[i + 1]) i++;
    const h = X[i + 1] - X[i], t = (s - X[i]) / h, a = t * t * (3 - 2 * t), b = t * (1 - t) * (1 - t), c = -t * t * (1 - t);
    return Y[i] * (1 - a) + Y[i + 1] * a + h * (b * T[i] + c * T[i + 1]); };
}
const tracks = {}; for (const k of ['x', 'y', 'd', 'p', 'b', 'sx', 'sy', 'haze', 'night']) { const f = track(LOG.has(k) ? o => Math.log(o[k]) : o => o[k]); tracks[k] = LOG.has(k) ? s => Math.exp(f(s)) : f; }
const sky = [0, 1, 2].map(i => track(o => o.sky[i]));
const pose = s => { const o = {}; for (const k in tracks) o[k] = tracks[k](s); o.sky = sky.map(f => f(s)); return o; };

const lines = $$('.line').map(el => ({ el, w: el.dataset.in.split(',').map(Number) }));
const pins = Object.fromEntries($$('.pin').map(el => [el.dataset.pin, el]));
const programs = $('#programs'), items = $$('#plist li'), visit = $('#visit'), home = $('.home'), nav = $('#nav'), membership = $('#membership');
let W = 1, H = 1, tall = false, world = null, s = 0, goal = 0, last = 0, dirty = true, born = 0, running = false;

function resize() {
  W = innerWidth; H = stage.clientHeight; tall = W <= 820 || W / H < 1;
  world?.size(W, H, Math.min(devicePixelRatio || 1, W < 820 ? 2 : 1.75));
  const f = $('.frame'), r = f.getBoundingClientRect(), c = Math.min(r.width * .05, 60);
  $('path', f).setAttribute('d', `M0 0H${r.width - c}L${r.width} ${c}V${r.height}H${c}L0 ${r.height - c}Z`);
  wake();
}
function wake() { dirty = true; if (!running) { running = true; last = performance.now(); requestAnimationFrame(tick); } }

function pin(name, x, y, on, left) {
  const el = pins[name]; if (on <= .01) { el.style.opacity = 0; return; }
  const [px, py, ok] = world.project(x, y); el.style.opacity = ok ? on : 0; const w = el.firstElementChild.offsetWidth; el.classList.toggle('left', px > w + 14 && (left || px + w > W - 8));
  el.style.transform = `translate(${px.toFixed(1)}px,${py.toFixed(1)}px)`;
}

function tick(now) {
  const dt = Math.min(64, now - last); last = now;
  const vh = innerHeight; goal = scrollY / vh;
  s = calm ? goal : goal + (s - goal) * Math.exp(-dt / 130); if (Math.abs(goal - s) < .0004) s = goal;
  const vr = visit.getBoundingClientRect(), back = vr.top < vh * 1.2, pr = programs.getBoundingClientRect(), mr = membership.getBoundingClientRect();
  const covered = pr.top <= 0 && mr.bottom >= vh, intro = born ? clamp((now - born) / 2400) : 0, ease = 1 - Math.pow(1 - intro, 3);

  for (const { el, w } of lines) { const a = smooth(w[0], w[1], s) * (1 - smooth(w[2], w[3], s)), y = (1 - smooth(w[0], w[1], s)) * 28 - smooth(w[2], w[3], s) * 28;
    el.style.opacity = a; el.style.visibility = a > .01 && !back && pr.top > 0 ? 'visible' : 'hidden'; el.style.transform = `translateY(${y}px)`; }

  const k = back ? { ...HOME } : pose(s);
  if (back) { const t = clamp(1 - vr.bottom / (vr.height + vh)); k.b += t * 16; k.d *= 1 + (1 - t) * .25; }
  else if (!calm && s < 1) { k.d *= 1 + (1 - ease) * .35; k.b -= (1 - ease) * 9; }
  if (tall) { const wide = smooth(300, 6000, k.d); k.sx = back ? -.08 : 0; k.sy = mix(k.sy + .06, .17, wide); k.d *= mix(1.25, W / H < .7 ? 1.75 : 1.3, wide); }
  const bg = `rgb(${k.sky.map(v => Math.round(clamp(v, 0, 255))).join(',')})`; stage.style.background = bg;
  const rise = smooth(.25, .95, s); title.style.opacity = back ? 0 : 1 - rise; title.style.transform = `translateY(${-rise * 14}vh)`; title.style.visibility = back || rise >= 1 ? 'hidden' : 'visible';

  const light = (k.sky[0] * .3 + k.sky[1] * .59 + k.sky[2] * .11) > 140, overWhite = pr.top < 50 && !back || mr.bottom > 50 && back;
  root.style.setProperty('--ink', light ? 'var(--black)' : '#fff'); nav.style.color = overWhite || light ? 'var(--black)' : '#fff'; nav.style.background = overWhite ? '#fff' : 'none';

  if (world && !covered) {
    world.view(k);
    const st = smooth(2.75, 3.35, s) * (back ? 0 : 1), sf = 1 - smooth(3.7, 3.95, s), dc = smooth(6.35, 7.25, s) * (back ? 0 : 1), dcOn = smooth(4.55, 4.9, s) * (back ? 0 : 1);
    pin('campus', CAMPUS[0], CAMPUS[1], back ? 0 : Math.max(smooth(2.55, 2.85, s) * sf, dcOn), dcOn > 0);
    pin('stanford', ...STANFORD, back ? 0 : smooth(2.75, 3.1, s) * sf);
    pin('dc', ...DC, dcOn, tall); pin('room', ...ROOM, back ? smooth(vh * .75, vh * .2, vr.top) || (vr.top < vh * .2 ? 1 : 0) : 0, tall);
    world.draw({ stanford: [st, sf], dc: [dc, 1] });
  }
  if (!tall && pr.top < vh && pr.bottom > 0) { const i = clamp(Math.floor(-pr.top / (pr.height - vh) * items.length), 0, items.length - 1); items.forEach((el, n) => el.classList.toggle('on', n === i)); }

  dirty = false;
  if (s !== goal || (born && intro < 1)) requestAnimationFrame(tick); else running = false;
}

addEventListener('scroll', wake, { passive: true }); addEventListener('resize', resize);
new ResizeObserver(resize).observe(membership);
if ('scrollRestoration' in history && !location.hash) history.scrollRestoration = 'auto';
// Links jump: skip the flight in between, so nobody waits for a trip round the planet.
$$('a[href^="#"]').forEach(a => a.addEventListener('click', () => { requestAnimationFrame(() => { s = goal = scrollY / innerHeight; wake(); }); }));

s = goal = scrollY / innerHeight; resize();
createScene(canvas, { small: W < 820, onChange: wake, onReady() { root.classList.add('ready'); born = performance.now(); wake(); } })
  .then(w => { world = w; resize(); })
  .catch(e => { console.warn('The map needs WebGL. Showing the words only.', e); root.classList.add('nogl', 'ready'); });
