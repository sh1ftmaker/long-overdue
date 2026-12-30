// A completely unnecessary turn-based battle about a library fine.
import { G, cast, inp, wait, tween, until, fade, cam, pop, poof, sparkle, box, menuBox, ui, choose, shot } from './game.js';
import { lerp, clamp } from './engine.js';
import { text, wrap, measure } from './font.js';
import { sfx, music, blip } from './audio.js';

export async function battle(area) {
  const C = cast.count, Q = cast.quill, B = cast.brenda, S = { hp: 312, shown: 312, msg: '', col: '#fff', n: 0, turn: 0 }; let bl = 0, wipe = 0;
  G.noskip = G.nocull = 1; G.mode = 'cut'; G.skip = false; sfx('swirl'); G.over2 = (c, W, H) => { for (let i = 0; i < 12; i++) { const w = W * wipe; c.fillStyle = i % 2 ? '#0a0618' : '#3a1040'; c.fillRect(i % 2 ? 0 : W - w, i * H / 12, w, H / 12 + 1); } };
  await tween(.8, t => { G.cam.roll = t * 1.2; G.cam.f = .8 - t * .45; wipe = t; }); G.cam.roll = 0;
  C.at(-1.9, -3.4, 2.1); Q.at(1.7, -4.3, -1.1); Q.y = 0; B.free = true; B.x = -2.7; B.y = 1.9; B.z = -3; B.tr = 2; C.pose = 'cape'; Q.pose = 'hips'; C.mood = Q.mood = 0; music('battle'); let orb = 0, foc = null;
  const base = () => { const a = .12 + Math.sin(orb * .35) * .28, d = ui.h > ui.w ? 6.6 : 5.9; return { p: [Math.sin(a) * d - .1, 2.5 + Math.sin(orb * .5) * .2, -3.8 + Math.cos(a) * d], l: [-.1, ui.h > ui.w ? .9 : .92, -3.9], f: .72 }; };
  const old = area.update; area.update = dt => { old(dt); orb += dt; S.shown = lerp(S.shown, S.hp, Math.min(1, dt * 7)); if (S.n < S.msg.length) { const o = S.n | 0; S.n += dt * 60; if ((S.n | 0) % 5 === 0 && (S.n | 0) !== o) sfx('sel'); } if (!foc) G.cam = base(); };
  G.overlay = (c, W, H) => { if (!bl) return; const port = H > W, [sT, , sB] = ui.s, w = Math.min(W - 12, 380), x = (W - w) / 2 | 0, h = 71, y = H - h - 7 - sB - (port ? H * .06 : 0), mw = port ? w : Math.round(w * .54);
    if (S.msg) { const l = wrap(S.msg, w - 18), hh = l.length * 11 + 9, yy = (port ? H * .13 : 22) + sT; box(x, yy, w, hh, { a: 'rgba(40,60,130,.94)', b: 'rgba(16,20,64,.95)', line: '#a8b8e8' }); let n = S.n | 0; l.forEach((q, i) => { text(c, q.slice(0, Math.max(0, n)), x + 9, yy + 6 + i * 11, S.col); n -= q.length + 1; }); }
    const blue = { a: 'rgba(48,56,136,.95)', b: 'rgba(14,14,56,.96)', line: '#a8b8e8' }, sy = port ? y - 44 : y, sx = port ? x : x + mw + 4, sw = port ? w : w - mw - 4, sh = port ? 40 : h; box(sx, sy, sw, sh, blue);
    text(c, 'COUNT', sx + 8, sy + 7, '#fff'); const low = S.hp < 40; text(c, `${Math.round(S.shown)}/312`, sx + sw - 8, sy + 7, low ? '#ff7088' : '#fff', { align: 'r' }); text(c, 'DIGNITY', sx + 8, sy + 19, '#90a8e8'); c.fillStyle = '#0c0a28'; c.fillRect(sx + 8, sy + 29, sw - 16, 5); c.fillStyle = low ? '#e84860' : '#50d8a0'; c.fillRect(sx + 9, sy + 30, Math.max(1, (sw - 18) * S.shown / 312), 3); if (!port) { text(c, 'MS. QUILL', sx + 8, sy + 43, '#a0d8f8'); text(c, 'RIGHT: 9999', sx + 8, sy + 54, '#90a8e8'); }
    if (G.menu) menuBox(G.menu, x, y, mw, 15.5); else box(x, y, mw, h, blue); };
  const msg = async (s, d = 1.5, col = '#fff') => { S.msg = s; S.n = 0; S.col = col; let t = 0; await until(dt => { t += dt; if (S.n >= s.length && inp.a && t > .25) return true; if (inp.a) S.n = s.length; return t > d + s.length / 60 + .35; }); };
  const hurt = async (n, s) => { S.hp = Math.max(1, S.hp - n); C.mood = 3; C.pose = 'cower'; G.shake = .8; sfx('hit'); pop(String(n), [C.x, 1.9, C.z], '#fff'); poof(C.x, 1.2, C.z, 8, [1, .8, .6]); await msg(s, 1.3); C.mood = 0; C.pose = 'cape'; };
  const lunge = async (a, dx) => { const x = a.x; await tween(.18, t => a.x = x + dx * t); tween(.35, t => a.x = x + dx * (1 - t)); };
  G.cam = base(); bl = 1; await tween(.5, t => wipe = 1 - t); G.over2 = null; await msg('THE FINE draws near!', 1);
  const OPT = [['Blame the post', 'blame'], ['Hypnotise', 'hyp'], ['Swish cape', 'cape'], ['Send Brenda', 'bren']], ATK = ['receipt', 'shush', 'stare'];
  for (let turn = 0; turn < 3; turn++) {
    S.msg = 'What will the Count do?'; S.n = 0; S.col = '#f8e8a0'; const i = await choose(OPT.map(o => o[0]), { custom: 1 }), [, k] = OPT.splice(i, 1)[0];
    if (k === 'blame') { C.pose = 'shrug'; await msg('COUNT blames the post!', .9); sfx('whoosh'); pop('MISS', [Q.x, 2, Q.z], '#c0c8e0'); await msg('MS. QUILL was the post. In 1741. For a bit of extra money.'); }
    if (k === 'hyp') { C.pose = 'point'; C.mood = 3; foc = 1; G.cam = { p: [C.x + .9, 1.95, C.z - .3], l: [C.x - .1, 1.72, C.z - .05], f: .6 }; G.cam.p = [C.x + 1.7, 1.8, C.z + .7]; sfx('swirl'); await msg('COUNT gazes deep into her eyes!', 1); foc = null; C.mood = 0; await msg("MS. QUILL has her reading glasses on. He's just a blur."); }
    if (k === 'cape') { C.pose = 'up'; sfx('whoosh'); await lunge(C, .8); sfx('crash'); G.shake = 1; for (let q = 0; q < 14; q++) sparkle(Q.x + (Math.random() - .5) * 1.5, 1 + Math.random() * 1.6, Q.z + .5, [.8, .6, 1]); pop('9999', [Q.x, 2.1, Q.z], '#ffe070', 3); await msg('COUNT swishes his cape! 9999 DRAMA!', 1.1); await msg('It has no financial effect.'); }
    if (k === 'bren') { sfx('flap'); const bx = B.x; await tween(.5, t => B.x = lerp(bx, .5, t)); await msg('BRENDA appears for the defence!', .9); await msg('BRENDA reviews the evidence... and joins the other side.'); B.x = 2.7; B.tr = -1.2; await tween(.3, () => {}); }
    C.pose = 'cape'; const a = ATK[turn]; await wait(.15);
    if (a === 'receipt') { Q.pose = 'point'; await msg('MS. QUILL uses ITEMISED RECEIPT!', .9); await lunge(Q, -.7); await hurt(114, 'It is four metres long.'); }
    if (a === 'shush') { Q.pose = 'think'; await msg('MS. QUILL uses SHUSH!', .8); sfx('shush'); G.shake = .4; await wait(.5); await hurt(98, 'COUNT is silenced! He mimes a complaint.'); }
    if (a === 'stare') { Q.pose = 'hips'; foc = 1; G.cam = { p: [Q.x - 1.3, 2, Q.z + 1.2], l: [Q.x, 1.95, Q.z], f: .55 }; await msg("MS. QUILL is NOT ANGRY, JUST DISAPPOINTED.", 1.3); foc = null; sfx('sting'); await hurt(99, "It's super effective!"); }
    Q.pose = 'idle';
  }
  C.pose = 'shy'; B.x = -2.7; B.tr = 2; music(null); await msg('COUNT has 1 DIGNITY left.', 1); S.msg = 'Only one thing left to try...'; S.n = 0; S.col = '#f8e8a0'; await choose(['Say sorry'], { custom: 1 });
  C.pose = 'bow'; sfx('get'); foc = 1; G.cam = { p: [C.x + 1.7, 1.6, C.z + 1.5], l: [C.x + .1, 1.35, C.z], f: .7 }; await msg('COUNT uses SAY SORRY.', 1.2); foc = null; Q.mood = 3; sfx('win'); for (let i = 0; i < 24; i++) sparkle(Q.x + (Math.random() - .5) * 2, .8 + Math.random() * 1.9, Q.z + .4, [1, .7, .8]); pop('CRITICAL', [Q.x, 2.2, Q.z], '#ffb0c0'); await msg("It's super sincere!", 1.7, '#ffc8d8'); await msg('THE FINE was defeated! Gained 312 years of perspective.', 1.7);
  await fade(1, .5, '#08060f'); G.overlay = null; bl = 0; area.update = old; G.noskip = G.nocull = 0; G.jobs = G.jobs.filter(j => j.keep); B.free = false; Q.mood = 0; G.fade.a = 1; fade(0, .7);
}
