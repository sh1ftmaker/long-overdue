// LONG OVERDUE - the script, in order, from coffin to book club.
import { G, cast, inp, say, narr, choose, chat, meet, pop, poof, sparkle, cut, load, play, inter, wait, tween, until, fade, walk, cam, shot, ground, ui, box, menuBox, hit } from './game.js';
import { N, mesh, hex, lerp, clamp, view, trs, rng, drawMesh, ident, mul, project } from './engine.js';
import { glyphs, text, wrap, measure } from './font.js';
import { sfx, music, ambient } from './audio.js';
import * as Wd from './worlds.js';
import { battle } from './battle.js';
const PI = Math.PI;
const pose = (a, p, m) => { cast[a].pose = p; if (m !== undefined) cast[a].mood = m; };
const face = (a, b) => { cast[a].look(cast[b]); };
const setClock = m => { G.clock = Math.max(G.clock || 0, m); };
let bookIn, donutIn;

// ================= TITLE =================
function letters() {
  return mesh(b => { const r = rng(3); const word = (s, y, c1, c2) => { let w = 0; for (const c of s) w += glyphs[c.charCodeAt(0) - 32].length + 1; let x = -(w - 1) / 2; for (const c of s) { const g = glyphs[c.charCodeAt(0) - 32]; g.forEach((col, i) => { let j = 0; while (j < 7) { if (!(col >> j & 1)) { j++; continue; } let k = j; while (k < 7 && col >> k & 1) k++; const top = y + 7 - j, bot = y + 7 - k, m = t => [0, 1, 2].map(q => lerp(c2[q], c1[q], clamp((t - y) / 7, 0, 1))); const A = m(top), B = m(bot); b.quad([x+i,bot,.6],[x+i+1,bot,.6],[x+i+1,top,.6],[x+i,top,.6], { c4: [B,B,A,A], e: .75, t: 'grain' }); b.box(x + i + .5, bot, 0, 1, top - bot, 1.2, { c: A.map(v => v * .4), e: .5, skip: 'f', bot: 1 }); if (k === 7 && r() > .45) { const l = .5 + r() * 2.2; b.box(x + i + .5, bot - l, .1, .55, l, .6, { c: B, e: .7 }); } j = k; } }); x += g.length + 1; } };
    word('LONG', 9, hex('#fff0c0'), hex('#f0a848')); word('OVERDUE', 0, hex('#ff5870'), hex('#90102c')); });
}
let logo;
async function title() {
  const a = Wd.titleSet(); load(a, []); G.mode = 'title'; G.clock = null; G.obj = ''; G.barsTo = 0; G.met.clear(); G.stats = { t: 0, moths: 0, bumps: 0, extras: 0 }; logo ||= letters(); music('theme');
  let t = 0, next = 3, fl = 0, go = false; const base = a.env.top.slice(), bf = a.env.fog.slice(), bats = [0, 1, 2, 3, 4].map(i => ({ p: i * 1.9, r: 5 + i * 1.4 })), bm = mesh(b => { b.box(0, -.1, 0, .16, .22, .16, { c: [.02, .01, .05], e: 1 }); }), wm = mesh(b => b.quad([0, -.1, 0], [.7, -.2, 0], [.8, .2, 0], [0, .1, 0], { c: [.02, .01, .05], e: 1 }));
  a.update = dt => { t += dt; const q = Math.sin(t * .11) * .5, port = ui.h > ui.w; G.cam = { p: [Math.sin(q) * 25, 6 + Math.sin(t * .2), Math.cos(q) * 25 - 3], l: [0, port ? 9 : 11, -4], f: port ? .72 : .8 }; if ((next -= dt) < 0) { next = 6 + Math.random() * 7; fl = 1; sfx('thunder'); } fl *= 1 - 5 * dt; const k = fl > .25 ? fl * (.6 + Math.random() * .4) : 0; a.env.top = base.map(v => v + k * .5); a.env.fog = bf.map(v => v + k * .4); };
  a.draw = () => {
    for (const b of bats) { const h = t * .5 + b.p, M = trs(Math.sin(h) * b.r, 14 + Math.sin(h * 2.3) * 1.6, Math.cos(h) * b.r - 5, 0, h + PI / 2, 0, 1.1); drawMesh(bm, M, { nofog: true }); for (const s of [0, PI]) drawMesh(wm, mul(M, trs(0, 0, 0, 0, s, Math.sin(t * 14 + b.p) * .6)), { nofog: true }); }
    const port = view.h > view.w, d = 9, wd = view.th * d * 2, s = Math.min(wd * (port ? .9 : .7) / 41, view.tv * d * 2 * .42 / 17), yaw = Math.atan2(-view.f[0], -view.f[2]), up = view.tv * d * (port ? .42 : -.02), pit = Math.asin(view.f[1]);
    const P = [0, 1, 2].map(i => view.pos[i] + view.f[i] * d + view.u[i] * up); drawMesh(logo, trs(...P, pit + Math.sin(t * .9) * .04, yaw + Math.sin(t * .6) * .16, 0, s), { nofog: true });
  };
  G.overlay = (c, W, H) => { const y = H * (H > W ? .7 : .82); text(c, 'A VAMPIRE ERRAND', W / 2, y - 17, '#d8c8f0', { align: 'c', out: '#120820' }); if (Math.sin(t * 4) > -.4) text(c, G.coarse ? 'TAP TO RISE' : 'PRESS ENTER TO RISE', W / 2, y, '#f8d868', { align: 'c', out: '#120820' }); if (!G.coarse) text(c, 'WASD / ARROWS   E: TALK   M: MUTE', W / 2, H - 14, '#9a8cb8', { align: 'c', out: '#120820' }); if (inp.a && !go) go = true; };
  await fade(0, 1.2); await until(() => go); sfx('sting'); music('theme'); await fade(1, .8, '#08060f'); G.overlay = null;
}
const card = async (a, b) => { let k = 0; G.over2 = (c, W, H) => { c.globalAlpha = k; text(c, a, W / 2, H / 2 - 12, '#f0e0c0', { align: 'c', k: 2 }); text(c, b, W / 2, H / 2 + 12, '#a898c8', { align: 'c' }); c.globalAlpha = 1; }; await tween(.5, t => k = t); await wait(1.3); await tween(.4, t => k = 1 - t); G.over2 = null; };

// ================= 1. THE CASTLE =================
async function castle() {
  const a = Wd.hall(), { n } = a, C = cast.count, B = cast.brenda, R = cast.reginald; G.clock = 1; G.obj = '';
  bookIn ||= C.p.hL.add(N(Wd.bookM)); donutIn ||= C.p.hR.add(N(Wd.donutM)); bookIn.rx = 1.4; bookIn.y = -.05; bookIn.z = .1; donutIn.y = -.05; donutIn.z = .1; bookIn.hide = donutIn.hide = true;
  C.at(-4, -.6, .3); C.seated = false; B.x = 5; B.y = 3.6; B.z = 1; B.free = true; B.perch = false; R.at(6.3, -3.9, -.35); R.p.eyes; load(a, [C, B, R], C); R.pose = 'stiff';
  await cut(async () => {
    music('theme'); ambient('wind', .05); G.fade.a = 1; await card('CASTLE DREADMOOR', 'An hour before sunrise');
    cam([6.5, 4.4, 8], [-1, 1.4, -2], .8); C.pose = 'up'; fade(0, .8); await cam([-1.2, 2, 3.4], [-4, 1.4, -1.2], .72, 2.6);
    await say('count', 'Another night of unspeakable evil draws to a close.');
    pose('count', 'idle'); await say('count', 'I alphabetised the candles.');
    B.tr = -PI / 2; cam([1.2, 2.3, 4], [-1.6, 1.7, -.6], .78); await Promise.all([tween(1.2, t => { B.x = lerp(5, -2.5, t); B.y = lerp(3.6, 1.85, t); B.z = lerp(1, -.2, t); }), wait(1.2)]);
    face('count', 'brenda'); await say('brenda', 'Post.');
    await say('count', 'At this hour? Is it my nemesis?'); await say('brenda', "You haven't got a nemesis, sir. You've got a library."); 
    sfx('sting'); await letter();
    C.mood = 3; C.hop = 1; pose('count', 'cower'); await say('count', 'My CASTLE?!'); C.hop = 0;
    await say('brenda', 'Due back at sunrise. The sun is the big hot thing that...'); C.mood = 0; pose('count', 'hips'); await say('count', 'I KNOW what the sun does, Brenda.');
    pose('count', 'think'); await say('count', 'But where did I leave the wretched book?');
    cam([-1.4, 1.5, .4], [-3.2, .5, -2.4], .6); G.drift = .05; await say('brenda', "It's been holding up your coffin since 1714.", 0); pose('count', 'idle');
  });
  G.obj = 'Get the book from under the coffin'; G.goal = [-3, 1.25, -1.9]; B.free = false;
  let done = false;
  const bookI = inter({ x: -3, z: -1, y: 1.1, r: 1.35, label: 'Take the book', goal: 1, fn: async o => {
    o.off = true; G.goal = null; C.at(-2.7, -.75, PI + .5); cam([-.6, 1.8, 2.2], [-3.6, .7, -2], .7); pose('count', 'offer'); await wait(.5); sfx('get'); n.book.hide = true; bookIn.hide = false; C.tr = .2; pose('count', 'up', 4);
    for (let i = 0; i < 8; i++) sparkle(C.x + Math.random() - .5, 2.2 + Math.random() * .5, C.z + .3); await say('count', 'Got it! And nothing whatsoever has gone wr...', 0);
    cam([.2, 2, 2.6], [-3.4, .8, -1.8], .74); sfx('creak'); await tween(.8, t => { n.coffin.rz = -t * .16; n.coffin.y = .52 - t * .06; }); sfx('crash'); G.shake = 1; C.mood = 3; pose('count', 'cower'); poof(-3, .5, -2, 16, [.6, .55, .7]); n.lid.rx = -1.5; await tween(.2, t => { n.coffin.rz = -.16 - t * .1; n.coffin.x = -4.2 + t * .3; n.legs.hide = t > .5; }); await wait(.3); sfx('organ'); await wait(1.2);
    pose('count', 'idle', 0); face('count', 'brenda'); await say('brenda', 'Three hundred years asleep on "How to Make Friends".'); pose('count', 'hips'); await say('count', 'I was absorbing it.'); await say('brenda', 'Through the mattress.'); pose('count', 'idle');
    G.obj = 'Leave by the front door (yes, outside)'; G.goal = [7.2, 2.6, .3];
    a.inter.push({ x: 7.1, z: .3, r: 1.7, y: 1.8, label: 'Go outside', goal: 1, fn: async () => {
      G.goal = null; await walk(C, 6.4, .3, 2, PI / 2); pose('count', 'shy'); await say('count', "Outside. It's so... full of weather."); await say('brenda', 'When did you last go out?'); pose('count', 'think'); await say('count', 'What year did they stop having pirates?'); await say('brenda', 'Right. Off we pop.');
      pose('count', 'idle'); cam([2.6, 2, 3.6], [7, 1.4, 0], .75); sfx('creak'); await tween(1, t => n.door.ry = t * 1.7); await Promise.all([walk(C, 8.4, .2, 2.2), fade(1, 1)]); done = true; G.endPlay?.(); } });
  } });
  inter({ x: -1, z: -4.6, r: 1.1, label: 'Portrait', fn: async () => { C.tr = PI; await wait(.2); cam([-1, 2.2, -2.4], [-1, 2.2, -5.8], .7); await say('count', 'Mother. She said I would never leave the castle.', 0); await say('brenda', 'She said you never leave the castle, sir. It was a complaint.', 0); } });
  inter({ x: 3.4, z: -2.9, r: 1.2, label: 'Pipe organ', fn: async () => { C.tr = PI; pose('count', 'cheer'); cam([5.6, 2.2, -.4], [3.4, 1.7, -4.6], .8); sfx('organ'); G.shake = .5; await wait(2.8); pose('count', 'idle'); await say('count', 'Every visitor deserves an ominous welcome.'); await say('brenda', "You've had one visitor. He was reading the meter."); } });
  inter({ x: 6.2, z: -4.7, r: .85, label: 'Mirror', fn: async () => { C.tr = PI; await wait(.2); cam([6, 1.9, -2.4], [6.2, 1.6, -5.6], .7); await say('count', 'Brenda, how do I look?', 0); await say('brenda', 'Like a wall, sir. Same as ever.', 0); } });
  inter({ x: 6.3, z: -3.9, r: 1.45, y: 2, label: 'Suit of armour', fn: async o => { face('count', 'reginald'); if (G.met.has('reginald')) { await say('reginald', 'Knock them dead, sir. Or do not. Up to you.'); return; } await say('count', 'Good evening, empty suit of armour.'); await say('reginald', 'Evening.'); C.mood = 3; pose('count', 'cower'); await say('count', 'You can TALK?'); await say('reginald', 'Since 1402. You always seemed so busy.'); C.mood = 0; pose('count', 'shy'); await say('count', 'I once told you about my feelings for an hour.'); await say('reginald', 'It was a good hour, sir.'); pose('count', 'idle'); meet('reginald', 'Sir Reginald, empty'); o.r = 1.3; } });
  inter({ x: -6.6, z: .7, r: 1.2, y: 1.4, label: 'Pile of letters', fn: async () => { C.tr = -PI / 2; await say('count', 'Reminder. Second reminder. Two hundred and ninth reminder.'); await say('brenda', 'I did leave them on your pillow.'); await say('count', 'I thought they were very flat admirers.'); } });
  if (!done) await play();
}
async function letter() {
  let k = 0; const L = ['FINAL NOTICE', '', 'To: Count I. von Dreadmoor', 'Item: "How to Make Friends"', 'Borrowed: 1714', 'Days overdue: 113,956', '', 'Fine: ONE CASTLE (yours)', 'Pay or return by SUNRISE.', '', 'Kind regards, Ms. A. Quill'];
  let go = false, t = 0; const t0 = G.t; if (G.skip) return; G.over2 = (c, W, H) => { t = G.t - t0; c.fillStyle = `rgba(6,4,14,${.72 * k})`; c.fillRect(0, 0, W, H); const w = Math.min(196, W - 20), h = 158, x = (W - w) / 2 | 0, y = lerp(H, (H - h) / 2 - 4, k) | 0; c.fillStyle = '#5a3c30'; c.fillRect(x + 3, y + 3, w, h); c.fillStyle = '#f0e2c0'; c.fillRect(x, y, w, h); c.fillStyle = '#e0cc9c'; for (let i = 0; i < 30; i++) c.fillRect(x + (i * 53 % (w - 4)), y + (i * 37 % (h - 3)), 3, 2); L.forEach((l, i) => text(c, l, x + w / 2, y + 12 + i * 12, i === 0 || i === 7 ? '#b01c38' : '#3c2838', { align: 'c', sh: false })); c.fillStyle = '#b01c38'; c.fillRect(x + w - 26, y + h - 24, 15, 15); c.fillRect(x + w - 28, y + h - 21, 19, 9); if (t > .8 && Math.sin(t * 6) > 0) text(c, inp.touch ? 'TAP' : 'ENTER', W / 2, Math.min(H - 12, y + h + 8), '#f8d868', { align: 'c' }); if (t > .5 && inp.a) go = true; };
  await tween(.5, v => k = v); await until(() => go || G.skip); await tween(.3, v => k = 1 - v); G.over2 = null;
}

// ================= 2. THE VILLAGE =================
async function street() {
  const a = Wd.street(), { n } = a, C = cast.count, B = cast.brenda, { colin, tilly, dolores, wick, biscuits } = cast; setClock(9); bookIn.hide = false;
  C.at(.2, -2.6, 0); B.free = false; B.x = -.6; B.z = -2.4; B.y = 1.7; colin.at(12.6, -2.2, -.9); tilly.at(31.4, -1.5, -.6); dolores.at(45.4, -3.75, 0); wick.at(26.6, 2, -.6); biscuits.at(22, -3.3, 0); biscuits.lift = 1.05; load(a, [C, B, colin, tilly, dolores, wick, biscuits], C); biscuits.y = 1.05; colin.soft = 1;
  let riverOn = true, over = 0; a.maxX = 12.2; const base = { ...a.env };
  a.update = dt => { if (riverOn) n.water.o.uv = [0, (G.t * .22) % 1]; ambient('river', riverOn && G.mode !== 'flight' ? clamp(.13 - Math.abs(G.cam.l[0] - 15) * .012, 0, .13) : 0); const e = Wd.dawn(clamp(G.clock / 60 * .95, 0, 1)); for (const k of ['top', 'fog', 'amb', 'lc', 'stars', 'sun']) a.env[k] = e[k]; };
  G.fade.a = 1; music('village'); ambient('wind', .03);
  await cut(async () => {
    cam([4.5, 5.6, 10], [-1.5, 4.6, -9], .9); fade(0, .9); C.x = .2; C.z = -5; C.tr = 0; C.pose = 'cape'; cam([7, 3.6, 7], [0, 3, -5], .95, 3); await walk(C, .4, -1, 1.9); await wait(.5);
    await say('count', 'Tremble, mortals! The Count walks among you!'); pose('count', 'idle'); cam([-3.6, 2.6, 4.8], [6, 1.6, -1.6], .8); await wait(1); await say('count', '...Where are the torches? The pitchforks? In my day there was a TURNOUT.');
    await say('brenda', "It's five in the morning. Library's at the far end, past the bridge.");
  });
  G.obj = 'Get to the library before sunrise'; G.goal = [13, 2.2, .2];

  // -- the river
  a.trig.push({ test: p => p.x > 11.3, fn: async () => {
    G.goal = null; await walk(C, 11.8, .5, 2.4, PI / 2); cam([8.6, 2.6, 6.2], [14.5, .4, -.6], .8); pose('count', 'cower', 3); await wait(.4); await say('count', 'Halt! Running water! A vampire cannot cross running water!'); await say('brenda', "It's a stream."); pose('count', 'hips', 0); await say('count', "It's a whole THING, Brenda.");
    colin.look(C); await walk(colin, 12.9, -.9, 1.6); face('colin', 'count'); face('count', 'colin'); await say('colin', 'You want it off?'); await say('count', '...Off?'); pose('colin', 'offer'); cam([9.4, 1.9, 1.6], [12, 1.2, -3.2], .72); await say('colin', "The river. It's got a tap.", 0); colin.pose = 'idle';
    const r = await choose(['WHY has it got a tap?', 'Silence, bridge troll!'], { q: 'The river has a tap.' });
    if (r === 0) { pose('count', 'think'); await say('count', 'Why does a river have a TAP?'); colin.mood = 4; await say('colin', "Two hundred years. You're the first person to ask."); await say('colin', "It's gravity, mostly. And a really big washer."); }
    else { pose('count', 'up'); await say('count', 'Silence, bridge troll!'); await say('colin', "That's a stereotype, that is. I'm a hydrologist."); pose('count', 'shy'); await say('count', "I'm so sorry. I'm new at this. I live in a coffin."); colin.mood = 4; await say('colin', "S'all right. Badge is quite small."); }
    colin.mood = 0; pose('count', 'idle'); await walk(colin, 12.6, -2.5, 2.4, -2.4); cam([9.6, 2.4, .4], [11.8, 1.4, -3.5], .74); pose('colin', 'up'); sfx('squeak'); await tween(.9, t => n.wheel.ry = t * 7, x => x); colin.pose = 'idle'; cam([20.4, 2.6, 8.4], [15.8, -.6, .4], .85); sfx('drain'); riverOn = false; await tween(2, t => { n.water.y = -.38 - t * 1.1; n.ducks.y = -.42 - t * .9; }); n.water.hide = true; await wait(.2); sfx('quack'); cam([16.4, .7, 7.6], [15.7, -1, 3.6], .6); await wait(1.1);
    face('colin', 'count'); face('count', 'colin'); await say('colin', 'Ten minutes, then the ducks put in a complaint.'); pose('count', 'bow'); await say('count', 'I am in your debt, Colin the Hydrologist.'); pose('colin', 'wave', 4); await say('colin', 'Pop back any time! I get ever so... damp.'); meet('colin', 'Colin, hydrologist'); await wait(.4); pose('count', 'idle'); colin.mood = 0; colin.pose = 'idle'; a.maxX = 48.2; setClock(20); G.goal = [30, 2.4, 0];
    a.inter.push({ x: colin.x, z: colin.z, r: 1.8, y: 2, label: 'Colin', fn: async () => { face('count', 'colin'); face('colin', 'count'); await say('colin', "The secret's the washer. Don't tell the river."); } });
  } });

  // -- optional folk
  inter({ x: 26.6, z: 2, r: 1.6, y: 2.2, label: 'Night watchman', fn: async o => { face('count', 'wick'); face('wick', 'count'); if (G.met.has('wick')) { await say('wick', "Quarter past something, and aaall's... still well, sir!"); return; } wick.pose = 'up'; await say('wick', "Five o'clock and aaaaall's well! ...Hang on. Are you a vampire?"); wick.pose = 'idle'; const r = await choose(['No.', 'Yes.'], { q: 'Are you a vampire?' }); if (r === 0) { pose('count', 'cape'); await say('count', 'No.'); await say('wick', "Right you are. AAAALL'S WELL!"); } else { pose('count', 'cape'); await say('count', 'YES! Bleh!'); await say('wick', "Appreciate the honesty, sir. ALL'S MOSTLY WELL!"); } pose('count', 'idle'); await say('wick', "I'm out here every night, you know. If you fancied a chat. Every. Single. Night."); pose('count', 'shy'); await say('count', 'I am... also up at night.'); wick.mood = 4; meet('wick', 'Constable Wick, insomniac'); await wait(.5); wick.mood = 0; pose('count', 'idle'); } });
  inter({ x: 22, z: -2.3, r: 1.3, y: 1.8, label: 'Cat', fn: async () => { C.tr = PI; face('biscuits', 'count'); cam([23.6, 2.2, -.4], [21.7, 1.55, -3], .66); if (G.met.has('biscuits')) { sfx('meow'); await say('biscuits', 'Mrrrp.', 0); return; } await say('count', 'A fellow creature of the night. We understand each other.', 0); sfx('meow'); await say('biscuits', 'Mrrp.', 0); await say('count', "He says he's lonely, but he hides it behind a grand manner.", 0); await say('brenda', 'He said "mrrp", sir.'); meet('biscuits', 'Mr. Biscuits, cat'); } });
  inter({ x: 30.6, z: -3, r: 1.3, y: 1.4, label: 'Well', fn: async () => { C.tr = PI; await say('count', 'Dark. Damp. Echoes. Now THIS is a property.'); await say('brenda', 'It says "Wishing Well".'); await say('count', 'I wish for a dry cape and one person at my birthday.'); await say('brenda', '...I was at your birthday.'); await say('count', 'One MORE person.'); } });
  inter({ x: 37.3, z: -2.7, r: 1.3, y: 2, label: 'Notice board', fn: async () => { C.tr = PI; await wait(.2); cam([37.3, 1.6, -1.2], [37.3, 1.4, -3.5], .7); await say('count', '"LOST: one cat." "FOUND: one cat."', 0); await say('brenda', 'Those two should talk.', 0); await say('count', '"BOOK CLUB, Thursdays. Please. Anyone."', 0); } });
  inter({ x: 6.2, z: -2.5, r: 1.2, y: 1.4, label: 'Tombstone', fn: async () => { C.tr = PI; await wait(.2); cam([6.6, 1.7, -1.4], [6.3, .6, -5], .7); await say('count', '"Here lies Barnaby Crump. He was always popping round."', 0); await say('count', 'He was, too. I used to hide behind the curtains.', 0); await say('brenda', "He'd bring a cake, sir.", 0); } });

  // -- the marbles
  const cols = ['#e84860', '#50a0f0', '#60d080', '#f8d050', '#c070e8', '#f09040']; const mm = cols.map(c => mesh(b => b.lathe(0, 0, 0, [[0, 0], [.14, .05], [.17, .16], [.12, .27], [0, .32]], 6, { c: hex(c), e: .45 })));
  a.trig.push({ test: p => p.x > 28.6, fn: async () => {
    G.goal = null; await walk(C, 29.2, -.4, 2.6); face('count', 'tilly'); tilly.look(C); pose('tilly', 'point'); await say('tilly', 'HALT, VAMPIRE!'); pose('count', 'cape'); await say('count', 'How did you know?'); tilly.pose = 'hips'; await say('tilly', 'Cape. Fangs. I heard you say "bleh" to a duck.');
    await say('tilly', 'Gran says if you spill things, a vampire HAS to count them.'); pose('count', 'hips'); await say('count', 'Ha! A ridiculous superstition. I would never...');
    cam([34, 2.6, 5.2], [30.2, .5, -.6], .8); pose('tilly', 'offer'); sfx('marbles'); const r = rng(77); ms = []; for (let i = 0; i < 13; i++) { const x = 25.6 + (i * 5 % 13) * .95 + r() * .4, z = -2 + (i * 7 % 13) / 13 * 4.4; ms.push({ x: 31, z: -1.2, X: x, Z: z, m: mm[i % 6], y: .8 }); } await tween(.9, t => ms.forEach(m => { m.x = lerp(31, m.X, t); m.z = lerp(-1.2, m.Z, t); m.y = Math.abs(Math.cos(t * 7)) * .7 * (1 - t); }));
    C.mood = 3; pose('count', 'idle'); await wait(.7); await say('count', '...Oh, you little MONSTER.'); C.mood = 0; tilly.pose = 'cheer'; tilly.mood = 4;
    G.obj = 'You MUST count the marbles: 0 / 13'; G.speed = 5.6; wick.soft = tilly.soft = 1; music('flight');
  }, });
  window.MS = () => ms[0] && [ms[0].x, 0, ms[0].z]; let ms = [], cnt = 0, flee = 2.6; const NUM = ['ONE!', 'TWO!', 'THREE!', 'FOUR!', 'FIVE!', 'SIX!', 'SEVEN!', 'EIGHT!', 'NINE!', 'TEN!', 'ELEVEN!', 'TWELVE!', 'THIRTEEN!']; let marb = false;
  a.draw = () => { for (const m of ms) drawMesh(m.m, trs(m.x, (m.y || 0) + (a.height(m.x) || 0), m.z, G.t * 2 + m.X, 0, 0)); };
  const upd = a.update; a.update = dt => { upd(dt); if (ms.length && G.mode === 'play') {
    const last = ms.length === 1; if (last) { const m = ms[0], dx = m.x - C.x, dz = m.z - C.z, d = Math.hypot(dx, dz); if (flee > 0 && d < 2.6) { flee -= dt; const s = 6.2 * dt; let vx = dx / d * s, vz = dz / d * s; if (m.x + vx < 24.4 || m.x + vx > 40) vx = -vx * 3; if (Math.abs(m.z + vz) > 2.3) vz = -vz * 2; m.x += vx; m.z += vz; if (!m.said) { m.said = 1; chat('count', 'Come BACK here, number thirteen!', 2.2); } } G.goal = [m.x, .9, m.z]; }
    for (const m of ms) if (Math.hypot(m.x - C.x, m.z - C.z) < .8) { ms.splice(ms.indexOf(m), 1); pop(NUM[cnt], [C.x, 2.5, C.z], cols[cnt % 6]); sfx('chime', cnt); for (let i = 0; i < 5; i++) sparkle(m.x + (Math.random() - .5) * .5, .4 + Math.random() * .5, m.z); cnt++; G.obj = `You MUST count the marbles: ${cnt} / 13`; if (cnt === 5) chat('brenda', "I'll just wait here, shall I.", 2); if (cnt === 13) { marb = true; G.goal = null; } break; }
  } };
  a.trig.push({ test: () => marb, fn: async () => {
    G.speed = 4; wick.soft = tilly.soft = 0; music('village'); setClock(31); if (Math.abs(C.x - tilly.x) > 4 || C.z < -2.4) C.at(29.6, -.3, PI / 2); face('count', 'tilly'); tilly.look(C); pose('count', 'cheer', 4); await say('count', 'THIRTEEN! Thirteen beautiful marbles! AGAIN!'); await say('brenda', 'Sir. The castle.'); pose('count', 'idle', 0); tilly.pose = 'idle'; await say('tilly', "You're weird."); await say('tilly', "I'm telling everyone at school I've got a vampire."); pose('count', 'shy'); await say('count', "You've GOT a...?"); await say('brenda', "I think that's a friend, sir. Chapter Two."); meet('tilly', 'Tilly, extortionist'); await wait(.4); pose('count', 'idle'); tilly.mood = 0; G.obj = 'Carry on to the library'; G.goal = [44, 2.4, 0];
    a.inter.push({ x: tilly.x, z: tilly.z, r: 1.7, y: 1.6, label: 'Tilly', fn: async () => { face('count', 'tilly'); tilly.look(C); await say('tilly', "I've got a bag of rice at home. Just so you know."); C.mood = 3; await say('count', 'She is the most dangerous person I have ever met.'); C.mood = 0; } });
  } }); a.trig[2].test = () => marb;
  a.maxX2 = 0; a.trig.push({ test: p => p.x > 41.2 && !marb, fn: async () => { await say('brenda', "You've left marbles uncounted, sir. You're twitching."); await walk(C, 40, 0, 3); } });

  // -- the bakery
  let gone = false;
  a.trig.push({ test: p => p.x > 42.6 && marb, fn: async () => {
    G.goal = null; await walk(C, 44.4, -.9, 2.6, 0); pose('count', 'cower', 3); await wait(.3); sfx('sneeze'); await wait(.5); G.shake = .7; poof(C.x + .3, 1.6, C.z + .5, 6, [.9, .95, 1]); await wait(.4); C.mood = 0; pose('count', 'cape'); C.tr = .9; cam([42, 2.2, 3.4], [47.6, 1.1, -1], .8); await say('count', 'GARLIC! The street is blocked with GARLIC!', 0);
    C.tr = PI * .8; dolores.look(C); await say('dolores', 'Morning, love! Garlic baguette?'); pose('count', 'cape'); await say('count', 'Madam, are you trying to KILL me?'); await say('dolores', "They're only a day old."); dolores.pose = 'think'; await say('dolores', "Ooh, you're from the castle. You look peaky. When did you last eat?"); pose('count', 'think'); await say('count', '1893.');
    dolores.pose = 'offer'; await say('dolores', 'Right. Doughnut. Red in the middle. You have to bite it.'); donutIn.hide = false; music(null); pose('count', 'offer'); shot(C, .8, .2); await wait(1); pose('count', 'eat'); await wait(.7); sfx('gulp'); C.mood = 1; await wait(1.1); C.mood = 3; await wait(.7);
    music('tender'); C.mood = 4; pose('count', 'up'); await say('count', "It's... SWEET. And nobody SCREAMED!"); donutIn.hide = true; dolores.mood = 4; dolores.pose = 'idle'; await say('dolores', 'First one is free. Second one, you tell me your name.'); pose('count', 'bow'); await say('count', 'Count Ignatz von... Iggy. You may call me Iggy.'); meet('dolores', 'Dolores, baker'); await wait(.5); dolores.mood = 0; C.mood = 0; pose('count', 'idle');
    await say('dolores', "Road's bread till six, mind. No way through."); await say('brenda', "We'll have to fly, sir."); pose('count', 'shy', 0); await say('count', "I haven't flown since the incident."); await say('brenda', 'What incident?'); await say('count', 'It was a very CLEAN window, Brenda.');
    C.tr = 0; cam([44.6, 1.7, 5], [44.4, 1.5, -.9], .8); pose('count', 'cape'); await wait(.5); pose('count', 'up'); sfx('poof'); music('flight'); poof(C.x, 1.1, C.z, 34, [.7, .5, .85], 3.4); C.hide = true; const cb = cast.cbat; cb.x = C.x; cb.z = C.z; cb.y = 1.2; cb.h = 0; cb.hide = false; cb.tr = cb.rot = 0; cb.title = 'COUNT IGNATZ'; cb.voice = { ...C.voice, p: 290, f: 1.4 }; cb.col = C.col; G.actors.push(cb); B.free = true; await wait(.7); await say('count', 'BEHOLD! I am the terror of the... why is my voice like this?', 0); B.tr = cb.tr = PI; await Promise.all([tween(1.2, t => { cb.y = 1.2 + t * 6; B.y = 1.7 + t * 6; cb.z = -.9 - t * 5; B.z = cb.z + .5; }), fade(1, 1.2)]); gone = true; G.endPlay?.(); } });
  a.inter.push({ x: 41.6, z: -.5, r: 0, label: '' });
  G.speed = 4; await play(); G.speed = 4; ambient('river', 0);
}

// ================= 3. THE ROOFTOPS =================
async function flight() {
  const T = Wd.roofs(), L = [], cb = cast.cbat, B = cast.brenda, a = { env: Wd.dawn(.55, { lights: L, fn: 20, ff: 72, moony: 26 }), draws: [], noshadow: 1, sky: 1 }; setClock(40); a.env.sun = .5;
  Object.assign(cb, { x: 0, y: 2.4, z: 0, hide: false, free: 1, title: 'COUNT IGNATZ', col: cast.count.col, voice: { ...cast.count.voice, p: 290, f: 1.4 } }); cb.rot = cb.tr = PI; B.free = true; B.x = -1.6; B.y = 3; B.z = .4; B.rot = B.tr = PI; load(a, [cb, B], cb); B.free = true; a.trig = []; a.inter = [];
  const objs = window.OBJS = [], r = rng(42), END = 400; let z = -34, k = 0; const moth = (x, y, z) => objs.push({ m: T.moth, x, y, z, k: 'moth' });
  while (z > -END + 26) { const ty = k % 5; 
    if (ty === 0 || ty === 3) { const g = (r() * 3 | 0) * 3.4 - 3.4; for (const x of [-6.8, -3.4, 0, 3.4, 6.8]) if (Math.abs(x - g) > 1) objs.push({ m: T.chim, x, y: 2 + r() * 3, z: z + (r() - .5) * 2, k: 'chim' }); for (let i = 0; i < 4; i++) moth(g, 1.6 + Math.sin(i) * .3, z + 5 - i * 3.2); }
    else if (ty === 1) { const lo = r() > .5, y = lo ? 1.6 : 4.4; objs.push({ m: k % 2 ? T.line : T.pants, x: 0, y, z, k: 'line' }); for (let i = 0; i < 4; i++) moth(Math.sin(i + k) * 1.5, lo ? 3.4 : 1.5, z + 5 - i * 3.2); }
    else if (ty === 2) { const s = r() > .5 ? 1 : -1; objs.push({ m: T.line, x: s * 3.4, y: 2.6, z, k: 'line' }, { m: T.chim, x: -s * 5.4, y: 3.4, z: z - 1, k: 'chim' }); for (let i = 0; i < 5; i++) moth(-s * (2.2 + Math.sin(i) * .5), 2.4 + i * .2, z + 5 - i * 2.8); }
    else for (let i = 0; i < 7; i++) moth(Math.sin(i * .9) * 3.2, 2.4 + Math.cos(i * .9) * 1.4, z + 6 - i * 2.4);
    z -= 19; k++; }
  const hs = []; for (let q = 6; q > -END - 40; q -= 6.4) for (const s of [-1, 1]) for (const c of [6.4, 13, 20]) hs.push({ m: T.h[r() * 4 | 0], x: s * (c + r()), y: -9.4 - (c > 7 ? -1.2 : 0) + r() * 1.2, z: q + r() * 2, ry: (r() * 2 | 0) * PI });
  let pz = 0, inv = 0, sp = 12.5, done = false, vx = 0, vy = 0, intro = 1; const lines = [[14, 'brenda', 'Eat the moths, sir. Avoid the architecture.'], [95, 'count', 'I am the NIGHT! I am the... is that LAUNDRY?'], [175, 'brenda', "Mind Mrs. Pocket's bloomers."], [250, 'count', 'Brenda! I am doing it! I am FLYING!'], [325, 'brenda', "There's the clock tower. Do you remember how to land?"], [366, 'count', 'Define "land".']];
  a.update = dt => {
    if (G.mode !== 'flight') return; vx = lerp(vx, inp.x * 7.5, 1 - Math.exp(-7 * dt)); vy = lerp(vy, -inp.y * 6, 1 - Math.exp(-7 * dt)); cb.x = clamp(cb.x + vx * dt, -5, 5); cb.y = clamp(cb.y + vy * dt, .4, 5.4); cb.bank = -vx * .07; cb.dive = -vy * .06; cb.fast = vy > 1 ? 22 : 14; cb.rot = cb.tr = PI; inv -= dt; sp = lerp(sp, inv > .4 ? 7 : 12.5, 1 - Math.exp(-3 * dt)); pz -= sp * dt; cb.z = pz; cb.hide = inv > 0 && (G.t * 14 | 0) % 2 === 0; if (Math.sin(G.t * cb.fast) > .97) sfx('flap');
    B.x = lerp(B.x, cb.x - 1.5 * Math.sign(cb.x || 1), dt * 2.2); B.y = lerp(B.y, cb.y + .7, dt * 2.5); B.z = pz + .3; B.rot = B.tr = PI; B.v = 2;
    for (const o of objs) { if (o.off) continue; const dz = o.z - pz; if (dz > 1.5 || dz < -1.5) continue; const dx = Math.abs(cb.x - o.x);
      if (o.k === 'moth') { if (dx < 1 && Math.abs(cb.y - o.y) < 1.05 && Math.abs(dz) < .9) { o.off = 1; G.stats.moths++; sfx('gulp'); pop('+1', [o.x, o.y, o.z - 3], '#fff0a0', 1); for (let i = 0; i < 4; i++) sparkle(o.x, o.y, o.z - 1); } }
      else if (inv <= 0 && Math.abs(dz) < .8 && (o.k === 'chim' ? dx < 1 && cb.y < o.y + .75 : dx < 4.2 && cb.y < o.y + .25 && cb.y > o.y - 1.3)) { inv = 1.5; G.stats.bumps++; sfx('hit'); sfx('yelp'); G.shake = 1; poof(cb.x, cb.y, cb.z, 9); pop(['OOF!', 'BLEH!', 'MY NOSE!', 'RUDE!'][G.stats.bumps % 4], [cb.x, cb.y + .4, cb.z], '#ff9090'); vy = 5; if (o.k === 'chim') vx = (cb.x - o.x || 1) * 6; } }
    G.cam = { p: [cb.x * .62, cb.y * .45 + 3, pz + 6.4], l: [cb.x * .75, cb.y * .62 + .9, pz - 8], f: .95, roll: vx * .008 }; while (lines.length && -pz > lines[0][0]) { const [, w, s] = lines.shift(); chat(w === 'count' ? 'cbat' : w, s, 3.2); } G.clock = 40 + Math.min(9, -pz / END * 9); if (-pz > END) done = true;
  };
  a.draw = () => { const ls = [];
    for (let i = 0; i < 7; i++) { const gz = Math.floor(G.cam.p[2] / 24) * 24 - i * 24 + 24; if (gz > -END - 60) drawMesh(T.ground, trs(0, -9.4, gz)); }
    for (const h of hs) if (h.z < pz + 9 && h.z > pz - 74) drawMesh(h.m, trs(h.x, h.y, h.z, 0, h.ry, 0)); for (const o of objs) if (!o.off && o.z < pz + 5 && o.z > pz - 72) drawMesh(o.m, o.k === 'moth' ? trs(o.x, o.y + Math.sin(G.t * 4 + o.z) * .12, o.z, 0, Math.sin(G.t * 16 + o.z) * .9, 0) : trs(o.x, o.y, o.z)); drawMesh(T.tower, trs(0, 0, -END - 16)); };
  G.mode = 'flight'; G.obj = ''; music('flight'); G.cam = { p: [0, 4, 6.4], l: [0, 2.4, -8], f: .95 };
  const h0 = G.t; G.overlay = (c, W, H) => { if (G.t - h0 < 5) text(c, inp.touch ? 'DRAG TO FLY' : 'ARROWS / WASD TO FLY', W / 2, H * .78, '#f8d868', { align: 'c', out: '#180820' }); const s = `MOTHS ${G.stats.moths}`; text(c, s, 9 + ui.s[3], 28 + ui.s[0], '#fff0a0', { out: '#180820' }); };
  fade(0, .5); await until(() => done); G.overlay = null; G.mode = 'cut'; G.noskip = 1; cb.hide = false; cb.fast = 30; const p0 = [cb.x, cb.y, cb.z]; sfx('yelp'); G.fade.c = '#fff'; await tween(.75, t => { cb.x = lerp(p0[0], 0, t); cb.y = lerp(p0[1], 6.6, t); cb.z = lerp(p0[2], -END - 12.6, t); B.z = cb.z + 5; G.cam.l = [cb.x, cb.y, cb.z]; }, t => t * t); sfx('crash'); G.shake = 1; G.fade.a = 1; G.fade.c = '#f8f0e0'; music(null); await wait(.7); G.noskip = 0; cb.bank = cb.dive = 0;
}

// ================= 4. THE LIBRARY STEPS =================
async function steps() {
  const a = Wd.libExt(), { n } = a, C = cast.count, B = cast.brenda, K = cast.kevin; setClock(50); C.hide = false; C.at(0, .8, .2); B.free = false; B.x = -.9; B.z = 1; B.y = 1.8; K.at(-3.9, -2.9, .5); K.lift = 1.14; load(a, [C, B, K], C); K.soft = 1; bookIn.hide = false; donutIn.hide = true;
  let ok = false;
  await cut(async () => {
    G.fade.c = '#f8f0e0'; cam([4, 1, 6], [0, 5.4, -6], .95); C.root.y = 0; await fade(0, .6); await wait(.7); cam([1.6, 1.4, 5], [0, 1, .4], .75); C.pose = 'cower'; poof(0, .6, .8, 12); music('library'); await wait(.8); pose('count', 'idle'); await say('count', 'Nailed it.'); await say('brenda', 'You hit the clock, sir. With your face.');
    G.fade.c = '#08060f'; await walk(C, 0, -3.9, 2.6, PI); await wait(.3); shot(C, 1.15, -.7); C.tr = .2; pose('count', 'shy'); await say('count', "Ah. A door. The ancient law. I can't come in unless I'm invited."); C.tr = PI; await say('brenda', 'So knock.', 0); pose('count', 'point'); sfx('knock'); await wait(1.3); pose('count', 'idle'); C.tr = 0; await say('brenda', "No answer. There must be an invitation SOMEWHERE."); 
  });
  G.obj = 'Find an invitation to come inside'; G.goal = [3.4, 2.5, -2.3];
  inter({ x: 0, z: -3.7, r: 1.05, y: 2, label: 'Doormat', fn: async () => { C.tr = PI; await say('count', '"WIPE YOUR FEET." Is that an invitation?'); await say('brenda', "That's an order, sir."); pose('count', 'hips'); await say('count', 'I do not take orders from carpets.'); pose('count', 'idle'); } });
  inter({ x: -3.4, z: -1.7, r: 1.4, y: 2.6, label: 'Gargoyle', fn: async () => { C.tr = PI + .4; if (G.met.has('kevin')) { cam([-2.2, 2.6, 1], [-3.8, 1.8, -2.9], .7); await say('kevin', 'Thursday. Chairs. I am practising sitting.', 0); return; } K.mood = 0; cam([-2.4, 2.3, .2], [-3.9, 1.7, -2.9], .7); await say('kevin', 'Going in?', 0); await say('count', 'I am waiting to be invited.'); cam([-2.4, 2.3, .2], [-3.9, 1.7, -2.9], .7); await say('kevin', 'Same. Four hundred years.', 0); await say('brenda', "You're attached to the building, Kevin."); cam([-2.6, 2.2, -.4], [-3.9, 1.8, -2.9], .62); await say('kevin', 'Still nice to be asked.', 0); pose('count', 'shy'); await say('count', '...Kevin. Would you like to do something, some time?'); K.mood = 4; cam([-2.6, 2.2, -.4], [-3.9, 1.8, -2.9], .62); await say('kevin', 'Oh! Let me check. Yes.', 0); meet('kevin', 'Kevin, gargoyle'); await wait(.5); K.mood = 0; pose('count', 'idle'); } });
  inter({ x: 3.4, z: -1.6, r: 1.6, y: 2.5, label: 'Read the sign', goal: 1, fn: async o => {
    o.off = true; G.goal = null; C.at(3.2, -.9, PI); cam([2.6, 1.9, .5], [3.45, 1.4, -2.4], .72); await wait(.4); await say('count', '"PUBLIC LIBRARY. ALL WELCOME."', 0); await say('brenda', 'There you go then.', 0);
    C.tr = .1; pose('count', 'shy'); await say('count', "It doesn't mean me."); await say('brenda', 'It says "all", sir.'); await say('count', 'It has never meant me.'); await say('brenda', 'Did somebody tell you that? Or did you just never ask?'); music(null); await wait(1.1);
    C.tr = PI * 1.12; pose('count', 'idle'); cam([4.8, 1.6, 2.8], [0, 1.9, -5], .8); await wait(.4); sfx('creak'); await tween(1.5, t => { n.dL.ry = -t * 1.5; n.dR.ry = t * 1.5; }); a.env.lights.push({ p: [0, 2, -3.6], r: 7, c: [1.6, 1.1, .6] }); sfx('get'); await wait(.5); C.mood = 3; C.tr = -.4; await say('count', '...Oh.'); C.mood = 4; pose('count', 'cheer'); await say('count', 'Brenda! I am an ALL!'); pose('count', 'idle', 0); music('library');
    await walk(C, 1.2, -2, 3.2); await walk(C, 0, -3.3, 3); cam([0, 2.2, 1.5], [0, 1.8, -5], .75); fade(1, 1); await walk(C, 0, -4.9, 2.2); ok = true; G.endPlay?.();
  } });
  if (!ok) await play();
}

// ================= 5. MS. QUILL =================
async function library() {
  const a = Wd.libInt(), { n } = a, C = cast.count, B = cast.brenda, Q = cast.quill; setClock(55); C.at(0, 6.6, PI); B.x = -.8; B.z = 6.8; B.y = 1.8; B.free = false; Q.at(0, -8, 0); Q.hide = true; Q.y = 0; load(a, [C, B, Q], C); Q.hide = true;
  a.update = () => n.fly.forEach((k, i) => { const h = G.t * .3 + i * 1.05; k.x = Math.sin(h) * 3.4; k.z = Math.cos(h) * 3 - 3; k.y = 4 + Math.sin(G.t * .8 + i * 2) * .5; k.ry = h + PI / 2; k.kids[0].rz = Math.sin(G.t * 5 + i) * .5; k.kids[1].rz = -Math.sin(G.t * 5 + i) * .5; });
  await cut(async () => { cam([3.4, 4.8, 7.6], [0, 1.6, -3], .95); fade(0, 1); await walk(C, 0, 4.6, 1.8); await say('count', 'It smells of dust and quiet. I LOVE it.'); await say('brenda', 'Desk. Book. Quickly.'); });
  G.obj = 'Return the book at the desk'; G.goal = [0, 2, -5.4];
  inter({ x: 3, z: .9, r: 1.4, y: 2, label: 'Teen romance', fn: async () => { C.tr = PI; await say('count', 'A vampire romance! Let us see... "his skin sparkled in the"...'); C.mood = 3; pose('count', 'cower'); await say('count', 'They SPARKLE, Brenda. Is that what people expect of me?'); await say('brenda', 'I could get you some glitter.'); C.mood = 0; pose('count', 'idle'); } });
  inter({ x: 3.1, z: -2.1, r: 1.3, y: 1.9, label: 'Globe', fn: async () => { C.tr = PI; await say('count', 'Look at it all. I have been to... that bit.'); await say('brenda', "That's a coffee stain."); } });
  inter({ x: -2.6, z: -1.8, r: 1.3, y: 1.6, label: 'Returned books', fn: async () => { C.tr = PI; await say('count', '"Garden Birds." "The Joy of Soup." All returned on time.'); await say('count', 'Sheep. SHEEP, the lot of them.'); } });
  a.trig.push({ test: p => p.z < -3.6 && Math.abs(p.x) < 3.4, fn: async () => {
    G.goal = null; await walk(C, 0, -4.2, 2.4, PI); music(null); cam([2.6, 2.4, -1.2], [0, 1.4, -6.4], .8); await wait(.5); await say('count', 'Hel...', 0); sfx('shush'); Q.hide = false; Q.alpha = .02; Q.pose = 'hips'; cam([1.5, 1.9, -2.4], [0, 2, -7.8], .75); await tween(1.2, t => { Q.alpha = .02 + t * .7; Q.y = (1 - t) * 1.4; }); music('library');
    await say('quill', 'Shhhhhh.'); C.mood = 3; await say('count', "I hadn't said anything."); C.mood = 0; await say('quill', 'You were about to be theatrical.'); pose('count', 'hold'); await say('count', 'I have come to return a book.'); Q.pose = 'think'; await say('quill', 'Three hundred and twelve years late. I DIED waiting for this book, Ignatz.'); pose('count', 'shy'); await say('count', '...Was there a queue?');
    Q.pose = 'up'; music(null); await say('quill', 'THERE IS THE MATTER OF THE FINE.'); G.endPlay?.();
  } });
  await play(); G.mode = 'cut'; G.barsTo = 0;
  await battle(a);
  await cut(async () => {
    G.barsTo = 1; music(null); C.at(0, -4.2, PI); Q.at(0, -7.6, 0); C.pose = 'shy'; Q.pose = 'idle'; C.mood = Q.mood = 0; Q.alpha = .72; await wait(.6); await say('count', "I'm sorry. I kept it because I never got to the end."); await say('quill', 'In three hundred and twelve years?'); music('tender'); await say('count', 'Chapter Nine says, "Now go outside and say hello."'); await say('count', "I wasn't ready."); await say('quill', '...And tonight?');
    pose('count', 'idle'); await say('count', 'Tonight a troll turned off a river for me. A child robbed me of my dignity.'); pose('count', 'offer'); await say('count', 'And a lady gave me a doughnut, and asked my NAME.'); const ex = ['reginald', 'wick', 'biscuits', 'kevin'].filter(k => G.met.has(k)); if (ex.length) await say('count', { reginald: 'It turns out my armour has been listening since 1402.', wick: 'A policeman shouted that all was mostly well.', biscuits: 'I met a cat. We are very close.', kevin: 'I invited a gargoyle to Thursday.' }[ex[ex.length - 1]]); await say('brenda', 'He was ever so good, miss.');
    pose('count', 'hold'); Q.pose = 'think'; await say('quill', 'Then it did its job. Some books just take longer.'); cam([1.3, 2.2, -4.6], [0, 1.1, -6.4], .7); const bk = N(Wd.bookM, 0, 1.13, -6.2); G.items.push(bk); bookIn.hide = true; await wait(.6); Q.pose = 'point'; await wait(.25); sfx('stamp'); G.shake = .6; pop('RETURNED', [0, 1.6, -6.1], '#ff6078'); await wait(1.3); Q.pose = 'idle'; Q.mood = 4; pose('count', 'cheer', 4); await say('quill', 'Fine waived. Do keep the castle.'); 
    G.clock = 60; C.mood = 0; pose('count', 'idle'); cam([0, 2.4, -2.2], [0, 4.6, -10], .8); await tween(1.6, t => { a.env.amb = [.42 + t * .45, .36 + t * .25, .5 + t * .02]; a.env.lights.push(...(t === 1 ? [{ p: [0, 5, -7], r: 14, c: [2, 1.2, .6] }] : [])); }); C.mood = 3; C.hop = 1; pose('count', 'cower'); C.tr = 0; await say('count', 'SUNRISE! Too bright! Too HONEST!'); sfx('whoosh'); n.blind.hide = false; await tween(.35, t => n.blind.y = 7.6 - t * 4.8); sfx('stamp'); a.env.lights.pop(); a.env.amb = [.44, .36, .5]; C.hop = 0; C.mood = 0; pose('count', 'idle'); C.tr = PI; await say('quill', "You'll have to stay till sundown. We have forty thousand books."); C.mood = 4; await say('count', 'Oh no. How dreadful.'); C.mood = 0;
    pose('count', 'shy'); await say('count', "And you? The book's back. Are you free to, you know... pass on?"); Q.mood = 0; Q.pose = 'think'; await say('quill', 'I could. But Thursday is book club.'); await say('quill', 'I have held it every week since 1720. Nobody has ever come.'); await wait(.5); pose('count', 'hips'); await say('count', 'Ms. Quill. How many CHAIRS would you need?'); Q.mood = 4; meet('quill', 'Ms. Quill, librarian (late)'); await wait(1.1); await fade(1, 1.3);
  });
}

// ================= 6. THURSDAY =================
async function thursday() {
  const a = Wd.hall(), { n } = a, C = cast.count, B = cast.brenda, Q = cast.quill, m = G.met; G.clock = null; G.obj = ''; n.party.hide = false; n.book.hide = true; n.coffin.x = -5.6; n.coffin.z = -4.4; n.lid.hide = n.legs.hide = true; n.coffin.y = .3;
  const S = [['dolores', 2.3, -.7, 1], ['colin', 3.6, -1.2, 0], ['tilly', -2, .1, 1], ['wick', -3.2, -.7, 1], ['reginald', -1.7, -2, 0], ['kevin', 2.5, .8, 0], ['biscuits', 1.25, .95, 0]], cm = mesh(Wd.chairM), here = []; G.items = [];
  const chairs = [];
  for (const [k, x, z, sit] of S) { if (!m.has(k) && !['colin', 'tilly', 'dolores'].includes(k)) { if (sit) chairs.push([x, z]); continue; } const q = cast[k]; q.at(x, z, -x * .16); q.lift = 0; q.y = 0; q.hide = false; q.tilt = 0; here.push(q); if (sit) chairs.push([x, z]); }
  C.at(0, -.9, 0); Q.at(1, -2.4, 0); Q.hide = false; Q.alpha = .72; B.free = true; B.x = -.75; B.y = 1.75; B.z = -.7; B.tr = B.rot = 0; load(a, [C, B, Q, ...here], C); B.free = true; C.hide = false; for (const [k, , , sit] of S) { cast[k].seated = !!sit; if (sit) cast[k].pose = 'sit'; } for (const [x, z] of chairs) { const c = N(cm, x, 0, z - .05); c.ry = -x * .16; G.items.push(c); }
  if (m.has('reginald')) cast.reginald.pose = 'stiff'; a.env.amb = [.56, .46, .56]; a.env.lights.push({ p: [0, 4, 2], r: 11, c: [1.1, .75, .45] }); bookIn.hide = true; donutIn.hide = false; if (cast.kevin.y !== undefined) cast.kevin.lift = 0; B.perch = 0;
  await cut(async () => {
    G.fade.c = '#08060f'; await card('THURSDAY', 'Castle Dreadmoor. Extra chairs.'); music('party'); cam([5.6, 3.4, 7], [0, 1.4, -1], .85); fade(0, .8); await cam([-1.5, 2.3, 6.4], [0, 1.2, -1], .8, 3.2);
    await say('quill', "Welcome, everyone, to the first ATTENDED meeting of book club."); await say('colin', 'Is there a book?'); await say('dolores', "There's doughnuts."); await say('colin', "That'll do me.");
    if (m.has('wick')) await say('wick', "Eight o'clock, and all is WELL! Sorry. Habit."); if (m.has('reginald')) await say('reginald', 'I have waited six centuries to be asked my opinion on a novel.'); if (m.has('biscuits')) { sfx('meow'); await say('biscuits', 'Mrrp.'); await say('count', 'Well put.'); } if (m.has('kevin')) await say('kevin', 'I am INSIDE.');
    if (!['wick', 'reginald', 'biscuits', 'kevin'].some(k => m.has(k))) await say('brenda', 'Some empty chairs, sir. Plenty of people out there still to say hello to.');
    cast.tilly.pose = 'camera'; await say('tilly', "Everybody squash in! I've got Gran's camera on a timer!"); cast.tilly.pose = 'sit'; C.mood = 4; pose('count', 'cheer'); C.z = -.7; for (const q of here) { q.mood = q.name === 'reginald' ? 0 : 4; if (q.name !== 'tilly' && q.name !== 'kevin' && q.name !== 'biscuits') q.pose = q.seated ? 'cheer' : 'wave'; } cast.tilly.pose = 'cheer'; Q.mood = 4; Q.pose = 'wave'; B.mood = 4; C.tr = 0; G.nocull = 1; cam([0, 2.1, ui.h > ui.w ? 9.2 : 7], [0, 1.2, -.8], .74); await say('tilly', 'Say OVERDUE!', 0); for (const q of G.actors) q.hop = 1; await say({ title: 'EVERYONE', col: '#f8d868', voice: { p: 220, r: 1.2, v: 1.4 } }, 'OVERDUUUUE!', 0);
    // Vampires do not show up in photographs. Doughnuts do.
    const w = G.items, dm = N(Wd.donutM, C.x + .05, 1.35, C.z + .3); C.hide = true; w.push(dm); let photo; for (const q of G.actors) { q.hop = 0; q.update(0, false); } const sv = a.draws; cam([0, 2.1, ui.h > ui.w ? 9.2 : 7], [0, 1.2, -.8], .74); G.drift = 0; dm.s = 1.7; dm.rx = .5;
    await new Promise(r => { G.snap = cv => { photo = document.createElement('canvas'); const pw = Math.min(cv.width, 220), ph = pw * .72 | 0; photo.width = pw; photo.height = ph; const x = photo.getContext('2d'); const sw = Math.min(cv.width, cv.height / .72), sh = sw * .72; x.imageSmoothingEnabled = false; x.drawImage(cv, (cv.width - sw) / 2, cv.height / 2 - sh * .56, sw, sh, 0, 0, pw, ph); x.globalCompositeOperation = 'multiply'; x.fillStyle = '#ffe8c4'; x.fillRect(0, 0, pw, ph); r(); }; }); sfx('shutter'); G.fade.c = '#fff'; G.fade.a = 1; G.photo = photo; C.hide = false; w.pop(); G.dlg = null;
    let k = 0; G.overlay = (c, W, H) => { c.fillStyle = `rgba(12,8,24,${.85 * k})`; c.fillRect(0, 0, W, H); drawPhoto(c, W, H, k); }; G.noskip = 1; fade(0, .9); await tween(.9, t => k = t); await wait(.8);
    await say('brenda', "Lovely one of you, sir. You can see your doughnut.", 0); await say('count', 'I look RADIANT.', 0); await wait(.2);
  });
  await end();
}
function drawPhoto(c, W, H, k, small) { const p = G.photo; if (!p) return; const port = H > W, s = small || Math.min(1, (W - 36) / p.width), w = p.width * s | 0, h = p.height * s | 0, x = (W - w) / 2, y = lerp(-h, port ? H * .2 : 14, k); c.save(); c.translate(x + w / 2, y + h / 2); c.rotate(-.025); c.fillStyle = 'rgba(0,0,0,.4)'; c.fillRect(-w / 2 - 4, -h / 2 - 2, w + 14, h + 28); c.fillStyle = '#f8f2e4'; c.fillRect(-w / 2 - 7, -h / 2 - 7, w + 14, h + 28); c.drawImage(p, -w / 2, -h / 2, w, h); text(c, G.met.size >= 8 ? 'BOOK CLUB - EVERYONE CAME' : 'BOOK CLUB - ROOM FOR MORE', 0, h / 2 + 5, '#5a3048', { align: 'c', sh: false }); c.restore(); }
async function end() {
  G.noskip = 0; G.toast = null; G.mode = 'end'; G.barsTo = 0; const all = 8, n = G.met.size, T = G.stats.t, mm = `${T / 60 | 0}:${String(T % 60 | 0).padStart(2, '0')}`, rank = n >= 8 ? 'LIFE AND SOUL OF THE PARTY' : n >= 6 ? 'SOCIAL BUTTERFLY (BAT)' : 'PROMISING HERMIT';
  const L = [['THE END', '#f8d868', 2], ['', '', 1], ['Your rank', '#a898c8'], [rank, '#ff8098'], ['', '', 1], [`Acquaintances  ${n} / ${all}`], [`Moths eaten  ${G.stats.moths}`], [`Buildings flown into  ${G.stats.bumps + 1}`], [`Time  ${mm}`], ['Fine paid  nothing at all'], ['', '', 1], ...(n < 8 ? [['Somebody still has an empty chair.', '#a898c8'], ['Try talking to everyone.', '#a898c8'], ['', '', 1]] : [['Every chair was taken.', '#a898c8'], ['', '', 1]]), ['THE CAST', '#f8d868'], ['Count Ignatz von Dreadmoor .... Iggy'], ['Brenda ...... long-suffering'], ['Colin ........... damp'], ['Tilly ........ armed with rice'], ['Dolores ............ right'], ['Ms. Quill ... fashionably late'], ['', '', 1], ['No bats were harmed.', '#a898c8'], ['One clock was.', '#a898c8'], ['', '', 1], ['Return your library books.', '#f8d868']];
  let t = 0, go = false; const t0 = G.t, TH = L.reduce((s, l) => s + (l[2] === 2 ? 24 : 14), 0);
  G.overlay = (c, W, H) => { t = G.t - t0; c.fillStyle = 'rgba(12,8,24,.88)'; c.fillRect(0, 0, W, H); const port = H > W, wide = W > 400; let tx = W / 2, top; c.save();
    if (wide) { const s = Math.min(1, (W * .46) / G.photo.width); c.save(); c.translate(-W * .235, 28); drawPhoto(c, W, H, 1, s); c.restore(); tx = W * .75; top = 0; } else { c.save(); c.translate(0, port ? -H * .14 : 0); drawPhoto(c, W, H, 1, port ? undefined : .6); c.restore(); top = port ? H * .47 : H * .56; }
    c.beginPath(); c.rect(0, top, W, H - top - 24); c.clip(); const vis = H - top - 24, sc = Math.max(0, t - 5) * 11, max = Math.max(0, TH - vis + 24); let y = top + 16 - Math.min(sc, max); for (const [s, col = '#f0e8d8', k = 1] of L) { if (s) text(c, s, tx, y, col, { align: 'c', k }); y += k === 2 ? 24 : 14; } c.restore();
    if (t > 2 && Math.sin(t * 4) > -.4) text(c, inp.touch ? 'TAP TO PLAY AGAIN' : 'PRESS ENTER TO PLAY AGAIN', wide ? tx : W / 2, H - 14, '#f8d868', { align: 'c' }); if (t > 2 && inp.a) go = true; };
  await until(() => go); sfx('ok'); await fade(1, .8, '#08060f'); G.overlay = null; for (const k in cast) { cast[k].seated = false; cast[k].hop = 0; cast[k].mood = 0; } G.photo = null; G.nocull = 0;
}

export async function run() {
  const q = new URLSearchParams(location.search), list = [title, castle, street, flight, steps, library, thursday]; let i = Math.max(0, list.findIndex(f => f.name === q.get('s')));
  if (i > 1) { const a = Wd.hall(); G.clock = 1; const C = cast.count; bookIn = C.p.hL.add(N(Wd.bookM)); bookIn.rx = 1.4; bookIn.y = -.05; bookIn.z = .1; donutIn = C.p.hR.add(N(Wd.donutM)); donutIn.y = -.05; donutIn.z = .1; donutIn.hide = true; (q.get('met') || '').split(',').filter(Boolean).forEach(m => G.met.add(m)); }
  for (;; i = 0) for (; i < list.length; i++) await list[i]();
}
