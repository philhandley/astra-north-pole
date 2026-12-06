// Snowboarding with the elf coach.
// Maths: counting in steps (2s, 5s, 10s, 3s; forwards and backwards) and turns (quarter, half, three-quarter,
// whole; clockwise and anticlockwise). Snowboard tricks are named after turns: a half turn is a 180.
// Finn rides down a moonlit piste (a treadmill: he stays near z = 0 and the slope streams past). Rows of three
// gates carry numbers; he steers through the one that comes next in the count. Twice a run a kicker throws him
// into the air, time slows, the coach calls a turn and Finn picks how to spin. He always lands safely.
// Zeb's turn: the 3, 2, 1 countdown before each run (only the lit number works, so it cannot go wrong).
// Test switches: ?play=board&level=2&auto (or auto=wrong) &fast=4 &seed=3 &debugrun=2 (start at run two)
//   &debugjump (a jump before the first gates) &debugfinish (no gates or jumps: straight to the finish)
//   &holdspin (stay in the air after a spin, for screenshots) &debug (console lines for each row and jump)
import * as THREE from 'three';

export const meta = {
  id: 'board',
  title: 'Snowboarding',
  blurb: 'Ride through the gates in counting order, then spin a turn off the jump.',
  patch: 'Snowboard Star',
  favs: ['Riding through the gates', 'Spinning off the jump', "Zeb's countdown"],
  talk: 'If you spin two half turns, which way are you facing?',
};

const LANES = [-2.9, 0, 2.9];
const SPEED = 7;                       // metres a second through the gates
const ROW_AT = -62, KICK_AT = -44;     // where a row of gates and a kicker appear (8.7 s and 6 s away)
const LO = -150, SPAN = 170;           // scenery wraps between z = -150 and z = 20
const KL = 4.6, KH = 1.15, AIR = 2.3;  // the kicker's length and lip height, and how high Finn flies above the lip
const ASK = 6;                         // numbers to ride through in a run
const WORD = { 2: 'twos', 3: 'threes', 5: 'fives', 10: 'tens' };
const TURN = {
  0.25: { Name: 'Quarter', a: 'a quarter', deg: 90, riders: 'a ninety', faces: 'A quarter turn faces the side.', col: '#1f9a8f' },
  0.5: { Name: 'Half', a: 'a half', deg: 180, riders: 'a one-eighty', faces: 'A half turn faces back the way you came.', col: '#3b74d1' },
  0.75: { Name: 'Three-quarter', a: 'a three-quarter', deg: 270, riders: 'a two-seventy', faces: 'A three-quarter turn faces the other side.', col: '#7b5cd6' },
  1: { Name: 'Whole', a: 'a whole', deg: 360, riders: 'a three-sixty', faces: 'A whole turn goes all the way round.', col: '#cf332b' },
};
const DIRW = { '-1': 'clockwise', '1': 'anticlockwise' };   // -1 turns clockwise seen from above
const cap = s => s[0].toUpperCase() + s.slice(1);

/* ----- Everything the game says ----- */
const SAY = {
  hello: 'I am your snowboard coach! Ride through the gates in counting order.',
  steer: 'Touch the left, middle or right of the snow to steer. On the jumps, you choose how to spin!',
  zeb: 'Zeb, count down! Tap 3, 2, 1.',
  counts: ['Three!', 'Two!', 'One!'], go: 'Go!',
  first: 'Steer through the gate with the next number.',
  tryNext: 'Try the next gates.',
  jump: 'Here comes a jump!',
  again: 'Try it again on the next jump.',
  landed: 'What a landing!',
  finish: 'Finish!',
  run1: 'Run one done! Back up the hill for run two.',
  end: 'What a run! Everyone is cheering for you.',
  fact1: 'A whole turn is 360 degrees. That is why a full spin is called a three-sixty.',
  fact2: 'Shaun White won three Olympic gold medals in the halfpipe.',
};
const ruleSay = r => `Count ${r.step < 0 ? 'back ' : ''}in ${WORD[Math.abs(r.step)]}.`;
const ruleShow = r => `Count ${r.step < 0 ? 'back ' : ''}in ${Math.abs(r.step)}s:`;
const turnName = (t, dir) => `${TURN[t.a].a} turn${dir ? ' ' + DIRW[t.d] : ''}`;
const callText = (t, dir) => `${TURN[t.a].Name} turn${dir ? ', ' + DIRW[t.d] : ''}!`;
const matchText = (t, dir) => `${cap(turnName(t, dir))}! Riders call that ${TURN[t.a].riders}.`;
const missText = (p, t, dir, more) => `That was ${turnName(p, dir)}. ${p.a === t.a ? "Clockwise goes the same way as a clock's hands." : TURN[t.a].faces} ${more ? SAY.again : SAY.landed}`;

// The two runs a level can have (one is picked from each list).
function runOptions(level) {
  if (level === 1) return [[{ step: 10, from: 10 }], [{ step: 2, from: 2 }]];
  if (level === 2) return [[{ step: 5, from: 5 }], [1, 2, 3, 4, 5, 6, 7, 8, 9].map(f => ({ step: 10, from: f }))];
  return [[{ step: 3, from: 3 }], [...[90, 100, 110].map(f => ({ step: -10, from: f })), ...[30, 36, 40].map(f => ({ step: -2, from: f }))]];
}
const seqOf = r => Array.from({ length: ASK + 2 }, (_, i) => r.from + i * r.step);

export function lines() {
  const out = new Set(Object.values(SAY).flat());
  for (let level = 1; level <= 3; level++) {
    for (const list of runOptions(level)) for (const r of list) {
      out.add(ruleSay(r)); out.add(`${ruleSay(r)} ${SAY.first}`);
      for (const n of seqOf(r).slice(2)) out.add(`${n}!`);
    }
    const dir = level === 3, all = [];
    for (const a of [0.25, 0.5, 0.75, 1]) for (const d of dir ? [-1, 1] : [-1]) all.push({ a, d });
    for (const t of all) {
      out.add(callText(t, dir)); out.add(matchText(t, dir));
      for (const p of all) if (p.a !== t.a || p.d !== t.d) for (const more of [true, false]) out.add(missText(p, t, dir, more));
    }
  }
  return [...out];
}

/* ----- The slope's shape: banks either side, and a brow that the far slope drops away behind ----- */
const smooth = (e0, e1, x) => { const k = Math.min(1, Math.max(0, (x - e0) / (e1 - e0))); return k * k * (3 - 2 * k); };
const bank = x => { const a = Math.abs(x); return smooth(7.5, 30, a) * 9 + Math.max(0, a - 30) * 0.35; };
const crest = z => (z < -12 ? -0.0016 * (z + 12) * (z + 12) : 0);
const rampH = lz => KH * Math.pow(1 - lz / KL, 1.7);          // the kicker's height lz metres before its lip
const wrapZ = z => ((((z - LO) % SPAN) + SPAN) % SPAN) + LO;

export async function play(ctx) {
  const { kit, root, ui, rand } = ctx, C = kit.C;
  const P = ctx.params, level = ctx.level;
  ctx.mood('moonlit', { fogNear: 40, fogFar: 175 });
  ctx.shadows(0, -5, 16);

  /* ----- The piste ----- */
  {
    const g = new THREE.PlaneGeometry(180, 420, 90, 110).rotateX(-Math.PI / 2).translate(0, 0, -160), p = g.attributes.position;
    for (let i = 0; i < p.count; i++) p.setY(i, bank(p.getX(i)) + crest(p.getZ(i)));
    g.computeVertexNormals();
    const n = g.attributes.normal, cols = new Float32Array(p.count * 3), a = new THREE.Color('#f8fbff'), b = new THREE.Color(C.snowBlue), e = new THREE.Color('#e6eefb'), c = new THREE.Color();
    for (let i = 0; i < p.count; i++) {
      const x = Math.abs(p.getX(i));
      c.copy(a).lerp(e, smooth(5.5, 8, x) * (1 - smooth(9, 13, x)) * 0.8);          // the groomed edge
      c.lerp(b, Math.min(0.5, (1 - n.getY(i)) * 4));
      cols.set([c.r, c.g, c.b], i * 3);
    }
    g.setAttribute('color', new THREE.BufferAttribute(cols, 3));
    const ground = new THREE.Mesh(g, kit.VCOL); ground.receiveShadow = true;
    const hills = kit.mountains({ r: 210, h: 44, n: 15, from: -1.5, to: 1.5, seed: 4 }); hills.position.y = -20;
    root.add(ground, hills);
  }

  // Scenery that streams past: pines on the banks, bumps and groomer lines on the piste, marker poles.
  // Each layer is one InstancedMesh; every frame its pieces slide towards us and wrap round.
  const layers = [], dummy = new THREE.Object3D();
  const layer = (mesh, items) => { mesh.frustumCulled = false; mesh.raycast = () => {}; root.add(mesh); layers.push({ mesh, items }); return mesh; };
  {
    const Rr = kit.rng(21), trees = [];
    for (let i = 0; i < 190; i++) {
      const side = i % 2 ? 1 : -1, x = side * (8.6 + Math.pow(Rr(), 1.6) * 34);
      trees.push({ x, z: LO + Rr() * SPAN, s: 3 + Rr() * 4.2 + Math.abs(x) * 0.04, r: Rr() * 6, y: -0.15 });
    }
    layer(kit.forest(trees.map(t => ({ x: t.x, z: t.z, h: t.s }))), trees);
    const bumps = [];
    for (let i = 0; i < 150; i++) bumps.push({ x: (Rr() - 0.5) * 15, z: LO + Rr() * SPAN, s: 0.45 + Rr() * 0.8, r: Rr() * 6, y: -0.01 });
    layer(new THREE.InstancedMesh(kit.T(kit.sph(1, 14, 7), { s: [0.36, 0.075, 0.25] }), kit.mat('#eef3fd'), bumps.length), bumps);
    const lines = [];
    for (let i = 0; i < 34; i++) { const x0 = (Rr() - 0.5) * 12, z = LO + Rr() * SPAN; for (let k = 0; k < 4; k++) lines.push({ x: x0 + k * 0.24, z: z + k * 0.3, s: 0.7 + Rr() * 0.5, r: 0, y: 0.02 }); }
    // Groomer lines: long, very flat ellipsoids, so their ends taper away instead of stopping hard.
    const lineMat = kit.mat('#e3ebf9', { transparent: true, opacity: 0.75, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 });
    layer(new THREE.InstancedMesh(kit.T(kit.sph(1, 6, 3), { s: [0.04, 0.006, 1.4] }), lineMat, lines.length), lines);
    const poleBag = new kit.Bag();
    poleBag.add(kit.cyl(0.04, 0.045, 1.5, 6), '#262831', { p: [0, 0.75, 0] });
    for (let k = 0; k < 3; k++) poleBag.add(kit.cyl(0.047, 0.047, 0.2, 6), C.orange, { p: [0, 0.55 + k * 0.38, 0] });
    poleBag.add(kit.sph(0.16, 6, 4), C.snow, { s: [1, 0.4, 1], p: [0, 0.02, 0] });
    const poles = [];
    for (let z = LO; z < LO + SPAN; z += 10) for (const s of [-1, 1]) poles.push({ x: s * 7.6, z: z + (s > 0 ? 5 : 0), s: 1, r: 0, y: 0 });
    const pm = new THREE.InstancedMesh(poleBag.geometry(), kit.VCOL, poles.length); pm.castShadow = true;
    layer(pm, poles);
  }
  const moveScenery = scroll => {
    for (const { mesh, items } of layers) {
      for (let i = 0; i < items.length; i++) {
        const it = items[i], z = wrapZ(it.z + scroll);
        dummy.position.set(it.x, bank(it.x) + crest(z) + it.y, z); dummy.rotation.set(0, it.r, 0); dummy.scale.setScalar(it.s);
        dummy.updateMatrix(); mesh.setMatrixAt(i, dummy.matrix);
      }
      mesh.instanceMatrix.needsUpdate = true;
    }
  };

  /* ----- Finn on his board ----- */
  const rider = new THREE.Group(), spin = new THREE.Group();
  rider.add(spin); root.add(rider);
  spin.add(makeBoard(kit));
  const finn = ctx.figure('finn', { parent: spin, at: [0, 0], face: Math.PI / 2 - 0.3, pose: 'board' });
  finn.group.position.y = 0.07;
  const R = { x: 0, vx: 0, ax: 0, y: 0, lane: 1, lean: 0, yaw: 0, pitch: 0, spin: 0, ramp: null, air: false, airP: 0, skid: 0 };
  let base = 0, slow = 1, spd = 0, scroll = 0;
  if (P.has('debug')) window.__board = { R, rider, root };

  // The carve line behind the board: a ribbon of samples that slide towards us with the snow.
  const TRN = 44, TSP = 0.32, trailX = new Float32Array(TRN + 1), trailOn = new Uint8Array(TRN + 1);
  const trailGeo = new THREE.BufferGeometry(), trailPos = new Float32Array((TRN + 1) * 2 * 3), trailIdx = [];
  for (let i = 0; i < TRN; i++) { const a = i * 2; trailIdx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
  const trailNor = new Float32Array((TRN + 1) * 2 * 3); for (let i = 1; i < trailNor.length; i += 3) trailNor[i] = 1;
  trailGeo.setAttribute('position', new THREE.BufferAttribute(trailPos, 3)); trailGeo.setAttribute('normal', new THREE.BufferAttribute(trailNor, 3)); trailGeo.setIndex(trailIdx);
  const trail = new THREE.Mesh(trailGeo, new THREE.MeshLambertMaterial({ color: '#c3d3f0', transparent: true, opacity: 0.9, depthWrite: false }));
  trail.frustumCulled = false; trail.renderOrder = 1; trail.raycast = () => {}; root.add(trail);
  let trailRun = 0;
  const updateTrail = d => {
    trailRun += d;
    while (trailRun >= TSP) { trailRun -= TSP; trailX.copyWithin(1, 0, TRN); trailOn.copyWithin(1, 0, TRN); trailX[0] = R.x; trailOn[0] = R.air || R.y > 0.05 || spd < 0.5 ? 0 : 1; }
    for (let i = 0; i <= TRN; i++) {
      const z = 0.5 + (i === 0 ? 0 : trailRun + (i - 1) * TSP + TSP * 0), x = i === 0 ? R.x : trailX[i - 1];
      const on = i === 0 ? (R.air || R.y > 0.05 ? 0 : 1) : trailOn[i - 1], w = on ? 0.13 * (1 - i / TRN * 0.4) : 0, k = i * 6;
      trailPos[k] = x - w; trailPos[k + 1] = 0.015; trailPos[k + 2] = z; trailPos[k + 3] = x + w; trailPos[k + 4] = 0.015; trailPos[k + 5] = z;
    }
    trailGeo.attributes.position.needsUpdate = true;
  };

  // Spray: little bits of snow kicked up by the board's edge.
  const NS = 160, spray = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 0), new THREE.MeshBasicMaterial({ color: '#ffffff' }), NS);
  spray.frustumCulled = false; spray.raycast = () => {}; root.add(spray);
  const sp = { x: new Float32Array(NS), y: new Float32Array(NS), z: new Float32Array(NS), vx: new Float32Array(NS), vy: new Float32Array(NS), vz: new Float32Array(NS), age: new Float32Array(NS).fill(9), life: new Float32Array(NS).fill(1), s: new Float32Array(NS) };
  let spNext = 0, spAcc = 0;
  const emit = (x, y, z, vx, vy, vz, s = 0.07, life = 0.7) => {
    const i = spNext; spNext = (spNext + 1) % NS;
    sp.x[i] = x; sp.y[i] = y; sp.z[i] = z; sp.vx[i] = vx; sp.vy[i] = vy; sp.vz[i] = vz; sp.age[i] = 0; sp.life[i] = life; sp.s[i] = s;
  };
  const burstSpray = (n, power = 1) => { for (let i = 0; i < n; i++) { const a = Math.random() * Math.PI * 2; emit(R.x + Math.cos(a) * 0.3, 0.08, Math.sin(a) * 0.4, Math.cos(a) * 2.4 * power, 1 + Math.random() * 2.2 * power, Math.sin(a) * 1.6 * power, 0.06 + Math.random() * 0.07, 0.6 + Math.random() * 0.4); } };
  const updateSpray = dt => {
    if (spd > 0.5 && !R.air && R.y < 0.05) {
      const carve = Math.min(1, Math.abs(R.vx) / 2.6);
      spAcc += dt * ((spd / SPEED) * (14 + 70 * carve) + R.skid * 160);
      while (spAcc >= 1) {
        spAcc -= 1;
        const side = R.skid > 0.2 ? 1 : -Math.sign(R.vx || 1), k = R.skid > 0.2 ? 1.6 : 0.5 + carve;
        emit(R.x + (Math.random() - 0.5) * 0.3 + side * 0.12, 0.05, 0.35 + Math.random() * 0.4,
          side * (0.4 + Math.random() * 1.6) * k, 0.8 + Math.random() * 1.8 * k, (Math.random() - 0.3) * 1.2 - R.skid * 2.5, 0.04 + Math.random() * 0.06 * k, 0.45 + Math.random() * 0.45);
      }
    }
    for (let i = 0; i < NS; i++) {
      sp.age[i] += dt;
      const k = sp.age[i] / sp.life[i];
      if (k >= 1) { dummy.scale.setScalar(0.0001); dummy.position.set(0, -5, 0); }
      else {
        sp.vy[i] -= 6 * dt; sp.vx[i] *= 1 - dt * 1.5;
        sp.x[i] += sp.vx[i] * dt; sp.y[i] = Math.max(0.02, sp.y[i] + sp.vy[i] * dt); sp.z[i] += (sp.vz[i] + spd * 0.85) * dt;
        dummy.position.set(sp.x[i], sp.y[i], sp.z[i]); dummy.scale.setScalar(sp.s[i] * (1 - k * k));
      }
      dummy.rotation.set(0, 0, 0); dummy.updateMatrix(); spray.setMatrixAt(i, dummy.matrix);
    }
    spray.instanceMatrix.needsUpdate = true;
  };

  /* ----- Things that ride the treadmill: gates, kickers, the start and the finish ----- */
  const movers = new Set();
  const addMover = g => { movers.add(g); root.add(g); g.position.y = crest(g.position.z); return g; };
  const dropMover = g => { movers.delete(g); root.remove(g); };

  /* ----- The camera: a composed view plus a follow of Finn, a little speed shake and a lens kick ----- */
  const cam = { p: new THREE.Vector3(0, 4.6, 8.6), t: new THREE.Vector3(0, 0.9, -9), fov: 46, follow: 0.45 };
  const VP = [0, 0, 0], VT = [0, 0, 0];
  const camTo = ([p, t, fov = cam.fov, follow = cam.follow], sec) => {
    const p0 = cam.p.clone(), t0 = cam.t.clone(), f0 = cam.fov, w0 = cam.follow, p1 = new THREE.Vector3(...p), t1 = new THREE.Vector3(...t);
    return ctx.tween(sec, e => { cam.p.lerpVectors(p0, p1, e); cam.t.lerpVectors(t0, t1, e); cam.fov = f0 + (fov - f0) * e; cam.follow = w0 + (follow - w0) * e; }, 'inOut');
  };
  const camSet = (p, t, fov, follow = 0.45) => { cam.p.set(...p); cam.t.set(...t); cam.fov = fov; cam.follow = follow; };
  const VIEW = {
    ride: [[0, 3.8, 7.6], [0, 1.3, -9], 46, 0.45],
    start: [[2.4, 2.1, 7.2], [-0.2, 1.35, -1.6], 40, 0.3],
    air: [[2.4, 0.45, -4.6], [0.1, 1.75, 1.2], 54, 1],        // low and in front: Finn against the sky, the kicker lip below him
    jump: [[-3.4, 4.2, 7.8], [0, 2.3, -1.2], 46, 0.9],     // above and behind, so the turn drawn in the air reads
    finish: [[-1.2, 2.5, 6.8], [0.4, 1.1, -3], 42, 0.6],
    hero: [[0.4, 3.6, 11], [0, -0.4, -6], 40, 0.5],
  };

  /* ----- Steering ----- */
  let steerOn = false, gateTargets = [];
  const nearest = x => { let b = 0; for (let i = 1; i < 3; i++) if (Math.abs(LANES[i] - x) < Math.abs(LANES[b] - x)) b = i; return b; };
  const setLane = l => { if (l !== R.lane) { R.lane = l; ctx.sfx('carve'); } };
  const steerAt = (cx, cy) => {
    if (!steerOn || ctx.auto) return;
    const hit = gateTargets.length ? ctx.pick(cx, cy, gateTargets) : null;
    if (hit) { setLane(hit.object.userData.lane); return; }
    const p = ctx.groundAt(cx, cy, 0);
    setLane(p && p.z < 1 ? nearest(p.x) : ctx.pointer.x < -0.33 ? 0 : ctx.pointer.x > 0.33 ? 2 : 1);
  };
  ctx.onTap(steerAt);
  let lastPx = -1;

  /* ----- The frame ----- */
  ctx.every((dt, t) => {
    dt = Math.min(dt, 0.25);
    spd = base * slow;
    const d = spd * dt;
    scroll += d;
    moveScenery(scroll);
    for (const g of movers) {
      g.position.z += d; g.position.y = crest(g.position.z);
      if (g.userData.temp && g.position.z > 16) dropMover(g);
    }
    // Dragging a finger steers too.
    if (ctx.pointer.down && ctx.pointer.px !== lastPx) { lastPx = ctx.pointer.px; steerAt(ctx.pointer.px, ctx.pointer.py); }
    // Carving: a spring pulls Finn towards his lane, with a gentle S of turns while he rides.
    const wig = spd > 2 && !R.air ? Math.sin(t * 1.5) * 0.32 * Math.min(1, spd / SPEED) : 0, target = LANES[R.lane] + wig;
    const n = Math.ceil(dt / 0.02), h = dt / n;
    for (let i = 0; i < n; i++) { R.ax = 16 * (target - R.x) - 7.6 * R.vx; R.vx += R.ax * h; R.x += R.vx * h; }
    // On the kicker, then in the air.
    if (R.ramp) { const lz = -R.ramp.position.z; R.y = lz >= 0 && lz <= KL ? rampH(lz) : 0; R.pitch = lz >= 0 && lz <= KL ? Math.atan(KH * 1.7 / KL * Math.pow(1 - lz / KL, 0.7)) : 0; }
    if (R.air) {
      R.airP = Math.min(1, R.airP + dt * slow / 1.2);
      const p = R.airP; R.y = KH * (1 - p) + 4 * AIR * p * (1 - p);
      R.pitch *= 1 - Math.min(1, dt * 3);
    }
    if (!R.ramp && !R.air) { R.y *= 1 - Math.min(1, dt * 20); R.pitch *= 1 - Math.min(1, dt * 8); }
    const lean = R.air ? 0 : THREE.MathUtils.clamp(-R.vx * 0.1 - R.ax * 0.012, -0.42, 0.42), yaw = R.air ? 0 : -Math.atan2(R.vx, Math.max(spd, 2.5)) * 0.9;
    R.lean += (lean - R.lean) * Math.min(1, dt * 8); R.yaw += (yaw - R.yaw) * Math.min(1, dt * 8);
    rider.position.set(R.x, R.y, 0);
    rider.rotation.set(R.pitch, R.yaw, R.lean, 'YXZ');
    spin.rotation.y = R.spin;
    updateTrail(d);
    updateSpray(dt * Math.max(slow, 0.03));           // in slow motion the snow hangs in the air too
    // Camera. Upright screens bring it closer in behind Finn, so rider and gates fill the tall picture.
    const sh = Math.min(1, spd / SPEED) * (R.air ? 0 : 1), W = ctx.world, tall = W && W.h > W.w * 1.1, k = tall ? 0.85 : 1;
    VT[0] = cam.t.x + R.x * Math.min(1, cam.follow * 1.2); VT[1] = cam.t.y + R.y * 0.15 - (tall ? 0.9 : 0); VT[2] = cam.t.z;
    VP[0] = cam.p.x + R.x * cam.follow; VP[1] = cam.p.y + Math.sin(t * 13) * 0.012 * sh + R.y * 0.1; VP[2] = cam.p.z;
    if (k !== 1) { VP[0] = VT[0] + (VP[0] - VT[0]) * k; VP[1] = VT[1] + (VP[1] - VT[1]) * k; VP[2] = VT[2] + (VP[2] - VT[2]) * k; }
    ctx.view(VP, VT, cam.fov + sh * 3);
  });

  /* ----- The cast ----- */
  const startG = addMover(new THREE.Group());
  {
    const bag = new kit.Bag();
    for (const s of [-1, 1]) {
      bag.add(kit.cyl(0.13, 0.15, 3.4, 10), C.woodLight, { p: [s * 3.8, 1.7, 0] });
      bag.add(kit.sph(0.3, 8, 5), C.snow, { s: [1, 0.5, 1], p: [s * 3.8, 3.45, 0] });
      bag.add(kit.sph(0.6, 10, 6), C.snow, { s: [1, 0.35, 1], p: [s * 3.8, 0.02, 0] });
    }
    bag.add(kit.rbox(8, 0.2, 0.2, 0.06), C.woodDark, { p: [0, 3.25, 0] });
    bag.add(kit.rbox(3.4, 0.9, 0.1, 0.08), C.green, { p: [0, 2.7, 0] });
    bag.add(kit.rbox(8.2, 0.18, 0.34, 0.08), C.snow, { p: [0, 3.42, 0] });
    const m = bag.mesh(); m.position.z = -1.4; startG.add(m);
    const l = kit.label('START', { h: 0.62, color: '#ffffff' }); l.position.set(0, 2.7, -1.33); startG.add(l);
    const lights = kit.stringLights([-3.8, 3.2, -1.25], [3.8, 3.2, -1.25], 14, 0.25); startG.add(lights);
    const flag = kit.fence(3, 3); flag.position.set(-5.6, 0, -0.5); flag.rotation.y = 1.4; startG.add(flag);
    const flag2 = kit.fence(3, 3); flag2.position.set(5.6, 0, -0.5); flag2.rotation.y = -1.4; startG.add(flag2);
  }
  const coach = ctx.figure('elf', { parent: startG, at: [-2.4, -3.2], face: 0.45, pose: 'point', look: 0 });
  coach.carry(megaphone(kit), 'hand');
  const zeb = ctx.figure('zeb', { parent: startG, at: [2.0, -2.6], face: -0.5 });

  const finishG = new THREE.Group();
  {
    const bag = new kit.Bag();
    for (const s of [-1, 1]) {
      bag.add(kit.cyl(0.16, 0.18, 4, 10), C.red, { p: [s * 4.6, 2, 0] });
      for (let k = 0; k < 4; k++) bag.add(kit.cyl(0.165, 0.165, 0.3, 10), '#ffffff', { p: [s * 4.6, 0.5 + k * 0.9, 0] });
      bag.add(kit.sph(0.6, 10, 6), C.snow, { s: [1, 0.35, 1], p: [s * 4.6, 0.02, 0] });
    }
    bag.add(kit.rbox(9.6, 1.1, 0.14, 0.1), C.red, { p: [0, 3.55, 0] });
    bag.add(kit.rbox(9.8, 0.2, 0.36, 0.08), C.snow, { p: [0, 4.15, 0] });
    for (let i = 0; i < 16; i++) for (const y of [3.13, 3.97]) bag.add(kit.box(0.3, 0.14, 0.02), i % 2 ? '#ffffff' : C.coal, { p: [-4.5 + i * 0.6, y, 0.08] });
    finishG.add(bag.mesh());
    const l = kit.label('FINISH', { h: 0.72, color: '#ffffff' }); l.position.set(0, 3.55, 0.09); finishG.add(l);
    finishG.add(kit.stringLights([-4.6, 2.9, 0.15], [4.6, 2.9, 0.15], 16, 0.35));
    const line = new THREE.Mesh(kit.box(9.2, 0.02, 0.35), kit.mat(C.red)); line.position.y = 0.01; finishG.add(line);
    for (const s of [-1, 1]) { const f = kit.fence(16, 8); f.position.set(s * 6.2, 0, -11); f.rotation.y = Math.PI / 2; finishG.add(f); }
    for (const [x, z] of [[-5.4, -17], [5.4, -18]]) { const lp = kit.lamp(); lp.position.set(x, 0, z); finishG.add(lp); }
    const hut = kit.cabin({ sign: 'Cocoa' }); hut.position.set(-9.5, 0, -25); hut.rotation.y = 0.45; finishG.add(hut); ctx.smoke(hut, hut.userData.chimney);
    const tree = kit.bigTree(5); tree.position.set(8.5, 0, -23); finishG.add(tree);
    // A second, chequered FINISH banner behind the family, so the stopping place always reads as the finish.
    const b2 = new kit.Bag();
    for (const s of [-1, 1]) b2.add(kit.cyl(0.1, 0.12, 3.4, 8), C.red, { p: [s * 3.6, 1.7, -19.5] });
    b2.add(kit.rbox(7.4, 1.25, 0.1, 0.06), '#ffffff', { p: [0, 2.85, -19.5] });
    for (let i = 0; i < 24; i++) for (let j = 0; j < 2; j++) if ((i + j) % 2) b2.add(kit.box(0.3, 0.2, 0.02), C.coal, { p: [-3.45 + i * 0.3, 2.35 + j * 1.0, -19.43] });
    finishG.add(b2.mesh());
    const l2 = kit.label('FINISH', { h: 0.6, color: '#ffffff', bg: C.red, round: 0.5 }); l2.position.set(0, 2.85, -19.4); finishG.add(l2);
    for (const x of [-3.6, 3.6]) { const lp = kit.lightPool(2.2, 0.28); lp.position.set(x, 0.03, -18.6); finishG.add(lp); }
    ctx.every((dt, t) => tree.userData.twinkle(t));
  }
  const santa = ctx.figure('santa', { parent: finishG, at: [-2.4, -15.4], face: 0.15 });
  const mum = ctx.figure('mum', { parent: finishG, at: [2.2, -15.8], face: -0.2 });
  const daddy = ctx.figure('daddy', { parent: finishG, at: [3.6, -15.0], face: -0.35 });
  const family = [santa, mum, daddy];

  // The jump coach stands beside every kicker.
  const makeKicker = () => {
    const g = new THREE.Group(), bag = new kit.Bag(), W = 9.4, pts = [];
    for (let i = 0; i <= 14; i++) { const z = KL * i / 14; pts.push([-z, rampH(z)]); }
    pts.reverse();
    pts.push([0.4, KH], [1.7, 0]);
    bag.add(kit.extrude(pts.map(([u, v]) => [u, v]), W, 0.05), '#e8effc', { r: [0, Math.PI / 2, 0] });
    bag.add(kit.box(W + 0.05, 0.05, 0.42), C.blue, { p: [0, KH + 0.03, -0.2] });
    for (const s of [-1, 1]) {
      bag.add(kit.cyl(0.04, 0.04, 2.2, 6), '#ffffff', { p: [s * (W / 2 + 0.3), 1.1 + KH, -0.2] });
      bag.add(kit.extrude([[0, 0], [0.75, 0.22], [0, 0.44]], 0.02), s < 0 ? C.red : C.gold, { r: [0, s < 0 ? 0 : Math.PI, 0], p: [s * (W / 2 + 0.3), 2.8 + KH - 0.6, -0.2] });
    }
    for (const s of [-1, 1]) { const rail = []; for (let i = 0; i <= 10; i++) { const z = KL * i / 10; rail.push([s * W / 2, rampH(z) + 0.04, z]); } bag.add(kit.tube(rail, 0.07, 20, 6), C.blue); }
    for (const z of [0.9, 2.0, 3.2]) for (let i = -2; i <= 2; i++) bag.add(kit.box(0.5, 0.03, 0.09), C.blue, { r: [Math.atan(KH * 1.7 / KL * Math.pow(1 - z / KL, 0.7)), 0, 0], p: [i * 1.6, rampH(z) + 0.02, z] });
    const m = bag.mesh({ flat: true }); g.add(m);
    const elf = ctx.figure('elf', { parent: g, at: [-6.4, -0.6], face: 0.7, pose: 'point', look: 0 });
    elf.carry(megaphone(kit), 'hand');
    g.userData.elf = elf; g.userData.temp = true;
    return g;
  };

  // The coach's words at the top. Each showing has a number, so a later hide only hides its own words.
  let pid = 0;
  const show = (text, speak = true) => { ui.prompt(text, { who: 'elf', speak }); return ++pid; };
  const hide = id => { if (id === undefined || id === pid) ui.prompt(null); };

  /* ----- The top strip: the rule and the count so far ----- */
  let strip = null;
  const drawStrip = (run, nums, more, fresh = false) => {
    if (!strip) strip = ui.slot('top');
    // Upright, the coach's words wrap onto more lines, so the strip sits a little lower to clear them.
    strip.style.cssText = 'display:flex;align-items:center;gap:0.55rem;padding:0.55rem 0.9rem;border-radius:1.6rem' + (innerHeight > innerWidth * 1.1 ? ';margin-top:3.2rem' : '');
    const chip = (n, i, last) => `<span class="bdn${last && fresh ? ' bdnew' : ''}">${n}</span>`;
    const shown = nums.slice(-5);
    strip.innerHTML = `<style>
      .bdr{font-size:1.35rem;font-weight:600;color:#9d2420;white-space:nowrap;margin-right:0.2rem}
      .bdn,.bdq{min-width:3.4rem;height:3.4rem;padding:0 0.5rem;border-radius:1rem;display:grid;place-items:center;font-size:2.1rem;font-weight:700;color:#14254a;background:#eef3fd}
      .bdnew{background:#f3c24f;animation:bdpop .6s cubic-bezier(.2,1.6,.4,1)}
      .bdq{background:#fff;border:0.22rem dashed #3b74d1;color:#3b74d1;animation:bdq 1.4s ease-in-out infinite}
      @keyframes bdpop{from{transform:scale(.4)}to{transform:none}}
      @keyframes bdq{50%{transform:scale(1.1)}}
    </style><span class="bdr">${ruleShow(run)}</span>${shown.map((n, i) => chip(n, i, i === shown.length - 1)).join('')}${more ? '<span class="bdq">?</span>' : ''}`;
  };
  const clearStrip = () => { if (strip) { strip.remove(); strip = null; } };

  /* ----- A row of three gates ----- */
  const GCOL = [C.red, C.blue, C.green];
  const makeGate = (n, lane) => {
    const g = new THREE.Group(), bag = new kit.Bag(), col = GCOL[lane], half = 1.22, H = 3.15;
    for (const s of [-1, 1]) {
      bag.add(kit.cyl(0.05, 0.055, H, 8), '#ffffff', { p: [s * half, H / 2, 0] });
      for (let k = 0; k < 3; k++) bag.add(kit.cyl(0.057, 0.057, 0.24, 8), col, { p: [s * half, 0.3 + k * 0.5, 0] });
      bag.add(kit.sph(0.09, 8, 6), C.gold, { p: [s * half, H + 0.04, 0] });
      bag.add(kit.sph(0.24, 8, 5), C.snow, { s: [1, 0.35, 1], p: [s * half, 0.02, 0] });
    }
    bag.add(kit.rbox(2.46, 1.45, 0.06, 0.06), col, { p: [0, 2.4, 0] });
    const m = bag.mesh(); g.add(m);
    const face = kit.label(n, { h: 1.2, color: C.night, bg: '#fffaf0', round: 0.7 }); face.position.set(0, 2.4, 0.045); g.add(face);
    g.position.x = LANES[lane];
    g.userData = { lane, n, face };
    return g;
  };
  const goldGate = gate => {
    const l = kit.label(gate.userData.n, { h: 1.25, color: C.night, bg: C.gold, round: 0.7 }); l.position.copy(gate.userData.face.position); l.position.z += 0.01;
    gate.add(l); gate.userData.face.visible = false;
    const gl = kit.glow(C.warm, 4.2, 0.9); gl.position.set(0, 2.4, 0.3); gate.add(gl);
    ctx.tween(1.4, (e, k) => { gl.material.opacity = 0.9 * (1 - k); gl.scale.setScalar(3 + e * 2); });
  };
  const glowGate = gate => {
    const gl = kit.glow(C.warm, 4, 0.95); gl.position.set(0, 2.4, 0.3); gate.add(gl);
    ctx.tween(2.2, (e, k) => { gl.scale.setScalar(3.4 + Math.sin(k * 18) * 0.6); });
  };

  // Near misses: one more or one fewer (or the digits swapped), and a step that has gone wrong.
  const distractors = (want, run, shown) => {
    const s = Math.abs(run.step), dir = Math.sign(run.step), last = shown[shown.length - 1];
    const ok = v => v > 0 && v !== want && !shown.includes(v);
    const swap = want >= 10 && want < 100 && want % 10 !== 0 && Math.floor(want / 10) !== want % 10 ? (want % 10) * 10 + Math.floor(want / 10) : null;
    const A = rand.shuffle([want + 1, want - 1, ...(swap ? [swap, swap] : [])].filter(ok));
    const B = rand.shuffle([...[1, 2, 3, 5, 10].filter(o => o !== s).map(o => last + dir * o), want + dir * s, ...(s !== 10 ? [want + 10, want - 10] : [])].filter(v => ok(v) && v !== A[0]));
    return [A[0], B[0]];
  };

  /* ----- Turns ----- */
  const withDir = level === 3;
  const turnQueue = level === 1 ? [0.5, 0.25, 1, 0.5].map(a => ({ a, d: -1 }))
    : level === 2 ? [0.5, 0.75, 0.25, 1].map(a => ({ a, d: -1 }))
    : rand.shuffle([0.25, 0.5, 0.75, 1]).map(a => ({ a, d: rand() < 0.5 ? -1 : 1 }));
  const key = t => `${t.a}:${t.d}`, unkey = k => { const [a, d] = k.split(':'); return { a: +a, d: +d }; };
  const turnChoices = t => {
    let list;
    if (!withDir) list = (level === 1 ? [0.25, 0.5, 1] : [0.25, 0.5, 0.75, 1]).map(a => ({ a, d: -1 }));
    else {
      const same = v => ((((v.a * v.d - t.a * t.d) % 1) + 1) % 1) < 1e-6;      // ends facing the same way
      const others = rand.shuffle([0.25, 0.5, 0.75, 1].flatMap(a => [-1, 1].map(d => ({ a, d })))).filter(v => v.a !== t.a && !same(v));
      list = [t, { a: t.a, d: -t.d }, ...others.slice(0, 2)].sort((p, q) => p.a - q.a || p.d - q.d);
    }
    return list.map(v => ({ value: key(v), html: dial(v, withDir), color: TURN[v.a].col }));
  };

  // The arc drawn in the air while Finn spins: a faint whole circle, the part swept in gold and an arrowhead.
  const ARCN = 128;
  const arcG = new THREE.Group(); arcG.visible = false; root.add(arcG);
  const guide = new THREE.Mesh(new THREE.RingGeometry(1.2, 1.27, 96).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.45, side: THREE.DoubleSide, depthWrite: false, fog: false }));
  const sweptGeo = new THREE.RingGeometry(1.08, 1.4, ARCN, 1, Math.PI / 2, Math.PI * 2).rotateX(-Math.PI / 2);
  const swept = new THREE.Mesh(sweptGeo, new THREE.MeshBasicMaterial({ color: C.gold, transparent: true, opacity: 0.95, side: THREE.DoubleSide, depthWrite: false, fog: false }));
  const fanGeo = new THREE.CircleGeometry(1.08, ARCN, Math.PI / 2, Math.PI * 2).rotateX(-Math.PI / 2);
  const fan = new THREE.Mesh(fanGeo, new THREE.MeshBasicMaterial({ color: C.gold, transparent: true, opacity: 0.22, side: THREE.DoubleSide, depthWrite: false, fog: false }));
  const tick = new THREE.Mesh(kit.box(0.09, 0.02, 1.5), new THREE.MeshBasicMaterial({ color: '#ffffff', fog: false })); tick.position.set(0, 0, -0.75 - 0.15);
  const head = new THREE.Mesh(kit.cone(0.2, 0.36, 12), new THREE.MeshBasicMaterial({ color: C.gold, fog: false }));
  swept.renderOrder = fan.renderOrder = guide.renderOrder = 6;
  arcG.add(guide, fan, swept, tick, head);
  const UP = new THREE.Vector3(0, 1, 0), TAN = new THREE.Vector3();
  const drawArc = (frac, dir) => {
    const n = Math.round(ARCN * Math.min(1, frac));
    sweptGeo.setDrawRange(0, n * 6); fanGeo.setDrawRange(0, n * 3);
    arcG.scale.x = dir < 0 ? -1 : 1; arcG.rotation.x = 0.35;     // tipped a little towards the camera so it reads
    const a = frac * Math.PI * 2;                          // in arc space: anticlockwise from -z
    head.visible = frac > 0.02;
    head.position.set(-Math.sin(a) * 1.24, 0, -Math.cos(a) * 1.24);
    TAN.set(-Math.cos(a), 0, Math.sin(a)); head.quaternion.setFromUnitVectors(UP, TAN);
  };

  // Slow motion: a cool blue edge to the picture and faint air streaks drifting past (over the scene, under the cards).
  const slowMo = () => {
    const s = ui.slot('tl');
    s.style.cssText = 'position:fixed;inset:0;pointer-events:none;background:none;box-shadow:none;padding:0;border-radius:0;opacity:0';
    s.innerHTML = `<style>@keyframes bdstreak{from{background-position:0 0}to{background-position:0 -60vh}}</style>
      <div style="position:absolute;inset:0;background:radial-gradient(ellipse 75% 70% at 50% 38%, rgba(90,140,255,0) 40%, rgba(30,70,190,0.42) 100%)"></div>
      <div style="position:absolute;inset:0;opacity:0.5;background:repeating-linear-gradient(180deg, transparent 0 9vh, rgba(255,255,255,0.0) 9vh, rgba(255,255,255,0.55) 12vh, transparent 16vh);-webkit-mask-image:repeating-linear-gradient(90deg, transparent 0 11vw, #000 11vw calc(11vw + 2px), transparent calc(11vw + 2px) 23vw);mask-image:repeating-linear-gradient(90deg, transparent 0 11vw, #000 11vw calc(11vw + 2px), transparent calc(11vw + 2px) 23vw);animation:bdstreak 6s linear infinite"></div>`;
    return s;
  };

  /* ----- Zeb's countdown ----- */
  const takeAuto = () => (ui.ui && ui.ui.takeAuto ? ui.ui.takeAuto() : !!ctx.auto);
  async function countdown() {
    const z = await ui.zebTurn(SAY.zeb);
    zeb.setPose('point');
    let cur = 0, resolve = null;
    const btns = [3, 2, 1].map((n, i) => ui.button(String(n), { kind: 'zeb', round: true, pos: 'bc', onTap: () => { if (i === cur && resolve) { const r = resolve; resolve = null; r(); } } }));
    btns.forEach(b => { b.el.style.fontSize = '4.2rem'; b.el.style.marginBottom = '1.2rem'; b.el.style.transition = 'transform 0.2s, opacity 0.2s, background 0.2s'; });
    const light = () => btns.forEach((b, i) => { b.enable(i === cur); b.el.style.transform = i === cur ? 'scale(1.12)' : 'scale(0.9)'; });
    let beat = 0;
    const off = ctx.every(dt => { if ((beat += dt) > 1.1) { beat = 0; if (btns[cur]) btns[cur].pulse(); } });
    for (cur = 0; cur < 3; cur++) {
      light();
      await ctx.promise(res => { resolve = res; if (takeAuto()) ctx.wait(0.6).then(() => { if (resolve === res) { resolve = null; res(); } }); });
      ctx.sfx('count');
      const b = btns[cur]; b.enable(false); b.el.style.background = C.gold; b.el.style.color = C.night; b.el.style.opacity = '1';
      coach.gesture('cheer', 0.5);
      await ctx.say(SAY.counts[cur]);
      if (ctx.auto) await ctx.wait(0.4);
    }
    off();
    cur = 9; btns.forEach(b => b.remove());
    z.end();
    ctx.sfx('go');
    ctx.say(SAY.go);
    zeb.setPose('cheer'); coach.setPose('cheer');
  }

  /* ----- One run ----- */
  async function startRun(r) {
    // Back at the top: the start arch round Finn, Zeb and the coach beside it.
    startG.position.z = 0; startG.visible = true; movers.add(startG);
    root.remove(finishG); movers.delete(finishG);
    if (zeb.group.parent !== startG) { startG.add(zeb.group); }
    zeb.place(2.0, -2.6, -0.5); zeb.setPose('stand'); coach.setPose('point');
    R.lane = 1; R.x = 0; R.vx = 0; R.spin = 0; R.skid = 0; base = 0; slow = 1;
    finn.setPose('board');
    camSet(...VIEW.start);
    if (r === 0) {
      await ui.card(SAY.hello, { who: 'elf', button: "Let's ride" });
      await ui.card(SAY.steer, { who: 'elf' });
    }
    await countdown();
    camTo(VIEW.ride, 2.4);
    await ctx.tween(2.2, e => { base = SPEED * e; }, 'in');
    zeb.setPose('stand'); coach.setPose('point');
  }

  async function ride(run, r) {
    const seq = seqOf(run), shown = seq.slice(0, 2);
    let idx = 2, rows = 0, jumps = 0, wrongDone = false;
    drawStrip(run, shown, true);
    const p0 = show(`${ruleSay(run)} ${SAY.first}`);
    if (P.has('debugjump') && r === 0) { await jump(r); jumps++; }
    const rowsWanted = P.has('debugfinish') ? 0 : 99;
    while (idx < seq.length && rows < 9 && rows < rowsWanted) {
      if ((rows === 2 || rows === 4) && jumps < 2) { await jump(r, jumps); jumps++; drawStrip(run, shown, true); }
      const want = seq[idx], [d1, d2] = distractors(want, run, shown);
      const nums = rand.shuffle([want, d1, d2]), right = nums.indexOf(want);
      const row = new THREE.Group(); row.position.z = ROW_AT; row.userData.temp = true;
      const gates = nums.map((n, lane) => makeGate(n, lane));
      row.add(...gates); addMover(row);
      gates.forEach(g => ctx.popIn(g, 0.5));
      gateTargets = gates; steerOn = true;
      if (ctx.auto) {
        const wrong = ctx.auto === 'wrong' && !wrongDone;
        if (wrong) wrongDone = true;
        ctx.wait(1.6).then(() => { if (ctx.auto) setLane(wrong ? (right + 1 + rand.int(0, 1)) % 3 : right); });
      }
      await ctx.until(() => row.position.z >= -1.3);
      rows++;
      const lane = nearest(R.x);
      if (P.has('debug')) console.log('[board] row', want, 'right', right, 'lane', R.lane, 'x', R.x.toFixed(2), 'gates', gates.map(g => g.position.x).join(','), 'cam', ctx.world?.camera?.position?.x?.toFixed(2));
      if (lane === right) {
        idx++; shown.push(want);
        ctx.sfx('ding'); goldGate(gates[right]);
        const at = new THREE.Vector3(); gates[right].getWorldPosition(at); at.y += 2.2; ctx.burst(at, { n: 22, star: true, speed: 3.2 });
        drawStrip(run, shown, idx < seq.length, true);
        hide(p0);
        ctx.say(`${want}!`);
      } else {
        ctx.sfx('nope'); glowGate(gates[right]);
        const pm = show(SAY.tryNext);
        ctx.wait(2.6).then(() => hide(pm));
      }
      gateTargets = [];
      // Slalom gates are bendy: once Finn is through, they flop down into the snow out of the camera's way.
      ctx.until(() => row.position.z >= 1.6).then(() => gates.forEach((g, i) => ctx.wait(i * 0.05).then(() => {
        ctx.tween(0.32, e => { g.rotation.x = -e * 1.5; }, 'in').then(() => { const at = new THREE.Vector3(); g.getWorldPosition(at); at.z -= 1.5; ctx.puff(at, { n: 5, size: 0.2, life: 0.5 }); ctx.popOut(g, 0.3); });
      })));
    }
    hide(p0);
    steerOn = false;
    await ctx.wait(0.6);
  }

  async function jump(r, n = 0) {
    show(SAY.jump);
    const k = makeKicker(); k.position.z = KICK_AT; addMover(k);
    await ctx.until(() => k.position.z >= -KL - 0.2);
    R.ramp = k;
    await ctx.until(() => k.position.z >= 0);
    R.ramp = null; R.air = true; R.airP = 0;
    ctx.sfx('whoosh');
    // A plume of snow off the lip; in slow motion it hangs in the air round him.
    for (let i = 0; i < 60; i++) emit(R.x + (Math.random() - 0.5) * 1.2, KH + Math.random() * 0.2, 0.2 + Math.random() * 0.5,
      (Math.random() - 0.5) * 2.6, 1.2 + Math.random() * 3.4, 0.6 + Math.random() * 2.2, 0.05 + Math.random() * 0.08, 1.2 + Math.random() * 0.8);
    hide();
    if (strip) strip.style.visibility = 'hidden';                 // the count comes back after the landing
    camTo(VIEW.air, 0.7);
    await ctx.until(() => R.airP >= 0.42);
    const fx = slowMo();
    await ctx.tween(0.35, e => { slow = 1 - e * 0.985; fx.style.opacity = String(e); }, 'out');
    // The coach calls the turn; Finn picks how to spin.
    const target = turnQueue[0];
    k.userData.elf.gesture('cheer', 1);
    ctx.sfx('horn');
    const wrongAuto = ctx.auto === 'wrong' && n === 0;
    const choices = turnChoices(target);
    if (P.has('debug')) console.log('[board] jump', n, 'y', R.y.toFixed(2), 'x', R.x.toFixed(2), 'airP', R.airP.toFixed(2), 'cam', cam.p.toArray().map(v => v.toFixed(1)).join(','));
    const autoV = wrongAuto ? choices.find(c => c.value !== key(target)).value : key(target);
    const pickedK = await ui.ask(callText(target, withDir), choices, { who: 'elf', cols: choices.length, auto: autoV });
    const picked = unkey(pickedK), match = pickedK === key(target);
    // The spin, slowly, with the arc drawn in the air (seen from above, so the turn reads).
    await camTo(VIEW.jump, 0.6);
    arcG.visible = true; arcG.position.set(R.x, R.y + 0.62, 0); drawArc(0, picked.d);
    const ang = picked.a * Math.PI * 2, sec = 1.2 + picked.a * 2.2;
    ctx.sfx('swish');
    const s0 = R.spin;
    await ctx.tween(sec, e => { R.spin = s0 + picked.d * ang * e; drawArc(picked.a * e, picked.d); arcG.position.y = R.y + 0.62; }, 'inOut');
    const tag = kit.label(`${TURN[picked.a].deg}°`, { h: 0.5, color: C.night, bg: C.gold, round: 1 }); tag.position.set(R.x + 1.7, R.y + 1.3, 0.6); root.add(tag); if (ctx.world?.camera) tag.lookAt(ctx.world.camera.position);
    ctx.popIn(tag, 0.3);
    ctx.sfx(match ? 'sparkle' : 'pop');
    if (P.has('holdspin')) await ctx.until(() => false);           // screenshots: stay in the air after the spin
    await ctx.wait(ctx.auto ? 0.3 : 1.1);
    // Speed comes back and Finn lands, whatever he picked.
    await ctx.tween(0.5, e => { slow = 0.015 + e * 0.985; fx.style.opacity = String(1 - e); }, 'in');
    fx.remove();
    await ctx.until(() => R.airP >= 1);
    R.air = false; R.y = 0;
    ctx.sfx('land'); ctx.shake(0.08, 0.35); burstSpray(30, 1.1);
    arcG.visible = false; root.remove(tag); tag.geometry.dispose(); tag.material.map.dispose(); tag.material.dispose();
    camTo(VIEW.ride, 1.2);
    // Ride out of it facing down the hill again.
    const back = Math.round(R.spin / (Math.PI * 2)) * Math.PI * 2, from = R.spin;
    ctx.wait(0.5).then(() => ctx.tween(0.7, e => { R.spin = from + (back - from) * e; }, 'inOut').then(() => { R.spin = 0; }));
    let text;
    if (match) {
      turnQueue.push(turnQueue.shift());
      ctx.burst(new THREE.Vector3(R.x, 1.6, -0.5), { n: 30, star: true, speed: 4 });
      finn.gesture('hooray', 1.2);
      text = matchText(target, withDir);
    } else text = missText(picked, target, withDir, !(r === 1 && n === 1));
    const pt = show(text, false);
    await ctx.say(text);
    await ctx.wait(ctx.auto ? 0.2 : 0.8);
    hide(pt);
  }

  async function finishRun(r) {
    hide();
    clearStrip();
    if (r === 1) { finishG.add(zeb.group); zeb.place(1.0, -14.3, 0.1); zeb.setPose('stand'); }
    for (const f of family) f.setPose('wave');
    finishG.position.z = -90; addMover(finishG);
    R.lane = 1;
    await ctx.until(() => finishG.position.z >= -15);
    // Slow down smoothly so the line passes and Finn stops just after it with a big skid.
    const dist = 24.5, T = 2 * dist / SPEED;
    camTo(VIEW.finish, T);
    let cheered = false;
    await ctx.tween(T, (e, k) => {
      base = SPEED * (1 - k);
      R.skid = k > 0.55 ? Math.min(1, (k - 0.55) / 0.15) * (1 - Math.max(0, (k - 0.92) / 0.08)) : 0;
      R.spin = -Math.PI / 2 * 0.85 * smooth(0.5, 0.8, k);
      if (!cheered && finishG.position.z >= 0) { cheered = true; ctx.sfx('fanfare'); for (const f of [...family, ...(r === 1 ? [zeb] : [])]) f.setPose('cheer'); }
    }, 'lin');
    base = 0; R.skid = 0;
    finn.setPose('hooray');
    ctx.burst(new THREE.Vector3(R.x, 1.8, -1), { n: 40, star: true, speed: 4.5 });
    await ctx.say(SAY.finish);
    await ctx.wait(ctx.auto ? 0.3 : 1.4);
    if (r === 0) {
      await ui.card(SAY.run1, { who: 'elf', button: 'Run two' });
      // Up the chairlift: look up at the sky, swap the scenery, look back down at the start.
      await camTo([[cam.p.x, cam.p.y + 2, cam.p.z], [0, 16, -40]], 1.1);
      for (const f of family) f.setPose('stand');
    } else {
      await ui.card(SAY.end, { who: 'santa' });
      await ui.fact(SAY.fact1, { source: 'https://en.wikipedia.org/wiki/Turn_(angle)' });
      await ui.fact(SAY.fact2, { source: 'https://olympics.com/en/athletes/shaun-white', who: 'finn' });
      // The hero shot the patch card sits under: the finish, everyone cheering, held for a moment.
      for (const f of [...family, zeb]) f.setPose('cheer');
      finn.setPose('hooray');
      // Finn glides the last few metres to his family (the finish slides up to him) while the camera pulls back.
      const z0 = finishG.position.z;
      ctx.tween(1.4, e => { finishG.position.z = z0 + 4 * e; }, 'inOut');
      await camTo(VIEW.hero, 1.4);
      ctx.sfx('sparkle'); ctx.burst(new THREE.Vector3(0, 3, -4), { n: 46, star: true, speed: 4.5 });
      await ctx.wait(2);
    }
  }

  /* ----- The game ----- */
  const runs = runOptions(level).map(list => rand.pick(list));
  const firstRun = P.get('debugrun') === '2' ? 1 : 0;
  let clock = 0;
  ctx.every(dt => { clock += dt; });
  for (let r = firstRun; r < 2; r++) {
    await startRun(r);
    await ride(runs[r], r);
    await finishRun(r);
  }
  if (P.has('debug')) console.log('[board] game took', Math.round(clock), 's');
}

/* ----- Models ----- */

// A kid's snowboard, 1.3 m long, lying along z with its nose towards -z. Its top is at y = 0.07.
function makeBoard(kit) {
  const { C } = kit, bag = new kit.Bag(), top = '#1f9a8f';
  // The outline seen from above (straight sides, rounded nose and tail), pushed up into a plank and bent up at the ends.
  const plank = (hw, half, er, th, y) => {
    const pts = [], n = 20, m = 12;
    for (let i = 0; i <= n; i++) pts.push([hw, -half + i * 2 * half / n]);
    for (let i = 1; i < m; i++) { const a = i / m * Math.PI; pts.push([hw * Math.cos(a), half + er * Math.sin(a)]); }
    for (let i = n; i >= 0; i--) pts.push([-hw, -half + i * 2 * half / n]);
    for (let i = 1; i < m; i++) { const a = Math.PI + i / m * Math.PI; pts.push([hw * Math.cos(a), -half + er * Math.sin(a)]); }
    const g = kit.extrude(pts, th).rotateX(-Math.PI / 2), p = g.attributes.position;
    for (let i = 0; i < p.count; i++) { const a = Math.abs(p.getZ(i)) - 0.4; if (a > 0) p.setY(i, p.getY(i) + a * a * 2.4); }
    g.translate(0, y, 0); g.computeVertexNormals();
    return g;
  };
  bag.add(plank(0.15, 0.5, 0.15, 0.014, 0.012), C.night);
  bag.add(plank(0.145, 0.5, 0.145, 0.03, 0.034), top);
  // Stripes and a red nose (the nose points down the hill, so a turn can be seen).
  bag.add(kit.box(0.29, 0.01, 0.08), C.gold, { p: [0, 0.052, -0.12] });
  bag.add(kit.box(0.29, 0.01, 0.04), C.gold, { p: [0, 0.052, 0.0] });
  bag.add(kit.box(0.29, 0.01, 0.12), C.red, { r: [0.5, 0, 0], p: [0, 0.09, -0.52] });
  for (const z of [-0.23, 0.23]) {
    bag.add(kit.rbox(0.2, 0.03, 0.14, 0.01), C.coal, { p: [0, 0.065, z] });
    bag.add(kit.rbox(0.03, 0.15, 0.13, 0.012), C.coal, { p: [-0.1, 0.13, z] });
    bag.add(kit.rbox(0.18, 0.04, 0.05, 0.015), C.red, { p: [0.01, 0.12, z] });
  }
  const m = bag.mesh();
  return m;
}

// The coach's red megaphone, its bell pointing along +z.
function megaphone(kit) {
  const bag = new kit.Bag();
  bag.add(kit.cyl(0.12, 0.035, 0.28, 12, true), kit.C.red, { r: [Math.PI / 2, 0, 0], p: [0, 0, 0.14] });
  bag.add(kit.torus(0.12, 0.018, 6, 14), '#ffffff', { p: [0, 0, 0.28] });
  bag.add(kit.cyl(0.025, 0.025, 0.12, 6), kit.C.coal, { p: [0, -0.07, 0.05] });
  const m = bag.mesh();
  m.material = kit.mat('#ffffff', { vertexColors: true, side: THREE.DoubleSide });
  return m;
}

// A dial for a turn button: the whole circle faint, the part to turn shaded, an arrow sweeping round from the top.
function dial({ a, d }, withDir) {
  const col = TURN[a].col, R = 34, cx = 50, cy = 52, sweep = a * 360, end = Math.max(0, sweep - 16);
  const pt = deg => { const r = deg * Math.PI / 180, s = d < 0 ? 1 : -1; return [cx + s * R * Math.sin(r), cy - R * Math.cos(r)]; };
  const [ex, ey] = pt(end), large = end > 180 ? 1 : 0, sw = d < 0 ? 1 : 0;
  const [fx, fy] = pt(Math.min(sweep, 359.9)), fl = sweep > 180 ? 1 : 0;
  const wedge = a >= 1 ? `<circle cx="${cx}" cy="${cy}" r="${R}" fill="${col}" fill-opacity="0.16"/>` : `<path d="M${cx} ${cy} L${cx} ${cy - R} A${R} ${R} 0 ${fl} ${sw} ${fx.toFixed(1)} ${fy.toFixed(1)} Z" fill="${col}" fill-opacity="0.18"/>`;
  // The arrowhead at the end of the sweep, pointing along the circle.
  const r = sweep * Math.PI / 180, s = d < 0 ? 1 : -1, tip = pt(sweep), tx = s * Math.cos(r), ty = Math.sin(r);
  const bx = tip[0] - tx * 14, by = tip[1] - ty * 14, nx = -ty, ny = tx;
  const arrow = `<path d="M${(tip[0] + tx * 3).toFixed(1)} ${(tip[1] + ty * 3).toFixed(1)} L${(bx + nx * 10).toFixed(1)} ${(by + ny * 10).toFixed(1)} L${(bx - nx * 10).toFixed(1)} ${(by - ny * 10).toFixed(1)} Z" fill="${col}"/>`;
  const svg = `<svg viewBox="0 0 100 100" style="width:5.4rem;height:5.4rem" aria-hidden="true">
    <circle cx="${cx}" cy="${cy}" r="${R}" fill="none" stroke="#d5def2" stroke-width="5"/>${wedge}
    <path d="M${cx} ${cy - R} A${R} ${R} 0 ${large} ${sw} ${ex.toFixed(1)} ${ey.toFixed(1)}" fill="none" stroke="${col}" stroke-width="9" stroke-linecap="round"/>${arrow}
    <rect x="${cx - 2.5}" y="${cy - R - 11}" width="5" height="16" rx="2.5" fill="#14254a"/><circle cx="${cx}" cy="${cy}" r="5" fill="#14254a"/></svg>`;
  const words = `<span style="font-size:1.35rem;line-height:1.1">${TURN[a].Name}</span>`;
  return svg + words + (withDir ? `<small>${DIRW[d]}</small>` : '<small>turn</small>');
}
