// The reindeer. A Reindeer faces +z when its heading is 0, stands about 1.15 m at the shoulder (antler tips about
// 2.1 m, body about 1.5 m long) and trots, gallops (for flying), grazes, sits and squats.
//   const r = new Reindeer({ harness: true });  parent.add(r.group);  scope.every(dt => r.update(dt));
//   (inside a game, ctx.reindeer({ at: [x, z], face: 0 }) does all three)
//
// Modes (setMode):
//   idle   standing, breathing, blinking, flicking its ears and tail, looking about, resting a hind leg
//   graze  head down eating, lifting it now and then to chew
//   gallop the big airborne gallop used when flying with the sleigh (legs reach and tuck; hooves need not touch)
//   poo    a comic squat with the tail up and eyes screwed shut (the game puts the poo at r.rear)
//   happy  little bouncy jumps with all four hooves off the snow, tail wagging
//   sit    sits back on its haunches like a dog
//   nod    nods "yes"
//   shake  shakes the snow off its coat, now and then
//   sniff  nose low, sniffing about
//   look   head up, looking left and right
//   rear   rears up on its hind legs, pawing the air
//   lie    lies down with its legs folded under, chewing
// walkTo() is a trot: diagonal pairs of legs move together, and the hooves stay planted while they are on the snow.
//
// How it is drawn: the whole animal (and its harness) is ONE skinned mesh with vertex colours, so it costs one draw
// call. Its joints are bones: body, chest (breathes), neck, neck2, head, jaw, ears, eyelids, tail, bells, and three
// bones per leg (upper, lower, hoof). The neck and the tops of the legs are weighted across two bones so they bend
// softly. The legs are placed by a little two-bone IK: each mode says where the hooves go and the knees work it out.
// The fields body, neck, head, tail and legs (front +x, front -x, back +x, back -x) are these bones (Object3Ds).
import * as THREE from 'three';
import { mergeGeometries, mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';
import { C, T, cyl, cone, sph, dome, torus, VCOL, glow } from './kit.js';
import { Mover, damp } from './mover.js';

const FUR = '#8f5e40', CREAM = '#efe2c9', MANE = '#e9dcc2', MUZZLE = '#cfbb9f', ANTLER = '#c9ac84', ANTLER_TIP = '#f4ead6';
const HOOF = '#352b26', EYE = '#231814', EYE_RING = '#4a3426', EAR_IN = '#dcb9a4', NOSE = '#3a2a26';
const HOOF_H = 0.088;                 // height of the fetlock joint above the hoof's sole
const NECK_DIR = [0, 0.848, 0.53];    // the neck leans forward about 32 degrees from upright
const EYE_OPEN = -0.95, EYE_SHUT = 1.5;

// 0 below e0, 1 above e1, smooth in between (works with e0 > e1 too).
const sm = (e0, e1, x) => { const t = Math.min(1, Math.max(0, (x - e0) / (e1 - e0))); return t * t * (3 - 2 * t); };
const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
const _v = new THREE.Vector3(), _c = new THREE.Color(), _c2 = new THREE.Color();

// A tube along a smooth curve that tapers from r0 to r1, with a rounded tip: an antler beam or tine.
function horn(pts, r0, r1, seg = 8, rs = 4) {
  const curve = new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(...p)));
  const g = new THREE.TubeGeometry(curve, seg, 1, rs, false), pos = g.attributes.position, P = new THREE.Vector3();
  for (let i = 0; i <= seg; i++) {
    curve.getPointAt(i / seg, P);
    const r = r0 + (r1 - r0) * Math.pow(i / seg, 0.85);
    for (let j = 0; j <= rs; j++) {
      const k = i * (rs + 1) + j;
      _v.fromBufferAttribute(pos, k).sub(P).multiplyScalar(r).add(P);
      pos.setXYZ(k, _v.x, _v.y, _v.z);
    }
  }
  const tip = sph(r1 * 1.05, 5, 3); const e = pts[pts.length - 1]; tip.translate(e[0], e[1], e[2]);
  return mergeGeometries([g.toNonIndexed(), tip.toNonIndexed()].map(x => { x.deleteAttribute('uv'); return x; }));
}

// Builds one skinned mesh. Pieces are drawn in the frame of the bone they ride on; wfn(p) can share a vertex
// between two bones ([boneA, wA, boneB, wB]) so a joint bends softly instead of creasing.
class Skin {
  constructor() { this.root = new THREE.Bone(); this.bones = [this.root]; this.parts = []; this.index = new Map([[this.root, 0]]); }
  bone(parent, x, y, z) {
    const b = new THREE.Bone(); b.position.set(x, y, z); parent.add(b);
    this.index.set(b, this.bones.length); this.bones.push(b); return b;
  }
  // color: a colour, or fn(p, outColour) for a soft gradient over the piece (p in the bone's frame).
  add(geo, color, bone, xf, wfn) {
    let g = geo.index ? geo.toNonIndexed() : geo;
    if (xf) T(g, xf);
    for (const k of Object.keys(g.attributes)) if (k !== 'position' && k !== 'normal') g.deleteAttribute(k);
    if (!g.attributes.normal) g.computeVertexNormals();
    const pos = g.attributes.position, n = pos.count, col = new Float32Array(n * 3), si = new Uint16Array(n * 4), sw = new Float32Array(n * 4);
    const fixed = typeof color === 'function' ? null : new THREE.Color(color), bi = this.index.get(bone);
    for (let i = 0; i < n; i++) {
      _v.fromBufferAttribute(pos, i);
      const c = fixed || color(_v, _c);
      col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b;
      const w = wfn && wfn(_v);
      if (w) { si[i * 4] = this.index.get(w[0]); sw[i * 4] = w[1]; si[i * 4 + 1] = this.index.get(w[2]); sw[i * 4 + 1] = w[3]; }
      else { si[i * 4] = bi; sw[i * 4] = 1; }
    }
    g.setAttribute('color', new THREE.BufferAttribute(col, 3));
    g.setAttribute('skinIndex', new THREE.BufferAttribute(si, 4));
    g.setAttribute('skinWeight', new THREE.BufferAttribute(sw, 4));
    g.applyMatrix4(bone.matrixWorld);          // into the mesh's frame (the rig is at the mesh's origin)
    this.parts.push(g);
    return this;
  }
  mesh() {
    const geo = mergeGeometries(this.parts, false); for (const p of this.parts) p.dispose(); this.parts = [];
    const m = new THREE.SkinnedMesh(geo, VCOL);
    m.add(this.root); m.updateMatrixWorld(true); m.bind(new THREE.Skeleton(this.bones));
    m.castShadow = m.receiveShadow = true;
    // Poses reach well outside the standing shape (rearing, grazing), so cull with a generous fixed sphere.
    m.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 1.1, 0), 2.1);
    return m;
  }
}

export class Reindeer extends Mover {
  // opts: { nose: colour (dark by default, '#f08a9a' for a rosy one that glows), harness (red collar with bells,
  // girth strap and saddle blanket), s (size, 1 = adult), coat (fur colour), name }.
  constructor(opts = {}) {
    super();
    this.opts = opts; this.walkSpeed = 1.5; this.stride = 4.5;
    this.mode = 'idle';
    this.name = opts.name || '';
    this.mt = 0;                     // seconds in the current mode
    // Damped joint values, and where each is heading this frame.
    this.j = { by: 0, bz: 0, pitch: 0, roll: 0, n1: 0, n2: 0, nyaw: 0, hp: 0.15, hyaw: 0, hroll: 0, jaw: 0, tailX: 0.25, tailZ: 0, earB: 0, lid: 0, chew: 0 };
    this.k = { ...this.j };
    this.fz = new Float32Array(4); this.fy = new Float32Array(4); this.fc = new Float32Array(4);     // damped hoof offsets
    this.tz = new Float32Array(4); this.ty = new Float32Array(4); this.tc = new Float32Array(4);     // their targets
    this.w = { gallop: 0, happy: 0, rear: 0 };
    this.cyc = { by: 0, pitch: 0, n1: 0, hp: 0, roll: 0 };
    // Little bits of life, each on its own random timer.
    const R = Math.random;
    this.life = { blink: 1 + R() * 3, blinkT: 9, earL: 2 + R() * 4, earLT: 9, earR: 3 + R() * 4, earRT: 9, tail: 1 + R() * 3, tailT: 9,
      look: 2 + R() * 4, lookYaw: 0, shift: 5 + R() * 8, cock: R() < 0.5 ? 2 : 3, toss: 8 + R() * 10, tossT: 9, puff: 1 + R() * 3, puffT: 9 };
    this._build(opts);
    this.group.scale.setScalar(opts.s || 1);
    this.group.userData.reindeer = this;
  }

  _build(o) {
    const coat = new THREE.Color(o.coat || FUR), dark = coat.clone().multiplyScalar(0.7), back = coat.clone().multiplyScalar(0.82);
    const belly = coat.clone().lerp(new THREE.Color(CREAM), 0.42), cream = new THREE.Color(CREAM), mane = new THREE.Color(MANE);
    const legDark = coat.clone().multiplyScalar(0.62), muzzle = new THREE.Color(MUZZLE), face = coat.clone().multiplyScalar(0.86);
    const sk = new Skin(), b = sk.bone.bind(sk);

    // ---- Bones ----
    this.body = b(sk.root, 0, 0.95, 0);
    this.chest = b(this.body, 0, 0, 0);
    this.tail = b(this.body, 0, 0.1, -0.78);
    this.neck = b(this.body, 0, 0.13, 0.5);
    const [ax, ay, az] = NECK_DIR;
    this.neck2 = b(this.neck, 0, ay * 0.26, az * 0.26);
    this.head = b(this.neck2, 0, ay * 0.27, az * 0.27);
    this.jaw = b(this.head, 0, -0.085, 0.04);
    this.ears = [1, -1].map(s => { const e = b(this.head, s * 0.115, 0.1, -0.07); e.rotation.set(-0.15, s * 0.35, -s * 1.05); e.userData.s = s; return e; });
    const EYE_AT = s => [s * 0.112, 0.045, 0.09], EYE_YAW = 0.52;
    this.lids = [1, -1].map(s => { const l = b(this.head, ...EYE_AT(s)); l.rotation.order = 'YXZ'; l.rotation.y = s * EYE_YAW; l.rotation.x = EYE_OPEN; return l; });
    this.bells = o.harness ? b(this.neck, 0, 0, 0) : null;
    // Legs: [front +x, front -x, back +x, back -x]. Each has upper, lower and hoof bones.
    this.legs = []; this._leg = [];
    for (const [front, z, y, l1, l2] of [[true, 0.42, -0.02, 0.45, 0.42], [false, -0.48, 0.05, 0.47, 0.47]]) for (const s of [1, -1]) {
      const up = b(this.body, s * 0.15, y, z), low = b(up, 0, -l1, 0), hoof = b(low, 0, -l2, 0);
      this.legs.push(up); this._leg.push({ front, s, up, low, hoof, hy: y, hz: z, l1, l2 });
    }
    sk.root.updateMatrixWorld(true);

    // ---- Body: a lathed barrel, pushed into a deep chest, a hump at the withers and a tucked belly ----
    const prof = [[0.001, -0.82], [0.1, -0.8], [0.18, -0.75], [0.24, -0.66], [0.275, -0.52], [0.29, -0.32], [0.29, -0.08], [0.295, 0.15], [0.295, 0.35], [0.28, 0.5], [0.24, 0.6], [0.16, 0.67], [0.001, 0.7]];
    const barrel = new THREE.LatheGeometry(prof.map(([r, y]) => new THREE.Vector2(r, y)), 20);
    barrel.rotateX(Math.PI / 2); barrel.scale(0.86, 1, 1);
    { const p = barrel.attributes.position;
      for (let i = 0; i < p.count; i++) {
        let x = p.getX(i), y = p.getY(i); const z = p.getZ(i);
        if (y < 0) y *= 1 + 0.24 * sm(-0.3, 0.45, z) - 0.1 * sm(0.0, -0.6, z);
        else { const q = (y / 0.3) ** 2; y += q * (0.075 * Math.exp(-(((z - 0.3) / 0.2) ** 2)) + 0.02 * Math.exp(-(((z + 0.55) / 0.18) ** 2))); }
        x *= 1 + 0.06 * sm(-0.2, 0.4, z);
        p.setXYZ(i, x, y, z);
      }
      barrel.computeVertexNormals(); }
    const bodyCol = (p, c) => {
      c.copy(coat).lerp(back, sm(0.12, 0.3, p.y)).lerp(belly, sm(-0.17, -0.3, p.y));
      c.lerp(mane, sm(0.4, 0.6, p.z) * sm(0.05, -0.15, p.y));                 // pale chest under the neck
      return c.lerp(cream, sm(-0.62, -0.74, p.z) * sm(-0.2, -0.02, p.y));    // white rump patch round the tail
    };
    sk.add(barrel, bodyCol, this.chest);
    sk.add(sph(0.2, 10, 7), (p, c) => c.copy(mane).lerp(cream, sm(0.0, -0.2, p.y)).lerp(belly, sm(0.1, 0.17, Math.abs(p.x))), this.chest, { s: [0.85, 1.05, 0.7], p: [0, -0.06, 0.56] });   // chest ruff
    // Tail: short, brown on top and white underneath; it hangs from the rump.
    sk.add(sph(0.085, 9, 7), (p, c) => c.copy(cream).lerp(back, sm(-0.015, 0.03, p.z)), this.tail, { s: [0.9, 1.55, 0.55], p: [0, -0.08, -0.02] });

    // ---- Neck: one bendy tube over three bones, with a shaggy cream ruff underneath ----
    const L = 0.6, b0 = [0, -0.05, -0.03], nf = [0, -az, ay];    // nf points to the throat side
    const along = p => ((p.x - b0[0]) * ax + (p.y - b0[1]) * ay + (p.z - b0[2]) * az) / L;
    const throat = p => (p.x - b0[0]) * nf[0] + (p.y - b0[1]) * nf[1] + (p.z - b0[2]) * nf[2];
    const W = [null, 0, null, 0];
    const neckW = p => {
      const s = along(p);
      if (s < 0.28) { const k = sm(-0.08, 0.26, s); W[0] = this.body; W[1] = 1 - k; W[2] = this.neck; W[3] = k; }
      else if (s < 0.78) { const k = sm(0.32, 0.72, s); W[0] = this.neck; W[1] = 1 - k; W[2] = this.neck2; W[3] = k; }
      else { const k = sm(0.8, 1.05, s) * 0.6; W[0] = this.neck2; W[1] = 1 - k; W[2] = this.head; W[3] = k; }
      return W;
    };
    // The tube bulges out on the throat side into a soft pale ruff, like a real reindeer's thick neck fur.
    const radial = p => { const s = along(p) * L, rx = p.x - b0[0] - ax * s, ry = p.y - b0[1] - ay * s, rz = p.z - b0[2] - az * s; return (rx * nf[0] + ry * nf[1] + rz * nf[2]) / (Math.hypot(rx, ry, rz) || 1); };
    const neckCol = (p, c) => { const d = radial(p), s = along(p); c.copy(coat).lerp(back, sm(-0.3, -0.9, d)); return c.lerp(mane, sm(-0.1, 0.45, d) * sm(1.0, 0.62, s)); };
    const mid = [b0[0] + ax * L / 2, b0[1] + ay * L / 2, b0[2] + az * L / 2];
    const neckGeo = T(new THREE.CylinderGeometry(0.125, 0.21, L, 16, 9, true), { s: [0.84, 1, 1], r: [Math.acos(ay), 0, 0], p: mid });
    { neckGeo.deleteAttribute('uv'); const np = neckGeo.attributes.position;
      for (let i = 0; i < np.count; i++) {
        _v.fromBufferAttribute(np, i);
        const s = along(_v), d = radial(_v), sl = s * L;
        const bulge = 0.11 * sm(0.1, 0.32, s) * sm(0.9, 0.45, s) * Math.max(0, d) ** 1.4;
        const rx = _v.x - b0[0] - ax * sl, ry = _v.y - b0[1] - ay * sl, rz = _v.z - b0[2] - az * sl, rl = Math.hypot(rx, ry, rz) || 1;
        np.setXYZ(i, _v.x + rx / rl * bulge, _v.y + ry / rl * bulge, _v.z + rz / rl * bulge);
      } }
    const neckSmooth = mergeVertices(neckGeo); neckSmooth.computeVertexNormals();
    sk.add(neckSmooth, neckCol, this.neck, null, neckW);
    // A few longer locks hanging from the ruff, like a beard.
    const at = (s, out) => [b0[0], b0[1] + ay * L * s + nf[1] * out, b0[2] + az * L * s + nf[2] * out];
    for (let i = 0; i < 3; i++) {
      const s = 0.36 + i * 0.1, x = (i - 1) * 0.05, P = at(s, 0.27 - s * 0.085);
      sk.add(sph(0.045, 8, 6), mane, this.neck, { s: [1, 2.0, 0.8], r: [-0.25, 0, -x * 4], p: [x, P[1] - 0.06, P[2] - 0.02] }, neckW);
    }

    // ---- Head ----
    const headCol = (p, c) => c.copy(face).lerp(dark, sm(0.05, 0.14, p.y) * sm(0.1, -0.05, p.z)).lerp(muzzle, sm(0.12, 0.22, p.z));
    sk.add(sph(0.155, 14, 11), headCol, this.head, { s: [0.94, 0.92, 1.05], p: [0, 0.02, 0.02] });
    sk.add(sph(0.11, 12, 9), (p, c) => c.copy(face).lerp(muzzle, sm(0.1, 0.2, p.z)), this.head, { s: [0.92, 0.78, 1.45], r: [0.12, 0, 0], p: [0, -0.045, 0.18] });   // muzzle
    const nose = o.nose || NOSE;
    sk.add(sph(0.052, 12, 9), nose, this.head, { s: [1.2, 0.85, 0.85], p: [0, -0.035, 0.335] });
    sk.add(sph(0.06, 10, 8), dark, this.head, { s: [1.1, 0.6, 1.2], p: [0, 0.135, 0.02] });                                             // forelock between the antlers
    sk.add(sph(0.07, 10, 7), muzzle, this.jaw, { s: [0.8, 0.45, 1.7], p: [0, 0.0, 0.12] });                                          // lower jaw
    for (const s of [1, -1]) {
      const E = EYE_AT(s), yaw = s * EYE_YAW, fx = Math.sin(yaw), fz = Math.cos(yaw);
      sk.add(sph(0.054, 10, 6), EYE_RING, this.head, { s: [1, 1, 0.55], r: [0, yaw, 0], p: [E[0] - fx * 0.012, E[1], E[2] - fz * 0.012] });
      sk.add(sph(0.042, 12, 8), EYE, this.head, { p: E });
      // A highlight on each eye, both lit from the same side so the face reads as one.
      const d = _v.set(fx + 0.25, 0.5, fz).normalize();
      sk.add(sph(0.012, 6, 5), '#ffffff', this.head, { p: [E[0] + d.x * 0.035, E[1] + d.y * 0.035, E[2] + d.z * 0.035] });
      sk.add(sph(0.0065, 5, 4), '#ffffff', this.head, { p: [E[0] + fx * 0.04 - 0.01, E[1] - 0.012, E[2] + fz * 0.04] });
      // Eyelid: a fur shell over the top of the eye. Turning its bone rolls it down over the eye to blink.
      const lid = s > 0 ? this.lids[0] : this.lids[1];
      sk.add(dome(0.05, 12, 5), face, lid);
      // Ear: a soft leaf with a pale inside.
      const ear = s > 0 ? this.ears[0] : this.ears[1];
      sk.add(sph(0.05, 9, 7), face, ear, { s: [0.95, 1.85, 0.38], p: [0, 0.085, 0] });
      sk.add(sph(0.034, 8, 6), EAR_IN, ear, { s: [0.95, 1.8, 0.3], p: [0, 0.088, 0.011] });
      // Antlers: a beam sweeping back, out and up, then curling forward, with a brow tine over the face,
      // a bez tine, a back tine and a small palm at the top. The same on both sides.
      const A = pts => pts.map(([x, y, z]) => [s * x, y, z]);
      const antCol = (p, c) => c.set(ANTLER).lerp(_c2.set(ANTLER_TIP), sm(0.12, 0.5, p.y));
      sk.add(sph(0.032, 6, 4), dark, this.head, { p: [s * 0.065, 0.125, -0.035] });                                                     // pedicle
      sk.add(horn(A([[0.065, 0.12, -0.035], [0.12, 0.24, -0.12], [0.2, 0.38, -0.17], [0.27, 0.5, -0.13], [0.3, 0.6, -0.04], [0.28, 0.66, 0.05]]), 0.03, 0.012, 12, 5), antCol, this.head);
      sk.add(horn(A([[0.09, 0.18, -0.08], [0.11, 0.23, 0.02], [0.1, 0.25, 0.11]]), 0.018, 0.009), antCol, this.head);
      sk.add(horn(A([[0.15, 0.29, -0.15], [0.21, 0.34, -0.06], [0.24, 0.39, 0.03]]), 0.017, 0.008), antCol, this.head);
      sk.add(horn(A([[0.23, 0.44, -0.16], [0.3, 0.48, -0.24], [0.36, 0.55, -0.27]]), 0.017, 0.008), antCol, this.head);
      sk.add(horn(A([[0.29, 0.57, -0.08], [0.37, 0.62, -0.06], [0.41, 0.69, -0.02]]), 0.016, 0.008), antCol, this.head);
    }

    // ---- Legs ----
    for (const g of this._leg) {
      const { front, up, low, hoof, l1, l2 } = g, top = front ? 0.1 : 0.112;      // (chunky legs, to sit with the toy-like people)
      // The tops of the legs are shared with the body, so the shoulder and haunch stretch instead of creasing.
      const upW = p => { const k = sm(-0.16, 0.02, p.y) * 0.65; W[0] = up; W[1] = 1 - k; W[2] = this.body; W[3] = k; return W; };
      const upCol = (p, c) => c.copy(coat).lerp(legDark, sm(-0.15, -l1 + 0.05, p.y));
      if (front) sk.add(sph(0.13, 9, 7), upCol, up, { s: [0.62, 1.5, 0.95], p: [0, -0.07, 0.0] }, upW);              // shoulder
      else sk.add(sph(0.16, 9, 7), upCol, up, { s: [0.6, 1.3, 1.05], p: [0, -0.07, 0.03] }, upW);                       // haunch
      sk.add(new THREE.CylinderGeometry(top, 0.066, l1, 9, 3), upCol, up, { p: [0, -l1 / 2 - 0.02, front ? 0.01 : 0] }, upW);
      sk.add(sph(0.066, 7, 5), legDark, low, { s: [1, 1, front ? 1.05 : 1.25], p: [0, 0, front ? 0.005 : -0.012] });   // knee / hock
      const lowCol = (p, c) => c.copy(legDark).lerp(cream, sm(-l2 + 0.14, -l2 + 0.08, p.y));                              // pale sock
      sk.add(new THREE.CylinderGeometry(0.06, 0.055, l2, 9, 2), lowCol, low, { p: [0, -l2 / 2, 0] });
      sk.add(sph(0.066, 7, 5), cream, hoof, { s: [1, 1.1, 1.1], p: [0, 0.005, -0.004] });                                // fetlock tuft
      // Broad cloven hooves: two halves with a little gap, flat underneath, and two dewclaws behind.
      for (const h of [1, -1]) {
        sk.add(dome(0.064, 8, 3), HOOF, hoof, { s: [0.62, 1.4, 1.3], p: [h * 0.034, -HOOF_H, 0.02] });
        sk.add(sph(0.014, 4, 3), HOOF, hoof, { p: [h * 0.03, -0.035, -0.045] });
      }
    }

    // ---- Harness: red collar with gold bells, girth strap and a little saddle blanket ----
    if (o.harness) {
      const red = C.red, gold = C.gold, cp = 0.11, sh = 0.016;     // the collar sits low on the neck, a little forward
      const cc = [b0[0] + ax * L * cp, b0[1] + ay * L * cp + nf[1] * sh, b0[2] + az * L * cp + nf[2] * sh], CR = 0.222;
      sk.add(torus(CR, 0.032, 5, 20), red, this.neck, { s: [0.84, 1, 1], r: [Math.acos(ay) - Math.PI / 2, 0, 0], p: cc }, neckW);
      // Gold studs round the front half of the collar.
      for (let i = 0; i < 6; i++) {
        const a = (i - 2.5) * 0.42, r = CR + 0.026;
        sk.add(sph(0.017, 5, 3), gold, this.neck, { p: [cc[0] + Math.sin(a) * r * 0.84, cc[1] + Math.cos(a) * r * nf[1], cc[2] + Math.cos(a) * r * nf[2]] }, neckW);
      }
      // Bells hang under the front of the collar and swing on their own bone.
      this.bells.position.set(cc[0] + nf[0] * (CR + 0.01), cc[1] + nf[1] * (CR + 0.01), cc[2] + nf[2] * (CR + 0.01));
      sk.root.updateMatrixWorld(true);
      for (const x of [-0.09, 0, 0.09]) {
        const y = -0.045 - (x ? 0 : 0.01);
        sk.add(sph(0.038, 8, 6), gold, this.bells, { p: [x, y, 0] });
        sk.add(sph(0.01, 4, 3), C.goldDark, this.bells, { s: [2.4, 0.5, 1], p: [x, y - 0.012, 0.034] });
        sk.add(torus(0.012, 0.004, 3, 6), C.goldDark, this.bells, { p: [x, y + 0.04, 0] });
      }
      // Girth strap just behind the front legs, and the blanket on the back with a gold border.
      sk.add(torus(0.33, 0.026, 5, 22), red, this.chest, { s: [0.88, 1.1, 1], p: [0, 0.0, 0.2] });
      // A shell over the top of the back (theta centred on pi so it ends up on top once turned to lie along z).
      const pad = (r, len, arc, col) => sk.add(new THREE.CylinderGeometry(r, r, len, 14, 1, true, Math.PI - arc, arc * 2), col, this.chest, { s: [0.9, 1, 1], r: [Math.PI / 2, 0, 0], p: [0, 0.0, -0.12] });
      pad(0.318, 0.46, 1.05, gold);
      pad(0.322, 0.4, 0.95, C.green);
    }

    this.mesh = sk.mesh();
    this.group.add(this.mesh);

    // A rosy nose glows a little.
    if (o.nose && o.nose !== NOSE) { this.noseGlow = glow(o.nose, 0.5, 0.55); this.noseGlow.position.set(0, -0.035, 0.37); this.head.add(this.noseGlow); }
    // A puff of frosty breath now and then (one soft sprite, reused).
    this.puff = glow('#ffffff', 0.2, 0); this.puff.material.blending = THREE.NormalBlending; this.puff.visible = false;
    this.puffFrom = new THREE.Vector3(); this.puffDir = new THREE.Vector3();
    this.group.add(this.puff);
  }

  setMode(m) { if (m !== this.mode) { this.mode = m; this.mt = 0; } return this; }

  // Where a poo lands: on the ground just behind the tail. A new vector in world space.
  get rear() {
    this.group.updateWorldMatrix(true, true);
    const v = this.group.localToWorld(new THREE.Vector3(0, 0, -0.95));
    v.y = this.group.getWorldPosition(_v).y; return v;
  }
  // The tip of the muzzle (where a carrot goes). A new vector in world space.
  get mouth() { this.head.updateWorldMatrix(true, false); return this.head.localToWorld(new THREE.Vector3(0, -0.07, 0.33)); }

  update(dt) {
    this.t += dt; this.mt += dt; this._move(dt);
    const t = this.t, mt = this.mt, g = this.gait, m = this.mode, k = this.k, L = this.life, W = this.w;
    const tz = this.tz, ty = this.ty, tc = this.tc;

    // ---- Standing pose, with a little life ----
    k.by = 0; k.bz = 0; k.pitch = 0; k.roll = 0; k.n1 = 0; k.n2 = 0; k.nyaw = 0; k.hp = 0.15; k.hyaw = 0; k.hroll = 0;
    k.jaw = 0; k.tailX = 0.25 + Math.sin(t * 1.3) * 0.05; k.tailZ = 0; k.earB = 0; k.lid = 0; k.chew = 0;
    for (let i = 0; i < 4; i++) { tz[i] = 0; ty[i] = 0; tc[i] = 0; }
    let calm = m === 'idle' || m === 'nod' || m === 'look' || m === 'sniff';
    // Look about now and then.
    if ((L.look -= dt) < 0) { L.look = 2 + Math.random() * 5; L.lookYaw = Math.random() < 0.35 ? 0 : (Math.random() - 0.5) * 1.3; }
    // Rest one hind leg on its toe, swapping now and then.
    if ((L.shift -= dt) < 0) { L.shift = 6 + Math.random() * 9; L.cock = L.cock === 2 ? (Math.random() < 0.3 ? -1 : 3) : 2; }
    if (m === 'idle') {
      k.nyaw = L.lookYaw * 0.6; k.hyaw = L.lookYaw * 0.4; k.hroll = -L.lookYaw * 0.15;
      if (L.cock >= 0) { tz[L.cock] = 0.07; ty[L.cock] = 0.035; tc[L.cock] = 0.7; k.roll = (L.cock === 2 ? 1 : -1) * 0.025; }
      k.n1 = Math.sin(t * 0.7) * 0.04;
    }

    // ---- Modes ----
    if (m === 'graze') {
      // Head down nibbling; every so often it lifts its head to chew and look round.
      const cyc = (mt % 9), up = cyc > 6.5 ? sm(6.5, 7, cyc) * sm(9, 8.5, cyc) : 0, down = 1 - up;
      k.pitch = 0.16 * down; k.by = -0.08 * down;
      k.n1 = 2.45 * down + 0.1 * up; k.hp = 0.5 * down + 0.15 * up + Math.sin(t * 7) * 0.03 * down;
      k.nyaw = Math.sin(t * 0.5) * 0.15 * down + L.lookYaw * 0.5 * up; k.chew = 1;
      tz[0] = 0.1 * down; tz[1] = -0.03 * down; k.tailX = 0.3; k.earB = 0.15;
    } else if (m === 'gallop') {
      k.n1 = -0.08; k.hp = 0.05; k.tailX = 1.5; k.earB = 0.6;
    } else if (m === 'poo') {
      const tr = Math.sin(t * 38) * 0.012;
      k.pitch = -0.2; k.by = -0.1; k.bz = 0.04; tz[2] = tz[3] = 0.14; tz[0] = tz[1] = -0.04;
      k.n1 = 0.2; k.hp = 0.2; k.earB = 0.55; k.lid = 0.8; k.tailX = 2.4 + tr * 4; k.roll = tr; k.jaw = 0.06;
    } else if (m === 'happy') {
      k.lid = 0.12; k.tailX = 1.2; k.tailZ = Math.sin(t * 20) * 0.6; k.earB = -0.15;
    } else if (m === 'sit') {
      k.pitch = -0.62; k.by = -0.3; k.bz = -0.12; k.n1 = 0.35; k.n2 = 0.1; k.hp = 0.35;
      tz[2] = tz[3] = 0.42; tz[0] = tz[1] = 0.08; k.tailX = 0.6;
      k.nyaw = L.lookYaw * 0.5; k.hyaw = L.lookYaw * 0.4; k.hroll = 0.12 + Math.sin(t * 0.8) * 0.05;   // a puppyish head tilt
    } else if (m === 'nod') {
      k.n1 = 0.2 + Math.sin(t * 7) * 0.22; k.hp = 0.15 + Math.sin(t * 7 - 0.5) * 0.18; k.earB = -0.1;
    } else if (m === 'shake') {
      const c = mt % 3.2, on = sm(0, 0.15, c) * sm(1.3, 1.0, c), w = Math.sin(t * 38);
      k.roll = w * 0.16 * on; k.nyaw = -w * 0.25 * on; k.hroll = w * 0.35 * on; k.n1 = -0.15 * on; k.lid = 0.8 * on;
      k.tailZ = -w * 0.8 * on; k.tailX = 0.25 + 0.8 * on; k.earB = -0.4 * on;
      calm = on < 0.1;
    } else if (m === 'sniff') {
      const twitch = Math.max(0, Math.sin(t * 2.2)) * Math.sin(t * 34) * 0.035;
      k.n1 = 0.7; k.n2 = 0.45; k.hp = 0.25 + twitch; k.nyaw = Math.sin(t * 0.8) * 0.4; k.hyaw = Math.sin(t * 0.8 - 0.4) * 0.2;
      k.earB = -0.3; k.jaw = twitch * 0.5; tz[0] = 0.08;
    } else if (m === 'look') {
      const s = Math.sin(t * 0.55), y = Math.sign(s) * Math.min(1, Math.abs(s) * 1.6);
      k.n1 = -0.15; k.hp = 0.1; k.nyaw = y * 0.6; k.hyaw = y * 0.45; k.hroll = -y * 0.1; k.earB = -0.35;
    } else if (m === 'rear') {
      k.pitch = -0.9; k.by = 0.12; k.bz = -0.38; k.n1 = 0.55; k.n2 = 0.2; k.hp = 0.25; k.tailX = 0.9; k.earB = 0.3;
      tz[2] = tz[3] = 0.02;
    } else if (m === 'lie') {
      k.by = -0.58; k.pitch = 0.02; k.roll = 0.04; k.n1 = -0.1; k.n2 = 0.05; k.hp = 0.2; k.chew = 0.6; k.lid = 0.3; k.tailX = 0.5;
      k.nyaw = L.lookYaw * 0.5; k.hyaw = L.lookYaw * 0.3;
      tz[0] = tz[1] = -0.3; ty[0] = ty[1] = 0.0; tc[0] = tc[1] = 1.6;
      tz[2] = tz[3] = 0.35; tc[2] = tc[3] = 0.4;
    }

    // ---- Little life on top of every mode ----
    // Blink.
    if ((L.blink -= dt) < 0) { L.blink = 1.5 + Math.random() * 3.5; L.blinkT = 0; if (Math.random() < 0.2) L.blink = 0.25; }
    L.blinkT += dt; const blink = L.blinkT < 0.16 ? Math.sin(L.blinkT / 0.16 * Math.PI) : 0;
    // Ear flicks.
    if ((L.earL -= dt) < 0) { L.earL = 2 + Math.random() * 6; L.earLT = 0; }
    if ((L.earR -= dt) < 0) { L.earR = 2 + Math.random() * 6; L.earRT = 0; }
    L.earLT += dt; L.earRT += dt;
    // Tail flicks.
    if ((L.tail -= dt) < 0) { L.tail = 1.5 + Math.random() * 4; L.tailT = 0; }
    L.tailT += dt; if (L.tailT < 0.5 && m !== 'happy') k.tailZ += Math.sin(L.tailT * 25) * 0.5 * (1 - L.tailT / 0.5);
    // A head toss now and then when calm.
    if ((L.toss -= dt) < 0) { L.toss = 9 + Math.random() * 12; if (calm && m !== 'sniff') L.tossT = 0; }
    L.tossT += dt; if (L.tossT < 0.7) { const f = Math.sin(L.tossT / 0.7 * Math.PI); k.n1 -= 0.3 * f; k.hp -= 0.25 * f; k.hroll += 0.2 * f * Math.sin(L.tossT * 18); k.earB -= 0.3 * f; }
    // Chewing.
    if (k.chew) k.jaw += (0.5 + 0.5 * Math.sin(t * 9)) * 0.1 * k.chew;

    // ---- Cycles: trot, gallop, happy hops, rearing ----
    const j = this.j;
    W.gallop = damp(W.gallop, m === 'gallop' ? 1 : 0, dt, 6); W.happy = damp(W.happy, m === 'happy' ? 1 : 0, dt, 6); W.rear = damp(W.rear, m === 'rear' ? 1 : 0, dt, 4);
    // Rhythmic motion is added after the smoothing below, so bounces stay crisp.
    const C = this.cyc; C.by = C.pitch = C.n1 = C.hp = C.roll = 0;
    let cz0 = 0, cy0 = 0, cz1 = 0, cy1 = 0, cz2 = 0, cy2 = 0, cz3 = 0, cy3 = 0, cc0 = 0, cc1 = 0, cc2 = 0, cc3 = 0;
    if (g > 0.01) {
      // Trot: legs 0 and 3 together, 1 and 2 half a stride later. While a hoof is down it moves back at exactly
      // the walking speed, so it does not slide; in the air it swings forward in an arc.
      const A = Math.PI / (2 * this.stride) * g, H = 0.13 * g, ph = this.phase / (Math.PI * 2);
      for (let i = 0; i < 4; i++) {
        const u = ((ph + (i === 1 || i === 2 ? 0.5 : 0)) % 1 + 1) % 1;
        let z, y = 0, c = 0;
        if (u < 0.5) z = A * (1 - 4 * u);
        else { const w = (u - 0.5) * 2, e = w * w * (3 - 2 * w); z = -A + 2 * A * e; y = H * Math.sin(Math.PI * w); c = 1.1 * g * Math.sin(Math.PI * Math.min(1, w * 1.3)); }
        if (i === 0) { cz0 = z; cy0 = y; cc0 = c; } else if (i === 1) { cz1 = z; cy1 = y; cc1 = c; } else if (i === 2) { cz2 = z; cy2 = y; cc2 = c; } else { cz3 = z; cy3 = y; cc3 = c; }
      }
      const u2 = ph * 2 * Math.PI * 2;
      C.by += 0.025 * Math.cos(u2) * g; C.pitch += 0.02 * Math.sin(u2) * g; C.n1 += -0.08 * g + 0.04 * Math.cos(u2 + 0.6) * g;
      C.hp -= 0.03 * Math.cos(u2 + 0.9) * g; k.tailX += 0.3 * g; C.roll += 0.02 * Math.sin(u2 / 2) * g;
    }
    if (W.gallop > 0.01) {
      // Flying gallop: front legs reach forward then tuck up tight; back legs push out behind then tuck.
      const w = W.gallop, a = t * 9;
      const leg = (ps, front, out) => {
        const s = Math.sin(a + ps), c = Math.cos(a + ps);
        out[0] = (front ? 0.42 : 0.5) * s * w + (front ? 0.1 : -0.1) * w;
        out[1] = (front ? 0.42 : 0.32) * Math.max(0, c) ** 1.3 * w + 0.1 * w;
        out[2] = (front ? 1.4 : 0.9) * Math.max(0, c) * w + 0.3 * w;
      };
      const o = this._tmp || (this._tmp = [0, 0, 0]);
      leg(0, true, o); cz0 += o[0]; cy0 += o[1]; cc0 += o[2];
      leg(0.5, true, o); cz1 += o[0]; cy1 += o[1]; cc1 += o[2];
      leg(Math.PI - 0.35, false, o); cz2 += o[0]; cy2 += o[1]; cc2 += o[2];
      leg(Math.PI + 0.2, false, o); cz3 += o[0]; cy3 += o[1]; cc3 += o[2];
      C.pitch += 0.12 * Math.sin(a + 0.8) * w; C.by += 0.06 * Math.sin(a + 2.2) * w + 0.05 * w;
      C.n1 += 0.1 * Math.sin(a - 0.5) * w; C.hp -= 0.08 * Math.sin(a - 0.9) * w;
    }
    if (W.happy > 0.01) {
      // Pronking: little stiff-legged hops, all four hooves off the snow, with a squash on landing.
      const w = W.happy, s = Math.sin(t * 8), air = Math.max(0, s), land = Math.max(0, -s);
      const hop = 0.3 * Math.pow(air, 0.7) * w;
      C.by += hop - 0.045 * land * w; C.pitch += -0.06 * air * w + 0.03 * land * w;
      cy0 += hop * 0.9 + 0.08 * air * w; cy1 += hop * 0.9 + 0.08 * air * w; cy2 += hop * 0.95; cy3 += hop * 0.95;
      cz0 += 0.06 * air * w; cz1 += 0.06 * air * w; cz2 -= 0.04 * air * w; cz3 -= 0.04 * air * w;
      cc0 += 0.5 * air * w; cc1 += 0.5 * air * w; cc2 += 0.5 * air * w; cc3 += 0.5 * air * w;
      C.n1 += -0.2 * w - 0.15 * air * w; C.hp += 0.12 * air * w; k.hroll += Math.sin(t * 4) * 0.12 * w; k.earB += 0.35 * air * w - 0.1;
    }
    if (W.rear > 0.01) {
      // Rearing: the front legs fold up and paw the air in turn.
      const w = W.rear, a = t * 7;
      cy0 += (0.62 + 0.14 * Math.sin(a)) * w; cz0 += (0.25 + 0.12 * Math.cos(a)) * w; cc0 += 1.2 * w;
      cy1 += (0.62 + 0.14 * Math.sin(a + 2.6)) * w; cz1 += (0.25 + 0.12 * Math.cos(a + 2.6)) * w; cc1 += 1.2 * w;
      C.n1 += Math.sin(a * 0.5) * 0.08 * w;
    }

    // ---- Smooth everything ----
    for (const key in k) j[key] = damp(j[key], k[key], dt, key === 'by' || key === 'pitch' ? 12 : key === 'roll' || key === 'tailZ' || key === 'jaw' || key === 'hroll' ? 18 : 8);
    for (let i = 0; i < 4; i++) { this.fz[i] = damp(this.fz[i], tz[i], dt, 8); this.fy[i] = damp(this.fy[i], ty[i], dt, 8); this.fc[i] = damp(this.fc[i], tc[i], dt, 8); }

    // ---- Pose the bones ----
    const breath = Math.sin(t * (m === 'gallop' || m === 'happy' || g > 0.5 ? 4.5 : 1.6));
    const pitch = j.pitch + C.pitch, n1 = j.n1 + C.n1;
    this.body.position.set(0, 0.95 + j.by + C.by, j.bz); this.body.rotation.x = pitch;
    this.chest.rotation.z = j.roll + C.roll; this.chest.scale.set(1 + breath * 0.012, 1 + breath * 0.018, 1);
    this.neck.rotation.order = 'YXZ'; this.neck.rotation.set(n1 * 0.55, j.nyaw * 0.6, 0);
    this.neck2.rotation.set(n1 * 0.45 + j.n2, j.nyaw * 0.4, 0);
    // The head keeps about half of the neck's bend, so it stays looking forward as the neck moves.
    this.head.rotation.order = 'YXZ'; this.head.rotation.set(j.hp + C.hp - (n1 + j.n2) * 0.45, j.hyaw, j.hroll);
    this.jaw.rotation.x = j.jaw;
    this.tail.rotation.set(j.tailX, 0, j.tailZ);
    for (let e = 0; e < 2; e++) {
      const ear = this.ears[e], s = ear.userData.s, ft = e ? L.earRT : L.earLT, flick = ft < 0.35 ? Math.sin(ft / 0.35 * Math.PI * 2) * 0.45 : 0;
      ear.rotation.set(-0.15 - j.earB * 0.9 + flick * 0.3, s * (0.35 - j.earB * 0.4), -s * (1.05 - j.earB * 0.25 + flick));
    }
    const lid = Math.min(1, j.lid + blink);
    for (const l of this.lids) l.rotation.x = EYE_OPEN + (EYE_SHUT - EYE_OPEN) * lid;
    if (this.bells) this.bells.rotation.x = -this.neck.rotation.x - pitch + Math.sin(t * 9) * 0.25 * Math.max(g, W.gallop, W.happy) + Math.sin(t * 2) * 0.04;

    // Hooves: rest position under each hip, plus the mode's offset, plus the cycles; then the IK bends the legs.
    const pc = Math.cos(pitch), ps = Math.sin(pitch), by = 0.95 + j.by + C.by, bz = j.bz;
    for (let i = 0; i < 4; i++) {
      const lg = this._leg[i];
      const cz = i === 0 ? cz0 : i === 1 ? cz1 : i === 2 ? cz2 : cz3, cy = i === 0 ? cy0 : i === 1 ? cy1 : i === 2 ? cy2 : cy3, cc = i === 0 ? cc0 : i === 1 ? cc1 : i === 2 ? cc2 : cc3;
      this._ik(lg, lg.hz + this.fz[i] + cz, HOOF_H + this.fy[i] + cy, this.fc[i] + cc, pc, ps, by, bz, pitch);
    }

    // Nose glow breathes a little; frosty breath puffs now and then.
    if (this.noseGlow) this.noseGlow.scale.setScalar(0.5 + 0.05 * Math.sin(t * 2.3));
    this._breath(dt, g);
  }

  // Two-bone IK in the leg's side-on plane. Front knees bend forward and hocks bend back, like a real deer.
  _ik(lg, fz, fy, curl, pc, ps, by, bz, pitch) {
    const Hy = by + lg.hy * pc - lg.hz * ps, Hz = bz + lg.hy * ps + lg.hz * pc;
    const dy = fy - Hy, dz = fz - Hz, l1 = lg.l1, l2 = lg.l2;
    const d = clamp(Math.hypot(dy, dz), Math.abs(l1 - l2) + 0.05, (l1 + l2) * 0.999);
    const th = Math.atan2(-dz, -dy);
    const a = Math.acos(clamp((l1 * l1 + d * d - l2 * l2) / (2 * l1 * d), -1, 1));
    const bend = Math.PI - Math.acos(clamp((l1 * l1 + l2 * l2 - d * d) / (2 * l1 * l2), -1, 1));
    const t1 = lg.front ? th - a : th + a, t2 = lg.front ? bend : -bend;
    lg.up.rotation.x = t1 - pitch; lg.low.rotation.x = t2; lg.hoof.rotation.x = curl - t1 - t2;
  }

  // One soft puff of breath drifting out of the nose and fading: cheap, and easy to see against the night sky.
  _breath(dt, g) {
    const L = this.life, p = this.puff;
    if ((L.puff -= dt) < 0) {
      L.puff = (g > 0.5 || this.mode === 'gallop' ? 1.2 : 3.2) + Math.random() * 1.5;
      if (this.mode !== 'graze' && this.group.parent) {
        L.puffT = 0; this.group.updateWorldMatrix(true, true);
        this.puffFrom.set(0, -0.06, 0.36); this.head.localToWorld(this.puffFrom); this.group.worldToLocal(this.puffFrom);
        this.puffDir.set(0, -0.25, 1); this.puffDir.transformDirection(this.head.matrixWorld);
        _v.setFromMatrixPosition(this.group.matrixWorld); this.puffDir.add(_v);
        this.group.worldToLocal(this.puffDir); this.puffDir.normalize();
      }
    }
    L.puffT += dt;
    const f = L.puffT / 1.1;
    if (f < 1) {
      p.visible = true;
      p.position.copy(this.puffFrom).addScaledVector(this.puffDir, 0.05 + f * 0.35); p.position.y += f * 0.08;
      p.scale.setScalar(0.12 + f * 0.4); p.material.opacity = 0.42 * Math.sin(Math.min(1, f * 4) * Math.PI / 2) * (1 - f);
    } else p.visible = false;
  }
}
