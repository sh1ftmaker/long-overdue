// A tiny PlayStation-flavoured renderer: low resolution, vertices snapped to
// whole pixels, affine texture mapping, per-vertex lighting, 15-bit colour
// with ordered dithering. No libraries.
export let gl;
let prog, U = {}, skyProg, SU = {}, quadBuf;
const texs = {};

export const hex = h => [1, 3, 5].map(i => parseInt(h.substr(i, 2), 16) / 255);
export const lerp = (a, b, t) => a + (b - a) * t;
export const mix3 = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
export const clamp = (x, a, b) => x < a ? a : x > b ? b : x;
export const ease = t => t * t * (3 - 2 * t);
export function rng(s) { return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; }

// ---------- matrices (column major) ----------
export const ident = () => new Float32Array([1,0,0,0, 0,1,0,0, 0,0,1,0, 0,0,0,1]);
export function mul(a, b) {
  const o = new Float32Array(16);
  for (let c = 0; c < 16; c += 4) for (let r = 0; r < 4; r++)
    o[c + r] = a[r] * b[c] + a[4 + r] * b[c + 1] + a[8 + r] * b[c + 2] + a[12 + r] * b[c + 3];
  return o;
}
export function trs(x, y, z, rx = 0, ry = 0, rz = 0, sx = 1, sy = sx, sz = sx) {
  const cx = Math.cos(rx), Sx = Math.sin(rx), cy = Math.cos(ry), Sy = Math.sin(ry), cz = Math.cos(rz), Sz = Math.sin(rz);
  return new Float32Array([
    (cy * cz + Sy * Sx * Sz) * sx, cx * Sz * sx, (-Sy * cz + cy * Sx * Sz) * sx, 0,
    (-cy * Sz + Sy * Sx * cz) * sy, cx * cz * sy, (Sy * Sz + cy * Sx * cz) * sy, 0,
    Sy * cx * sz, -Sx * sz, cy * cx * sz, 0, x, y, z, 1]);
}
export const xf = (m, p) => [m[0]*p[0]+m[4]*p[1]+m[8]*p[2]+m[12], m[1]*p[0]+m[5]*p[1]+m[9]*p[2]+m[13], m[2]*p[0]+m[6]*p[1]+m[10]*p[2]+m[14], m[3]*p[0]+m[7]*p[1]+m[11]*p[2]+m[15]];
const xd = (m, p) => [m[0]*p[0]+m[4]*p[1]+m[8]*p[2], m[1]*p[0]+m[5]*p[1]+m[9]*p[2], m[2]*p[0]+m[6]*p[1]+m[10]*p[2]];
const sub = (a, b) => [a[0]-b[0], a[1]-b[1], a[2]-b[2]];
const cross = (a, b) => [a[1]*b[2]-a[2]*b[1], a[2]*b[0]-a[0]*b[2], a[0]*b[1]-a[1]*b[0]];
const norm = a => { const l = Math.hypot(...a) || 1; return [a[0]/l, a[1]/l, a[2]/l]; };

// ---------- shaders ----------
const DITHER = `
float bayer(vec2 p){p=mod(floor(p),4.);vec2 a=mod(p,2.),b=floor(p/2.);
 float x=mod(a.x+a.y,2.)*2.+a.y, y=mod(b.x+b.y,2.)*2.+b.y; return (x*4.+y)/16.;}
vec3 psx(vec3 c){return floor(clamp(c,0.,1.)*31.+bayer(gl_FragCoord.xy)*.94+.03)/31.;}`;
const VS = `
attribute vec3 aP,aN;attribute vec2 aU;attribute vec4 aC;
uniform mat4 uVP,uM;uniform vec2 uRes,uUV,uFR;uniform vec3 uAmb,uLD,uLC,uPC[4];uniform vec4 uPL[4];uniform float uEm;
varying vec3 vC,vT;varying float vF;
void main(){vec4 w=uM*vec4(aP,1.);vec3 n=normalize(mat3(uM[0].xyz,uM[1].xyz,uM[2].xyz)*aN);
 vec3 l=uAmb+uLC*max(dot(n,uLD),0.);
 for(int i=0;i<4;i++){vec3 d=uPL[i].xyz-w.xyz;float q=length(d)+.001;float a=max(0.,1.-q/uPL[i].w);l+=uPC[i]*a*a*(.35+.65*max(dot(n,d/q),0.));}
 vC=aC.rgb*mix(l,vec3(1.),max(aC.a,uEm));
 vec4 p=uVP*w; if(p.w>.05){vec2 g=uRes*.5;p.xy=floor(p.xy/p.w*g+.5)/g*p.w;}
 float k=max(p.w,.05);vT=vec3((aU+uUV)*k,k);vF=clamp((p.w-uFR.x)/(uFR.y-uFR.x),0.,1.);gl_Position=p;}`;
const FS = `precision highp float;
varying vec3 vC,vT;varying float vF;uniform sampler2D uT;uniform vec3 uFog;uniform vec4 uTint;${DITHER}
void main(){vec4 t=texture2D(uT,vT.xy/vT.z);if(t.a<.5)discard;
 gl_FragColor=vec4(psx(mix(t.rgb*vC*uTint.rgb,uFog,vF)),uTint.a);}`;
const SVS = `attribute vec2 aP;varying vec2 v;void main(){v=aP;gl_Position=vec4(aP,.9999,1.);}`;
const SFS = `precision highp float;varying vec2 v;uniform vec3 uR,uU,uF,uTop,uHor,uSun;uniform vec2 uTan;uniform vec4 uSD;${DITHER}
void main(){vec3 d=normalize(uF+uR*v.x*uTan.x+uU*v.y*uTan.y);float h=clamp(d.y*1.7+.06,0.,1.);
 vec3 c=mix(uHor,uTop,pow(h,.6));float s=max(dot(d,normalize(uSD.xyz)),0.);c+=uSun*(pow(s,6.)*.7+pow(s,90.))*uSD.w;gl_FragColor=vec4(psx(c),1.);}`;
function mk(vs, fs, u) {
  const p = gl.createProgram();
  for (const [t, s] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]]) {
    const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o);
    if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(o));
    gl.attachShader(p, o);
  }
  ['aP', 'aN', 'aU', 'aC'].forEach((n, i) => gl.bindAttribLocation(p, i, n));
  gl.linkProgram(p);
  if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(p));
  const n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS);
  for (let i = 0; i < n; i++) { const a = gl.getActiveUniform(p, i).name; u[a.replace('[0]', '')] = gl.getUniformLocation(p, a); }
  return p;
}
export function initGL(cv) {
  gl = cv.getContext('webgl', { antialias: false, alpha: false, preserveDrawingBuffer: false });
  if (!gl) throw Error('This game needs WebGL, and this browser would not hand any over.');
  prog = mk(VS, FS, U); skyProg = mk(SVS, SFS, SU);
  quadBuf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, quadBuf);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1,-1,3,-1,-1,3]), gl.STATIC_DRAW);
  gl.enable(gl.DEPTH_TEST); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
}
export function addTex(name, cv) {
  const t = texs[name] || (texs[name] = gl.createTexture());
  gl.bindTexture(gl.TEXTURE_2D, t); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, cv);
  for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.NEAREST], [gl.TEXTURE_MAG_FILTER, gl.NEAREST], [gl.TEXTURE_WRAP_S, gl.REPEAT], [gl.TEXTURE_WRAP_T, gl.REPEAT]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
}

// ---------- frame ----------
export const view = { w: 320, h: 240, vp: ident(), r: [1,0,0], u: [0,1,0], f: [0,0,-1], yaw: 0 };
let curFog;
export function beginFrame(cam, env) {
  const { w, h } = view, asp = w / h;
  // Narrow screens keep a sensible horizontal field of view instead of a slit.
  let tv = Math.tan(cam.f / 2), th = tv * asp; const minH = tv * 1.02;
  if (th < minH) { th = minH; tv = th / asp; }
  const f = norm(sub(cam.l, cam.p)), r = norm(cross(f, [0, 1, 0])), roll = cam.roll || 0;
  let u = cross(r, f), rr = r;
  if (roll) { const c = Math.cos(roll), s = Math.sin(roll); rr = r.map((v, i) => v * c + u[i] * s); u = u.map((v, i) => v * c - r[i] * s); }
  const n = .15, fr = 260, e = cam.p, d = (a, b) => a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
  const V = new Float32Array([rr[0],u[0],-f[0],0, rr[1],u[1],-f[1],0, rr[2],u[2],-f[2],0, -d(rr,e),-d(u,e),d(f,e),1]);
  const P = new Float32Array([1/th,0,0,0, 0,1/tv,0,0, 0,0,(fr+n)/(n-fr),-1, 0,0,2*fr*n/(n-fr),0]);
  Object.assign(view, { vp: mul(P, V), r: rr, u, f, yaw: Math.atan2(-f[0], -f[2]), pos: e, th, tv });
  gl.viewport(0, 0, w, h); gl.disable(gl.BLEND); gl.depthMask(true);
  gl.clearColor(...env.fog, 1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
  if (env.top) {
    gl.useProgram(skyProg); gl.disable(gl.DEPTH_TEST);
    gl.bindBuffer(gl.ARRAY_BUFFER, quadBuf); gl.enableVertexAttribArray(0); for (let i = 1; i < 4; i++) gl.disableVertexAttribArray(i);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    gl.uniform3fv(SU.uR, rr); gl.uniform3fv(SU.uU, u); gl.uniform3fv(SU.uF, f); gl.uniform2f(SU.uTan, th, tv);
    gl.uniform3fv(SU.uTop, env.top); gl.uniform3fv(SU.uHor, env.fog); gl.uniform3fv(SU.uSun, env.sunc || [0,0,0]);
    gl.uniform4fv(SU.uSD, [...(env.sund || [0, .1, -1]), env.sun || 0]);
    gl.drawArrays(gl.TRIANGLES, 0, 3); gl.enable(gl.DEPTH_TEST);
  }
  gl.useProgram(prog); for (let i = 0; i < 4; i++) gl.enableVertexAttribArray(i);
  gl.uniformMatrix4fv(U.uVP, false, view.vp); gl.uniform2f(U.uRes, w, h);
  gl.uniform3fv(U.uAmb, env.amb); gl.uniform3fv(U.uLD, norm(env.ld)); gl.uniform3fv(U.uLC, env.lc);
  gl.uniform3fv(U.uFog, env.fog); curFog = [env.fn, env.ff];
  // Four nearest lights, like any respectable 1997 budget.
  const L = (env.lights || []).map(l => ({ l, d: Math.hypot(l.p[0]-cam.l[0], l.p[1]-cam.l[1], l.p[2]-cam.l[2]) - l.r })).sort((a, b) => a.d - b.d).slice(0, 4);
  const pl = [], pc = [];
  for (let i = 0; i < 4; i++) { const l = L[i]?.l; pl.push(...(l ? [...l.p, l.r] : [0, 0, 0, .01])); const k = l ? (l.k ?? 1) : 0; pc.push(...(l ? l.c.map(c => c * k) : [0, 0, 0])); }
  gl.uniform4fv(U.uPL, pl); gl.uniform3fv(U.uPC, pc);
}
export function drawMesh(m, M, o = {}) {
  gl.bindBuffer(gl.ARRAY_BUFFER, m.buf);
  gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 48, 0); gl.vertexAttribPointer(1, 3, gl.FLOAT, false, 48, 12);
  gl.vertexAttribPointer(2, 2, gl.FLOAT, false, 48, 24); gl.vertexAttribPointer(3, 4, gl.FLOAT, false, 48, 32);
  gl.uniformMatrix4fv(U.uM, false, M); gl.uniform2fv(U.uUV, o.uv || [0, 0]); gl.uniform1f(U.uEm, o.em || 0);
  gl.uniform2fv(U.uFR, o.nofog ? [900, 901] : curFog);
  const a = o.alpha ?? 1; gl.uniform4fv(U.uTint, [...(o.tint || [1, 1, 1]), a]);
  if (a < 1) { gl.enable(gl.BLEND); if (o.nodepth) gl.depthMask(false); }
  for (const g of m.groups) { gl.bindTexture(gl.TEXTURE_2D, texs[g.t === '@face' ? o.face : g.t] || texs.white); gl.drawArrays(gl.TRIANGLES, g.s, g.n); }
  if (a < 1) { gl.disable(gl.BLEND); gl.depthMask(true); }
}
export function project(p) {
  const q = xf(view.vp, p); if (q[3] < .1) return null;
  return [(q[0] / q[3] * .5 + .5) * view.w, (.5 - q[1] / q[3] * .5) * view.h, q[3]];
}

// ---------- mesh builder ----------
export class Builder {
  constructor() { this.g = {}; this.M = ident(); this.S = []; }
  push(x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, s = 1) { this.S.push(this.M); this.M = mul(this.M, trs(x, y, z, rx, ry, rz, s)); return this; }
  pop() { this.M = this.S.pop(); return this; }
  vert(t, p, n, u, c, e) { const q = xf(this.M, p), m = norm(xd(this.M, n)); (this.g[t] ||= []).push(q[0], q[1], q[2], m[0], m[1], m[2], u[0], u[1], c[0], c[1], c[2], e); }
  // corners run anticlockwise seen from outside, starting bottom-left
  quad(a, b, c, d, o = {}) {
    const t = o.t || 'white', [u0, v0, u1, v1] = o.uv || [0, 0, 1, 1], [nu, nv] = o.sub || [1, 1], e = o.e || 0;
    const n = o.n || norm(cross(sub(b, a), sub(d, a)));
    const col = o.c4 || [o.c || [1,1,1], o.c || [1,1,1], o.c || [1,1,1], o.c || [1,1,1]];
    const P = (s, r) => [0, 1, 2].map(i => lerp(lerp(a[i], b[i], s), lerp(d[i], c[i], s), r));
    const C = (s, r) => [0, 1, 2].map(i => lerp(lerp(col[0][i], col[1][i], s), lerp(col[3][i], col[2][i], s), r));
    const V = (s, r) => this.vert(t, P(s, r), n, [lerp(u0, u1, s), lerp(v0, v1, r)], C(s, r), e);
    for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) {
      const s0 = i / nu, s1 = (i + 1) / nu, r0 = j / nv, r1 = (j + 1) / nv;
      V(s0, r0); V(s1, r0); V(s1, r1); V(s0, r0); V(s1, r1); V(s0, r1);
    }
    return this;
  }
  box(x, y, z, w, h, d, o = {}) {
    const [tx, tz] = o.tp || [1, 1], a = w / 2, b = d / 2, A = a * tx, B = b * tz, H = y + h;
    const p = [[x-a,y,z+b],[x+a,y,z+b],[x+a,y,z-b],[x-a,y,z-b],[x-A,H,z+B],[x+A,H,z+B],[x+A,H,z-B],[x-A,H,z-B]];
    const c = o.c || [1,1,1], k = o.ao ?? 1, lo = c.map(v => v * k), side = [lo, lo, c, c], ts = o.ts, sz = o.seg || 1.6;
    const f = (nm, i, j, k2, l, uw, vh, cc) => {
      if (o.skip && o.skip.includes(nm)) return;
      this.quad(p[i], p[j], p[k2], p[l], { t: (o.f && o.f[nm]) || o.t, c4: o.f && o.f[nm] ? null : cc, e: o.e, uv: ts && !(o.f && o.f[nm]) ? [0, 0, uw / ts, vh / ts] : [0,0,1,1],
        sub: ts ? [Math.min(24, Math.ceil(uw / sz)), Math.min(24, Math.ceil(vh / sz))] : [1, 1] });
    };
    f('f', 0, 1, 5, 4, w, h, side); f('b', 2, 3, 7, 6, w, h, side); f('r', 1, 2, 6, 5, d, h, side); f('l', 3, 0, 4, 7, d, h, side);
    f('t', 4, 5, 6, 7, w, d, [c,c,c,c]); if (o.bot) f('u', 3, 2, 1, 0, w, d, [lo,lo,lo,lo]);
    return this;
  }
  // surface of revolution; prof = [[radius, y], ...] bottom to top; angle 0 faces +z
  lathe(x, y, z, prof, n = 8, o = {}) {
    const [a0, a1] = o.arc || [-Math.PI / 2, Math.PI * 1.5], sx = o.sx ?? 1, sz = o.sz ?? 1, ur = o.uv || [1, 1], L = prof.length;
    const ns = prof.map((_, i) => { const p = prof[Math.max(0, i - 1)], q = prof[Math.min(L - 1, i + 1)]; const m = norm([q[1] - p[1], p[0] - q[0], 0]); return o.inv ? [-m[0], -m[1]] : m; });
    const R = Math.max(...prof.map(p => p[0])), y0 = prof[0][1], y1 = prof[L - 1][1];
    for (let i = 0; i < n; i++) for (let j = 0; j < L - 1; j++) {
      const A = lerp(a0, a1, i / n), B = lerp(a0, a1, (i + 1) / n), front = o.face && Math.cos((A + B) / 2) > .05;
      const V = (a, k) => {
        const [r, h] = prof[k], s = Math.sin(a), c = Math.cos(a), px = s * r * sx, pz = c * r * sz;
        const uv = front ? [.5 + px / (2 * R * sx), (h - y0) / (y1 - y0)] : [(a - a0) / (a1 - a0) * ur[0], (h - y0) / (y1 - y0 || 1) * ur[1]];
        const cc = front ? [1,1,1] : o.cs ? o.cs[k] : o.c || [1,1,1];
        this.vert(front ? '@face' : o.t || 'white', [x + px, y + h, z + pz], [s * ns[k][0], ns[k][1], c * ns[k][0]], uv, cc, o.e || 0);
      };
      V(A, j); V(B, j); V(B, j + 1); V(A, j); V(B, j + 1); V(A, j + 1);
    }
    return this;
  }
  prism(pts, y0, y1, o = {}) { // extruded outline in xz, anticlockwise seen from above
    const n = pts.length;
    pts.forEach((p, i) => { const q = pts[(i + 1) % n]; this.quad([p[0], y0, p[1]], [q[0], y0, q[1]], [q[0], y1, q[1]], [p[0], y1, p[1]], o); });
    const cx = pts.reduce((s, p) => s + p[0], 0) / n, cz = pts.reduce((s, p) => s + p[1], 0) / n, t = o.top || {};
    pts.forEach((p, i) => { const q = pts[(i + 1) % n], c = t.c || o.c || [1,1,1]; for (const v of [[cx, cz], p, q]) this.vert(t.t || o.t || 'white', [v[0], y1, v[1]], [0,1,0], [v[0], v[1]], c, o.e || 0); });
    return this;
  }
  roof(x, y, z, w, h, d, o = {}) { // ridge runs along x
    const a = w / 2, b = d / 2, L = Math.hypot(h, b), s = [Math.ceil(w / 1.6), Math.ceil(L / 1.6)], uv = [0, 0, w / 1.6, L / 1.6];
    this.quad([x-a,y,z+b],[x+a,y,z+b],[x+a,y+h,z],[x-a,y+h,z], { ...o, sub: s, uv });
    this.quad([x+a,y,z-b],[x-a,y,z-b],[x-a,y+h,z],[x+a,y+h,z], { ...o, sub: s, uv });
    const i = (o.inset ?? .3), g = { t: o.gt || 'plaster', c: o.gc };
    this.quad([x-a+i,y,z-b],[x-a+i,y,z+b],[x-a+i,y+h,z],[x-a+i,y+h,z], g); this.quad([x+a-i,y,z+b],[x+a-i,y,z-b],[x+a-i,y+h,z],[x+a-i,y+h,z], g);
    return this;
  }
  plane(x, y, z, w, d, o = {}) { const ts = o.ts || 2, sg = o.seg || 1.6; return this.quad([x-w/2,y,z+d/2],[x+w/2,y,z+d/2],[x+w/2,y,z-d/2],[x-w/2,y,z-d/2], { ...o, uv: [0,0,w/ts,d/ts], sub: [Math.min(48, Math.ceil(w/sg)), Math.min(48, Math.ceil(d/sg))] }); }
  card(x, y, z, w, h, o = {}) { return this.quad([x-w/2,y,z],[x+w/2,y,z],[x+w/2,y+h,z],[x-w/2,y+h,z], o); }
  build() {
    const groups = [], all = []; let s = 0;
    for (const t in this.g) { const a = this.g[t], n = a.length / 12; groups.push({ t, s, n }); s += n; all.push(a); }
    const f = new Float32Array(s * 12); let i = 0; for (const a of all) { f.set(a, i); i += a.length; }
    const buf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, buf); gl.bufferData(gl.ARRAY_BUFFER, f, gl.STATIC_DRAW);
    return { buf, groups, tris: s / 3 };
  }
}
export const mesh = fn => { const b = new Builder(); fn(b); return b.build(); };

export class Node {
  constructor(m, x = 0, y = 0, z = 0) { this.m = m; this.x = x; this.y = y; this.z = z; this.rx = this.ry = this.rz = 0; this.s = 1; this.kids = []; this.o = null; this.hide = false; }
  add(...k) { this.kids.push(...k); return k[0]; }
  draw(P, o = {}) {
    if (this.hide) return;
    const M = mul(P, trs(this.x, this.y, this.z, this.rx, this.ry, this.rz, this.s)); this.W = M;
    const q = this.o ? { ...o, ...this.o } : o;
    if (this.m) drawMesh(this.m, M, q);
    for (const k of this.kids) k.draw(M, q);
  }
}
export const N = (m, x, y, z) => new Node(typeof m === 'function' ? mesh(m) : m, x, y, z);
