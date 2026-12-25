// The dots: one draw call. Every shape sits in a layer of a texture, and the vertex shader moves each dot from layer A to layer B.
const VS = `#version 300 es
precision highp float; precision highp sampler2DArray;
uniform sampler2DArray uS; uniform int uA,uB,uW,uRand; uniform float uM,uT,uPx,uF,uAsp,uGain,uTurb; uniform mat3 uRA,uRB; uniform vec4 uOA,uOB; uniform vec3 uPtr; uniform vec2 uBall;
out vec3 vC; out float vK;
vec3 flow(vec3 p){return vec3(sin(p.y*2.1+p.z*1.3+uT*.21)+.6*sin(p.z*4.3-p.y*3.1),sin(p.z*1.9+p.x*1.7-uT*.17)+.6*sin(p.x*4.7+p.z*2.7),sin(p.x*2.3+p.y*1.1+uT*.19)+.6*sin(p.y*4.1-p.x*3.7));}
void main(){
  ivec2 q=ivec2(gl_VertexID%uW,gl_VertexID/uW); vec4 r=texelFetch(uS,ivec3(q,uRand),0),a=texelFetch(uS,ivec3(q,uA),0),b=texelFetch(uS,ivec3(q,uB),0);
  vec3 pa=uRA*a.xyz*uOA.w+uOA.xyz,pb=uRB*b.xyz*uOB.w+uOB.xyz;
  float t=clamp(uM*1.55-r.x*.55,0.,1.); t=t*t*t*(t*(t*6.-15.)+10.); float air=sin(3.14159*t);
  vec3 p=mix(pa,pb,t); vec3 c=mix(uOA.xyz,uOB.xyz,t);
  p+=(flow(p*1.1+r.xyz*1.6)*(.16+.3*r.y)+(p-c)*.22*r.z)*air*uTurb;
  float w=mix(abs(a.w),abs(b.w),t),dust=mix(step(a.w,0.),step(b.w,0.),t); p+=flow(p*2.+r.yzx*9.)*mix(.004,.018,dust)*uTurb;
  vec2 d=p.xy-uPtr.xy; float g=exp(-dot(d,d)*16.)*uPtr.z; p+=vec3(normalize(d+1e-5)*g*.13,g*.22*(r.y-.3));
  vec2 face=smoothstep(-.12,.2,vec2((pa.z-uOA.z)/uOA.w,(pb.z-uOB.z)/uOB.w)); w*=mix(mix(1.,face.x,uBall.x),mix(1.,face.y,uBall.y),t); // the far side of the globe is dark
  float z=4.6-p.z,s=uF/z; gl_Position=vec4(p.x*s/uAsp,p.y*s,0.,1.); if(z<.4||(r.y>.965&&z<3.))gl_Position=vec4(2.,2.,2.,1.);
  float haze=step(.965,r.y),blur=abs(z-4.4)*.22; // a few big faint dots make the glow
  float size=uPx*s*mix(.0042+.0052*r.z*r.z+.0016*dust+blur*.0022,.075,haze); vK=haze;
  float k=w*mix(1.,.8,air)*(.72+.28*sin(uT*(1.+r.z*2.)+r.x*40.)); k*=mix(1./(1.+blur*1.1),.05,haze);
  float m=max(size,1.25); k*=size*size/(m*m); gl_PointSize=m;
  vec3 col=mix(vec3(.74,.80,1.),vec3(.97,.98,1.),clamp(w,0.,1.)); col=mix(col,vec3(1.,.13,.25)*2.2,step(.985,r.w)*(1.-haze));
  vC=col*k*uGain;
}`;
const FS = `#version 300 es
precision highp float; in vec3 vC; in float vK; out vec4 o;
void main(){vec2 p=gl_PointCoord*2.-1.; float d=dot(p,p); if(d>1.)discard; float a=mix(1.-smoothstep(.25,1.,d),(1.-d)*(1.-d),vK); o=vec4(vC*a,1.);}`;
const BV = `#version 300 es
out vec2 v; void main(){v=vec2(gl_VertexID&1,gl_VertexID>>1)*2.; gl_Position=vec4(v*2.-1.,0.,1.);}`;
const BF = `#version 300 es
precision highp float; in vec2 v; out vec4 o; uniform vec2 uC; uniform float uAsp;
void main(){vec2 d=(v-uC)*vec2(uAsp,1.); float g=exp(-dot(d,d)*2.1); vec3 c=mix(vec3(.018,.032,.075),vec3(.072,.125,.25),g);
 float n=fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453); o=vec4(c+(n-.5)/200.,1.);}`;

export function createDots(canvas, N, layers, ball) {
  const gl = canvas.getContext('webgl2', { antialias: false, alpha: false, powerPreference: 'high-performance' }); if (!gl) throw Error('WebGL2 is not available');
  const prog = (v, f) => { const p = gl.createProgram(); for (const [t, s] of [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]]) { const h = gl.createShader(t); gl.shaderSource(h, s); gl.compileShader(h); if (!gl.getShaderParameter(h, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(h)); gl.attachShader(p, h); }
    gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(p)); const u = {}; for (let i = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i--;) { const n = gl.getActiveUniform(p, i).name; u[n] = gl.getUniformLocation(p, n); } return { p, u }; };
  const P = prog(VS, FS), B = prog(BV, BF), W = 400, H = N / W;
  gl.bindVertexArray(gl.createVertexArray()); gl.bindTexture(gl.TEXTURE_2D_ARRAY, gl.createTexture()); gl.texStorage3D(gl.TEXTURE_2D_ARRAY, 1, gl.RGBA32F, W, H, layers + 1);
  for (const k of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D_ARRAY, k, gl.NEAREST);
  let w = 1, h = 1; const F = 1 / Math.tan(17 * Math.PI / 180);
  return {
    layer(i, data) { gl.texSubImage3D(gl.TEXTURE_2D_ARRAY, 0, 0, 0, i, W, H, 1, gl.RGBA, gl.FLOAT, data); },
    size(cw, ch, dpr) { w = canvas.width = Math.round(cw * dpr); h = canvas.height = Math.round(ch * dpr); gl.viewport(0, 0, w, h); },
    // half the visible height is 1 unit at z = 0 when divided by this
    unit: 4.6 / F,
    draw({ a, b, m, t, ra, rb, oa, ob, ptr, gain, turb }) {
      gl.disable(gl.BLEND); gl.useProgram(B.p); const c = [0, 1].map(i => .5 + (oa[i] + (ob[i] - oa[i]) * m) * F / 4.6 / 2 / (i ? 1 : w / h)); gl.uniform2f(B.u.uC, c[0], c[1]); gl.uniform1f(B.u.uAsp, w / h); gl.drawArrays(gl.TRIANGLES, 0, 3);
      gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); gl.useProgram(P.p); const u = P.u;
      gl.uniform1i(u.uS, 0); gl.uniform1i(u.uA, a); gl.uniform1i(u.uB, b); gl.uniform1i(u.uW, W); gl.uniform1i(u.uRand, layers); gl.uniform1f(u.uM, m); gl.uniform1f(u.uT, t); gl.uniform1f(u.uPx, h / 2); gl.uniform1f(u.uF, F); gl.uniform1f(u.uAsp, w / h); gl.uniform1f(u.uGain, gain); gl.uniform1f(u.uTurb, turb); gl.uniform2f(u.uBall, a === ball, b === ball);
      gl.uniformMatrix3fv(u.uRA, false, ra); gl.uniformMatrix3fv(u.uRB, false, rb); gl.uniform4fv(u.uOA, oa); gl.uniform4fv(u.uOB, ob); gl.uniform3fv(u.uPtr, ptr); gl.drawArrays(gl.POINTS, 0, N);
    },
  };
}
