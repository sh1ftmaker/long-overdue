// The stage manager: input, main loop, camera, dialogue, cutscene helpers.
import { initGL, beginFrame, drawMesh, project, view, mesh, trs, ident, mul, lerp, clamp, ease, hex, N } from './engine.js';
import { makeTextures } from './tex.js';
import { text, wrap, measure } from './font.js';
import { Actor, CAST, drawShadow, angd } from './actors.js';
import { backdrop } from './worlds.js';
import * as A from './audio.js';
const PI = Math.PI;

export const G = {
  mode: 'boot', t: 0, area: null, actors: [], player: null, cam: { p: [0, 3, 9], l: [0, 1, 0], f: .84 }, camTo: null, drift: 0, shake: 0,
  jobs: [], skip: false, bars: 0, barsTo: 0, fade: { a: 1, c: '#08060f' }, dlg: null, menu: null, chat: null, toast: null, pops: [], parts: [],
  met: new Set(), stats: { t: 0, moths: 0, bumps: 0, extras: 0 }, clock: null, goal: null, obj: '', hits: [], overlay: null, items: [], snap: null, talker: null, coarse: matchMedia('(pointer:coarse)').matches,
};
export const cast = {};
let glc, uic, cx, W, H, safe = [0, 0, 0, 0], poofM, last = 0;

// ---------- input ----------
const keys = {}, KM = { ArrowUp: 'u', KeyW: 'u', ArrowDown: 'd', KeyS: 'd', ArrowLeft: 'l', KeyA: 'l', ArrowRight: 'r', KeyD: 'r' };
export const inp = { x: 0, y: 0, a: false, nav: 0, esc: false, touch: false, stick: null, pad: {} };
function bindInput() {
  addEventListener('keydown', e => { if (e.metaKey || e.ctrlKey) return; A.initAudio(); if (KM[e.code]) { keys[KM[e.code]] = 1; if (!e.repeat) { if (KM[e.code] === 'u') inp.nav = -1; if (KM[e.code] === 'd') inp.nav = 1; } e.preventDefault(); inp.touch = false; }
    if (!e.repeat && ['Space', 'Enter', 'KeyE', 'KeyZ'].includes(e.code)) { inp.a = true; e.preventDefault(); inp.touch = false; } if (e.code === 'Escape' || e.code === 'KeyX') inp.esc = true; if (e.code === 'KeyM' && !e.repeat) A.setMuted(!A.isMuted()); });
  addEventListener('keyup', e => { if (KM[e.code]) keys[KM[e.code]] = 0; }); addEventListener('blur', () => { for (const k in keys) keys[k] = 0; inp.stick = null; });
  const pos = e => [e.clientX / innerWidth * W, e.clientY / innerHeight * H];
  uic.addEventListener('pointerdown', e => { e.preventDefault(); A.initAudio(); const [x, y] = pos(e); if (e.pointerType !== 'mouse') inp.touch = true;
    for (let i = G.hits.length; i--;) { const h = G.hits[i]; if (x >= h.x && x <= h.x + h.w && y >= h.y && y <= h.y + h.h) { h.fn(); return; } }
    if (inp.touch && (G.mode === 'play' || G.mode === 'flight') && !G.dlg && !inp.stick && (G.mode === 'flight' || x < W * .62)) { inp.stick = { id: e.pointerId, x, y, dx: 0, dy: 0 }; return; }
    if (!G.menu) inp.a = true; });
  addEventListener('pointermove', e => { const s = inp.stick; if (!s || s.id !== e.pointerId) return; const [x, y] = pos(e), R = 26; let dx = x - s.x, dy = y - s.y; const d = Math.hypot(dx, dy); if (d > R) { s.x += dx * (1 - R / d); s.y += dy * (1 - R / d); dx *= R / d; dy *= R / d; } s.dx = dx / R; s.dy = dy / R; });
  for (const n of ['pointerup', 'pointercancel']) addEventListener(n, e => { if (n === 'pointerup') A.initAudio(); if (inp.stick?.id === e.pointerId) inp.stick = null; });
  addEventListener('contextmenu', e => e.preventDefault()); document.addEventListener('gesturestart', e => e.preventDefault());
}
function pollInput() {
  let x = (keys.r || 0) - (keys.l || 0), y = (keys.d || 0) - (keys.u || 0);
  if (inp.stick) { x = inp.stick.dx; y = inp.stick.dy; if (Math.hypot(x, y) < .2) x = y = 0; }
  const p = [...(navigator.getGamepads?.() || [])].find(Boolean);
  if (p) { const b = p.buttons.map(q => q.pressed), P = inp.pad, ax = p.axes; if (Math.hypot(ax[0], ax[1]) > .25) { x = ax[0]; y = ax[1]; } if (b[14]) x = -1; if (b[15]) x = 1; if (b[12]) y = -1; if (b[13]) y = 1; if ((b[0] && !P[0]) || (b[9] && !P[9])) { inp.a = true; A.initAudio(); } if (b[8] && !P[8]) inp.esc = true; const n = y < -.6 ? -1 : y > .6 ? 1 : 0; if (n && n !== P.n) inp.nav = n; P.n = n; for (const i of [0, 8, 9]) P[i] = b[i]; }
  const d = Math.hypot(x, y); if (d > 1) { x /= d; y /= d; } inp.x = x; inp.y = y;
}
const take = k => { const v = inp[k]; inp[k] = k === 'nav' ? 0 : false; return v; };

// ---------- timing jobs; skipping a scene finishes them all at once ----------
function job(step, finish) { if (G.skip) { finish(); return Promise.resolve(); } return new Promise(r => G.jobs.push({ step, finish: () => { finish(); r(); }, r })); }
export const tween = (d, fn, e = ease) => { let t = 0; return job(dt => { t += dt; fn(e(Math.min(1, t / d))); return t >= d; }, () => fn(1)); };
export const wait = d => tween(d, () => {});
export const until = f => new Promise(r => G.jobs.push({ step: f, finish: r, r, keep: 1 }));
export const fade = (a, d = .5, c = G.fade.c) => { const s = G.fade.a; G.fade.c = c; return tween(d, t => G.fade.a = lerp(s, a, t)); };
export const walk = (a, x, z, sp = 2.4, face) => { a.tr = Math.atan2(x - a.x, z - a.z); return job(dt => { const dx = x - a.x, dz = z - a.z, d = Math.hypot(dx, dz), s = sp * dt; a.v = sp; if (d <= s) return true; a.x += dx / d * s; a.z += dz / d * s; a.y = ground(a); return false; }, () => { a.x = x; a.z = z; a.y = ground(a); a.v = 0; if (face !== undefined) a.tr = face; }); };
export const ground = a => a.fly ? a.y : (G.area?.height?.(a.x, a.z) ?? 0) + (a.lift || 0);

// ---------- camera ----------
export function cam(p, l, f = .8, d = 0) {
  G.autoSh = null; G.drift = .012; if (!d) { G.cam = { p: [...p], l: [...l], f }; G.camTo = null; return Promise.resolve(); }
  const c = G.cam, P = [...c.p], L = [...c.l], F = c.f; G.drift = 0; return tween(d, t => { G.cam = { p: P.map((v, i) => lerp(v, p[i], t)), l: L.map((v, i) => lerp(v, l[i], t)), f: lerp(F, f, t) }; });
}
let side = 1;
const blocks = (q, c, l) => { const dx = l[0] - c[0], dz = l[2] - c[2], L = dx * dx + dz * dz || 1, qx = q.x - c[0], qz = q.z - c[2], t = (qx * dx + qz * dz) / L, d = Math.hypot(qx - dx * clamp(t, 0, 1), qz - dz * clamp(t, 0, 1)); return Math.hypot(qx, qz) < .95 || (t > 0 && t < .82 && d < (q.fly ? .5 : .28 + q.shadow * .45)); };
export function shot(a, k = 1, off) { // close-up: tries a few angles and keeps the clearest one
  const free = G.area.free && a.z < -2.8, f0 = angd(0, a.tr); if (!free && Math.abs(f0) > 1.3) a.tr = a.rot = (G.area.camB && Math.abs(a.x) > 1.5 ? -Math.sign(a.x) : Math.sign(f0)) * 1.12; // actors cheat out towards the audience
  const hy = a.y + (a.fly ? .1 : a.h * .86), d = (a.fly ? 1.7 : 1.15 + a.h * .6) * k, B = G.area.camB; let best = null;
  for (const o of off !== undefined ? [off] : [.4 * side, -.4 * side, .75 * side, -.75 * side, .1, 1.1, -1.1]) {
    let an = a.tr + o; if (!free && Math.abs(angd(0, an)) > 1.05) continue;
    const cr = Math.cos(an), sr = Math.sin(an), sh = Math.sign(o) * .2, p = [a.x + sr * d - cr * sh, hy + .08, a.z + cr * d + sr * sh], l = [a.x - cr * sh, hy - (a.fly ? .16 : .13 + a.h * .09), a.z + sr * sh];
    const sc = G.actors.filter(q => q !== a && !q.hide && blocks(q, p, [a.x, 0, a.z])).length * 5 + Math.abs(o) + (B && (p[0] < B[0] || p[0] > B[1] || p[2] < B[2] || p[2] > B[3]) ? 9 : 0); if (!best || sc < best.sc) best = { p, l, sc };
  }
  if (!best) { const sr = Math.sin(clamp(f0, -.8, .8)), cr = Math.cos(clamp(f0, -.8, .8)); best = { p: [a.x + sr * d, hy + .08, a.z + cr * d], l: [a.x, hy - .3, a.z] }; }
  G.cam = { p: best.p, l: best.l, f: .72 }; G.drift = .02; G.camTo = null; side = -side;
}

// ---------- talk ----------
export function say(a, s, c) {
  if (typeof a === 'string') a = cast[a]; if (G.skip) return Promise.resolve();
  if (c === undefined && G.mode === 'cut' && a && !a.hide && G.autoSh !== a) { shot(a); G.autoSh = a; }
  G.talker = a; return new Promise(r => { G.dlg = { a, s, n: 0, r, t: 0 }; });
}
export const narr = s => say({ narr: 1, col: '#c8c0dc', voice: null }, s, 0);
export function choose(opts, o = {}) { if (G.skip) return Promise.resolve(0); return new Promise(r => { G.menu = { opts, sel: 0, r, ...o }; A.sfx('sel'); }); }
export const chat = (a, s, d = 2.6) => { G.chat = { a: cast[a], s, t: d, n: 0 }; };
export function meet(id, name) { if (G.met.has(id)) return; G.met.add(id); A.sfx('friend'); G.toast = { t: 3.4, a: 'NEW ACQUAINTANCE', b: name }; }
export const pop = (s, p, col = '#fff', k = 2) => G.pops.push({ s, p, col, k, t: 0 });
export function poof(x, y, z, n = 14, c = [.75, .65, .9], v = 2) { for (let i = 0; i < n; i++) { const a = Math.random() * 6.28, b = Math.random() * 2 - .6, s = v * (.4 + Math.random() * .7); G.parts.push({ p: [x, y, z], v: [Math.cos(a) * s, b * s, Math.sin(a) * s], l: .5 + Math.random() * .5, t: 0, s: .16 + Math.random() * .2, c, tx: 0 }); } }
export function sparkle(x, y, z, c = [1, .9, .5]) { G.parts.push({ p: [x, y, z], v: [0, .5, 0], l: .7, t: 0, s: .09 + Math.random() * .07, c, tx: 1 }); }
export async function cut(fn) { const was = G.mode; G.mode = 'cut'; G.barsTo = 1; G.skip = false; if (G.player) G.player.v = 0; inp.a = false; await fn(); G.skip = false; G.barsTo = 0; G.autoSh = null; G.talker = null; G.drift = 0; G.mode = was; inp.a = inp.esc = false; const e = G.pend; G.pend = null; e?.(); }
export function load(area, actors, player) { G.area = area; G.actors = actors; G.player = player || null; G.items = []; G.goal = null; G.jobs = G.jobs.filter(j => j.keep); G.parts = []; G.chat = null; G.camTo = null; area.trig = []; area.inter = []; for (const a of actors) { a.hide = false; a.v = 0; a.pose = 'idle'; a.mood = 0; a.y = a.fly ? a.y : ground(a); a.lift = a.lift || 0; } }
export const play = () => new Promise(r => { G.mode = 'play'; G.endPlay = () => { G.endPlay = null; G.pend = r; }; /* resolved once the running scene has fully wrapped up */ const c = G.area.cam(G.player); G.cam = { p: [...c.p], l: [...c.l], f: c.f }; });
export function inter(o) { G.area.inter.push({ r: 1.5, ...o }); return o; }

// ---------- update ----------
function movePlayer(dt) {
  const p = G.player, a = G.area; if (!p || p.fly) return; const sp = Math.hypot(inp.x, inp.y) * (G.speed || 4), y = view.yaw;
  if (sp > .1) { const mx = inp.x * Math.cos(y) + inp.y * Math.sin(y), mz = -inp.x * Math.sin(y) + inp.y * Math.cos(y); p.tr = Math.atan2(mx, mz); const l = Math.hypot(mx, mz); p.x += mx / l * sp * dt; p.z += mz / l * sp * dt; }
  p.v = sp; const b = a.bounds, R = .32; p.x = clamp(p.x, b[0], a.maxX ?? b[1]); p.z = clamp(p.z, b[2], b[3]);
  for (const [x0, x1, z0, z1] of a.boxes || []) { const nx = clamp(p.x, x0, x1), nz = clamp(p.z, z0, z1), dx = p.x - nx, dz = p.z - nz, d = Math.hypot(dx, dz); if (d < R) { if (d > 0) { p.x = nx + dx / d * R; p.z = nz + dz / d * R; } else { const e = [[p.x - x0, -1, 0], [x1 - p.x, 1, 0], [p.z - z0, 0, -1], [z1 - p.z, 0, 1]].sort((q, w) => q[0] - w[0])[0]; p.x += e[1] * (e[0] + R); p.z += e[2] * (e[0] + R); } } }
  for (const [x, z, r] of [...(a.circles || []), ...G.actors.filter(q => q !== p && !q.fly && !q.hide && !q.soft).map(q => [q.x, q.z, q.shadow])]) { const dx = p.x - x, dz = p.z - z, d = Math.hypot(dx, dz) || 1, m = r + R; if (d < m) { p.x = x + dx / d * m; p.z = z + dz / d * m; } }
  p.y = ground(p); const st = Math.floor(p.ph / PI); if (sp > .5 && st !== p.st) { p.st = st; A.sfx('step'); }
}
function update(dt) {
  G.t += dt; if (G.mode !== 'title' && G.mode !== 'end') G.stats.t += dt; pollInput();
  // dialogue and menus eat the button first
  if (G.menu) { const m = G.menu, n = take('nav'); if (n) { m.sel = (m.sel + n + m.opts.length) % m.opts.length; A.sfx('sel'); } if (take('a')) pick(m.sel); }
  else if (G.dlg) { const d = G.dlg, o = d.n | 0; if (d.hold > 0) d.hold -= dt; else d.n = Math.min(d.s.length, d.n + dt * 48);
    for (let i = o; i < (d.n | 0); i++) { const ch = d.s[i]; if (/[a-z]/i.test(ch) && i % 3 === 0 && d.a.voice) A.blip(ch, d.a.voice); if (/[.!?,]/.test(ch) && d.s[i + 1] === ' ') { d.n = i + 1; d.hold = ch === ',' ? .07 : .17; break; } }
    if (take('a')) { if (d.n < d.s.length - 1) { d.n = d.s.length; } else { G.dlg = null; G.talker = null; d.r(); } } }
  if (take('esc') && G.mode === 'cut') doSkip();
  G.talking = G.dlg && G.dlg.n > 0 && G.dlg.n < G.dlg.s.length ? G.dlg.a : null;
  for (const j of [...G.jobs]) if (j.step(dt)) { const i = G.jobs.indexOf(j); if (i >= 0) { G.jobs.splice(i, 1); j.finish(); } }
  if (G.mode === 'play') { movePlayer(dt);
    let best = null, bd = 9; for (const i of G.area.inter) { if (i.off) continue; const d = Math.hypot(i.x - G.player.x, i.z - G.player.z); if (d < i.r && d < bd) { best = i; bd = d; } } G.near = best;
    for (const t of G.area.trig) if (!t.off && t.test(G.player)) { t.off = true; if (t.free) t.fn(); else cut(t.fn); break; }
    if (G.mode === 'play' && best && take('a')) { A.sfx('ok'); best.used || best.goal || (G.stats.extras++, best.used = 1); G.near = null; cut(() => best.fn(best)); }
    const c = G.area.cam(G.player), k = 1 - Math.exp(-5 * dt); for (let i = 0; i < 3; i++) { G.cam.p[i] = lerp(G.cam.p[i], c.p[i], k); G.cam.l[i] = lerp(G.cam.l[i], c.l[i], k); } G.cam.f = lerp(G.cam.f, c.f, k);
  } else G.near = null;
  if (G.drift) for (let i = 0; i < 3; i++) G.cam.p[i] += (G.cam.l[i] - G.cam.p[i]) * G.drift * dt;
  G.area?.update?.(dt);
  const b = cast.brenda, pl = G.player; if (b && pl && G.actors.includes(b) && !b.free) { const tx = pl.x - Math.cos(G.t * .5) * .1 - .78, tz = pl.z + .25, ty = pl.y + 1.72, k = 1 - Math.exp(-(G.mode === 'play' ? 3.2 : 6) * dt), dx = tx - b.x; b.v = clamp(Math.abs(dx) * 2, 0, 3); b.x += dx * k; b.z += (tz - b.z) * k; b.y += (ty - b.y) * k; b.tr = G.mode === 'cut' ? Math.atan2(pl.x + Math.sin(pl.tr) * 2 - b.x, pl.z + Math.cos(pl.tr) * 2 - b.z) : pl.tr; }
  for (const a of G.actors) { if (G.mode === 'cut' && !G.jobs.length && a === pl) a.v = 0; a.update(dt, G.talking === a || (G.chat && G.chat.a === a && G.chat.n < G.chat.s.length)); if (a !== pl && !a.fly && !a.walking && !G.jobs.length) a.v = 0; }
  for (const p of G.parts) { p.t += dt; for (let i = 0; i < 3; i++) p.p[i] += p.v[i] * dt; p.v = p.v.map(v => v * (1 - 2 * dt)); } G.parts = G.parts.filter(p => p.t < p.l);
  for (const p of G.pops) p.t += dt; G.pops = G.pops.filter(p => p.t < 1.2); if (G.toast && (G.toast.t -= dt) < 0) G.toast = null;
  if (G.chat) { const c = G.chat, o = c.n | 0; c.n = Math.min(c.s.length, c.n + dt * 50); if ((c.n | 0) !== o && (c.n | 0) % 3 === 0 && c.a?.voice) A.blip(c.s[c.n | 0] || 'a', c.a.voice); if ((c.t -= dt) < 0) G.chat = null; }
  G.bars = lerp(G.bars, G.barsTo, 1 - Math.exp(-9 * dt)); G.shake = Math.max(0, G.shake - dt * 1.6);
}
function pick(i) { const m = G.menu; G.menu = null; A.sfx('ok'); m.r(i); }
function doSkip() { if (G.mode !== 'cut' || G.noskip) return; G.skip = true; if (G.dlg) { const d = G.dlg; G.dlg = null; d.r(); } if (G.menu) { const m = G.menu; G.menu = null; m.r(0); } G.pops = []; for (const j of G.jobs.splice(0)) j.keep ? G.jobs.push(j) : j.finish(); }

// ---------- render ----------
const drawAt = (m, p, o) => drawMesh(m, trs(...p), o);
export function render() {
  const a = G.area; if (!a) return; const c = { p: [...G.cam.p], l: [...G.cam.l], f: G.cam.f, roll: G.cam.roll }; if (G.shake) { const s = G.shake * .16; for (let i = 0; i < 3; i++) { const j = (Math.random() - .5) * s; c.p[i] += j; c.l[i] += j; } }
  for (const l of a.env.lights) if (l.f) l.k = .88 + Math.sin(G.t * 11 + l.p[0] * 5) * .07 + Math.sin(G.t * 17 + l.p[2]) * .06;
  beginFrame(c, a.env); if (a.sky || a.env.top) backdrop(drawAt, a.env, c);
  const I = ident(); for (const n of a.draws) n.draw(I); for (const n of G.items) n.draw(I); a.draw?.(drawAt);
  const tl = G.autoSh || null, act = G.actors.filter(q => !q.hide && !(G.mode === 'cut' && !G.nocull && q !== tl && blocks(q, G.cam.p, tl ? [tl.x, 0, tl.z] : G.cam.l))); for (const q of act) if (q.alpha >= 1) q.draw(); if (!a.noshadow) for (const q of act) drawShadow(q, q.fly ? (G.area.height?.(q.x, q.z) ?? 0) : q.y - (q.name === 'quill' ? 0 : 0)); for (const q of act) if (q.alpha < 1) q.draw();
  const yaw = Math.atan2(-view.f[0], -view.f[2]); for (const p of G.parts) { const k = 1 - p.t / p.l; drawMesh(poofM[p.tx], trs(...p.p, 0, yaw, 0, p.s * (p.tx ? k : 1.4 - k * .6)), { tint: p.c, em: 1, alpha: p.tx ? 1 : .55 * k + .1 }); }
}
export function box(x, y, w, h, o = {}) { // gradient window, very late-nineties
  x |= 0; y |= 0; w |= 0; h |= 0; const g = cx.createLinearGradient(0, y, 0, y + h); g.addColorStop(0, o.a || 'rgba(58,34,92,.93)'); g.addColorStop(1, o.b || 'rgba(18,12,42,.95)'); cx.fillStyle = '#0a0616'; cx.fillRect(x - 1, y, w + 2, h); cx.fillRect(x, y - 1, w, h + 2); cx.fillStyle = o.line || '#c8a868'; cx.fillRect(x + 1, y, w - 2, h); cx.fillRect(x, y + 1, w, h - 2); cx.fillStyle = '#0a0616'; cx.fillRect(x + 1, y + 1, w - 2, h - 2); cx.fillStyle = g; cx.fillRect(x + 2, y + 2, w - 4, h - 4);
}
export const ui = { get w() { return W; }, get h() { return H; }, get c() { return cx; }, get s() { return safe; } };
export const hit = (x, y, w, h, fn) => G.hits.push({ x, y, w, h, fn });
const tri = (x, y, c, up) => { cx.fillStyle = c; for (let i = 0; i < 4; i++) cx.fillRect(x - (up ? i : 3 - i), y + i, (up ? i : 3 - i) * 2 + 1, 1); };
export function menuBox(m, x, y, w, lh = 15) { const h = m.opts.length * lh + 9; box(x, y, w, h); m.opts.forEach((o, i) => { const yy = y + 6 + i * lh, on = m.sel === i; if (on) { cx.fillStyle = 'rgba(224,64,92,.55)'; cx.fillRect(x + 4, yy - 1, w - 8, lh - 2); text(cx, '>', x + 7 + (Math.sin(G.t * 8) > 0 ? 1 : 0), yy + 2, '#f8d868'); } text(cx, o, x + 16, yy + 2, on ? '#fff' : '#b8aed0'); hit(x, yy - 1, w, lh, () => { if (m.sel === i || inp.touch) { m.sel = i; pick(i); } else { m.sel = i; pick(i); } }); }); return h; }
export const clockStr = () => { const m = Math.floor(G.clock); return `${m >= 60 ? 6 : 5}:${String(m % 60).padStart(2, '0')} AM`; };
function drawUI() {
  cx.clearRect(0, 0, W, H); G.hits = []; const [sT, sR, sB, sL] = safe, port = H > W, bh = Math.round(H * (port ? .13 : .1) * G.bars);
  cx.fillStyle = '#050308'; if (bh > 0) { cx.fillRect(0, 0, W, bh); cx.fillRect(0, H - bh, W, bh); }
  if (G.mode === 'play' && G.goal && !G.dlg) { const q = project([G.goal[0], G.goal[1] + Math.sin(G.t * 5) * .1, G.goal[2]]); if (q) { const x = clamp(q[0], 12 + sL, W - 12 - sR), y = clamp(q[1], 34, H - 20), off = q[0] !== x; cx.fillStyle = '#1a0c20'; if (off) { const d = q[0] > x ? 1 : -1; for (let i = 0; i < 6; i++) { cx.fillStyle = '#f8d868'; cx.fillRect(x - d * i + d * 4, H * .5 - i, 1, i * 2 + 1); } } else { for (let i = 0; i < 6; i++) { cx.fillStyle = '#1a0c20'; cx.fillRect(x - 6 + i, y - 7 + i, 13 - i * 2, 2); } for (let i = 0; i < 5; i++) { cx.fillStyle = i < 2 ? '#fff0a0' : '#f0b840'; cx.fillRect(x - 4 + i, y - 6 + i, 9 - i * 2, 1); } } } }
  for (const p of G.pops) { const q = p.p[2] === undefined ? p.p : project(p.p); if (q) text(cx, p.s, clamp(q[0], measure(p.s, p.k) / 2 + 4, W - measure(p.s, p.k) / 2 - 4), q[1] - 10 - Math.sin(Math.min(1, p.t * 3) * PI / 2) * 18, p.col, { align: 'c', out: '#180820', k: p.k }); }
  if (G.near && G.mode === 'play') { const n = G.near, q = project([n.x, (n.y ?? 1.6), n.z]); if (q) { const s = n.label, w = measure(s) + (inp.touch ? 14 : 24), x = clamp(q[0] - w / 2, 4 + sL, W - w - 4 - sR), y = clamp(q[1] - 12, 30, H - 40); box(x, y, w, 15); if (!inp.touch) { cx.fillStyle = '#f8d868'; cx.fillRect(x + 5, y + 3, 9, 9); text(cx, 'E', x + 7, y + 4, '#3a1c40', { sh: false }); } text(cx, s, x + (inp.touch ? 7 : 18), y + 4); hit(x - 4, y - 6, w + 8, 28, () => { inp.a = true; }); } }
  if (G.clock !== null && G.bars < .5 && ['play', 'flight'].includes(G.mode)) { const s = clockStr(), x = 7 + sL, y = 7 + sT; box(x, y, measure(s) + 24, 15); cx.fillStyle = '#f8b048'; cx.fillRect(x + 6, y + 5, 7, 5); cx.fillRect(x + 7, y + 4, 5, 7); cx.fillStyle = '#fff0a0'; cx.fillRect(x + 8, y + 5, 3, 3); text(cx, s, x + 17, y + 4, G.clock > 48 ? '#ff9078' : '#f4ecd8'); if (G.obj) wrap(G.obj, W - 20 - sL).forEach((l, i) => text(cx, l, x + 2, y + 20 + i * 10, '#f0d890', { out: '#180c24' })); }
  G.overlay?.(cx, W, H);
  if (G.toast) { const t = G.toast, k = clamp(Math.min((3.4 - t.t) * 5, t.t * 4), 0, 1), w = Math.max(measure(t.a), measure(t.b)) + 24, x = W / 2 - w / 2, y = lerp(-34, (port ? H * .15 : bh + 8), ease(k)); box(x, y, w, 28, { a: 'rgba(150,40,72,.96)', b: 'rgba(70,14,48,.96)' }); text(cx, t.a, W / 2, y + 5, '#f8d868', { align: 'c' }); text(cx, t.b, W / 2, y + 16, '#fff', { align: 'c' }); }
  if (G.chat) { const c = G.chat, w = Math.min(W - 20 - sL - sR, 250), l = wrap(c.s.slice(0, 200), w - 14), h = l.length * 10 + 19, x = W / 2 - w / 2, y = port ? H * .15 : 40 + sT; box(x, y, w, h); text(cx, c.a.title, x + 7, y + 4, c.a.col); let n = c.n | 0; l.forEach((q, i) => { text(cx, q.slice(0, Math.max(0, n)), x + 7, y + 15 + i * 10); n -= q.length + 1; }); }
  const bw = Math.min(W - 14 - sL - sR, 312), bx = (W - bw) / 2 | 0, base = H - Math.max(7 + sB, port ? H * .075 : 7 + sB);
  if (G.dlg) { const d = G.dlg, l = wrap(d.s, bw - 20), h = Math.max(3, l.length) * 11 + 13, y = base - h; box(bx, y, bw, h); if (d.a.title) { const w = measure(d.a.title) + 14; box(bx + 6, y - 9, w, 14, { a: '#2a1840', b: '#1a0f30', line: d.a.col }); text(cx, d.a.title, bx + 13, y - 5, d.a.col); }
    let n = d.n | 0; l.forEach((q, i) => { text(cx, q.slice(0, Math.max(0, n)), bx + 10, y + 9 + i * 11, d.a.narr ? '#d8cce8' : '#f8f0e0'); n -= q.length + 1; }); if (d.n >= d.s.length && Math.sin(G.t * 7) > -.3) tri(bx + bw - 11, y + h - 9, '#f8d868'); }
  if (G.menu && !G.menu.custom) { const m = G.menu, h = m.opts.length * 17 + 9; menuBox(m, bx, base - h, bw, 17); if (m.q) { const l = wrap(m.q, bw - 20), hh = l.length * 11 + 8; box(bx, base - h - hh - 3, bw, hh); l.forEach((q, i) => text(cx, q, bx + 10, base - h - hh + 2 + i * 11)); } }
  if (inp.touch && (G.mode === 'play' || G.mode === 'flight')) { const s = inp.stick, r = 22; const cir = (x, y, r, c) => { cx.fillStyle = c; cx.beginPath(); cx.arc(x, y, r, 0, 7); cx.fill(); }; const x = s ? s.x : 42 + sL, y = s ? s.y : H - 46 - sB; cir(x, y, r + 4, 'rgba(20,10,40,.4)'); cir(x, y, r, 'rgba(200,168,232,.2)'); cir(x + (s ? s.dx * 18 : 0), y + (s ? s.dy * 18 : 0), 10, 'rgba(248,232,255,.65)');
    if (G.mode === 'play') { const X = W - 38 - sR, Y = H - 42 - sB, on = !!G.near; cir(X, Y, 20, on ? 'rgba(24,8,32,.8)' : 'rgba(20,10,40,.3)'); cir(X, Y, 17, on ? '#d83858' : 'rgba(200,168,232,.2)'); text(cx, on ? 'DO' : '...', X, Y - 3, on ? '#fff' : '#a090b8', { align: 'c' }); hit(X - 26, Y - 26, 56, 56, () => { inp.a = true; }); } }
  if (G.fade.a > .004) { cx.globalAlpha = G.fade.a; cx.fillStyle = G.fade.c; cx.fillRect(0, 0, W, H); cx.globalAlpha = 1; } G.over2?.(cx, W, H);
  if (G.mode === 'cut' && !G.noskip) { const w = 34, x = W - w - 26 - sR, y = 5 + sT; text(cx, 'SKIP >', x + 3, y + 3, '#a090b8'); hit(x - 6, y - 6, w + 10, 24, doSkip); }
  { const x = W - 19 - sR, y = 6 + sT; cx.fillStyle = 'rgba(16,8,32,.55)'; cx.fillRect(x - 2, y - 2, 15, 13); cx.fillStyle = A.isMuted() ? '#80708c' : '#e8dcc8'; cx.fillRect(x, y + 3, 2, 3); cx.fillRect(x + 2, y + 2, 1, 5); cx.fillRect(x + 3, y + 1, 1, 7); cx.fillRect(x + 4, y, 1, 9); if (A.isMuted()) { cx.fillStyle = '#e05068'; for (let i = 0; i < 5; i++) { cx.fillRect(x + 6 + i, y + 2 + i, 1, 1); cx.fillRect(x + 10 - i, y + 2 + i, 1, 1); } } else { cx.fillRect(x + 6, y + 3, 1, 3); cx.fillRect(x + 8, y + 1, 1, 7); } hit(x - 8, y - 8, 30, 28, () => A.setMuted(!A.isMuted())); }
}
function resize() {
  const w = innerWidth, h = innerHeight, a = w / h; if (a >= 1) { H = 240; W = Math.min(560, Math.round(240 * a)); } else { W = 240; H = Math.min(560, Math.round(240 / a)); }
  for (const c of [glc, uic]) { c.width = W; c.height = H; } view.w = W; view.h = H; cx.imageSmoothingEnabled = false; const s = getComputedStyle(document.getElementById('safe')), k = H / h; safe = ['Top', 'Right', 'Bottom', 'Left'].map(q => Math.round((parseFloat(s['padding' + q]) || 0) * k));
}
export function step(dt) { update(dt); render(); if (G.snap) { const f = G.snap; G.snap = null; f(glc); } drawUI(); inp.a = false; inp.nav = 0; }
export function boot() {
  glc = document.getElementById('gl'); uic = document.getElementById('ui'); cx = uic.getContext('2d'); resize(); addEventListener('resize', resize); initGL(glc); makeTextures();
  poofM = [mesh(b => b.card(0, -.5, 0, 1, 1, { t: 'poof', e: 1 })), mesh(b => b.card(0, -.5, 0, 1, 1, { t: 'star', e: 1 }))];
  for (const k in CAST) cast[k === 'bat' ? 'brenda' : k] = CAST[k](); cast.cbat = CAST.bat('cbat'); inp.touch = G.coarse; bindInput();
  glc.addEventListener('webglcontextlost', e => { e.preventDefault(); location.reload(); });
  const loop = ts => { requestAnimationFrame(loop); const dt = Math.min(.05, (ts - last) / 1000 || 0); last = ts; if (!G.manual) step(dt); }; requestAnimationFrame(loop);
}
