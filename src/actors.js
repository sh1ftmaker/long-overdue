// The cast. Rigid low-poly limbs, painted faces, code-driven animation.
import { N, Node, hex, clamp, lerp, ident, drawMesh, trs, mesh } from './engine.js';
import { faceTex } from './tex.js';
const H = hex, PI = Math.PI;
const damp = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt));
export const angd = (a, b) => { let d = (b - a) % (2 * PI); if (d > PI) d -= 2 * PI; if (d < -PI) d += 2 * PI; return d; };

const POSE = { // armL x,z | armR x,z | elbows L,R (x) | head x | torso x | elbows L,R (z)
  idle: [0, .14, 0, -.14, -.2, -.2, 0, 0], up: [-.4, 2.35, -.4, -2.35, -.3, -.3, -.25, -.1], point: [0, .2, -1.55, -.1, -.2, 0, 0, .03],
  hips: [.1, .75, .1, -.75, 0, 0, 0, 0, -1.7, 1.7], think: [-.5, -.1, -.9, .1, -1.2, -1.9, .12, 0], hold: [-.75, .05, -.75, -.05, -.9, -.9, .12, 0],
  cape: [0, .2, -1.35, .75, -.2, -1.1, .1, .08], shy: [-.35, -.15, -.35, .15, -.6, -.6, .4, .1], bow: [0, .5, -.9, .4, -.2, -1.2, .3, .65],
  eat: [0, .14, -1.2, .1, -.2, -1.75, -.05, 0], sit: [-.6, .05, -.6, -.05, -.6, -.6, 0, 0], wave: [0, .14, -.2, -2.6, -.2, -.3, 0, 0], cheer: [-.2, 2.7, -.2, -2.7, -.1, -.1, -.2, 0],
  offer: [0, .14, -1.25, -.05, -.2, -.35, .1, .05], shrug: [-.3, .5, -.3, -.5, -1.3, -1.3, .05, 0, 0, 0], cower: [-2.2, .2, -2.2, -.2, -1.4, -1.4, .35, .25], stiff: [0, .05, 0, -.05, 0, 0, 0, 0],
  camera: [-1.25, -.2, -1.25, .2, -1, -1, .05, 0],
};
export class Actor {
  constructor(name, root, p, o = {}) {
    Object.assign(this, { name, root, p, x: 0, y: 0, z: 0, rot: 0, tr: 0, v: 0, ph: 0, pose: 'idle', talk: 0, mood: 0, bt: 1 + Math.random() * 3, t: Math.random() * 9, h: 1.6, face: null, voice: { p: 160 }, col: '#c8b8e8', title: name, shadow: .42, hide: false, alpha: 1, sq: 0 }, o);
    this.q = [...POSE.idle, 0, 0].slice(0, 10); this.sit = 0;
  }
  at(x, z, rot = 0) { this.x = x; this.z = z; this.rot = this.tr = rot; return this; }
  look(o) { this.tr = Math.atan2(o.x - this.x, o.z - this.z); return this; }
  update(dt, speaking) {
    this.t += dt; const p = this.p, t = this.t;
    this.rot += angd(this.rot, this.tr) * (1 - Math.exp(-11 * dt));
    this.ph += this.v * dt * (this.stride || 3.4); const w = clamp(this.v / 2.2, 0, 1);
    const ps = POSE[this.pose] || POSE.idle; for (let i = 0; i < 10; i++) this.q[i] = damp(this.q[i], ps[i] || 0, 11, dt);
    const q = this.q, s = Math.sin(this.ph), g = speaking ? 1 : 0; this.gs = damp(this.gs || 0, g, 8, dt);
    if (p.aL) {
      const ge = this.gs * .22, free = this.pose === 'idle' ? 1 : .15;
      p.aL.rx = q[0] - s * .65 * w * free + Math.sin(t * 5.3) * ge * free; p.aL.rz = q[1] + Math.sin(t * 1.7) * .03 + ge * .6 * free;
      p.aR.rx = q[2] + s * .65 * w * free - Math.sin(t * 6.1 + 1) * ge * 1.6 * free; p.aR.rz = q[3] - Math.sin(t * 1.7) * .03 - ge * .6 * free;
      if (this.pose === 'wave') p.aR.rz += Math.sin(t * 9) * .35; if (this.pose === 'cheer') { p.aL.rz += Math.sin(t * 9) * .2; p.aR.rz -= Math.sin(t * 9) * .2; }
      p.eL.rx = q[4]; p.eR.rx = q[5] - ge * .8 * free; p.eL.rz = q[8]; p.eR.rz = q[9];
    }
    this.sit = damp(this.sit, this.pose === 'sit' || this.seated ? 1 : 0, 10, dt);
    if (p.lL) {
      p.lL.rx = s * .7 * w - this.sit * 1.5; p.lR.rx = -s * .7 * w - this.sit * 1.5;
      p.kL.rx = Math.max(0, -Math.cos(this.ph)) * .8 * w + this.sit * 1.5; p.kR.rx = Math.max(0, Math.cos(this.ph)) * .8 * w + this.sit * 1.5;
    }
    const br = Math.sin(t * 2.1) * .012;
    if (p.hip) p.hip.y = p.hip.y0 + Math.abs(Math.cos(this.ph)) * .05 * w - (this.sit * (p.hip.y0 - .5)) + (this.hop ? Math.abs(Math.sin(t * 8)) * .12 : 0);
    if (p.torso) { p.torso.rx = q[7] + w * .06 + br; p.torso.ry = s * .08 * w; }
    if (p.head) { p.head.rx = q[6] - br * 2 + (this.gs ? Math.sin(t * 8.3) * .05 * this.gs : 0); p.head.rz = Math.sin(t * .9) * .025 + (this.tilt || 0); p.head.ry = damp(p.head.ry, this.hy || 0, 8, dt); }
    this.root.s = 1;
    this.anim?.(dt, t, w, this);
    // face frame: 0 neutral 1 blink 2 talk 3 shock 4 happy
    this.bt -= dt; if (this.bt < -.13) this.bt = 1.5 + Math.random() * 3.5;
    let f = this.mood; if (speaking && (t * 9 | 0) % 2) f = 2; else if (this.bt < 0 && !this.mood) f = 1;
    this.fr = f;
  }
  draw() {
    if (this.hide) return; const r = this.root; r.x = this.x; r.y = this.y; r.z = this.z; r.ry = this.rot;
    r.draw(ident(), { face: this.face ? `face_${this.face}_${this.fr || 0}` : null, alpha: this.alpha, tint: this.tint, em: this.em });
  }
}
let shM; export function drawShadow(a, y) { shM ||= mesh(b => b.lathe(0, 0, 0, [[1, 0], [0, .001]], 8, { c: [0, 0, 0], e: 1 })); drawMesh(shM, trs(a.x, y + .035, a.z, 0, 0, 0, a.shadow), { alpha: .42, nodepth: true, nofog: true }); }

const limb = (len, r0, r1, c, hand, hc, t = 'cloth') => N(b => { b.lathe(0, -len, 0, [[r1, 0], [r0, len], [0, len + .03]], 5, { c, t }); if (hand) b.box(0, -len - hand * 1.1, 0, hand * 1.1, hand * 1.4, hand * .9, { c: hc, t: 'grain' }); });
function person(o) {
  const root = N(), leg = o.leg, hip = root.add(N(null, 0, leg, 0)); hip.y0 = leg;
  const torso = hip.add(N(o.torso)), head = torso.add(N(o.head, 0, o.neck, o.hz || 0)), p = { root, hip, torso, head };
  const al = o.arm || .3, ar = o.armr || .08;
  for (const [k, s] of [['L', 1], ['R', -1]]) {
    const a = torso.add(limb(al, ar * 1.15, ar, o.sleeve, 0)); a.x = s * o.sh; a.y = o.shy; const e = a.add(limb(al * .9, ar, o.cuff || ar * .85, o.fore || o.sleeve, o.hand || .09, o.skin)); e.y = -al;
    p['a' + k] = a; p['e' + k] = e; p['h' + k] = e.add(N(null, 0, -al * .9 - .1, .04));
    if (o.leg > .15) {
      const L = hip.add(limb(leg * .5, o.legr || .1, (o.legr || .1) * .85, o.pants, 0)); L.x = s * (o.lx || .12); L.y = 0;
      const K = L.add(N(b => { b.lathe(0, -leg * .5, 0, [[(o.legr || .1) * .75, 0], [(o.legr || .1) * .85, leg * .5]], 5, { c: o.pants, t: 'cloth' }); b.box(0, -leg * .5, .05, .15 * (o.shoe || 1), .11 * (o.shoe || 1), .3 * (o.shoe || 1), { c: o.shoec || H('#241c28'), tp: [.8, .75] }); })); K.y = -leg * .5;
      p['l' + k] = L; p['k' + k] = K;
    }
  }
  return p;
}
const ear = (b, x, y, z, w, h, c) => { for (const s of [-1, 1]) b.push(s * x, y, z, 0, 0, -s * .9).box(0, 0, 0, w, h, w * .6, { c, tp: [.1, .2], t: 'grain' }).pop(); };

export const CAST = {
  count() {
    const skin = H('#d6cfe6'), blk = H('#2c2440'), red = H('#a81c38');
    faceTex('count', { skin: [214, 207, 230], ey: 29, dx: 11, ew: 10, eh: 8, pup: 4, iris: '#b01838', shadow: '#a898c4', lid: '#a898c4', lidh: 3, brow: '#1c1428', ang: .55, bh: 3, lip: '#7a1c3c', my: 50, mw: 14, fangs: 1, lash: 1, hair(x, R) { for (let i = 0; i < 64; i++) { const d = Math.abs(i - 32); R(x, i % 5 ? '#1a1426' : '#342a4a', i, 0, 1, Math.max(3, (d < 9 ? 19 - d * 1.5 : 5 + (d - 9) * .45) | 0)); if (d > 27) R(x, '#1a1426', i, 0, 1, 32); } } });
    const p = person({ leg: .82, neck: .66, sh: .25, shy: .55, arm: .33, armr: .075, cuff: .085, sleeve: blk, skin, pants: H('#1e1830'), lx: .1, legr: .085, shoec: H('#14101c'),
      torso: b => { b.lathe(0, -.06, 0, [[.17, 0], [.2, .2], [.25, .5], [.2, .62], [.08, .7]], 8, { c: blk, t: 'cloth', sz: .72 }); b.quad([-.1, .02, .165], [.1, .02, .165], [.13, .56, .165], [-.13, .56, .165], { c: H('#8c2038'), t: 'wallp' }); b.quad([-.065, .3, .19], [.065, .3, .19], [.09, .6, .15], [-.09, .6, .15], { c: H('#f4ecf0') }); b.box(0, .5, .19, .09, .09, .04, { c: H('#e0304c'), e: .35 }); b.box(0, .48, .175, .13, .13, .02, { c: H('#e8c060') });
        for (const s of [-1, 1]) for (const [k, c] of [[0, red], [.012, blk]]) b.quad([s * .1, .56, .1 + k], [s * (.27 + k), .5, -.12 - k], [s * (.37 + k), .93, -.17 - k], [s * .24, .8, .13 + k], { c, t: 'cloth' }); b.quad([-.27, .5, -.13], [.27, .5, -.13], [.37, .93, -.18], [-.37, .93, -.18], { c: red, t: 'cloth', n: [0, 0, 1] }); b.quad([-.27, .5, -.14], [.27, .5, -.14], [.37, .93, -.19], [-.37, .93, -.19], { c: blk, t: 'cloth', n: [0, 0, -1] }); },
      head: b => { b.lathe(0, 0, 0, [[.1, 0], [.19, .08], [.235, .22], [.24, .38], [.17, .5], [0, .55]], 8, { face: 1, c: H('#241c36'), t: 'wood', sz: .92 }); b.box(0, .2, .24, .065, .15, .12, { c: skin, tp: [.55, .35], t: 'grain' }); ear(b, .2, .22, 0, .09, .2, skin); b.box(0, .44, -.06, .34, .13, .32, { c: H('#241c36'), t: 'wood', tp: [.6, .7] }); } });
    // the cape, in three swaying pieces
    const seg = (r0, r1, h) => N(b => { const arc = [1.75, 2 * PI - 1.75]; b.lathe(0, -h, 0, [[r1, 0], [r0, h]], 6, { arc, c: blk, t: 'cloth', sz: .75 }); b.lathe(0, -h, 0, [[r1 - .015, 0], [r0 - .015, h]], 6, { arc, c: red, t: 'cloth', inv: 1, sz: .75 }); });
    const c1 = p.torso.add(seg(.29, .36, .42)), c2 = c1.add(seg(.36, .42, .4)), c3 = c2.add(seg(.42, .47, .36)); c1.y = .58; c2.y = -.42; c3.y = -.4; c1.z = -.03;
    return new Actor('count', p.root, p, { face: 'count', h: 1.98, title: 'COUNT IGNATZ', col: '#e0405c', voice: { p: 118, f: .92, l: .08, r: .3 }, shadow: .42, stride: 3.2,
      anim(dt, t, w, a) { const k = a.pose === 'up' || a.pose === 'cheer' ? .5 : 0; a.cw = damp(a.cw || 0, w * .34 + k, 5, dt); const f = Math.sin(t * 6) * .07 * w + Math.sin(t * 1.4) * .025; c1.rx = a.cw * .7 + f; c2.rx = a.cw * .5 + Math.sin(t * 6 - .9) * .1 * w; c3.rx = -a.cw * .2 + Math.sin(t * 6 - 1.8) * .14 * w; if (a.sit > .5) { c1.rx = .1; c2.rx = .4; c3.rx = .9; } } });
  },
  bat(name = 'brenda') {
    const me = name === 'brenda', fur = me ? H('#7a5a8c') : H('#2c2440'), wing = me ? H('#b07aa8') : H('#a81c38');
    if (me) faceTex('brenda', { skin: [150, 116, 168], ey: 26, dx: 13, ew: 13, eh: 12, pup: 6, iris: '#241430', lid: '#7a5a8c', lidh: 4, brow: '#4a3058', ang: 0, bh: 2, lip: '#3a1c3c', my: 52, mw: 8, fangs: 1, nose: 0, glass: '#f0c860', lash: 1 });
    const root = N(), body = root.add(N(b => { b.lathe(0, -.16, 0, [[0, 0], [.13, .06], [.2, .17], [.19, .28], [.11, .37], [0, .4]], 8, { face: 1, c: fur, t: 'grain' }); for (const s of [-1, 1]) { b.push(s * .11, .16, 0, 0, 0, -s * .3).box(0, 0, 0, .13, .24, .05, { c: fur, tp: [.15, .5], t: 'grain' }).box(0, .02, .02, .07, .15, .04, { c: H('#e8a0b0'), tp: [.2, .5] }).pop(); b.box(s * .06, -.22, .02, .05, .08, .08, { c: H('#4a3050') }); }
      if (!me) for (const s of [-1, 1]) b.quad([s * .03, -.08, .17], [s * .2, -.06, .08], [s * .32, .24, .02], [s * .2, .2, .16], { c: H('#c02844') }); }));
    const W = []; for (const s of [-1, 1]) { const a = body.add(N(b => b.quad([0, -.1, 0], [s * .3, -.17, 0], [s * .3, .15, 0], [0, .1, 0], { c: wing, n: [0, .3, 1], t: 'cloth' }))); a.x = s * .14; a.y = .04; const c = a.add(N(b => { b.quad([0, -.17, 0], [s * .17, -.13, 0], [s * .36, .12, 0], [0, .15, 0], { c: wing, n: [0, .3, 1], t: 'cloth' }); b.quad([s * .17, -.13, 0], [s * .34, -.06, 0], [s * .42, .05, 0], [s * .36, .12, 0], { c: wing.map(v => v * .8), n: [0, .3, 1] }); })); c.x = s * .3; W.push([a, c, s]); }
    return new Actor(name, root, { body }, { face: me ? 'brenda' : 'count', h: 0, y: 1.7, fly: 1, title: 'BRENDA', col: '#d490e0', voice: { p: 330, f: 1.25, l: .055, r: .16, w: 'square' }, shadow: .2,
      anim(dt, t, w, a) { const f = t * (a.fast || 13), k = a.perch ? .1 : .75; for (const [p, q, s] of W) { p.ry = a.perch ? s * 1.1 : 0; p.rz = s * Math.sin(f) * k; q.rz = s * Math.sin(f - .8) * k * .8; q.ry = a.perch ? s * 1.2 : 0; } body.y = a.perch ? 0 : Math.sin(t * 2.6) * .06 - Math.sin(f) * .03; body.rx = w * .25 + (a.dive || 0); body.rz = a.bank || 0; } });
  },
  colin() {
    const sk = H('#7fa88a');
    faceTex('colin', { skin: [130, 172, 142], ey: 27, dx: 12, ew: 8, eh: 7, pup: 4, brow: '#38543e', ang: -.2, bh: 4, lip: '#48604a', my: 51, mw: 18, smile: 1, cheek: '#a0b070', wrink: 1, line: '#24382a' });
    const p = person({ leg: .5, neck: .74, sh: .47, shy: .6, arm: .44, armr: .13, hand: .19, sleeve: sk, skin: sk, pants: H('#4c5470'), lx: .2, legr: .16, shoe: 1.5, shoec: H('#6a4a30'), hz: .1,
      torso: b => { b.lathe(0, -.1, 0, [[.32, 0], [.46, .28], [.48, .6], [.3, .82], [.1, .88]], 8, { t: 'vest', uv: [3, 1], sz: .8 }); },
      head: b => { b.lathe(0, 0, 0, [[.17, 0], [.28, .1], [.3, .26], [.25, .4], [0, .47]], 8, { face: 1, c: sk, t: 'grain' }); b.box(0, .12, .29, .15, .16, .16, { c: H('#94bc98'), tp: [.8, .6], t: 'grain' }); ear(b, .27, .16, 0, .12, .28, sk); b.lathe(0, .36, 0, [[.36, 0], [.36, .03], [.28, .05], [.26, .15], [.14, .23], [0, .25]], 8, { c: H('#f4d038'), t: 'grain' }); b.box(0, .4, .26, .1, .1, .05, { c: H('#fff8d0'), e: .7 }); for (const s of [-1, 1]) b.box(s * .11, .06, .27, .04, .09, .04, { c: H('#fff8e0'), tp: [.3, .3] }); } });
    p.hL.add(N(b => { b.box(0, -.12, .06, .3, .38, .03, { c: H('#8a5a38') }); b.box(0, -.09, .08, .25, .3, .02, { c: H('#f8f4e4') }); b.box(0, .22, .08, .1, .05, .04, { c: H('#b0b8c8') }); }));
    return new Actor('colin', p.root, p, { face: 'colin', h: 1.75, title: 'COLIN', col: '#7cc890', voice: { p: 82, f: .78, l: .09, r: .12 }, shadow: .6, stride: 3 });
  },
  tilly() {
    const yel = H('#f0c030');
    faceTex('tilly', { skin: [242, 196, 160], ey: 30, dx: 12, ew: 10, eh: 10, pup: 5, iris: '#4a3020', brow: '#a04820', ang: .35, bh: 2, lip: '#a84848', my: 51, mw: 11, smile: 1, cheek: '#f08878', freck: '#c07850', glass: '#5a90c0', hair(x, R) { for (let i = 0; i < 64; i++) R(x, i % 6 ? '#d86830' : '#f08c48', i, 0, 1, 11 + (i % 9 > 5 ? 3 : 0)); } });
    const p = person({ leg: .38, neck: .43, sh: .19, shy: .34, arm: .2, armr: .075, hand: .07, sleeve: yel, skin: H('#f2c4a0'), pants: H('#486898'), lx: .09, legr: .075, shoe: 1.05, shoec: H('#d83848'),
      torso: b => { b.lathe(0, -.14, 0, [[.27, 0], [.23, .2], [.19, .46], [.08, .55]], 8, { c: yel, t: 'grain', sz: .85 }); for (const y of [0, .12, .24]) b.box(0, y, .19 - y * .1, .035, .035, .03, { c: H('#fff0c0') }); },
      head: b => { b.lathe(0, 0, 0, [[.12, 0], [.22, .08], [.25, .22], [.22, .38], [.12, .45], [0, .47]], 8, { face: 1, c: H('#d86830'), t: 'wood' }); b.box(0, .15, .24, .05, .05, .06, { c: H('#f8b090') }); for (const s of [-1, 1]) b.push(s * .22, .26, -.04, 0, 0, -s * 1.9).box(0, 0, 0, .1, .06, .1, { c: H('#e03850') }).lathe(0, .04, 0, [[.05, 0], [.1, .1], [.07, .25], [0, .34]], 5, { c: H('#d86830'), t: 'wood' }).pop(); } });
    return new Actor('tilly', p.root, p, { face: 'tilly', h: 1.24, title: 'TILLY, AGE 8', col: '#f8c840', voice: { p: 370, f: 1.35, l: .055, r: .3 }, shadow: .32, stride: 5 });
  },
  dolores() {
    const pk = H('#e890a0');
    faceTex('dolores', { skin: [240, 188, 158], ey: 30, dx: 11, ew: 8, eh: 7, pup: 4, iris: '#385878', brow: '#8a6a58', ang: -.25, bh: 2, lip: '#c84858', my: 49, mw: 14, smile: 1, cheek: '#f07880', wrink: 1, lash: 1, hair(x, R) { for (let i = 0; i < 64; i++) R(x, i % 6 ? '#b8a8a0' : '#dcd0c8', i, 0, 1, 10 + Math.abs(i - 32) * .3 | 0); } });
    const p = person({ leg: .5, neck: .72, sh: .37, shy: .56, arm: .27, armr: .105, hand: .1, sleeve: pk, fore: H('#f0bc9e'), skin: H('#f0bc9e'), pants: H('#785060'), lx: .13, legr: .1,
      torso: b => { b.lathe(0, -.32, 0, [[.46, 0], [.45, .22], [.4, .42], [.4, .64], [.36, .86], [.2, 1], [.08, 1.05]], 8, { c: pk, t: 'cloth', sz: .85 }); b.lathe(0, -.28, .025, [[.45, 0], [.44, .2], [.39, .4], [.39, .62], [.33, .8]], 4, { c: H('#f8f0e4'), t: 'cloth', arc: [-.85, .85], sz: .87 }); },
      head: b => { b.lathe(0, 0, 0, [[.14, 0], [.24, .07], [.27, .2], [.23, .36], [0, .44]], 8, { face: 1, c: H('#b8a8a0'), t: 'wood' }); b.box(0, .15, .25, .07, .07, .07, { c: H('#f8a898') }); b.lathe(0, .33, 0, [[.23, 0], [.23, .12], [.32, .2], [.33, .32], [.2, .42], [0, .44]], 8, { c: H('#fff8ec'), t: 'cloth' }); b.lathe(0, .1, -.27, [[0, 0], [.12, .06], [.12, .16], [0, .22]], 6, { c: H('#b8a8a0'), t: 'wood' }); } });
    return new Actor('dolores', p.root, p, { face: 'dolores', h: 1.66, title: 'DOLORES', col: '#f8a0a8', voice: { p: 225, f: 1.08, l: .075, r: .3 }, shadow: .52, stride: 4 });
  },
  wick() {
    const blu = H('#34487c');
    faceTex('wick', { skin: [230, 180, 156], ey: 27, dx: 11, ew: 7, eh: 6, pup: 3, brow: '#a08468', ang: -.1, bh: 3, my: 53, mw: 10, lip: '#8a4848', cheek: '#e08070', stache: '#b89878', shadow: '#c89484' });
    const p = person({ leg: .72, neck: .72, sh: .3, shy: .58, arm: .32, armr: .09, sleeve: blu, skin: H('#f4f0e8'), pants: H('#283458'), lx: .12, shoe: 1.2,
      torso: b => { b.lathe(0, -.2, 0, [[.31, 0], [.27, .22], [.3, .5], [.28, .75], [.1, .86]], 8, { c: blu, t: 'cloth', sz: .8 }); b.lathe(0, .02, 0, [[.285, 0], [.285, .07]], 8, { c: H('#1c1c28'), sz: .81 }); b.box(0, .01, .23, .1, .09, .03, { c: H('#e8c060') }); for (const y of [.16, .3, .44]) b.box(0, y, .235, .04, .04, .02, { c: H('#e8c060') }); },
      head: b => { b.lathe(0, 0, 0, [[.13, 0], [.21, .08], [.23, .22], [.21, .36], [0, .42]], 8, { face: 1, c: H('#a08468'), t: 'wood' }); b.box(0, .15, .22, .08, .1, .09, { c: H('#f09888'), tp: [.7, .6] }); b.lathe(0, .3, 0, [[.28, 0], [.24, .04], [.22, .2], [.14, .36], [0, .42]], 8, { c: blu, t: 'cloth' }); b.box(0, .39, .2, .1, .12, .05, { c: H('#e8e8f0'), t: 'metal' }); } });
    const l = p.hL.add(N(b => { b.box(0, -.34, 0, .16, .2, .16, { c: H('#ffd878'), e: 1 }); b.box(0, -.14, 0, .2, .05, .2, { c: H('#3a3040') }); b.box(0, -.38, 0, .2, .05, .2, { c: H('#3a3040') }); b.box(0, -.09, 0, .03, .1, .03, { c: H('#3a3040') }); })); l.y = -.02;
    return new Actor('wick', p.root, p, { face: 'wick', h: 1.9, title: 'CONSTABLE WICK', col: '#88a8f0', voice: { p: 140, f: .95, l: .08, r: .35 }, shadow: .42 });
  },
  reginald() {
    const m = H('#c0c8e0'), dk = H('#1a1626');
    const p = person({ leg: .82, neck: .74, sh: .34, shy: .58, arm: .33, armr: .1, hand: .12, sleeve: m, skin: H('#8890a8'), pants: m, lx: .14, legr: .11, shoe: 1.2, shoec: H('#8890a8'),
      torso: b => { b.lathe(0, -.12, 0, [[.27, 0], [.23, .14], [.32, .5], [.27, .72], [.1, .78]], 8, { c: m, t: 'metal', uv: [2, 1], sz: .78 }); for (const s of [-1, 1]) b.lathe(s * .36, .48, 0, [[.16, 0], [.15, .1], [0, .2]], 6, { c: m, t: 'metal' }); },
      head: b => { b.lathe(0, 0, 0, [[.16, 0], [.22, .1], [.22, .32], [.13, .44], [0, .48]], 8, { c: m, t: 'metal', uv: [2, 1] }); b.box(0, .24, .19, .3, .045, .06, { c: dk, e: 1 }); for (let i = 0; i < 3; i++) b.box(0, .07 + i * .045, .2, .12, .018, .05, { c: dk, e: 1 }); b.lathe(0, .46, -.04, [[.04, 0], [.1, .12], [.05, .3], [0, .34]], 5, { c: H('#d02c48'), t: 'wood' }); } });
    const eyes = p.head.add(N(b => { for (const s of [-1, 1]) b.box(s * .07, .245, .215, .045, .035, .02, { c: H('#ffe070'), e: 1 }); }));
    return new Actor('reginald', p.root, p, { h: 1.98, title: 'SIR REGINALD', col: '#c0c8e0', voice: { p: 105, f: .7, l: .1, r: .1, w: 'square', air: 1 }, shadow: .42, pose: 'stiff', eyes });
  },
  kevin() {
    const st = H('#9894ac');
    faceTex('kevin', { skin: [152, 148, 172], stone: 1, ey: 27, dx: 12, ew: 9, eh: 7, pup: 4, iris: '#ffd050', white: '#4a4458', brow: '#6c6880', ang: .5, bh: 4, lip: '#4a4458', my: 50, mw: 18, fangs: 1 });
    const root = N(), torso = root.add(N(b => { b.lathe(0, 0, 0, [[.34, 0], [.36, .16], [.27, .44], [.12, .6]], 6, { c: st, t: 'grain' }); for (const s of [-1, 1]) { b.box(s * .24, 0, .2, .15, .2, .34, { c: st, tp: [.8, .7], t: 'grain' }); b.box(s * .15, 0, .32, .1, .34, .11, { c: st, t: 'grain' }); b.quad([s * .1, .3, -.2], [s * .62, .1, -.32], [s * .75, .85, -.38], [s * .14, .5, -.2], { c: st.map(v => v * .82), t: 'grain', n: [0, .2, 1] }); } }));
    const head = torso.add(N(b => { b.lathe(0, 0, 0, [[.14, 0], [.25, .08], [.26, .24], [.2, .37], [0, .42]], 8, { face: 1, c: st, t: 'grain' }); ear(b, .22, .2, 0, .12, .28, st); for (const s of [-1, 1]) b.push(s * .12, .34, .04, -.3, 0, -s * .3).box(0, 0, 0, .09, .22, .09, { c: H('#6c6880'), tp: [.1, .1] }).pop(); b.box(0, .12, .25, .11, .09, .1, { c: st, tp: [.7, .6], t: 'grain' }); })); head.y = .5; head.z = .1;
    return new Actor('kevin', root, { torso, head }, { face: 'kevin', h: 1, title: 'KEVIN', col: '#b0acc8', voice: { p: 92, f: 1.1, l: .1, r: .08, w: 'square' }, shadow: .5 });
  },
  biscuits() {
    const or = H('#e89048'), cr = H('#f8e0b8');
    faceTex('biscuits', { skin: [236, 152, 80], ey: 25, dx: 14, ew: 10, eh: 10, pup: 3, iris: '#1c1c18', white: '#b8e070', my: 46, mw: 8, lip: '#5a2c20', nose: 0, hair(x, R) { R(x, '#f8e0b8', 20, 38, 24, 26); R(x, '#e87080', 29, 38, 6, 4); R(x, '#5a2c20', 31, 42, 2, 4); R(x, '#5a2c20', 25, 46, 14, 2); for (const i of [22, 31, 40]) R(x, '#b05c28', i, 2, 3, 12); } });
    const root = N(), torso = root.add(N(b => { b.lathe(0, 0, 0, [[.17, 0], [.19, .1], [.13, .28], [.06, .36]], 7, { c: or, t: 'bread' }); for (const s of [-1, 1]) b.box(s * .06, 0, .14, .07, .1, .13, { c: cr }); }));
    const head = torso.add(N(b => { b.lathe(0, 0, 0, [[.08, 0], [.15, .05], [.16, .14], [.11, .23], [0, .26]], 8, { face: 1, c: or, t: 'bread' }); for (const s of [-1, 1]) b.box(s * .09, .18, 0, .09, .13, .05, { c: or, tp: [.05, .5] }); })); head.y = .3; head.z = .06;
    const tail = torso.add(N(b => b.box(0, 0, 0, .07, .42, .07, { c: or, t: 'bread', tp: [.6, .6] }))); tail.z = -.16; tail.rx = -.6;
    return new Actor('biscuits', root, { torso, head }, { face: 'biscuits', h: .56, title: 'MR. BISCUITS', col: '#f0a058', voice: { p: 420, f: 1.2, l: .1, r: .4 }, shadow: .22, anim(dt, t) { tail.rz = Math.sin(t * 2) * .5; } });
  },
  quill() {
    const gl = H('#a8d8f0'), cd = H('#7898d8');
    faceTex('quill', { skin: [186, 224, 244], ey: 29, dx: 11, ew: 9, eh: 7, pup: 4, iris: '#284870', brow: '#90a8c8', ang: .4, bh: 2, lip: '#5878a8', my: 50, mw: 9, wrink: 1, lash: 1, lid: '#88b0d0', lidh: 2, glass: '#e8f4ff', line: '#38587c', hair(x, R) { for (let i = 0; i < 64; i++) R(x, i % 5 ? '#d8e8f4' : '#a8c4dc', i, 0, 1, 9 + Math.abs(i - 32) * .35 | 0); } });
    const p = person({ leg: .1, neck: .74, sh: .27, shy: .57, arm: .3, armr: .075, sleeve: cd, skin: gl,
      torso: b => { b.lathe(0, 0, 0, [[.2, 0], [.25, .4], [.24, .62], [.09, .76]], 8, { c: cd, t: 'cloth', sz: .75 }); b.quad([-.07, .1, .185], [.07, .1, .185], [.1, .66, .15], [-.1, .66, .15], { t: 'blouse', c: H('#e8f4ff') }); b.box(0, .6, .16, .07, .07, .03, { c: H('#f8d878'), e: .6 }); },
      head: b => { b.lathe(0, 0, 0, [[.1, 0], [.2, .08], [.23, .22], [.2, .37], [0, .45]], 8, { face: 1, c: H('#d0e4f4'), t: 'wood' }); b.lathe(0, .38, -.04, [[.06, 0], [.14, .07], [.12, .17], [0, .24]], 7, { c: H('#d0e4f4'), t: 'wood' }); b.push(.02, .5, -.04, 0, 0, 1.1).box(0, -.24, 0, .025, .48, .025, { c: H('#f0c860') }).pop(); b.box(0, .14, .21, .05, .08, .08, { c: gl, tp: [.5, .5] }); } });
    p.hip.y0 = 1; const T = []; let par = p.hip; for (let i = 0; i < 3; i++) { const a = .24 - i * .06, c = par.add(N(b => b.lathe(0, -.32, 0, [[a - .06, 0], [a, .32]], 8, { c: gl, t: 'cloth', e: .3, sz: .85 }))); c.y = i ? -.32 : .02; T.push(c); par = c; }
    return new Actor('quill', p.root, p, { face: 'quill', h: 2.18, title: 'MS. QUILL', col: '#a0d8f8', voice: { p: 250, f: 1.05, l: .08, r: .14, air: 1.5 }, shadow: .3, alpha: .72, em: .35, stride: 0,
      anim(dt, t, w, a) { p.hip.y = 1 + Math.sin(t * 1.8) * .07; T.forEach((s, i) => { s.rx = .16 + Math.sin(t * 2.4 - i * .9) * .2 + w * .3; s.rz = Math.sin(t * 1.9 - i) * .1; }); } });
  },
};
