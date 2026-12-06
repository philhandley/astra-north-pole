// Runs one game: builds its ctx (the game's whole world: scene root, clock, cast, cards, sounds, taps), shows the
// start card, plays it, awards the patch. Leaving half-way (the Home button) stops the game's Scope, which
// freezes its script and clears everything it made. See ENGINE.md for the contract a game follows.
import * as THREE from 'three';
import { Scope } from './world.js';
import * as kit from './kit.js';
import { Figure, Reindeer } from './people.js';
import { introCard, finishCard } from './ui.js';
import { sfx, music } from './sfx.js';
import { store } from './store.js';

// A repeatable random source: ctx.rand() is 0..1; ctx.rand.int(a, b) a whole number a..b; ctx.rand.pick(list);
// ctx.rand.shuffle(list) a shuffled copy. `?seed=7` makes a run repeatable.
export function makeRand(seed) {
  let s = (seed >>> 0) || ((Math.random() * 2 ** 32) >>> 0) || 1;
  const r = () => { s += 0x6d2b79f5; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  for (let i = 0; i < 5; i++) r();
  r.int = (a, b) => a + Math.floor(r() * (b - a + 1));
  r.pick = list => list[Math.floor(r() * list.length)];
  r.shuffle = list => { const a = [...list]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  return r;
}

// Three answer choices around a right answer: the answer plus near misses, shuffled, all different and >= min.
export function nearChoices(rand, answer, { n = 3, min = 0, max = Infinity, step = 1, also = [] } = {}) {
  const set = new Set([answer]), pool = rand.shuffle([...also, answer + step, answer - step, answer + 2 * step, answer - 2 * step, answer + 10, answer - 10, answer + 3 * step]);
  for (const v of pool) { if (set.size >= n) break; if (v >= min && v <= max && Number.isFinite(v)) set.add(v); }
  for (let k = 1; set.size < n; k++) { if (answer + k * step <= max) set.add(answer + k * step); else if (answer - k * step >= min) set.add(answer - k * step); if (k > 50) break; }
  return rand.shuffle([...set]);
}

export function makeCtx(env, scope, level) {
  const { world, ui } = env, q = new URLSearchParams(location.search);
  const root = new THREE.Group();
  world.stage.add(root);
  world.lift = 0.1;                  // games keep their action in the upper two thirds: cards sit over the bottom
  const layer = ui.layer(scope);
  const pointer = { x: 0, y: 0, down: false, px: 0, py: 0 };
  const taps = new Set();
  const canvas = world.canvas;
  const norm = e => { const r = canvas.getBoundingClientRect(); pointer.px = e.clientX; pointer.py = e.clientY; pointer.x = ((e.clientX - r.left) / r.width) * 2 - 1; pointer.y = -(((e.clientY - r.top) / r.height) * 2 - 1); };
  const down = e => { norm(e); pointer.down = true; for (const fn of [...taps]) fn(e.clientX, e.clientY, e); };
  const move = e => { if (pointer.down || e.pointerType === 'mouse') norm(e); };
  const up = () => { pointer.down = false; };
  canvas.addEventListener('pointerdown', down); window.addEventListener('pointermove', move); window.addEventListener('pointerup', up); window.addEventListener('pointercancel', up);
  scope.onCancel(() => { canvas.removeEventListener('pointerdown', down); window.removeEventListener('pointermove', move); window.removeEventListener('pointerup', up); window.removeEventListener('pointercancel', up); });

  const ctx = {
    THREE, kit, world, root, level, ui: layer, store,
    get auto() { return ui.auto; }, rand: makeRand(+q.get('seed') || 0), params: q,
    // The clock.
    every: fn => scope.every(fn), tween: (sec, fn, ease) => scope.tween(sec, fn, ease), wait: sec => scope.wait(sec), until: cond => scope.until(cond),
    promise: ex => scope.promise(ex), onCancel: fn => scope.onCancel(fn),
    // Camera and light.
    view: (pos, target, fov) => world.setView(pos, target, fov),
    flyTo: (pos, target, sec, fov, ease) => world.flyTo(scope, pos, target, sec, fov, ease),
    mood: (name, over) => world.setMood(name, over),
    shadows: (x, z, half) => world.setShadowArea(x, z, half),
    // The cast. opts: { at: [x, z], face: radians, pose / mode, parent, ...look }.
    figure(kind, opts = {}) {
      const { at, face, pose, parent, ...look } = opts, f = new Figure(kind, look);
      if (at) f.place(at[0], at[1], face ?? 0); else if (face != null) { f.heading = face; f.group.rotation.y = face; }
      if (pose) f.setPose(pose);
      (parent || root).add(f.group);
      scope.every(dt => f.update(dt));
      return f;
    },
    reindeer(opts = {}) {
      const { at, face, mode, parent, ...look } = opts, r = new Reindeer(look);
      if (at) r.place(at[0], at[1], face ?? 0); else if (face != null) { r.heading = face; r.group.rotation.y = face; }
      if (mode) r.setMode(mode);
      (parent || root).add(r.group);
      scope.every(dt => r.update(dt));
      return r;
    },
    // Voice and sound.
    say: text => layer.say(text), sfx, music,
    // Touch. pointer is live: x and y run -1..1 across the screen (y up), down is true while a finger is on it.
    pointer,
    onTap(fn) { taps.add(fn); return () => taps.delete(fn); },                       // fn(clientX, clientY) on every press on the scene
    pick: (x, y, objects) => world.pick(x, y, objects),                             // -> { object, point } | null
    groundAt: (x, y, height = 0) => world.groundAt(x, y, height),
    // Waits for a tap on one of `objects` (3D things). Resolves with the one tapped. opts.auto: the one tests pick.
    tapObject(objects, opts = {}) {
      return scope.promise(res => {
        const off = ctx.onTap((x, y) => { const h = world.pick(x, y, objects); if (h) { off(); res(h.object); } });
        if (ui.takeAuto()) scope.wait(0.2).then(() => { off(); res(opts.auto || objects[0]); });
      });
    },
    // Effects.
    burst: (at, opts) => kit.burst(scope, root, at, opts), puff: (at, opts) => kit.puff(scope, root, at, opts),
    smoke: (parent, at, opts) => kit.smoke(scope, parent, at, opts),
    // A wobble of the camera (a landing, a thump).
    shake(amount = 0.08, sec = 0.35) { return scope.tween(sec, (e, k) => { world.shake = amount * (1 - k); }, 'lin'); },
    // Moves an object to a position [x, y, z] along an arc `lift` metres high. Resolves on landing.
    hop(obj, to, sec = 0.5, lift = 0.8) {
      const a = obj.position.clone(), b = new THREE.Vector3(...(to.isVector3 ? to.toArray() : to));
      return scope.tween(sec, (e, k) => { obj.position.lerpVectors(a, b, e); obj.position.y += Math.sin(k * Math.PI) * lift; }, 'inOut');
    },
    // Grows an object from nothing with a little bounce.
    // (it keeps the object's own proportions, so a wide label stays wide; `to` sets an even size instead)
    popIn(obj, sec = 0.35, to = 1) {
      const s = to === 1 ? obj.scale.clone() : new THREE.Vector3(to, to, to);
      obj.scale.setScalar(0.001);
      return scope.tween(sec, e => obj.scale.copy(s).multiplyScalar(Math.max(0.001, e)), 'back');
    },
    popOut(obj, sec = 0.25) { const s = obj.scale.clone(); return scope.tween(sec, e => obj.scale.copy(s).multiplyScalar(Math.max(0.001, 1 - e)), 'in').then(() => obj.parent?.remove(obj)); },
  };
  return ctx;
}

// Plays a game module from its start card to its patch. Resolves 'home' when the player goes back to the map
// (also when they leave half-way) and never rejects.
export function runGame(env, mod, opts = {}) {
  const { world, ui } = env, meta = mod.meta;
  return new Promise(resolve => {
    let scope = null, left = false;
    // (the caller clears the stage and shows the map again, behind a veil)
    const leave = () => { if (left) return; left = true; scope && scope.cancel(); music(null); ui.setTop({ home: false }); resolve('home'); };
    const round = async () => {
      scope = new Scope(world);
      ui.setTop({ home: true, title: meta.title, onHome: leave });
      // The start card sits over whatever is on screen: the map, zoomed in on this place, or the last round's scene.
      // (a free-play place, like the ice block yard, has no start card, no levels and no patch)
      let level = opts.level || store.level(meta.id);
      if (!(opts.skipIntro || meta.free)) level = await introCard(ui, scope, meta, level);
      if (env.veil) await env.veil(true);
      if (env.leaveMap) env.leaveMap();
      world.clearStage();
      const ctx = makeCtx(env, scope, level);
      if (!meta.free) store.setLevel(meta.id, level);
      if (env.veil) env.veil(false);
      await mod.play(ctx);
      if (meta.free) return leave();
      ctx.ui.prompt(null);
      await scope.wait(ui.auto ? 0.05 : 0.9);          // a beat on the finished scene before the patch
      const first = store.finish(meta.id, level);
      if (first) env.newPatch = meta.id;              // (the map flies it into the tray)
      console.log(`[np] patch ${meta.id} level ${level}`);      // tests look for this line
      window.__np && (window.__np.done = meta.id);
      const next = await finishCard(ui, scope, meta, { first });
      if (next === 'again' && !left) { scope.cancel(); round().catch(e => { console.error(e); leave(); }); } else leave();
    };
    round().catch(e => { console.error(e); leave(); });
  });
}
