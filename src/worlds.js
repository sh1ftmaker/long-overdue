// Sets. Every location is built here from boxes, lathes and crooked roofs.
import { Builder, N, mesh, hex, rng, lerp, clamp, mix3 } from './engine.js';
const H = hex, PI = Math.PI, W1 = [1, 1, 1], g = v => [v, v, v];
const DARK = H('#3a3044'), IRON = H('#4a4658'), GOLD = H('#e0b050'), BROWN = H('#8a5c44');

// ---- sky by the clock: 0 = five in the morning, 1 = sunrise ----
export function dawn(t, o = {}) {
  const S = [[0, '#0a0c26', '#2a2c5c', '#4a4a7c'], [.45, '#141440', '#4a3a74', '#5a5088'], [.8, '#2c2866', '#a0587c', '#80688c'], [1, '#4868a8', '#f8b070', '#b89488']];
  let i = 0; while (i < 2 && t > S[i + 1][0]) i++; const k = clamp((t - S[i][0]) / (S[i + 1][0] - S[i][0]), 0, 1), c = n => mix3(H(S[i][n]), H(S[i + 1][n]), k);
  return { top: c(1), fog: c(2), amb: c(3).map(v => v * 1.02), ld: [-.5, .8, .55], lc: mix3([.42, .46, .72], [.75, .5, .42], t), fn: 13, ff: 46, stars: clamp(1.1 - t * 1.2, 0, 1), sunc: [1, .6, .3], sund: [1, .02, -.6], sun: clamp((t - .4) * 1.2, 0, 1), lights: [], ...o };
}
let stars, moon, hills;
export function backdrop(draw, env, cam) {
  stars ||= mesh(b => { const r = rng(5); for (let i = 0; i < 170; i++) { const a = r() * 6.28, e = .08 + r() * 1.2, d = 150, s = .28 + r() * r() * .7; b.push(Math.sin(a) * Math.cos(e) * d, Math.sin(e) * d, Math.cos(a) * Math.cos(e) * d, 0, a, 0).card(0, 0, 0, s, s, { e: 1, c: r() > .7 ? H('#ffd8b0') : H('#d0dcff') }).pop(); } });
  moon ||= mesh(b => b.card(0, 0, 0, 19, 19, { t: 'moon', e: 1 }));
  hills ||= mesh(b => { const r = rng(12); let p = 8; for (let i = 0; i < 40; i++) { const a = i / 40 * 2 * PI, a2 = (i + 1) / 40 * 2 * PI, q = i === 39 ? 8 : 5 + r() * 9, d = 120; b.quad([Math.sin(a) * d, -14, -Math.cos(a) * d], [Math.sin(a2) * d, -14, -Math.cos(a2) * d], [Math.sin(a2) * d, q, -Math.cos(a2) * d], [Math.sin(a) * d, p, -Math.cos(a) * d], { e: 1 }); p = q; } });
  const at = [cam.p[0], cam.p[1] * .3, cam.p[2]];
  if (env.stars > .02) draw(stars, at, { em: 1, nofog: 1, tint: g(env.stars) });
  if (env.moon !== 0) draw(moon, [at[0] - 46, at[1] + (env.moony ?? 34), at[2] - 118], { em: 1, nofog: 1, tint: mix3(g(1), env.fog, .55 * (1 - env.stars)) });
  draw(hills, at, { em: 1, nofog: 1, tint: mix3(env.fog, env.top, .55) });
}

// ---- props ----
function house(b, x, z, w, d, h, o = {}) {
  const r = rng(x * 31 + z * 7 + 3 | 0), col = o.c || [H('#f0dcc0'), H('#d8c0c8'), H('#c8d0c0'), H('#e8c8a0')][r() * 4 | 0], rc = o.rc || [H('#a85860'), H('#6a608c'), H('#5a7888'), H('#94604c')][r() * 4 | 0];
  b.push(x, 0, z, 0, o.ry || 0, (r() - .5) * .05);
  b.box(0, 0, 0, w, h * .5, d, { t: 'stone', ts: 2.4, c: g(.85), ao: .55 }); b.box(0, h * .5, 0, w * 1.08, h * .5, d * 1.08, { t: 'timber', ts: h * .5, c: col, tp: [1.03, 1.03], seg: 2.2 }); b.box(0, h * .48, 0, w * 1.12, .16, d * 1.12, { c: H('#4a3030'), t: 'wood' });
  b.roof(0, h, 0, w * 1.28, h * .62, d * 1.35, { t: 'roof', c: rc, gt: 'timber', gc: col, inset: w * .1 });
  b.box(w * (r() > .5 ? .28 : -.28), h * 1.1, -d * .12, .55, h * .62, .55, { t: 'brick', ts: 1.6, ao: .8 });
  const f = d / 2 + .02, F = d * .54 + .05, lit = () => r() < (o.lit ?? .4) ? ['winlit', 1] : ['windark', .15];
  for (const s of w > 3 ? [-.28, .28] : [0]) { const [t, e] = lit(); b.card(s * w, h * .6, F, .85, .95, { t, e }); b.box(s * w, h * .6 - .1, F, 1, .1, .16, { c: H('#5a3c34') }); }
  if (o.door !== 0) { b.card(-w * .2, 0, f + .01, .95, 1.75, { t: 'door', c: o.dc || g(1) }); b.box(-w * .2, 0, f + .12, 1.2, .12, .4, { c: g(.7), t: 'grain' }); const [t, e] = lit(); b.card(w * .24, .75, f, .9, .8, { t, e }); }
  b.pop();
}
function lamp(b, L, x, z, k = 1) { b.box(x, 0, z, .34, .25, .34, { c: IRON, tp: [.6, .6] }); b.lathe(x, .2, z, [[.07, 0], [.05, 2.3]], 5, { c: IRON }); b.box(x, 2.5, z, .28, .4, .28, { c: H('#ffdc88'), e: 1, tp: [1.25, 1.25] }); b.box(x, 2.9, z, .46, .22, .46, { c: IRON, tp: [.15, .15] }); L.push({ p: [x, 2.6, z + .3], r: 7, c: H('#ffb050').map(v => v * 1.25 * k) }); }
function tree(b, x, z, s = 1, dead) { b.lathe(x, 0, z, [[.22 * s, 0], [.13 * s, 1.5 * s], [.05 * s, 2.5 * s]], 5, { c: H('#6a4c48'), t: 'wood' }); if (dead) for (let i = 0; i < 5; i++) b.push(x, (1.1 + i * .28) * s, z, 0, i * 2.4, .9).lathe(0, 0, 0, [[.06 * s, 0], [.015, 1.1 * s]], 4, { c: H('#6a4c48') }).pop(); else for (const a of [0, 1.05, 2.1]) b.push(x, 1.2 * s, z, 0, a, 0).card(0, 0, 0, 2.8 * s, 2.6 * s, { t: 'leaf', n: [0, .8, .6] }).pop(); }
function tomb(b, x, z, h, r) { b.push(x, 0, z, 0, r, r * .3); b.box(0, 0, 0, .7, h, .2, { t: 'grain', c: H('#8c88a4'), ao: .6 }); b.lathe(0, h, 0, [[.35, -.001], [.3, .15], [0, .28]], 6, { t: 'grain', c: H('#8c88a4'), sz: .3 }); b.box(0, 0, .08, .9, .14, .5, { c: H('#6c6880') }); b.pop(); }
function fence(b, x0, x1, z) { for (let x = x0; x <= x1; x += .5) b.box(x, 0, z, .07, 1.15, .07, { c: IRON }).box(x, 1.15, z, .13, .2, .13, { c: IRON, tp: [.05, .05] }); b.box((x0 + x1) / 2, .85, z, x1 - x0, .07, .05, { c: IRON }); b.box((x0 + x1) / 2, .2, z, x1 - x0, .07, .05, { c: IRON }); }
function barrel(b, x, y, z, s = 1) { b.lathe(x, y, z, [[.28 * s, 0], [.36 * s, .4 * s], [.28 * s, .8 * s], [0, .81 * s]], 8, { t: 'plank', uv: [2, 1] }); for (const h of [.15, .62]) b.lathe(x, y + h * s, z, [[.34 * s, 0], [.345 * s, .07 * s]], 8, { c: IRON }); }
function candles(b, L, x, z, h = 1.5, k = 1) { b.lathe(x, 0, z, [[.26, 0], [.06, .1], [.04, h]], 6, { c: GOLD, t: 'metal' }); b.box(x, h, z, .8, .06, .06, { c: GOLD }); for (const s of [-1, 0, 1]) { b.lathe(x + s * .36, h, z, [[.05, 0], [.05, .26], [0, .27]], 5, { c: H('#f8ecd0'), e: .4 }); b.card(x + s * .36, h + .24, z, .13, .27, { t: 'flame', e: 1 }); } L.push({ p: [x, h + .5, z + .3], r: 6.5, c: H('#ffa048').map(v => v * 1.35 * k), f: 1 }); }
export const bagM = () => b => { b.push(0, 0, 0, 0, 0, PI / 2).lathe(0, -.6, 0, [[0, 0], [.1, .08], [.13, .6], [.1, 1.12], [0, 1.2]], 6, { t: 'bread', uv: [2, 4] }).pop(); };
export const bookM = b => { b.box(0, 0, 0, .5, .13, .64, { c: H('#f0e4c4'), t: 'grain' }); b.box(0, .13, 0, .56, .035, .7, { c: H('#b0263c'), f: { t: 'cover' } }); b.box(0, -.035, 0, .56, .035, .7, { c: H('#b0263c') }); b.box(-.27, -.03, 0, .04, .2, .7, { c: H('#8c1c30') }); };
export const donutM = b => { b.lathe(0, 0, 0, [[0, 0], [.13, .02], [.17, .08], [.13, .15], [0, .17]], 8, { c: H('#e0a058'), t: 'grain' }); b.lathe(0, .155, 0, [[.1, 0], [0, .035]], 6, { c: H('#d01c38') }); b.box(.15, .06, .02, .06, .06, .06, { c: H('#e02840') }); };
export const chairM = b => { b.box(0, .4, 0, .6, .1, .55, { c: H('#a03048'), t: 'cloth' }); for (const x of [-.25, .25]) for (const z of [-.22, .22]) b.box(x, 0, z, .07, .42, .07, { c: BROWN }); b.box(0, .5, -.25, .6, .75, .08, { c: BROWN, t: 'wood' }); b.box(0, .58, -.2, .44, .55, .04, { c: H('#a03048'), t: 'cloth' }); };

export function castleSil(b) { // Dreadmoor, seen from outside
  const s = { t: 'stone', ts: 3, c: H('#8078a8'), ao: .5, seg: 3 }, rf = H('#6c4470'), T = (x, z, r, h, q) => { b.lathe(x, 0, z, [[r * 1.15, 0], [r, h * .2], [r * .95, h], [r * 1.25, h + .4], [r * 1.25, h + 1]], 8, { t: 'stone', uv: [4, h / 3], c: H('#8078a8') }); b.lathe(x, h + 1, z, [[r * 1.5, -.1], [r * .5, q * .55], [0, q]], 8, { t: 'roof', uv: [4, 3], c: rf }); b.card(x, h * .75, z + r * 1.02, .55, 1.1, { t: 'winlit', e: 1 }); };
  b.box(0, 0, 0, 11, 6, 7, s); b.roof(0, 6, 0, 12.5, 3.4, 8.5, { t: 'roof', c: rf, gt: 'stone', gc: H('#8078a8') });
  T(-6, 2, 1.7, 9, 4.4); T(6, 2, 1.5, 7, 3.8); T(2.2, -2, 1.5, 13, 5); T(-2.6, -2.5, 1.1, 10.6, 4);
  b.card(0, 0, 3.56, 2, 2.7, { t: 'door' }); for (const x of [-3.4, 3.4]) b.card(x, 2.2, 3.56, 1, 2, { t: 'gothic', e: .8 }); b.card(0, 3.7, 3.56, 1.5, 1.5, { t: 'rose', e: 1 });
}
export function titleSet() {
  const env = dawn(.12, { fn: 22, ff: 75, lights: [{ p: [0, 3, 6], r: 9, c: [.9, .5, .25] }] });
  const st = N(b => { b.push(0, 2.2, -4); castleSil(b); b.pop();
    b.lathe(0, -10, -4, [[26, 0], [15, 8.4], [10.5, 12.1], [0, 12.3]], 14, { t: 'grass', uv: [16, 6], c: g(.85) });
    const r = rng(8); for (let i = 0; i < 16; i++) { const a = r() * 3 - 1.5, d = 14 + r() * 5; tree(b, Math.sin(a) * d, Math.cos(a) * d - 4, 1.4 + r(), i % 3); } for (let i = 0; i < 9; i++) { const a = r() * 2.4 - 1.2; b.push(Math.sin(a) * 12.2, .8, Math.cos(a) * 12.2 - 4); tomb(b, 0, 0, .9, r() - .5); b.pop(); } });
  return { env, draws: [st] };
}

export function hall() {
  const L = [], fires = [], n = {};
  const st = N(b => {
    b.plane(0, 0, -.5, 17, 11, { t: 'flag', ts: 2.6 }); b.plane(1.6, .02, .3, 13, 2.2, { t: 'carpet', ts: 2.2 });
    const w = { t: 'stone', ts: 2.8, c: H('#a89cc8') }; b.quad([-8, 0, -6], [8, 0, -6], [8, 6.5, -6], [-8, 6.5, -6], { ...w, uv: [0, 0, 5.7, 2.3], sub: [10, 4] }); b.quad([-8, 0, 5], [-8, 0, -6], [-8, 6.5, -6], [-8, 6.5, 5], { ...w, uv: [0, 0, 4, 2.3], sub: [7, 4] }); b.quad([8, 0, -6], [8, 0, 5], [8, 6.5, 5], [8, 6.5, -6], { ...w, uv: [0, 0, 4, 2.3], sub: [7, 4] });
    b.box(0, 0, -5.9, 16, 1.1, .16, { t: 'plank', ts: 1.4, c: H('#a07890'), seg: 2 });
    for (const x of [-7.6, -3.1, 1.2, 7.6]) { b.box(x, 0, -5.7, .55, 6.5, .55, { t: 'grain', c: H('#7c7298'), ao: .5 }); b.box(x, 0, -5.7, .8, .4, .8, { t: 'grain', c: H('#7c7298') }); }
    for (let i = 0; i < 4; i++) b.box(-6 + i * 4, 5.9, -.5, .4, .45, 11, { t: 'wood', c: H('#6a4858') });
    b.card(-5.4, 1.5, -5.94, 2, 4, { t: 'gothic', e: .85 }); b.card(-1, 3.6, -5.94, 1.1, 2.2, { t: 'gothic', e: .85 });
    b.box(-4.2, 0, -2.6, 4.4, .3, 2.7, { t: 'flag', ts: 2, c: H('#b8a8d8') });
    b.card(-1, 1.35, -5.78, 1.7, 1.9, { t: 'portrait', c: W1 });
    // organ
    b.box(3.4, 0, -5.1, 2.8, 1.2, 1, { t: 'plank', ts: 1.4, c: H('#c08878') }); b.box(3.4, 1.2, -5.5, 3, .5, .7, { t: 'plank', ts: 1.4, c: H('#c08878') }); b.quad([2.3, 1, -4.35], [4.5, 1, -4.35], [4.5, 1.12, -4.75], [2.3, 1.12, -4.75], { t: 'keys', uv: [0, 0, 2, 1], n: [0, 1, .2] }); b.box(3.4, .92, -4.6, 2.4, .1, .5, { c: H('#6a3c3c') });
    for (let i = 0; i < 11; i++) { const h = 1.6 + Math.abs(i - 5) * .32; b.lathe(2.15 + i * .25, 1.65, -5.5, [[.05, 0], [.105, .16], [.105, h], [.08, h + .02]], 6, { t: 'metal', c: H('#e8c070') }); } b.box(3.4, .4, -3.7, 1.2, .12, .5, { c: H('#a03048') }); b.box(3, 0, -3.7, .1, .4, .4, { c: BROWN }); b.box(3.8, 0, -3.7, .1, .4, .4, { c: BROWN });
    b.card(6.2, .55, -5.6, 1.3, 2.3, { t: 'mirror' });
    b.box(-7.3, 0, .6, .9, .8, 1.6, { t: 'plank', ts: 1.2 }); const r = rng(4); for (let i = 0; i < 9; i++) b.push(-7.3 + r() * .3, .8 + i * .05, .4 + r() * .5, 0, r() * 2, 0).box(0, 0, 0, .4, .04, .3, { c: H('#f0e4c8') }).pop();
    candles(b, L, -6.9, -2.6, 1.6); candles(b, L, 1.5, -4.5, 1.5, .9); candles(b, L, 5, 3.4, 1.4, .8); candles(b, L, -2.6, 3.6, 1.4, .7);
    b.box(7.95, 0, .3, .2, 2.88, 2.2, { c: [.09, .09, .24], e: 1 }); b.box(7.9, 2.9, .3, .4, .35, 2.9, { t: 'grain', c: H('#6c6288') }); for (const z of [-1.0, 1.6]) b.box(7.9, 0, z, .4, 2.95, .32, { t: 'grain', c: H('#6c6288') });
  });
  const cof = [[-1.5, .34], [-.95, .62], [1.5, .38], [1.5, -.38], [-.95, -.62], [-1.5, -.34]], sc = k => cof.map(p => [p[0] * (1 - (1 - k) * .5), p[1] * k]);
  n.coffin = N(b => { b.prism(cof, 0, .62, { t: 'wood', c: H('#6c3444'), top: { c: H('#e8c060') } }); b.prism(sc(.86), .4, .63, { t: 'cloth', c: H('#c02c48') }); b.box(-1.1, .63, 0, .42, .12, .62, { c: H('#f4e8f0'), t: 'cloth' }); }, -4.2, .52, -2.6);
  n.lid = N(b => { b.prism(cof, 0, .16, { t: 'wood', c: H('#7c3c4c') }); b.box(-.4, .16, 0, 1.3, .04, .12, { c: GOLD }); b.box(-.6, .16, 0, .12, .04, .6, { c: GOLD }); }, -4.2, .8, -3.75); n.lid.rx = -1.15;
  n.legs = N(b => { for (const [x, z] of [[-1.1, .35], [-1.1, -.35], [1.2, -.3]]) b.lathe(x, 0, z, [[.05, 0], [.1, .22]], 5, { c: GOLD }); }, -4.2, .3, -2.6);
  n.book = N(bookM, -3.0, .33, -2.2); n.book.ry = .5;
  n.door = N(b => b.box(0, 0, 1.1, .16, 2.9, 2.2, { t: 'door', c: H('#e0a8a0') }), 7.76, 0, -.8);
  n.party = N(b => { const r = rng(3); for (let i = 0; i < 22; i++) { const x = -7.5 + i * .7, y = 4.6 + Math.pow((i % 11 - 5) / 5, 2) * .8; b.quad([x, y, -5.3], [x + .5, y, -5.3], [x + .25, y - .55, -5.3], [x + .25, y - .55, -5.3], { c: [H('#f05068'), H('#f8d050'), H('#60c0a0'), H('#80a0f0')][i % 4], e: .4, n: [0, 0, 1] }); } b.box(5.6, 0, -2.2, 1.7, .85, .9, { t: 'plank', ts: 1.4 }); b.push(5.3, .85, -2.2); donutM(b); b.pop(); b.push(5.6, .85, -2); donutM(b); b.pop(); b.push(5.45, 1.02, -2.1); donutM(b); b.pop(); for (let i = 0; i < 3; i++) { b.push(6.1, .95 + (i > 1 ? .2 : 0), -2.35 + (i % 2) * .26, 0, .4, 0, .8); bagM()(b); b.pop(); } });
  n.party.hide = true;
  const env = { amb: [.36, .32, .52], ld: [-.3, .7, .8], lc: [.34, .32, .46], fog: [.04, .03, .08], fn: 14, ff: 40, lights: L };
  return { env, n, draws: [st, n.coffin, n.lid, n.legs, n.book, n.door, n.party], bounds: [-7.2, 7.3, -4.9, 3.9], camB: [-7.3, 7.3, -5.2, 9], shotFix: 1,
    boxes: [[-6.4, -2, -3.9, -1.1], [1.9, 4.9, -6, -3.2], [-8, -6.7, -.4, 1.6]], circles: [[-6.9, -2.6, .3], [1.5, -4.5, .3], [5, 3.4, .3], [-2.6, 3.6, .3], [6.4, -3.6, .5]], cam: p => ({ p: [p.x * .62 + .2, 3.5, 8.6 + p.z * .25], l: [p.x * .8, 1.15, p.z * .5 - 1.6], f: .82 }) };
}

export function street() {
  const L = [], n = {}, circles = [], env = dawn(.15, { lights: L });
  const st = N(b => {
    const cob = { t: 'cobble', ts: 2.4 }, gr = { t: 'grass', ts: 3.4 };
    b.plane(3.25, 0, .2, 20.5, 6.6, cob); b.plane(39, 0, .2, 41, 6.6, cob); b.plane(31.5, .01, -5.2, 14, 5, cob);
    for (const [x, w] of [[3.25, 20.5], [39, 41]]) { b.plane(x, -.04, -10, w, 16, { ...gr, seg: 2.5 }); b.plane(x, -.04, 8.5, w, 10, { ...gr, seg: 2.5 }); }
    // graveyard + gate
    b.push(-3, 0, -24, 0, 0, 0, .8); castleSil(b); b.pop();
    fence(b, -6, 10.5, -3.6); for (const x of [-1.4, 1.8]) { b.box(x, 0, -3.6, .7, 2.4, .7, { t: 'stone', ts: 2 }); b.box(x, 2.4, -3.6, .9, .2, .9, { c: H('#8c88a4') }); b.lathe(x, 2.6, -3.6, [[.1, 0], [.28, .25], [0, .55]], 6, { c: H('#8c88a4') }); }
    [[-4.6, -5, .9], [-3, -6.4, .8], [3.4, -5, 1], [5, -6.3, .8], [6.4, -4.9, .7], [8.2, -6, .95]].forEach((t, i) => tomb(b, t[0], t[1], t[2], (i % 3 - 1) * .25)); tree(b, -5.6, -7, 1.5, 1); tree(b, 7.4, -8.4, 1.7, 1); 
    lamp(b, L, 4.6, -2.7); b.box(9.1, 0, -2.75, .1, 1, .1, { c: BROWN }); b.box(9.1, .8, -2.75, 1.5, .8, .08, { f: { f: 's_village' }, c: BROWN });
    // river bed and banks
    b.plane(16, -1.35, -4, 5.4, 34, { t: 'mud', ts: 3, seg: 2.2 }); for (const [x, s] of [[13.5, 1], [18.5, -1]]) b.quad([x, -1.4, s > 0 ? 13 : -21], [x, -1.4, s > 0 ? -21 : 13], [x, .02, s > 0 ? -21 : 13], [x, .02, s > 0 ? 13 : -21], { t: 'stone', uv: [0, 0, 12, .6], sub: [16, 1] });
    // bridge
    for (let i = 0; i < 8; i++) { const x0 = 13.2 + i * .7, x1 = x0 + .7, y = x => .62 * Math.sin(clamp((x - 13.2) / 5.6, 0, 1) * PI); b.quad([x0, y(x0) + .02, 2.2], [x1, y(x1) + .02, 2.2], [x1, y(x1) + .02, -1.8], [x0, y(x0) + .02, -1.8], { ...cob, uv: [i * .3, 0, i * .3 + .3, 1.7], sub: [1, 4] });
      for (const z of [2.3, -1.9]) { b.quad([x0, y(x0) - (i > 1 && i < 6 ? .35 : 1.4), z + .02], [x1, y(x1) - (i > 1 && i < 6 ? .35 : 1.4), z + .02], [x1, y(x1) + .55, z + .02], [x0, y(x0) + .55, z + .02], { t: 'stone', uv: [i * .35, 0, i * .35 + .35, .5], n: [0, 0, 1] }); b.push((x0 + x1) / 2, (y(x0) + y(x1)) / 2 + .55, z, 0, 0, Math.atan2(y(x1) - y(x0), .7)).box(0, 0, 0, .78, .12, .4, { c: H('#a8a4bc'), t: 'grain' }).pop(); } }
    // things one finds in a drained river
    b.push(17.4, -1.3, 4.4, 0, .5, .5); b.box(0, .3, 0, .7, .5, .45, { c: H('#a0a8b8'), t: 'metal' }); b.box(.4, .8, 0, .06, .1, .5, { c: H('#d83848') }); for (const x of [-.25, .25]) b.box(x, .1, 0, .1, .2, .4, { c: IRON }); b.pop(); b.push(14.5, -1.32, 3.7, 0, 1, 1.3).box(0, 0, 0, .3, .5, .3, { c: BROWN }).box(.14, 0, 0, .5, .2, .3, { c: BROWN }).pop();
    // the tap
    b.lathe(11.6, 0, -3.5, [[.45, 0], [.4, .14], [.24, .2], [.24, 1.7]], 8, { t: 'metal', c: H('#88a0b0'), uv: [2, 2] }); b.push(11.6, 1.5, -3.5, 0, 0, -PI / 2).lathe(0, -.3, 0, [[.24, 0], [.22, 1.2], [.32, 1.22], [.32, 1.4]], 8, { t: 'metal', c: H('#88a0b0'), uv: [2, 2] }).pop(); b.lathe(12.62, .95, -3.5, [[.2, 0], [.2, .5]], 8, { t: 'metal', c: H('#88a0b0') });
    // houses
    for (const [x, z, w, d, h, o] of [[21.5, -6.2, 3.8, 3.6, 4.2, {}], [26, -9.8, 4, 4, 4.6, {}], [31, -10.4, 4.4, 4, 5.2, { lit: .7 }], [36.2, -9.6, 3.8, 4, 4.4, {}], [40.2, -6.4, 3.4, 3.6, 4.8, {}], [51.5, -6, 3.8, 3.6, 4.6, {}], [56, -6.2, 3.8, 3.6, 4.2, {}], [23, -14, 4, 4, 6, {}], [44, -12, 5, 4, 6.4, {}], [50, -12, 5, 4, 6, {}]]) house(b, x, z, w, d, h, o);
    lamp(b, L, 23.2, -2.9); lamp(b, L, 34.6, -2.8); lamp(b, L, 41.6, 3.3, .8);
    b.box(22, 0, -3.3, 2.2, 1.05, .4, { t: 'stone', ts: 2 }); // cat wall
    b.lathe(30.6, 0, -4.4, [[.95, 0], [.95, .8], [.75, .82], [.72, .3]], 10, { t: 'stone', uv: [5, .5] }); for (const s of [-1, 1]) b.box(30.6 + s * .8, .8, -4.4, .1, 1.4, .1, { c: BROWN }); b.roof(30.6, 2.1, -4.4, 2.3, .7, 1.6, { t: 'roof', c: H('#a85860'), gt: 'white', gc: BROWN }); b.lathe(30.6, .05, -4.4, [[.74, 0], [0, .01]], 8, { c: H('#1c2040') });
    b.box(36.6, 0, -3.5, .1, 1.9, .1, { c: BROWN }); b.box(38, 0, -3.5, .1, 1.9, .1, { c: BROWN }); b.box(37.3, .8, -3.5, 1.7, 1.2, .1, { f: { f: 'notices' }, c: BROWN });
    barrel(b, 39.3, 0, -3.3); barrel(b, 25.4, 0, -4); barrel(b, 24.6, 0, -4.4, .8);
    // bakery
    house(b, 46, -6, 5.4, 3.8, 4.4, { c: H('#f8d8c0'), rc: H('#c05860'), lit: 1 }); b.box(46.4, 2.5, -3.9, 2.4, .9, .1, { f: { f: 's_bakery' }, c: H('#8a3038') }); for (let i = 0; i < 6; i++) b.quad([44 + i * .8, 1.75, -2.9], [44.8 + i * .8, 1.75, -2.9], [44.8 + i * .8, 2.3, -4], [44 + i * .8, 2.3, -4], { c: i % 2 ? H('#f8f0e0') : H('#d84858'), n: [0, .8, .6] }); L.push({ p: [46, 1.7, -2.4], r: 6.5, c: [1.5, .95, .45] });
    b.box(45.4, 0, -2.75, 2.6, .85, .8, { t: 'plank', ts: 1.4 }); const r = rng(9); for (let i = 0; i < 8; i++) { b.push(44.5 + i * .25, .93, -2.75, 0, PI / 2 + (r() - .5) * .3, 0, .6); bagM()(b); b.pop(); }
    for (const x of [44.1, 47.9]) for (const y of [1.55]) b.card(x, y - .6, -3.05, .42, .95, { t: 'garlic', n: [0, .3, 1] });
    // near-side dressing
    for (const [a, c] of [[-6, -1], [4, 11], [20, 26], [34, 40]]) b.box((a + c) / 2, 0, 4.4, c - a, .5, .4, { t: 'stone', ts: 2, c: g(.8), seg: 1.2 });
  });
  n.water = N(b => b.plane(16, 0, -4, 5.1, 34, { t: 'water', ts: 3, seg: 2 }), 0, -.38, 0); n.water.o = { uv: [0, 0] };
  n.wheel = N(b => { b.lathe(0, 0, 0, [[.4, 0], [.5, .06], [.4, .12], [.36, .06], [.4, 0]], 8, { c: H('#e03c48'), t: 'grain' }); b.box(0, .02, 0, .84, .08, .1, { c: H('#e03c48') }); b.box(0, .02, 0, .1, .08, .84, { c: H('#e03c48') }); b.lathe(0, -.25, 0, [[.06, 0], [.06, .33]], 5, { c: IRON }); }, 11.6, 1.95, -3.5);
  n.ducks = N(b => { for (const [x, z, r] of [[15.2, 3.2, .4], [16.1, 3.9, -.5], [15.7, 5, 2]]) { b.push(x, 0, z, 0, r, 0); b.lathe(0, .06, 0, [[.05, 0], [.2, .12], [.16, .24], [0, .28]], 6, { c: H('#f0ece0'), sz: 1.4 }); b.lathe(0, .3, .2, [[.06, 0], [.1, .1], [0, .2]], 6, { c: H('#3c8c64') }); b.box(0, .36, .33, .09, .04, .14, { c: H('#f0a030') }); b.pop(); } }, 0, -.42, 0);
  n.wall = N(b => { const r = rng(6), m = bagM(); for (let j = 0; j < 5; j++) for (let i = 0; i < 9 - (j % 2); i++) { b.push(49.4 + (r() - .5) * .3, .16 + j * .27, -2.6 + i * .72 + (j % 2) * .36, 0, PI / 2 + (r() - .5) * .3, (r() - .5) * .1, 1.15); m(b); b.pop(); } for (const z of [-1.8, .3, 2.4]) b.push(49.05, 1.35, z, 0, -PI / 2.6, 0).card(0, -.7, 0, .5, 1, { t: 'garlic', n: [0, .4, 1] }).pop(); });
  for (const [x, z, r] of [[4.6, -2.7, .35], [23.2, -2.9, .35], [34.6, -2.8, .35], [41.6, 3.3, .35], [9.1, -2.75, .3], [39.3, -3.3, .45], [11.6, -3.4, .8]]) circles.push([x, z, r]);
  const gy = x => x > 13.2 && x < 18.8 ? .62 * Math.sin((x - 13.2) / 5.6 * PI) : 0;
  return { env, n, circles, boxes: [[44, 46.8, -3.4, -2.2], [12.4, 19.6, -9, -1.55], [12.4, 19.6, 1.95, 9]], draws: [st, n.water, n.wheel, n.ducks, n.wall], bounds: [-2.6, 48.2, -2.7, 3], height: (x) => gy(x), sky: 1,
    cam: p => { const sq = clamp(1 - Math.abs(p.x - 31) / 8, 0, 1), br = clamp(1 - Math.abs(p.x - 15) / 5, 0, 1); return { p: [p.x + .8 - br * 2.2, 3.5 + sq * 1.1 - br * .5, p.z * .35 + 8.8 + sq * 1.6], l: [p.x + 1.1, 1.3, p.z * .4 - 1.4], f: .84 }; } };
}

export function roofs() { // reusable tiles for the flight
  const n = {}, r = rng(21);
  n.h = [0, 1, 2, 3].map(i => mesh(b => house(b, 0, 0, 4.4 + i * .3, 4.2, 4.6 + i * .5, { lit: .5, door: 0, ry: (i % 2) * PI / 2 })));
  n.chim = mesh(b => { b.box(0, -8, 0, 1.25, 8, 1.25, { t: 'brick', ts: 1.7, skip: 'b' }); b.box(0, 0, 0, 1.5, .3, 1.5, { t: 'grain', c: H('#a87870') }); for (const s of [-1, 1]) b.lathe(s * .32, .3, 0, [[.2, 0], [.15, .5]], 6, { c: H('#c07050') }); });
  n.line = mesh(b => { for (const s of [-1, 1]) b.lathe(s * 4.2, -9, 0, [[.1, 0], [.07, 9.3]], 5, { c: BROWN }); b.box(0, 0, 0, 8.4, .04, .04, { c: H('#c8b8a0') }); for (let i = 0; i < 7; i++) b.card(-3.4 + i * 1.13, -1.05, .02, .52, 1.1, { t: 'garlic', n: [0, .4, 1], e: .15 }); });
  n.pants = mesh(b => { for (const s of [-1, 1]) b.lathe(s * 4.2, -9, 0, [[.1, 0], [.07, 9.3]], 5, { c: BROWN }); b.box(0, 0, 0, 8.4, .04, .04, { c: H('#c8b8a0') }); for (let i = 0; i < 4; i++) { const x = -3 + i * 2, c = [H('#f0f0e8'), H('#e87888'), H('#80a8e0'), H('#f0d060')][i]; if (i % 2) { b.card(x, -.55, 0, .9, .55, { c, t: 'cloth' }); for (const s of [-1, 1]) b.card(x + s * .24, -1.2, 0, .4, .68, { c, t: 'cloth' }); } else { b.card(x, -1.05, 0, .8, 1.05, { c, t: 'cloth' }); for (const s of [-1, 1]) b.push(x + s * .5, -.35, 0, 0, 0, s * .4).card(0, -.15, 0, .5, .32, { c, t: 'cloth' }).pop(); } } });
  n.moth = mesh(b => { for (const s of [-1, 1]) b.quad([0, -.05, 0], [s * .3, -.2, 0], [s * .34, .2, 0], [0, .08, 0], { c: H('#fff0b0'), e: 1, n: [0, 0, 1] }); b.box(0, -.12, 0, .08, .26, .08, { c: H('#e8b060'), e: .8 }); });
  n.ground = mesh(b => b.plane(0, 0, 0, 60, 24, { t: 'cobble', ts: 3, seg: 3, c: g(.7) }));
  n.tower = mesh(b => { b.box(0, -6, 0, 6, 17, 6, { t: 'stone', ts: 3.4, c: H('#c8b8c0') }); b.lathe(0, 11, 0, [[5, 0], [2, 4], [0, 9]], 4, { t: 'roof', uv: [8, 5], c: H('#6a608c') }); b.card(0, 5.6, 3.05, 3.8, 3.8, { t: 'clock', e: .8 }); b.box(0, -9, 1, 18, 9, 7, { t: 'stone', ts: 3.4, c: H('#c8b8c0') }); b.roof(0, 0, 1, 19, 3.4, 8.4, { t: 'roof', c: H('#6a608c'), gt: 'stone' }); });
  return n;
}

export function libExt() {
  const L = [], n = {}, env = dawn(.8, { lights: L, moon: 1, moony: 14 });
  const st = N(b => {
    b.plane(0, 0, 1, 20, 9, { t: 'cobble', ts: 2.4 }); b.plane(0, -.04, -4, 60, 26, { t: 'grass', ts: 3.6, seg: 3 });
    const s = { t: 'stone', ts: 2.8, c: H('#dccccc') }; b.box(0, 0, -8, 13, 5, 6, { ...s, ao: .7 }); b.box(0, 5, -8, 13.6, .4, 6.6, { t: 'grain', c: H('#c8b8bc') }); b.roof(0, 5.4, -8, 14, 2.4, 7.4, { t: 'roof', c: H('#6a608c'), gt: 'stone' });
    b.box(0, 5, -8, 3.6, 6.5, 3.6, s); b.lathe(0, 11.5, -8, [[3, 0], [1.2, 2.4], [0, 5]], 4, { t: 'roof', uv: [6, 4], c: H('#6a608c') }); b.card(0, 8.2, -6.17, 2.6, 2.6, { t: 'clock', e: .8 });
    for (let i = 0; i < 4; i++) b.box(0, i * .16, -4.5 - i * .18, 5.4 - i * .3, .16, 2 - i * .36, { t: 'grain', c: H('#b4a8b4') });
    b.box(0, 3.5, -4.7, 5, .55, 1.3, { t: 'grain', c: H('#c8b8bc'), f: { f: 's_library' } }); b.quad([-2.6, 4.05, -4.05], [2.6, 4.05, -4.05], [0, 5.3, -4.05], [0, 5.3, -4.05], { t: 'grain', c: H('#c8b8bc') }); b.card(0, 4.2, -4.02, .75, .75, { t: 'rose', e: .8 });
    for (const x of [-2, 2]) { b.lathe(x, .5, -4.4, [[.32, 0], [.25, .15], [.21, 2.8], [.32, 3]], 8, { t: 'grain', c: H('#d8c8cc') }); }
    for (const x of [-4.6, 4.6]) b.card(x, 1.3, -4.97, 1.4, 2.8, { t: 'gothic', e: .75 });
    b.box(0, .6, -5.02, 2.3, 2.75, .1, { t: 'grain', c: H('#7a6878') }); b.box(0, .62, -4.98, 1.9, 2.5, .06, { c: [.02, .02, .05], e: 1 });
    b.box(-3.9, 0, -2.9, 1.2, 1, 1.2, { t: 'stone', ts: 2 }); b.box(-3.9, 1, -2.9, 1.4, .14, 1.4, { t: 'grain', c: H('#a8a0b4') });
    b.box(3.4, 0, -2.4, .12, 1.7, .12, { c: BROWN }); b.box(3.4, .7, -2.33, 1.3, 1.3, .1, { f: { f: 's_welcome' }, c: BROWN });
    b.quad([-.8, .655, -4.15], [.8, .655, -4.15], [.8, .655, -4.8], [-.8, .655, -4.8], { t: 's_mat' });
    lamp(b, L, -6, -1.6); lamp(b, L, 5.6, -1.9); tree(b, -8.4, -5, 1.8); tree(b, 8.6, -5.4, 2); tree(b, 10, 1, 1.4); tree(b, -9.5, .5, 1.5); for (const s of [-1, 1]) fence(b, s > 0 ? 6.6 : -12, s > 0 ? 12 : -6.6, -4.2);
  });
  n.dL = N(b => b.box(.47, 0, 0, .94, 2.5, .1, { t: 'door', c: H('#d08890') }), -.95, .62, -4.9); n.dR = N(b => b.box(-.47, 0, 0, .94, 2.5, .1, { t: 'door', c: H('#d08890') }), .95, .62, -4.9);
  return { env, n, draws: [st, n.dL, n.dR], sky: 1, bounds: [-6.5, 6.5, -4.3, 3.6], boxes: [[-4.7, -3.1, -3.7, -2.1], [-6.6, -2.5, -9, -3.55], [2.5, 6.6, -9, -3.55]], circles: [[3.4, -2.4, .5], [-6, -1.6, .35], [5.6, -1.9, .35]], height: (x, z) => Math.abs(x) < 2.6 ? clamp((-3.45 - z) * .8, 0, .64) : 0, cam: p => ({ p: [p.x * .55, 3, 7.2 + p.z * .3], l: [p.x * .7, 1.9, -2.4 + p.z * .3], f: .84 }) };
}

export function libInt() {
  const L = [], n = {};
  const st = N(b => {
    b.plane(0, 0, -1, 15, 20, { t: 'check', ts: 2.6 }); b.plane(0, .02, .6, 2.4, 13, { t: 'carpet', ts: 2.4 });
    const w = { t: 'wallp', c: H('#d0b0d0') }; b.quad([-7.4, 0, -10], [7.4, 0, -10], [7.4, 8, -10], [-7.4, 8, -10], { ...w, uv: [0, 0, 7, 4], sub: [9, 5] }); b.quad([7.4, 0, 9], [-7.4, 0, 9], [-7.4, 8, 9], [7.4, 8, 9], { ...w, uv: [0, 0, 7, 4], sub: [9, 5] }); b.card(0, 0, 8.9, 2.2, 3, { t: 'door', n: [0, 0, -1] });
    for (const s of [-1, 1]) { b.quad(s < 0 ? [-7.4, 0, 9] : [7.4, 0, -10], s < 0 ? [-7.4, 0, -10] : [7.4, 0, 9], s < 0 ? [-7.4, 8, -10] : [7.4, 8, 9], s < 0 ? [-7.4, 8, 9] : [7.4, 8, -10], { ...w, uv: [0, 0, 9, 4], sub: [12, 5] });
      for (let i = 0; i < 5; i++) { b.box(s * 6.9, 0, -7.8 + i * 3.4, .9, 4.6, 3.1, { t: 'books', ts: 2.3, seg: 1.6 }); b.box(s * 6.9, 4.6, -7.8 + i * 3.4, 1.1, .2, 3.3, { t: 'wood', c: BROWN }); b.box(s * 6.9, 0, -6.1 + i * 3.4, 1.05, 4.8, .22, { t: 'wood', c: BROWN }); }
      for (let i = 0; i < 2; i++) { b.box(s * 4.6, 0, .6 + i * 3.2, 2.6, 2.3, .8, { t: 'books', ts: 2.3, seg: 1.3 }); b.box(s * 4.6, 2.3, .6 + i * 3.2, 2.8, .14, 1, { t: 'wood', c: BROWN }); for (const e of [-1, 1]) b.box(s * 4.6 + e * 1.36, 0, .6 + i * 3.2, .12, 2.4, .95, { t: 'wood', c: BROWN }); }
      b.box(s * 4.6, 0, -9.6, 3.4, 5, .7, { t: 'books', ts: 2.4 }); b.box(s * 2.6, 0, -9.6, .3, 6, .8, { t: 'wood', c: BROWN }); }
    b.card(0, 3, -9.93, 4.4, 4.4, { t: 'rose', e: .75 });
    b.box(0, 0, -6.4, 3.6, 1, 1, { t: 'plank', ts: 1.3, c: H('#d09080') }); b.box(0, 1, -6.4, 3.9, .1, 1.2, { t: 'wood', c: H('#8a4c44') }); b.box(-1.3, 1.1, -6.5, .5, .5, .5, { t: 'books', ts: .9 }); b.box(1.45, 1.1, -6.4, .3, .1, .3, { c: GOLD }); b.lathe(1.45, 1.2, -6.4, [[.04, 0], [.04, .3]], 5, { c: GOLD }); b.lathe(1.45, 1.48, -6.4, [[.26, 0], [.12, .22]], 6, { c: H('#50b080'), e: .8 }); L.push({ p: [1.45, 1.9, -5.8], r: 6, c: [.8, 1, .6] });
    candles(b, L, -3, -7.6, 1.6); candles(b, L, 3.2, -7.6, 1.6); candles(b, L, -2, 3, 1.4, .8); L.push({ p: [0, 4.4, -8], r: 9, c: [.7, .5, .6] });
    b.lathe(3.4, 0, -2.4, [[.35, 0], [.08, .1], [.06, .7]], 6, { c: GOLD }); b.lathe(3.4, .7, -2.4, [[0, 0], [.34, .16], [.45, .45], [.34, .75], [0, .9]], 8, { c: H('#6898c0'), t: 'grain' }); b.lathe(3.4, .95, -2.4, [[.44, 0], [.47, .2], [.42, .35]], 5, { arc: [-1, 1.3], c: H('#78b070'), t: 'grain' });
    const r = rng(2); for (let i = 0; i < 4; i++) b.push(-3.2 + r(), 0, -3.2 + r(), 0, r() * 3, 0).box(0, 0, 0, .55, .5 + r() * .4, .42, { t: 'books', ts: 1 }).pop();
  });
  n.fly = [0, 1, 2, 3, 4, 5].map(i => { const c = [H('#c04058'), H('#5080b0'), H('#d0a050'), H('#60a070')][i % 4]; const k = N(null, 0, 0, 0); for (const s of [-1, 1]) k.add(N(b => { b.box(s * .16, 0, 0, .32, .03, .42, { c }); b.box(s * .15, .03, 0, .28, .03, .36, { c: H('#f4ead0') }); })); return k; });
  n.blind = N(b => { b.box(0, 0, 0, 4.8, 4.8, .06, { c: H('#5a3050'), t: 'cloth' }); }, 0, 7.6, -9.8); n.blind.hide = true;
  const env = { amb: [.42, .36, .5], ld: [.1, .7, .8], lc: [.32, .28, .34], fog: [.06, .03, .08], fn: 14, ff: 44, lights: L };
  return { env, n, draws: [st, ...n.fly, n.blind], free: 1, bounds: [-2.8, 2.8, -5.2, 7.4], camB: [-3, 3, -9.3, 8.5], boxes: [], circles: [[3.4, -2.4, .6], [-2.8, -2.7, .8], [-2, 3, .3]], cam: p => ({ p: [p.x * .5, 3.1, Math.min(8.4, p.z + 5.8)], l: [p.x * .7, 1.5, p.z - 2.4], f: .86 }) };
}
