// Sleigh ride with Father Christmas: the finale.
// Maths: adding within 20 (doubles, near doubles, bridging ten; at level 3 taking away and three numbers), matched
// to house numbers. The house number is the given; three presents carry sums on their tags and Finn picks the one
// whose sum makes that number. A wrong present bounces off the roof and floats back while Father Christmas says
// what it makes; the right one goes down the chimney and the house lights up.
// Flying: Finn steers the sleigh's height with a finger to catch gold stars (nothing happens if he misses).
// Zeb: the bell button rings the sleigh bells at any time; after the third house he counts the reindeer.
// Finale: the sleigh crosses the face of the big moon, as a silhouette.
// Test switches: ?play=ride&level=2&auto (or auto=wrong) &fast=4 &seed=3
//   &debughouse=4  start at that house (1..6; Zeb's turn is skipped past 3)
//   &debugzeb      Zeb's turn straight away        &debugmoon  straight to the finale
//   &debughelp=1|2 show that much help at each house before the question (for screenshots)
//   &debugwrong    show one wrong present bouncing before each question (for screenshots)
//   &slow          keep the animations at full length while testing with &auto
import * as THREE from 'three';

export const meta = {
  id: 'ride',
  title: 'Sleigh ride',
  blurb: 'Fly with Father Christmas and drop each present down the right chimney.',
  patch: 'Sleigh Rider',
  favs: ['Flying through the stars', 'Presents down the chimneys', "Zeb's bells"],
  talk: 'How could Father Christmas visit every house in one night?',
};

/* ---------------- Words ---------------- */

const MINUS = '−';
const WORDS = ['One', 'Two', 'Three', 'Four'];
const OPEN = 'It is Christmas Eve, and six houses are waiting for presents. Finn steers the sleigh. Zeb rings the bells!';
const STEER = 'Finn, steer through the stars!';
const ZEB_Q = 'Zeb, how many reindeer are pulling the sleigh? Tap each one.';
const HOHO = 'Ho ho ho!';
const COUNT = "Let's count the dots.";
const LAST = 'Last house!';
const DONE = 'Every present delivered. Merry Christmas!';
const FACT = 'The Earth spins, so night moves around the world. When it is bedtime here, it is already morning in Australia.';
const FACT_SRC = 'https://en.wikipedia.org/wiki/Time_zone';
const askFor = n => `Which present is for number ${n}?`;
const thisIs = n => `This is number ${n}.`;
const dotsFor = n => `Here is ${n} as dots.`;

/* ---------------- The sums ---------------- */

// One sum: { kind, nums, op, t (its total), label (on the tag), speech (what Father Christmas says) }.
function sum(kind, nums, op = '+') {
  const t = op === '+' ? nums.reduce((a, b) => a + b, 0) : nums[0] - nums[1];
  return {
    kind, nums, op, t,
    label: op === '+' ? nums.join(' + ') : `${nums[0]} ${MINUS} ${nums[1]}`,
    speech: op === '+' ? `${nums.join(' and ')} make ${t}.` : `${nums[0]} take away ${nums[1]} is ${t}.`,
  };
}
// Every sum a level can use (for the right present and for the other two).
function pool(level) {
  const out = [];
  if (level === 1) {
    for (let a = 2; a <= 10; a++) out.push(sum('double', [a, a]));
    for (let x = 3; x <= 19; x++) out.push(sum('plus', [x, 1]));
    for (let x = 3; x <= 18; x++) out.push(sum('plus', [x, 2]));
  } else if (level === 2) {
    for (let a = 5; a <= 9; a++) out.push(sum('near', [a, a + 1]));
    for (let a = 6; a <= 9; a++) out.push(sum('double', [a, a]));          // only ever the other presents (never a house's kind)
    for (let a = 6; a <= 9; a++) for (let b = 2; b <= a - 2; b++) if (a + b >= 10) out.push(sum('bridge', [a, b]));
  } else {
    for (let a = 11; a <= 20; a++) for (let b = 3; b <= 9; b++) if (a - b >= 3) out.push(sum('minus', [a, b], '-'));
    for (let a = 3; a <= 8; a++) for (let c = 2; c <= 6; c++) if (a * 2 + c <= 20) out.push(sum('pair', [a, a, c]));
    for (const a of [2, 3, 4, 6, 7, 8]) for (let c = 2; c <= 9; c++) out.push(sum('ten', [a, 10 - a, c]));
  }
  return out;
}
const RANGE = { 1: [4, 20], 2: [11, 19], 3: [5, 20] };
const KINDS = { 1: ['double', 'plus', 'double', 'plus', 'double', 'plus'], 2: ['near', 'bridge', 'bridge', 'near', 'bridge', 'near'], 3: ['minus', 'pair', 'minus', 'ten', 'minus', 'pair'] };

// Six houses: a number each (all different), the right sum and two close ones (one or two away, different totals).
export function makeHouses(rand, level) {
  const P = pool(level), [lo, hi] = RANGE[level], used = new Set(), out = [];
  for (const kind of KINDS[level]) {
    const ok = k => { const ns = []; for (let n = lo; n <= hi; n++) if (!used.has(n) && P.some(e => e.t === n && (k ? e.kind === k : KINDS[level].includes(e.kind)))) ns.push(n); return ns; };
    let ns = ok(kind); if (!ns.length) ns = ok(null);
    const n = rand.pick(ns); used.add(n);
    const mine = P.filter(e => e.t === n && e.kind === kind), right = rand.pick(mine.length ? mine : P.filter(e => e.t === n && KINDS[level].includes(e.kind)));
    const score = e => (e.kind === right.kind ? 3 : 0) + (e.op === right.op && e.nums.length === right.nums.length ? 2 : 0) + (e.nums.some((v, i) => v === right.nums[i]) ? 1 : 0);
    const cand = rand.shuffle(P.filter(e => e.t !== n && Math.abs(e.t - n) <= 2)).sort((a, b) => score(b) - score(a));
    const d1 = cand[0], d2 = cand.find(e => e.t !== d1.t && e.label !== d1.label);
    const choices = rand.shuffle([right, d1, d2]);
    out.push({ n, right, choices, correct: choices.indexOf(right) });
  }
  return out;
}

// Every sentence this game can say, for recording the voice.
export function lines() {
  const out = new Set([OPEN, STEER, ZEB_Q, HOHO, COUNT, LAST, DONE, FACT, "Zeb's turn!", '4 reindeer!', ...WORDS.map(w => w + '.')]);
  for (const lv of [1, 2, 3]) for (const e of pool(lv)) out.add(e.speech);
  for (let n = 1; n <= 20; n++) { out.add(askFor(n)); out.add(thisIs(n)); out.add(dotsFor(n)); }
  return [...out];
}

/* ---------------- Layout constants ---------------- */

const HB = 10;            // the sleigh's runners fly this high (m) when nobody steers
const LOW = HB - 2.4, HIGH = HB + 2.6;
const CRUISE = 10, ACC = 5, DEC = 4;   // m/s, m/s²
const SP = 16, NH = 8, LN = SP * NH;   // the street: a house every 16 m, 8 houses recycled
const HZ = -4.6;          // the street's houses stand here (their gables face the camera)
const SACK_X = -1.05;     // sleigh-local x of the sack
const CHIM_X = -3.3;
const HOVER = 2.25;        // the runners hover this far above the chimney pot, clear of roofs and trees     // where the chimney stops: just behind the sleigh, so the presents' drop is in plain view
const LM = 112, LF = 180; // lengths of the middle and far village rows (each is drawn twice)
const WC = 2;             // the middle of what the camera sees, in x
const MOON0 = [118, 50, -300];
const FOLLOW = { x: 6.6, z: 13.6, tx: 2.5, tz: 0, up: 2.5, down: 1.15 };
const PRESENT_IX = [0, 1, 2, 3, 4, 5];   // PRESENT_COLOURS that read well as a tag border

const wrapX = (v, L, lo) => ((v - lo) % L + L) % L + lo;
const clamp = THREE.MathUtils.clamp;
const damp = (a, b, dt, k) => a + (b - a) * (1 - Math.exp(-k * dt));

/* ---------------- Little textures drawn in code ---------------- */

let dotTexture = null;
function softDot() {
  if (dotTexture) return dotTexture;
  const c = document.createElement('canvas'); c.width = c.height = 64;
  const g = c.getContext('2d'), gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.3, 'rgba(255,255,255,0.8)'); gr.addColorStop(0.65, 'rgba(255,255,255,0.18)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
  dotTexture = new THREE.CanvasTexture(c); dotTexture.userData.shared = true;
  return dotTexture;
}
// The big moon: a pale disc with soft seas and a wide halo. The disc's radius is 0.3 of the sprite.
function moonSprite() {
  const c = document.createElement('canvas'); c.width = c.height = 512;
  const g = c.getContext('2d');
  let gr = g.createRadialGradient(256, 256, 120, 256, 256, 256);
  gr.addColorStop(0, 'rgba(255,246,214,0.55)'); gr.addColorStop(0.35, 'rgba(214,226,255,0.2)'); gr.addColorStop(1, 'rgba(190,210,255,0)');
  g.fillStyle = gr; g.fillRect(0, 0, 512, 512);
  gr = g.createRadialGradient(236, 230, 20, 256, 256, 154);
  gr.addColorStop(0, '#fffdf3'); gr.addColorStop(0.75, '#fbf3da'); gr.addColorStop(1, '#efe2bf');
  g.fillStyle = gr; g.beginPath(); g.arc(256, 256, 154, 0, Math.PI * 2); g.fill();
  // Soft grey seas, not hard spots.
  for (const [x, y, r, a] of [[214, 206, 46, 0.2], [296, 300, 58, 0.17], [318, 196, 26, 0.16], [222, 318, 24, 0.14], [262, 250, 18, 0.12], [176, 268, 16, 0.12], [336, 252, 12, 0.12], [250, 160, 20, 0.1]]) {
    const sg = g.createRadialGradient(x, y, 0, x, y, r);
    sg.addColorStop(0, `rgba(170,168,190,${a})`); sg.addColorStop(0.7, `rgba(170,168,190,${a * 0.8})`); sg.addColorStop(1, 'rgba(170,168,190,0)');
    g.fillStyle = sg; g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill();
  }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, transparent: true, depthWrite: false, fog: false }));
  s.renderOrder = -6;
  return s;
}
// Ten-frames drawn on a card: cells is a list of colours, or 'x' for a dot that has been taken away.
// total is how many cells to lay out (one ten-frame for up to 10, two side by side for up to 20).
function dotBoard(h) {
  const canvas = document.createElement('canvas'), g = canvas.getContext('2d');
  const tex = new THREE.CanvasTexture(canvas); tex.colorSpace = THREE.SRGBColorSpace;
  const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, fog: false }));
  m.renderOrder = 7; m.raycast = () => {};
  const CELL = 64, PAD = 14, GAP = 22;
  m.userData.draw = (total, cells) => {
    const frames = total > 10 ? 2 : 1, FW = CELL * 5, FH = CELL * 2;
    const W = PAD * 2 + frames * FW + (frames - 1) * GAP, H = PAD * 2 + FH;
    if (canvas.width !== W) { canvas.width = W; canvas.height = H; }
    g.clearRect(0, 0, W, H);
    g.fillStyle = 'rgba(251,246,232,0.96)'; g.beginPath(); g.roundRect(0, 0, W, H, 26); g.fill();
    for (let f = 0; f < frames; f++) {
      const x0 = PAD + f * (FW + GAP);
      g.fillStyle = '#ffffff'; g.fillRect(x0, PAD, FW, FH);
      g.strokeStyle = '#7d93c9'; g.lineWidth = 4;
      for (let c = 0; c <= 5; c++) { g.beginPath(); g.moveTo(x0 + c * CELL, PAD); g.lineTo(x0 + c * CELL, PAD + FH); g.stroke(); }
      for (let r = 0; r <= 2; r++) { g.beginPath(); g.moveTo(x0, PAD + r * CELL); g.lineTo(x0 + FW, PAD + r * CELL); g.stroke(); }
    }
    cells.forEach((col, i) => {
      const f = Math.floor(i / 10), k = i % 10, cx = PAD + f * (FW + GAP) + (k % 5) * CELL + CELL / 2, cy = PAD + Math.floor(k / 5) * CELL + CELL / 2;
      if (col === 'x') {
        g.fillStyle = '#d9dfee'; g.beginPath(); g.arc(cx, cy, CELL * 0.34, 0, Math.PI * 2); g.fill();
        g.strokeStyle = '#8a94ad'; g.lineWidth = 7; g.lineCap = 'round';
        g.beginPath(); g.moveTo(cx - 15, cy - 15); g.lineTo(cx + 15, cy + 15); g.moveTo(cx + 15, cy - 15); g.lineTo(cx - 15, cy + 15); g.stroke();
      } else { g.fillStyle = col; g.beginPath(); g.arc(cx, cy, CELL * 0.36, 0, Math.PI * 2); g.fill(); }
    });
    tex.needsUpdate = true;
    m.scale.set(h * W / H, h, 1);
  };
  return m;
}
const PART_COLS = ['#d8352c', '#1f8a55', '#3b74d1'];
// The dots a sum is counted out with: each number in its own colour; taking away crosses out the last ones.
function sumCells(e) {
  if (e.op === '-') return Array.from({ length: e.nums[0] }, (_, i) => (i < e.t ? PART_COLS[0] : 'x'));
  const out = []; e.nums.forEach((v, k) => { for (let i = 0; i < v; i++) out.push(PART_COLS[k]); });
  return out;
}

/* ---------------- Sparkles: one Points cloud for the trail, the stars and the bells ---------------- */

function sparkles(N, size) {
  const pos = new Float32Array(N * 3), col = new Float32Array(N * 3), vel = new Float32Array(N * 3), base = new Float32Array(N * 3);
  const age = new Float32Array(N).fill(99), life = new Float32Array(N).fill(1);
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  const pts = new THREE.Points(geo, new THREE.PointsMaterial({ size, map: softDot(), vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }));
  pts.frustumCulled = false; pts.renderOrder = 8;
  let next = 0;
  return {
    pts,
    emit(x, y, z, vx, vy, vz, l, r, g, b) {
      const i = next; next = (next + 1) % N;
      pos[i * 3] = x; pos[i * 3 + 1] = y; pos[i * 3 + 2] = z; vel[i * 3] = vx; vel[i * 3 + 1] = vy; vel[i * 3 + 2] = vz;
      base[i * 3] = r; base[i * 3 + 1] = g; base[i * 3 + 2] = b; age[i] = 0; life[i] = l;
    },
    update(dt, drift) {
      for (let i = 0; i < N; i++) {
        if (age[i] > life[i]) { if (col[i * 3] !== 0 || col[i * 3 + 1] !== 0) { col[i * 3] = col[i * 3 + 1] = col[i * 3 + 2] = 0; } continue; }
        age[i] += dt;
        const k = age[i] / life[i], f = k < 0.15 ? k / 0.15 : (1 - k) * (1 - k) * 1.4, tw = 0.75 + 0.25 * Math.sin(age[i] * 30 + i);
        vel[i * 3] *= 1 - dt * 0.8; vel[i * 3 + 1] = vel[i * 3 + 1] * (1 - dt * 0.8) - dt * 0.5; vel[i * 3 + 2] *= 1 - dt * 0.8;
        pos[i * 3] += (vel[i * 3] - drift) * dt; pos[i * 3 + 1] += vel[i * 3 + 1] * dt; pos[i * 3 + 2] += vel[i * 3 + 2] * dt;
        const a = Math.max(0, f) * tw;
        col[i * 3] = base[i * 3] * a; col[i * 3 + 1] = base[i * 3 + 1] * a; col[i * 3 + 2] = base[i * 3 + 2] * a;
      }
      geo.attributes.position.needsUpdate = true; geo.attributes.color.needsUpdate = true;
    },
  };
}

/* ---------------- The finale's town: a dark line of roofs, chimneys and pines with a few lit windows ---------------- */

function skyline(kit) {
  const R = kit.rng(77), pts = [[-26, -30], [-26, 0.1]], wins = [];
  let x = -26;
  while (x < 26) {
    const r = R();
    if (r < 0.5) {                     // a cottage: walls, a gable, sometimes a chimney
      const w = 0.8 + R() * 0.6, h = 0.25 + R() * 0.18, g = 0.25 + R() * 0.15, ch = R() < 0.6;
      pts.push([x, h]);
      if (ch) { const cx = x + w * 0.68, cy = h + g * 0.64; pts.push([cx - 0.04, cy + 0.02], [cx - 0.04, cy + 0.2], [cx + 0.08, cy + 0.2], [cx + 0.08, cy - 0.06]); }
      pts.splice(ch ? -4 : pts.length, 0, [x + w / 2, h + g]);
      pts.push([x + w, h], [x + w, 0.1]);
      if (R() < 0.75) wins.push([x + w * 0.3, h * 0.45], [x + w * 0.62, h * 0.45]);
      x += w + R() * 0.15;
    } else if (r < 0.85) {             // a pine in three tiers
      const w = 0.38 + R() * 0.2, h = 0.55 + R() * 0.45;
      for (const [k, q] of [[0, 1], [0.3, 0.75], [0.58, 0.5]]) { pts.push([x + w / 2 - w * q / 2, 0.1 + h * k + 0.02]); pts.push([x + w / 2 - w * q * 0.22, 0.1 + h * k + 0.02]); }
      pts.push([x + w / 2, 0.1 + h]);
      for (const [k, q] of [[0.58, 0.5], [0.3, 0.75], [0, 1]]) { pts.push([x + w / 2 + w * q * 0.22, 0.1 + h * k + 0.02]); pts.push([x + w / 2 + w * q / 2, 0.1 + h * k + 0.02]); }
      pts.push([x + w, 0.1]);
      x += w;
    } else { pts.push([x + 0.4, 0.16], [x + 0.8, 0.1]); x += 0.8; }
  }
  pts.push([26, 0.1], [26, -30]);
  const g = new THREE.Group();
  const dark = new THREE.Mesh(new THREE.ShapeGeometry(new THREE.Shape(pts.map(([a, b]) => new THREE.Vector2(a, b)))), new THREE.MeshBasicMaterial({ color: '#0b1433', fog: false }));
  const lit = new kit.Bag();
  for (const [wx, wy] of wins) lit.add(kit.box(0.09, 0.08, 0.01), '#ffcf7a', { p: [wx, wy, 0.02] });
  g.add(dark);
  if (wins.length) { const lm = lit.mesh({ glow: true }); lm.material = new THREE.MeshBasicMaterial({ vertexColors: true, fog: false }); g.add(lm); }
  g.traverse(o => { o.raycast = () => {}; });
  return g;
}

/* ---------------- Chimney smoke: soft puffs that start at the pot, drift, grow and fade ---------------- */

function softSmoke(ctx, parent, at) {
  const g = new THREE.Group(); g.position.copy(at); parent.add(g);
  const puffs = [0, 1, 2, 3, 4].map(i => {
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: softDot(), color: '#e4eaf7', transparent: true, opacity: 0, depthWrite: false }));
    s.userData.k = i / 5; s.raycast = () => {}; g.add(s); return s;
  });
  ctx.every((dt, t) => {
    for (const s of puffs) {
      const k = (s.userData.k + t * 0.11) % 1;
      s.position.set(k * k * 1.6 + Math.sin(k * 5 + s.userData.k * 9) * 0.12, 0.05 + k * 2.4, 0);
      s.scale.setScalar(0.45 + k * 1.9);
      s.material.opacity = 0.5 * Math.min(1, k * 5) * (1 - k) * (1 - k);
    }
  });
}

/* ---------------- Little houses for the middle and far rows (baked into one mesh per row) ---------------- */

function cottage(kit, bag, lit, x, z, s, wall, roof, door, lights) {
  const C = kit.C, w = 3.6 * s, d = 3.4 * s, h = 2.3 * s, over = 0.3 * s, rise = w * 0.45, hw = w / 2 + over, a = Math.atan2(rise, hw), L = Math.hypot(hw, rise);
  bag.add(kit.box(w + 0.2 * s, 0.3 * s, d + 0.2 * s), C.stone, { p: [x, 0.15 * s, z] });
  bag.add(kit.box(w, h, d), wall, { p: [x, h / 2, z] });
  const gr = rise * (w / 2) / hw;
  for (const sz of [-1, 1]) bag.add(kit.extrude([[-w / 2, 0], [w / 2, 0], [0, gr]], 0.1 * s), wall, { p: [x, h, z + sz * (d / 2 - 0.05 * s)] });
  for (const sd of [-1, 1]) {
    bag.add(kit.box(L, 0.12 * s, d + over * 2), roof, { r: [0, 0, -sd * a], p: [x + sd * hw / 2, h + rise / 2, z] });
    bag.add(kit.rbox(L + 0.14 * s, 0.26 * s, d + over * 2 + 0.12 * s, 0.1 * s), C.snow, { r: [0, 0, -sd * a], p: [x + sd * (hw / 2 + Math.sin(a) * 0.17 * s), h + rise / 2 + Math.cos(a) * 0.17 * s, z] });
  }
  const cx = x + w * 0.24, cy = h + rise * (1 - (w * 0.24) / hw);
  bag.add(kit.box(0.45 * s, 1.2 * s, 0.45 * s), C.brick, { p: [cx, cy + 0.35 * s, z - d * 0.15] });
  bag.add(kit.rbox(0.6 * s, 0.18 * s, 0.6 * s, 0.06 * s), C.snow, { p: [cx, cy + 1.0 * s, z - d * 0.15] });
  const f = z + d / 2;
  bag.add(kit.box(0.75 * s, 1.35 * s, 0.08 * s), door, { p: [x, 0.3 * s + 0.67 * s, f + 0.03 * s] });
  for (const sx of [-1, 1]) {
    lit.add(kit.box(0.62 * s, 0.62 * s, 0.05 * s), C.warm, { p: [x + sx * w * 0.3, 1.45 * s, f + 0.03 * s] });
    bag.add(kit.box(0.8 * s, 0.1 * s, 0.14 * s), C.snow, { p: [x + sx * w * 0.3, 1.1 * s, f + 0.06 * s] });
  }
  lit.add(kit.box(0.42 * s, 0.42 * s, 0.05 * s), C.warmHot, { p: [x, h + gr * 0.38, f + 0.03 * s] });
  if (lights) {
    const cols = [C.red, C.gold, C.green, '#7fd0ff', C.pink];
    for (let i = 1; i < 10; i++) {
      const k = i / 10, px = -hw + 2 * hw * k, py = h + rise * (1 - Math.abs(px) / hw) - 0.06 * s;
      lit.add(kit.sph(0.07 * s, 5, 4), cols[i % cols.length], { p: [x + px, py, f + over + 0.05 * s] });
    }
  }
}
// A row of the village: cottages, pines and snowy hills spread over `len` metres (x from 0 to len).
function villageRow(kit, { len, z0, z1, n, s0, s1, trees, hills, seed, lights }) {
  const C = kit.C, R = kit.rng(seed), bag = new kit.Bag(), lit = new kit.Bag();
  const WALLS = ['#b0503a', '#3f6fb0', '#2f7d60', '#d39a3a', '#7b5cd6', '#c4553f', '#3d8f9c', '#e6dcc4'];
  const ROOFS = [C.woodDark, '#4a3a5a', '#5a3a2a'], DOORS = [C.greenDark, C.redDark, '#14254a'];
  for (let i = 0; i < n; i++) {
    const x = (i + 0.2 + R() * 0.6) * len / n, z = z0 + R() * (z1 - z0), s = s0 + R() * (s1 - s0);
    cottage(kit, bag, lit, x, z, s, WALLS[Math.floor(R() * WALLS.length)], ROOFS[i % ROOFS.length], DOORS[i % DOORS.length], lights && R() < 0.6);
  }
  for (let i = 0; i < trees; i++) {
    const x = R() * len, z = z0 - 3 + R() * (z1 - z0 + 4), h = 3 + R() * 4;
    bag.parts.push(kit.pineGeo(h, Math.floor(R() * 9) + 1).rotateY(R() * 6).translate(x, 0, z));
  }
  for (let i = 0; i < hills; i++) {
    const x = (i + R()) * len / hills, z = z1 - 4 - R() * 10;
    bag.add(kit.sph(1, 14, 7), i % 2 ? '#e9f0fb' : '#dde7f7', { s: [9 + R() * 8, 2.5 + R() * 3, 5 + R() * 3], p: [x, -0.4, z] });
  }
  const geo = bag.geometry(), lgeo = lit.geometry();
  const copies = [0, 1].map(() => {
    const g = new THREE.Group();
    const m = new THREE.Mesh(geo, kit.VCOL); m.receiveShadow = true; m.raycast = () => {};
    const l = new THREE.Mesh(lgeo, kit.VCOL_GLOW); l.raycast = () => {};
    g.add(m, l); return g;
  });
  return copies;
}

/* ---------------- The whole scene ---------------- */

function build(ctx) {
  const { kit, root, world } = ctx, C = kit.C, V = THREE.Vector3;
  ctx.mood('night', { moon: null, snow: 0.2, fogNear: 90, fogFar: 460 });
  ctx.shadows(-1, -3, 15);
  const light0 = { hemi: world.hemi.intensity, sun: world.sun.intensity };
  ctx.onCancel(() => { world.hemi.intensity = light0.hemi; world.sun.intensity = light0.sun; });

  // S is the ride's state, read and changed by the script below and by the frame loop.
  const S = {
    s: 0, v: 7, mode: 'cruise', cruise: 7, goal: 0,       // the street scrolls by s metres (cruise: steady; drive: to goal and stop)
    steer: 'hold', holdY: HB, y: HB, vy: 0,               // the sleigh's height: 'free' follows the finger (or the stars in tests)
    cam: 'follow', camY: HB, surge: 0, caught: 0, trail: 1, sweep: null,
  };

  /* ----- Sky things and the ground ----- */
  const moon = moonSprite(); moon.position.set(...MOON0); moon.scale.setScalar(118); root.add(moon);
  const moonGlow = kit.glow('#c9d8ff', 420, 0.22); moonGlow.position.copy(moon.position).add(new V(0, 0, -5)); moonGlow.renderOrder = -7; root.add(moonGlow);
  const ground = kit.snowGround({ size: 900, seg: 2, height: () => 0 }); ground.raycast = () => {}; root.add(ground);
  const mts = kit.mountains({ r: 300, h: 46, n: 22, from: -1.45, to: 1.5, seed: 5 }); mts.material = new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true }); root.add(mts);

  /* ----- The village rows behind the street ----- */
  const mid = villageRow(kit, { len: LM, z0: -17, z1: -27, n: 8, s0: 1.0, s1: 1.35, trees: 34, hills: 5, seed: 21, lights: true });
  const far = villageRow(kit, { len: LF, z0: -42, z1: -64, n: 14, s0: 1.0, s1: 1.4, trees: 70, hills: 8, seed: 42, lights: false });
  for (const g of [...mid, ...far]) root.add(g);

  /* ----- The street: eight cosy houses recycled, with lamps and pines ----- */
  const HOUSE_COLS = [['#b0503a', C.greenDark], ['#3f6fb0', C.redDark], ['#2f7d60', C.redDark], ['#d39a3a', '#14254a'], ['#7b5cd6', C.greenDark], ['#c4553f', '#14254a'], ['#3d8f9c', C.redDark], ['#e3d6b8', C.greenDark]];
  const R = kit.rng(7), houses = [];
  for (let j = 0; j < NH; j++) {
    const w = 4.5 + R() * 1.1, d = 4.2 + R() * 0.7, h = 2.5 + R() * 0.45, [color, door] = HOUSE_COLS[j];
    const g = kit.cabin({ w, d, h, color, door });
    g.position.set(0, 0, HZ); root.add(g);
    const y0 = h + 0.3, rise = w * 0.42, over = 0.4, gr = rise * (w / 2) / (w / 2 + over);
    const lit = g.children[1]; lit.material = new THREE.MeshBasicMaterial({ vertexColors: true });
    const glows = g.children.filter(o => o.isSprite), glow0 = glows.map(o => o.material.opacity);
    const plateG = new THREE.Group(); plateG.position.set(0, y0 + gr * 0.6, d / 2 + 0.24); g.add(plateG);
    const plate = kit.label('00', { h: 0.95, color: C.night, bg: '#fffaf0', border: C.gold, round: 0.7 }); plateG.add(plate); plateG.visible = false;
    softSmoke(ctx, g, g.userData.chimney);
    houses.push({ g, w, d, h, lit, glows, glow0, plateG, plate, chim: g.userData.chimney.clone(), front: d / 2,
      roofY: x => y0 + rise * (1 - Math.abs(x) / (w / 2 + over)) + 0.42, ridge: y0 + rise + 0.4 });
  }
  const lamps = [];
  for (let j = 0; j < NH; j++) { const l = kit.lamp(2.8); l.userData.bx = j * SP + SP / 2 + (R() - 0.5) * 2; l.position.z = -1.3; root.add(l); lamps.push(l); }
  const treeList = [], treeBase = [];
  for (let j = 0; j < NH; j++) {
    treeList.push({ x: 0, z: HZ - 7 - R() * 3, h: 4.6 + R() * 1.4, rot: R() * 6 }, { x: 0, z: HZ - 4.5 - R() * 2, h: 3.2 + R() * 1.2, rot: R() * 6 }, { x: 0, z: -1.8, h: 2 + R() * 0.6, rot: R() * 6 });
    treeBase.push(j * SP + 5 + R() * 3, j * SP + 10 + R() * 2, j * SP + SP / 2 + 1.4);
  }
  const trees = kit.forest(treeList, 9); trees.frustumCulled = false; root.add(trees);
  const _o = new THREE.Object3D();

  /* ----- The sleigh, its riders and the team ----- */
  const rig = new THREE.Group(); rig.position.set(0, HB, 0); root.add(rig);
  const sleigh = kit.sleigh(); rig.add(sleigh);
  const santa = ctx.figure('santa', { parent: sleigh, pose: 'ride', face: Math.PI / 2 }); santa.group.position.set(0.42, 0.94, -0.27);
  const finn = ctx.figure('finn', { parent: sleigh, pose: 'sit', face: Math.PI / 2 }); finn.group.position.set(0.48, 0.94, 0.34);
  const cushion = new THREE.Mesh(kit.rbox(0.5, 0.3, 0.62, 0.1), kit.mat(C.green)); cushion.position.set(-0.55, 0.62, 0.22); sleigh.add(cushion);
  const zeb = ctx.figure('zeb', { parent: sleigh, pose: 'sit', face: Math.PI / 2 }); zeb.group.position.set(-0.52, 0.77, 0.22);
  const sack = kit.sack({ s: 0.95 }); sack.position.set(SACK_X, 0.48, -0.28); sack.rotation.y = 0.4; sleigh.add(sack);
  for (const [i, x, z, s] of [[3, -1.3, 0.38, 0.34], [5, -0.95, 0.42, 0.26]]) { const p = kit.present({ i, w: s, h: s * 0.85, d: s }); p.position.set(x, 0.5, z); p.rotation.y = i; sleigh.add(p); }
  const SACK_TOP = new V(SACK_X, 1.45, -0.28);
  const TEAM = [[3.8, 0.52], [3.8, -0.52], [6.0, 0.52], [6.0, -0.52]];
  const deer = TEAM.map(([x, z], i) => {
    const r = ctx.reindeer({ parent: rig, harness: true, face: Math.PI / 2, mode: 'gallop' });
    r.group.position.set(x, 0.15, z); r.bx = r.x0 = x; r.bz = z; r.ph = i * 1.7 + (i > 1 ? 0.6 : 0);
    return r;
  });
  // The reins (brown) and traces (red) between the sleigh and the team: thin rods, one instanced mesh.
  // Traces run from the hitch along each reindeer's outer flank to its collar; the reins run from Father Christmas's
  // hands over the backs to the top of each collar. Each span sags a little and is drawn as a few short rods.
  const NSEG = 3, NTR = 2 * 4 * NSEG, NRE = 2 * 2 * NSEG;
  const reins = new THREE.InstancedMesh(kit.T(kit.cyl(1, 1, 1, 6), { p: [0, 0.5, 0] }), new THREE.MeshLambertMaterial({ color: '#ffffff' }), NTR + NRE);
  reins.frustumCulled = false; reins.raycast = () => {};
  const cRed = new THREE.Color('#b8322b'), cBrown = new THREE.Color('#6b3b22');
  for (let i = 0; i < NTR + NRE; i++) reins.setColorAt(i, i < NTR ? cRed : cBrown);
  root.add(reins);
  const UP = new V(0, 1, 0), _a = new V(), _b = new V(), _c = new V(), _d = new V(), _q = new THREE.Quaternion(), _sc = new V(), _m = new THREE.Matrix4();
  const rod = (i, a, b, r) => {
    _d.subVectors(b, a); const len = Math.max(0.001, _d.length()); _d.multiplyScalar(1 / len);
    _q.setFromUnitVectors(UP, _d); _sc.set(r, len, r); _m.compose(a, _q, _sc); reins.setMatrixAt(i, _m);
  };
  const _p0 = new V(), _p1 = new V(), _e = new V(), _f = new V();
  const along = (a, b, t, sag, out) => { out.lerpVectors(a, b, t); out.y -= sag * 4 * t * (1 - t); return out; };
  const span = (i, a, b, r, sag) => { for (let j = 0; j < NSEG; j++) rod(i + j, along(a, b, j / NSEG, sag, _p0), along(a, b, (j + 1) / NSEG, sag, _p1), r); return i + NSEG; };
  const hitch = sleigh.userData.hitch || new V(2.25, 0.7, 0);
  const updateReins = () => {
    let i = 0;
    for (let k = 0; k < 2; k++) {
      const rear = deer[k], front = deer[k + 2], out = -Math.sign(rear.bz || 1) * 0.34;   // deer-local x of the outer flank
      // Traces: hitch, beside the rear deer's rump, its collar; then beside the front deer's rump, its collar.
      sleigh.localToWorld(_a.set(hitch.x - 0.05, hitch.y - 0.06, k === 0 ? 0.44 : -0.44));
      rear.chest.localToWorld(_b.set(out, -0.02, -0.5));
      rear.neck.localToWorld(_c.set(out * 0.75, -0.04, 0.06));
      i = span(i, _a, _b, 0.022, 0.06); i = span(i, _b, _c, 0.022, 0.03);
      front.chest.localToWorld(_e.set(out, -0.02, -0.5));
      front.neck.localToWorld(_f.set(out * 0.75, -0.04, 0.06));
      i = span(i, _c, _e, 0.02, 0.08); i = span(i, _e, _f, 0.02, 0.03);
    }
    for (let k = 0; k < 2; k++) {
      const rear = deer[k], front = deer[k + 2];
      santa.handP.localToWorld(_a.set(0, 0, 0));
      rear.neck.localToWorld(_b.set(0, 0.24, 0.02));
      front.neck.localToWorld(_c.set(0, 0.24, 0.02));
      i = span(i, _a, _b, 0.016, 0.1); i = span(i, _b, _c, 0.016, 0.05);
    }
    reins.instanceMatrix.needsUpdate = true;
  };

  /* ----- Sparkles, snow rushing by, stars ----- */
  const spark = sparkles(520, 0.32); root.add(spark.pts);
  const NS = 260, snowPos = new Float32Array(NS * 3), snowSp = new Float32Array(NS);
  const SR = kit.rng(3);
  for (let i = 0; i < NS; i++) { snowPos.set([-16 + SR() * 40, HB - 8 + SR() * 18, -6 + SR() * 18], i * 3); snowSp[i] = 0.6 + SR() * 0.8; }
  const snowGeo = new THREE.BufferGeometry(); snowGeo.setAttribute('position', new THREE.BufferAttribute(snowPos, 3));
  const snow = new THREE.Points(snowGeo, new THREE.PointsMaterial({ size: 0.13, map: softDot(), transparent: true, opacity: 0.85, depthWrite: false, color: '#eef4ff' }));
  snow.frustumCulled = false; root.add(snow);

  const starGeo = kit.starGeo(0.46, 0.2, 0.16), starMat = kit.mat('#ffd54a', { glow: true });
  const stars = Array.from({ length: 7 }, (_, i) => {
    const g = new THREE.Group(), mesh = new THREE.Mesh(starGeo, starMat), gl = kit.glow('#ffd36b', 2.6, 0.75);
    g.add(mesh, gl); g.visible = false; root.add(g);
    return { g, mesh, gl, on: false, caught: false, sx: 0, y: 0, k: i * 1.3 };
  });
  const SRand = kit.rng(11);
  const spawnStars = (from, to) => {
    const n = 5, a = from + 20, b = Math.max(a + 10, to - 6), ph = SRand() * 6;
    for (let i = 0; i < n; i++) {
      const st = stars.find(x => !x.on); if (!st) break;
      st.on = true; st.caught = false; st.sx = a + (b - a) * i / (n - 1);
      st.y = HB + 1.0 + clamp(Math.sin(ph + i * 1.25) * 2.1 + (SRand() - 0.5) * 0.8, -2.2, 2.5);
      st.g.visible = true; st.g.scale.setScalar(1); st.mesh.scale.setScalar(1); st.gl.material.opacity = 0.75;
    }
  };
  const catchStar = st => {
    st.caught = true; S.caught++; ctx.sfx('star');
    const p = st.g.position;
    for (let i = 0; i < 26; i++) { const a = Math.random() * 6.28, sp = 1.5 + Math.random() * 2.5; spark.emit(p.x, p.y, p.z, Math.cos(a) * sp, Math.sin(a) * sp, (Math.random() - 0.5) * 2, 0.7 + Math.random() * 0.6, 1, 0.85, 0.4); }
    ctx.tween(0.35, e => { st.g.scale.setScalar(1 + e * 0.9); st.mesh.scale.setScalar(Math.max(0.001, 1 - e)); st.gl.material.opacity = 0.75 * (1 - e); }, 'out').then(() => { st.g.visible = false; });
  };

  /* ----- The frame loop ----- */
  const ray = new THREE.Raycaster(), ndc = new THREE.Vector2(), PLANE = new THREE.Plane(new V(0, 0, 1), 0), hit = new V();
  const camPos = [0, 0, 0], camTgt = [0, 0, 0];
  let emitAcc = 0;
  // Upright screens keep the same width of scene, so the camera comes in closer there to keep the team big.
  const near = () => ((world.w || 16) / (world.h || 10) < 1 ? 0.8 : 1);
  const followView = y => {
    const k = near();
    camTgt[0] = FOLLOW.tx; camTgt[1] = y + FOLLOW.down; camTgt[2] = FOLLOW.tz;
    camPos[0] = camTgt[0] + (FOLLOW.x - FOLLOW.tx) * k; camPos[1] = camTgt[1] + (FOLLOW.up - FOLLOW.down) * k; camPos[2] = camTgt[2] + (FOLLOW.z - FOLLOW.tz) * k;
  };
  followView(HB); ctx.view(camPos, camTgt, 36);

  ctx.every((dt, t) => {
    if (dt <= 0) return;
    // The street scrolls.
    if (S.mode === 'cruise') S.v = damp(S.v, S.cruise, dt, 1.2);
    else if (S.mode === 'drive') {
      const rem = S.goal - S.s, vmax = Math.min(CRUISE * (1 + S.surge * 0.25), Math.sqrt(2 * DEC * Math.max(0, rem)));
      S.v = Math.min(vmax, S.v + ACC * dt);
      if (rem < 0.01) { S.v = 0; S.s = S.goal; }
    } else S.v = damp(S.v, 0, dt, 3);
    S.s += S.v * dt; if (S.mode === 'drive' && S.s > S.goal) S.s = S.goal;
    const s = S.s;
    for (let j = 0; j < NH; j++) {
      houses[j].g.position.x = wrapX(j * SP - s, LN, WC - LN / 2);
      lamps[j].position.x = wrapX(lamps[j].userData.bx - s, LN, WC - LN / 2);
    }
    for (let i = 0; i < treeList.length; i++) {
      const tl = treeList[i]; _o.position.set(wrapX(treeBase[i] - s, LN, WC - LN / 2), 0, tl.z); _o.rotation.y = tl.rot; _o.scale.setScalar(tl.h); _o.updateMatrix(); trees.setMatrixAt(i, _o.matrix);
    }
    trees.instanceMatrix.needsUpdate = true;
    for (let i = 0; i < 2; i++) { mid[i].position.x = wrapX(i * LM - s, 2 * LM, WC - 1.5 * LM); far[i].position.x = wrapX(i * LF - s, 2 * LF, WC - 1.5 * LF); }

    // The sleigh's height: the finger (or the next star in tests), else back to the middle.
    let ty = S.holdY;
    if (S.steer === 'free') {
      ty = HB;
      if (ctx.auto) {
        let best = null;
        for (const st of stars) if (st.on && !st.caught && st.sx - s > -1.5 && (!best || st.sx < best.sx)) best = st;
        if (best) ty = clamp(best.y - 1.0, LOW, HIGH);
      } else if (ctx.pointer.down) {
        ndc.set(ctx.pointer.x, ctx.pointer.y); ray.setFromCamera(ndc, world.camera);
        if (ray.ray.intersectPlane(PLANE, hit)) ty = clamp(hit.y - 1.0, LOW, HIGH);
      }
    }
    const y0 = S.y; S.y = damp(S.y, ty, dt, S.steer === 'free' ? 3.2 : 1.8); S.vy = damp(S.vy, (S.y - y0) / dt, dt, 8);
    rig.position.y = S.y + Math.sin(t * 2.1) * 0.09;
    rig.rotation.z = clamp(S.vy * 0.045, -0.13, 0.13) + Math.sin(t * 1.6) * 0.016 + S.surge * 0.03;
    rig.rotation.x = Math.sin(t * 1.1) * 0.015;
    if (S.sweep) rig.position.x = S.sweep.x;
    // The team bobs; Zeb's bells make it surge forward.
    S.surge = Math.max(0, S.surge - dt * 0.9);
    for (let i = 0; i < 4; i++) {
      const r = deer[i];
      r.group.position.set(r.bx + S.surge * (i > 1 ? 0.45 : 0.3), 0.15 + Math.sin(t * 4.4 + r.ph) * 0.07 + (r.lift || 0), r.bz);
      if (S.surge > 0) r.update(dt * S.surge * 1.3);
    }
    rig.updateMatrixWorld(true);
    updateReins();

    // Stars: caught when they pass through the team at its height.
    const cy = rig.position.y + 1.0;
    for (const st of stars) {
      if (!st.on) continue;
      const x = st.sx - s;
      st.g.position.set(x, st.y + Math.sin(t * 2 + st.k) * 0.12, 0.1);
      st.mesh.rotation.y = Math.atan2(world.camera.position.x - x, world.camera.position.z) + Math.sin(t * 2.2 + st.k) * 0.4;     // face the camera, with a wobble
      if (!st.caught && x > rig.position.x - 1.9 && x < rig.position.x + 7 && Math.abs(st.y - cy) < 1.15) catchStar(st);
      if (x < -30) { st.on = false; st.g.visible = false; }
    }

    // The sparkle trail from the runners: brighter with every star caught.
    const rate = (22 + Math.min(S.caught, 30) * 5) * (0.35 + 0.65 * Math.min(1, S.v / CRUISE)) * S.trail;
    emitAcc += rate * dt;
    while (emitAcc >= 1) {
      emitAcc -= 1;
      const side = Math.random() < 0.5 ? 0.56 : -0.56;
      sleigh.localToWorld(_a.set(-1.75 + Math.random() * 0.3, 0.05, side));
      const gold = Math.random() < 0.75, warm = gold ? [1, 0.8, 0.38] : (Math.random() < 0.5 ? [0.75, 0.9, 1] : [1, 0.6, 0.8]);
      spark.emit(_a.x, _a.y, _a.z, -0.4 - Math.random() * 0.8, (Math.random() - 0.6) * 0.5, (Math.random() - 0.5) * 0.5, 0.9 + Math.random() * 0.9, ...warm);
    }
    spark.update(dt, S.v);

    // Snowflakes rushing past.
    const rush = S.v + 1.2;
    for (let i = 0; i < NS; i++) {
      let x = snowPos[i * 3] - rush * snowSp[i] * dt, y = snowPos[i * 3 + 1] - 0.7 * dt * snowSp[i];
      if (x < -16) x += 40; if (y < S.y - 8) y += 18; if (y > S.y + 10) y -= 18;
      snowPos[i * 3] = x; snowPos[i * 3 + 1] = y;
    }
    snowGeo.attributes.position.needsUpdate = true;

    // The camera rides along, following the sleigh's height a little.
    if (S.cam === 'follow') { S.camY = damp(S.camY, HB + (S.y - HB) * 0.42, dt, 2.2); followView(S.camY); ctx.view(camPos, camTgt, 36); }
  });

  return { near, S, rig, sleigh, santa, finn, zeb, deer, houses, stars, spark, moon, moonGlow, spawnStars, followView, camPos, camTgt, SACK_TOP, light0 };
}

export async function play(ctx) {
  const { kit, ui, root, world } = ctx, C = kit.C, V = THREE.Vector3;
  const W = ctx._ride || build(ctx), { S, rig, sleigh, santa, deer, houses, spark } = W;
  const P = ctx.params, level = ctx.level || 1;
  const QK = () => ctx.auto && !P.has('slow');      // tests rush the animations (&slow keeps them, for screenshots)
  const list = makeHouses(ctx.rand, level);
  const first = clamp((+P.get('debughouse') || 1) - 1, 0, 5);

  /* ----- Zeb's bells: always there, always safe ----- */
  const ring = () => {
    ctx.sfx('jingles'); S.surge = 1;
    for (const r of deer) {
      r.neck.getWorldPosition(_v);
      for (let i = 0; i < 12; i++) { const a = Math.random() * 6.28; spark.emit(_v.x, _v.y, _v.z, Math.cos(a) * 2.2, 1 + Math.random() * 2, Math.sin(a) * 2.2, 0.8 + Math.random() * 0.5, 1, 0.88, 0.5); }
    }
  };
  const _v = new V();
  const bell = ui.button('', { kind: 'zeb', round: true, pos: 'bl', icon: 'bell', onTap: ring });

  /* ----- Helpers ----- */
  const sStop = (k, H) => k * SP + H.chim.x - CHIM_X;
  let lastSlot = 0;
  const nextSlot = H0 => { let k = lastSlot + 3; while (sStop(k, houses[k % NH]) - S.s < 44) k++; lastSlot = k; return k; };
  const dimHouse = (H, on) => {
    H.lit.material.color.setRGB(on ? 1 : 0.1, on ? 1 : 0.12, on ? 1 : 0.26);
    H.glows.forEach((g, i) => { g.material.opacity = on ? H.glow0[i] : 0.04; });
  };
  const toFollow = async (sec = 1.1) => {
    S.camY = HB + (S.holdY - HB) * 0.42; W.followView(S.camY);
    await ctx.flyTo(W.camPos, W.camTgt, sec, 36); S.cam = 'follow';
  };
  const fly = async (k, H) => {
    S.mode = 'drive'; S.goal = sStop(k, H); S.steer = 'free';
    W.spawnStars(S.s, S.goal);
    ctx.music('jingle');
    await ctx.until(() => S.goal - S.s < 15);
    S.steer = 'hold'; S.holdY = H.chim.y + HOVER;
    await ctx.until(() => S.s >= S.goal - 0.001);
    ctx.music(null);
  };
  const disposeObj = o => { o.parent?.remove(o); o.traverse(n => { if (n.geometry) n.geometry.dispose(); if (n.material && !n.material.userData.shared) { n.material.map?.dispose(); n.material.dispose(); } }); };

  /* ----- Opening ----- */
  if (P.has('debugmoon')) { await finale(); return; }
  S.mode = 'cruise'; S.cruise = 7;
  await ui.card(OPEN, { who: 'santa', button: 'Fly!' });
  bell.pulse();
  if (P.has('debugzeb')) await zebTurn();

  /* ----- Six houses ----- */
  let prevH = null;
  for (let i = first; i < 6; i++) {
    const q = list[i], k = nextSlot(), H = houses[k % NH];
    // Only the house we are flying to has a number plate (and windows still dark); the one just visited keeps its own.
    for (const o of houses) if (o !== H && o !== prevH) { o.plateG.visible = false; dimHouse(o, true); }
    prevH = H;
    // A fresh plate each time: a label's canvas cannot change size once it is on the GPU.
    disposeObj(H.plate); H.plate = kit.label(q.n, { h: 0.95, color: C.night, bg: '#fffaf0', border: C.gold, round: 0.7 }); H.plateG.add(H.plate);
    H.plateG.visible = true; H.plateG.scale.setScalar(1); dimHouse(H, false);
    if (i === first) ui.prompt(STEER, { who: 'santa' });
    else if (i === 5) ui.prompt(LAST, { who: 'santa' });
    S.cam = 'follow';
    await fly(k, H);
    ui.prompt(null);
    await house(q, H);
    if (i === 2 && !P.has('debugzeb')) await zebTurn();
  }
  await finale();

  /* ----- One house ----- */
  async function house(q, H) {
    S.cam = 'free';
    const hx = H.g.position.x, view = up => {
      // Everything at once in the top two thirds: the house and its plate, the chimney, the sleigh and the presents.
      const k = 1, tg = [hx + 3.4, H.chim.y + 0.35 + up, -2];      // the whole wide row is needed here, upright too
      return ctx.flyTo([tg[0] + 3.4 * k, tg[1] + 2.6 * k, tg[2] + 23.5 * k], tg, 1.1, 36);
    };
    await view(0);
    ctx.sfx('bell');
    ctx.tween(0.5, e => H.plateG.scale.setScalar(1 + e * 0.35), 'back');

    // Three presents rise out of the sack, each with a sum on its tag.
    const cols = ctx.rand.shuffle(PRESENT_IX).slice(0, 3);
    // They float in a row just behind the sleigh, over the roof, far enough apart that the tags never touch.
    const HOME = [new V(-8.2, 1.0, 0.2), new V(-5.6, 1.0, 0.2), new V(-3.0, 1.0, 0.2)];
    const gifts = q.choices.map((e, i) => {
      const [col] = kit.PRESENT_COLOURS[cols[i]];
      const p = kit.present({ i: cols[i], w: 0.74, h: 0.62, d: 0.74 });
      const tag = kit.label(e.label, { h: e.nums.length > 2 ? 0.74 : 0.86, color: C.night, bg: '#fffaf0', border: col, round: 0.8 });
      tag.position.set(0, 0.62 + 0.58, 0.05); p.add(tag);
      p.position.copy(W.SACK_TOP); p.scale.setScalar(0.001); sleigh.add(p);
      return { p, tag, e, col, home: HOME[i] };
    });
    for (const g of gifts) {
      ctx.sfx('pop');
      ctx.tween(0.45, e => g.p.scale.setScalar(Math.max(0.001, e)), 'back');
      ctx.hop(g.p, g.home, QK() ? 0.2 : 0.55, 0.5);
      await ctx.wait(QK() ? 0.05 : 0.25);
    }
    await ctx.wait(QK() ? 0.2 : 0.5);
    const bob = ctx.every((dt, t) => { for (let i = 0; i < 3; i++) { const g = gifts[i]; if (g.p.parent !== sleigh || g.busy) continue; g.p.position.y = g.home.y + Math.sin(t * 2.4 + i * 2) * 0.06; g.p.rotation.y = Math.sin(t * 1.3 + i) * 0.18; } });

    // Help: the house number as dots above the house, then each tag counted out.
    let houseBoard = null;
    const boards = [];
    const help = async taps => {
      if (!houseBoard) {
        houseBoard = dotBoard(0.95); houseBoard.userData.draw(q.n, Array(q.n).fill('#e0a41c'));
        houseBoard.position.set(-1.25 - (q.n > 10 ? 0.5 : 0), H.chim.y + 0.15, H.front + 0.3); H.g.add(houseBoard);
        const sx = houseBoard.scale.x, sy = houseBoard.scale.y; ctx.sfx('pop');
        ctx.tween(0.35, e => houseBoard.scale.set(Math.max(0.001, sx * e), Math.max(0.001, sy * e), 1), 'back');
      }
      if (taps === 1) { await ctx.say(dotsFor(q.n)); return; }
      ctx.say(COUNT);
      if (!boards.length) await view(0.75);
      for (const g of gifts) {
        if (g.board) continue;
        const cells = sumCells(g.e), total = cells.length, b = dotBoard(0.6);
        b.position.set(0, 0.62 + 0.58 + 0.82, 0.06); g.p.add(b); g.board = b; boards.push(b);
        for (let i = 1; i <= total; i++) { b.userData.draw(total, cells.slice(0, i)); ctx.sfx('count'); await ctx.wait(QK() ? 0.01 : 0.11); }
        await ctx.wait(QK() ? 0.05 : 0.35);
      }
    };
    const toWorld = obj => { root.attach(obj); };
    const backToSleigh = async g => {
      const to = sleigh.localToWorld(g.home.clone());
      await ctx.hop(g.p, to, QK() ? 0.2 : 1.1, 0.8);
      sleigh.attach(g.p); g.p.position.copy(g.home); g.p.rotation.set(0, 0, 0);
    };
    // A wrong pick: that present drops onto the roof, bounces off and floats back up to the sleigh.
    const onWrong = async v => {
      const g = gifts[v]; g.busy = true; toWorld(g.p);
      const lx = -H.w * 0.24, land = new V(H.g.position.x + lx, H.roofY(lx) + 0.02, HZ + 0.4);
      ctx.sfx('whoosh');
      await ctx.hop(g.p, land, QK() ? 0.2 : 0.75, 0.4);
      ctx.sfx('boing'); ctx.puff(land.clone().setY(land.y + 0.1), { n: 6, size: 0.14 });
      const off = land.clone().add(new V(-1.4, 0.9, 0.3));
      ctx.tween(QK() ? 0.2 : 0.6, e => { g.p.rotation.z = e * 0.9; }, 'out');
      await ctx.hop(g.p, off, QK() ? 0.2 : 0.6, 1.1);
      const said = (async () => { await ctx.say(g.e.speech); await ctx.say(thisIs(q.n)); })();
      ctx.tween(QK() ? 0.2 : 0.8, e => { g.p.rotation.z = 0.9 * (1 - e); }, 'inOut');
      await backToSleigh(g);
      await said;
      g.busy = false;
    };
    if (P.get('debughelp')) { await help(1); if (+P.get('debughelp') > 1) await help(2); }
    if (P.has('debugwrong')) { const v = q.choices.findIndex(e => e !== q.right); await onWrong(v); }

    await ui.quiz(askFor(q.n), q.choices.map((e, i) => ({ label: e.label, value: i, color: gifts[i].col })), q.correct, { who: 'santa', help, onWrong });

    // Right: down the chimney it goes, the house lights up, and Father Christmas laughs.
    bob();
    const g = gifts[q.correct]; g.busy = true; toWorld(g.p);
    const pot = new V(H.g.position.x + H.chim.x, H.chim.y + 0.1, HZ + H.chim.z);
    ctx.sfx('whoosh');
    // It swoops out in front of the sleigh (so nothing hides it) and drops in from above.
    { const a = g.p.position.clone(), b = pot.clone().add(new V(0, 0.75, 0)), c = new V((a.x + b.x) / 2 - 0.4, Math.max(a.y, b.y) + 1.2, 3.2);
      await ctx.tween(QK() ? 0.25 : 1.2, (e, k) => { const u = 1 - e; g.p.position.set(u * u * a.x + 2 * u * e * c.x + e * e * b.x, u * u * a.y + 2 * u * e * c.y + e * e * b.y, u * u * a.z + 2 * u * e * c.z + e * e * b.z); g.p.rotation.y = e * 4; }, 'inOut'); }
    await ctx.tween(QK() ? 0.1 : 0.35, e => { g.p.position.y = pot.y + 0.75 - e * 1.0; g.p.scale.setScalar(Math.max(0.001, 1 - e * 0.85)); }, 'in');
    g.p.visible = false;
    ctx.sfx('sparkle');
    const flash = kit.glow('#ffe2a0', 0.5, 0.95); flash.position.copy(pot).add(new V(0, 0.4, 0.4)); root.add(flash);
    ctx.tween(0.9, (e, k) => { flash.scale.setScalar(0.5 + e * 6); flash.material.opacity = 0.95 * (1 - k); }, 'out').then(() => disposeObj(flash));
    for (let i = 0; i < 90; i++) { const a = Math.random() * 6.28, sp = 1 + Math.random() * 2.4; spark.emit(pot.x, pot.y + 0.3, pot.z, Math.cos(a) * sp * 0.6, 1.5 + Math.random() * 3, Math.sin(a) * sp * 0.6, 1 + Math.random() * 0.7, 1, 0.82 + Math.random() * 0.18, 0.45); }
    ctx.burst(pot.clone().setY(pot.y + 0.4), { n: 26, star: true, speed: 3.6, size: 0.17, life: 1.5, colors: [C.gold, '#ffffff', C.warm] });
    await ctx.wait(QK() ? 0.05 : 0.35);
    ctx.sfx('ding');
    await ctx.tween(QK() ? 0.1 : 0.6, e => {
      H.lit.material.color.setRGB(0.1 + e * 0.9, 0.12 + e * 0.88, 0.26 + e * 0.74);
      H.glows.forEach((gl, i) => { gl.material.opacity = 0.04 + (H.glow0[i] * 1.6 - 0.04) * e; });
    });
    ctx.tween(1.2, e => H.glows.forEach((gl, i) => { gl.material.opacity = H.glow0[i] * (1.6 - 0.6 * e); }));
    // The other two go back into the sack.
    for (const o of gifts) if (o !== g) { const p = o.p; ctx.hop(p, W.SACK_TOP, 0.45, 0.6).then(() => disposeObj(p)); ctx.tween(0.45, e => p.scale.setScalar(Math.max(0.001, 1 - e)), 'in'); }
    await laugh();
    if (houseBoard) disposeObj(houseBoard);
    disposeObj(g.p);
    ctx.tween(0.4, e => H.plateG.scale.setScalar(1.35 - e * 0.35));
    await toFollow();
  }

  // Father Christmas stands up in the sleigh for a good laugh, then sits back down.
  async function laugh() {
    const f = santa, sit = new V(0.42, 0.94, -0.27), stand = new V(0.98, 0.5, -0.27);
    f.setPose('laugh');
    ctx.tween(0.35, e => f.group.position.lerpVectors(sit, stand, e));
    await ctx.say(HOHO);
    await ctx.wait(QK() ? 0.05 : 0.9);
    f.setPose('ride');
    await ctx.tween(0.35, e => f.group.position.lerpVectors(stand, sit, e));
  }

  /* ----- Zeb counts the reindeer ----- */
  async function zebTurn() {
    S.mode = 'cruise'; S.cruise = 4; S.steer = 'hold'; S.holdY = HB; S.cam = 'free';
    ctx.music(null);
    const y = HB;
    // The two pairs spread apart a little so every reindeer is easy to see and tap.
    ctx.tween(1.0, e => deer.forEach(r => { r.bz = Math.sign(r.bz) * (0.52 + e * 0.78); r.bx = r.x0 + e * (r.x0 > 5 ? 0.7 : -0.1); }));
    const k = W.near();
    await ctx.flyTo([4.6 + 3.4 * k, y + 0.8 + 7.2 * k, 9.6 * k], [4.6, y + 0.8, 0], 1.3, 36);
    const z = await ui.zebTurn(ZEB_Q);
    W.zeb.lookAt(0, 0.1);
    const left = [...deer];
    for (let i = 0; i < 4; i++) {
      const got = await ctx.tapObject(left.map(r => r.group));
      const r = got.userData.reindeer; left.splice(left.indexOf(r), 1);
      ctx.sfx('pop');
      const gl = kit.glow('#ffe7a0', 3.4, 0); gl.position.set(0, 1.0, 0.1); r.group.add(gl); r.glow = gl;
      ctx.tween(0.3, e => { gl.material.opacity = e * 0.8; });
      r.life.tossT = 0;
      ctx.tween(0.6, (e, k) => { r.lift = Math.sin(k * Math.PI) * 0.45; });
      r.neck.getWorldPosition(_v);
      for (let n = 0; n < 16; n++) { const a = Math.random() * 6.28; spark.emit(_v.x, _v.y + 0.3, _v.z, Math.cos(a) * 1.6, 0.5 + Math.random() * 2, Math.sin(a) * 1.6, 0.9, 1, 0.9, 0.55); }
      await ctx.say(WORDS[i] + '.');
    }
    ctx.sfx('jingles');
    await ctx.say('4 reindeer!');
    await ctx.wait(QK() ? 0.1 : 0.6);
    for (const r of deer) { const gl = r.glow; if (gl) ctx.tween(0.6, e => { gl.material.opacity = 0.8 * (1 - e); }).then(() => { r.group.remove(gl); gl.material.dispose(); }); r.glow = null; }
    z.end(); W.zeb.lookAt(0, 0);
    ctx.tween(1.0, e => deer.forEach(r => { r.bz = Math.sign(r.bz) * (1.3 - e * 0.78); r.bx = r.x0 + (1 - e) * (r.x0 > 5 ? 0.7 : -0.1); }));
    S.cruise = 7;
    await toFollow(1.2);
  }

  /* ----- The finale: across the face of the moon ----- */
  async function finale() {
    S.mode = 'cruise'; S.cruise = 6; S.steer = 'hold'; S.cam = 'free';
    for (const st of W.stars) { st.on = false; st.g.visible = false; }
    ui.prompt(null);
    ctx.music('jingle');
    const Yf = HB + 15, el = 0.3, az = 0.16;
    const dir = new V(Math.sin(az) * Math.cos(el), Math.sin(el), -Math.cos(az) * Math.cos(el));
    const centre = new V(2.4, Yf + 1.0, 0);
    const cam = centre.clone().addScaledVector(dir, -62);
    // Up, up and away, and out of the picture to the left.
    S.holdY = Yf;
    ctx.sfx('whoosh');
    S.sweep = { x: 0 };
    ctx.tween(2.6, e => { S.sweep.x = -e * 26; }, 'in');
    await ctx.flyTo([10, HB + 6, 22], [2, HB + 9, -6], 1.4, 36);
    // The moon comes to sit right behind the middle of the shot.
    W.moon.position.copy(centre).addScaledVector(dir, 340); W.moon.scale.setScalar(104);
    W.moonGlow.position.copy(W.moon.position).addScaledVector(dir, 5);
    // The northern lights lift above the moon, and a dark line of roofs and pines closes the bottom of the picture.
    const aur = world.aurora.children, aurY = aur.map(m => m.position.y);
    aur.forEach(m => { m.position.y += 175; });
    ctx.onCancel(() => aur.forEach((m, i) => { m.position.y = aurY[i]; }));
    const look = centre.clone().sub(cam).normalize(), upv = new V(0, 1, 0).addScaledVector(look, -look.y).normalize();
    const town = skyline(kit);
    town.position.copy(cam).addScaledVector(look, 30).addScaledVector(upv, -2.35);
    town.lookAt(town.position.clone().sub(look));
    root.add(town);
    await ctx.flyTo(cam.toArray(), centre.toArray(), 1.4, 12);
    const h0 = world.hemi.intensity, s0 = world.sun.intensity;
    ctx.tween(1.2, e => { world.hemi.intensity = h0 * (1 - e * 0.97); world.sun.intensity = s0 * (1 - e); });
    // The sleigh glides in front of the moon and holds there for a moment, a silhouette.
    S.trail = 1.6;
    await ctx.tween(QK() ? 1 : 4.2, e => { S.sweep.x = -26 + e * 26; }, 'out');
    ctx.sfx('fanfare');
    ring();
    await ctx.say(DONE);
    await ctx.wait(QK() ? 0.2 : 1.2);
    await ui.fact(FACT, { source: FACT_SRC, who: 'santa' });
    // And away into the night.
    ctx.sfx('jingles');
    await ctx.tween(QK() ? 0.3 : 2.2, e => { S.sweep.x = e * e * 34; S.holdY = Yf + e * 4; }, 'lin');
    bell.remove();
  }
}
