// The map scene: one mesh that runs from campus streets to the whole Earth, centred on San José State.
// x = east, y = up, z = south, in kilometres. Campus is the origin, so close-up detail keeps its precision.
import * as THREE from './lib/three.module.min.js';

const RE = 6371, EX = 1.5, NA = 512, NR = 320, R0 = 0.03, R1 = Math.PI * RE * 0.999, LR = Math.log(R1 / R0);
const LEVELS = [1.05, 5, 28, 155, 850, 5500];
export const DC = [3723.85, 1115.93], STANFORD = [-25.069, 10.301], ROOM = [0.0575, 0.169], CAMPUS = [-0.03, 0.02];
const lerp = (a, b, t) => a + (b - a) * t;

// Azimuthal-equidistant map position (km) + height (km) -> world
export function place(x, y, h, out = new THREE.Vector3()) {
  const q = Math.hypot(x, y), a = q / RE, s = q > 1e-9 ? Math.sin(a) / q : 1 / RE, k = Math.sin(a / 2);
  return out.set((RE + h) * s * x, h * Math.cos(a) - 2 * RE * k * k, -(RE + h) * s * y);
}

const COMMON = `
uniform sampler2D t0,t1,t2,t3,t4,t5,globe,night;
uniform vec3 uSky; uniform float uHaze,uNight; uniform float uHas[8];
const vec3 SUN=vec3(.60,.62,.42);
vec4 lev(sampler2D t,vec2 p,float R,vec2 gx,vec2 gy){return textureGrad(t,p/R*.5+.5,gx/R*.5,gy/R*.5);}
float w(vec2 p,float R){return 1.-smoothstep(.84,.97,max(abs(p.x),abs(p.y))/R);}
vec3 haze(vec3 c,float d){return mix(c,uSky,1.-exp(-pow(d/uHaze,1.35)));}`;

const GROUND_V = `
attribute vec2 ae; varying vec2 vAE; varying vec3 vP; varying float vD;
void main(){vAE=ae;vP=position;vec4 m=viewMatrix*vec4(position,1.);vD=length(m.xyz);gl_Position=projectionMatrix*m;}`;
const GROUND_F = `precision highp float;` + COMMON + `
varying vec2 vAE; varying vec3 vP; varying float vD;
void main(){
  vec2 p=vAE,gx=dFdx(p),gy=dFdy(p); float d=max(abs(p.x),abs(p.y)); vec3 c=vec3(.045,.12,.2); vec3 n=normalize(vP+vec3(0.,${RE}.,0.));
  if(d>4600.&&uHas[6]>0.){
    const float f0=.65162; // campus latitude, radians
    vec3 e=vec3(n.x,n.y*sin(f0)-n.z*cos(f0),n.y*cos(f0)+n.z*sin(f0)); // east, north, outward at the campus meridian
    float lat=asin(clamp(e.y,-1.,1.)),lon=atan(e.x,e.z)-2.12723;
    c=textureLod(globe,vec2(fract(lon/6.2831853+.5),lat/3.14159265+.5),0.).rgb;
  }
  float k;
  if((k=w(p,5500.)*uHas[5])>0.&&d>700.) c=mix(c,lev(t5,p,5500.,gx,gy).rgb,k);
  if((k=w(p,850.)*uHas[4])>0.&&d>120.) c=mix(c,lev(t4,p,850.,gx,gy).rgb,k);
  if((k=w(p,155.)*uHas[3])>0.&&d>22.) c=mix(c,lev(t3,p,155.,gx,gy).rgb,k);
  if((k=w(p,28.)*uHas[2])>0.&&d>4.) c=mix(c,lev(t2,p,28.,gx,gy).rgb,k);
  if((k=w(p,5.)*uHas[1])>0.&&d>.8) c=mix(c,lev(t1,p,5.,gx,gy).rgb,k);
  if((k=w(p,1.05)*uHas[0])>0.) c=mix(c,lev(t0,p,1.05,gx,gy).rgb,k);
  if(uNight>0.){
    float t=smoothstep(0.,1.,uNight*2.4-.7+p.x/5200.*.7); vec3 l=vec3(0.);
    if(d<5500.) l=lev(night,p,5500.,gx,gy).rgb*w(p,5500.)*uHas[7];
    c=mix(c,c*vec3(.2,.25,.36)+pow(l,vec3(1.25))*vec3(1.35,1.2,.98),t);
  }
  vec3 v=normalize(cameraPosition-vP); float rim=pow(1.-max(dot(n,v),0.),3.5)*smoothstep(400.,6000.,vD);
  c+=vec3(.30,.44,.66)*rim*(.75-.35*uNight);
  gl_FragColor=vec4(haze(c,vD),1.);
}`;

const B_V = `
attribute vec2 ae; attribute vec3 info; varying vec2 vAE; varying vec3 vN,vI; varying float vD;
void main(){vAE=ae;vN=normal;vI=info;vec4 m=viewMatrix*vec4(position,1.);vD=length(m.xyz);gl_Position=projectionMatrix*m;}`;
const B_F = `precision highp float;` + COMMON + `
varying vec2 vAE; varying vec3 vN,vI; varying float vD;
void main(){
  vec2 gx=dFdx(vAE),gy=dFdy(vAE); vec3 roof=mix(lev(t1,vAE,5.,gx,gy).rgb,lev(t0,vAE,1.05,gx,gy).rgb,w(vAE,1.05)*uHas[0]);
  vec3 N=normalize(vN); float L=max(dot(N,normalize(SUN)),0.); vec3 c;
  if(vI.z>.5) c=roof*1.06;                                       // roof: the aerial photo itself
  else{                                                          // wall: plain facade, one line per floor
    float tall=smoothstep(7.,16.,vI.y); vec3 base=mix(roof*.75+.16,vec3(.80,.805,.81),tall);
    float f=fract(vI.x/3.7),aa=fwidth(vI.x/3.7); float win=smoothstep(.34-aa,.34+aa,f)*(1.-smoothstep(.86-aa,.86+aa,f));
    base*=1.-win*.2*tall*(1.-smoothstep(.12,.55,aa));
    c=base*(.56+.62*L)*mix(.72,1.,smoothstep(0.,9.,vI.x));
  }
  gl_FragColor=vec4(haze(c,vD),1.);
}`;

const T_V = `
varying vec2 vAE; varying vec3 vN; varying float vD,vH;
void main(){vec4 q=instanceMatrix*vec4(position,1.);vN=normalize(mat3(instanceMatrix)*normal);vH=position.y;
 vec3 o=instanceMatrix[3].xyz;vAE=vec2(o.x,-o.z);vec4 m=viewMatrix*q;vD=length(m.xyz);gl_Position=projectionMatrix*m;}`;
const T_F = `precision highp float;` + COMMON + `
varying vec2 vAE; varying vec3 vN; varying float vD,vH;
void main(){vec3 g=textureLod(t0,vAE/1.05*.5+.5,3.).rgb; float L=max(dot(normalize(vN),normalize(SUN)),0.);
 vec3 c=mix(vec3(.33,.385,.28),g*vec3(.86,.96,.78),.5)*(.62+.72*L)*(.9+.16*vH); gl_FragColor=vec4(haze(c,vD),1.);}`;

const LINE_V = `
attribute vec3 nxt; attribute vec2 st; uniform vec2 uRes; uniform float uW; varying float vT,vS;
void main(){vT=st.x;vS=st.y;vec4 a=projectionMatrix*viewMatrix*vec4(position,1.),b=projectionMatrix*viewMatrix*vec4(nxt,1.);
 vec2 d=normalize((b.xy/b.w-a.xy/a.w)*uRes+1e-6); a.xy+=vec2(-d.y,d.x)*st.y*uW/uRes*a.w; gl_Position=a;}`;
const LINE_F = `precision highp float; uniform float uT,uA; uniform vec3 uC; varying float vT,vS;
void main(){if(vT>uT)discard; float e=1.-smoothstep(.55,1.,abs(vS)); gl_FragColor=vec4(uC,1.)*e*uA;}`;

export async function createScene(canvas, { small, onReady, onChange }) {
  const gl = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
  gl.setClearColor(0, 0); gl.outputColorSpace = THREE.LinearSRGBColorSpace;
  const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(34, 1, .02, 400);
  const blank = new THREE.DataTexture(new Uint8Array([20, 34, 52, 255]), 1, 1); blank.needsUpdate = true;
  const U = { uSky: { value: new THREE.Color(1, 1, 1) }, uHaze: { value: 40 }, uNight: { value: 0 }, uHas: { value: new Array(8).fill(0) } };
  const names = ['t0', 't1', 't2', 't3', 't4', 't5', 'globe', 'night']; names.forEach(n => U[n] = { value: blank });
  const base = new URL('./map/', import.meta.url);
  const bin = async n => { const r = await fetch(new URL(n, base)); if (!r.ok) throw Error(n + ' ' + r.status); return r.arrayBuffer(); };
  const tex = i => new Promise((ok, no) => new THREE.TextureLoader().load(new URL(names[i] + '.webp', base).href, t => {
    t.colorSpace = THREE.NoColorSpace; t.anisotropy = Math.min(8, gl.capabilities.getMaxAnisotropy()); t.minFilter = THREE.LinearMipmapLinearFilter;
    if (i === 6) t.wrapS = THREE.RepeatWrapping;
    gl.initTexture(t); U[names[i]].value = t; U.uHas.value[i] = 1; onChange(); ok();
  }, undefined, no));

  const [hb, bb, tb] = await Promise.all([bin('height.bin'), bin('buildings.bin'), bin('trees.bin')]);
  const H = new Int16Array(hb);
  const ground = (x, y) => { // metres
    const q = Math.max(Math.hypot(x, y), R0), i = Math.min(Math.log(q / R0) / LR * (NR - 1), NR - 1.001), j = ((Math.atan2(x, y) / (2 * Math.PI) + 1) % 1) * NA;
    const a = Math.floor(i), b = Math.floor(j) % NA, c = (b + 1) % NA, u = i - a, v = j - Math.floor(j);
    return lerp(lerp(H[a * NA + b], H[a * NA + c], v), lerp(H[(a + 1) * NA + b], H[(a + 1) * NA + c], v), u);
  };
  const v3 = new THREE.Vector3();

  { // ground: rings that grow with distance
    const pos = new Float32Array((NR * (NA + 1) + 1) * 3), ae = new Float32Array((NR * (NA + 1) + 1) * 2), idx = [];
    for (let i = 0, n = 0; i < NR; i++) { const r = R0 * Math.exp(LR * i / (NR - 1));
      for (let j = 0; j <= NA; j++, n++) { const t = j / NA * 2 * Math.PI, x = r * Math.sin(t), y = r * Math.cos(t);
        place(x, y, H[i * NA + j % NA] / 1000 * EX, v3).toArray(pos, n * 3); ae[n * 2] = x; ae[n * 2 + 1] = y;
        if (i && j) { const a = n - NA - 2, b = a + 1; idx.push(a, n - 1, b, b, n - 1, n); } } }
    const c = NR * (NA + 1); place(0, 0, ground(0, 0) / 1000 * EX, v3).toArray(pos, c * 3);
    for (let j = 0; j < NA; j++) idx.push(c, j, j + 1);
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('ae', new THREE.BufferAttribute(ae, 2)); g.setIndex(idx);
    const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: U, vertexShader: GROUND_V, fragmentShader: GROUND_F, side: THREE.DoubleSide })); m.frustumCulled = false; scene.add(m);
  }
  const city = new THREE.Group(); scene.add(city);
  { // buildings: outlines from OpenStreetMap, lifted to their height
    const d = new DataView(bb), P = [], N = [], A = [], I = [], X = []; let o = 4, n = 0;
    const push = (x, y, h, nx, ny, nz, hm, H, top) => { place(x, y, h, v3); P.push(v3.x, v3.y, v3.z); N.push(nx, ny, nz); A.push(x, y); I.push(hm, H, top); return n++; };
    for (let k = d.getUint32(0, true); k--;) {
      const c = d.getUint16(o, true), hm = d.getUint16(o + 2, true) / 10, p = []; o += 6; let cx = 0, cy = 0;
      for (let i = 0; i < c; i++, o += 4) { const q = new THREE.Vector2(d.getInt16(o, true) / 1e4, d.getInt16(o + 2, true) / 1e4); p.push(q); cx += q.x / c; cy += q.y / c; }
      const g = ground(cx, cy) / 1000 * EX, z0 = g - .004, z1 = g + hm / 1000;
      for (let i = 0; i < c; i++) { const a = p[i], b = p[(i + 1) % c], l = Math.hypot(b.x - a.x, b.y - a.y) || 1, nx = (b.y - a.y) / l, nz = (b.x - a.x) / l;
        const q = push(a.x, a.y, z0, nx, 0, nz, 0, hm, 0); push(b.x, b.y, z0, nx, 0, nz, 0, hm, 0); push(b.x, b.y, z1, nx, 0, nz, hm, hm, 0); push(a.x, a.y, z1, nx, 0, nz, hm, hm, 0);
        X.push(q, q + 1, q + 2, q, q + 2, q + 3); }
      const s = n; p.forEach(q => push(q.x, q.y, z1, 0, 1, 0, hm, hm, 1));
      THREE.ShapeUtils.triangulateShape(p, []).forEach(f => X.push(s + f[0], s + f[1], s + f[2]));
    }
    const g = new THREE.BufferGeometry(); [['position', P, 3], ['normal', N, 3], ['ae', A, 2], ['info', I, 3]].forEach(([k, a, s]) => g.setAttribute(k, new THREE.Float32BufferAttribute(a, s))); g.setIndex(X);
    city.add(new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: U, vertexShader: B_V, fragmentShader: B_F, side: THREE.DoubleSide })));
  }
  { // trees: placed where the aerial photo is green
    const d = new Int16Array(tb), all = d.length / 3, n = small ? Math.min(4500, all) : all, g = new THREE.IcosahedronGeometry(1, 1), m4 = new THREE.Matrix4();
    const m = new THREE.InstancedMesh(g, new THREE.ShaderMaterial({ uniforms: U, vertexShader: T_V, fragmentShader: T_F }), n);
    { const q = g.attributes.position; for (let i = 0; i < q.count; i++) { v3.fromBufferAttribute(q, i); v3.multiplyScalar(.82 + .3 * Math.abs(Math.sin(v3.x * 5.1 + v3.y * 3.7) * Math.cos(v3.z * 4.3 - v3.y * 2.9))); q.setXYZ(i, v3.x, v3.y, v3.z); } }
    const rot = new THREE.Matrix4();
    for (let i = 0; i < n; i++) { const x = d[i * 3] / 1e4, y = d[i * 3 + 1] / 1e4, r = d[i * 3 + 2] / 1e5; place(x, y, ground(x, y) / 1000 * EX + r * .95, v3); rot.makeRotationY(i * 2.4); m4.makeScale(r, r * (.95 + (i % 7) * .06), r * (.8 + (i % 5) * .08)).premultiply(rot).setPosition(v3); m.setMatrixAt(i, m4); }
    m.frustumCulled = false; city.add(m);
  }
  const lines = {};
  function line(name, to, rise, width) { // great-circle line from campus, raised in the middle
    const M = 160, P = [], Q = [], S = [], X = [], at = t => place(to[0] * t, to[1] * t, rise * Math.sin(Math.PI * t) + (ground(to[0] * t, to[1] * t) / 1000 * EX) * 1, new THREE.Vector3());
    for (let i = 0; i <= M; i++) { const a = at(i / M), b = i < M ? at((i + 1) / M) : a.clone().multiplyScalar(2).sub(at((i - 1) / M));
      for (const s of [-1, 1]) { P.push(a.x, a.y, a.z); Q.push(b.x, b.y, b.z); S.push(i / M, s); } if (i < M) { const k = i * 2; X.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('nxt', new THREE.Float32BufferAttribute(Q, 3)); g.setAttribute('st', new THREE.Float32BufferAttribute(S, 2)); g.setIndex(X);
    const u = { uRes: { value: new THREE.Vector2(1, 1) }, uW: { value: width }, uT: { value: 0 }, uA: { value: 1 }, uC: { value: new THREE.Color(1, 1, 1) } };
    const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: u, vertexShader: LINE_V, fragmentShader: LINE_F, transparent: true, premultipliedAlpha: true, depthTest: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor }));
    m.frustumCulled = false; m.renderOrder = 5; scene.add(m); lines[name] = { m, u };
  }
  line('dc', DC, 330, 3); line('stanford', STANFORD, 1.6, 3);

  // --- camera -------------------------------------------------------------
  const T = new THREE.Vector3(), E = new THREE.Vector3(), Nn = new THREE.Vector3(), Up = new THREE.Vector3(), F = new THREE.Vector3(), C = new THREE.Vector3(0, -RE, 0), look = new THREE.Vector3();
  let W = 1, Hh = 1;
  function size(w, h, dpr) { W = w; Hh = h; gl.setPixelRatio(dpr); gl.setSize(w, h, false); cam.aspect = w / h; for (const k in lines) lines[k].u.uRes.value.set(w, h); }
  function view(k) { // k: x,y target · d distance · p tilt from straight down · b bearing · sx,sy screen shift · haze · night · sky
    const g = Math.hypot(k.x, k.y) < 200 ? ground(k.x, k.y) / 1000 * EX : 0, e = .001 * Math.max(1, k.d * .01);
    place(k.x, k.y, g, T); Up.copy(T).sub(C).normalize();
    place(k.x, k.y + e, g, Nn).sub(T).normalize(); E.crossVectors(Nn, Up).normalize(); Nn.crossVectors(Up, E);
    const p = k.p * Math.PI / 180, b = k.b * Math.PI / 180; F.copy(Nn).multiplyScalar(Math.cos(b)).addScaledVector(E, Math.sin(b));
    cam.position.copy(T).addScaledVector(Up, k.d * Math.cos(p)).addScaledVector(F, -k.d * Math.sin(p));
    cam.up.copy(Up).multiplyScalar(Math.sin(p)).addScaledVector(F, Math.cos(p)); cam.lookAt(look.copy(T));
    const alt = cam.position.distanceTo(C) - RE; cam.near = Math.max(.02, alt * .12); cam.far = Math.sqrt(alt * alt + 2 * RE * alt) * 1.6 + 60 + alt * .5;
    cam.fov = 34; cam.setViewOffset(W, Hh, -k.sx * W, -k.sy * Hh, W, Hh); cam.updateProjectionMatrix(); cam.updateMatrixWorld();
    city.visible = k.d < 60; U.uHaze.value = k.haze; U.uNight.value = k.night; U.uSky.value.setRGB(k.sky[0] / 255, k.sky[1] / 255, k.sky[2] / 255);
  }
  const v = new THREE.Vector3();
  function project(x, y, h = 0) { place(x, y, (Math.hypot(x, y) < 200 ? ground(x, y) / 1000 * EX : 0) + h, v).project(cam); return [(v.x + 1) / 2 * W, (1 - v.y) / 2 * Hh, v.z < 1]; }
  function draw(line) { for (const k in lines) { const l = lines[k], s = line[k] || [0, 0]; l.u.uT.value = s[0]; l.u.uA.value = s[1]; l.m.visible = s[0] > 0 && s[1] > 0; } gl.render(scene, cam); }

  Promise.all([tex(0), tex(1), tex(2)]).then(() => { onReady(); return Promise.all([tex(3), tex(4), tex(5)]); }).then(() => Promise.all([tex(6), tex(7)])).catch(e => { console.warn('map', e); onReady(); });
  return { size, view, project, draw };
}
