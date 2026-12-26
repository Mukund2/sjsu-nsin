// One set of dots draws the whole page. In the dark they are light; on paper they are ink, like a printed halftone.
// Each scene is a texture layer (x, y, z, weight) with its own moving camera. The shader flies every dot from scene A to scene B.
const HEAD = `#version 300 es
precision highp float; precision highp sampler2DArray;
uniform float uAsp,uWipe,uDown; uniform vec2 uRes,uMode; uniform vec3 uBgA,uBgB;
// the page turns over along the outline of the club mark: a peak that climbs (or drops) through the screen
float turned(vec2 f){vec2 q=f/uRes.y; float x=abs(q.x-.5*uAsp),y=uDown>.5?1.-q.y:q.y,top=1.+.652*uAsp+.03; return smoothstep(-.0012,.0012,uWipe*top-.015-x*1.303-y);}`;
const VS = HEAD + `
uniform sampler2DArray uS; uniform int uA,uB,uW,uRand,uKA,uKB; uniform float uM,uT,uPx,uF,uTurb,uBurst,uSweep,uIn,uFade; uniform vec2 uDir; uniform mat4 uVA,uVB; uniform vec4 uPA,uPB; uniform vec3 uPtr; uniform float uShear,uJit; uniform vec2 uCalm; uniform float uType; uniform vec4 uQA[3],uQB[3];
float room(vec2 n,vec4 q){vec2 d=max(abs(n-q.xy)-q.zw,0.)*vec2(uAsp,1.); return q.z>0.?mix(.0,1.,smoothstep(.02,.26,length(d))):1.;} // dots step back where small text sits
flat out vec4 vC; flat out float vBig,vRot,vRed,vInk;
vec3 flow(vec3 p){return vec3(sin(p.y*2.1+p.z*1.3+uT*.21)+.6*sin(p.z*4.3-p.y*3.1),sin(p.z*1.9+p.x*1.7-uT*.17)+.6*sin(p.x*4.7+p.z*2.7),sin(p.x*2.3+p.y*1.1+uT*.19)+.6*sin(p.y*4.1-p.x*3.7));}
void main(){
  int id=gl_VertexID; ivec2 q=ivec2(id%uW,id/uW); vec4 r=texelFetch(uS,ivec3(q,uRand),0),a=texelFetch(uS,ivec3(q,uA),0),b=texelFetch(uS,ivec3(q,uB),0);
  bool sa=id<uKA,sb=id<uKB; vec3 pa=sa?a.xyz:(uVA*vec4(a.xyz,1.)).xyz,pb=sb?b.xyz:(uVB*vec4(b.xyz,1.)).xyz;
  vec2 n=pa.xy*uF/max(-pa.z,.4)/vec2(uAsp,1.); float d=mix(r.x,clamp(.5+.42*dot(clamp(n,-1.2,1.2),uDir)+(r.x-.5)*uJit,0.,1.),uSweep);
  float t=clamp(uM*1.7-d*.7,0.,1.); t=t*t*t*(t*(t*6.-15.)+10.); float air=sin(3.14159*t);
  vec3 p=mix(pa,pb,t); p+=flow(p*.8+r.xyz*1.3)*(.18+.5*r.y)*air*uTurb; p.x+=air*uShear*(fract(sin(floor(pa.y*9.)*91.7)*4375.5)-.5)*2.4; p.z+=air*uBurst*r.y*r.y*3.6; p+=(r.xyz-.5)*vec3(7.,5.,7.)*uIn*uIn+flow(p*.5+r.zxy)*uIn;
  float still=mix(sa?0.:1.,sb?0.:1.,t); p+=flow(p*1.7+r.yzx*9.)*.0022*still*step(uMode.x+uMode.y,.5);
  float z=max(-p.z,.001); vec2 e=p.xy*uF/z-uPtr.xy*vec2(uAsp,1.); float g=exp(-dot(e,e)*26.)*uPtr.z; p.xy+=normalize(e+1e-5)*g*.085*z/uF; p.z+=g*.12*(r.y-.2); z=max(-p.z,.001);
  gl_Position=vec4(p.x*uF/uAsp,p.y*uF,0.,z); if(p.z>-.12)gl_Position=vec4(2.,2.,2.,1.);
  float w=mix(a.w,b.w,t); vec2 c=gl_Position.xy/gl_Position.w; float ra=1.,rb=1.; for(int i=0;i<3;i++){ra*=room(c,uQA[i]);rb*=room(c,uQB[i]);} float quiet=min(mix(1.,ra,uCalm.x),mix(1.,rb,uCalm.y)); vec4 P=mix(sa?vec4(.0055,0.,0.,uPA.w):uPA,sb?vec4(.0055,0.,0.,uPB.w):uPB,t);
  float s=uPx*uF/z*P.x*mix(.7+.6*r.z,sqrt(clamp(w,0.,1.)),P.y)*(1.+air*1.1*(1.-P.y)), m=clamp(s,1.15,64.); vBig=smoothstep(9.,13.,m)*(1.-step(.5,P.y)*step(air,.02)); vRot=(r.w-.5)*1.4;
  float k=min(1.,s*s/(m*m))*uFade*quiet; if(id<uKA&&uA==0)k*=mix(uType,1.,t); float light=clamp(w,0.,2.)*exp(-z*P.z)*k*mix(1.,.45,vBig)*(.8+.2*sin(uT*(1.+r.z*2.)+r.x*40.)); float ink=mix(clamp(w*1.4,0.,1.),step(.012,w),P.y)*k*mix(1.,.8,vBig);
  vRed=step(.991,r.w)*step(P.y,.5); vC=vec4(mix(vec3(.90,.93,1.),vec3(1.),clamp(w,0.,1.)),light); vC.rgb=mix(vC.rgb,vec3(1.,.16,.28)*1.7,vRed); gl_PointSize=m; vC.a=light; vInk=ink;
}`;
const FS = HEAD + `
flat in vec4 vC; flat in float vBig,vRot,vRed,vInk; out vec4 o;
void main(){
  vec2 p=gl_PointCoord*2.-1.; float a=1.-smoothstep(.62,1.,length(p));
  if(vBig>0.){ // close to the lens a dot turns out to be the club mark
    vec2 q=mat2(cos(vRot),sin(vRot),-sin(vRot),cos(vRot))*p*1.25; float x=abs(q.x),y=-q.y,lo=x>.75?mix(-.76,-.65,(x-.75)/.25):x>.38?mix(-.54,-.76,(x-.38)/.37):mix(-.69,-.54,x/.38);
    float m=smoothstep(0.,.07,.92-x*1.57-y)*smoothstep(0.,.07,y-lo)*smoothstep(.02,.06,x); a=mix(a,m,vBig); }
  float side=mix(uMode.x,uMode.y,turned(gl_FragCoord.xy)); vec3 inkc=mix(vec3(.043,.043,.047),vec3(.70,.10,.26),vRed);
  o=mix(vec4(vC.rgb*vC.a*a,0.),vec4(inkc,1.)*vInk*a,side); if(o.r+o.g+o.b+o.a<.002)discard;
}`;
const BV = `#version 300 es
void main(){gl_Position=vec4(vec2(gl_VertexID&1,gl_VertexID>>1)*4.-1.,0.,1.);}`;
const BF = HEAD + `
out vec4 o; void main(){vec2 v=gl_FragCoord.xy/uRes-.5; float s=turned(gl_FragCoord.xy); vec3 c=mix(uBgA,uBgB,s); float m=mix(uMode.x,uMode.y,s);
 c*=mix(1.18-dot(v,v)*1.15,1.,m); float n=fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453); o=vec4(c+(n-.5)/220.,1.);}`;

export function createDots(canvas, N, layers) {
  const gl = canvas.getContext('webgl2', { antialias: false, alpha: false, powerPreference: 'high-performance' }); if (!gl) throw Error('WebGL2 is not available');
  const prog = (v, f) => { const p = gl.createProgram(); for (const [t, s] of [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]]) { const h = gl.createShader(t); gl.shaderSource(h, s); gl.compileShader(h); if (!gl.getShaderParameter(h, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(h)); gl.attachShader(p, h); }
    gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(p)); const u = {}; for (let i = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i--;) { const n = gl.getActiveUniform(p, i).name; u[n] = gl.getUniformLocation(p, n); } return { p, u }; };
  const P = prog(VS, FS), B = prog(BV, BF), W = 400, H = N / W, F = 1 / Math.tan(17 * Math.PI / 180);
  gl.bindVertexArray(gl.createVertexArray()); gl.bindTexture(gl.TEXTURE_2D_ARRAY, gl.createTexture()); gl.texStorage3D(gl.TEXTURE_2D_ARRAY, 1, gl.RGBA32F, W, H, layers + 1);
  for (const k of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D_ARRAY, k, gl.NEAREST);
  let w = 1, h = 1;
  return {
    F, layer(i, data) { gl.texSubImage3D(gl.TEXTURE_2D_ARRAY, 0, 0, 0, i, W, H, 1, gl.RGBA, gl.FLOAT, data); },
    size(cw, ch, dpr) { w = canvas.width = Math.round(cw * dpr); h = canvas.height = Math.round(ch * dpr); gl.viewport(0, 0, w, h); },
    draw(s) { // s: a, b scenes {i, k, view, par, mode, bg}; m progress; tr transition
      const common = u => { gl.uniform1f(u.uAsp, w / h); gl.uniform2f(u.uRes, w, h); gl.uniform1f(u.uWipe, s.wipe); gl.uniform1f(u.uDown, s.down); gl.uniform2f(u.uMode, s.a.mode, s.b.mode); };
      gl.disable(gl.BLEND); gl.useProgram(B.p); common(B.u); gl.uniform3fv(B.u.uBgA, s.a.bg); gl.uniform3fv(B.u.uBgB, s.b.bg); gl.drawArrays(gl.TRIANGLES, 0, 3);
      gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.useProgram(P.p); const u = P.u; common(u);
      gl.uniform1i(u.uS, 0); gl.uniform1i(u.uA, s.a.i); gl.uniform1i(u.uB, s.b.i); gl.uniform1i(u.uW, W); gl.uniform1i(u.uRand, layers); gl.uniform1i(u.uKA, s.a.k); gl.uniform1i(u.uKB, s.b.k);
      gl.uniformMatrix4fv(u.uVA, false, s.a.view); gl.uniformMatrix4fv(u.uVB, false, s.b.view); gl.uniform4fv(u.uPA, s.a.par); gl.uniform4fv(u.uPB, s.b.par); gl.uniform3fv(u.uPtr, s.ptr); gl.uniform2fv(u.uDir, s.dir);
      gl.uniform1f(u.uM, s.m); gl.uniform1f(u.uT, s.t); gl.uniform1f(u.uPx, h / 2); gl.uniform1f(u.uF, F); gl.uniform1f(u.uTurb, s.turb); gl.uniform1f(u.uBurst, s.burst); gl.uniform1f(u.uSweep, s.sweep); gl.uniform1f(u.uIn, s.intro); gl.uniform1f(u.uFade, s.fade); gl.uniform1f(u.uShear, s.shear); gl.uniform1f(u.uJit, s.jit); gl.uniform2fv(u.uCalm, s.calm); gl.uniform1f(u.uType, s.type); gl.uniform4fv(u['uQA[0]'], s.a.q); gl.uniform4fv(u['uQB[0]'], s.b.q);
      gl.drawArrays(gl.POINTS, 0, N);
    },
  };
}
