// Load the sleigh with Father Christmas and the elves.
// Maths: place value. A two-digit number is tens and ones: sacks of ten presents and single presents.
// A long loading sledge stands in front of the sleigh: a row of places for sacks (each sack says 10) and a ten-frame
// crate for single presents. BUILD rounds: Finn packs the number on the delivery list, then Father Christmas checks
// it by counting in tens and ones. READ rounds: the elves pack, Finn says how many. Level 3 adds "ten more" and
// "ten fewer". A wrong load is never wrong: Father Christmas says what it makes, and Finn changes it.
// Zeb's turn: feed the reindeer carrots (the voice counts along).
// Test switches: ?play=load&level=2&auto (or auto=wrong) &fast=4 &seed=3 &debugstart=2 (start at that round, 0-based)
// &debugbundle (tests pack one ten as singles) &debugzeb (go straight to Zeb's carrots) &debughold=20 (a wrong answer's picture stays up 20 s longer).
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

export const meta = {
  id: 'load',
  title: 'Load the sleigh',
  blurb: 'Pack the presents for each town: sacks of ten and single presents.',
  patch: 'Sleigh Loader',
  favs: ['Packing sacks of ten', 'Checking the list', "Zeb's carrots"],
  talk: 'What is the quickest way to count 60 presents?',
};

const TOWNS = ['Snowy Hollow', 'Pine Bottom', 'Frosty Bridge', 'Little Twinkle', "Robin's Wood", 'Mitten-on-Sea', 'Holly End', 'Starfield'];
const WORDS = ['One', 'Two', 'Three', 'Four', 'Five'];
const FACT = { text: "A reindeer's eyes are gold in summer. In the dark winter they turn deep blue, to help it see.", source: 'https://en.wikipedia.org/wiki/Reindeer' };

/* ---------------- Words ---------------- */

const nb = t => t.replace(/-/g, '\u2011');      // a non-breaking hyphen for names on screen
const plural = (n, one, many) => `${n} ${n === 1 ? one : many}`;
// "3 tens and 4 ones make 34."
function parts(v) {
  const t = Math.floor(v / 10), o = v % 10;
  if (!t) return `${plural(o, 'one makes', 'ones make')} ${v}.`;
  if (!o) return `${plural(t, 'ten makes', 'tens make')} ${v}.`;
  return `${plural(t, 'ten', 'tens')} and ${plural(o, 'one', 'ones')} make ${v}.`;
}
// "25 would be 2 sacks and 5 presents."
function wouldBe(v) {
  const t = Math.floor(v / 10), o = v % 10;
  if (!t) return `${v} would be ${plural(o, 'present', 'presents')}.`;
  if (!o) return `${v} would be ${plural(t, 'sack', 'sacks')}.`;
  return `${v} would be ${plural(t, 'sack', 'sacks')} and ${plural(o, 'present', 'presents')}.`;
}

// Every sentence this game can say, for recording the voice.
export function lines() {
  const out = new Set([
    'Tonight the sleigh goes out!', 'Help me pack the presents for every town.',
    'A sack holds 10 presents.', 'Single presents go in the crate.',
    'Ten presents fill a sack!', 'The deck is empty.', 'Load some presents first.', 'There is no room for more sacks.', 'The deck is full.',
    'The first digit tells you the sacks of ten.', 'The second digit tells you the single presents.', 'Here is what the list needs.',
    'Let me check.', 'Change the load, then press Ready.', 'Just right!',
    'How many presents is that?', 'Count the sacks in tens first.', 'Count with me.',
    'Here comes 10 more.', 'One sack of 10 goes back.', 'How many now?', 'A sack is 10 presents.',
    "Zeb's turn!", 'Yum!', ...WORDS.map(w => w + '.'),
    'The sleigh is full!', 'Every town will get its presents.',
    FACT.text,
  ]);
  for (const t of TOWNS) { out.add(`Next stop, ${t}!`); out.add(`The elves are packing for ${t}.`); out.add(`All aboard for ${t}!`); }
  for (let n = 1; n <= 99; n++) {
    out.add(`Load ${n} presents.`); out.add(parts(n)); out.add(`The list says ${n}.`); out.add(wouldBe(n)); out.add(`${n} presents.`);
  }
  for (let k = 2; k <= 5; k++) { out.add(`Zeb, give the reindeer ${k} carrots!`); out.add(`${k} carrots.`); }
  return [...out];
}

/* ---------------- Little pictures for the buttons ---------------- */

const svg = (b, style = '') => `<svg viewBox="0 0 64 64" xmlns="http://www.w3.org/2000/svg" aria-hidden="true" style="${style}">${b}</svg>`;
const SACK_ICON = svg(`<path d="M21 21C12 30 10 44 13 51c2 6 9 8 19 8s17-2 19-8c3-7 1-21-8-30z" fill="#c8352d"/><path d="M21 21c-2-5 0-10 4-12 3 3 11 3 14 0 4 2 6 7 4 12z" fill="#a52621"/><rect x="19" y="18" width="26" height="6" rx="3" fill="#f3c24f"/><circle cx="32" cy="41" r="11.5" fill="#fbf1dc"/><text x="32" y="46" font-size="13" font-weight="800" text-anchor="middle" fill="#14254a" font-family="Lexend, system-ui, sans-serif">10</text>`);
const PRESENT_ICON = svg(`<rect x="12" y="26" width="40" height="30" rx="4" fill="#1f7d50"/><rect x="9" y="20" width="46" height="10" rx="3" fill="#2a9a63"/><rect x="28" y="20" width="8" height="36" fill="#f3c24f"/><path d="M32 20c-6-10-16-10-15-3 1 5 9 4 15 3zM32 20c6-10 16-10 15-3-1 5-9 4-15 3z" fill="#f3c24f" stroke="#c9952a" stroke-width="1.5"/>`);
const CARROT_ICON = svg(`<path d="M8 58C18 48 32 33 39 26c5-5 12-3 12 3 0 4-4 7-8 10C34 46 20 54 8 58z" fill="#f08a3c"/><path d="M23 45l5 3M30 38l5 3M37 32l4 2" stroke="#c4621f" stroke-width="2.6" stroke-linecap="round"/><path d="M45 24c-1-9 3-16 10-19-1 7-3 14-8 20zM49 28c6-5 11-6 15-4-4 4-9 6-14 5zM46 25c-3-6-2-12 1-16 2 5 2 11 0 16z" fill="#3f9a4e"/>`, 'width:6rem;height:6rem');

const LIST_CSS = `
.ld-list{display:flex;align-items:center;gap:.9rem;background:linear-gradient(170deg,#fdf6e2,#f0dfb5);border-radius:.7rem;padding:.45rem 1.3rem .45rem .8rem;
  box-shadow:0 .5rem 1.4rem rgba(8,18,50,.35),inset 0 0 0 .16rem #e2c98c;transform:rotate(-1.5deg);font-family:Lexend,system-ui,sans-serif;color:#4a2e1e;pointer-events:none}
.ld-list.pop{animation:ldpop .45s cubic-bezier(.2,1.4,.4,1)}
@keyframes ldpop{0%{transform:rotate(-1.5deg) scale(.6);opacity:0}100%{transform:rotate(-1.5deg) scale(1);opacity:1}}
.ld-list .ic{width:2.8rem;height:2.8rem;flex:none}
.ld-list .tx{display:flex;flex-direction:column;line-height:1.05}
.ld-list .hd{font-family:'Instrument Serif',Georgia,serif;font-style:italic;font-size:1.25rem;color:#9d2420}
.ld-list .town{font-size:1.6rem;font-weight:700;white-space:nowrap}
.ld-list .num{display:flex;gap:.15rem;font-size:3.4rem;font-weight:700;line-height:1;color:#14254a;min-width:3.6rem;justify-content:center;
  border-left:.14rem dashed #d4b87a;padding-left:1rem}
.ld-list .num span{display:flex;flex-direction:column;align-items:center;transition:color .3s}
.ld-list .num small{font-size:.85rem;font-weight:600;height:0;overflow:hidden;opacity:0;transition:opacity .3s}
.ld-list.hint .num .t{color:#cf332b}.ld-list.hint .num .o{color:#1f7d50}
.ld-list.hint .num small{height:1.1rem;opacity:1}
.ld-list .num .q{color:#9d2420}`;
const SCROLL_ICON = svg(`<rect x="14" y="10" width="36" height="44" rx="3" fill="#fbf1dc" stroke="#c9952a" stroke-width="2.5"/><path d="M20 20h24M20 28h24M20 36h16" stroke="#b0503a" stroke-width="3" stroke-linecap="round"/><circle cx="44" cy="46" r="7" fill="#cf332b"/>`);

/* ---------------- The game ---------------- */

export async function play(ctx) {
  const { kit, root, ui, rand } = ctx;
  const { C } = kit;
  const V = (x, y, z) => new THREE.Vector3(x, y, z);
  const quick = s => (ctx.auto ? s * 0.4 : s);
  // Tests tap for the child through this, so &autostop=N can hand over half-way through a round.
  const HOLD = +ctx.params.get('debughold') || 0;        // tests: keep a wrong answer's picture up this many seconds longer
  const takeAuto = () => (ctx.ui.ui && ctx.ui.ui.takeAuto ? ctx.ui.ui.takeAuto() : !!ctx.auto);

  ctx.mood('bluehour');
  ctx.shadows(0, -1, 13);
  // The main view. A tall screen keeps the same width, so it looks down more steeply and puts the deck lower.
  const portrait = () => innerHeight > innerWidth * 1.05;
  // A game started on a tall screen packs the deck in two rows (sacks behind, the crate in front), so it can be
  // seen from closer and fill the width.
  const TALL = portrait();
  const VIEW_L = { pos: [-0.1, 2.9, 10.2], target: [-0.1, 1.67, -2.6], fov: 37 };
  const VIEW_P = TALL ? { pos: [0, 4.3, 5.6], target: [0, 2.55, -3.5], fov: 37 } : { pos: [-0.1, 4.6, 10.0], target: [-0.1, 4.2, -4.0], fov: 35.5 };
  const mainView = () => (portrait() ? VIEW_P : VIEW_L);
  let onMain = true, wasPortrait = portrait();
  ctx.view(mainView().pos, mainView().target, mainView().fov);
  ctx.every(() => { const p = portrait(); if (p !== wasPortrait) { wasPortrait = p; if (onMain) { const v = mainView(); ctx.view(v.pos, v.target, v.fov); } } });

  /* ----- The place ----- */
  root.add(kit.snowGround({ flatR: 16 }), kit.mountains({ r: 170, h: 30, seed: 5 }));
  const Rr = kit.rng(21), trees = [];
  for (let i = 0; i < 46; i++) { const a = -1.5 + Rr() * 3, d = 13 + Rr() * 30; const x = Math.sin(a) * d, z = -Math.cos(a) * d - 1; if (Math.abs(x) < 7 && z > -12) continue; trees.push({ x, z, h: 2.6 + Rr() * 3.4, rot: Rr() * 6 }); }
  for (const [x, z, h] of [[-9.5, 2.5, 3.2], [-10.8, -1.5, 4.1], [10.2, 1.8, 3.6], [11.5, -2.8, 4.4], [-12.5, 4, 3]]) trees.push({ x, z, h, rot: x });
  root.add(kit.forest(trees));
  const shed = kit.cabin({ sign: 'Sleigh Shed', w: 7, color: C.plank }); shed.position.set(-9.8, 0, -11.5); shed.rotation.y = 0.42; root.add(shed); ctx.smoke(shed, shed.userData.chimney);
  const stable = kit.stable(); stable.position.set(9.4, 0, -10.6); stable.rotation.y = -0.38; root.add(stable);
  const lamps = [[-3.6, -2.2], [6.9, -0.4]].map(([x, z]) => { const l = kit.lamp(); l.position.set(x, 0, z); root.add(l); return l; });
  root.add(kit.stringLights([-3.6, 2.75, -2.2], [-5.6, 3.1, -6.9], 10, 0.35));
  for (const [x, z, s] of [[-7.6, 1.2, 1], [7.8, 0.6, 0.8]]) { const m = kit.snowMound(1.1 * s, 0.4 * s); m.position.set(x, 0, z); root.add(m); }

  /* ----- The sleigh and its reindeer ----- */
  const SX = -0.6, SZ = -3.7;
  const sleigh = kit.sleigh(); sleigh.position.set(SX, 0, SZ); root.add(sleigh);
  const deer = [SZ + 0.55, SZ - 0.55].map((z, i) => ctx.reindeer({ at: [SX + 3.55, z], face: Math.PI / 2, harness: true, mode: 'idle' }));
  {
    const traces = new kit.Bag();
    for (const s of [-1, 1]) for (const dz of [-0.12, 0.12]) traces.add(kit.tube([[SX + 2.25, 0.72, SZ + s * 0.25], [SX + 2.7, 0.8, SZ + s * 0.55 + dz], [SX + 3.25, 0.92, SZ + s * 0.55 + dz]], 0.018, 8, 4), '#6b3f25');
    root.add(traces.mesh({ cast: false }));
  }
  const cargo = new THREE.Group(); sleigh.add(cargo);
  const CARGO = [[-0.45, 0.5, 0.2], [-1.05, 0.62, 0.18], [-0.45, 0.5, -0.24], [-1.05, 0.62, -0.26], [-0.75, 1.1, 0.0], [-1.3, 1.15, -0.05]];
  let cargoN = 0;

  /* ----- The loading sledge: a row of places for sacks, and a ten-frame crate ----- */
  // Wide screens: one long row (sacks, then the crate). Tall screens: sacks along the back, the crate in front.
  const LAY = TALL ? { sx0: -2.56, sz: -0.22, cx0: -1.0, cz: 0.95, x0: -3.05, x1: 3.0, dz: 0.38, D: 2.36 }
    : { sx0: -4.05, sz: 0.35, cx0: 2.0, cz: 0.35, x0: -4.55, x1: 4.4, dz: 0.35, D: 1.5 };
  const DY = 0.44, DZ = LAY.dz, SACK_S = 0.6, SDX = 0.64, SX0 = LAY.sx0, CELL = 0.5, CX0 = LAY.cx0, ROWZ = 0.26;
  const slotPos = i => V(SX0 + i * SDX, DY, LAY.sz);
  const cellPos = j => V(CX0 + (j % 5) * CELL, DY + 0.04, LAY.cz + (j < 5 ? -ROWZ : ROWZ));
  const CRATE_MID = V(CX0 + 2 * CELL, DY, LAY.cz);
  const sledge = new THREE.Group(); root.add(sledge);
  {
    const bag = new kit.Bag(), x0 = LAY.x0, x1 = LAY.x1, L = x1 - x0, mx = (x0 + x1) / 2, D = LAY.D;
    bag.add(kit.rbox(L, 0.14, D, 0.05), C.woodLight, { p: [mx, DY - 0.07, DZ] });
    for (let z = -D / 2 + 0.19; z < D / 2; z += 0.28) bag.add(kit.box(L - 0.04, 0.012, 0.018), C.wood, { p: [mx, DY + 0.001, DZ + z] });
    bag.add(kit.box(L + 0.06, 0.1, 0.08), C.woodDark, { p: [mx, DY - 0.08, DZ + D / 2] });
    bag.add(kit.box(L + 0.06, 0.1, 0.08), C.woodDark, { p: [mx, DY - 0.08, DZ - D / 2] });
    // Runners that curl up at the front, and the posts that hold the bed.
    for (const s of [-1, 1]) {
      const z = DZ + s * (D / 2 - 0.2);
      bag.add(kit.tube([[x0 - 0.1, 0.06, z], [x1 - 0.2, 0.05, z], [x1 + 0.3, 0.16, z], [x1 + 0.45, 0.42, z], [x1 + 0.3, 0.58, z]], 0.045, 24, 6), C.redDark);
      for (let x = x0 + 0.4; x < x1; x += 1.4) bag.add(kit.box(0.08, 0.32, 0.08), C.woodDark, { p: [x, 0.2, z] });
    }
    // Gold rings where the sacks stand.
    for (let i = 0; i < 9; i++) { const p = slotPos(i); bag.add(kit.torus(0.25, 0.022, 4, 22), C.gold, { r: [Math.PI / 2, 0, 0], p: [p.x, DY + 0.006, p.z] }); }
    // The ten-frame crate: two rows of five.
    const cw = CELL * 5, cd = CELL * 2, wall = 0.05, wh = 0.2, cx = CRATE_MID.x, cz = CRATE_MID.z;
    bag.add(kit.box(cw, 0.035, cd), C.cream, { p: [cx, DY + 0.018, cz] });
    for (const s of [-1, 1]) {
      bag.add(kit.box(cw + wall, wh, wall), C.red, { p: [cx, DY + wh / 2, cz + s * cd / 2] });
      bag.add(kit.box(wall, wh, cd + wall), C.red, { p: [cx + s * cw / 2, DY + wh / 2, cz] });
    }
    for (let k = 1; k < 5; k++) bag.add(kit.box(0.03, wh * 0.6, cd), C.redDark, { p: [cx - cw / 2 + k * CELL, DY + wh * 0.3, cz] });
    bag.add(kit.box(cw, wh * 0.6, 0.03), C.redDark, { p: [cx, DY + wh * 0.3, cz] });
    for (const s of [-1, 1]) bag.add(kit.box(cw + wall + 0.02, 0.025, wall + 0.02), C.gold, { p: [cx, DY + wh, cz + s * cd / 2] });
    // A little snow at the corners.
    for (const [x, z] of [[x0 + 0.15, DZ - D / 2 + 0.12], [x1 - 0.15, DZ + D / 2 - 0.1], [x0 + 0.25, DZ + D / 2 - 0.1]]) bag.add(kit.sph(0.18, 8, 5), C.snow, { s: [1.4, 0.35, 1], p: [x, DY + 0.01, z] });
    const deck = bag.mesh(); deck.receiveShadow = true; sledge.add(deck);
    // Fairy lights along the front edge.
    sledge.add(kit.stringLights([x0, DY + 0.02, DZ + D / 2 + 0.06], [x1, DY + 0.02, DZ + D / 2 + 0.06], 26, 0.1, 0.05));
  }

  /* ----- Sacks and presents ----- */
  const sackTpl = kit.sack({ text: '10' });
  sackTpl.userData.label.scale.multiplyScalar(1.5); sackTpl.userData.label.position.set(0, 0.42, 0.5);
  sackTpl.children[0].castShadow = true;
  sackTpl.userData = {};                     // clone() copies userData through JSON: keep it light
  const SACK_COLS = ['#c8352d', '#b8322b', '#bf3a2f'];
  const HEAD_Y = 1.02, HEAD_S = 0.5;          // a sack an elf carries over his head
  const newSack = () => { const s = sackTpl.clone(); s.userData.sack = true; s.scale.setScalar(SACK_S); s.rotation.y = (rand() - 0.5) * 0.25; return s; };
  const presTpl = kit.PRESENT_COLOURS.map((_, i) => kit.present({ w: 0.36, h: 0.3, d: 0.36, i }));
  let presN = 0;
  const newPresent = () => { const p = presTpl[presN++ % presTpl.length].clone(); p.rotation.y = (rand() - 0.5) * 0.3; return p; };

  // The big stack of sacks and the heap of presents.
  const STACK = TALL ? V(-3.85, 0, -1.75) : V(-5.75, 0, -2.35), HEAP = TALL ? V(3.85, 0, -1.6) : V(5.0, 0, -1.4);
  for (const [dx, y, dz] of [[-0.62, 0, 0], [0, 0, 0.05], [0.62, 0, 0], [-0.31, 0.5, -0.05], [0.31, 0.5, 0], [0, 1.0, -0.05]]) {
    const s = newSack(); s.position.set(STACK.x + dx, y, STACK.z + dz); s.rotation.y = dx * 0.3; root.add(s);
  }
  {
    const R = kit.rng(4), geos = [];
    for (let i = 0; i < 17; i++) {
      const a = R() * 6.28, r = R() * 0.85, h = 0.25 + R() * 0.2, w = 0.3 + R() * 0.2, y = i < 9 ? 0 : i < 14 ? 0.3 : 0.58;
      const p = kit.present({ w, h, d: w * (0.8 + R() * 0.4), i: i + 3 });
      const g = p.geometry.clone(); g.rotateY(R() * 3); g.translate(Math.sin(a) * r * (i < 9 ? 1 : 0.5), y, Math.cos(a) * r * (i < 9 ? 1 : 0.5)); geos.push(g);
    }
    const heap = new THREE.Mesh(mergeGeometries(geos), kit.VCOL); heap.castShadow = true; heap.receiveShadow = true; heap.position.copy(HEAP); root.add(heap);
  }
  const STACK_TOP = V(STACK.x, 1.3, STACK.z), HEAP_TOP = V(HEAP.x, 0.9, HEAP.z);

  /* ----- The cast ----- */
  // Father Christmas with Finn and Zeb beside him, between the loading sledge and the sleigh.
  const CAST = TALL ? { santa: [-1.75, -1.55, 0.15], finn: [-0.8, -1.7, 0.05], zeb: [-0.15, -1.55, -0.1] }
    : { santa: [-2.5, -1.25, 0.25], finn: [-1.55, -1.5, 0.1], zeb: [-0.85, -1.35, -0.05] };
  const santa = ctx.figure('santa', { at: CAST.santa.slice(0, 2), face: CAST.santa[2] });
  {
    const scroll = new kit.Bag();
    scroll.add(kit.box(0.2, 0.28, 0.01), C.cream, { p: [0, -0.12, 0.02] });
    scroll.add(kit.cyl(0.025, 0.025, 0.24, 8), '#e9d6a8', { r: [0, 0, Math.PI / 2], p: [0, 0.02, 0.02] });
    scroll.add(kit.cyl(0.025, 0.025, 0.24, 8), '#e9d6a8', { r: [0, 0, Math.PI / 2], p: [0, -0.26, 0.02] });
    santa.carry(scroll.mesh(), 'hand');
  }
  const ELF_HOME = TALL ? { A: [-3.1, -1.05, 0.5], B: [3.1, -0.95, -0.5] } : { A: [-4.05, -0.8, 0.5], B: [4.0, -0.75, -0.5] };
  const elfA = ctx.figure('elf', { at: ELF_HOME.A.slice(0, 2), face: ELF_HOME.A[2], look: 0 });
  const elfB = ctx.figure('elf', { at: ELF_HOME.B.slice(0, 2), face: ELF_HOME.B[2], look: 2 });
  const zeb = ctx.figure('zeb', { at: CAST.zeb.slice(0, 2), face: CAST.zeb[2] });
  const finn = ctx.figure('finn', { at: CAST.finn.slice(0, 2), face: CAST.finn[2] });

  /* ----- Little helpers ----- */
  const floatNum = (n, at, big = false) => {
    const l = kit.label(n, { h: big ? 0.6 : 0.42, color: '#14254a', bg: C.gold, round: 1 }); l.position.copy(at); root.add(l);
    ctx.tween(1.2, (e, k) => { l.position.y = at.y + e * 0.28; l.material.opacity = 1 - Math.max(0, k - 0.7) / 0.3; }, 'out').then(() => { root.remove(l); l.geometry.dispose(); l.material.map.dispose(); l.material.dispose(); });
  };
  // Counted sacks and presents glow gold.
  const goldMat = kit.VCOL.clone(); goldMat.color.set('#ffe08a'); goldMat.emissive.set('#8a5c00');
  const glowMat = kit.VCOL.clone(); glowMat.emissive.set('#5e4200');
  ctx.onCancel(() => { goldMat.dispose(); glowMat.dispose(); });
  const body = o => (o.isMesh ? o : o.children[0]);
  const tint = o => { body(o).material = o.isMesh ? glowMat : goldMat; };
  const untint = () => { for (const o of [...deck.tens, ...deck.ones]) body(o).material = kit.VCOL; };
  const pulse = (o, base, amt = 0.22) => ctx.tween(0.4, (e, k) => o.scale.setScalar(base * (1 + Math.sin(k * Math.PI) * amt)), 'lin');
  const walk = async (f, x, z, face, speed) => { f.walkTo(x, z, { face, speed }); await ctx.until(() => !f.goal); };

  // The delivery list, drawn on a parchment card at the top.
  const listBox = ui.slot('top', 'clear');
  { const st = document.createElement('style'); st.textContent = LIST_CSS; listBox.append(st); }
  const list = document.createElement('div'); list.className = 'ld-list'; list.hidden = true; listBox.append(list);
  const showList = (town, n) => {
    const num = n == null ? '<span class="q">?</span>'
      : n < 10 ? `<span class="o">${n}<small>ones</small></span>`
      : `<span class="t">${Math.floor(n / 10)}<small>tens</small></span><span class="o">${n % 10}<small>ones</small></span>`;
    list.innerHTML = `<div class="ic">${SCROLL_ICON}</div><div class="tx"><span class="hd">Delivery list</span><span class="town">${nb(town)}</span></div><div class="num">${num}</div>`;
    list.classList.remove('hint', 'pop'); void list.offsetWidth; list.classList.add('pop'); list.hidden = false;
  };

  /* ----- What is on the deck ----- */
  const deck = { tens: [], ones: [] };
  let pending = 0, busy = false;
  const settle = () => ctx.until(() => pending === 0 && !busy);
  const landPuff = at => ctx.puff(at.clone().setY(DY + 0.1), { n: 4, size: 0.1, life: 0.35, spread: 0.8 });

  // Put things on the deck (they fly from the stack or the heap, thrown by an elf).
  const putSack = (from = STACK_TOP, sec = 0.55) => {
    const s = newSack(); s.position.copy(from); root.add(s);
    const i = deck.tens.length; deck.tens.push(s);
    elfA.gesture('carry', 0.5); ctx.sfx('swish');
    pending++;
    return ctx.hop(s, slotPos(i), quick(sec), 1.3).then(() => { pending--; ctx.sfx('thud'); landPuff(s.position); });
  };
  const putOne = (sec = 0.45) => {
    const p = newPresent(); p.position.copy(HEAP_TOP); root.add(p);
    const j = deck.ones.length; deck.ones.push(p);
    elfB.gesture('carry', 0.45); ctx.sfx('pop');
    pending++;
    return ctx.hop(p, cellPos(j), quick(sec), 1.0).then(() => { pending--; ctx.sfx('plop'); });
  };
  // Slide everything to its place again after something was taken away.
  const reflow = () => {
    const moves = [...deck.tens.map((s, i) => [s, slotPos(i)]), ...deck.ones.map((p, j) => [p, cellPos(j)])].filter(([o, to]) => o.position.distanceTo(to) > 0.01);
    if (!moves.length) return Promise.resolve();
    const from = moves.map(([o]) => o.position.clone());
    return ctx.tween(0.3, e => moves.forEach(([o, to], k) => o.position.lerpVectors(from[k], to, e)), 'out');
  };
  const discard = (o, to) => ctx.hop(o, to, quick(0.4), 0.9).then(() => root.remove(o));
  const clearDeck = () => { for (const o of [...deck.tens, ...deck.ones]) root.remove(o); deck.tens = []; deck.ones = []; };

  // Ten single presents tumble together into a new sack, which joins the row.
  async function bundle() {
    busy = true;
    await ctx.wait(quick(0.35));
    ctx.sfx('sparkle'); ui.toast('Ten presents fill a sack!', 1.8);
    const said = ctx.say('Ten presents fill a sack!');
    const mid = CRATE_MID.clone().setY(DY + 1.0);
    const ones = deck.ones; deck.ones = [];
    await Promise.all(ones.map((p, i) => ctx.wait(i * 0.035).then(() => ctx.hop(p, mid, quick(0.4), 0.5)).then(() => { root.remove(p); })));
    const s = newSack(); s.position.copy(mid).setY(mid.y - 0.3); root.add(s);
    ctx.burst(mid.clone(), { n: 22, star: true, speed: 3 });
    await ctx.popIn(s, 0.35, SACK_S);
    await ctx.wait(quick(0.5));
    const i = deck.tens.length; deck.tens.push(s);
    await ctx.hop(s, slotPos(i), quick(0.55), 0.8);
    ctx.sfx('thud'); landPuff(s.position);
    await said;
    busy = false;
  }

  // Ghost outlines: what a number looks like as sacks and presents (Help, and a wrong answer).
  const ghostMat = new THREE.MeshBasicMaterial({ color: '#3f86ea', transparent: true, opacity: 0.55, depthWrite: false });
  const ghostSackGeo = sackTpl.children[0].geometry;
  const ghostPresGeo = kit.rbox(0.36, 0.3, 0.36, 0.04).translate(0, 0.15, 0);
  ctx.onCancel(() => { ghostMat.dispose(); ghostPresGeo.dispose(); });
  const ghosts = new THREE.Group(); root.add(ghosts);
  const clearGhosts = () => { for (const g of [...ghosts.children]) { ghosts.remove(g); if (g.userData.dispose) g.userData.dispose(); } };
  // lift: 0 puts the ghosts in the real places on the deck; more floats them above the real load, for comparing.
  function showGhosts(v, lift = 0) {
    clearGhosts();
    const t = Math.floor(v / 10), o = v % 10, up = V(0, lift, 0);
    for (let i = 0; i < t; i++) { const g = new THREE.Mesh(ghostSackGeo, ghostMat); g.scale.setScalar(SACK_S); g.position.copy(slotPos(i)).add(up); g.renderOrder = 3; ghosts.add(g); }
    for (let j = 0; j < o; j++) {
      const g = new THREE.Mesh(ghostPresGeo, ghostMat); g.renderOrder = 3; ghosts.add(g);
      // On a tall screen the crate is in front of the sacks, so the floating picture puts its presents above the sacks.
      if (lift && TALL) g.position.set(CX0 + (j % 5) * CELL, DY + lift + (t ? 0.78 : 0) + (j < 5 ? 0.36 : 0), LAY.sz - 0.05);
      else g.position.copy(cellPos(j)).add(up);
    }
    if (lift) {
      const l = kit.label(v, { h: 0.55, color: '#ffffff', bg: '#3f86ea', round: 1 }); const at = t ? slotPos(Math.floor((t - 1) / 2)) : cellPos(Math.min(2, o - 1)); l.position.copy(at).add(V(0, lift + (t ? 0.95 : 0.7), 0.05)); ghosts.add(l);
      l.userData.dispose = () => { l.geometry.dispose(); l.material.map.dispose(); l.material.dispose(); };
    }
    for (const g of ghosts.children) if (g.isMesh && !g.userData.dispose) ctx.popIn(g, 0.3, g.scale.x);
  }

  // Count the load in tens, then ones, with numbers floating up. Returns how many.
  async function countLoad({ extra = null } = {}) {
    let v = 0;
    untint();
    const tens = [...deck.tens];
    for (const s of tens) { v += 10; pulse(s, SACK_S); tint(s); floatNum(v, s.position.clone().add(V(0, 0.82, 0.12))); ctx.sfx('count'); await ctx.wait(0.55); }
    for (const p of deck.ones) { v += 1; pulse(p, 1, 0.3); tint(p); floatNum(v, p.position.clone().add(V(0, 0.52, 0.14))); ctx.sfx('count'); await ctx.wait(0.42); }
    return v;
  }

  // The load goes aboard the sleigh, and a sack with the town's number appears in the back.
  async function loadAboard(town, n) {
    const aim = sleigh.localToWorld(V(-0.8, 1.2, 0));
    santa.setPose('cheer'); elfA.setPose('cheer'); elfB.setPose('cheer');
    ctx.say(`All aboard for ${town}!`);
    const all = [...deck.tens, ...deck.ones]; deck.tens = []; deck.ones = [];
    await Promise.all(all.map((o, i) => ctx.wait(i * quick(0.06)).then(() => {
      ctx.sfx('whoosh');
      const s0 = o.scale.x;
      ctx.tween(quick(0.6), e => o.scale.setScalar(s0 * (1 - e * 0.7)), 'in');
      return ctx.hop(o, aim, quick(0.6), 2.2);
    }).then(() => root.remove(o))));
    const slot = CARGO[cargoN % CARGO.length]; cargoN++;
    const big = kit.sack({ text: n, color: rand.pick(['#c8352d', '#2f7d50', '#3b6fc4', '#7b5cd6', '#c9952a']) });
    big.userData.label.scale.multiplyScalar(1.25); big.userData.label.position.set(0, 1.22, 0.05); big.userData.label.rotation.x = 0;      // (a tag above the sack, clear of the sleigh's side)
    big.scale.setScalar(0.86); big.position.set(...slot); big.rotation.y = (rand() - 0.5) * 0.5; cargo.add(big);
    await ctx.popIn(big, 0.4, 0.86);
    ctx.sfx('thud'); ctx.burst(sleigh.localToWorld(V(slot[0], slot[1] + 0.6, slot[2])), { n: 14, star: true, speed: 2.4 });
    await ctx.wait(quick(0.8));
    for (const f of [santa, elfA, elfB]) f.setPose('stand');
  }

  const towns = rand.shuffle(TOWNS);
  let townI = 0;

  /* ---------------- A BUILD round: Finn packs the number on the list ---------------- */
  async function buildRound(n, follow = []) {
    const town = towns[townI++ % towns.length], t = Math.floor(n / 10), o = n % 10;
    console.log(`[load] build ${n}`);
    showList(town, n);
    ui.prompt(nb(`Next stop, ${town}! Load ${n} presents.`), { who: 'santa', speak: false });
    ctx.say(`Next stop, ${town}! Load ${n} presents.`);
    let editing = false, readyRes = null, helps = 0;
    const history = [];

    const addSack = () => {
      if (!editing || busy) return;
      if (deck.tens.length >= 9) { ctx.say('There is no room for more sacks.'); return; }
      history.push('sack'); putSack();
    };
    const addOne = () => {
      if (!editing || busy) return;
      if (deck.ones.length >= 9 && deck.tens.length >= 9) { ctx.say('The deck is full.'); return; }
      history.push('one');
      const tenth = deck.ones.length === 9;
      if (tenth) busy = true;
      putOne().then(() => { if (tenth) { busy = false; history.pop(); history.push('bundle'); bundle(); } });
    };
    // Take one thing away (Undo, or a tap on it).
    const takeAway = (o, isSack) => {
      busy = true;
      const arr = isSack ? deck.tens : deck.ones;
      arr.splice(arr.indexOf(o), 1);
      ctx.sfx('swish');
      discard(o, isSack ? STACK_TOP : HEAP_TOP).then(reflow).then(() => { busy = false; });
    };
    const undo = () => {
      if (!editing || busy || pending) return;
      while (history.length) {
        const h = history.pop();
        if (h === 'sack' && deck.tens.length) return takeAway(deck.tens.at(-1), true);
        if (h === 'one' && deck.ones.length) return takeAway(deck.ones.at(-1), false);
        if (h === 'bundle' && deck.tens.length && !deck.ones.length) {
          // Back to nine single presents.
          const s = deck.tens.pop(); busy = true; ctx.sfx('swish');
          ctx.popOut(s, 0.25).then(async () => {
            for (let j = 0; j < 9; j++) { const p = newPresent(); p.position.copy(cellPos(j)); root.add(p); deck.ones.push(p); ctx.popIn(p, 0.25); }
            await ctx.wait(0.3); busy = false;
          });
          return;
        }
      }
      if (deck.ones.length) takeAway(deck.ones.at(-1), false); else if (deck.tens.length) takeAway(deck.tens.at(-1), true);
    };
    const offTap = ctx.onTap((x, y) => {
      if (!editing || busy || pending) return;
      const h = ctx.pick(x, y, [...deck.tens, ...deck.ones]);
      if (h) takeAway(h.object, deck.tens.includes(h.object));
    });

    // The buttons.
    const bSack = ui.button('Sack of 10', { icon: SACK_ICON, pos: 'bl', onTap: addSack });
    const bOne = ui.button('1 present', { icon: PRESENT_ICON, pos: 'bl', onTap: addOne });
    const bReady = ui.button('Ready!', { icon: 'check', kind: 'primary', pos: 'br', onTap: () => press() });
    const bUndo = ui.button('Undo', { icon: 'undo', pos: 'br', onTap: undo });
    const bHelp = ui.button('Help', { icon: 'help', pos: 'tr', onTap: () => help() });
    const all = [bSack, bOne, bReady, bUndo, bHelp];
    const enable = on => all.forEach(b => b.enable(on));
    const press = () => { if (!editing || !readyRes) return; const r = readyRes; readyRes = null; editing = false; enable(false); r(); };
    let helping = false;
    async function help() {
      if (!editing || helping) return;
      helping = true; helps++;
      if (helps === 1) {
        list.classList.add('hint');
        await ctx.say('The first digit tells you the sacks of ten.');
        await ctx.say('The second digit tells you the single presents.');
      } else {
        showGhosts(n);
        await ctx.say('Here is what the list needs.');
      }
      helping = false;
    }

    // Tests: pack it (wrongly once first for auto=wrong), then press Ready.
    async function autoPlay() {
      const pack = async (ts, os) => {
        for (let i = 0; i < ts; i++) { if (!takeAuto()) return false; addSack(); await ctx.wait(0.16); }
        for (let j = 0; j < os; j++) { if (!takeAuto()) return false; addOne(); await ctx.wait(0.16); await settle(); }
        await settle(); return true;
      };
      await ctx.until(() => editing && readyRes);
      if (ctx.auto === 'wrong') {
        let ws = o, wo = t;
        if (ws * 10 + wo === n) { ws = t < 9 ? t + 1 : t - 1; wo = o; }
        if (!await pack(ws, wo)) return;
        if (!takeAuto()) return;
        press();
        await ctx.until(() => editing && readyRes);
        // Take one sack away by tapping it, then undo the rest.
        if (deck.tens.length) { if (!takeAuto()) return; takeAway(deck.tens[0], true); await settle(); }
        while (deck.tens.length || deck.ones.length) { if (!takeAuto()) return; undo(); await ctx.wait(0.05); await settle(); }
      }
      // auto=wrong (and debugbundle) packs one ten as single presents, so ten of them tumble into a sack.
      if (t >= 1 && (ctx.auto === 'wrong' || ctx.params.has('debugbundle'))) {
        if (!await pack(t - 1, 10)) return;
        if (!await pack(0, o)) return;
      } else if (!await pack(t, o)) return;
      if (!takeAuto()) return;
      press();
    }
    if (ctx.auto) autoPlay();

    for (;;) {
      editing = true; enable(true);
      await ctx.promise(res => { readyRes = res; });
      await settle();
      clearGhosts();
      if (!deck.tens.length && !deck.ones.length) { await ctx.say('The deck is empty.'); ctx.say('Load some presents first.'); continue; }
      santa.setPose('point');
      ui.prompt('Let me check.', { who: 'santa' });
      const v = await countLoad();
      await ctx.say(parts(v));
      santa.setPose('stand');
      if (v === n) break;
      santa.setPose('think');
      await ctx.say(`The list says ${n}.`);
      untint();
      ui.prompt('Change the load, then press Ready.', { who: 'santa' });
      santa.setPose('stand');
    }
    offTap(); all.forEach(b => b.remove()); ui.prompt(null); clearGhosts();
    list.classList.add('hint');
    ctx.sfx('fanfare'); ui.praise();
    santa.gesture('hooray', 1.6); elfA.gesture('cheer', 1.4); elfB.gesture('cheer', 1.4); finn.gesture('cheer', 1.6);
    await ctx.say('Just right!');
    let total = n;
    for (const dir of follow) total = await tenChange(town, total, dir);
    await loadAboard(town, total);
  }

  /* ---------------- Level 3: ten more, ten fewer ---------------- */
  async function tenChange(town, n, dir) {
    const m = n + dir * 10;
    let extra = null;
    if (dir > 0) {
      // An elf brings one more sack over his head and waits behind the row with it.
      extra = newSack(); extra.scale.setScalar(HEAD_S); extra.position.set(0, HEAD_Y, 0); elfA.group.add(extra); elfA.setPose('hooray');
      const p = slotPos(deck.tens.length);
      await walk(elfA, p.x, LAY.sz - 0.95, 0, 1.6);
    } else {
      const last = deck.tens.at(-1);
      await walk(elfA, last.position.x, LAY.sz - 0.95, 0, 1.6);
      elfA.setPose('point');
      pulse(last, SACK_S, 0.15);
    }
    const near = dir > 0 ? [n + 1, n + 11, n + 20, n - 10] : [n - 1, n - 11, n - 20, n + 10];
    const others = near.filter(v => v >= 1 && v <= 99 && v !== m).slice(0, 2);
    const choices = [m, ...others].sort((a, b) => a - b);
    const q = dir > 0 ? `${n} presents. Here comes 10 more. How many now?` : `${n} presents. One sack of 10 goes back. How many now?`;
    await ui.quiz(q, choices, m, {
      who: 'finn',
      help: async taps => {
        if (taps === 1) { if (extra) pulse(extra, HEAD_S, 0.2); else pulse(deck.tens.at(-1), SACK_S, 0.2); await ctx.say('A sack is 10 presents.'); return; }
        ctx.say('Count with me.');
        let v = 0;
        const tens = dir > 0 ? deck.tens : deck.tens.slice(0, -1);
        for (const s of tens) { v += 10; pulse(s, SACK_S); floatNum(v, s.position.clone().add(V(0, 0.82, 0.12))); ctx.sfx('count'); await ctx.wait(0.5); }
        if (extra) { v += 10; floatNum(v, extra.getWorldPosition(V(0, 0, 0)).add(V(0, 0.7, 0.1))); ctx.sfx('count'); await ctx.wait(0.5); }
        for (const p of deck.ones) { v += 1; floatNum(v, p.position.clone().add(V(0, 0.52, 0.14))); ctx.sfx('count'); await ctx.wait(0.4); }
      },
      onWrong: async v => {
        showGhosts(v, 1.08);
        await ctx.say(wouldBe(v));
        await ctx.wait(1.2 + HOLD);
        clearGhosts();
      },
    });
    clearGhosts();
    if (dir > 0) {
      root.attach(extra); extra.rotation.set(0, (rand() - 0.5) * 0.25, 0); elfA.setPose('stand');
      ctx.tween(0.4, e => extra.scale.setScalar(HEAD_S + (SACK_S - HEAD_S) * e));
      const i = deck.tens.length; deck.tens.push(extra);
      ctx.sfx('swish');
      await ctx.hop(extra, slotPos(i), quick(0.45), 0.7);
      ctx.sfx('thud'); landPuff(extra.position);
    } else {
      const s = deck.tens.pop();
      ctx.sfx('swish');
      elfA.setPose('hooray');
      ctx.tween(0.45, e => s.scale.setScalar(SACK_S + (HEAD_S - SACK_S) * e));
      await ctx.hop(s, elfA.group.localToWorld(V(0, HEAD_Y, 0)), quick(0.45), 0.6);
      elfA.group.attach(s); s.position.set(0, HEAD_Y, 0); s.rotation.set(0, 0, 0);
    }
    const back = walk(elfA, ...ELF_HOME.A).then(() => {
      if (dir < 0) { const s = elfA.group.children.find(c => c.userData.sack); if (s) elfA.group.remove(s); }
      elfA.setPose('stand');
    });
    await ctx.wait(0.3);
    const v = await countLoad();
    showList(town, v); list.classList.add('hint');
    await ctx.say(parts(v));
    await back;
    return m;
  }

  /* ---------------- A READ round: the elves pack, Finn says how many ---------------- */
  async function readRound(n, others) {
    const town = towns[townI++ % towns.length], t = Math.floor(n / 10), o = n % 10;
    console.log(`[load] read ${n}`);
    showList(town, null);
    ui.prompt(nb(`The elves are packing for ${town}.`), { who: 'elf', speak: false });
    ctx.say(`The elves are packing for ${town}.`);
    const jobs = [];
    for (let i = 0; i < t; i++) { jobs.push(putSack(STACK_TOP, 0.42)); await ctx.wait(quick(0.24)); }
    for (let j = 0; j < o; j++) { jobs.push(putOne(0.36)); await ctx.wait(quick(0.2)); }
    await Promise.all(jobs); await settle();
    ui.prompt(null);
    const choices = [n, ...others].sort((a, b) => a - b);
    await ui.quiz('How many presents is that?', choices, n, {
      who: 'santa',
      help: async taps => {
        if (taps === 1) {
          ctx.say('Count the sacks in tens first.');
          for (const s of deck.tens) { pulse(s, SACK_S); ctx.sfx('tick'); await ctx.wait(0.35); }
          return;
        }
        ctx.say('Count with me.');
        await countLoad();
      },
      onWrong: async v => {
        showGhosts(v, 1.08);
        await ctx.say(wouldBe(v));
        await ctx.wait(1.2 + HOLD);
        clearGhosts();
      },
    });
    clearGhosts();
    santa.gesture('hooray', 1.4); elfA.gesture('cheer', 1.2); elfB.gesture('cheer', 1.2); finn.gesture('cheer', 1.4);
    const v = await countLoad();
    showList(town, v); list.classList.add('hint');
    await ctx.say(parts(v));
    await loadAboard(town, n);
  }

  /* ---------------- Zeb's turn: carrots for the reindeer ---------------- */
  async function zebCarrots() {
    const k = rand.int(2, 5);
    list.hidden = true; onMain = false;
    const goes = walk(zeb, 5.2, -2.7, -1.9, 2.4);
    if (portrait()) await ctx.flyTo([8.0, 2.2, -2.7], [4.1, 1.75, -3.75], 1.1, 36);
    else await ctx.flyTo([9.3, 2.8, -2.9], [4.0, 1.0, -3.8], 1.1, 40);
    await goes;
    zeb.faceTo(deer[0].position.x + 0.9, deer[0].position.z);
    const BX = 4.75, BZ = -2.1;
    const bucket = kit.bucket(0.2, '#7f8aa3'); bucket.position.set(BX, 0, BZ); root.add(bucket);
    const inB = []; for (let i = 0; i < 5; i++) { const c = kit.carrot(0.3); c.position.set(BX + Math.sin(i * 1.3) * 0.08, 0.2, BZ + Math.cos(i * 1.3) * 0.08); c.rotation.set(Math.sin(i) * 0.4, i, Math.cos(i) * 0.4); root.add(c); inB.push(c); }
    await ctx.popIn(bucket, 0.3);
    const z = await ui.zebTurn(`Zeb, give the reindeer ${k} carrots!`);
    let fed = 0, flying = false, doneRes = null;
    const feed = async () => {
      if (flying || fed >= k) return;
      flying = true;
      const i = fed++, r = deer[i % 2];
      if (fed >= k) btn.remove();
      zeb.gesture('throw', 0.7);
      const c = inB[i] || kit.carrot(0.3); if (!c.parent) root.add(c);
      c.position.copy(zeb.hold.getWorldPosition(V(0, 0, 0)));
      const spin = ctx.tween(0.6, e => { c.rotation.z = e * 6; });
      ctx.sfx('whoosh');
      await ctx.hop(c, root.worldToLocal(r.mouth), quick(0.6), 0.9);
      await spin;
      root.remove(c);
      ctx.sfx('munch'); r.setMode('nod');
      ctx.puff(root.worldToLocal(r.mouth), { n: 4, size: 0.05, color: C.orange, life: 0.4, spread: 0.5 });
      await ctx.say(WORDS[i] + '.');
      ctx.wait(0.8).then(() => r.mode === 'nod' && r.setMode('idle'));
      flying = false;
      if (fed >= k && doneRes) doneRes();
    };
    const btn = ui.button('', { kind: 'zeb', round: true, pos: 'bc', icon: CARROT_ICON, onTap: feed });
    btn.el.setAttribute('aria-label', 'Give a carrot');
    const wob = ctx.every((dt, t) => { btn.el.style.transform = `rotate(${Math.sin(t * 4) * 6}deg)`; });
    (async () => { while (fed < k) { await ctx.wait(0.5); if (fed >= k) break; if (!flying && takeAuto()) feed(); else if (!ctx.auto) break; } })();
    await ctx.promise(res => { doneRes = res; });
    wob();
    for (const r of deer) r.setMode('happy');
    zeb.setPose('cheer'); finn.gesture('clap', 2);
    ctx.sfx('sparkle'); ctx.burst(V(SX + 3.9, 1.6, SZ), { n: 20, star: true, speed: 2.6 });
    await ctx.say(`${k} carrots. Yum!`);
    await ctx.wait(1.0);
    z.end();
    for (const r of deer) r.setMode('idle');
    zeb.setPose('stand');
    for (const c of inB) if (c.parent) root.remove(c);
    ctx.popOut(bucket);
    const mv = mainView();
    const back = walk(zeb, CAST.zeb[0], CAST.zeb[1], CAST.zeb[2], 2.4);
    await ctx.flyTo(mv.pos, mv.target, 1.0, mv.fov);
    await back;
    onMain = true;
  }

  /* ---------------- Numbers for each level ---------------- */
  const used = new Set();
  const pickN = (lo, hi, ok = () => true) => {
    for (let k = 0; k < 200; k++) { const v = rand.int(lo, hi); if (!used.has(v) && ok(v)) { used.add(v); return v; } }
    return lo;
  };
  const distinct = v => v % 10 !== 0 && v % 10 !== Math.floor(v / 10);
  const readOthers = n => {
    const swap = (n % 10) * 10 + Math.floor(n / 10);
    const out = [];
    if (swap !== n && swap >= 10) out.push(swap);
    for (const v of rand.shuffle([n + 1, n - 1, n + 10, n - 10])) { if (out.length >= 2) break; if (v >= 10 && v <= 99 && v !== n && !out.includes(v)) out.push(v); }
    return out;
  };
  const rounds = [];
  if (ctx.level === 1) {
    rounds.push(() => buildRound(pickN(13, 29, distinct)));
    rounds.push(() => buildRound(pickN(21, 39, distinct)));
    rounds.push(() => zebCarrots());
    rounds.push(() => { const n = pickN(12, 39, v => distinct(v) && v % 10 > 1); return readRound(n, readOthers(n)); });
  } else if (ctx.level === 2) {
    rounds.push(() => buildRound(pickN(3, 9) * 10));
    rounds.push(() => { const n = pickN(23, 98, v => distinct(v) && v % 10 > 1); return readRound(n, readOthers(n)); });
    rounds.push(() => zebCarrots());
    // The digit swap is tempting here: more ones than tens.
    rounds.push(() => buildRound(pickN(23, 89, v => distinct(v) && v % 10 > Math.floor(v / 10))));
    rounds.push(() => { const n = pickN(31, 98, v => distinct(v) && v % 10 > 1); return readRound(n, readOthers(n)); });
  } else {
    rounds.push(() => buildRound(pickN(41, 79, distinct), [1, 1]));
    rounds.push(() => zebCarrots());
    rounds.push(() => buildRound(pickN(52, 99, distinct), [-1, -1]));
  }

  /* ---------------- Play ---------------- */
  await ui.card('Tonight the sleigh goes out! Help me pack the presents for every town.', { who: 'santa', button: "Let's pack" });
  if (ctx.level === 1) await ui.card('A sack holds 10 presents. Single presents go in the crate.', { who: 'elf' });
  const start = ctx.params.has('debugzeb') ? rounds.findIndex(r => String(r).includes('zebCarrots')) : Math.max(0, +ctx.params.get('debugstart') || 0);
  for (let i = Math.max(0, start); i < rounds.length; i++) await rounds[i]();

  /* ----- The finish: a full sleigh, bells, waves ----- */
  list.hidden = true; onMain = false;
  const HERO = [[santa, -3.2, -2.45, 0.4], [elfA, -2.35, -2.5, 0.2], [finn, 0.95, -2.45, -0.15], [zeb, 1.55, -2.2, -0.25], [elfB, 2.25, -2.1, -0.35]];
  const gather = Promise.all(HERO.map(([f, x, z, face]) => walk(f, x, z, face, 2.2)));
  // The empty loading sledge glides away out of the picture.
  ctx.tween(1.4, e => { sledge.position.x = e * 14; }, 'in');
  if (portrait()) await ctx.flyTo([0.4, 3.0, 6.4], [-0.1, 2.45, -3.4], 1.4, 40);
  else await ctx.flyTo([0.4, 3.3, 6.4], [-0.1, 1.5, -3.4], 1.4, 40);
  await gather;
  // The elves top the sleigh up with the last presents, until it is heaped high.
  const heapUp = [[-1.3, 1.25, 0.28], [-0.85, 1.3, -0.22], [-0.4, 1.2, 0.3], [-0.15, 1.05, -0.28], [-1.05, 1.62, 0.05], [-0.6, 1.6, 0.12], [-1.45, 1.72, -0.25], [-0.85, 1.98, -0.08]];
  for (let i = 0; i < heapUp.length; i++) {
    const p = kit.present({ w: 0.42, h: 0.34, d: 0.42, i: i + 2 }); p.rotation.y = rand() * 3; root.add(p);
    const thrower = i % 2 ? elfB : elfA;
    p.position.copy(thrower.group.position).add(V(0, 1.0, 0));
    thrower.gesture('throw', 0.5); ctx.sfx('swish');
    ctx.hop(p, sleigh.localToWorld(V(...heapUp[i])), quick(0.7), 2.4).then(() => ctx.sfx('plop'));
    await ctx.wait(quick(0.22));
  }
  await ctx.wait(quick(0.8));
  ctx.sfx('jingles');
  for (const r of deer) r.setMode('happy');
  for (const f of [santa, elfA, elfB, zeb, finn]) f.setPose('wave');
  ctx.burst(sleigh.localToWorld(V(-0.8, 1.6, 0)), { n: 30, star: true, speed: 3.5 });
  await ctx.say('The sleigh is full!');
  ctx.sfx('jingles');
  await ctx.say('Every town will get its presents.');
  await ctx.wait(1.0);
  for (const r of deer) r.setMode('idle');
  await ui.fact(FACT.text, { source: FACT.source });
  // Hold the hero shot for a moment before the patch.
  ctx.sfx('jingles');
  for (const r of deer) r.setMode('happy');
  for (const [f] of HERO) f.setPose('wave');
  await ctx.wait(2.2);
}
