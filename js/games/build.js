// The ice block yard: free building, a block at a time, like a tiny Minecraft in the snow.
// Tap the snow to put a block down, tap a block to build on the side you touched. Drag to look round, pinch to
// zoom. The pick swaps to digging blocks out. Ideas (little igloo, big igloo, pyramid, tower, arch) show a faint
// guide to fill in. There is no score and no end: the yard is saved on the tablet and is still there next time.
// Test switches: ?play=build&debugbuild=igloo (fills that idea in), &debugnight, &debugfill=120 (random blocks).
import * as THREE from 'three';
import { el, onTap } from '../core/ui.js';
import { ICON } from '../core/icons.js';

export const meta = {
  id: 'build',
  title: 'Ice block yard',
  blurb: 'Build anything you like out of ice and snow.',
  free: true,
};
export function lines() {
  return ['Tap the snow to put a block down. Tap a block to build on it.', 'Drag to look round.', 'Pick an idea to build, or make up your own.',
    'Fill in the pale blocks.', 'You built it!', 'The yard is full.', 'Tap a block to dig it out.', ...IDEAS.map(i => i.say)];
}

const N = 16, H = 10, S = 0.6, MAX = 1400;
const key = (i, j, k) => i + j * N + k * N * N;
const centre = (i, j, k, out = new THREE.Vector3()) => out.set((i - N / 2 + 0.5) * S, (k + 0.5) * S, (j - N / 2 + 0.5) * S);

// What can be built with. `cube` types are plain blocks; `thing` types are little models that fill one square.
const TYPES = [
  { id: 'ice', name: 'Ice', cols: ['#e2f9ff', '#a2e3f7', '#78cdec'], cube: true, glass: 0.8, night: '#2f7fc4' },
  { id: 'snow', name: 'Snow', cols: ['#ffffff', '#f6f7fb', '#e2e7f3'], cube: true, night: '#38497c' },
  { id: 'blue', name: 'Blue ice', cols: ['#8ec8ff', '#4f9fe8', '#3b82d1'], cube: true, glass: 0.9, night: '#2a5fc0' },
  { id: 'candy', name: 'Candy', cols: ['#ffffff', '#e04a40', '#c8322b'], cube: true, stripes: true },
  { id: 'green', name: 'Green', cols: ['#4fb07f', '#2f8a5f', '#1f6e4a'], cube: true },
  { id: 'wood', name: 'Wood', cols: ['#cf9a66', '#b07a4a', '#8a5a3c'], cube: true, planks: true },
  { id: 'gold', name: 'Gold', cols: ['#ffe08a', '#f3c24f', '#d9a52c'], cube: true },
  { id: 'lamp', name: 'Lantern', cols: ['#fff6cf', '#ffe29a', '#ffc94f'], cube: true, glow: true },
  { id: 'tree', name: 'Tree', thing: true },
  { id: 'flag', name: 'Flag', thing: true },
  { id: 'gift', name: 'Present', thing: true },
  { id: 'star', name: 'Star', thing: true },
];
const cubeIcon = ([top, left, right]) => `<svg viewBox="0 0 48 48"><path d="M24 5 44 15 24 25 4 15z" fill="${top}"/><path d="M4 15 24 25v19L4 34z" fill="${left}"/><path d="M44 15 24 25v19l20-10z" fill="${right}"/></svg>`;
const THING_ICON = {
  tree: '<svg viewBox="0 0 48 48"><path d="M21 38h6v7h-6z" fill="#6a4734"/><path d="M24 4 37 22H11z" fill="#2f8a5f"/><path d="M24 14 41 38H7z" fill="#1f6e4a"/><path d="M24 4l6 8H18z" fill="#fff"/></svg>',
  flag: '<svg viewBox="0 0 48 48"><path d="M12 5v40" stroke="#3a3f52" stroke-width="4" stroke-linecap="round"/><path d="M14 7l26 8-26 9z" fill="#cf332b"/></svg>',
  gift: '<svg viewBox="0 0 48 48"><rect x="8" y="18" width="32" height="24" rx="3" fill="#cf332b"/><rect x="6" y="12" width="36" height="9" rx="3" fill="#e04a40"/><rect x="21" y="12" width="6" height="30" fill="#f3c24f"/><path d="M24 12c-8-10-14-3-7 0zM24 12c8-10 14-3 7 0z" fill="#f3c24f"/></svg>',
  star: '<svg viewBox="0 0 48 48"><path d="m24 4 6 13 14 2-10 10 2.500 14L24 36.500 11.500 43 14 29 4 19l14-2z" fill="#f3c24f"/></svg>',
};
const PICK = '<svg viewBox="0 0 64 64"><path d="M12 22c12-12 28-12 40 0" fill="none" stroke="currentColor" stroke-width="7" stroke-linecap="round"/><path d="M32 16v40" stroke="currentColor" stroke-width="6" stroke-linecap="round"/></svg>';
const BULB = '<svg viewBox="0 0 64 64"><path d="M32 6a18 18 0 0 0-10 33c2 2 3 4 3 7h14c0-3 1-5 3-7A18 18 0 0 0 32 6z" fill="currentColor"/><path d="M25 52h14M27 58h10" stroke="currentColor" stroke-width="4" stroke-linecap="round"/></svg>';
const MOON = '<svg viewBox="0 0 64 64"><path d="M44 40A22 22 0 0 1 26 8a24 24 0 1 0 30 30 22 22 0 0 1-12 2z" fill="currentColor"/></svg>';
const BIN = '<svg viewBox="0 0 64 64"><path d="M12 18h40M24 18v-6h16v6M18 18l3 36h22l3-36" fill="none" stroke="currentColor" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/></svg>';

// Ideas: lists of squares to fill, worked out from simple rules. c is the middle of the yard.
const tunnel = r => { const out = [], c = N / 2, j0 = c + Math.ceil(r) - 1; for (const j of [j0, j0 + 1]) { for (const k of [0, 1]) out.push([c - 2, j, k], [c + 1, j, k]); for (let i = c - 2; i <= c + 1; i++) out.push([i, j, 2]); } return out; };
const dome = (r, door) => { const out = [], c = N / 2; for (let k = 0; k < H; k++) for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const d = Math.hypot(i + 0.5 - c, j + 0.5 - c, k + 0.35); if (d >= r - 1 && d < r && !(Math.abs(i + 0.5 - c) < door && j >= c && k < 2)) out.push([i, j, k]); } return out; };
const IDEAS = [
  { id: 'igloo', name: 'Little igloo', say: 'A little igloo.', type: 'snow', cells: () => [...dome(3.4, 1), ...tunnel(3.4)] },
  { id: 'bigloo', name: 'Big igloo', say: 'A big igloo.', type: 'ice', cells: () => [...dome(4.6, 1), ...tunnel(4.6)] },
  { id: 'pyramid', name: 'Pyramid', say: 'A pyramid.', type: 'blue', cells: () => { const out = [], c = N / 2; for (let k = 0; k < 4; k++) for (let j = c - 4 + k; j < c + 4 - k; j++) for (let i = c - 4 + k; i < c + 4 - k; i++) if (k === 3 || i === c - 4 + k || i === c + 3 - k || j === c - 4 + k || j === c + 3 - k) out.push([i, j, k]); return out; } },
  { id: 'tower', name: 'Tower', say: 'A tall tower.', type: 'ice', cells: () => { const out = [], c = N / 2; for (let k = 0; k < 6; k++) for (let j = c - 2; j < c + 2; j++) for (let i = c - 2; i < c + 2; i++) { const edge = i === c - 2 || i === c + 1 || j === c - 2 || j === c + 1; if (!edge) continue; if (k === 5 && (i + j) % 2) continue; if (k < 2 && j === c + 1 && (i === c - 1 || i === c)) continue; out.push([i, j, k]); } return out; } },
  { id: 'arch', name: 'Arch', say: 'An arch to walk under.', type: 'candy', cells: () => { const out = [], c = N / 2; for (let k = 0; k < 4; k++) for (const i of [c - 3, c - 2, c + 1, c + 2]) out.push([i, c, k]); for (let i = c - 3; i < c + 3; i++) out.push([i, c, 4]); for (let i = c - 2; i < c + 2; i++) out.push([i, c, 5]); return out; } },
];

export async function play(ctx) {
  const { kit, root, ui, world, store } = ctx;
  let night = ctx.params.has('debugnight');
  const setMood = () => ctx.mood(night ? 'night' : 'bluehour', night ? { snow: 0.4, hemi: 0.62, sunAmt: 0.85, hemiGround: '#6f86c8' } : {});
  setMood();
  ctx.shadows(0, 0, 13);

  /* ----- The yard ----- */
  root.add(kit.snowGround({ flatR: 14 }), kit.mountains({ r: 170, h: 30 }));
  const Rr = kit.rng(31), trees = [];
  for (let i = 0; i < 60; i++) { const a = Rr() * Math.PI * 2, d = 13 + Rr() * 30; trees.push({ x: Math.sin(a) * d, z: Math.cos(a) * d, h: 2.4 + Rr() * 3.4, rot: Rr() * 6 }); }
  root.add(kit.forest(trees));
  const half = N * S / 2;
  const plot = new THREE.Mesh(new THREE.PlaneGeometry(N * S + 0.5, N * S + 0.5).rotateX(-Math.PI / 2), kit.mat('#dfe9fb'));
  plot.position.y = 0.01; plot.receiveShadow = true; root.add(plot);
  const pts = [];
  for (let i = 0; i <= N; i++) { const p = -half + i * S; pts.push(p, 0.02, -half, p, 0.02, half, -half, 0.02, p, half, 0.02, p); }
  const grid = new THREE.LineSegments(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(pts, 3)), new THREE.LineBasicMaterial({ color: '#9db6e6', transparent: true, opacity: 0.85 }));
  root.add(grid);
  for (const [x, z] of [[-1, -1], [1, -1]]) { const l = kit.lamp(2.2); l.position.set(x * (half + 0.9), 0, z * (half + 0.9)); root.add(l); }
  const finn = ctx.figure('finn', { at: [-half - 1.7, half - 0.4], face: 1.2 }), zeb = ctx.figure('zeb', { at: [-half - 1.2, half + 0.7], face: 1.3 });
  const deer = ctx.reindeer({ at: [-half - 1.9, -half + 1.6], face: 1.1, mode: 'idle' });

  /* ----- Block models: one instanced mesh for each kind ----- */
  const geoOf = t => {
    const b = new kit.Bag(), w = S * 0.985;
    if (t.cube) {
      b.add(kit.rbox(w, w, w, 0.045, 1), t.cols[1]);
      if (t.stripes) for (const y of [-0.17, 0.02, 0.21]) b.add(kit.box(w * 1.012, 0.075, w * 1.012), t.cols[0], { p: [0, y, 0] });
      if (t.planks) for (const y of [-0.1, 0.1]) b.add(kit.box(w * 1.008, 0.018, w * 1.008), t.cols[2], { p: [0, y, 0] });
      const g = b.geometry(), p = g.attributes.position, c = g.attributes.color, top = new THREE.Color(t.cols[0]), low = new THREE.Color(t.cols[2]), cc = new THREE.Color();
      if (!t.stripes) for (let i = 0; i < p.count; i++) { const y = p.getY(i) / w + 0.5; cc.fromBufferAttribute(c, i); cc.lerp(y > 0.5 ? top : low, Math.abs(y - 0.5) * 0.9); c.setXYZ(i, cc.r, cc.g, cc.b); }
      return g;
    }
    if (t.id === 'tree') return kit.pineGeo(1.25, 3).translate(0, -S / 2, 0);
    if (t.id === 'flag') { b.add(kit.cyl(0.03, 0.035, 1.3, 6), '#3a3f52', { p: [0, 0.35, 0] }); b.add(kit.extrude([[0, 0], [0.5, 0.17], [0, 0.34]], 0.03), kit.C.red, { p: [0.03, 0.62, 0] }); b.add(kit.sph(0.05, 8, 6), kit.C.gold, { p: [0, 1.02, 0] }); b.add(kit.sph(0.2, 8, 5), kit.C.snow, { s: [1, 0.35, 1], p: [0, -S / 2 + 0.03, 0] }); return b.geometry(); }
    if (t.id === 'gift') { const g = kit.present({ w: 0.44, h: 0.38, d: 0.44, i: 0 }).geometry.clone(); return g.translate(0, -S / 2, 0); }
    b.add(kit.cyl(0.025, 0.03, 0.4, 6), kit.C.goldDark, { p: [0, -0.1, 0] }); b.add(kit.starGeo(0.26, 0.11, 0.07), kit.C.gold, { p: [0, 0.28, 0] }); b.add(kit.sph(0.16, 8, 5), kit.C.snow, { s: [1, 0.35, 1], p: [0, -S / 2 + 0.03, 0] });
    return b.geometry();
  };
  const matOf = t => {
    if (t.glow || t.id === 'star') return new THREE.MeshBasicMaterial({ vertexColors: true });
    const m = new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: t.id === 'tree' });
    if (t.glass) { m.transparent = true; m.opacity = t.glass; }
    return m;
  };
  const layers = TYPES.map((t, ti) => ({ t, ti, geo: geoOf(t), mat: matOf(t), mesh: null, cap: 0 }));
  const cells = new Map();                 // square -> index into TYPES
  const dummy = new THREE.Object3D(), tmp = new THREE.Vector3();
  const glows = new THREE.Group(); root.add(glows);
  const draw = (ti, popCell = -1) => {
    const L = layers[ti], list = [];
    for (const [c, t] of cells) if (t === ti) list.push(c);
    if (list.length > L.cap) {
      if (L.mesh) { root.remove(L.mesh); L.mesh.dispose(); }
      L.cap = Math.max(64, L.cap * 2, list.length + 32);
      L.mesh = new THREE.InstancedMesh(L.geo, L.mat, L.cap);
      L.mesh.castShadow = !L.t.glow; L.mesh.receiveShadow = !L.t.glow; L.mesh.frustumCulled = false;
      if (L.t.glass) L.mesh.renderOrder = 3;
      root.add(L.mesh);
    }
    if (!L.mesh) return;
    list.forEach((c, n) => {
      const i = c % N, j = Math.floor(c / N) % N, k = Math.floor(c / (N * N));
      centre(i, j, k, dummy.position); dummy.rotation.set(0, L.t.thing ? ((i * 7 + j * 13) % 8) * 0.4 : 0, 0); dummy.scale.setScalar(1); dummy.updateMatrix();
      L.mesh.setMatrixAt(n, dummy.matrix);
    });
    L.mesh.count = list.length; L.mesh.userData.cells = list; L.mesh.instanceMatrix.needsUpdate = true;
    L.mesh.boundingSphere = null; L.mesh.boundingBox = null;
    // A new block pops into place.
    const n = list.indexOf(popCell);
    if (n >= 0) {
      const i = popCell % N, j = Math.floor(popCell / N) % N, k = Math.floor(popCell / (N * N)), yaw = L.t.thing ? ((i * 7 + j * 13) % 8) * 0.4 : 0;
      ctx.tween(0.24, e => {
        if (L.mesh.userData.cells[n] !== popCell) return;
        centre(i, j, k, dummy.position); dummy.rotation.set(0, yaw, 0); dummy.scale.setScalar(0.35 + 0.65 * e); dummy.updateMatrix();
        L.mesh.setMatrixAt(n, dummy.matrix); L.mesh.instanceMatrix.needsUpdate = true;
      }, 'back');
    }
    if (L.t.glow || L.t.id === 'star') {
      for (const g of [...glows.children]) if (g.userData.ti === ti) { glows.remove(g); g.material.dispose(); }
      list.slice(0, 40).forEach(c => { const g = kit.glow(L.t.glow ? '#ffd98a' : '#ffe9a8', L.t.glow ? 1.5 : 1.0, 0.42); centre(c % N, Math.floor(c / N) % N, Math.floor(c / (N * N)), g.position); if (!L.t.glow) g.position.y += 0.28; g.userData.ti = ti; glows.add(g); });
    }
  };
  const save = () => store.set('yard', [...cells].map(([c, t]) => [c, TYPES[t].id]));
  const count = el('div', '', ''), drawCount = () => { count.textContent = `${cells.size} ${cells.size === 1 ? 'block' : 'blocks'}`; };

  /* ----- Ideas: a faint guide of squares to fill ----- */
  let guide = null;        // { idea, cells: Set, mesh }
  const guideGeo = kit.rbox(S * 0.9, S * 0.9, S * 0.9, 0.04, 1);
  const drawGuide = () => {
    if (!guide) return;
    const left = [...guide.cells].filter(c => !cells.has(c));
    guide.mesh.count = left.length;
    left.forEach((c, n) => { centre(c % N, Math.floor(c / N) % N, Math.floor(c / (N * N)), dummy.position); dummy.rotation.set(0, 0, 0); dummy.scale.setScalar(1); dummy.updateMatrix(); guide.mesh.setMatrixAt(n, dummy.matrix); });
    guide.mesh.instanceMatrix.needsUpdate = true;
    if (!left.length) {
      const g = guide; guide = null; root.remove(g.mesh); g.mesh.dispose();
      ctx.sfx('fanfare'); ui.toast('You built it!', 1.8); ctx.say('You built it!');
      for (let i = 0; i < 4; i++) ctx.burst(new THREE.Vector3((i - 1.5) * 1.4, 3 + (i % 2), 0), { n: 18, star: true, speed: 3.5 });
      finn.gesture('cheer', 2.5); zeb.gesture('cheer', 2.5); deer.setMode('happy'); ctx.wait(2).then(() => deer.setMode('idle'));
    }
  };
  const setGuide = idea => {
    if (guide) { root.remove(guide.mesh); guide.mesh.dispose(); guide = null; }
    if (!idea) return;
    const list = idea.cells().map(([i, j, k]) => key(i, j, k));
    const mesh = new THREE.InstancedMesh(guideGeo, new THREE.MeshBasicMaterial({ color: '#5aa2ff', transparent: true, opacity: 0.3, depthWrite: false }), list.length);
    mesh.frustumCulled = false; mesh.renderOrder = 4; mesh.raycast = () => {};
    root.add(mesh);
    guide = { idea, cells: new Set(list), mesh };
    drawGuide();
  };

  /* ----- Building ----- */
  let current = 0, digging = false;
  const undo = [];
  const inYard = (i, j, k) => i >= 0 && j >= 0 && k >= 0 && i < N && j < N && k < H;
  const cellAt = c => [c % N, Math.floor(c / N) % N, Math.floor(c / (N * N))];
  function place(c, ti, quiet) {
    if (cells.has(c)) return false;
    if (cells.size >= MAX) { ui.toast('The yard is full.'); return false; }
    cells.set(c, ti); draw(ti, quiet ? -1 : c); drawGuide(); drawCount();
    if (!quiet) {
      const [i, j, k] = cellAt(c);
      ctx.sfx(TYPES[ti].thing ? 'pop' : k === 0 ? 'thud' : 'crunch');
      ctx.puff(centre(i, j, k, tmp).clone().setY(k * S + 0.05), { n: 4, size: 0.09, life: 0.35, spread: 0.9 });
      if (cells.size % 12 === 0) (cells.size % 24 ? finn : zeb).gesture('cheer', 1.4);
    }
    return true;
  }
  function dig(c, quiet) {
    if (!cells.has(c)) return false;
    const ti = cells.get(c); cells.delete(c); draw(ti); drawGuide(); drawCount();
    if (!quiet) { const [i, j, k] = cellAt(c); ctx.sfx('crunch'); ctx.puff(centre(i, j, k, tmp).clone(), { n: 7, size: 0.11, life: 0.4 }); }
    return ti;
  }
  // What a press at a screen point would do: { place: square } or { dig: square } or null.
  const ray = new THREE.Raycaster(), ndc = new THREE.Vector2();
  function target(x, y) {
    const r = world.canvas.getBoundingClientRect();
    ndc.set(((x - r.left) / r.width) * 2 - 1, -((y - r.top) / r.height) * 2 + 1);
    ray.setFromCamera(ndc, world.camera);
    const meshes = layers.map(L => L.mesh).filter(m => m && m.count);
    const hit = ray.intersectObjects(meshes, false)[0];
    if (hit && hit.instanceId != null) {
      const c = hit.object.userData.cells[hit.instanceId]; if (c == null) return null;
      if (digging) return { dig: c };
      const [i, j, k] = cellAt(c), d = hit.point.clone().sub(centre(i, j, k, tmp));
      const ax = Math.abs(d.x), ay = Math.abs(d.y), az = Math.abs(d.z);
      const n = ay >= ax && ay >= az ? [0, 0, Math.sign(d.y)] : ax >= az ? [Math.sign(d.x), 0, 0] : [0, Math.sign(d.z), 0];
      // (things are taller than their square: a touch above one builds on top of it)
      const to = [i + n[0], j + n[1], k + n[2]];
      return inYard(...to) && !cells.has(key(...to)) ? { place: key(...to) } : null;
    }
    if (digging) return null;
    const g = world.groundAt(x, y, 0); if (!g) return null;
    const i = Math.floor(g.x / S + N / 2), j = Math.floor(g.z / S + N / 2);
    return inYard(i, j, 0) && !cells.has(key(i, j, 0)) ? { place: key(i, j, 0) } : null;
  }
  const ghost = new THREE.Mesh(kit.rbox(S, S, S, 0.045, 1), new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.5, depthWrite: false }));
  ghost.visible = false; ghost.renderOrder = 6; root.add(ghost);
  const showGhost = t => { if (!t) { ghost.visible = false; return; } const c = t.place ?? t.dig; centre(...cellAt(c), ghost.position); ghost.material.color.set(t.dig != null ? '#ff8a80' : '#ffffff'); ghost.scale.setScalar(t.dig != null ? 1.06 : 1); ghost.visible = true; };
  function act(t) {
    if (!t) return;
    if (t.place != null) { if (place(t.place, current)) { undo.push({ add: t.place }); save(); } }
    else { const ti = dig(t.dig); if (ti !== false) { undo.push({ del: t.dig, ti }); save(); } }
    if (undo.length > 300) undo.shift();
  }

  /* ----- Looking round: one finger turns, two fingers zoom ----- */
  const cam = { yaw: 0.6, pitch: 0.52, dist: 19, y: 1.5 };
  const applyCam = () => {
    const cp = Math.cos(cam.pitch);
    world.view.target.set(0, cam.y, 0);
    world.view.pos.set(Math.sin(cam.yaw) * cp * cam.dist, cam.y + Math.sin(cam.pitch) * cam.dist, Math.cos(cam.yaw) * cp * cam.dist);
    world.view.fov = 36;
  };
  if (ctx.params.get('debugcam')) { const [y, p, d] = ctx.params.get('debugcam').split(',').map(Number); cam.yaw = y; cam.pitch = p; cam.dist = d; }      // &debugcam=yaw,pitch,distance
  applyCam();
  const fingers = new Map();
  let press = null, pinch = 0;
  const canvas = world.canvas;
  const down = e => {
    fingers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (fingers.size === 1) { press = { id: e.pointerId, x: e.clientX, y: e.clientY, moved: false, t: target(e.clientX, e.clientY) }; showGhost(press.t); }
    else { press = null; showGhost(null); const [a, b] = [...fingers.values()]; pinch = Math.hypot(a.x - b.x, a.y - b.y); }
  };
  const move = e => {
    const f = fingers.get(e.pointerId); if (!f) return;
    const dx = e.clientX - f.x, dy = e.clientY - f.y; f.x = e.clientX; f.y = e.clientY;
    if (fingers.size === 1 && press) {
      if (!press.moved && Math.hypot(e.clientX - press.x, e.clientY - press.y) > 14) { press.moved = true; showGhost(null); }
      if (press.moved) { cam.yaw -= dx * 0.006; cam.pitch = THREE.MathUtils.clamp(cam.pitch + dy * 0.005, 0.22, 1.35); applyCam(); }
    } else if (fingers.size === 2) {
      const [a, b] = [...fingers.values()], d = Math.hypot(a.x - b.x, a.y - b.y);
      if (pinch > 0 && d > 0) { cam.dist = THREE.MathUtils.clamp(cam.dist * pinch / d, 7, 30); applyCam(); }
      pinch = d;
    }
  };
  const up = e => {
    if (!fingers.has(e.pointerId)) return;
    fingers.delete(e.pointerId);
    if (press && press.id === e.pointerId && !press.moved && e.type === 'pointerup') act(press.t);
    press = null; showGhost(null);
  };
  const wheel = e => { e.preventDefault(); cam.dist = THREE.MathUtils.clamp(cam.dist * (1 + Math.sign(e.deltaY) * 0.08), 7, 30); applyCam(); };
  canvas.addEventListener('pointerdown', down); window.addEventListener('pointermove', move); window.addEventListener('pointerup', up); window.addEventListener('pointercancel', up);
  canvas.addEventListener('wheel', wheel, { passive: false });
  ctx.onCancel(() => { canvas.removeEventListener('pointerdown', down); window.removeEventListener('pointermove', move); window.removeEventListener('pointerup', up); window.removeEventListener('pointercancel', up); canvas.removeEventListener('wheel', wheel); });

  /* ----- The palette and the tools ----- */
  const bar = ui.slot('bc', 'clear');
  bar.innerHTML = `<style>
    .yard-bar { display: flex; gap: .45rem; padding: .5rem .6rem; background: rgba(255,255,255,.94); border-radius: 1.6rem; box-shadow: 0 .6rem 1.8rem rgba(8,18,50,.35); max-width: 96vw; overflow-x: auto; touch-action: pan-x; }
    .yard-sw { width: 4rem; height: 4rem; flex: none; border-radius: 1.1rem; background: #eef3fd; border: .2rem solid transparent; display: grid; place-items: center; transition: transform .12s; }
    .yard-sw svg { width: 76%; height: 76%; }
    .yard-sw.on { background: #fff; border-color: #cf332b; transform: translateY(-.35rem); box-shadow: 0 .35rem 0 #cf332b; }
    .yard-tools { display: flex; flex-direction: column; gap: .55rem; align-items: flex-end; }
    .yard-tool { width: 4.4rem; height: 4.4rem; border-radius: 1.2rem; background: rgba(255,255,255,.95); color: #14254a; box-shadow: 0 .35rem 0 #c9d6f2, 0 .6rem 1.8rem rgba(8,18,50,.3); display: flex; flex-direction: column; align-items: center; justify-content: center; gap: .1rem; font-size: .85rem; font-weight: 600; }
    .yard-tool svg { width: 2.1rem; height: 2.1rem; }
    .yard-tool:active { transform: translateY(.2rem); }
    .yard-tool.on { background: #cf332b; color: #fff; box-shadow: 0 .35rem 0 #a52621, 0 .6rem 1.8rem rgba(8,18,50,.3); }
    .yard-tool.warn { background: #f3c24f; }
    .yard-count { background: rgba(255,255,255,.94); border-radius: 2rem; padding: .35rem 1rem; font-weight: 600; font-size: 1.1rem; box-shadow: 0 .4rem 1.2rem rgba(8,18,50,.3); }
    .yard-ideas { display: flex; flex-direction: column; gap: .4rem; background: rgba(255,255,255,.96); border-radius: 1.4rem; padding: .6rem; box-shadow: 0 .6rem 1.8rem rgba(8,18,50,.35); }
    .yard-ideas button { padding: .55rem 1.1rem; border-radius: 1rem; background: #eef3fd; font-weight: 600; font-size: 1.15rem; text-align: left; }
    .yard-ideas button.on { background: #f3c24f; }
  </style>`;
  const row = el('div', 'yard-bar'); bar.append(row);
  const swatches = TYPES.map((t, ti) => {
    const b = el('button', 'yard-sw', t.cube ? cubeIcon(t.cols) : THING_ICON[t.id]); b.setAttribute('aria-label', t.name);
    onTap(b, () => { current = ti; setDig(false); ctx.sfx('tap'); paint(); });
    row.append(b); return b;
  });
  const tools = ui.slot('tr', 'clear'), col = el('div', 'yard-tools'); tools.append(col);
  const tool = (icon, name, fn, word) => { const b = el('button', 'yard-tool', `${icon}<span>${word}</span>`); b.setAttribute('aria-label', name); onTap(b, () => { ctx.sfx('tap'); fn(b); }); col.append(b); return b; };
  const digBtn = tool(PICK, 'Dig blocks out', () => { setDig(!digging); if (digging) ui.toast('Tap a block to dig it out.', 1.6); }, 'Dig');
  tool(ICON.undo, 'Undo', () => {
    const u = undo.pop(); if (!u) return;
    if (u.add != null) dig(u.add, true); else if (u.del != null) place(u.del, u.ti, true); else if (u.all) { for (const [c, t] of u.all) cells.set(c, t); layers.forEach(L => draw(L.ti)); drawGuide(); drawCount(); }
    save();
  }, 'Undo');
  let ideasOpen = null;
  tool(BULB, 'Ideas to build', () => {
    if (ideasOpen) { ideasOpen.remove(); ideasOpen = null; return; }
    ideasOpen = el('div', 'yard-ideas');
    for (const idea of [...IDEAS, { id: 'none', name: 'My own idea', say: '' }]) {
      const b = el('button', guide && guide.idea.id === idea.id ? 'on' : '', idea.name);
      onTap(b, () => { ctx.sfx('pop'); ideasOpen.remove(); ideasOpen = null; if (idea.id === 'none') return setGuide(null); setGuide(idea); current = TYPES.findIndex(t => t.id === idea.type); setDig(false); paint(); ctx.say(`${idea.say} Fill in the pale blocks.`); });
      ideasOpen.append(b);
    }
    col.append(ideasOpen);
  }, 'Ideas');
  const moonBtn = tool(MOON, 'Night and day', b => { night = !night; b.classList.toggle('on', night); setMood(); nightLook(); }, 'Night');
  let armed = 0;
  const binBtn = tool(BIN, 'Clear the yard', b => {
    if (!cells.size) return;
    if (!armed) { armed = 1; b.classList.add('warn'); ui.toast('Tap again to clear', 1.6); ctx.wait(2.5).then(() => { armed = 0; b.classList.remove('warn'); }); return; }
    armed = 0; b.classList.remove('warn');
    undo.push({ all: [...cells] }); cells.clear(); layers.forEach(L => draw(L.ti)); drawGuide(); drawCount(); save(); ctx.sfx('whoosh');
  }, 'Clear');
  const cslot = ui.slot('tl', 'clear'); count.className = 'yard-count'; cslot.append(count);
  function setDig(on) { digging = on; digBtn.classList.toggle('on', on); paint(); }
  function paint() { swatches.forEach((b, i) => b.classList.toggle('on', !digging && i === current)); }
  // At night the ice glows a little from inside.
  function nightLook() { for (const L of layers) if (L.t.night) L.mat.emissive.set(night ? L.t.night : '#000000'); grid.material.opacity = night ? 0.22 : 0.85; plot.material = kit.mat(night ? '#8fa3d6' : '#dfe9fb'); moonBtn.classList.toggle('on', night); }

  /* ----- Start: bring back the saved yard ----- */
  for (const [c, id] of store.get('yard') || []) { const ti = TYPES.findIndex(t => t.id === id); if (ti >= 0 && c >= 0 && c < N * N * H) cells.set(c, ti); }
  layers.forEach(L => draw(L.ti)); drawCount(); paint(); nightLook();
  const dbg = ctx.params.get('debugbuild');
  if (dbg) { const idea = IDEAS.find(i => i.id === dbg); if (idea) { const ti = TYPES.findIndex(t => t.id === idea.type); for (const [i, j, k] of idea.cells()) cells.set(key(i, j, k), ti); layers.forEach(L => draw(L.ti)); drawCount(); } }
  const fill = +ctx.params.get('debugfill');
  if (fill) { for (let n = 0; n < fill; n++) { const i = ctx.rand.int(0, N - 1), j = ctx.rand.int(0, N - 1); let k = 0; while (cells.has(key(i, j, k)) && k < H - 1) k++; cells.set(key(i, j, k), ctx.rand.int(0, TYPES.length - 1)); } layers.forEach(L => draw(L.ti)); drawCount(); }
  if (ctx.params.get('debugguide')) setGuide(IDEAS.find(i => i.id === ctx.params.get('debugguide')));
  if (!cells.size && !ctx.auto) { ui.prompt('Tap the snow to put a block down. Tap a block to build on it.', { who: 'finn' }); ctx.wait(9).then(() => ui.prompt(null)); }
  // The yard never ends: the Home button leaves it.
  await ctx.promise(() => {});
}
