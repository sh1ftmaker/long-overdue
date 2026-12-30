// All sound is synthesised here: instruments, sequencer, effects and babble voices.
let ac, master, musBus, sfxBus, wet, noiseBuf, waves = {}, cur = null, timer, muted = false;
const mtof = m => 440 * 2 ** ((m - 69) / 12);
const NN = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
const midi = s => { const m = /^([A-G])([#b]?)(\d)$/.exec(s); if (!m) throw Error('bad note ' + s); return NN[m[1]] + (m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0) + (+m[3] + 1) * 12; };

export function initAudio() {
  if (ac) { if (ac.state !== 'running') ac.resume(); return; }
  const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
  ac = new AC(); ac.resume();
  const comp = ac.createDynamicsCompressor(); comp.threshold.value = -14; comp.ratio.value = 4;
  master = ac.createGain(); master.gain.value = muted ? 0 : .85; comp.connect(master); master.connect(ac.destination);
  musBus = ac.createGain(); musBus.gain.value = .5; sfxBus = ac.createGain(); sfxBus.gain.value = .8;
  const crush = ac.createBiquadFilter(); crush.type = 'lowpass'; crush.frequency.value = 8800; // 22 kHz sample-RAM fuzz
  musBus.connect(crush); crush.connect(comp); sfxBus.connect(comp);
  const n = ac.sampleRate * 1.9 | 0, ir = ac.createBuffer(2, n, ac.sampleRate);
  for (let c = 0; c < 2; c++) { const d = ir.getChannelData(c); let l = 0; for (let i = 0; i < n; i++) { l = l * .55 + (Math.random() * 2 - 1) * .45; d[i] = l * (1 - i / n) ** 3.2; } }
  const cv = ac.createConvolver(); cv.buffer = ir; wet = ac.createGain(); wet.gain.value = .75; wet.connect(cv); cv.connect(comp);
  noiseBuf = ac.createBuffer(1, ac.sampleRate, ac.sampleRate); const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  const W = h => ac.createPeriodicWave(new Float32Array(h.length + 1), new Float32Array([0, ...h]));
  waves = { harp: W([1, .8, .7, .5, .45, .3, .28, .2, .16, .12, .1]), organ: W([1, .7, .5, .6, 0, .35, 0, .4, 0, 0, 0, .15]), reed: W([1, .15, .75, .1, .45, .08, .25, .05, .12]), brass: W([1, .9, .8, .6, .45, .3, .2, .12]), str: W([1, .5, .33, .25, .2, .16, .12, .1]) };
  timer = setInterval(tick, 50);
  document.addEventListener('visibilitychange', () => document.hidden ? ac.suspend() : ac.resume());
}
export const setMuted = m => { muted = m; if (master) master.gain.setTargetAtTime(m ? 0 : .85, ac.currentTime, .03); };
export const isMuted = () => muted;

function env(t, a, d, v, dst, s = 0, dur = 0, r = .08) {
  const g = ac.createGain(), p = g.gain; p.setValueAtTime(0, t); p.linearRampToValueAtTime(v, t + a);
  if (s) { p.setTargetAtTime(v * s, t + a, d); p.setValueAtTime(v * s, Math.max(t + a + .01, t + dur)); p.linearRampToValueAtTime(0, Math.max(t + a + .01, t + dur) + r); }
  else p.exponentialRampToValueAtTime(.0008, t + a + d);
  g.connect(dst); return g;
}
function osc(w, f, t, end, dst, det = 0) { const o = ac.createOscillator(); if (waves[w]) o.setPeriodicWave(waves[w]); else o.type = w; o.frequency.setValueAtTime(f, t); o.detune.value = det; o.connect(dst); o.start(t); o.stop(end); return o; }
function nz(t, dur, v, dst, type, f, q = 1, a = .002) { const s = ac.createBufferSource(); s.buffer = noiseBuf; s.loop = true; const b = ac.createBiquadFilter(); b.type = type; b.frequency.setValueAtTime(f, t); b.Q.value = q; s.connect(b); b.connect(env(t, a, dur, v, dst)); s.start(t, Math.random() * .8); s.stop(t + dur + a + .05); return b; }

const INST = {
  harp: (f, t, d, v, o) => { osc('harp', f, t, t + 1.1, env(t, .003, .9, v * .3, o)); osc('harp', f * 2, t, t + .5, env(t, .003, .4, v * .1, o)); },
  pizz: (f, t, d, v, o) => { osc('triangle', f, t, t + .4, env(t, .004, .3, v * .6, o)); osc('str', f, t, t + .16, env(t, .002, .12, v * .25, o)); },
  organ: (f, t, d, v, o) => { const e = env(t, .02, .2, v * .2, o, .9, d, .1); osc('organ', f, t, t + d + .15, e); osc('organ', f, t, t + d + .15, e, 6); },
  bass: (f, t, d, v, o) => { osc('triangle', f, t, t + d + .2, env(t, .006, .3, v * .75, o, .55, d * .8, .08)); osc('str', f, t, t + .2, env(t, .003, .14, v * .22, o)); },
  reed: (f, t, d, v, o) => { const e = env(t, .025, .15, v * .28, o, .8, d * .9, .06); const a = osc('reed', f, t, t + d + .1, e), l = ac.createOscillator(), g = ac.createGain(); l.frequency.value = 5.5; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(f * .008, t + .3); l.connect(g); g.connect(a.frequency); l.start(t); l.stop(t + d + .1); },
  thm: (f, t, d, v, o) => { const e = env(t, .07, .2, v * .32, o, .9, d, .14); const a = osc('sine', f * .97, t, t + d + .2, e); a.frequency.exponentialRampToValueAtTime(f, t + .08); const l = ac.createOscillator(), g = ac.createGain(); l.frequency.value = 6; g.gain.value = f * .014; l.connect(g); g.connect(a.frequency); l.start(t); l.stop(t + d + .2); osc('sine', f * 2, t, t + d + .2, env(t, .08, .2, v * .05, o, .9, d, .12)); },
  bell: (f, t, d, v, o) => { osc('sine', f, t, t + 1.5, env(t, .003, 1.3, v * .4, o)); osc('sine', f * 3, t, t + .5, env(t, .002, .35, v * .12, o)); osc('sine', f * 6.8, t, t + .12, env(t, .001, .08, v * .06, o)); },
  str: (f, t, d, v, o) => { const e = env(t, .12, .3, v * .16, o, .9, d, .25); osc('str', f, t, t + d + .3, e, -7); osc('str', f, t, t + d + .3, e, 7); },
  brass: (f, t, d, v, o) => { const b = ac.createBiquadFilter(); b.type = 'lowpass'; b.frequency.setValueAtTime(f * 2, t); b.frequency.linearRampToValueAtTime(f * 7, t + .06); b.connect(o); const e = env(t, .02, .15, v * .26, b, .75, d * .9, .06); osc('brass', f, t, t + d + .1, e, -5); osc('brass', f, t, t + d + .1, e, 5); },
  drum: (m, t, d, v, o) => { const k = Math.round(12 * Math.log2(m / 440) + 69) % 12;
    if (k === 0) { const a = osc('sine', 130, t, t + .2, env(t, .002, .16, v * .9, o)); a.frequency.exponentialRampToValueAtTime(42, t + .1); }
    else if (k === 2) { nz(t, .13, v * .4, o, 'bandpass', 2100, .7); osc('triangle', 190, t, t + .1, env(t, .001, .07, v * .4, o)); }
    else if (k === 4) nz(t, .04, v * .2, o, 'highpass', 7500);
    else if (k === 5) nz(t, .09, v * .22, o, 'bandpass', 5200, 3);
    else { const a = osc('triangle', 880, t, t + .07, env(t, .001, .05, v * .4, o)); a.frequency.exponentialRampToValueAtTime(620, t + .04); } },
};

// ---------- songs: "note.length" in eighth notes, chords joined with + ----------
const CH = { Am: 'A3+C4+E4', Dm: 'A3+D4+F4', E: 'G#3+B3+E4', A7: 'G3+C#4+E4', A: 'A3+C#4+E4', D: 'A3+D4+F#4', Gm: 'G3+Bb3+D4', F: 'A3+C4+F4', Bb: 'Bb3+D4+F4', C7: 'G3+Bb3+E4', C: 'G3+C4+E4', G: 'G3+B3+D4', Em: 'G3+B3+E4', B7: 'A3+B3+D#4', DmL: 'F3+A3+D4', 'F#m': 'A3+C#4+F#4', Bm: 'B3+D4+F#4' };
const BS = { Am: 'A2', Dm: 'D2', DmL: 'D2', E: 'E2', A7: 'A2', A: 'A2', D: 'D2', Gm: 'G2', F: 'F2', Bb: 'Bb2', C7: 'C2', C: 'C2', G: 'G2', Em: 'E2', B7: 'B2', 'F#m': 'F#2', Bm: 'B2' };
const up5 = n => { const m = midi(n) + 7; return ['C','C#','D','D#','E','F','F#','G','G#','A','A#','B'][m % 12] + (Math.floor(m / 12) - 1); };
const each = (s, f) => s.split(' ').map(f).join(' ');
const wB = s => each(s, c => `${BS[c]}.2 -.4`), wC = s => each(s, c => `-.2 ${CH[c]}.1 -.1 ${CH[c]}.1 -.1`);
const oB = s => each(s, c => `${BS[c]}.2 -.2 ${up5(BS[c])}.2 -.2`), oC = s => each(s, c => `-.2 ${CH[c]}.1 -.1 -.2 ${CH[c]}.1 -.1`);
const pad = (s, l) => each(s, c => `${CH[c]}.${l}`);
const maj = s => s.replace(/\bC(\d)/g, 'C#$1').replace(/\bF(\d)/g, 'F#$1').replace(/\bG(\d)/g, 'G#$1');
const THEME = 'E5.3 D#5.1 E5.2 C5.4 A4.2 F5.3 E5.1 F5.2 D5.6 G#4.2 B4.2 D5.2 F5.4 E5.2 C5.2 B4.2 A4.2 E4.6 E5.3 D#5.1 E5.2 A5.4 E5.2 F5.2 G5.2 A5.2 D5.6 B4.2 D5.2 F5.2 E5.2 D5.2 G#4.2 A4.6 A4.4 -.2';
const THB = 'A5.2 G5.2 F5.2 E5.4 C5.2 F5.2 E5.2 D5.2 C5.6 D5.2 C5.2 B4.2 A4.2 B4.2 C5.2 B4.2 C5.2 D#5.2 E5.6';
const TCH = 'Am Am Dm Dm E E Am Am Am A7 Dm Dm E E Am Am', TCB = 'F C Dm Am G Am B7 E';
const VIL = 'D4.1 F4.1 A4.1 F4.1 D5.2 A4.2 Bb4.1 A4.1 G4.1 A4.1 F4.2 D4.2 G4.1 Bb4.1 D5.1 Bb4.1 G5.2 D5.2 E5.1 C#5.1 A4.1 C#5.1 E5.3 -.1 F5.1 E5.1 D5.1 C#5.1 D5.2 A4.2 Bb4.1 D5.1 G4.1 Bb4.1 A4.2 F4.2 E4.1 F4.1 G4.1 A4.1 Bb4.1 A4.1 G4.1 E4.1 D4.2 A4.2 D4.2 -.2';
const VIB = 'A4.3 C5.1 F5.2 C5.2 D5.3 C5.1 Bb4.2 G4.2 Bb4.3 G4.1 E4.2 G4.2 A4.3 G4.1 F4.2 -.2 F5.3 E5.1 D5.2 A4.2 Bb4.3 A4.1 G4.2 D4.2 C#5.2 E5.2 G5.2 E5.2 A4.2 B4.2 C#5.2 E5.2';
const SONGS = {
  theme: { bpm: 126, parts: [['harp', .85, THEME + ' ' + THB], ['thm', .42, '-.96 ' + THB], ['pizz', .8, wB(TCH + ' ' + TCB)], ['harp', .28, wC(TCH + ' ' + TCB)], ['organ', .2, pad(TCH + ' ' + TCB, 6)]] },
  village: { bpm: 122, parts: [['reed', .75, VIL + ' ' + VIB], ['pizz', .5, '-.64 ' + VIB], ['bass', .7, oB('Dm Gm Gm A7 Dm Gm A7 Dm F Bb C7 F Dm Gm A7 A7')], ['harp', .4, oC('DmL Gm Gm A7 DmL Gm A7 DmL F Bb C7 F DmL Gm A7 A7')], ['drum', .4, 'C3.2 E3.1 E3.1 D3.2 E3.2'], ['drum', .3, '-.7 B3.1']] },
  flight: { bpm: 172, parts: [['brass', .75, 'A4.1 C5.1 E5.1 A5.1 G#5.2 E5.2 F5.1 E5.1 D5.1 C5.1 B4.2 E4.2 A4.1 C5.1 E5.1 A5.1 B5.2 G5.2 A5.4 E5.2 -.2 F5.3 A5.1 G5.2 F5.2 E5.3 G5.1 F5.2 E5.2 D5.1 E5.1 F5.1 D5.1 B4.2 D5.2 E5.2 D#5.1 E5.1 G#5.2 E5.2'],
    ['str', .7, pad('Am Dm Am Am F C Dm E', 8)], ['bass', .75, each('Am Dm Am Am F C DmL E', c => { const b = BS[c], u = up5(b); return `${b}.1 ${b}.1 ${u}.1 ${b}.1 ${b}.1 ${b}.1 ${u}.1 ${b}.1`; })], ['harp', .28, oC('Am Dm Am Am F C Dm E')], ['drum', .6, 'C3.1 E3.1 D3.1 E3.1 C3.1 C3.1 D3.1 E3.1']] },
  battle: { bpm: 164, parts: [['brass', .8, 'E4.3 G4.3 B4.2 A4.3 F#4.3 D#4.2 E4.3 G4.3 E5.2 D#5.4 B4.4 E5.3 D5.3 C5.2 B4.3 A4.3 G4.2 A4.2 B4.2 C5.2 A4.2 B4.4 F#4.2 D#4.2'],
    ['harp', .5, each('Em B7 Em B7 C G Am B7', c => { const n = CH[c].split('+'); return [0,1,2,1,0,1,2,1].map(i => n[i].replace(/\d/, d => +d + 1) + '.1').join(' '); })], ['bass', .85, each('Em B7 Em B7 C G Am B7', c => `${BS[c]}.1 ${BS[c]}.1 -.1 ${BS[c]}.1 ${up5(BS[c])}.1 ${BS[c]}.1 ${BS[c]}.1 ${up5(BS[c])}.1`)], ['str', .5, pad('Em B7 Em B7 C G Am B7', 8)], ['drum', .7, 'C3.1 E3.1 D3.1 C3.1 E3.1 C3.1 D3.1 E3.1']] },
  library: { bpm: 84, parts: [['bell', .7, THEME], ['str', .5, pad(TCH, 6)], ['pizz', .35, wB(TCH)]] },
  tender: { bpm: 88, parts: [['bell', .5, maj(THEME)], ['str', .7, pad('A A D D E E A F#m A A7 D Bm E E A A', 6)], ['reed', .3, '-.48 ' + maj('E5.3 D#5.1 E5.2 A5.4 E5.2 F5.2 G5.2 A5.2 D5.6 B4.2 D5.2 F5.2 E5.2 D5.2 G4.2 A4.6 A4.6')], ['pizz', .5, wB('A A D D E E A F#m A A7 D Bm E E A A')]] },
  party: { bpm: 144, parts: [['reed', .6, maj(THEME)], ['harp', .5, maj(THEME)], ['bell', .4, '-.48 ' + maj('E5.3 D#5.1 E5.2 A5.4 E5.2 F5.2 G5.2 A5.2 D5.6 B4.2 D5.2 F5.2 E5.2 D5.2 G4.2 A4.6 A4.6')], ['bass', .75, wB('A A D D E E A F#m A A7 D Bm E E A A')], ['harp', .4, wC('A A D D E E A F#m A A7 D Bm E E A A')], ['drum', .4, 'C3.2 E3.2 E3.2 C3.2 F3.2 F3.2']] },
};
function compile(s) {
  if (s.ev) return s; let len = 0;
  const ps = s.parts.map(([i, v, q]) => { let t = 0; const e = []; for (const k of q.split(/\s+/)) { const j = k.lastIndexOf('.'), l = +k.slice(j + 1), n = k.slice(0, j); if (n !== '-') for (const m of n.split('+')) e.push([t, i, midi(m), l, v]); t += l; } len = Math.max(len, t); return { e, t }; });
  s.ev = []; for (const p of ps) for (let o = 0; o < len; o += p.t) for (const e of p.e) if (o + e[0] < len) s.ev.push([o + e[0], ...e.slice(1)]);
  s.ev.sort((a, b) => a[0] - b[0]); s.len = len; return s;
}
export function music(name) {
  if (!ac || cur?.name === name) return;
  if (cur) { const g = cur.g; g.gain.setTargetAtTime(0, ac.currentTime, .22); setTimeout(() => g.disconnect(), 1800); cur = null; }
  if (!name) return;
  const s = compile(SONGS[name]), g = ac.createGain(); g.connect(musBus); const w = ac.createGain(); w.gain.value = .28; g.connect(w); w.connect(wet);
  cur = { name, s, g, i: 0, t0: ac.currentTime + .12, u: 30 / s.bpm };
}
function tick() {
  if (!cur || ac.state !== 'running') return; const c = cur, now = ac.currentTime;
  for (let n = 0; n < 80; n++) {
    const e = c.s.ev[c.i], t = c.t0 + e[0] * c.u; if (t > now + .22) break;
    if (t > now - .1) INST[e[1]](mtof(e[2]), Math.max(now, t), e[3] * c.u, e[4], c.g);
    if (++c.i >= c.s.ev.length) { c.i = 0; c.t0 += c.s.len * c.u; if (c.t0 < now - 1) c.t0 = now; }
  }
}
export const checkSongs = () => { const o = {}; for (const k in SONGS) { let q = SONGS[k].parts.map(p => p[2].split(/\s+/).reduce((a, x) => a + +x.slice(x.lastIndexOf('.') + 1), 0)); compile(SONGS[k]); o[k] = q; } return o; };

// ---------- effects ----------
let dry;
const S = {
  step: (t, o) => nz(t, .05, .12, o, 'lowpass', 500 + Math.random() * 300),
  sel: (t, o) => osc('square', 660, t, t + .06, env(t, .002, .05, .08, o)),
  ok: (t, o) => { osc('square', 660, t, t + .06, env(t, .002, .05, .1, o)); osc('square', 990, t + .05, t + .16, env(t + .05, .002, .09, .1, o)); },
  get: (t, o) => ['A4','C#5','E5','A5'].forEach((n, i) => INST.bell(mtof(midi(n)), t + i * .08, .2, .7, o)),
  friend: (t, o) => ['A4','E5','D5','F#5','A5'].forEach((n, i) => { INST.bell(mtof(midi(n)), t + i * .11, .2, .8, o); INST.harp(mtof(midi(n)), t + i * .11, .2, .5, o); }),
  chime: (t, o, k = 0) => { const m = 69 + [0,2,4,5,7,9,11,12,14,16,17,19,24][k % 13]; INST.bell(mtof(m), t, .2, .8, o); },
  thunder: (t, o) => { const b = nz(t, 2.2, 1.1, o, 'lowpass', 900, .5); b.frequency.exponentialRampToValueAtTime(70, t + 1.6); nz(t, .12, .5, o, 'highpass', 2000); },
  crash: (t, o) => { nz(t, .5, .9, o, 'lowpass', 1400).frequency.exponentialRampToValueAtTime(150, t + .4); const a = osc('triangle', 120, t, t + .4, env(t, .002, .35, .7, o)); a.frequency.exponentialRampToValueAtTime(40, t + .3); for (let i = 0; i < 4; i++) nz(t + .18 + i * .09, .06, .3, o, 'bandpass', 700 + i * 300, 3); },
  creak: (t, o) => { const b = ac.createBiquadFilter(); b.type = 'bandpass'; b.frequency.value = 900; b.Q.value = 4; b.connect(env(t, .05, .9, .5, o)); const a = osc('sawtooth', 70, t, t + 1, b); for (let i = 0; i < 9; i++) a.frequency.linearRampToValueAtTime(60 + Math.random() * 70, t + (i + 1) * .1); },
  squeak: (t, o) => { for (let i = 0; i < 3; i++) { const a = osc('triangle', 900 + i * 90, t + i * .24, t + i * .24 + .2, env(t + i * .24, .02, .17, .3, o)); a.frequency.linearRampToValueAtTime(1500 + i * 120, t + i * .24 + .16); } },
  drain: (t, o) => { const b = nz(t, 2, .6, o, 'bandpass', 1300, 2, .05); b.frequency.exponentialRampToValueAtTime(200, t + 1.8); for (let i = 0; i < 9; i++) { const a = osc('sine', 260 - i * 14, t + i * .19, t + i * .19 + .15, env(t + i * .19, .01, .12, .3, o)); a.frequency.exponentialRampToValueAtTime(560 - i * 20, t + i * .19 + .12); } },
  poof: (t, o) => { nz(t, .45, .6, o, 'lowpass', 2600).frequency.exponentialRampToValueAtTime(200, t + .4); const a = osc('sine', 300, t, t + .35, env(t, .01, .3, .3, o)); a.frequency.exponentialRampToValueAtTime(1100, t + .3); },
  flap: (t, o) => nz(t, .09, .2, o, 'lowpass', 900),
  gulp: (t, o) => { const a = osc('sine', 500, t, t + .12, env(t, .004, .1, .4, o)); a.frequency.exponentialRampToValueAtTime(1300, t + .08); },
  hit: (t, o) => { nz(t, .14, .7, o, 'lowpass', 1800); const a = osc('square', 240, t, t + .3, env(t, .002, .26, .22, o)); a.frequency.exponentialRampToValueAtTime(70, t + .25); },
  yelp: (t, o) => { const a = osc('sawtooth', 500, t, t + .3, env(t, .01, .26, .22, o)); a.frequency.linearRampToValueAtTime(900, t + .07); a.frequency.exponentialRampToValueAtTime(260, t + .28); },
  sneeze: (t, o) => { const a = osc('sawtooth', 170, t, t + .5, env(t, .3, .15, .22, o)); a.frequency.linearRampToValueAtTime(420, t + .42); nz(t + .5, .3, .9, o, 'bandpass', 2400, .7); osc('sawtooth', 300, t + .5, t + .75, env(t + .5, .003, .22, .3, o)).frequency.exponentialRampToValueAtTime(90, t + .74); },
  shush: (t, o) => nz(t, 1, .55, o, 'bandpass', 4600, 1.2, .12),
  stamp: (t, o) => { const a = osc('sine', 160, t, t + .3, env(t, .001, .25, 1, o)); a.frequency.exponentialRampToValueAtTime(45, t + .12); nz(t, .07, .7, o, 'lowpass', 2500); },
  knock: (t, o) => [0, .17, .34].forEach(d => { osc('triangle', 170, t + d, t + d + .12, env(t + d, .001, .1, .7, o)); nz(t + d, .03, .4, o, 'lowpass', 1500); }),
  organ: (t, o) => [['A5',.0,.09],['G5',.09,.09],['A5',.18,.8],['G5',1.1,.12],['F5',1.22,.12],['E5',1.34,.12],['D5',1.46,.12],['C#5',1.6,.4],['D5',2.05,.9]].forEach(([n, d, l]) => { for (const k of [0, -12]) INST.organ(mtof(midi(n) + k), t + d, l, 1.3, o); }),
  sting: (t, o) => ['A2','C3','D#3','A3','C4','F#4'].forEach(n => INST.organ(mtof(midi(n)), t, 1.3, 1.2, o)),
  meow: (t, o) => { const b = ac.createBiquadFilter(); b.type = 'bandpass'; b.Q.value = 3; b.frequency.setValueAtTime(700, t); b.frequency.linearRampToValueAtTime(1800, t + .15); b.frequency.linearRampToValueAtTime(800, t + .5); b.connect(env(t, .05, .5, .9, o)); const a = osc('sawtooth', 480, t, t + .6, b); a.frequency.linearRampToValueAtTime(680, t + .16); a.frequency.linearRampToValueAtTime(400, t + .55); },
  quack: (t, o) => [0, .2, .36].forEach(d => { const b = ac.createBiquadFilter(); b.type = 'bandpass'; b.frequency.value = 1300; b.Q.value = 3; b.connect(env(t + d, .01, .12, .6, o)); osc('sawtooth', 270, t + d, t + d + .15, b).frequency.linearRampToValueAtTime(190, t + d + .13); }),
  shutter: (t, o) => { nz(t, .03, .7, o, 'highpass', 3000); nz(t + .09, .05, .6, o, 'bandpass', 1800); osc('sine', 1800, t + .15, t + 1.2, env(t + .15, .2, .7, .05, o)).frequency.linearRampToValueAtTime(4200, t + 1.1); },
  marbles: (t, o) => { for (let i = 0; i < 16; i++) INST.bell(1700 + Math.random() * 1700, t + i * .05 + Math.random() * .04, .1, .22, o); },
  swirl: (t, o) => { for (let i = 0; i < 14; i++) osc('square', 220 * 1.13 ** i, t + i * .05, t + i * .05 + .09, env(t + i * .05, .003, .08, .1, o)); nz(t, .8, .4, o, 'bandpass', 500, 2, .3).frequency.exponentialRampToValueAtTime(5000, t + .8); },
  whoosh: (t, o) => { nz(t, .35, .4, o, 'bandpass', 500, 1.5, .1).frequency.exponentialRampToValueAtTime(2600, t + .3); },
  win: (t, o) => [['A4',0],['A4',.12],['A4',.24],['A4',.36],['F4',.72],['G4',1.08],['A4',1.44],['G4',1.68],['A4',1.8]].forEach(([n, d]) => { INST.brass(mtof(midi(n)), t + d, .14, 1, o); INST.brass(mtof(midi(n) - 5), t + d, .14, .7, o); }),
};
export function sfx(n, k) { if (!ac || ac.state !== 'running') return; if (!dry) { dry = ac.createGain(); dry.connect(sfxBus); const w = ac.createGain(); w.gain.value = .22; dry.connect(w); w.connect(wet); } S[n](ac.currentTime + .005, dry, k); }

// Babble: each vowel gets a pair of formants, pitched per character.
const FM = { a: [800, 1200], e: [500, 1900], i: [320, 2300], o: [480, 850], u: [340, 800] };
export function blip(ch, v) {
  if (!ac || ac.state !== 'running') return; const t = ac.currentTime + .004, c = ch.toLowerCase();
  const f = FM[c] || FM['aeiou'[c.charCodeAt(0) % 5]], p = v.p * (1 + (Math.random() - .5) * (v.r ?? .22)), L = v.l || .07;
  const e = env(t, .006, L, (v.v || 1) * .55, sfxBus);
  f.forEach((q, i) => { const b = ac.createBiquadFilter(); b.type = 'bandpass'; b.frequency.value = q * (v.f || 1); b.Q.value = 5; b.connect(e); osc(v.w || 'sawtooth', p, t, t + L + .03, b); });
  if (v.air) nz(t, L, .1 * v.air, sfxBus, 'bandpass', 3000);
}
// Looping ambience: wind and river
const amb = {};
export function ambient(n, v) {
  if (!ac) return; let a = amb[n];
  if (!a) { if (!v) return; const s = ac.createBufferSource(); s.buffer = noiseBuf; s.loop = true; const b = ac.createBiquadFilter(); b.type = 'bandpass'; b.frequency.value = n === 'wind' ? 380 : 1100; b.Q.value = n === 'wind' ? 2.5 : .6; const g = ac.createGain(); g.gain.value = 0; s.connect(b); b.connect(g); g.connect(sfxBus); s.start(); if (n === 'wind') { const l = ac.createOscillator(), lg = ac.createGain(); l.frequency.value = .13; lg.gain.value = 170; l.connect(lg); lg.connect(b.frequency); l.start(); } a = amb[n] = g; }
  a.gain.setTargetAtTime(v, ac.currentTime, .3);
}
