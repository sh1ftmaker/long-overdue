import { boot, G, step, inp, cast } from './game.js';
import { run } from './story.js';
const fail = e => { console.error(e); const d = document.getElementById('err'); d.style.display = 'block'; d.textContent = 'The castle has fallen down.\n\n' + (e?.stack || e); };
try { boot(); run().catch(fail); } catch (e) { fail(e); }
if (new URLSearchParams(location.search).has('debug')) Object.assign(window, { G, step, inp, cast });
