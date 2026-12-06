// Help the elves: a busy day in the elves' workshop.
// Learning: the names and properties of 3D shapes (cube, cuboid, sphere, cylinder, cone, square-based pyramid:
// faces, edges, corners, which roll and which stack), the faces of a box (nets), and a repeating pattern for Zeb.
// A. The toy sorter: three presents ride the conveyor belt; the chief elf asks for one (by name, by property, by
//    counts) and Finn taps it. A different shape wiggles and the elf says what it is.
// B. Zeb's turn: finish the red, green paper chain (three links).
// C. Wrap a present: tap each face of a flat net to stick paper on it, watch it fold up, count the faces.
// Test switches: ?play=elves&level=2&auto (or auto=wrong) &fast=4 &seed=3 &debugpart=2 (start at the paper chain)
// or &debugpart=3 (start at the wrapping).
import * as THREE from 'three';

export const meta = {
  id: 'elves',
  title: 'Help the elves',
  blurb: 'The workshop is busy. Find the right shapes, finish the paper chain and wrap a present.',
  patch: 'Elf Helper',
  favs: ['Finding the shapes', 'Wrapping the present', "Zeb's paper chain"],
  talk: 'Which things at home can roll, and which can stack?',
};

/* ---------------- Words ---------------- */

const IDS = ['cube', 'cuboid', 'sphere', 'cylinder', 'cone', 'pyramid'];
const FACT = {
  cube: 'That is a cube. All its faces are squares.',
  cuboid: 'That is a cuboid. It is like a long box.',
  sphere: 'That is a sphere. It is round all over, so it rolls.',
  cylinder: 'That is a cylinder. It has 2 flat round faces.',
  cone: 'That is a cone. It has one point.',
  pyramid: 'That is a pyramid. It has a square at the bottom.',
};
const CALL = { cube: 'A cube.', cuboid: 'A cuboid.', sphere: 'A sphere.', cylinder: 'A cylinder.', cone: 'A cone.', pyramid: 'A pyramid.' };
const YES = id => `Yes! That is the ${id}.`;
// The questions. Exactly one shape on the bench fits each one: `not` lists shapes that must not be the other two.
const QUESTIONS = {
  1: IDS.map(id => ({ text: `Tap the ${id}.`, ans: id })),
  2: [
    { text: 'Tap the shape that can roll and has no flat faces.', ans: 'sphere' },
    { text: 'Tap the shape with 6 square faces.', ans: 'cube' },
    { text: 'Tap the shape with a point at the top and a round bottom.', ans: 'cone' },
    { text: 'Tap the shape with a square bottom and triangle sides.', ans: 'pyramid' },
    { text: 'Tap the long box with 6 flat faces.', ans: 'cuboid', not: ['cube'] },
    { text: 'Tap the shape that can roll and can stack.', ans: 'cylinder', not: ['cone'] },
  ],
  3: [
    { text: 'Tap the shape with 5 faces.', ans: 'pyramid' },
    { text: 'Tap the shape with 8 corners and 6 faces that are not all squares.', ans: 'cuboid' },
    { text: 'Tap the shape with 2 flat round faces.', ans: 'cylinder' },
    { text: 'Tap the shape with 12 edges and only square faces.', ans: 'cube' },
    { text: 'Tap the shape with 1 point and 1 flat round face.', ans: 'cone' },
    { text: 'Tap the shape with no corners and no edges.', ans: 'sphere' },
  ],
};
const WORDS = ['One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten', 'Eleven', 'Twelve'];
const CHANT = 'Red, green, red, green… what comes next?';
const INTRO = "Welcome to our workshop! It is the busiest week of the year. Can you help us?";
const NET_INTRO = 'Last job: wrapping! This flat shape is called a net. Cover every face with paper and it folds into a present.';
const L = {
  sort: 'Presents are coming! Tap the one I ask for.',
  chainDone: 'The paper chain is finished!',
  wrapTap: 'Tap each face to wrap it.',
  wrapAgain: 'Tap the brown faces too.',
  fold: 'Now watch it fold!',
  countAgain: 'Count the faces again.',
  countHelp1: 'Open it flat and count every face.',
  countWith: 'Count with me.',
  thanks: 'Thank you for helping the elves!',
  flatLook: 'Look at the faces when the box is flat.',
  bottomLook: 'The bottom face is the one in the middle.',
  cornerWhat: 'A corner is a point where edges meet.',
  edgeWhat: 'An edge is where two faces meet.',
  cornersAgain: 'Count the corners again.',
  edgesAgain: 'Count the edges again.',
  zebAsk: 'What comes next?',
};
const FACTS = [
  { text: 'A cube has 6 faces, and every one is a square.', source: 'https://en.wikipedia.org/wiki/Cube' },
  { text: 'Christmas crackers were invented in London by a sweet maker called Tom Smith, about 180 years ago.', source: 'https://en.wikipedia.org/wiki/Christmas_cracker' },
  { text: 'The Great Pyramid in Egypt has a square base. It was built about 4,500 years ago.', source: 'https://en.wikipedia.org/wiki/Great_Pyramid_of_Giza', min: 2 },
];
// The presents to wrap at each level, and the question that follows the face count.
const PRESENTS = {
  1: [{ kind: 'cube', follow: 'faceShape' }, { kind: 'cuboid', follow: 'faceShape' }],
  2: [{ kind: 'cuboid', follow: 'corners' }, { kind: 'pyramid', follow: 'bottom' }],
  3: [{ kind: 'pyramid', follow: 'corners' }, { kind: 'cube', follow: 'edges' }],
};
const FACE_CHOICES = { cube: [4, 6, 8], cuboid: [5, 6, 8], pyramid: [4, 5, 6] };
const FACE_COUNT = { cube: 6, cuboid: 6, pyramid: 5 };
const SHAPE_Q = { cube: 'What shape is every face of a cube?', cuboid: 'What shape are the faces of this box?' };
const BOTTOM_Q = 'What shape is the bottom face?';
const CORNER_Q = 'How many corners does it have?';
const EDGE_Q = 'How many edges does a cube have?';
const LOOK_AGAIN = v => `Look again. Is any face a ${v}?`;

export function lines() {
  const out = new Set([INTRO, NET_INTRO, CHANT, ...Object.values(L), ...Object.values(FACT), ...Object.values(CALL),
    ...FACTS.map(f => f.text), ...Object.values(SHAPE_Q), BOTTOM_Q, CORNER_Q, EDGE_Q, 'How many faces did we wrap?',
    "Zeb's turn!", 'Zeb, finish the paper chain!', ...WORDS.map(w => w + '.')]);
  for (const id of IDS) out.add(YES(id));
  for (const qs of Object.values(QUESTIONS)) for (const q of qs) out.add(q.text);
  for (const v of ['square', 'triangle', 'circle', 'rectangle']) out.add(LOOK_AGAIN(v));
  return [...out];
}

/* ---------------- Little pictures for the answer buttons ---------------- */

const PIC = {
  square: '<rect x="16" y="16" width="68" height="68" rx="3" fill="#f3c24f" stroke="#14254a" stroke-width="5"/>',
  rectangle: '<rect x="4" y="28" width="92" height="46" rx="3" fill="#7b5cd6" stroke="#14254a" stroke-width="5"/>',
  triangle: '<polygon points="50,12 92,86 8,86" fill="#2a9d9a" stroke="#14254a" stroke-width="5" stroke-linejoin="round"/>',
  circle: '<circle cx="50" cy="50" r="38" fill="#cf332b" stroke="#14254a" stroke-width="5"/>',
};
const shapeChoice = v => ({ value: v, html: `<svg viewBox="0 0 100 100" style="width:4.4rem;height:4.4rem">${PIC[v]}</svg><small>${v}</small>` });
const linkChoice = (v, hex) => ({ value: v, color: hex, html: `<svg viewBox="0 0 140 90" style="width:9rem;height:6rem"><ellipse cx="70" cy="45" rx="54" ry="30" fill="none" stroke="${hex}" stroke-width="20"/></svg>` });

/* ---------------- The game ---------------- */

export async function play(ctx) {
  const { kit, root, ui, rand } = ctx;
  const { Bag, C } = kit;
  const TOP = 0.9;                                        // the top of the conveyor belt
  const MAT_Y = TOP + 0.035;                              // the top of the cutting mat (part C)
  const SPOTS = [-1.85, 0, 1.85];
  const SHAPE_S = 1.15;                                   // the toys are drawn a little bigger than life
  const SACK = new THREE.Vector3(3.7, 0, -1.15);
  // Views: [position, target, fov] for a wide screen, and the same shot composed for an upright one.
  const V_BENCH = { land: [[0, 3.0, 7.6], [0, 1.15, 0], 38], port: [[0, 2.3, 7.2], [0, 1.6, 0.7], 38] };
  const V_CHAIN = { land: [[-0.6, 2.35, 6.2], [-0.6, 2.75, -3.6], 40], port: [[-1.4, 2.3, 4.6], [-1.4, 2.8, -3.6], 40] };
  const V_WRAP = { land: [[0, 4.9, 2.7], [0, 0.85, -0.25], 40], port: [[0, 5.4, 2.4], [0, 0.85, -0.1], 40] };
  const V_HERO = { land: [[0, 2.8, 7.0], [0, 1.2, 0], 38], port: [[0, 2.3, 6.9], [0, 1.6, 0.7], 38] };
  ctx.mood('indoor', { snow: 0, aurora: 0, stars: 0 });
  ctx.shadows(0, -0.8, 9);
  // An upright screen keeps the scene's width, so it gets its own shot that lifts the action into the middle band.
  const fit = v => innerHeight > innerWidth * 1.05 ? v.port : v.land;
  const go = (v, sec) => { const [p, t, f] = fit(v); return ctx.flyTo(p, t, sec, f); };
  ctx.view(...fit(V_BENCH));
  // Tests: &debughelp=2 taps each Help button twice by itself.
  const DH = +ctx.params.get('debughelp') || 0;
  const poke = sel => { if (!DH) return; (async () => { for (let i = 0; i < DH; i++) { await ctx.wait(1.2); const b = typeof sel === 'function' ? sel() : document.querySelector(sel); if (b) b.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, button: 0 })); await ctx.wait(7); } })(); };
  const camera = ctx.world.camera;
  const HIT = new THREE.MeshBasicMaterial({ visible: false });

  // Grow a label in with a bounce, keeping its shape (ctx.popIn makes the scale uniform).
  const popLabel = l => { const sx = l.scale.x, sy = l.scale.y; return ctx.tween(0.3, e => l.scale.set(Math.max(0.001, sx * e), Math.max(0.001, sy * e), 1), 'back'); };
  const free = o => {                                     // remove a thing we made and free its geometry
    o.parent?.remove(o);
    o.traverse(n => {
      if (n.geometry && !n.geometry.userData.shared) n.geometry.dispose();
      if (n.material && !n.material.userData?.shared && n.material !== HIT) { n.material.map?.dispose(); n.material.dispose(); }
    });
  };

  /* ===== The workshop ===== */
  const done = [];                                        // the wrapped presents, kept for the finale
  const belt = buildRoom();
  const chain = buildChain();

  /* ----- The cast ----- */
  // Wide screens: the chief elf and the boys stand beside the ends of the bench. Upright screens are narrower, so
  // they stand in front of it instead, below the shapes.
  const UP = innerHeight > innerWidth * 1.05;
  const chief = ctx.figure('elf', UP ? { at: [-1.35, 2.35], face: 2.0, look: 0 } : { at: [-3.55, 0.1], face: 1.3, look: 0 });
  const elf2 = ctx.figure('elf', { at: [4.4, -3.0], face: -0.4, look: 1 });
  const elf3 = ctx.figure('elf', { at: [-4.3, -2.3], face: 0.9, look: 2 });
  const finn = ctx.figure('finn', UP ? { at: [1.6, 2.2], face: -2.2 } : { at: [3.85, -0.2], face: -1.2 });
  const zeb = ctx.figure('zeb', UP ? { at: [0.95, 2.6], face: -2.4 } : { at: [3.4, 0.7], face: -1.1 });
  workers();

  await ui.card(INTRO, { who: 'elf', button: "Let's help" });

  const part = +ctx.params.get('debugpart') || 1;
  if (part <= 1) await sorter();
  if (part <= 2) await paperChain();
  await wrapping();

  /* ----- The end: the wrapped presents in the middle of the bench, everyone cheering ----- */
  ui.prompt(null);
  await go(V_HERO, 1.1);
  for (let i = 0; i < done.length; i++) {
    const r = done[i].root;
    ctx.hop(r, [i ? 0.75 : -0.75, TOP, 0.05], 0.6, 0.8);
    done[i].spin = true;
  }
  const cheer = () => { for (const f of [chief, elf2, elf3, finn, zeb]) f.setPose(f === zeb ? 'hooray' : f === chief ? 'dance' : 'cheer'); };
  cheer();
  ctx.sfx('fanfare');
  ctx.burst(new THREE.Vector3(-0.8, 2.3, 0), { n: 30, star: true, speed: 4 });
  ctx.burst(new THREE.Vector3(0.8, 2.3, 0), { n: 30, speed: 4 });
  await ctx.say(L.thanks);
  await ctx.wait(1.0);
  for (const f of FACTS) if (!f.min || ctx.level >= f.min) await ui.fact(f.text, { source: f.source });
  // Hold the hero shot for a moment before the patch card.
  cheer();
  ctx.sfx('sparkle');
  ctx.burst(new THREE.Vector3(0, 2.4, 0.2), { n: 24, star: true, speed: 3 });
  await ctx.wait(2.0);

  /* ================================================================== */
  /* ===== A. The toy sorter ===== */
  async function sorter() {
    const pool = rand.shuffle(QUESTIONS[ctx.level] || QUESTIONS[1]).slice(0, 5);
    ui.prompt(L.sort, { who: 'elf', speak: false });
    await ctx.say(L.sort);
    for (const q of pool) {
      const others = rand.shuffle(IDS.filter(id => id !== q.ans && !(q.not || []).includes(id))).slice(0, 2);
      const ids = rand.shuffle([q.ans, ...others]);
      const items = ids.map((id, i) => { const g = makeShape(id); g.position.set(SPOTS[i] - 7, TOP, 0.05); g.rotation.y = rand() * 6; root.add(g); return g; });
      const right = items[ids.indexOf(q.ans)];
      // They ride in on the belt, turning slowly so their faces can be seen.
      const spin = ctx.every((dt, t) => items.forEach((g, i) => { if (g.userData.spin !== false) g.rotation.y += dt * 0.55; g.userData.bob = Math.sin(t * 2 + i) * 0.015; }));
      ctx.sfx('whoosh');
      await ctx.tween(1.7, e => { items.forEach((g, i) => { g.position.x = SPOTS[i] - 7 + 7 * e; }); belt.move(7 * e); }, 'out');
      ctx.sfx('thud');
      chief.setPose('point');
      ui.prompt(q.text, { who: 'elf' });

      let busy = false, helps = 0, halo = null;
      const help = ui.button('Help', { icon: 'help', pos: 'br', onTap: async () => {
        if (busy) return; busy = true; helps++;
        if (helps === 1) {
          for (const g of items) { if (over || !g.parent) continue; ctx.sfx('boing'); ctx.hop(g, g.position.clone(), 0.55, 0.5); await ctx.say(CALL[g.userData.id]); await ctx.wait(0.3); }
        } else if (!halo) {
          // The right one glows: a light behind it, a gold ring round its foot, and it swells gently.
          halo = new THREE.Group();
          const back = kit.glow('#fff1a0', 3.0, 1); back.position.set(0, 0.55, -0.75);
          const ring = new THREE.Mesh(kit.torus(0.66, 0.05, 8, 40).rotateX(Math.PI / 2), kit.mat('#ffe680', { glow: true })); ring.position.y = 0.03;
          const h = halo; h.add(back, ring); h.position.copy(right.position); root.add(h); ctx.sfx('sparkle');
          const s0 = right.scale.x;
          ctx.every((dt, t) => { if (!h.parent) return; h.position.x = right.position.x; back.material.opacity = 0.75 + Math.sin(t * 5) * 0.25; ring.scale.setScalar(1 + Math.sin(t * 5) * 0.06); right.scale.setScalar(s0 * (1 + Math.sin(t * 5) * 0.04)); });
        }
        busy = false;
      } });

      poke(() => help.el);
      let wronged = false, over = false;
      for (;;) {
        const auto = ctx.auto === 'wrong' && !wronged ? items.find(g => g !== right) : right;
        const hit = await ctx.tapObject(items, { auto });
        if (hit === right) { over = true; break; }
        wronged = true;
        busy = true; await notThatOne(hit, q.text); busy = false;
      }
      help.remove(); ui.prompt(null);
      if (halo) { free(halo); halo = null; }
      ui.praise();
      chief.setPose('cheer'); finn.gesture('cheer', 1.6); zeb.gesture('clap', 1.6);
      const tag = nameTag(q.ans, right);
      ctx.say(YES(q.ans));
      // Into the sack it hops; the other two ride off the end of the belt.
      right.userData.spin = false;
      await ctx.hop(right, [SACK.x, 1.55, SACK.z], 0.75, 1.3);
      free(tag);
      ctx.sfx('plop');
      const s0 = right.scale.x;
      await Promise.all([
        ctx.tween(0.3, e => { right.scale.setScalar(Math.max(0.001, s0 * (1 - e))); right.position.y = 1.55 - e * 0.6; }, 'in'),
        ctx.tween(0.45, (e, k) => { belt.sack.scale.set(1 + Math.sin(k * Math.PI) * 0.12, 1 - Math.sin(k * Math.PI) * 0.1, 1 + Math.sin(k * Math.PI) * 0.12); }),
      ]);
      ctx.puff(new THREE.Vector3(SACK.x, 1.0, SACK.z), { n: 6, size: 0.1, color: '#ffe9b0' });
      free(right);
      await ctx.wait(0.5);
      chief.setPose('stand');
      const rest = items.filter(g => g !== right), x0 = rest.map(g => g.position.x);
      await ctx.tween(1.2, e => { rest.forEach((g, i) => { g.position.x = x0[i] + 8 * e; g.position.z = 0.05 - 0.4 * e; }); belt.move(7 + 8 * e); }, 'in');
      spin(); rest.forEach(free);
    }
    ui.prompt(null);
  }

  // A wrong tap: the shape wiggles, a name card pops up over it, and the elf says one true thing about it.
  async function notThatOne(g, question) {
    ctx.sfx('boing');
    chief.setPose('think');
    const tag = nameTag(g.userData.id, g);
    ctx.tween(0.8, (e, k) => { g.rotation.z = Math.sin(k * Math.PI * 6) * 0.22 * (1 - k); });
    ui.prompt(FACT[g.userData.id], { who: 'elf', speak: false });
    await ctx.say(FACT[g.userData.id]);
    await ctx.wait(0.6);
    free(tag);
    chief.setPose('point');
    ui.prompt(question, { who: 'elf', speak: false });
  }
  function nameTag(id, g) {
    const l = kit.label(id, { h: 0.34, color: C.night, bg: '#fbf1dc', round: 1, border: '#f3c24f' });
    l.position.set(g.position.x, TOP + 1.5, g.position.z + 0.3); l.material.depthTest = false; l.renderOrder = 9;
    root.add(l); popLabel(l);
    return l;
  }

  /* ===== The shapes, drawn as presents and toys. Each stands on y = 0; a hidden ball makes it easy to tap. ===== */
  function makeShape(id) {
    const g = new THREE.Group(), bag = new Bag();
    let m;
    if (id === 'cube') {
      m = kit.present({ w: 0.86, h: 0.86, d: 0.86, color: '#f3c24f', ribbon: '#cf332b' });
    } else if (id === 'cuboid') {
      m = kit.present({ w: 1.34, h: 0.5, d: 0.64, color: '#7b5cd6', ribbon: '#fbf1dc' });
    } else if (id === 'sphere') {
      const r = 0.47, cols = ['#cf332b', '#fbf1dc', '#3b74d1', '#f6d04d'];
      for (let i = 0; i < 8; i++) bag.add(new THREE.SphereGeometry(r, 5, 18, i * Math.PI / 4, Math.PI / 4), cols[i % 4], { p: [0, r, 0] });
      bag.add(kit.sph(r * 0.24, 14, 6), '#fbf1dc', { s: [1, 0.35, 1], p: [0, 2 * r - 0.012, 0] });
      m = bag.mesh();
    } else if (id === 'cylinder') {
      const r = 0.43, h = 0.66;
      bag.add(kit.cyl(r, r, h, 36), '#cf332b', { p: [0, h / 2, 0] });
      bag.add(kit.cyl(r * 0.96, r * 0.96, 0.02, 36), '#fbf1dc', { p: [0, h + 0.006, 0] });
      for (const y of [0.04, h - 0.03]) bag.add(kit.torus(r + 0.008, 0.04, 6, 36), '#f3c24f', { r: [Math.PI / 2, 0, 0], p: [0, y, 0] });
      const pts = [];
      for (let k = 0; k < 12; k++) { const a = k / 12 * Math.PI * 2; pts.push([Math.sin(a) * (r + 0.012), k % 2 ? h - 0.1 : 0.1, Math.cos(a) * (r + 0.012)]); }
      bag.add(kit.tube(pts, 0.016, 72, 4, true), '#fbf1dc');
      m = bag.mesh();
    } else if (id === 'cone') {
      const r = 0.47, h = 1.02, n = 5, cols = ['#e2557a', '#f6d04d'];
      for (let i = 0; i < n; i++) {
        const y0 = h * i / n, y1 = h * (i + 1) / n;
        bag.add(kit.cyl(i === n - 1 ? 0 : r * (1 - y1 / h), r * (1 - y0 / h), y1 - y0, 36), cols[i % 2], { p: [0, (y0 + y1) / 2, 0] });
      }
      bag.add(kit.torus(r, 0.035, 6, 36), '#fbf1dc', { r: [Math.PI / 2, 0, 0], p: [0, 0.035, 0] });
      m = bag.mesh();
    } else {
      // A toy tent: a square-based pyramid with a little door.
      const s = 1.0, H = 0.98, cols = ['#2a9d9a', '#fbf1dc', '#2a9d9a', '#fbf1dc'];
      for (let k = 0; k < 4; k++) {
        const tri = new THREE.BufferGeometry();
        tri.setAttribute('position', new THREE.Float32BufferAttribute([-s / 2, 0, s / 2, s / 2, 0, s / 2, 0, H, 0], 3));
        tri.computeVertexNormals(); tri.rotateY(k * Math.PI / 2);
        bag.add(tri, cols[k]);
      }
      bag.add(kit.box(s, 0.02, s), '#1f6f6d', { p: [0, 0.01, 0] });
      const n = new THREE.Vector3(0, s / 2, H).normalize().multiplyScalar(0.006), zAt = y => s / 2 * (1 - y / H);
      const door = new THREE.BufferGeometry();
      door.setAttribute('position', new THREE.Float32BufferAttribute([-0.2, 0.01, zAt(0.01), 0.2, 0.01, zAt(0.01), 0, 0.46, zAt(0.46)], 3));
      door.computeVertexNormals();
      bag.add(door, '#9d2420', { p: [0, n.y, n.z] });
      m = bag.mesh();
    }
    g.add(m);
    const hit = new THREE.Mesh(kit.sph(0.66, 10, 8), HIT); hit.position.y = 0.5; g.add(hit);
    g.userData.id = id;
    g.scale.setScalar(SHAPE_S);
    return g;
  }

  /* ===== B. Zeb's paper chain ===== */
  async function paperChain() {
    await go(V_CHAIN, 1.3);
    const z = await ui.zebTurn('Zeb, finish the paper chain!');
    zeb.faceTo(-0.6, -3.6);
    const choices = rand.shuffle([linkChoice('red', '#d93a30'), linkChoice('green', '#249a52')]);
    for (let k = 0; k < 3; k++) {
      const slot = chain.slots[chain.given + k], want = slot.color;
      let first = true;
      // A faint dotted-looking ring shows where the next link goes.
      const ghost = chain.link('red', slot.i);
      ghost.material = new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.5, side: THREE.DoubleSide, depthWrite: false });
      ghost.position.copy(slot.pos); root.add(ghost);
      const glowOff = ctx.every((dt, t) => { ghost.material.opacity = 0.3 + Math.sin(t * 4) * 0.2; });
      await chant();
      for (;;) {
        const pick = await ui.ask(L.zebAsk, choices, { zeb: true, auto: ctx.auto === 'wrong' && first ? (want === 'red' ? 'green' : 'red') : want });
        first = false;
        zeb.gesture('point', 1.4);
        const link = chain.link(pick, slot.i);
        link.position.set(slot.pos.x + 1.6, 1.4, -1.2);
        root.add(link);
        await ctx.popIn(link, 0.25);
        ctx.sfx('whoosh');
        const r0 = link.rotation.clone();
        const ok = pick === want;
        await ctx.tween(0.85, (e, kk) => {
          link.position.lerpVectors(new THREE.Vector3(slot.pos.x + 1.6, 1.4, -1.2), slot.pos, e);
          link.position.y += Math.sin(kk * Math.PI) * 0.6;
          link.rotation.set(r0.x, r0.y, r0.z + (1 - e) * 2.4);
        }, 'out');
        if (ok) {
          ctx.sfx('pop'); ctx.sfx('sparkle');
          ctx.burst(slot.pos.clone(), { n: 14, speed: 2.4, size: 0.07 });
          await ctx.tween(0.5, (e, kk) => { link.rotation.z = r0.z + Math.sin(kk * Math.PI * 3) * 0.15 * (1 - kk); });
          chain.links.push(link);
          glowOff(); free(ghost);
          zeb.gesture('cheer', 1.4);
          await ctx.wait(0.3);
          break;
        }
        // Not the pattern: it wobbles, slips off and floats down to the floor.
        ctx.sfx('boing');
        await ctx.tween(0.7, (e, kk) => { link.rotation.z = r0.z + Math.sin(kk * Math.PI * 5) * 0.35; });
        const p0 = link.position.clone();
        await ctx.tween(1.0, (e, kk) => { link.position.set(p0.x + Math.sin(kk * 6) * 0.25, p0.y - e * (p0.y - 0.1), p0.z + e * 0.5); link.rotation.x = r0.x + e * 1.2; }, 'in');
        ctx.popOut(link, 0.3);
        chief.setPose('think');
        await chant();
        chief.setPose('stand');
      }
    }
    ctx.sfx('fanfare');
    zeb.setPose('hooray'); chief.setPose('cheer'); finn.setPose('clap');
    for (let i = 0; i < chain.links.length; i++) { const l = chain.links[i], z0 = l.rotation.z; ctx.wait(i * 0.06).then(() => ctx.tween(0.5, (e, k) => { l.rotation.z = z0 + Math.sin(k * Math.PI * 2) * 0.2; })); }
    ctx.burst(new THREE.Vector3(-0.6, 3.4, -3.2), { n: 28, star: true, speed: 3 });
    await ctx.say(L.chainDone);
    await ctx.wait(0.8);
    z.end();
    for (const f of [zeb, chief, finn]) f.setPose('stand');
  }
  // The elf reads the pattern while the last four links bounce in turn.
  async function chant() {
    chief.setPose('point');
    const said = ctx.say(CHANT);
    const n = chain.links.length;
    for (let i = n - 4; i < n; i++) {
      const l = chain.links[i], y0 = l.position.y;
      ctx.sfx('count');
      ctx.tween(0.35, (e, k) => { l.position.y = y0 + Math.sin(k * Math.PI) * 0.16; });
      await ctx.wait(ctx.auto ? 0.05 : 0.42);
    }
    await said;
    chief.setPose('stand');
  }

  /* ===== C. Wrapping presents: nets that fold ===== */
  async function wrapping() {
    // A big pale cutting mat over the belt, with a grid and a coloured rim, so the cream card stands out.
    const mb = new Bag(), MW = 4.4, MD = 3.0;
    mb.add(kit.rbox(MW, 0.03, MD, 0.012), '#3f7fae', { p: [0, 0.015, 0] });
    mb.add(kit.box(MW - 0.12, 0.034, MD - 0.12), '#eef3f8', { p: [0, 0.017, 0] });
    for (let x = -MW / 2 + 0.31; x < MW / 2 - 0.1; x += 0.25) mb.add(kit.box(0.008, 0.036, MD - 0.16), '#c9d6e4', { p: [x, 0.017, 0] });
    for (let z = -MD / 2 + 0.25; z < MD / 2 - 0.1; z += 0.25) mb.add(kit.box(MW - 0.16, 0.036, 0.008), '#c9d6e4', { p: [0, 0.017, z] });
    const mat = mb.mesh({ cast: false }); mat.position.set(0, TOP, 0.05); root.add(mat);
    belt.frontLamp.visible = false;
    ctx.popIn(mat, 0.4);
    await go(V_WRAP, 1.3);
    await ui.card(NET_INTRO, { who: 'elf' });
    const list = PRESENTS[ctx.level] || PRESENTS[1];
    done.length = 0;
    const papers = [['#cf332b', '#f3c24f', '#fbf1dc'], ['#2f6fd0', '#fbf1dc', '#f3c24f'], ['#1f8f5a', '#f3c24f', '#fbf1dc']];
    for (let n = 0; n < list.length; n++) {
      const { kind, follow } = list[n];
      const net = buildNet(kind, papers[(n + ctx.level - 1) % papers.length]);
      root.add(net.root);
      await ctx.popIn(net.root, 0.4);
      ui.prompt(L.wrapTap, { who: 'elf' });
      chief.setPose('point');
      let taps = 0;
      while (net.faces.some(f => !f.done)) {
        const todo = net.faces.filter(f => !f.done);
        const hit = await ctx.tapObject(todo.map(f => f.card));
        const f = net.faces.find(ff => ff.card === hit);
        f.done = true; taps++;
        f.card.visible = false; f.wrap.visible = true;
        ctx.sfx('pop');
        ctx.tween(0.3, e => { f.wrap.scale.setScalar(0.55 + 0.45 * e); }, 'back');
        ctx.burst(f.wrap.getWorldPosition(new THREE.Vector3()).setY(MAT_Y + 0.15), { n: 7, speed: 1.6, size: 0.05, colors: f.paper });
        if (!ctx.auto) await ctx.wait(0.12);
      }
      ui.prompt(null);
      chief.setPose('stand');
      await ctx.wait(0.4);
      ctx.say(L.fold);
      ctx.sfx('swish');
      await net.foldTo(1, 2.6);
      // A bow lands on top, and the present turns slowly.
      net.bow.visible = true; net.bow.position.set(0, net.topY + 1.4, 0);
      await ctx.hop(net.bow, [0, net.topY, 0], 0.5, 0.2);
      ctx.sfx('land'); ctx.sfx('sparkle');
      ctx.burst(net.root.localToWorld(new THREE.Vector3(0, net.topY, 0)), { n: 18, star: true, speed: 2.6, size: 0.07 });
      finn.gesture('cheer', 1.4); chief.gesture('clap', 1.4);
      net.spin = true;
      await ctx.wait(0.6);

      const count = FACE_COUNT[kind];
      poke('.card.q .help');
      await ui.quiz('How many faces did we wrap?', FACE_CHOICES[kind], count, {
        who: 'elf',
        help: async t => {
          await net.open();
          if (t === 1) { await ctx.say(L.countHelp1); await ctx.wait(1.2); }
          else { await ctx.say(L.countWith); await net.countFaces(); await ctx.wait(0.8); net.clearMarks(); }
          await net.close();
        },
        onWrong: async () => { await net.open(); await ctx.say(L.countAgain); await ctx.wait(1.6); await net.close(); },
      });
      await followUp(net, kind, follow);
      // It hops to the end of the bench to wait for the finale.
      ctx.sfx('whoosh');
      const p0 = net.root.position.clone(), s0 = net.root.scale.x, p1 = new THREE.Vector3(n ? 2.35 : -2.35, TOP, -0.85);
      await ctx.tween(0.9, (e, k) => { net.root.position.lerpVectors(p0, p1, e); net.root.position.y += Math.sin(k * Math.PI) * 1.0; net.root.scale.setScalar(s0 * (1 - 0.25 * e)); }, 'inOut');
      ctx.sfx('thud');
      done.push(net);
      await ctx.wait(0.3);
    }
    ctx.popOut(mat, 0.3);
    belt.frontLamp.visible = true;
  }

  async function followUp(net, kind, follow) {
    if (follow === 'faceShape' || follow === 'bottom') {
      const right = follow === 'bottom' ? 'square' : kind === 'cube' ? 'square' : 'rectangle';
      const opts = follow === 'bottom' || kind === 'cube' ? ['square', 'triangle', 'circle'] : ['rectangle', 'triangle', 'circle'];
      const text = follow === 'bottom' ? BOTTOM_Q : SHAPE_Q[kind];
      poke('.card.q .help');
      await ui.quiz(text, rand.shuffle(opts).map(shapeChoice), right, {
        who: 'elf',
        help: async t => {
          await net.open();
          if (follow === 'bottom') { const h = net.glowFace(net.faces[0]); await ctx.say(L.bottomLook); await ctx.wait(t > 1 ? 2.2 : 1.2); free(h); }
          else { await ctx.say(L.flatLook); if (t > 1) { const hs = net.faces.map(f => net.glowFace(f)); await ctx.wait(2.0); hs.forEach(free); } else await ctx.wait(1.4); }
          await net.close();
        },
        onWrong: async v => { await net.open(); await ctx.say(LOOK_AGAIN(v)); await ctx.wait(1.4); await net.close(); },
      });
    } else if (follow === 'corners') {
      const pts = net.corners, n = pts.length;
      poke('.card.q .help');
      await ui.quiz(CORNER_Q, n === 8 ? [6, 8, 10] : [4, 5, 6], n, {
        who: 'elf',
        help: async t => {
          if (t === 1) { const d = net.dots(pts); await ctx.say(L.cornerWhat); await ctx.wait(1.6); d.forEach(free); }
          else { await ctx.say(L.countWith); await net.countMarks(pts); await ctx.wait(0.8); net.clearMarks(); }
        },
        onWrong: async () => { const d = net.dots(pts); await ctx.say(L.cornersAgain); await ctx.wait(2.2); d.forEach(free); },
      });
    } else if (follow === 'edges') {
      poke('.card.q .help');
      await ui.quiz(EDGE_Q, [8, 10, 12], 12, {
        who: 'elf',
        help: async t => {
          const s = net.sticks();
          if (t === 1) { await ctx.say(L.edgeWhat); await ctx.wait(1.6); }
          else { await ctx.say(L.countWith); await net.countMarks(net.edgeMids); await ctx.wait(0.8); net.clearMarks(); }
          free(s);
        },
        onWrong: async () => { const s = net.sticks(); await ctx.say(L.edgesAgain); await ctx.wait(2.2); free(s); },
      });
    }
  }

  // A net of card that folds into a solid. Each face hangs from its parent face on a hinge (a group turned about
  // the shared edge). The base sits on the bench; faces fold up in two stages (sides, then the lid).
  function buildNet(kind, paper) {
    const TH = 0.03, CARD = '#f4e2b8', CARD_EDGE = '#d2b483', DASH = '#8f6b3a';
    const net = { root: new THREE.Group(), faces: [], k: 0, spin: false, marks: [] };
    const R = net.root;
    let base, kids, box = null, pyr = null;
    if (kind === 'pyramid') {
      const s = 1.0, H = 0.8, l = Math.hypot(s / 2, H), beta = Math.PI - Math.acos((s / 2) / l);
      pyr = { s, H };
      base = [s, s];
      kids = [0, 1, 2, 3].map(i => ({ len: s, dep: l, yaw: i * Math.PI / 2, off: s / 2, tri: true, beta }));
      net.topY = H + 0.01;
    } else {
      const [w, d, h] = kind === 'cube' ? [0.84, 0.84, 0.84] : [1.3, 0.76, 0.52];
      box = { w, d, h };
      base = [w, d];
      const q = Math.PI / 2;
      kids = [
        { len: w, dep: h, yaw: 0, off: d / 2, beta: q },
        { len: w, dep: h, yaw: Math.PI, off: d / 2, beta: q },
        { len: d, dep: h, yaw: -q, off: w / 2, beta: q },
        { len: d, dep: h, yaw: q, off: w / 2, beta: q, kids: [{ len: d, dep: w, yaw: 0, beta: q }] },
      ];
      net.topY = h;
    }
    // One face: a card slab and a wrapped slab (paper colour with spots), in the hinge's frame.
    const slab = (len, dep, tri, centred) => tri
      ? kit.T(kit.extrude([[-len / 2, 0], [len / 2, 0], [0, dep]], TH), { r: [Math.PI / 2, 0, 0], p: [0, TH / 2, 0] })
      : kit.box(len, TH, dep).translate(0, TH / 2, centred ? 0 : dep / 2);
    const inside = (u, v, len, dep, tri, centred) => tri ? v > 0.07 && v < dep * (1 - Math.abs(u) / (len / 2)) - 0.08 : true;
    const makeFace = (len, dep, tri, centred) => {
      const cb = new Bag(), wb = new Bag();
      // Cream card with a tan rim, so each face reads as its own piece, and a dashed fold line along its hinge.
      cb.add(slab(len, dep, tri, centred), CARD_EDGE);
      const inset = 0.035;
      if (tri) cb.add(kit.T(kit.extrude([[-len / 2 + 0.09, inset], [len / 2 - 0.09, inset], [0, dep - 0.1]], 0.006), { r: [Math.PI / 2, 0, 0], p: [0, TH + 0.003, 0] }), CARD);
      else cb.add(kit.box(len - inset * 2, 0.006, dep - inset * 2), CARD, { p: [0, TH + 0.003, centred ? 0 : dep / 2] });
      if (!centred) for (let x = -len / 2 + 0.05; x < len / 2 - 0.04; x += 0.09) cb.add(kit.box(0.05, 0.008, 0.016), DASH, { p: [x + 0.025, TH + 0.005, 0.014] });
      wb.add(tri ? slab(len - 0.05, dep - 0.04, tri, centred).translate(0, 0, 0.012) : kit.box(len - 0.03, TH, dep - 0.03).translate(0, TH / 2, centred ? 0 : dep / 2), paper[0]);
      const step = 0.2, nx = Math.max(2, Math.round(len / step)), nz = Math.max(2, Math.round(dep / step));
      for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) {
        const u = -len / 2 + (i + 0.5) * len / nx + (j % 2 ? 0.035 : -0.035), v = (j + 0.5) * dep / nz - (centred ? dep / 2 : 0);
        if (!inside(u, v, len, dep, tri, centred)) continue;
        wb.add(kit.cyl(0.04, 0.04, TH + 0.005, 12), (i + j) % 2 ? paper[1] : paper[2], { p: [u, TH / 2, v] });
      }
      const cz = centred ? 0 : tri ? dep / 3 : dep / 2;
      const card = cb.mesh(), wrap = wb.mesh();
      for (const m of [card, wrap]) { m.geometry.translate(0, 0, -cz); m.position.z = cz; }
      wrap.visible = false;
      return { card, wrap, cz, paper, done: false };
    };
    const b = makeFace(base[0], base[1], false, true);
    R.add(b.card, b.wrap);
    net.faces.push({ ...b, fold: null, beta: 0, stage: 0, frame: R });
    const addKids = (parent, list, parentDep, stage) => list.forEach(k => {
      const hinge = new THREE.Group(), fold = new THREE.Group();
      hinge.rotation.y = k.yaw;
      if (parentDep == null) hinge.position.set(Math.sin(k.yaw) * k.off, 0, Math.cos(k.yaw) * k.off); else hinge.position.set(0, 0, parentDep);
      hinge.add(fold); parent.add(hinge);
      const f = makeFace(k.len, k.dep, !!k.tri, false);
      fold.add(f.card, f.wrap);
      net.faces.push({ ...f, fold, beta: k.beta, stage, frame: fold });
      if (k.kids) addKids(fold, k.kids, k.dep, stage + 1);
    });
    addKids(R, kids, null, 1);
    // Where the flat net's middle is, so it can lie centred on the bench and slide to the middle as it folds.
    R.updateMatrixWorld(true);
    const bb = new THREE.Box3().setFromObject(R), mid = bb.getCenter(new THREE.Vector3());
    const place = () => { R.position.set(-mid.x * (1 - net.k), MAT_Y, 0.05 - mid.z * (1 - net.k)); };
    const ease = x => x * x * (3 - 2 * x);
    net.setFold = k => {
      net.k = k;
      for (const f of net.faces) if (f.fold) {
        const a = f.stage === 1 ? THREE.MathUtils.clamp(k / 0.62, 0, 1) : THREE.MathUtils.clamp((k - 0.45) / 0.55, 0, 1);
        f.fold.rotation.x = -f.beta * ease(a);
      }
      place();
    };
    net.setFold(0);
    net.foldTo = (to, sec = 1.6) => { const from = net.k; return ctx.tween(sec, e => net.setFold(from + (to - from) * e), 'inOut'); };
    // Open flat for counting (the bow hops off), and close again.
    net.open = async () => {
      net.spin = false;
      const r0 = ((R.rotation.y % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2), r1 = r0 > Math.PI ? Math.PI * 2 : 0;
      await ctx.tween(0.4, e => { R.rotation.y = r0 + (r1 - r0) * e; });
      R.rotation.y = 0; net.bow.visible = false;
      ctx.sfx('swish');
      await net.foldTo(0, 1.1);
    };
    net.close = async () => {
      ctx.sfx('swish');
      await net.foldTo(1, 1.1);
      net.bow.visible = true; net.spin = true;
    };
    ctx.every(dt => { if (net.spin && R.parent) R.rotation.y += dt * 0.5; for (const m of net.marks) { m.obj.position.copy(m.local).applyMatrix4(R.matrixWorld); m.obj.quaternion.copy(camera.quaternion); } });

    // The bow.
    const bw = new Bag(), bc = paper[1];
    for (const s of [-1, 1]) bw.add(kit.torus(0.075, 0.03, 6, 14), bc, { s: [1.3, 1, 0.8], r: [0, 0, s * 0.5], p: [s * 0.09, 0.06, 0] });
    for (const s of [-1, 1]) bw.add(kit.box(0.05, 0.015, 0.16), bc, { r: [0, s * 0.5, 0], p: [s * 0.05, 0.01, 0.07] });
    bw.add(kit.sph(0.04, 8, 6), bc, { p: [0, 0.05, 0] });
    net.bow = bw.mesh(); net.bow.scale.setScalar(1.35); net.bow.visible = false; R.add(net.bow);

    // Corners and edges of the finished solid, in the net's own frame.
    if (box) {
      const { w, d, h } = box;
      net.corners = [];
      for (const y of [h, 0]) for (const [x, z] of [[-w / 2, d / 2], [w / 2, d / 2], [w / 2, -d / 2], [-w / 2, -d / 2]]) net.corners.push(new THREE.Vector3(x, y, z));
      net.edgeMids = [];
      for (const y of [h, 0]) for (const [x, z] of [[0, d / 2], [w / 2, 0], [0, -d / 2], [-w / 2, 0]]) net.edgeMids.push(new THREE.Vector3(x, y, z));
      for (const [x, z] of [[-w / 2, d / 2], [w / 2, d / 2], [w / 2, -d / 2], [-w / 2, -d / 2]]) net.edgeMids.push(new THREE.Vector3(x, h / 2, z));
      net.box = box;
    } else {
      const { s, H } = pyr;
      net.corners = [new THREE.Vector3(0, H, 0), ...[[-s / 2, s / 2], [s / 2, s / 2], [s / 2, -s / 2], [-s / 2, -s / 2]].map(([x, z]) => new THREE.Vector3(x, 0, z))];
    }
    // Shiny gold dots on the corners (no numbers).
    net.dots = pts => pts.map(p => {
      const g = new THREE.Group(), m = new THREE.Mesh(kit.sph(0.045, 10, 8), kit.mat('#ffe27a', { glow: true })), gl = kit.glow('#ffd34d', 0.4, 0.9);
      g.add(m, gl); g.position.copy(p); R.add(g); ctx.popIn(g, 0.25); return g;
    });
    // Gold sticks along every edge of a box.
    net.sticks = () => {
      const { w, d, h } = net.box, bag = new Bag(), t = 0.035, col = '#ffd34d';
      for (const y of [h, 0]) { for (const z of [d / 2, -d / 2]) bag.add(kit.box(w, t, t), col, { p: [0, y, z] }); for (const x of [w / 2, -w / 2]) bag.add(kit.box(t, t, d), col, { p: [x, y, 0] }); }
      for (const x of [w / 2, -w / 2]) for (const z of [d / 2, -d / 2]) bag.add(kit.box(t, h, t), col, { p: [x, h / 2, z] });
      const m = bag.mesh({ glow: true }); R.add(m); ctx.sfx('sparkle'); return m;
    };
    // A soft glow over one face.
    net.glowFace = f => { const g = kit.glow('#fff3a0', 1.0, 0.9); g.position.copy(f.frame.localToWorld(new THREE.Vector3(0, TH + 0.08, f.cz))); root.add(g); ctx.sfx('sparkle'); return g; };
    // Numbers that appear one by one, counted aloud. Points are in the net's frame and follow it as it turns.
    net.countMarks = async pts => {
      for (let i = 0; i < pts.length; i++) {
        const l = kit.label(i + 1, { h: 0.26, color: C.night, bg: '#f3c24f', round: 1 });
        l.material.depthTest = false; l.renderOrder = 9; root.add(l);
        net.marks.push({ obj: l, local: pts[i].clone().multiplyScalar(1.08) });
        popLabel(l); ctx.sfx('count');
        await ctx.say(WORDS[i] + '.');
        await ctx.wait(ctx.auto ? 0.02 : 0.25);
      }
    };
    net.countFaces = async () => {
      // Count in a sweep from left to right, back to front, so no face is missed.
      const at = f => f.frame.localToWorld(new THREE.Vector3(0, TH + 0.1, f.cz));
      const order = [...net.faces].sort((a, b) => { const pa = at(a), pb = at(b); return Math.abs(pa.x - pb.x) > 0.15 ? pa.x - pb.x : pa.z - pb.z; });
      for (let i = 0; i < order.length; i++) {
        const f = order[i], p = at(f);
        const l = kit.label(i + 1, { h: 0.26, color: C.night, bg: '#f3c24f', round: 1 });
        l.material.depthTest = false; l.renderOrder = 9; l.position.copy(p); l.quaternion.copy(camera.quaternion); root.add(l);
        net.marks.push({ obj: l, local: R.worldToLocal(p.clone()) });
        popLabel(l); ctx.sfx('count');
        await ctx.say(WORDS[i] + '.');
        await ctx.wait(ctx.auto ? 0.02 : 0.25);
      }
    };
    net.clearMarks = () => { for (const m of net.marks) free(m.obj); net.marks = []; };
    return net;
  }

  /* ===== The room ===== */
  function buildRoom() {
    const W = new Bag(), G = new Bag();
    const wood = ['#8a5534', '#93603e', '#7e4b2e', '#9a6440'];
    // Floor boards, a rug.
    for (let i = 0, x = -9.5; x < 9.5; i++, x += 0.44) W.add(kit.box(0.43, 0.06, 12), wood[i % 4], { p: [x + 0.22, -0.03, 1.4] });
    W.add(kit.cyl(1.0, 1.0, 0.02, 40), '#9d2420', { s: [1.9, 1, 1.1], p: [2.6, 0.01, 2.6] });
    W.add(kit.cyl(0.86, 0.86, 0.02, 40), '#f3c24f', { s: [1.9, 1, 1.1], p: [2.6, 0.016, 2.6] });
    W.add(kit.cyl(0.8, 0.8, 0.02, 40), '#cf332b', { s: [1.9, 1, 1.1], p: [2.6, 0.022, 2.6] });
    // Back wall: green panelling below, warm boards above.
    const BZ = -4.4;
    W.add(kit.box(19, 1.25, 0.12), '#2c5a44', { p: [0, 0.62, BZ] });
    for (let x = -8.6; x < 8.8; x += 1.35) W.add(kit.rbox(1.1, 0.82, 0.06, 0.03), '#357052', { p: [x, 0.62, BZ + 0.08] });
    W.add(kit.box(19, 0.09, 0.2), '#fbf1dc', { p: [0, 1.27, BZ + 0.08] });
    W.add(kit.box(19, 0.14, 0.16), '#1f4433', { p: [0, 0.07, BZ + 0.08] });
    for (let i = 0, x = -9.5; x < 9.5; i++, x += 0.5) W.add(kit.box(0.49, 4.6, 0.1), ['#a5683f', '#9a5f39', '#ae7246'][i % 3], { p: [x + 0.25, 3.6, BZ] });
    // Side walls and the ceiling with beams.
    for (const s of [-1, 1]) {
      for (let i = 0, z = -4.4; z < 7; i++, z += 0.5) W.add(kit.box(0.1, 5.9, 0.49), ['#9a5f39', '#a5683f'][i % 2], { p: [s * 7.6, 2.95, z + 0.25] });
      W.add(kit.box(0.4, 5.9, 0.4), '#5e3a24', { p: [s * 7.2, 2.95, BZ + 0.25] });
    }
    W.add(kit.box(19, 0.1, 12), '#5a3722', { p: [0, 5.95, 1.4] });
    for (const z of [-3.7, -1.2, 1.3, 3.8]) W.add(kit.box(19, 0.4, 0.42), '#5e3a24', { p: [0, 5.7, z] });

    // The window: blue night, a moon, snowy hills and pines, frost in the corners, red curtains.
    const WX = -0.5, WY = 2.8, WW = 3.0, WH = 1.7, WZ = BZ + 0.08;
    G.add(kit.box(WW, WH, 0.02), '#1c3a7e', { p: [WX, WY, WZ] });
    G.add(kit.box(WW, WH * 0.45, 0.02), '#2f58a8', { p: [WX, WY - WH * 0.275, WZ + 0.004] });
    const hill = [[-WW / 2, -WH / 2]];
    for (let i = 0; i <= 16; i++) { const x = -WW / 2 + WW * i / 16; hill.push([x, -WH / 2 + 0.42 + Math.sin(i * 0.7 + 0.5) * 0.12 + Math.sin(i * 1.9) * 0.05]); }
    hill.push([WW / 2, -WH / 2]);
    G.add(kit.extrude(hill, 0.01), '#dfe9fb', { p: [WX, WY, WZ + 0.015] });
    for (const [x, h] of [[-1.05, 0.42], [-0.8, 0.3], [0.55, 0.5], [0.85, 0.34], [1.15, 0.4]]) G.add(kit.extrude([[-h * 0.32, 0], [h * 0.32, 0], [0, h]], 0.01), '#173064', { p: [WX + x, WY - WH / 2 + 0.36, WZ + 0.02] });
    G.add(kit.cyl(0.2, 0.2, 0.01, 24), '#fff6d8', { r: [Math.PI / 2, 0, 0], p: [WX + 0.9, WY + 0.5, WZ + 0.02] });
    const SR = kit.rng(4);
    for (let i = 0; i < 26; i++) { const sx = (SR() - 0.5) * (WW - 0.2), sy = 0.0 + SR() * (WH / 2 - 0.1); G.add(kit.box(0.035, 0.035, 0.01), '#ffffff', { r: [0, 0, 0.78], p: [WX + sx, WY + sy, WZ + 0.02] }); }
    for (const [sx, sy] of [[-1, 1], [1, 1], [-1, -1], [1, -1]]) for (let k = 0; k < 4; k++) G.add(kit.sph(0.2 - k * 0.03, 10, 6), k % 2 ? '#c9dcff' : '#e8f1ff', { s: [1.4 - k * 0.2, 1, 0.08], p: [WX + sx * (WW / 2 - 0.08 - k * 0.12), WY + sy * (WH / 2 - 0.06 - (3 - k) * 0.03), WZ + 0.03] });
    // Frame, bars and sill.
    for (const s of [-1, 1]) { W.add(kit.box(0.14, WH + 0.28, 0.16), '#fbf1dc', { p: [WX + s * (WW / 2 + 0.07), WY, WZ + 0.06] }); W.add(kit.box(WW + 0.28, 0.14, 0.16), '#fbf1dc', { p: [WX, WY + s * (WH / 2 + 0.07), WZ + 0.06] }); }
    W.add(kit.box(0.07, WH, 0.08), '#fbf1dc', { p: [WX, WY, WZ + 0.05] });
    W.add(kit.box(WW, 0.07, 0.08), '#fbf1dc', { p: [WX, WY + 0.1, WZ + 0.05] });
    W.add(kit.box(WW + 0.6, 0.1, 0.42), '#e9dcc0', { p: [WX, WY - WH / 2 - 0.16, WZ + 0.2] });
    // Curtains, gathered and tied back.
    for (const s of [-1, 1]) {
      for (let k = 0; k < 5; k++) W.add(kit.cyl(0.09, 0.14 + k * 0.012, 2.6, 8), k % 2 ? '#a3241f' : '#b92b25', { p: [WX + s * (WW / 2 + 0.25 + k * 0.13), WY - 0.05, WZ + 0.2] });
      W.add(kit.torus(0.2, 0.04, 6, 14), '#f3c24f', { s: [2.2, 1, 1], r: [Math.PI / 2, 0, 0], p: [WX + s * (WW / 2 + 0.5), WY - 0.45, WZ + 0.22] });
    }
    W.add(kit.cyl(0.04, 0.04, WW + 1.9, 8), '#c9952a', { r: [0, 0, Math.PI / 2], p: [WX, WY + WH / 2 + 0.3, WZ + 0.22] });
    for (const s of [-1, 1]) W.add(kit.sph(0.08, 10, 8), '#f3c24f', { p: [WX + s * (WW / 2 + 0.95), WY + WH / 2 + 0.3, WZ + 0.22] });
    // A sign over the toy shelves.
    W.add(kit.rbox(2.5, 0.52, 0.08, 0.06), '#633f2a', { p: [3.3, 4.45, BZ + 0.12] });
    const sign = kit.label('Elf Workshop', { h: 0.36, color: '#f3c24f', weight: 800 }); sign.position.set(3.3, 4.46, BZ + 0.18); root.add(sign);

    // The fireplace (left), with stockings and a garland.
    const FX = -4.6;
    W.add(kit.box(2.3, 2.0, 0.6), '#a8553f', { p: [FX, 1.0, BZ + 0.3] });
    for (let r = 0; r < 9; r++) for (let c = 0; c < 6; c++) W.add(kit.box(0.36, 0.17, 0.02), (r + c) % 3 ? '#b4604a' : '#97493a', { p: [FX - 0.95 + c * 0.38 + (r % 2) * 0.19, 0.12 + r * 0.22, BZ + 0.61] });
    W.add(kit.box(1.3, 1.05, 0.05), '#2a1510', { p: [FX, 0.6, BZ + 0.6] });
    W.add(kit.box(2.7, 0.16, 0.8), '#633f2a', { p: [FX, 2.08, BZ + 0.4] });
    for (let i = 0; i < 3; i++) W.add(kit.cyl(0.07, 0.07, 0.55, 8), '#6a4734', { r: [0, 0, Math.PI / 2], p: [FX - 0.2 + i * 0.2, 0.2 + (i % 2) * 0.1, BZ + 0.5] });
    // Flames: tongues of layered cones (red-orange outside, yellow, then a white-hot core), each flickering on its own.
    const flames = [];
    for (const [x, r, h, z] of [[-0.36, 0.11, 0.42, 0], [-0.16, 0.14, 0.58, 0.03], [0.04, 0.17, 0.74, 0.05], [0.24, 0.13, 0.55, 0.03], [0.42, 0.1, 0.38, 0]]) {
      const FL = new Bag();
      FL.add(kit.cone(r, h, 9), '#e8501e', { p: [0, h / 2, 0] });
      FL.add(kit.cone(r * 0.72, h * 0.74, 9), '#ff9a2c', { p: [0, h * 0.37, r * 0.3] });
      FL.add(kit.cone(r * 0.48, h * 0.5, 9), '#ffd34a', { p: [0, h * 0.25, r * 0.55] });
      FL.add(kit.cone(r * 0.24, h * 0.28, 8), '#fff1c4', { p: [0, h * 0.14, r * 0.75] });
      const m = FL.mesh({ glow: true }); m.position.set(FX + x, 0.26, BZ + 0.5 + z); m.userData.ph = x * 9; root.add(m); flames.push(m);
    }
    G.add(kit.box(0.9, 0.05, 0.2), '#ff6a2a', { p: [FX, 0.27, BZ + 0.5] });
    const fire = kit.glow('#ff9a3c', 2.2, 0.85); fire.position.set(FX, 0.6, BZ + 0.9); root.add(fire);
    const scols = [['#cf332b', '#fbf1dc'], ['#1f7d50', '#fbf1dc'], ['#3b74d1', '#fbf1dc']];
    for (let i = 0; i < 3; i++) {
      const x = FX - 0.75 + i * 0.75, [c0, c1] = scols[i];
      W.add(kit.box(0.24, 0.42, 0.1), c0, { p: [x, 1.72, BZ + 0.84] });
      W.add(kit.rbox(0.36, 0.16, 0.1, 0.05), c0, { p: [x + 0.07, 1.52, BZ + 0.84] });
      W.add(kit.box(0.3, 0.12, 0.12), c1, { p: [x, 1.95, BZ + 0.84] });
    }
    const gar = []; for (let i = 0; i <= 10; i++) gar.push([FX - 1.3 + i * 0.26, 2.0 - Math.sin(i / 10 * Math.PI) * 0.0 - (i % 5 === 0 ? 0 : Math.sin((i % 5) / 5 * Math.PI) * 0.12), BZ + 0.82]);
    W.add(kit.tube(gar, 0.07, 40, 6), '#1d5a49');
    for (let i = 1; i < 10; i += 2) W.add(kit.sph(0.045, 8, 6), '#cf332b', { p: [gar[i][0], gar[i][1] - 0.04, gar[i][2] + 0.06] });
    for (const x of [-0.9, 0.9]) { W.add(kit.cyl(0.05, 0.05, 0.28, 10), '#fbf1dc', { p: [FX + x, 2.3, BZ + 0.4] }); G.add(kit.sph(0.035, 8, 6), '#ffd98a', { s: [0.8, 1.6, 0.8], p: [FX + x, 2.5, BZ + 0.4] }); const cg = kit.glow('#ffd98a', 0.6, 0.8); cg.position.set(FX + x, 2.5, BZ + 0.45); root.add(cg); }
    W.add(kit.rbox(0.4, 0.5, 0.2, 0.08), '#633f2a', { p: [FX, 2.41, BZ + 0.35] });
    W.add(kit.cyl(0.15, 0.15, 0.03, 18), '#fbf1dc', { r: [Math.PI / 2, 0, 0], p: [FX, 2.45, BZ + 0.46] });

    // A Christmas tree in the far corner.
    const tree = kit.bigTree(3.4); tree.position.set(-6.4, 0, -3.2); root.add(tree);
    ctx.every((dt, t) => { tree.userData.twinkle(t); fire.material.opacity = 0.75 + Math.sin(t * 9) * 0.08 + Math.sin(t * 23) * 0.05; for (const m of flames) { const q = m.userData.ph; m.scale.set(1 + Math.sin(t * 7 + q) * 0.07, 1 + Math.sin(t * 11 + q) * 0.14 + Math.sin(t * 19 + q * 2) * 0.07, 1); m.rotation.z = Math.sin(t * 5 + q) * 0.08; } });

    // Shelves of toys (right).
    const SX = 4.6;
    for (const y of [1.7, 2.6, 3.5]) {
      W.add(kit.box(3.2, 0.08, 0.5), '#c08a5a', { p: [SX, y, BZ + 0.3] });
      for (const s of [-1, 1]) W.add(kit.box(0.06, 0.24, 0.4), '#633f2a', { p: [SX + s * 1.3, y - 0.14, BZ + 0.26] });
    }
    const R = kit.rng(9), toyCols = ['#cf332b', '#3b74d1', '#f3c24f', '#1f7d50', '#7b5cd6', '#f6a6b6', '#2a9d9a'];
    const toy = (x, y, kind, c) => {
      const z = BZ + 0.3, c2 = toyCols[(toyCols.indexOf(c) + 3) % toyCols.length];
      if (kind === 0) { const s = 0.24 + R() * 0.12; W.add(kit.rbox(s, s, s, 0.02), c, { p: [x, y + s / 2, z] }); W.add(kit.box(s * 0.2, s * 1.02, s * 1.02), c2, { p: [x, y + s / 2, z] }); }
      else if (kind === 1) {                                       // a teddy bear
        W.add(kit.sph(0.15, 12, 10), '#a8743f', { s: [1, 1.1, 0.9], p: [x, y + 0.15, z] }); W.add(kit.sph(0.11, 12, 10), '#a8743f', { p: [x, y + 0.36, z] });
        for (const s of [-1, 1]) W.add(kit.sph(0.045, 8, 6), '#8a5a2c', { p: [x + s * 0.08, y + 0.45, z] });
        W.add(kit.sph(0.04, 8, 6), '#e8cfa2', { p: [x, y + 0.34, z + 0.1] });
      } else if (kind === 2) {                                     // a toy soldier
        W.add(kit.cyl(0.07, 0.07, 0.22, 10), '#cf332b', { p: [x, y + 0.2, z] }); W.add(kit.cyl(0.06, 0.06, 0.1, 10), '#262831', { p: [x, y + 0.05, z] });
        W.add(kit.sph(0.06, 8, 6), '#f7cfb4', { p: [x, y + 0.36, z] }); W.add(kit.cyl(0.06, 0.06, 0.14, 10), '#262831', { p: [x, y + 0.47, z] });
      } else if (kind === 3) {                                     // a little train engine
        W.add(kit.box(0.34, 0.14, 0.16), c, { p: [x, y + 0.11, z] }); W.add(kit.box(0.14, 0.14, 0.16), c2, { p: [x - 0.1, y + 0.25, z] });
        W.add(kit.cyl(0.04, 0.04, 0.1, 8), '#262831', { p: [x + 0.1, y + 0.23, z] });
        for (const s of [-1, 1]) W.add(kit.cyl(0.05, 0.05, 0.2, 10), '#262831', { r: [Math.PI / 2, 0, 0], p: [x + s * 0.1, y + 0.05, z] });
      } else {                                                     // a spinning top
        W.add(kit.cone(0.13, 0.16, 12), c, { r: [Math.PI, 0, 0], p: [x, y + 0.1, z] }); W.add(kit.cone(0.13, 0.1, 12), c2, { p: [x, y + 0.23, z] });
        W.add(kit.cyl(0.015, 0.015, 0.1, 6), '#633f2a', { p: [x, y + 0.32, z] });
      }
    };
    [1.74, 2.64, 3.54].forEach((y, r) => { let x = SX - 1.35; while (x < SX + 1.2) { const k = Math.floor(R() * 5); toy(x + 0.15, y, k, toyCols[Math.floor(R() * toyCols.length)]); x += 0.38 + R() * 0.12; } });
    // A pile of finished presents on the floor by the shelves.
    for (const [x, z, s, i] of [[5.6, -2.2, 0.5, 0], [6.2, -1.6, 0.4, 2], [5.3, -1.5, 0.36, 4], [5.9, -2.1, 0.3, 1]]) {
      const [c0, c1] = kit.PRESENT_COLOURS[i];
      const y0 = x === 5.9 ? 0.5 : 0;
      W.add(kit.rbox(s, s, s, 0.02), c0, { r: [0, x, 0], p: [x, y0 + s / 2, z] }); W.add(kit.box(s * 0.18, s * 1.02, s * 1.02), c1, { r: [0, x, 0], p: [x, y0 + s / 2, z] });
    }
    // A little painting table for the elf at the back.
    const PT = [-3.35, -2.75];
    W.add(kit.box(1.0, 0.07, 0.65), '#c08a5a', { p: [PT[0], 0.62, PT[1]] });
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) W.add(kit.box(0.07, 0.6, 0.07), '#633f2a', { p: [PT[0] + sx * 0.44, 0.3, PT[1] + sz * 0.26] });
    for (const [x, c] of [[-0.35, '#cf332b'], [-0.15, '#3b74d1'], [0.32, '#f3c24f']]) { W.add(kit.cyl(0.07, 0.07, 0.12, 10), '#e9e4da', { p: [PT[0] + x, 0.72, PT[1] + 0.1] }); W.add(kit.cyl(0.06, 0.06, 0.01, 10), c, { p: [PT[0] + x, 0.785, PT[1] + 0.1] }); }
    W.add(kit.rbox(0.3, 0.2, 0.2, 0.03), '#f6a6b6', { p: [PT[0] + 0.1, 0.76, PT[1] - 0.12] });

    // The workbench with its conveyor belt.
    const BW = 5.5, BD = 2.7;
    W.add(kit.box(BW, 0.12, BD), '#c08a5a', { p: [0, 0.8, 0] });
    W.add(kit.box(BW + 0.04, 0.24, 0.06), '#cf332b', { p: [0, 0.64, BD / 2 + 0.01] });
    W.add(kit.box(BW + 0.04, 0.04, 0.07), '#f3c24f', { p: [0, 0.56, BD / 2 + 0.02] });
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) W.add(kit.box(0.16, 0.76, 0.16), '#633f2a', { p: [sx * (BW / 2 - 0.15), 0.38, sz * (BD / 2 - 0.15)] });
    W.add(kit.box(BW - 0.4, 0.06, BD - 0.4), '#93603e', { p: [0, 0.22, 0] });
    W.add(kit.box(BW - 0.5, 0.03, 1.12), '#3d3a44', { p: [0, 0.875, 0] });
    for (const s of [-1, 1]) W.add(kit.cyl(0.08, 0.08, 1.18, 14), '#8d94a8', { r: [Math.PI / 2, 0, 0], p: [s * (BW / 2 - 0.25), 0.86, 0] });
    const room = W.mesh(); room.receiveShadow = true; root.add(room);
    root.add(G.mesh({ glow: true }));

    // Belt slats: one instanced mesh that slides along as presents ride in.
    const N = 26, SP = (BW - 0.6) / N, slat = new THREE.InstancedMesh(kit.box(0.05, 0.014, 1.1), kit.mat('#5f5a6b'), N), o = new THREE.Object3D();
    slat.receiveShadow = true; root.add(slat);
    const move = d => { for (let i = 0; i < N; i++) { const x = -(BW - 0.6) / 2 + (((i * SP + d) % (N * SP)) + N * SP) % (N * SP); o.position.set(x, 0.897, 0); o.updateMatrix(); slat.setMatrixAt(i, o.matrix); } slat.instanceMatrix.needsUpdate = true; };
    move(0);

    // Hanging lanterns and fairy lights. The one nearest the camera hides while we look down at the mat.
    let frontLamp = null;
    for (const [x, z] of [[-3.6, -1.2], [3.6, -1.2], [0, 1.3]]) {
      const lb = new Bag(), y = 3.75;
      lb.add(kit.cyl(0.01, 0.01, 5.5 - y, 4), '#262831', { p: [x, (5.5 + y) / 2 + 0.2, z] });
      lb.add(kit.cone(0.22, 0.18, 4), '#7a5a2a', { r: [0, Math.PI / 4, 0], p: [x, y + 0.29, z] });
      lb.add(kit.box(0.3, 0.04, 0.3), '#7a5a2a', { p: [x, y - 0.2, z] });
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) lb.add(kit.box(0.03, 0.4, 0.03), '#7a5a2a', { p: [x + sx * 0.14, y, z + sz * 0.14] });
      const lg = new THREE.Group(); root.add(lg); if (z > 0) frontLamp = lg;
      lg.add(lb.mesh({ cast: false }));
      const pane = new THREE.Mesh(kit.box(0.24, 0.36, 0.24), kit.mat('#ffe6a8', { glow: true })); pane.position.set(x, y, z); lg.add(pane);
      const g1 = kit.glow('#ffd98a', 2.4, 0.75); g1.position.set(x, y, z); lg.add(g1);
    }
    root.add(kit.stringLights([-7.2, 5.4, -3.45], [7.2, 5.4, -3.45], 26, 0.45, 0.07));
    root.add(kit.stringLights([-7.2, 5.4, -0.95], [7.2, 5.4, -0.95], 26, 0.35, 0.07));
    // A warm light from the lanterns so the bench glows.
    const warm = new THREE.PointLight('#ffc477', 9, 14, 1.4); warm.position.set(0, 3.4, 1.6); root.add(warm);

    // The sack for the sorted presents.
    const sack = kit.sack({ s: 0.95, color: '#b8322b' }); sack.position.copy(SACK); sack.rotation.y = -0.4; root.add(sack);
    return { move, sack, frontLamp };
  }

  /* ===== The paper chain over the window ===== */
  function buildChain() {
    const COL = { red: '#d93a30', green: '#249a52' }, pattern = [];
    const n = 10, given = 7, x0 = -4.3, SPC = 0.56;
    for (let i = 0; i < n; i++) pattern.push(i % 2 ? 'green' : 'red');
    const posAt = i => { const k = i / (n - 1); return new THREE.Vector3(x0 + i * SPC, 3.35 - Math.sin(k * Math.PI) * 0.45, -3.7); };
    const geoFor = () => {
      const g = new THREE.TorusGeometry(0.2, 0.062, 8, 32); g.scale(1.5, 1, 0.45);
      return g;
    };
    const link = (color, i) => {
      const m = new THREE.Mesh(geoFor(), kit.mat(COL[color]));
      const a = Math.atan2(posAt(i + 1).y - posAt(i - 1).y, SPC * 2);
      m.rotation.set(i % 2 ? 0.42 : -0.42, i % 2 ? 0.25 : -0.25, a);
      m.rotation.order = 'ZXY';
      m.castShadow = true;
      return m;
    };
    const links = [];
    for (let i = 0; i < given; i++) { const m = link(pattern[i], i); m.position.copy(posAt(i)); root.add(m); links.push(m); }
    // Hooks at both ends with little bows.
    const hb = new Bag();
    for (const i of [-1, n]) {
      const p = posAt(i).add(new THREE.Vector3(i < 0 ? 0.12 : -0.12, 0.05, 0));
      hb.add(kit.cyl(0.03, 0.03, 0.12, 8), '#c9952a', { r: [Math.PI / 2, 0, 0], p: [p.x, p.y, p.z - 0.1] });
      for (const s of [-1, 1]) hb.add(kit.sph(0.1, 8, 6), '#cf332b', { s: [1.2, 0.7, 0.5], r: [0, 0, s * 0.4], p: [p.x + s * 0.1, p.y + 0.05, p.z + 0.02] });
      hb.add(kit.sph(0.05, 8, 6), '#cf332b', { p: [p.x, p.y + 0.04, p.z + 0.05] });
    }
    root.add(hb.mesh());
    const slots = pattern.map((color, i) => ({ i, color, pos: posAt(i) }));
    return { slots, links, given, link, n };
  }

  /* ===== The elves at the back keep working ===== */
  function workers() {
    const parcel = kit.present({ w: 0.3, h: 0.24, d: 0.3, i: 5 });
    (async () => {
      for (;;) {
        elf2.carry(parcel); elf2.setPose('carry');
        await elf2.walkTo(5.4, -1.7, { speed: 0.8 });
        elf2.drop(parcel, root); parcel.position.set(5.0, 0, -1.45); parcel.rotation.set(0, 0.3, 0);
        elf2.setPose('clap'); await ctx.wait(1.4);
        elf2.setPose('stand'); await ctx.wait(0.4);
        await elf2.walkTo(4.4, -3.2, { speed: 0.8, face: 3.14 });
        elf2.setPose('point'); await ctx.wait(1.6);
        parcel.parent?.remove(parcel); parcel.scale.setScalar(1);
      }
    })();
    (async () => {
      const poses = ['think', 'point', 'laugh', 'point', 'clap'];
      for (let i = 0; ; i++) { elf3.setPose(poses[i % poses.length]); await ctx.wait(2.2 + (i % 3) * 0.6); }
    })();
  }
}
