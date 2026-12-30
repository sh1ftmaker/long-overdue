// 5x7 bitmap font, one byte per column, bit 0 at the top. Drawn proportionally.
const D = '0000000000 00005F0000 0007000700 147F147F14 242A7F2A12 2313086462 3649562050 0008070300 001C224100 0041221C00 2A1C7F1C2A 08083E0808 0080703000 0808080800 0000606000 2010080402 3E5149453E 00427F4000 7249494946 2141494D33 1814127F10 2745454539 3C4A494931 4121110907 3649494936 464949291E 0036360000 0040340000 0008142241 1414141414 0041221408 0201590906 3E415D594E 7C1211127C 7F49494936 3E41414122 7F4141413E 7F49494941 7F09090901 3E41415173 7F0808087F 00417F4100 2040413F01 7F08142241 7F40404040 7F021C027F 7F0408107F 3E4141413E 7F09090906 3E4151215E 7F09192946 2649494932 03017F0103 3F4040403F 1F2040201F 3F4038403F 6314081463 0304780403 6159494D43 007F414100 0204081020 0041417F00 0402010204 4040404040 0003070800 2054547840 7F28444438 3844444428 384444287F 3854545418 00087E0902 18A4A49C78 7F08040478 00447D4000 2040403D00 7F10284400 00417F4000 7C04780478 7C08040478 3844444438 FC18242418 18242418FC 7C08040408 4854545424 04043F4424 3C4040207C 1C2040201C 3C4030403C 4428102844 4C9090907C 4464544C44 0008364100 0000770000 0041360800 0201020402'.split(' ');
export const glyphs = D.map((h, i) => {
  let c = [0, 1, 2, 3, 4].map(k => parseInt(h.substr(k * 2, 2), 16));
  if (i === 0) return [0, 0, 0];
  while (c.length > 1 && !c[0]) c.shift(); while (c.length > 1 && !c[c.length - 1]) c.pop();
  return c;
});
const at = ch => glyphs[ch.charCodeAt(0) - 32] || glyphs[31];
export const measure = (s, k = 1) => { let w = 0; for (const c of s) w += (at(c).length + 1) * k; return w ? w - k : 0; };
const atlas = {};
function sheet(col) {
  if (atlas[col]) return atlas[col];
  const cv = document.createElement('canvas'); cv.width = glyphs.length * 6; cv.height = 8;
  const x = cv.getContext('2d'); x.fillStyle = col;
  glyphs.forEach((g, i) => g.forEach((b, k) => { for (let r = 0; r < 8; r++) if (b >> r & 1) x.fillRect(i * 6 + k, r, 1, 1); }));
  return atlas[col] = cv;
}
export function text(ctx, s, x, y, col = '#f4ecd8', o = {}) {
  const k = o.k || 1; x = Math.round(x); y = Math.round(y);
  if (o.align === 'c') x -= measure(s, k) >> 1; else if (o.align === 'r') x -= measure(s, k);
  const put = (c, dx, dy) => { const a = sheet(c); let q = x + dx; for (const ch of s) { const i = ch.charCodeAt(0) - 32, g = at(ch); if (i > 0) ctx.drawImage(a, i * 6, 0, g.length, 8, q, y + dy, g.length * k, 8 * k); q += (g.length + 1) * k; } };
  if (o.out) for (const [a, b] of [[-k,0],[k,0],[0,-k],[0,k]]) put(o.out, a, b);
  if (o.sh !== false && !o.out) put(o.sh || '#0c0818', k, k);
  put(col, 0, 0);
}
export function wrap(s, w, k = 1) {
  const out = []; for (const para of s.split('\n')) { let l = ''; for (const t of para.split(' ')) { const n = l ? l + ' ' + t : t; if (measure(n, k) > w && l) { out.push(l); l = t; } else l = n; } out.push(l); }
  return out;
}
