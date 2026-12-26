// One flight from the first screen to the last. Scroll moves the camera, the dots and the letters together, so it also plays backwards.
import { createDots } from './dots.js?v=5';
import { RED, JETS, random, letters, sanFrancisco, bay, inflection, landScene, sea, air, gap, mark, follow, reorder } from './shapes.js?v=5';

const $ = (q, r = document) => r.querySelector(q), $$ = (q, r = document) => [...r.querySelectorAll(q)], root = document.documentElement;
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches, clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), mix = (a, b, t) => a + (b - a) * t, sm = (a, b, x) => { x = clamp((x - a) / (b - a)); return x * x * (3 - 2 * x); };
const canvas = $('#dots'), scenes = $$('main > section'), home = $('#home'), NIGHT = [.012, .02, .046], PAPER = [1, 1, 1], NONE = new Float32Array(12);

function look(e, t, roll = 0) { // camera at e, looking at t
  let z = [e[0] - t[0], e[1] - t[1], e[2] - t[2]]; const l = Math.hypot(...z); z = z.map(v => v / l); let x = [z[2], 0, -z[0]]; const m = Math.hypot(...x) || 1; x = x.map(v => v / m); let y = [z[1] * x[2] - z[2] * x[1], z[2] * x[0] - z[0] * x[2], z[0] * x[1] - z[1] * x[0]];
  if (roll) { const c = Math.cos(roll), s = Math.sin(roll), a = x; x = a.map((v, i) => v * c + y[i] * s); y = y.map((v, i) => v * c - a[i] * s); }
  const d = v => -(v[0] * e[0] + v[1] * e[1] + v[2] * e[2]); return [x[0], y[0], z[0], 0, x[1], y[1], z[1], 0, x[2], y[2], z[2], 0, d(x), d(y), d(z), 1];
}
const lerp3 = (a, b, t) => a.map((v, i) => mix(v, b[i], t)), ID = look([0, 0, 0], [0, 0, -1]);

let W = 1, H = 1, asp = 1, tall = false, gl = null, world = null, type = null, ready = 0, s = scrollY, last = performance.now(), born = 0, tops = [], raf = 0, N = 0, M = 0, data = [], quiet = [], slow = 0;
const ptr = [0, 0, 0], aim = [0, 0, 0];
// dot: radius. fog: how fast dots fade with distance. jet: size of the small aircraft. out: how this scene leaves for the next one
const SCENES = [
  { dot: .0095, fog: .012, jet: .05, far: 1, view: p => tall ? look(lerp3([-4.5, .5, .05], [-3.6, .9, .35], p), lerp3([.2, .98, 1.72], [.6, .95, 1.86], p)) : look(lerp3([-4.9, .42, -2.0], [-3.9, .85, -1.6], p), lerp3([.4, 1.0, -.1], [1.2, .75, .4], p)), out: { turb: .3, burst: .9, sweep: .8, dir: [.7, -.6] } },
  { dot: .012, fog: .05, view: p => look(lerp3([tall ? .5 : .1, 1.5, tall ? 9.5 : 6.6], [tall ? .7 : .8, 1.75, tall ? 7.6 : 5.2], p), lerp3([tall ? .5 : .1, tall ? 1.9 : 1.75, 0], [tall ? .7 : .8, 1.6, 0], p), mix(-.03, .03, p)), out: { turb: .35, burst: .8, sweep: .9, dir: [.8, .4] } },
  { dot: .0125, fog: .02, view: p => tall ? look(lerp3([16, 6.4, -13], [10, 4.2, -8.4], p), lerp3([0, 1.9, .6], [0, 2.2, .6], p)) : look(lerp3([11.4, 3.3, -5.6], [6.2, 2.0, -2.6], p), lerp3([.8, 1.55, .3], [.4, 1.7, .5], p), mix(.05, -.03, p)), out: { turb: .3, burst: .2, sweep: 1, jit: .12, dir: [0, .95] } },
  { dot: .0125, fog: .06, wave: 1, view: p => tall ? look(lerp3([5.4, 1.0, 5.2], [4.2, .7, 4.6], p), lerp3([.6, 1.0, 0], [.5, .8, 0], p)) : look(lerp3([5.2, .95, 3.9], [3.3, .55, 3.7], p), lerp3([.9, .8, 0], [.75, .72, 0], p), mix(-.035, .03, p)), out: { turb: .3, burst: .7, sweep: .8, dir: [0, -.9] } },
  { dot: .0125, fog: .045, jet: .23, view: p => tall ? look(lerp3([0, -.5, 7.6], [0, .1, 5.4], p), lerp3([0, .75, 0], [0, 1.0, -1], p)) : look(lerp3([-1.6, -.3, 5.4], [1.1, .3, 4.3], p), lerp3([0, .7, -2.2], [.1, .95, -2.4], p), mix(.1, -.08, p)), out: { turb: .3, burst: 1.2, sweep: .8, dir: [0, .9] } },
  { dot: .0135, fog: 0, view: p => tall ? look(lerp3([0, 18, 12.5], [.5, 14, 10.5], p), lerp3([-.1, 0, .9], [.6, 0, 1.3], p)) : look(lerp3([-1.2, 9.6, 9.4], [.2, 7.2, 7.8], p), lerp3([-1.0, 0, 1.5], [.4, 0, 1.9], p)), out: { turb: .25, burst: .5, sweep: .9, dir: [-.6, .6] } },
  { dot: .0125, fog: .085, view: p => look(lerp3([0, 2.1, 5.2], [0, .95, 2.5], p), lerp3([0, -.6, -5], [0, -.2, -6], p)), out: { turb: 0, burst: 0, sweep: 1, dir: [0, .9] } },
  { dot: .0125, fog: .085, view: p => look(lerp3([0, .95, 2.5], [0, .7, .6], p), lerp3([0, -.2, -6], [0, .5, -6], p)), out: { turb: .35, burst: 1.1, sweep: .8, dir: [0, .9], wipe: 1 } },
  { dot: .0042, fog: 0, paper: 1, jet: .08, view: () => { const f = tall ? .84 * asp : .74, d = gl.F / f, y = (tall ? .2 : .26) / f; return look([0, -y, d], [0, -y, 0]); }, out: {} },
];

// every word is its own box, so its letters can turn into dots
$$('[data-w]').forEach(el => { const walk = n => { for (const c of [...n.childNodes]) { if (c.nodeType === 3) { const f = document.createDocumentFragment(); c.textContent.split(/([ \n]+)/).forEach(t => { if (!t) return; if (/^[ \n]+$/.test(t)) return f.append(' '); const e = document.createElement('span'); e.className = 'w'; e.textContent = t; f.append(e); }); c.replaceWith(f); } else walk(c); } }; walk(el); });

function layout() { // copy the lettering of every scene into dots, each scene in the order of the one before
  if (!type) return; let prev = null; const I = look([0, 0, 0], [0, 0, -1]);
  scenes.forEach((e, i) => { const box = e.firstElementChild, keep = box.style.transform; box.style.transform = 'none'; const t = box.getBoundingClientRect().top; box.style.transform = `translateY(${-t}px)`;
    const pick = letters($$('.w', box).filter(w => !w.closest('.m, p')), W, H, gl.F), d = new Float32Array(M * 4); for (let k = 0; k < M; k++) { const p = pick(); d.set(p, k * 4); d[k * 4 + 3] = 1; }
    const q = new Float32Array(12); $$('.map h2, .bend h2, .bend p, .map p, .land h2 > em, .sea h2 > em, .air h2 > em, .gap .m, .gap em, .closed h2, .end a', box).concat(tall && i === 6 ? $$('.gap .r') : []).slice(0, 3).forEach((el, k) => { const g = document.createRange(); g.selectNodeContents(el); const r = g.getBoundingClientRect(); q.set([(r.left + r.width / 2) / W * 2 - 1, 1 - (r.top + r.height / 2) / H * 2, r.width / W * .97, r.height / H * .9], k * 4); }); quiet[i] = q; box.style.transform = keep;
    const o = prev ? reorder(d, follow(prev, I, M, d, I, M, gl.F, asp)) : d; type.layer(i, o); prev = o; });
}
const sharp = () => slow > 30 ? 1 : clamp(devicePixelRatio || 1, 1.6, 2); // draw finer than the screen, and drop back on slow machines
let timer; function resize() {
  const w = innerWidth, h = canvas.clientHeight, changed = w !== W || Math.abs(h - H) > 120; W = w; H = h; asp = W / H; tall = W <= 820 || asp < 1; gl?.size(W, H, sharp()); tops = scenes.map(e => e.getBoundingClientRect().top + scrollY);
  if (changed) { clearTimeout(timer); timer = setTimeout(layout, 160); } loop();
}

function frame(now) {
  raf = 0; if (slow <= 30 && world && ready === SCENES.length) { slow = Math.max(0, slow + (now - last > 42 && now - last < 200 ? 1 : -.5)); if (slow > 30) gl.size(W, H, sharp()); }
  const dt = Math.min(64, now - last), vh = innerHeight, n = scenes.length; last = now;
  s = calm ? scrollY : scrollY + (s - scrollY) * Math.exp(-dt / 120); if (Math.abs(s - scrollY) < .3) s = scrollY;
  let i = 0; while (i < n - 1 && s >= tops[i + 1]) i++; const j = Math.min(i + 1, n - 1), span = j > i ? tops[j] - tops[i] : 1, x = clamp((s - tops[i]) / span);
  const lead = Math.min(.76, vh * 1.25 / span), go = j > i ? clamp((x - (1 - lead)) / (lead * .95)) : 0, out = SCENES[i].out, wipe = out.wipe ? sm(.2, .92, go) : 0; // lead: the part of the scroll that is the flight to the next scene
  const part = (k, y) => k === i ? mix(.3, 1, y) : y * .3, intro = calm ? 1 : born ? clamp((now - born) / 3000) : 0;
  // letters: real type while it is read, dots while it travels
  const live = world && ready > 1, A = live ? (1 - sm(0, .07, go)) * (i === 0 ? sm(.8, 1, intro) : 1) : world ? sm(.8, 1, intro) : i === 0 ? 1 : 1 - go, B = live ? sm(.93, 1, go) : go;
  scenes.forEach((e, k) => { const box = e.firstElementChild, o = k === i ? A : k === j ? B : 0; box.style.visibility = o > .002 ? 'visible' : 'hidden'; if (o <= .002) return; box.style.opacity = o; box.style.transform = k === j && j > i ? `translateY(${-Math.max(0, e.getBoundingClientRect().top)}px)` : 'none'; });
  home.style.opacity = i === n - 1 ? 0 : i === n - 2 ? 1 - sm(.3, .6, go) : 1; home.style.visibility = home.style.opacity < .02 ? 'hidden' : 'visible';
  if (world && ready) {
    for (let k = 0; k < 3; k++) ptr[k] += (aim[k] - ptr[k]) * (1 - Math.exp(-dt / 90)); aim[2] *= Math.exp(-dt / 600);
    const a = Math.min(i, ready - 1), b = Math.min(j, ready - 1), S = (k, y) => { const q = SCENES[k]; const v = q.view(part(k, y)); if (!calm) { v[12] += Math.sin(now / 3900) * .035; v[13] += Math.sin(now / 3100 + 1) * .022; v[14] += Math.sin(now / 4700 + 2) * .05; } return { i: k, k: 0, view: v, par: [q.dot * (tall && !q.paper ? 1.4 : 1), 0, q.fog, 1], jet: tall && q.far ? 0 : (q.jet || 0) * (tall && !q.paper ? .8 : 1), wave: q.wave && !calm ? 1 : 0, mode: q.paper ? 1 : 0, bg: q.paper ? PAPER : NIGHT, q: quiet[k] || NONE }; };
    const c = { a: S(a, x), b: S(b, go), m: a === b ? 0 : go, t: calm ? 0 : now / 1000, wipe, turb: calm ? 0 : out.turb || 0, burst: calm ? 0 : out.burst || 0, shear: 0, sweep: out.sweep || 0, jit: out.jit ?? .22, dir: out.dir || [0, 0], calm: [1 - sm(.05, .35, go), j > i ? sm(.6, .92, go) : 0], intro: calm ? 0 : Math.pow(1 - intro, 3), fade: sm(0, .35, intro), type: 1, mur: calm ? [0, 0, 0] : [1, 1, 1], ptr: calm ? [0, 0, 0] : ptr };
    gl.page(c); world.draw(c);
    const show = live ? Math.max((1 - A) * (1 - B), .85 * intro) : 0;
    if (show > .01 && !calm) { const f = q => ({ ...q, k: M, par: [.0055, 0, 0, 1], jet: 0, wave: 0, q: NONE }); type.draw({ ...c, a: f(c.a), b: f(c.b), turb: .22, burst: .55, sweep: .55, jit: .3, dir: [.8, -.3], type: show, mur: calm ? [0, 0, 0] : [.04, .12, 1.5], intro: c.intro * .5 }); }
  }
  if (!calm || s !== scrollY) loop();
}
const loop = () => { if (!raf && !document.hidden) raf = requestAnimationFrame(frame); };
addEventListener('resize', resize); addEventListener('scroll', loop, { passive: true }); document.addEventListener('visibilitychange', () => { last = performance.now(); loop(); });
addEventListener('pointermove', e => { aim[0] = e.clientX / W * 2 - 1; aim[1] = 1 - e.clientY / H * 2; aim[2] = 1; }, { passive: true });
home.addEventListener('click', () => requestAnimationFrame(() => { s = scrollY; loop(); }));
resize();

(async () => {
  const small = Math.min(screen.width, screen.height) < 820; N = small ? 84000 : 180000; M = small ? 24000 : 52000;
  const get = async n => { const r = await fetch(new URL('data/' + n, import.meta.url)); if (!r.ok) throw Error(n); return r.arrayBuffer(); }, rest = () => new Promise(r => setTimeout(r));
  const [sf, map, down] = await Promise.all([get('sf.bin'), get('bay.bin'), get('downtown.bin'), ...['Facet', 'Facet Italic', 'Facet Text'].map(f => document.fonts.load(`40px "${f}"`))]);
  gl = createDots(canvas); world = gl.set(N, SCENES.length, RED, JETS); type = gl.set(M, SCENES.length); world.layer(SCENES.length, random(N)); type.layer(SCENES.length, random(M));
  // each scene is sorted to match the one before it, so dots travel together instead of scattering
  const add = (i, next, twin) => { if (i) { const o = follow(data[i - 1], SCENES[i - 1].view(1), 0, next, SCENES[i].view(.15), 0, gl.F, asp, [RED, RED + JETS]); next = reorder(next, o); if (twin) world.layer(i + 1, data[i + 1] = reorder(twin, o)); } world.layer(i, data[i] = next); ready = i + (twin ? 2 : 1); };
  resize(); add(0, sanFrancisco(N, sf, down)); layout(); born = performance.now(); loop();
  for (const [i, f] of [[1, () => inflection(N)], [2, () => landScene(N, down)], [3, () => sea(N)], [4, () => air(N)], [5, () => bay(N, map)]]) { await rest(); add(i, f()); }
  await rest(); add(6, gap(N, true), gap(N, false)); await rest(); add(8, mark(N)); data = []; loop(); root.classList.add('ready');
})().catch(e => { console.warn('The dots need WebGL2. Showing the words only.', e); world = null; root.classList.add('ready'); });
