// The North Pole map: the village in the snow, with a pin for each game. Tap a pin (or the place itself) to play.
// Things come alive as patches are earned: the igloo stands finished, the sleigh fills with sacks, and with all
// six the big star shines.
import * as THREE from 'three';
import { Scope } from './core/world.js';
import * as kit from './core/kit.js';
import { Figure, Reindeer } from './core/people.js';
import { el, onTap } from './core/ui.js';
import { ICON, PATCH } from './core/icons.js';
import { sfx, music } from './core/sfx.js';
import { speak } from './core/speak.js';
import { store } from './core/store.js';
import { GAMES, EXTRAS } from './games/index.js';
import { canInstall, install, onInstallChange } from './core/install.js';

const HILL = { x: -15, z: -19, h: 8.5, r: 9.5 };
// The map's ground: flat in the village, a big snowboard hill at the back left, soft drifts further out.
export function hubHeight(x, z) {
  const d = Math.hypot(x, z), hill = HILL.h * Math.exp(-(((x - HILL.x) ** 2 + (z - HILL.z) ** 2) / (2 * HILL.r * HILL.r)) * 2.2);
  return hill + kit.bumps(x, z) * 1.3 * THREE.MathUtils.smoothstep(d, 20, 48);
}

// How many sleeps until Christmas Day (0 on the day itself).
export function sleeps(now = new Date()) {
  const day = d => Math.floor(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 86400000);
  let xmas = new Date(now.getFullYear(), 11, 25);
  if (day(now) > day(xmas)) xmas = new Date(now.getFullYear() + 1, 11, 25);
  return day(xmas) - day(now);
}

export function buildHub(env, onPick) {
  const { world, ui } = env, scope = new Scope(world), st = new THREE.Group();
  world.clearStage(); world.stage.add(st);
  world.setMood('bluehour', { moon: [0.44, 0.27, -0.86] });       // the moon low over the stable, in shot
  world.setShadowArea(0, -2, 30);
  // Two views of the map: across it on a wide screen, down onto it when the tablet is held upright.
  const WIDE = { pos: [0, 11.5, 33], target: [0, 4.3, -2], fov: 41, fitW: 0 }, TALL = { pos: [1.2, 15.5, 37], target: [1.2, 5.0, -1.5], fov: 41, fitW: 1.15 };
  const VIEW = { ...WIDE }, pickView = () => Object.assign(VIEW, world.w < world.h ? TALL : WIDE);
  pickView();
  world.view.fitW = VIEW.fitW;
  world.setView(VIEW.pos, VIEW.target, VIEW.fov);
  const put = (o, x, z, ry = 0, y = null) => { o.position.set(x, y ?? hubHeight(x, z), z); o.rotation.y = ry; st.add(o); return o; };
  const R = kit.rng(21);

  /* ----- Land ----- */
  st.add(kit.snowGround({ height: hubHeight, size: 240, seg: 96 }), kit.mountains({ r: 190, n: 20, h: 30 }));
  const trees = [];
  for (let i = 0; i < 90; i++) {
    const a = R() * Math.PI * 2, d = 24 + R() * 34, x = Math.sin(a) * d, z = -Math.cos(a) * d * 0.9 - 4;
    if (z > 14 || (Math.hypot(x - HILL.x, z - HILL.z) < 8 && x > HILL.x - 3)) continue;
    trees.push({ x, z, y: hubHeight(x, z), h: 2.6 + R() * 3.4, rot: R() * 6 });
  }
  for (const [x, z, h] of [[-15, 1.5, 3.6], [-17.5, 4, 4.4], [-13.2, -2.5, 3], [15.5, 4.5, 4], [18, 1, 3.2], [-6.5, -9, 3.4], [-9.5, -11, 4.6], [3.2, -13, 4], [9, -12.5, 3.4], [21, -5, 4.2], [-21, -3, 3.6]]) trees.push({ x, z, y: hubHeight(x, z), h, rot: R() * 6 });
  st.add(kit.forest(trees));
  put(kit.rock(1.6, 4), -13.5, 9.5, 0.4); put(kit.rock(1.1, 7), 16.5, 5, 1.2); put(kit.rock(1.3, 9), -4.5, -11.5, 2);

  /* ----- The village ----- */
  const pole = put(kit.northPole(), 1.4, 1.2);
  const tree = put(kit.bigTree(8), 5.6, -10.5);
  const shop = put(kit.cabin({ sign: 'Workshop' }), -1.5, -8.5, 0.06);
  kit.smoke(scope, shop, shop.userData.chimney);
  const barn = put(kit.stable(), 13, -4.5, -0.55);
  put(kit.lamp(), -5.2, -3.8); put(kit.lamp(), 3, -4.4); put(kit.lamp(), -4.6, 3.6); put(kit.lamp(), 5, 1.6); put(kit.lamp(), 14.6, 6.2);
  put(kit.fence(5, 5), 17.2, -0.6, -0.55 + Math.PI / 2); put(kit.fence(5, 5), 10.4, 1.3, 0.25);
  put(kit.snowman(), -5.6, 6.4, 0.5);
  // Paths of trodden snow between the places.
  const paths = new kit.Bag();
  const trail = (a, b, n = 9) => { for (let i = 0; i <= n; i++) { const k = i / n, x = a[0] + (b[0] - a[0]) * k + Math.sin(k * 7 + a[0]) * 0.25, z = a[1] + (b[1] - a[1]) * k; paths.add(kit.cyl(0.62, 0.62, 0.02, 10), '#dfe9fb', { s: [1, 1, 0.8], p: [x, hubHeight(x, z) + 0.012, z] }); } };
  trail([1.4, 2.4], [-1.5, -5.2]); trail([1.4, 2.4], [-8, 6]); trail([1.4, 2.4], [6.2, 5.6], 7); trail([2.6, 0.6], [10.6, -1.6]); trail([-2.6, -5.4], [-11, -9], 10); trail([8.5, -3], [13, -12.5], 10);
  st.add(paths.mesh({ cast: false }));

  // 1. The igloo: finished once its patch is earned; before that, the first ring and a pile of blocks.
  const ig = new THREE.Group();
  if (store.hasPatch('igloo')) ig.add(kit.igloo(2.2));
  else {
    for (let k = 0; k < 12; k++) if (k !== 5 && k !== 6) ig.add(kit.iglooBlock(2.2, 0, k, 12));
    for (let k = 0; k < 6; k++) ig.add(kit.iglooBlock(2.2, 1, k + 7, 10));
    for (const [x, y, z, r] of [[3.2, 0.2, 0.6, 0.3], [3.9, 0.2, 0.2, -0.5], [3.5, 0.6, 0.4, 0.1]]) { const b = new THREE.Mesh(kit.rbox(0.9, 0.4, 0.45, 0.05), kit.mat('#eef5ff')); b.position.set(x, y, z); b.rotation.y = r; b.castShadow = true; ig.add(b); }
  }
  put(ig, -9.5, 6.5, 0.45);

  // 2. The snowboard hill: flags down the slope and a kicker.
  const flags = new kit.Bag();
  for (let i = 0; i < 7; i++) {
    const k = i / 6, x = HILL.x + 1.5 + k * 9 + Math.sin(i * 1.7) * 1.1, z = HILL.z + 2 + k * 9.5;
    flags.add(kit.cyl(0.04, 0.04, 1.5, 5), '#3a3f52', { p: [x, hubHeight(x, z) + 0.75, z] });
    flags.add(kit.box(0.6, 0.38, 0.03), i % 2 ? kit.C.red : kit.C.blue, { p: [x + 0.3, hubHeight(x, z) + 1.3, z] });
  }
  const kx = HILL.x + 7.2, kz = HILL.z + 6;
  flags.add(kit.extrude([[0, 0], [2.2, 0], [2.2, 0.9]], 2.4, 0.06), '#eaf2ff', { r: [0, -0.8, 0], p: [kx, hubHeight(kx, kz) - 0.1, kz] });
  st.add(flags.mesh());
  const arch = new kit.Bag();
  const tx = HILL.x + 0.6, tz = HILL.z + 0.8, ty = hubHeight(tx, tz);
  for (const s of [-1, 1]) arch.add(kit.cyl(0.07, 0.07, 2.6, 6), kit.C.red, { p: [tx + s * 1.5, ty + 1.3, tz] });
  arch.add(kit.box(3.3, 0.5, 0.08), kit.C.cream, { p: [tx, ty + 2.5, tz] });
  st.add(arch.mesh());
  const startL = kit.label('START', { h: 0.36, color: kit.C.redDark }); startL.position.set(tx, ty + 2.5, tz + 0.06); st.add(startL);

  // 5. The sleigh, with sacks in it once it has been loaded.
  const sl = put(kit.sleigh(), 6.2, 6.2, 0.55);
  if (store.hasPatch('load')) [[-0.3, -0.26], [-0.85, 0.24], [-1.25, -0.2]].forEach(([x, z], i) => { const k = kit.sack({ s: 0.72, color: i === 1 ? '#a8842f' : '#b8322b' }); k.position.set(x, 0.5, z); sl.add(k); });
  for (const [x, z, i] of [[4.4, 7.8, 0], [5, 8.5, 3], [4, 8.6, 4]]) put(kit.present({ i, w: 0.5, h: 0.45, d: 0.5 }), x, z, i);
  // 6. The sleigh ride: a small sleigh and two reindeer circling in the sky.
  const fly = new THREE.Group(), flyIn = new THREE.Group(), flyDeer = [];
  flyIn.add(kit.sleigh());
  for (const z of [-0.45, 0.45]) { const r = new Reindeer({ harness: true }); r.group.position.set(3.3, 0.15, z); r.group.rotation.y = Math.PI / 2; r.heading = Math.PI / 2; r.setMode('gallop'); flyIn.add(r.group); flyDeer.push(r); }
  const flyGlow = kit.glow('#fff1c4', 5, 0.35); flyGlow.position.set(-2.4, 0.6, 0); flyIn.add(flyGlow);
  flyIn.scale.setScalar(0.6); fly.add(flyIn); st.add(fly);
  const FLY = new THREE.Vector3(15.5, 12.2, -15);
  scope.every((dt, t) => {
    const a2 = t * 0.32, vx = -Math.sin(a2) * 6.5, vz = Math.cos(a2) * 3.4;
    fly.position.set(FLY.x + Math.cos(a2) * 6.5, FLY.y + Math.sin(a2 * 2) * 0.7, FLY.z + Math.sin(a2) * 3.4);
    fly.rotation.y = Math.atan2(-vz, vx); flyIn.rotation.x = Math.sin(a2) * 0.12; flyIn.rotation.z = Math.cos(a2 * 2) * 0.08;
    for (const r of flyDeer) r.update(dt);
  });
  // The ice block yard: a few blocks already stacked, to show what it is for.
  const yard = new THREE.Group(), yb = new kit.Bag();
  [[0, 0, 0, 0], [1, 0, 0, 2], [2, 0, 0, 0], [0, 0, 1, 1], [0, 1, 0, 0], [1, 1, 0, 1], [2, 1, 0, 2], [1, 2, 0, 0], [2, 0, 1, 1], [2, 0, 2, 0], [2, 1, 1, 0], [1, 3, 0, 3]].forEach(([i, k, j, c]) => yb.add(kit.rbox(0.58, 0.58, 0.58, 0.04, 1), ['#cfeaf8', '#ffffff', '#7fbdf0', '#f3c24f'][c], { p: [(i - 1) * 0.6, 0.3 + k * 0.6, (j - 1) * 0.6] }));
  yb.add(kit.cyl(0.03, 0.03, 1.3, 5), '#3a3f52', { p: [1.4, 0.65, 0.9] }); yb.add(kit.extrude([[0, 0], [0.5, 0.17], [0, 0.34]], 0.03), kit.C.red, { p: [1.43, 0.95, 0.9] });
  yard.add(yb.mesh()); put(yard, 12.2, 8.6, -0.5);

  let busy = false;              // true once a place has been picked and the camera is flying to it
  let greetCards = null;         // the layer Father Christmas's hello card is on

  /* ----- The cast ----- */
  const cast = [];
  const fig = (kind, x, z, face, pose, opts = {}) => { const f = new Figure(kind, opts); f.groundY = hubHeight; f.place(x, z, face); if (pose) f.setPose(pose); st.add(f.group); scope.every(dt => f.update(dt)); cast.push(f); return f; };
  const deer = (x, z, face, mode, opts = {}) => { const r = new Reindeer(opts); r.groundY = hubHeight; r.place(x, z, face); if (mode) r.setMode(mode); st.add(r.group); scope.every(dt => r.update(dt)); cast.push(r); return r; };
  const santa = fig('santa', 3.3, 2.6, -0.25, 'wave');
  const finn = fig('finn', -1.4, 5.6, 0.15, 'stand'), zeb = fig('zeb', -0.3, 6.3, 0.05, 'stand');
  const mum = fig('mum', -3, 5, 0.35, 'stand'), daddy = fig('daddy', 8.6, -0.4, 0.6, 'stand');
  const d1 = deer(10.4, 0.2, -0.4, 'graze', { harness: true }), d2 = deer(14.6, -0.9, -1.9, 'idle', { nose: '#f08a9a' }), d3 = deer(16.5, 3, -2.2, 'idle');
  // Little lives: the family waves now and then, an elf carries presents from the workshop to the sleigh,
  // one reindeer wanders, Daddy eyes the stable.
  const life = async () => {
    for (;;) {
      await scope.wait(2.5 + Math.random() * 2);
      const who = [finn, zeb, mum, santa][Math.floor(Math.random() * 4)];
      who.gesture(who === santa ? 'wave' : ['wave', 'cheer', 'clap'][Math.floor(Math.random() * 3)], 1.8);
    }
  };
  life();
  const elf = fig('elf', -1.5, -5, 0, 'stand', { look: 0 }), elf2 = fig('elf', -3.6, -4.4, 0.8, 'stand', { look: 1 });
  const errand = async (e, hue, delay) => {
    await scope.wait(delay);
    for (;;) {
      const p = kit.present({ i: hue, w: 0.32, h: 0.28, d: 0.32 });
      e.carry(p); e.setPose('carry');
      await e.walkTo(1.2, 1.6); await e.walkTo(4.6, 6.6);
      e.drop(p); st.remove(p); e.setPose('stand');
      await scope.wait(0.8); e.gesture('wave', 1.2); await scope.wait(1.4);
      await e.walkTo(1.2, 1.6); await e.walkTo(-1.5 + (hue % 2) * -1.6, -5.2);
      await scope.wait(1.5 + Math.random() * 2);
    }
  };
  errand(elf, 0, 1); errand(elf2, 2, 6);
  const wander = async () => { for (;;) { await scope.wait(3 + Math.random() * 4); d3.setMode('idle'); await d3.walkTo(14.8 + Math.random() * 2.6, 1.6 + Math.random() * 2.4, { speed: 1.1 }); d3.setMode(Math.random() < 0.6 ? 'graze' : 'idle'); } };
  wander();
  scope.every((dt, t) => {
    tree.userData.twinkle(t);
    // A slow drift of the camera, so the map breathes.
    if (busy) return;
    pickView(); world.view.target.set(...VIEW.target); world.view.fov = VIEW.fov; world.view.fitW = VIEW.fitW;
    world.view.pos.set(VIEW.pos[0] + Math.sin(t * 0.13) * 1.3, VIEW.pos[1] + Math.sin(t * 0.1) * 0.3, VIEW.pos[2]);
  });

  /* ----- Pins and the map's own controls ----- */
  const layer = el('div', 'layer hub');
  ui.root.append(layer);
  ui.setTop({ home: false });
  const mast = el('div', 'mast', `<h1>Astra <i>North Pole</i></h1><p>Help Father Christmas get ready.</p>`);
  const n = sleeps(), sl2 = el('div', 'sleeps', n === 0 ? `<b>${ICON.star}</b><span>Merry Christmas!</span>` : `<b>${n}</b><span>${n === 1 ? 'sleep' : 'sleeps'} until Christmas</span>`);
  if (n === 0) sl2.querySelector('b').style.cssText = 'width:2.6rem;margin:0 auto;color:#f3c24f';
  onTap(sl2, () => { sfx('jingle'); speak(n === 0 ? 'Merry Christmas!' : `${n} ${n === 1 ? 'sleep' : 'sleeps'} until Christmas.`); });
  sl2.hidden = n > 40;                   // (only in the run-up to Christmas: no "364 sleeps" on Boxing Day)
  layer.append(mast, sl2);
  const nextId =(GAMES.find(g => !store.hasPatch(g.id)) || {}).id;
  const go = g => {
    if (busy) return; busy = true;
    // (picking a place while Father Christmas's hello is still up puts the hello away)
    if (greetCards) { greetCards.hush(); greetCards.el.remove(); store.set('welcomed', true); }
    sfx('jingle');
    const to = new THREE.Vector3(...g.at), from = new THREE.Vector3(...VIEW.pos), pos = from.clone().lerp(to, 0.45); pos.y = Math.max(pos.y, to.y + 2.5);
    layer.classList.add('leaving'); layer.style.opacity = 0; layer.style.transition = 'opacity .4s';
    world.flyTo(scope, pos, [to.x, Math.max(1.2, to.y - 2), to.z], 0.9).then(() => { layer.hidden = true; onPick(g); });
  };
  const CUBE = '<svg viewBox="0 0 48 48"><path d="M24 5 44 15 24 25 4 15z" fill="#e6f6ff"/><path d="M4 15 24 25v19L4 34z" fill="#b4e0f8"/><path d="M44 15 24 25v19l20-10z" fill="#8fcdf0"/></svg>';
  const pins = [...GAMES, ...EXTRAS].map((g, i) => {
    const has = store.hasPatch(g.id), pin = el('button', 'pin' + (g.id === nextId ? ' next' : '') + (g.free ? ' free' : ''));
    pin.innerHTML = `<div class="tag">${g.free ? `<div class="todo">${CUBE}</div>` : has ? PATCH[g.id] : `<div class="todo">${i + 1}</div>`}<span>${g.title}</span></div>`;
    pin.setAttribute('aria-label', g.title);
    onTap(pin, () => go(g));
    layer.append(pin);
    return { g, pin, v: new THREE.Vector3(...g.at) };
  });
  // Each pin stands over its place. A tag that would run off the side slides back in (its stem leans to the place);
  // a tag that would cover another steps up above it (its stem grows). Pins lower on the screen keep their spot.
  const stemPx = parseFloat(getComputedStyle(document.documentElement).fontSize) * 1.3;
  scope.every(() => {
    const placed = [], list = pins.map(p => {
      const s = world.toScreen(p.v), w = p.pin.offsetWidth || 160, h = p.tagH || (p.tagH = p.pin.firstElementChild.offsetHeight || 48), pad = 10;
      const x = Math.min(Math.max(s.x, w / 2 + pad), innerWidth - w / 2 - pad);
      return { p, x, y: s.y, w, h, lean: s.x - x };
    }).sort((a, b) => b.y - a.y);
    for (const it of list) {
      const bottom = it.y - stemPx;
      let rise = 0;
      for (let k = 0; k < 6; k++) {
        const hit = placed.find(o => Math.abs(o.x - it.x) < (o.w + it.w) / 2 + 6 && bottom - rise > o.top - 6 && bottom - rise - it.h < o.bottom + 6);
        if (!hit) break;
        rise = bottom - (hit.top - 8);
      }
      placed.push({ x: it.x, w: it.w, top: bottom - rise - it.h, bottom: bottom - rise });
      it.p.pin.style.transform = `translate(${it.x.toFixed(1)}px, ${it.y.toFixed(1)}px) translate(-50%, -100%)`;
      it.p.pin.style.setProperty('--lean', `${it.lean.toFixed(1)}px`);
      it.p.pin.style.setProperty('--rise', `${rise.toFixed(1)}px`);
    }
  });
  const row = el('div', 'patches'), slots = {};
  const arriving = env.newPatch && store.hasPatch(env.newPatch) ? env.newPatch : null;
  env.newPatch = null;
  for (const g of GAMES) row.append(slots[g.id] = el('div', store.hasPatch(g.id) && g.id !== arriving ? '' : 'no', PATCH[g.id]));
  const all = store.patchCount() >= GAMES.length;
  row.append(slots.star = el('div', all && !arriving ? '' : 'no', PATCH.star));
  onTap(row, () => { sfx('sparkle'); const k = store.patchCount(); speak(all ? 'You have every patch. Merry Christmas!' : k ? `You have ${k} ${k === 1 ? 'patch' : 'patches'}.` : 'Play a game to earn a patch.'); });
  layer.append(row);
  // Our own Install button (the tablet's menu says "already installed" because the sister apps share this site).
  const btns = el('div', 'hubbtns');
  const inst = el('button', 'btn primary', `${ICON.install}<span>Install</span>`);
  const info = el('button', 'rb', ICON.grown); info.setAttribute('aria-label', 'For grown-ups');
  btns.append(inst, info); layer.append(btns);
  const drawInst = () => { inst.hidden = !canInstall(); };
  drawInst(); onInstallChange(drawInst);
  onTap(inst, () => install());
  onTap(info, () => env.grownUps && env.grownUps());
  // Tapping the cast: a wave, a jingle, a happy reindeer.
  const tappable = [santa.group, finn.group, zeb.group, mum.group, daddy.group, d1.group, d2.group, d3.group, pole, tree, sl, shop, barn, ig, yard, fly];
  const places = new Map([[sl, 'load'], [shop, 'elves'], [barn, 'poo'], [ig, 'igloo'], [yard, 'build'], [fly, 'ride']]);
  const press = e => {
    if (busy) return;
    const hit = world.pick(e.clientX, e.clientY, tappable); if (!hit) return;
    const o = hit.object;
    if (places.has(o)) return go([...GAMES, ...EXTRAS].find(g => g.id === places.get(o)));
    if (o.userData.figure) { o.userData.figure.gesture(o === santa.group ? 'laugh' : 'cheer', 1.6); sfx(o === santa.group ? 'jingles' : 'pop'); if (o === santa.group) speak('Ho ho ho!'); }
    else if (o.userData.reindeer) { const r = o.userData.reindeer, m = r.mode; r.setMode('happy'); sfx('jingle'); scope.wait(1.5).then(() => r.setMode(m)); }
    else if (o === tree) { sfx('sparkle'); kit.burst(scope, st, new THREE.Vector3(5.6, 8.4, -10.5), { star: true, n: 18, speed: 3 }); }
    else if (o === pole) { sfx('bell'); }
  };
  world.canvas.addEventListener('pointerdown', press);
  if (all) { const g = kit.glow(kit.C.warm, 9, 0.5); g.position.set(5.6, 8.6, -10.5); st.add(g); }
  if (store.get('music') !== false) music('halls');
  ui.onMusic = () => music('halls');

  // A hello from Father Christmas on the first visit, and a thank-you when all six jobs are done.
  // A new patch: big in the middle of the screen, then it flies down into its slot with a sparkle.
  const flyPatch = id => scope.promise(done => {
    const slot = slots[id], fly = el('div', 'flypatch', PATCH[id]);
    layer.append(fly);
    const to = slot.getBoundingClientRect(), from = fly.getBoundingClientRect();
    sfx('fanfare');
    setTimeout(() => fly.classList.add('in'), 30);
    setTimeout(() => {
      const dx = to.left + to.width / 2 - (from.left + from.width / 2), dy = to.top + to.height / 2 - (from.top + from.height / 2);
      fly.style.transform = `translate(${dx}px, ${dy}px) scale(${to.width / fly.offsetWidth})`;
      fly.classList.add('go');
    }, 1300);
    setTimeout(() => {
      fly.remove(); slot.classList.remove('no'); slot.classList.add('pop'); sfx('sparkle');
      if (all) { slots.star.classList.remove('no'); slots.star.classList.add('pop'); }
      done();
    }, 2150);
  });
  const greet = async () => {
    if (arriving && !env.quiet) { await scope.wait(0.4); await flyPatch(arriving); }
    if (env.quiet) return;
    const cards = greetCards = ui.layer(scope);
    if (!store.get('welcomed')) {
      await scope.wait(0.9);
      santa.gesture('wave', 3);
      await cards.card('Welcome to the North Pole! Father Christmas needs helpers. Tap a place to start.', { who: 'santa', title: 'Hello, helpers!', button: "Let's go" });
      store.set('welcomed', true);
    }
    if (all && !store.get('finale')) {
      await scope.wait(0.7);
      sfx('fanfare');
      for (const f of [santa, finn, zeb, mum, daddy]) f.gesture('cheer', 5);
      for (let i = 0; i < 6; i++) { kit.burst(scope, st, new THREE.Vector3(-6 + i * 3.2, 7 + (i % 3) * 1.5, -6 + (i % 2) * 5), { n: 26, star: true, speed: 5, life: 1.8 }); await scope.wait(0.25); }
      await cards.card('Every job is done, and the sleigh is ready for Christmas Eve. Thank you, Finn and Zeb. Merry Christmas!', { who: 'santa', title: 'You did it all!', button: 'Merry Christmas!' });
      store.set('finale', true);
    }
  };
  greet();

  return {
    scope,
    destroy() { world.canvas.removeEventListener('pointerdown', press); scope.cancel(); layer.remove(); music(null); world.clearStage(); },
  };
}
