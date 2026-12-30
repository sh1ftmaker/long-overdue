// Every texture in the game, painted pixel by pixel at load time.
import { addTex, rng } from './engine.js';
import { text, measure } from './font.js';
const rgb = (c, k = 1) => `rgb(${c.map(v => Math.max(0, Math.min(255, v * k)) | 0).join()})`;
function T(name, w, h, fn, seed = 7) { const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d'); fn(x, rng(seed + name.length * 77), w, h); addTex(name, c); return c; }
const R = (x, c, a, b, w, h) => { x.fillStyle = typeof c === 'string' ? c : rgb(c); x.fillRect(a, b, w, h); };
function grain(x, r, w, h, c, amt, s = 1) { for (let i = 0; i < w; i += s) for (let j = 0; j < h; j += s) R(x, rgb(c, 1 + (r() - .5) * amt), i, j, s, s); }
function speck(x, r, w, h, c, n, s = 1) { for (let i = 0; i < n; i++) R(x, c, r() * w | 0, r() * h | 0, s, s); }

function blocks(x, r, c, rows, cols, mort) {
  const H = 64 / rows, W = 64 / cols; R(x, mort, 0, 0, 64, 64);
  for (let j = 0; j < rows; j++) for (let i = -1; i <= cols; i++) {
    const ox = i * W + (j % 2) * W / 2, k = .82 + (((i + cols) % cols * 7 + j * 5) % 9) * .04;
    for (let a = 1; a < W; a++) for (let b = 1; b < H; b++) R(x, rgb(c, k * (1 + (r() - .5) * .16) * (b === 1 || a === 1 ? 1.18 : b >= H - 1 ? .8 : 1)), ox + a, j * H + b, 1, 1);
  }
}
export function faceTex(name, f) {
  for (let fr = 0; fr < 5; fr++) T(`face_${name}_${fr}`, 64, 64, (x, r) => {
    const sk = f.skin, blink = fr === 1, talk = fr === 2, shock = fr === 3, happy = fr === 4;
    for (let i = 0; i < 64; i++) for (let j = 0; j < 64; j++) R(x, rgb(sk, (1.04 - Math.abs(i - 32) / 32 * .16 - (j > 44 ? (j - 44) * .008 : 0)) * (1 + (r() - .5) * .04)), i, j, 1, 1);
    const dk = rgb(sk, .72), ey = f.ey ?? 30, dx = f.dx ?? 11, ew = f.ew ?? 9, eh = f.eh ?? 8;
    if (f.cheek) for (const s of [-1, 1]) { x.globalAlpha = .55; R(x, f.cheek, 32 + s * (dx + 5) - 4, ey + 9, 8, 5); R(x, f.cheek, 32 + s * (dx + 5) - 3, ey + 8, 6, 7); x.globalAlpha = 1; }
    if (f.shadow) for (const s of [-1, 1]) R(x, f.shadow, 32 + s * dx - ew / 2 - 1.5 | 0, ey - 3, ew + 3, eh + 5);
    for (const s of [-1, 1]) {
      const cx = 32 + s * dx - ew / 2 | 0;
      if (blink) { R(x, dk, cx, ey + eh / 2, ew, 2); R(x, f.line || '#1a1020', cx, ey + eh / 2 + 1, ew, 1); }
      else if (happy) { for (let i = 0; i < ew; i++) R(x, f.line || '#1a1020', cx + i, ey + eh / 2 - (ew / 2 - Math.abs(i - ew / 2 + .5)) | 0, 1, 2); }
      else {
        const g = shock ? 2 : 0;
        R(x, f.line || '#1a1020', cx - 1, ey - 1 - g, ew + 2, eh + 1 + g * 2); R(x, f.white || '#f8f4ea', cx, ey - g, ew, eh + g * 2);
        const p = shock ? 2 : f.pup ?? 4; const q = cx + (ew - p >> 1) - s * (shock ? 0 : 1);
        R(x, f.iris || '#30203a', q, ey + (shock ? 3 : eh - p - 1 >> 1), p, p + (shock ? 0 : 1)); if (!shock) R(x, '#fff', q, ey + (eh - p - 1 >> 1), 1 + (p > 3), 1 + (p > 3));
        if (f.lid && !shock) R(x, f.lid, cx - 1, ey - 1, ew + 2, f.lidh ?? 3);
        if (f.lash) { R(x, f.line || '#1a1020', cx + (s < 0 ? -3 : ew + 1), ey - 2, 2, 2); }
      }
      if (f.brow) { const up = shock ? -5 : happy ? -2 : 0; for (let i = 0; i < ew + 4; i++) { const t = s < 0 ? i : ew + 3 - i; R(x, f.brow, cx - 2 + i, ey - 8 + up + (t * (shock ? -.15 : f.ang ?? .3)) | 0, 1, f.bh ?? 3); } }
    }
    if (f.nose !== 0) { R(x, dk, 30, ey + 11, 4, 2); R(x, rgb(sk, 1.1), 31, ey + 7, 2, 4); }
    const my = f.my ?? 49, mw = f.mw ?? 12, lip = f.lip || '#5a2030';
    if (talk) { R(x, lip, 32 - mw / 2, my - 2, mw, 8); R(x, '#30081a', 33 - mw / 2, my - 1, mw - 2, 6); R(x, '#c04a5a', 35 - mw / 2, my + 3, mw - 6, 2); }
    else if (shock) { R(x, lip, 28, my - 2, 8, 9); R(x, '#30081a', 29, my - 1, 6, 7); }
    else if (happy) { R(x, lip, 31 - mw / 2, my - 2, mw + 2, 2); R(x, '#30081a', 32 - mw / 2, my, mw, 4); R(x, '#fff', 33 - mw / 2, my, mw - 2, 1); R(x, '#c04a5a', 34 - mw / 2, my + 3, mw - 4, 2); }
    else { R(x, lip, 32 - mw / 2, my, mw, 2); if (f.smile) { R(x, lip, 31 - mw / 2, my - 1, 2, 2); R(x, lip, 31 + mw / 2, my - 1, 2, 2); } }
    if (f.fangs) for (const s of [-1, 1]) { const q = 32 + s * (mw / 2 - 3) - 1; R(x, '#fff', q, talk || happy ? my - 1 : my + 1, 2, 4); }
    if (f.stache) { for (let i = 0; i < 26; i++) { const d = Math.abs(i - 12.5); R(x, f.stache, 19 + i, my - 6 + d * d * .035 | 0, 1, 6 - d * .25 | 0); } }
    if (f.freck) speck(x, r, 1, 1, '#0000', 0), [[18,41],[22,43],[20,45],[43,41],[46,44],[41,45]].forEach(p => R(x, f.freck, p[0], p[1], 1, 1));
    if (f.wrink) { R(x, dk, 14, ey + 13, 5, 1); R(x, dk, 45, ey + 13, 5, 1); R(x, dk, 20, my - 6, 1, 5); R(x, dk, 43, my - 6, 1, 5); }
    if (f.glass) for (const s of [-1, 1]) { const cx = 32 + s * dx; x.strokeStyle = f.glass; x.lineWidth = 2; x.strokeRect(cx - ew / 2 - 3, ey - 3, ew + 6, eh + 6); R(x, f.glass, 27, ey + 1, 10, 2); }
    if (f.hair) f.hair(x, R, r);
    if (f.stone) { x.globalAlpha = .3; speck(x, r, 64, 64, '#000', 200); speck(x, r, 64, 64, '#fff', 120); x.globalAlpha = 1; }
  });
}
export function signTex(name, w, h, bg, fg, lines, o = {}) {
  return T(name, w, h, (x, r) => { grain(x, r, w, h, bg, .14); if (o.border) { x.strokeStyle = o.border; x.lineWidth = 2; x.strokeRect(2, 2, w - 4, h - 4); }
    const lh = o.lh || 10; let y = (h - lines.length * lh * (o.k || 1)) / 2 + 1; for (const l of lines) { text(x, l, w / 2, y, fg, { align: 'c', sh: false, k: o.k || 1 }); y += lh * (o.k || 1); } });
}
export function makeTextures() {
  T('white', 4, 4, x => R(x, '#fff', 0, 0, 4, 4));
  T('grain', 32, 32, (x, r) => grain(x, r, 32, 32, [235, 235, 235], .14));
  T('cloth', 32, 32, (x, r) => { for (let i = 0; i < 32; i++) for (let j = 0; j < 32; j++) R(x, rgb([232, 232, 232], ((i + j) % 4 < 2 ? 1 : .92) * (1 + (r() - .5) * .08)), i, j, 1, 1); });
  T('stone', 64, 64, (x, r) => blocks(x, r, [150, 146, 168], 4, 2, '#3c384a'));
  T('brick', 64, 64, (x, r) => blocks(x, r, [168, 92, 78], 8, 4, '#4c3438'));
  T('cobble', 64, 64, (x, r) => { R(x, '#2e2c3c', 0, 0, 64, 64); for (let j = 0; j < 8; j++) for (let i = 0; i < 8; i++) { const ox = (i * 8 + (j % 2) * 4) % 64, k = .75 + r() * .35; for (let a = 0; a < 7; a++) for (let b = 0; b < 7; b++) { if ((a % 6 === 0) && (b % 6 === 0)) continue; R(x, rgb([134, 128, 150], k * (b < 2 ? 1.2 : b > 5 ? .75 : 1) * (1 + (r() - .5) * .1)), (ox + a) % 64, j * 8 + b, 1, 1); } } });
  T('flag', 64, 64, (x, r) => { blocks(x, r, [118, 112, 136], 2, 2, '#26222e'); speck(x, r, 64, 64, '#5a5468', 50); });
  T('check', 64, 64, (x, r) => { for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) for (let a = 0; a < 32; a++) for (let b = 0; b < 32; b++) R(x, rgb((i + j) % 2 ? [196, 178, 148] : [84, 58, 58], (a < 1 || b < 1 ? .7 : 1) * (1 + (r() - .5) * .1)), i * 32 + a, j * 32 + b, 1, 1); });
  T('grass', 64, 64, (x, r) => { grain(x, r, 64, 64, [66, 96, 74], .3); for (let i = 0; i < 160; i++) { const a = r() * 64 | 0, b = r() * 60 | 0; R(x, r() > .5 ? '#5c8a5c' : '#2c4a40', a, b, 1, 3); } });
  T('plank', 64, 64, (x, r) => { for (let i = 0; i < 4; i++) { const k = .8 + r() * .3; for (let a = 0; a < 16; a++) { const kk = k * (a === 0 ? .45 : a === 1 ? 1.2 : 1) * (.92 + r() * .16); for (let b = 0; b < 64; b++) R(x, rgb([142, 98, 66], kk * (1 + (r() - .5) * .1)), i * 16 + a, b, 1, 1); } R(x, '#2c1c18', i * 16 + 7, 6, 2, 2); R(x, '#2c1c18', i * 16 + 7, 56, 2, 2); } });
  T('wood', 32, 32, (x, r) => { for (let i = 0; i < 32; i++) { const k = .85 + r() * .3; for (let b = 0; b < 32; b++) R(x, rgb([200, 200, 200], k * (1 + (r() - .5) * .08)), i, b, 1, 1); } });
  T('roof', 64, 64, (x, r) => { R(x, '#1c1828', 0, 0, 64, 64); for (let j = 0; j < 8; j++) for (let i = 0; i < 8; i++) { const k = .75 + r() * .4, ox = i * 8 + (j % 2) * 4; for (let a = 0; a < 7; a++) for (let b = 0; b < 8; b++) if (!(b > 6 && (a < 1 || a > 5))) R(x, rgb([220, 220, 220], k * (b < 2 ? .6 : 1)), (ox + a) % 64, j * 8 + b, 1, 1); } });
  T('plaster', 64, 64, (x, r) => { grain(x, r, 64, 64, [226, 216, 200], .1, 2); speck(x, r, 64, 64, '#b8a890', 40, 2); });
  T('timber', 64, 64, (x, r) => { grain(x, r, 64, 64, [226, 216, 200], .1, 2); speck(x, r, 64, 64, '#b8a890', 30, 2); const w = '#4a3030', h = '#6a4840'; for (let i = 0; i < 64; i++) { R(x, w, i, i, 5, 3); } R(x, w, 0, 0, 64, 6); R(x, h, 0, 1, 64, 1); R(x, w, 0, 58, 64, 6); R(x, w, 0, 0, 6, 64); R(x, h, 1, 0, 1, 64); });
  const win = (lit) => (x, r) => { R(x, '#3a2628', 0, 0, 32, 32); for (let i = 0; i < 2; i++) for (let j = 0; j < 3; j++) { for (let a = 0; a < 12; a++) for (let b = 0; b < 8; b++) R(x, lit ? rgb([255, 206, 112], .85 + (a + b) * .012 + r() * .08) : rgb([58, 66, 104], .8 + (a - b) * .05), 3 + i * 14 + a, 3 + j * 9 + b, 1, 1); } if (lit) { R(x, '#c86848', 3, 3, 3, 26); R(x, '#c86848', 26, 3, 3, 26); } };
  T('winlit', 32, 32, win(1)); T('windark', 32, 32, win(0));
  T('gothic', 64, 128, (x, r) => { x.clearRect(0, 0, 64, 128); for (let i = 0; i < 64; i++) for (let j = 0; j < 128; j++) { const top = j < 40 ? Math.sqrt(Math.max(0, 1 - ((40 - j) / 40) ** 2)) * 32 : 32; const d = top - Math.abs(i - 31.5); if (d < 0) continue; const lead = d < 4 || i % 16 < 1 || (i + j * .5 | 0) % 16 === 0 || (i - j * .5 + 128 | 0) % 16 === 0 || (i > 29 && i < 34); const h = ((i >> 4) * 3 + (j >> 4) * 5) % 5; R(x, d < 4 ? '#2a2638' : lead ? '#1c1a2c' : [[92, 130, 210], [120, 90, 190], [84, 160, 200], [170, 80, 130], [130, 150, 230]][h].map(v => v * (.8 + r() * .3)), i, j, 1, 1); } });
  T('rose', 64, 64, (x, r) => { x.clearRect(0, 0, 64, 64); for (let i = 0; i < 64; i++) for (let j = 0; j < 64; j++) { const dx = i - 31.5, dy = j - 31.5, d = Math.hypot(dx, dy), a = Math.atan2(dy, dx); if (d > 32) continue; const s = Math.floor((a + Math.PI) / Math.PI * 6); const lead = d > 28 || Math.abs(((a + Math.PI) / Math.PI * 6) % 1 - .5) > .5 - 1.6 / (d + 1) || Math.abs(d - 10) < 1.2 || Math.abs(d - 20) < 1; R(x, d > 28 ? '#3a3044' : lead ? '#241c30' : rgb([[250, 190, 90], [230, 110, 100], [250, 220, 150], [150, 170, 230]][(s + (d > 20 ? 1 : 0) + (d > 10 ? 2 : 0)) % 4], .85 + r() * .2), i, j, 1, 1); } });
  T('door', 64, 64, (x, r) => { for (let i = 0; i < 64; i++) { const k = (i % 13 === 0 ? .5 : .9 + r() * .2); for (let j = 0; j < 64; j++) R(x, rgb([120, 74, 54], k * (1 + (r() - .5) * .1)), i, j, 1, 1); } R(x, '#2c2834', 0, 10, 64, 5); R(x, '#2c2834', 0, 48, 64, 5); for (let i = 4; i < 64; i += 10) { R(x, '#6c6880', i, 11, 2, 2); R(x, '#6c6880', i, 49, 2, 2); } R(x, '#d8b050', 52, 30, 5, 6); R(x, '#5c4020', 54, 32, 1, 3); });
  T('carpet', 64, 64, (x, r) => { grain(x, r, 64, 64, [150, 30, 52], .16); for (const e of [0, 58]) { R(x, '#d0a040', e + (e ? 0 : 3), 0, 3, 64); } for (let j = 0; j < 4; j++) { for (let a = -5; a <= 5; a++) { const h = 5 - Math.abs(a); R(x, '#8a1838', 32 + a, j * 16 + 8 - h, 1, h * 2 + 1); } R(x, '#d0a040', 31, j * 16 + 7, 3, 3); } });
  T('wallp', 64, 64, (x, r) => { grain(x, r, 64, 64, [92, 58, 104], .1); for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { const a = i * 16 + 8, b = j * 16 + (i % 2) * 8 + 4; R(x, '#7a4a8a', a - 1, b, 3, 7); R(x, '#7a4a8a', a - 3, b + 2, 7, 2); R(x, '#a870a8', a, b + 1, 1, 3); } });
  T('water', 64, 64, (x, r) => { grain(x, r, 64, 64, [52, 84, 140], .12, 2); for (let i = 0; i < 46; i++) { const a = r() * 64 | 0, b = r() * 64 | 0; R(x, r() > .4 ? '#6c9cd0' : '#b0d8f0', a, b, 1, 4 + r() * 8 | 0); } });
  T('mud', 64, 64, (x, r) => { grain(x, r, 64, 64, [92, 72, 62], .24, 2); speck(x, r, 64, 64, '#9c9080', 26, 2); speck(x, r, 64, 64, '#40302c', 30, 3); });
  T('books', 64, 64, (x, r) => { R(x, '#24141a', 0, 0, 64, 64); const P = [[168, 44, 52], [52, 92, 130], [196, 152, 72], [66, 116, 84], [120, 62, 120], [206, 190, 160], [92, 60, 48]]; for (let s = 0; s < 4; s++) { let a = 1; while (a < 62) { const w = 2 + r() * 4 | 0, h = 9 + r() * 4 | 0, c = P[r() * P.length | 0], y = s * 16 + 14 - h; if (r() > .06) { R(x, c, a, y, w, h); R(x, rgb(c, 1.3), a, y, 1, h); if (w > 2) R(x, '#e8d090', a, y + 2, w, 1); if (w > 3) R(x, '#e8d090', a + 1, y + h - 3, w - 2, 1); } a += w + (r() > .9 ? 1 : 0); } R(x, '#80543c', 0, s * 16 + 14, 64, 2); } });
  T('bread', 32, 32, (x, r) => { for (let i = 0; i < 32; i++) for (let j = 0; j < 32; j++) R(x, rgb([222, 158, 82], ((i + j) % 11 < 3 ? 1.22 : .9) * (1 + (r() - .5) * .12)), i, j, 1, 1); });
  T('metal', 32, 32, (x, r) => { for (let i = 0; i < 32; i++) for (let j = 0; j < 32; j++) R(x, rgb([190, 196, 216], .75 + .35 * Math.abs(Math.sin(i * .25 + j * .1)) + r() * .05), i, j, 1, 1); });
  T('keys', 64, 16, x => { R(x, '#f0e8d8', 0, 0, 64, 16); for (let i = 0; i < 16; i++) { R(x, '#8a8078', i * 4, 0, 1, 16); if (i % 7 !== 2 && i % 7 !== 6) R(x, '#201820', i * 4 + 3, 0, 2, 9); } });
  T('portrait', 64, 64, (x, r) => { R(x, '#a87c34', 0, 0, 64, 64); R(x, '#e0b858', 1, 1, 62, 2); R(x, '#6c4c20', 5, 5, 54, 54); grain(x, r, 64, 64, [60, 44, 58], 0); R(x, '#a87c34', 0, 0, 64, 5); R(x, '#a87c34', 0, 59, 64, 5); R(x, '#c89c48', 0, 0, 5, 64); R(x, '#8a6428', 59, 0, 5, 64);
    R(x, '#281828', 16, 40, 32, 19); R(x, '#d8d0e0', 22, 16, 20, 26); R(x, '#f0f0f8', 14, 6, 36, 14); R(x, '#f0f0f8', 14, 14, 7, 30); R(x, '#f0f0f8', 43, 14, 7, 30); R(x, '#302038', 25, 25, 5, 3); R(x, '#302038', 34, 25, 5, 3); R(x, '#302038', 24, 22, 6, 1); R(x, '#302038', 34, 22, 6, 1); R(x, '#a03048', 28, 35, 8, 2); R(x, '#fff', 29, 37, 1, 2); R(x, '#fff', 34, 37, 1, 2); R(x, '#c83050', 30, 44, 4, 5); });
  T('mirror', 64, 64, (x, r) => { R(x, '#c89c48', 0, 0, 64, 64); R(x, '#f0d080', 2, 2, 60, 2); for (let i = 5; i < 59; i++) for (let j = 5; j < 59; j++) R(x, rgb(j > 40 ? [120, 60, 80] : [110, 120, 150], .8 + ((i + j) % 27 < 5 ? .35 : 0) + r() * .04), i, j, 1, 1); });
  T('moon', 64, 64, (x, r) => { x.clearRect(0, 0, 64, 64); for (let i = 0; i < 64; i++) for (let j = 0; j < 64; j++) { const d = Math.hypot(i - 31.5, j - 31.5); if (d < 31) R(x, rgb([250, 240, 206], (1.02 - d * .004) * (1 + (r() - .5) * .04)), i, j, 1, 1); } for (const [a, b, s] of [[18, 20, 6], [40, 14, 4], [44, 38, 8], [24, 44, 5], [32, 28, 3]]) { x.globalAlpha = .4; x.fillStyle = '#b8a888'; x.beginPath(); x.arc(a, b, s, 0, 7); x.fill(); x.globalAlpha = 1; } });
  T('leaf', 64, 64, (x, r) => { x.clearRect(0, 0, 64, 64); for (let i = 0; i < 420; i++) { const a = r() * 6.28, d = Math.sqrt(r()) * 28; R(x, ['#34584c', '#48705a', '#26443e', '#5c8662'][r() * 4 | 0], 32 + Math.cos(a) * d - 2 | 0, 32 + Math.sin(a) * d - 2 | 0, 4, 4); } });
  T('garlic', 32, 64, (x, r) => { x.clearRect(0, 0, 32, 64); R(x, '#8a7a50', 15, 0, 2, 60); for (let j = 0; j < 5; j++) for (const s of [-1, 1]) { const a = 16 + s * 6, b = 9 + j * 11 + (s > 0 ? 4 : 0); for (let i = -5; i <= 5; i++) for (let k = -5; k <= 5; k++) if (i * i + k * k < 28) R(x, rgb([240, 232, 220], (i % 3 === 0 ? .82 : 1) - k * .02), a + i, b + k, 1, 1); R(x, '#a89868', a, b - 7, 1, 3); } });
  T('flame', 16, 32, x => { x.clearRect(0, 0, 16, 32); for (let j = 0; j < 30; j++) { const w = j < 20 ? j * .33 : (30 - j) * .8; R(x, '#ff8c30', 8 - w | 0, j, w * 2 | 0, 1); if (j > 9) R(x, '#fff0a0', 8 - w * .5 | 0, j, w | 0, 1); } });
  T('clock', 64, 64, (x) => { x.clearRect(0, 0, 64, 64); x.fillStyle = '#e8d8a8'; x.beginPath(); x.arc(32, 32, 30, 0, 7); x.fill(); x.strokeStyle = '#4a3030'; x.lineWidth = 4; x.stroke(); for (let i = 0; i < 12; i++) R(x, '#4a3030', 31 + Math.sin(i / 6 * Math.PI) * 23 | 0, 31 - Math.cos(i / 6 * Math.PI) * 23 | 0, 3, 3); x.lineWidth = 3; x.beginPath(); x.moveTo(32, 32); x.lineTo(30, 12); x.moveTo(32, 32); x.lineTo(26, 46); x.stroke(); });
  T('poof', 16, 16, (x, r) => { x.clearRect(0, 0, 16, 16); for (let i = 0; i < 16; i++) for (let j = 0; j < 16; j++) if (Math.hypot(i - 7.5, j - 7.5) < 6.5 + r()) R(x, rgb([240, 240, 240], .85 + r() * .15), i, j, 1, 1); });
  T('star', 16, 16, x => { x.clearRect(0, 0, 16, 16); for (let i = 0; i < 8; i++) { const w = i * i / 14 | 0; R(x, '#fff', 7 - w, i, w * 2 + 2, 1); R(x, '#fff', 7 - w, 15 - i, w * 2 + 2, 1); } });
  T('cover', 64, 64, (x, r) => { grain(x, r, 64, 64, [176, 38, 58], .14); x.strokeStyle = '#e8c060'; x.lineWidth = 2; x.strokeRect(4, 4, 56, 56); ['HOW TO', 'MAKE', 'FRIENDS'].forEach((l, i) => text(x, l, 32, 11 + i * 10, '#f8e0a0', { align: 'c', sh: false })); R(x, '#f8e0a0', 21, 46, 8, 8); R(x, '#f8e0a0', 35, 46, 8, 8); R(x, '#f8e0a0', 28, 51, 8, 2); });
  T('vest', 32, 32, (x, r) => { grain(x, r, 32, 32, [246, 168, 40], .08); R(x, '#f4f4c8', 0, 12, 32, 5); R(x, '#f4f4c8', 0, 22, 32, 4); });
  T('blouse', 32, 32, (x, r) => { grain(x, r, 32, 32, [236, 236, 236], .08); for (let i = 0; i < 32; i += 8) R(x, '#c8c8c8', i, 0, 2, 32); });
  signTex('s_welcome', 64, 64, [226, 208, 160], '#5a2030', ['PUBLIC', 'LIBRARY', '', 'ALL', 'WELCOME'], { border: '#5a2030' });
  signTex('s_library', 128, 16, [206, 190, 170], '#4a3044', ['LIBRARY'], { k: 1 });
  signTex('s_mat', 64, 32, [120, 92, 60], '#2c1c18', ['WIPE', 'YOUR FEET'], { border: '#4a3424' });
  signTex('s_village', 64, 32, [150, 108, 72], '#f4e8c8', ['MILDEW', 'ON THE', 'WOLD'], { border: '#4a3024', lh: 9 });
  signTex('s_bakery', 64, 32, [200, 84, 84], '#fff0d0', ["DOLORES'", 'NIGHT', 'BAKERY'], { border: '#fff0d0', lh: 9 });
  T('notices', 64, 64, (x, r) => { grain(x, r, 64, 64, [140, 100, 66], .2); for (const [a, b, w, h, c] of [[5, 6, 24, 24, '#f4e8c8'], [34, 4, 24, 28, '#e8d4a8'], [8, 36, 20, 22, '#d8e0e8'], [33, 38, 26, 20, '#f0d0c0']]) { R(x, c, a, b, w, h); R(x, '#c03040', a + w / 2 - 1, b + 1, 3, 3); for (let k = 7; k < h - 3; k += 3) R(x, '#6a5a58', a + 3, b + k, w - 6 - (r() * 7 | 0), 1); } });
}
