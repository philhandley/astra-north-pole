// Start-up: the 3D world, the map, and going in and out of games.
// Test switches (in the address): ?play=<id> opens a game straight away, &level=1..3, &auto (answers itself),
// &auto=wrong (gets each question wrong once first), &fast=4 (time runs faster), &mute, &seed=7, &fps,
// &shot=<name> (tools/shot.sh), &skipintro, &fresh (ignore saved progress for this visit).
import { World } from './core/world.js';
import { UI, el, onTap } from './core/ui.js';
import { runGame } from './core/flow.js';
import { buildHub } from './hub.js';
import { GAMES, EXTRAS, loadGame } from './games/index.js';
import { store } from './core/store.js';
import { sfx } from './core/sfx.js';
import { shotReady } from './core/shot.js';

const q = new URLSearchParams(location.search);
if (q.has('fresh')) store.reset();
if (q.has('mute')) { store.set('voice', false); store.set('sound', false); store.set('music', false); }

await Promise.race([document.fonts.load('700 64px Lexend'), new Promise(r => setTimeout(r, 2500))]).catch(() => {});
const world = new World(document.getElementById('host'));
const ui = new UI(document.getElementById('ui'));
ui.auto = q.has('auto') ? (q.get('auto') === 'wrong' ? 'wrong' : true) : false;
ui.voiceCheck = q.has('voicecheck');
if (q.has('autostop')) ui.autoLeft = +q.get('autostop');      // &autostop=3: three automatic taps, then wait
const env = { world, ui, quiet: q.has('shot') && !q.has('welcome') };      // (screenshots of the map skip the welcome card)
window.__np = { world, ui, store, env };

let hub = null;
function showHub() {
  if (hub) hub.destroy();
  hub = buildHub(env, play);
}
window.__np.showHub = showHub;          // (tests: rebuild the map, e.g. after setting env.newPatch)
// A soft white-out between the map and a game, so scenes never pop.
const veilEl = document.getElementById('veil');
env.veil = on => new Promise(done => { veilEl.classList.toggle('on', on); setTimeout(done, on && !q.has('shot') ? 280 : 0); });
env.leaveMap = () => { if (hub) { hub.destroy(); hub = null; } };
async function play(g, opts = {}) {
  let mod;
  try { mod = await loadGame(g.id); }
  catch (e) { console.error(e); sfx('nope'); showHub(); return; }
  await runGame(env, mod, opts);
  await env.veil(true);
  showHub();
  env.veil(false);
}

// For grown-ups: what each job teaches, and a way to start again.
env.grownUps = () => {
  const sheet = el('div', 'sheet'), card = el('div', 'card');
  card.innerHTML = `<h2>For grown-ups</h2>
    <p>Six jobs to do together before Christmas Eve. Finn does the thinking; Zeb gets a turn in every job (the blue ribbon); Daddy gets the shovel.</p>
    <ul>
      <li><b>Build an igloo:</b> how many more make the ring (number bonds to 10 and 20).</li>
      <li><b>Snowboarding:</b> counting in 2s, 5s, 10s and 3s; quarter, half and whole turns.</li>
      <li><b>Help the elves:</b> names and faces of 3D shapes; repeating patterns.</li>
      <li><b>Reindeer poo patrol:</b> tally charts and pictograms: most, fewest, how many more.</li>
      <li><b>Load the sleigh:</b> tens and ones in two-digit numbers.</li>
      <li><b>Sleigh ride:</b> doubles and adding within 20.</li>
    </ul>
    <p>The <b>ice block yard</b> is free building with ice and snow blocks: tap to build, drag to look round, and it is saved for next time.</p>
    <p>There are no scores and nothing is ever marked wrong: a miss shows what that answer would look like, then offers another go. Each job has three levels (the snowflakes on its start card) and ends with a patch and something to talk about.</p>
    <p>Everything is saved on this tablet only. Nothing is sent anywhere.</p>`;
  const row = el('div', 'row'), reset = el('button', 'btn ghost', '<span>Start again</span>'), close = el('button', 'btn primary', '<span>Close</span>');
  row.append(reset, close); card.append(row); sheet.append(card);
  let armed = false;
  onTap(reset, () => { if (!armed) { armed = true; reset.innerHTML = '<span>Tap again to clear every patch</span>'; return; } store.reset(); sheet.remove(); hub && hub.destroy(); showHub(); });
  onTap(close, () => sheet.remove());
  ui.root.append(sheet);
};

// &newpatch=<id>: pretend that game's patch was just earned, to see it fly into the tray.
if (q.get('newpatch')) { store.set('welcomed', true); store.finish(q.get('newpatch'), 1); env.newPatch = q.get('newpatch'); env.quiet = false; }
world.start();
const want = q.get('play'), g = [...GAMES, ...EXTRAS].find(x => x.id === want);
if (g) play(g, { level: +q.get('level') || undefined, skipIntro: q.has('skipintro') }); else showHub();
document.getElementById('loading')?.classList.add('gone');
setTimeout(() => document.getElementById('loading')?.remove(), 900);

// Screenshots for tools/shot.sh: ?shot=<name>&t=<seconds of game time to run first>
if (q.has('shot')) {
  const t = +q.get('t') || 2;
  const t0 = world.time;
  ui.holdAtPatch = true;               // a screenshot run stays on the patch card
  let doneAt = 0;
  const tick = () => {
    if (window.__np.done && !doneAt) doneAt = performance.now();
    if (world.time - t0 >= t || (doneAt && performance.now() - doneAt > 900)) {
      world.render();
      // &stats: what this frame cost to draw (shadow pass included), for checking the tablet budget.
      if (q.has('stats')) { const r = world.renderer.info; console.log(`[np] stats ${(r.render.triangles / 1000).toFixed(0)}k tris, ${r.render.calls} calls, ${r.memory.geometries} geometries, ${r.memory.textures} textures, ${r.programs.length} programs`); }
      shotReady();
    } else requestAnimationFrame(tick);
  };
  if (q.has('jump')) { world.advance(t); }
  requestAnimationFrame(tick);
}

if ('serviceWorker' in navigator && location.hostname !== 'localhost' && !q.has('nosw')) {
  navigator.serviceWorker.register('sw.js').catch(e => console.warn('service worker', e));
}
