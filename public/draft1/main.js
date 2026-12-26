// One flight from the first screen to the last. Scroll moves the camera, the dots and the words together, so it also plays backwards.
import { createDots } from './dots.js';
import { random, letters, valley, city, gap, photo, halftone, rules, number, follow, reorder } from './shapes.js';

const $ = (q, r = document) => r.querySelector(q), $$ = (q, r = document) => [...r.querySelectorAll(q)], root = document.documentElement;
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches, clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), mix = (a, b, t) => a + (b - a) * t, sm = (a, b, x) => { x = clamp((x - a) / (b - a)); return x * x * (3 - 2 * x); };
const canvas = $('#dots'), scenes = $$('main > section'), nav = $('#nav'), NIGHT = [.012, .02, .046], PAPER = [1, 1, 1], NAVY = [.03, .145, .30];

function look(e, t, roll = 0) { // camera at e, looking at t
  let z = [e[0] - t[0], e[1] - t[1], e[2] - t[2]]; const l = Math.hypot(...z); z = z.map(v => v / l); let x = [z[2], 0, -z[0]]; const m = Math.hypot(...x) || 1; x = x.map(v => v / m); let y = [z[1] * x[2] - z[2] * x[1], z[2] * x[0] - z[0] * x[2], z[0] * x[1] - z[1] * x[0]];
  if (roll) { const c = Math.cos(roll), s = Math.sin(roll), a = x; x = a.map((v, i) => v * c + y[i] * s); y = y.map((v, i) => v * c - a[i] * s); }
  const d = v => -(v[0] * e[0] + v[1] * e[1] + v[2] * e[2]); return [x[0], y[0], z[0], 0, x[1], y[1], z[1], 0, x[2], y[2], z[2], 0, d(x), d(y), d(z), 1];
}
const lerp3 = (a, b, t) => a.map((v, i) => mix(v, b[i], t)), ID = look([0, 0, 0], [0, 0, -1]);
// a flat picture. f = its height in screens, x = its middle (-1 to 1), top = where its top edge stays while it slowly grows
const plate = (f, x, top, push = .05) => p => { const g = f * mix(1 - push, 1 + push, p), d = dots.F / g, cx = -x * asp / g, cy = -(top - g) / g; return look([cx, cy, d], [cx, cy, 0]); };

let W = 1, H = 1, asp = 1, tall = false, dots = null, ready = 0, s = scrollY, last = performance.now(), born = 0, tops = [], raf = 0, N = 0, bins = {}, data = [], raw = {}, quiet = [], cell = {}, num = 1;
const ptr = [0, 0, 0], aim = [0, 0, 0], K = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0];
const over = () => 1.03 + Math.max(0, 1.6 - asp) * .9; // how far the side pictures run off the screen
// par: dot radius, 1 = radius follows weight (halftone), fog. tr: how this scene leaves for the next one.
const SCENES = [
  { par: () => [.0145, 0, .06, 1], bg: NIGHT, view: p => look(lerp3([0, 1.02, 4.1], [.5, .62, .4], sm(.2, 1, p) * p), lerp3([tall ? 4.6 : 0, .62, -8], [.1, .25, -8], p)), tr: { turb: .55, burst: 1.1, sweep: .75, dir: [.8, -.5] } },
  { par: () => [.0125, 0, .13, 1], bg: NIGHT, view: p => look(lerp3([6.4, 2.6, 2.4], [1.7, .62, -.35], 1 - (1 - p) * (1 - p)), lerp3([-2, .2, -.4], [-4, .42, -.2], p), mix(-.09, .05, p)), tr: { turb: .3, burst: .35, sweep: .9, dir: [0, .9] } },
  { par: () => [.0125, 0, .085, 1], bg: NIGHT, view: p => look(lerp3([0, 2.1, 5.2], [0, .95, 2.5], p), lerp3([0, -.6, -5], [0, -.2, -6], p)), tr: { turb: 0, burst: 0, sweep: 1, dir: [0, .9] } },
  { par: () => [.0125, 0, .085, 1], bg: NIGHT, view: p => look(lerp3([0, .95, 2.5], [0, .7, .6], p), lerp3([0, -.2, -6], [0, .5, -6], p)), tr: { turb: .35, burst: .6, sweep: .85, dir: [0, .9], wipe: 1 } },
  { par: () => [cell.mic, 1, 0, 1], paper: 1, bg: PAPER, view: p => (tall ? plate(.5, .12, .42, .03) : plate(1.0, over() - 1.322 / asp, .8, .04))(p), tr: { turb: .16, burst: .25, sweep: 1, jit: .05, dir: [.75, .55] } },
  { par: () => [cell.satellite, 1, 0, 1], paper: 1, bg: PAPER, view: p => (tall ? plate(.56, .3, .4, .03) : plate(1.42, .52, .42, .06))(p), tr: { turb: .1, burst: 2.2, sweep: 1, jit: .1, dir: [-.6, .8] } },
  { par: () => [cell.students, 1, 0, 1], paper: 1, bg: PAPER, view: p => (tall ? plate(.64, -.1, .17, .03) : plate(asp / 1.498 * 1.06, 0, .8))(p), tr: { turb: 0, burst: 0, shear: 1.2, sweep: 1, jit: .04, dir: [0, .95] } },
  { par: () => [cell.capitol, 1, 0, 1], paper: 1, bg: PAPER, view: p => (tall ? plate(.56, 0, .42, .03) : plate(1.0, 1.271 / asp - over(), .8, .04))(p), tr: { turb: 0, burst: 0, sweep: 1, jit: .06, dir: [0, .95] } },
  { par: () => [.0021, 0, 0, 1], paper: 1, bg: PAPER, view: () => ID, tr: { turb: .8, burst: .9, sweep: .3, dir: [0, -1], wipe: 1, down: 1 } },
  { par: () => [.0085, 0, 0, 1], bg: NAVY, view: p => { const f = tall ? .92 * asp / num * 1 : Math.min(.62, 1.5 * asp / num / 2), d = dots.F / f, a = mix(-.62, .42, p); return look([Math.sin(a) * d, (tall ? -.5 : -.3) / f + .5, Math.cos(a) * d], [0, (tall ? -.36 : -.12) / f, 0]); }, tr: {} },
];

// words: each one is uncovered along the 45 degree cut of the lettering
$$('[data-w]').forEach(el => { const walk = n => { for (const c of [...n.childNodes]) { if (c.nodeType === 3) { const f = document.createDocumentFragment(); c.textContent.split(/([ \n]+)/).forEach(t => { if (!t) return; if (/^[ \n]+$/.test(t)) return f.append(' '); const e = document.createElement('span'); e.className = 'w'; e.textContent = t; f.append(e); }); c.replaceWith(f); } else walk(c); } }; walk(el); });
const words = scenes.map(sec => $$('.w', sec)), others = scenes.map(sec => $$('p:not([data-w]), .apply', sec));
function setWords(n, a, out) { // a: 0 hidden .. 1 shown
  const L = words[n], c = L.length; for (let i = 0; i < c; i++) { const d = c > 1 ? (out ? 1 - i / (c - 1) : i / (c - 1)) * .5 : 0, t = clamp((a - d) / .5), e = 1 - Math.pow(1 - t, 3);
    L[i].style.clipPath = e >= 1 ? 'none' : `polygon(-10% -30%, ${(e * 160 - 10).toFixed(1)}% -30%, ${(e * 160 - 50).toFixed(1)}% 130%, -10% 130%)`; L[i].style.transform = e >= 1 || calm ? 'none' : `translateY(${((1 - e) * (out ? -.16 : .22)).toFixed(3)}em)`; }
  for (const e of others[n]) e.style.opacity = sm(.5, 1, a);
}

function layout() { // layers that copy the page's own lettering and lines
  if (!dots || !bins.valley) return; const secs = [scenes[0], scenes[8]].map(e => e.firstElementChild), y = secs.map(e => e.getBoundingClientRect().top), keep = secs.map(e => e.style.transform);
  secs.forEach((e, i) => e.style.transform = `translateY(${-y[i]}px)`);
  K[0] = Math.floor(N * .4); if (!data[0] || data[1]) dots.layer(0, data[0] = valley(N, bins.valley, K[0], letters($$('.cover .t'), W, H, dots.F)));
  const r = $$('dl > div').map(d => [d.firstElementChild.getBoundingClientRect(), d.lastElementChild.getBoundingClientRect()]), left = r[0][0].left, width = r[0][1].right - left, ys = [r[0][0].top, ...r.map(b => Math.max(b[0].bottom, b[1].bottom))];
  K[8] = N; raw.rules = rules(N, ys.map(y => ({ left, width, y })), W, H, dots.F); if (data[7]) { chain(8, raw.rules); if (raw.num) chain(9, raw.num); }
  quiet = scenes.map((e, n) => { const box = e.firstElementChild, t = box.getBoundingClientRect().top, L = [...$$('p', e)]; if (n === 2) L.push($('.gap .m'), $('.gap em'), tall ? $('.gap .r') : $('.gap .m')); const o = new Float32Array(12); if (tall && SCENES[n].paper) return o;
    L.slice(0, 3).forEach((q, i) => { const g = document.createRange(); g.selectNodeContents(q); const r = g.getBoundingClientRect(), y = r.top - t; o.set([(r.left + r.width / 2) / W * 2 - 1, 1 - (y + r.height / 2) / H * 2, r.width / W, r.height / H], i * 4); }); return o; });
  secs.forEach((e, i) => e.style.transform = keep[i]);
}
function chain(i, next, twin) { // twin: the scene after it that shares the same dots
  const o = follow(data[i - 1], SCENES[i - 1].view(1), K[i - 1], next, SCENES[i].view(.15), K[i], dots.F, asp); dots.layer(i, data[i] = reorder(next, o)); if (twin) dots.layer(i + 1, data[i + 1] = reorder(twin, o)); }
let slow = 0; const sharp = () => slow > 30 ? 1 : clamp(devicePixelRatio || 1, 1.6, 2); // draw finer than the screen, so the halftone stays even; drop back on slow machines
let timer; function resize() {
  const w = innerWidth, h = canvas.clientHeight, changed = w !== W || Math.abs(h - H) > 120; W = w; H = h; asp = W / H; tall = W <= 820 || asp < 1; dots?.size(W, H, sharp()); tops = scenes.map(e => e.getBoundingClientRect().top + scrollY);
  if (changed) { clearTimeout(timer); timer = setTimeout(layout, 160); } loop();
}

function frame(now) {
  raf = 0; if (slow <= 30 && dots && ready === 10) { slow = Math.max(0, slow + (now - last > 24 && now - last < 200 ? 1 : -.5)); if (slow > 30) dots.size(W, H, sharp()); }
  const dt = Math.min(64, now - last), vh = innerHeight, n = scenes.length; last = now;
  s = calm ? scrollY : scrollY + (s - scrollY) * Math.exp(-dt / 120); if (Math.abs(s - scrollY) < .3) s = scrollY;
  let i = 0; while (i < n - 1 && s >= tops[i + 1]) i++; const j = Math.min(i + 1, n - 1), span = j > i ? tops[j] - tops[i] : 1, x = clamp((s - tops[i]) / span);
  // the last 110% of a screen before the next scene is the flight between them
  const lead = Math.min(.72, vh * 1.1 / span), go = j > i ? clamp((x - (1 - lead)) / (lead * .94)) : 0, tr = SCENES[i].tr, wipe = tr.wipe ? sm(.18, .92, go) : 0;
  const part = (k, y) => k === i ? mix(.3, 1, y) : y * .3; // how far through its own camera move a scene is
  const intro = born ? clamp((now - born) / 2800) : 0, ie = calm ? 0 : Math.pow(1 - intro, 3);
  scenes.forEach((e, k) => { const box = e.firstElementChild, shown = k === i ? 1 - sm(.02, .36, go) : k === j && j > i ? sm(tr.wipe ? .7 : .58, 1, go) : 0;
    box.style.visibility = shown > .002 ? 'visible' : 'hidden'; if (shown <= .002) return; const top = e.getBoundingClientRect().top; box.style.transform = k === j && j > i ? `translateY(${-Math.max(0, top)}px)` : 'none'; setWords(k, k === 0 ? shown * sm(.55, 1, dots ? intro : 1) : shown, k === i && go > 0); });
  const solid = dots && ready ? sm(.7, .95, intro) * (i === 0 ? 1 - sm(.0, .06, go) : 1) : 1; for (const e of $$('.cover h1, .cover .sj')) e.style.opacity = solid;
  const paper = SCENES[i].paper ? !(wipe > .86 && !SCENES[j].paper) && !(tr.down && wipe > .12) : wipe > .93; nav.style.color = paper ? '#0B0B0C' : '#fff';
  if (dots && ready) {
    for (let k = 0; k < 3; k++) ptr[k] += (aim[k] - ptr[k]) * (1 - Math.exp(-dt / 90)); aim[2] *= Math.exp(-dt / 600);
    const a = Math.min(i, ready - 1), b = Math.min(j, ready - 1), S = (k, y) => { const q = SCENES[k]; return { i: k, k: K[k], view: q.view(part(k, y)), par: q.paper || !tall ? q.par() : q.par().map((v, n) => n ? v : v * 1.45), mode: q.paper ? 1 : 0, bg: q.bg, q: quiet[k] || new Float32Array(12) }; };
    dots.draw({ a: S(a, x), b: S(b, go), m: a === b ? 0 : go, t: calm ? 0 : now / 1000, wipe, down: tr.down ? 1 : 0, turb: calm ? 0 : tr.turb || 0, shear: calm ? 0 : tr.shear || 0, jit: tr.jit ?? .22, calm: [1 - sm(.1, .4, go), j > i ? sm(.5, .85, go) : 0], burst: calm ? 0 : tr.burst || 0, sweep: tr.sweep || 0, dir: tr.dir || [0, 0], intro: ie, fade: sm(0, .35, calm ? 1 : intro), ptr: calm ? [0, 0, 0] : ptr, type: 1 - solid * (i === 0 ? 1 : 0) });
  }
  if (!calm || s !== scrollY) loop();
}
const loop = () => { if (!raf && !document.hidden) raf = requestAnimationFrame(frame); };
addEventListener('resize', resize); addEventListener('scroll', loop, { passive: true }); document.addEventListener('visibilitychange', () => { last = performance.now(); loop(); });
addEventListener('pointermove', e => { aim[0] = e.clientX / W * 2 - 1; aim[1] = 1 - e.clientY / H * 2; aim[2] = 1; }, { passive: true });
$$('a[href^="#"]').forEach(a => a.addEventListener('click', () => requestAnimationFrame(() => { s = scrollY; loop(); }))); // links jump, they do not fly through every scene
resize();

(async () => {
  N = Math.min(screen.width, screen.height) < 820 ? 72000 : 168000; const url = n => new URL('data/' + n, import.meta.url), get = async n => { const r = await fetch(url(n)); if (!r.ok) throw Error(n); return r.arrayBuffer(); };
  const [v, b] = await Promise.all([get('valley.bin'), get('buildings.bin'), ...['Facet', 'Facet Italic', 'Facet Text'].map(f => document.fonts.load(`40px "${f}"`))]); bins.valley = v;
  const d = createDots(canvas, N, SCENES.length), rest = () => new Promise(r => setTimeout(r)); d.layer(SCENES.length, random(N)); dots = d; resize(); layout(); ready = 1; born = performance.now(); loop();
  await rest(); chain(1, city(N, b)); ready = 2; await rest(); chain(2, gap(N, true), gap(N, false)); ready = 4;
  // photo masks: 1 keeps a dot, 0 removes it. n is a random number per cell, so edges break up like worn print
  const edge = (t, n, w = .5) => clamp((t + (n - .5) * w) / .3), M = {
    mic: (x, y, n) => tall ? 1 : edge(x - 1 + (over() + .27) * asp / 1.322, n, .3), satellite: (x, y, n) => Math.hypot(x * 1.233, y) < .985 ? 1 : 0,
    students: (x, y, n) => tall || y > 1 - 1.17 * 2 * 1.498 / 1.06 / asp * .5 ? 1 : 0, capitol: (x, y, n) => tall ? 1 : edge((over() + .21) * asp / 1.271 - 1 - x, n, .3) };
  let k = 4; for (const [n, g] of [['mic', 1.15], ['satellite', .95], ['students', 1.2], ['capitol', 1.15]]) { const h = halftone(N, await photo(url(n + '.webp')), M[n], g); cell[n] = h.cell * 1.5; chain(k++, h.data); ready = k; await rest(); }
  const q = number(N, '239', 'Facet'); num = q.asp; raw.num = q.data; chain(8, raw.rules); chain(9, q.data); ready = 10; loop(); root.classList.add('ready');
})().catch(e => { console.warn('The dots need WebGL2. Showing the words only.', e); dots = null; root.classList.add('ready'); });
