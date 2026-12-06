// The cast: Finn, Zeb, Mum, Daddy, Father Christmas, the elves and the reindeer. All drawn in code as chunky
// designed toys (big heads, soft shading, no outlines) that really move: they stride with bending knees and
// swinging arms, wave, cheer, carry, shovel, sit and ride. A figure faces +z when its heading is 0; turn it with
// face() or let walkTo() do it.
//
//   const finn = new Figure('finn');  parent.add(finn.group);  scope.every(dt => finn.update(dt));
//   (inside a game, ctx.figure('finn', { at: [x, z], face: 0 }) does all three)
//
// Kinds: finn (6, red bobble hat, teal puffer), zeb (3, blue bobble hat, yellow puffer, red wellies), mum (plum
// coat, cream bobble hat, long hair, mustard scarf), daddy (green parka with a furry hood, rust beanie, short
// beard, wellies), santa, elf (opts.look 0..3: four colour sets).
// opts: { look, peg (a clothes peg on the nose, for smelly jobs), hat: false (no hat), and any SPECS field }.
//
// Poses (setPose, or gesture(name, sec) for a few seconds):
//   stand  wave  cheer  carry  point  clap  sit  ride  board (snowboard stance)  crouch  shovel  push
//   nose (holding the nose and wafting)  think  hips  hooray  dance  laugh
//   pat (patting something in front, like a reindeer)  throw (a snowball, over and over)  hug  shiver  sip (a mug)
// Sitting (sit, ride): the figure's own origin is the seat surface, so put the group on top of the seat.
//
// How it is drawn: each figure is ONE skinned mesh with vertex colours (one draw call). The bones are pelvis,
// body, skirt (the part of a coat below the hips, which folds up when sitting), head, eyes (they blink and
// squint), mouth (it opens to laugh and cheer), and per arm shoulder and elbow, per leg hip, knee and ankle.
// Elbows and knees are weighted across two bones so they bend softly. The fields body and head are bones
// (Object3Ds you can add things to); hold is a point in front of the tummy, handP is the +x hand.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { C, T, box, rbox, cyl, cone, sph, torus, lathe, tube, VCOL } from './kit.js';
import { Mover, damp } from './mover.js';
export { Reindeer } from './reindeer.js';

const SKIN = '#f7cfb4', BLUSH = '#f39c92', EYE = '#2a2523';

// kind -> look. Lengths are fractions of the figure's height (h, in metres); head features are in head radii.
//   hip: leg length. torso: hips to the base of the neck. wide: half the chest's width. hem: how far the coat
//   hangs below the hips. arm: shoulder to wrist. eyeY: eye height on the face (lower = younger).
const SPECS = {
  finn: { h: 1.2, hip: 0.29, torso: 0.32, headR: 0.165, headS: [1.04, 0.97, 0.98], wide: 0.142, armR: 0.043, arm: 0.2, legR: 0.054, hem: 0.05,
    style: 'puffer', coat: '#1f8f8c', coat2: '#14706e', legs: '#2d3f6b', boots: '#7a4a2c', bootCuff: '#f1e3c8', sole: '#3a2a22', bootTop: 0.3, mitts: '#cf332b',
    hat: 'bobble', hatColor: '#d2352c', hatTrim: '#b82a22', bobble: '#de4237', hatTop: 1.22, hatYB: 0.3, hatTilt: 0.2,
    hair: '#d98a4e', hairStyle: 'short', eye: '#33465a', eyeR: 0.1, eyeY: -0.02, eyeX: 0.34, freckles: true, mouthW: 0.19 },
  zeb: { h: 0.94, hip: 0.215, torso: 0.33, headR: 0.2, headS: [1.05, 0.96, 0.98], wide: 0.158, armR: 0.05, arm: 0.18, legR: 0.066, hem: 0.045,
    style: 'puffer', coat: '#f2b632', coat2: '#d38f17', legs: '#3a4a7a', boots: '#d23b2e', bootCuff: '#b52c22', sole: '#6e1d16', bootTop: 0.42, mitts: '#3b74d1',
    hat: 'bobble', hatColor: '#3b74d1', hatTrim: '#2f60b4', bobble: '#4a82dc', hatTop: 1.22, hatYB: 0.32, hatTilt: 0.16,
    hair: '#f0cb72', hairStyle: 'bowl', eye: '#22406e', eyeR: 0.115, eyeY: -0.06, eyeX: 0.35, mouthW: 0.2 },
  mum: { h: 1.7, hip: 0.415, torso: 0.3, headR: 0.128, headS: [0.94, 1.03, 0.97], wide: 0.122, armR: 0.034, arm: 0.235, legR: 0.044, hem: 0.2,
    style: 'coat', coat: '#8b3a62', coat2: '#6a2a4a', legs: '#3b3450', boots: '#8c5a39', bootCuff: '#f3ead8', sole: '#4a2e1e', bootTop: 0.6, mitts: '#f3ead8',
    hat: 'bobble', hatColor: '#f2e8d5', hatTrim: '#e4d5bb', bobble: '#f6eee0', hatTop: 1.22, hatYB: 0.32, hatTilt: 0.3,
    hair: '#ecc56e', hairStyle: 'long', scarf: '#2f8f8c', eye: '#3a5a78', eyeR: 0.085, eyeY: 0.04, eyeX: 0.31, lashes: true, lips: '#a8455c', mouthW: 0.15 },
  daddy: { h: 1.85, hip: 0.405, torso: 0.3, headR: 0.132, headS: [0.95, 1.04, 0.98], wide: 0.128, armR: 0.039, arm: 0.245, legR: 0.051, hem: 0.06,
    style: 'parka', coat: '#3f7a55', coat2: '#2c5c3f', fur: '#dcc8a3', legs: '#3d5079', boots: '#2b5a3d', bootCuff: '#21482f', sole: '#1b3324', bootTop: 0.34, mitts: '#7a5236',
    hat: 'beanie', hatColor: '#c8642e', hatTrim: '#b2552a', hatTop: 1.2, hatYB: 0.46, hatTilt: 0.12,
    hair: '#6b4430', hairStyle: 'dad', eye: '#2e2723', eyeR: 0.08, eyeY: 0.05, eyeX: 0.31, brow: 0.042, mouthW: 0.16 },
  santa: { h: 1.9, hip: 0.33, torso: 0.39, headR: 0.14, headS: [1, 1, 0.98], wide: 0.19, belly: 1.28, armR: 0.05, arm: 0.26, armOut: 0.22, shoulder: 0.72, legR: 0.062, hem: 0.07, depth: 0.88,
    style: 'santa', coat: '#cf332b', coat2: '#a82822', trim: '#ffffff', legs: '#cf332b', boots: '#262831', bootCuff: '#ffffff', sole: '#15161b', bootTop: 0.42, mitts: '#2a2b33',
    hat: 'santa', hatColor: '#cf332b', hatTrim: '#ffffff', hair: '#ffffff', hairStyle: 'santa', beard: 'santa', glasses: true,
    eye: '#2a2523', eyeR: 0.075, eyeY: 0.1, eyeX: 0.3, brow: 0.05, browColor: '#ffffff', nose: '#f0948a', mouthW: 0.13 },
  elf: { h: 1.02, hip: 0.27, torso: 0.33, headR: 0.17, headS: [1.02, 0.98, 0.98], wide: 0.135, armR: 0.042, arm: 0.19, legR: 0.05, hem: 0.055,
    style: 'tunic', coat: '#2f9a5a', coat2: '#237a46', trim: '#cf332b', legs: '#cf332b', stripe: '#fbf1dc', boots: '#1f7d50', sole: '#145a3a', bootTop: 0.2, mitts: SKIN,
    hat: 'elf', hatColor: '#2f9a5a', hatTrim: '#cf332b', hair: '#8a4f2a', hairStyle: 'short', ears: true,
    eye: '#2a2523', eyeR: 0.095, eyeY: 0.0, eyeX: 0.34, mouthW: 0.18 },
};
const ELF_LOOKS = [
  { coat: '#2f9a5a', coat2: '#237a46', hatColor: '#2f9a5a', trim: '#cf332b', hatTrim: '#cf332b', legs: '#cf332b', hair: '#8a4f2a' },
  { coat: '#cf332b', coat2: '#a82822', hatColor: '#cf332b', trim: '#f3c24f', hatTrim: '#f3c24f', legs: '#1f7d50', stripe: '#f3c24f', hair: '#e3b65a', boots: '#633f2a', sole: '#3e271a' },
  { coat: '#2a9d9a', coat2: '#1f7c79', hatColor: '#2a9d9a', trim: '#f3c24f', hatTrim: '#f3c24f', legs: '#7b5cd6', hair: '#3b2a20', boots: '#633f2a', sole: '#3e271a' },
  { coat: '#f3c24f', coat2: '#d6a332', hatColor: '#1f7d50', trim: '#1f7d50', hatTrim: '#cf332b', legs: '#1f7d50', stripe: '#f3c24f', hair: '#b5652e' },
];

/* ---------------- Poses ---------------- */

// A pose fills in a reusable object (no new objects per frame). Arms are [swing (negative = forwards), out
// (positive = away from the body), elbow fold (negative = forearm forwards and up), elbow in (negative = forearm
// across towards the tummy, positive = out to the side)]. legs: hip swing (negative = forwards); knees: bend
// (positive). jump lifts the whole figure; bob only the body. mx, my: mouth width and height (1 = smile, my 2 =
// laughing). squint: 0 open eyes, 1 happy shut eyes.
const setA = (a, s, o, e, i) => { a[0] = s; a[1] = o; a[2] = e; a[3] = i; };
const arms = (o, s, out, e, i) => { setA(o.aP, s, out, e, i); setA(o.aN, s, out, e, i); };
function resetPose(o) {
  arms(o, 0.04, 0.1, -0.22, 0);
  o.legs[0] = o.legs[1] = 0; o.knees[0] = o.knees[1] = 0.04;
  o.legOut = 0; o.lean = 0; o.bob = 0; o.jump = 0; o.sway = 0; o.sit = 0; o.headX = 0; o.headZ = 0; o.twist = 0;
  o.mx = 1; o.my = 1; o.squint = 0; o.hold = false;
}
const hop = (t, f) => Math.abs(Math.sin(t * f));
const POSES = {
  stand: (t, o) => { o.bob = Math.sin(t * 1.8) * 0.004; setA(o.aP, 0.04 + Math.sin(t * 1.8) * 0.02, 0.1, -0.22, 0); },
  wave: (t, o) => { setA(o.aP, -0.25, 1.25, 0, 1.25 + Math.sin(t * 9) * 0.4); o.headZ = 0.1; o.my = 1.3; },
  cheer: (t, o) => { const k = Math.sin(t * 11) * 0.14; setA(o.aP, -0.1, 2.5 + k, -0.2, 0.3); setA(o.aN, -0.1, 2.5 - k, -0.2, 0.3); o.jump = hop(t, 6.5) * 0.05; o.knees[0] = o.knees[1] = 0.25 - hop(t, 6.5) * 0.2; o.my = 1.8; o.mx = 1.05; },
  carry: (t, o) => { arms(o, -0.45, -0.02, -1.15, -0.35); o.lean = -0.05; o.hold = true; },
  point: (t, o) => { setA(o.aP, -1.45, 0.12, -0.05, 0); o.my = 1.2; },
  clap: (t, o) => { const k = Math.sin(t * 17) * 0.22; arms(o, -0.45, 0.05, -1.2, -0.55 + k); o.bob = hop(t, 8.5) * 0.012; o.my = 1.5; o.squint = 0.3; },
  sit: (t, o) => { arms(o, -0.35, 0.12, -0.75, -0.15); o.legs[0] = o.legs[1] = -1.52; o.knees[0] = o.knees[1] = 1.52; o.sit = 1; o.bob = Math.sin(t * 1.8) * 0.003; },
  ride: (t, o) => { const k = Math.sin(t * 5) * 0.06; setA(o.aP, -0.5 + k, 0.08, -0.95, -0.3); setA(o.aN, -0.5 - k, 0.08, -0.95, -0.3); o.legs[0] = o.legs[1] = -1.4; o.knees[0] = o.knees[1] = 1.3; o.sit = 1; o.bob = hop(t, 5) * 0.012; },
  board: (t, o) => { const k = Math.sin(t * 2.3) * 0.12; setA(o.aP, 0, 1.0 + k, -0.3, 0.25); setA(o.aN, 0, 0.9 - k, -0.3, 0.25); o.legs[0] = o.legs[1] = -0.3; o.knees[0] = o.knees[1] = 0.6; o.legOut = 0.22; o.lean = 0.12; },
  crouch: (t, o) => { arms(o, -0.75, 0.3, -0.55, 0); o.legs[0] = o.legs[1] = -1.25; o.knees[0] = o.knees[1] = 2.1; o.legOut = 0.16; o.lean = 0.4; },
  shovel: (t, o) => { const k = Math.sin(t * 4.2); setA(o.aP, -0.65 - k * 0.35, -0.05, -0.55 - k * 0.2, -0.25); setA(o.aN, -0.95 - k * 0.35, -0.1, -0.35, -0.3); o.lean = 0.35 + k * 0.15; o.legs[0] = 0.15; o.legs[1] = -0.35; o.knees[0] = 0.25; o.knees[1] = 0.5; },
  push: (t, o) => { arms(o, -0.95, 0.05, -0.4, -0.1); o.lean = 0.22; o.hold = true; },
  nose: (t, o) => { setA(o.aP, -1.3, -0.35, -1.75, -0.75); setA(o.aN, -0.3, 0.45, -0.9, 0.5 + Math.sin(t * 10) * 0.35); o.lean = -0.1; o.headX = -0.12; o.mx = 0.6; o.my = 0.9; o.squint = 0.55; },
  think: (t, o) => { setA(o.aP, -0.3, -0.12, -2.15, -0.45); setA(o.aN, -0.15, -0.05, -1.45, -0.75); o.headZ = 0.14; o.mx = 0.6; o.my = 0.55; },
  hips: (t, o) => { arms(o, 0.15, 0.85, -0.2, -1.8); o.my = 1.1; },
  hooray: (t, o) => { arms(o, -0.1, 2.85, 0, 0); o.jump = hop(t, 5) * 0.06; o.knees[0] = o.knees[1] = hop(t, 5) * 0.4; o.my = 1.9; o.mx = 1.05; },
  dance: (t, o) => { const k = Math.sin(t * 6); setA(o.aP, -0.2, 1.1 + k * 0.6, 0, 1.2); setA(o.aN, -0.2, 1.1 - k * 0.6, 0, 1.2); o.bob = hop(t, 6) * 0.03; o.sway = Math.sin(t * 3) * 0.12;
    o.legs[0] = k * 0.2; o.legs[1] = -k * 0.2; o.knees[0] = Math.max(0, k) * 0.6; o.knees[1] = Math.max(0, -k) * 0.6; o.my = 1.5; o.squint = 0.3; },
  laugh: (t, o) => { arms(o, -0.2, 0.3, -1.25, -0.75); o.bob = hop(t, 11) * 0.02; o.lean = -0.12; o.headX = -0.25; o.my = 2.0; o.mx = 1.1; o.squint = 0.8; },
  pat: (t, o) => { setA(o.aP, -1.0 + Math.sin(t * 7) * 0.12, 0.15, -0.3, -0.1); o.lean = 0.08; o.my = 1.2; o.squint = 0.3; },
  throw: (t, o) => { const c = (t * 0.8) % 1, w = c < 0.62 ? sm(0, 0.55, c) : 1 - sm(0.62, 0.72, c);
    setA(o.aP, -1.5 + w * 2.4, 0.25 + w * 0.2, -0.15 - w * 1.4, 0); setA(o.aN, -0.9 + w * 0.3, 0.25, -0.4, 0); o.twist = w * 0.35 - 0.15; o.lean = 0.12 - w * 0.12; o.legs[0] = 0.25; o.legs[1] = -0.3; o.knees[1] = 0.2; },
  hug: (t, o) => { arms(o, -1.2, 0.55, -0.5, -0.9); o.lean = 0.05; o.my = 1.2; o.squint = 0.7; },
  shiver: (t, o) => { arms(o, -0.5, -0.1, -1.55, -1.0); o.sway = Math.sin(t * 45) * 0.025; o.knees[0] = o.knees[1] = 0.15; o.legs[0] = o.legs[1] = -0.06; o.mx = 0.95; o.my = 0.5; o.headX = 0.08; },
  sip: (t, o) => { const up = sm(0.2, 0.7, Math.sin(t * 1.2)); setA(o.aP, -0.5 - up * 0.2, -0.12, -1.5 - up * 0.65, -0.55); setA(o.aN, -0.35, -0.05, -1.35, -0.7); o.headX = -up * 0.12; o.my = 0.8; o.squint = up * 0.5; },
};

/* ---------------- Shape helpers ---------------- */

// 0 at e0, 1 at e1, smooth in between (works with e0 > e1 too).
function sm(e0, e1, x) { const t = Math.min(1, Math.max(0, (x - e0) / (e1 - e0))); return t * t * (3 - 2 * t); }
// A cheap capsule: a stretched sphere (the kit's capsule has many more triangles).
const caps = (r, len, seg = 8) => T(sph(r, seg, Math.max(4, Math.round(seg * 0.7))), { s: [1, (len + 2 * r) / (2 * r), 1] });
// A little steady wobble, the same for the same point: knitting, fur and pom-poms.
const wob = (x, y, z) => Math.sin(x * 12.9 + y * 4.1) * Math.sin(y * 9.7 + z * 7.3) * Math.sin(z * 11.3 + x * 5.9);
const _v = new THREE.Vector3(), _c = new THREE.Color();

// A ring lying flat round the y axis, its tube ribbed (knitting, amt) or lumpy (fur).
function ring(R0, r, { n = 18, amt = 0.14, fur = 0, rs = 6, ts = 40 } = {}) {
  const g = new THREE.TorusGeometry(R0, r, rs, ts), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i), a = Math.atan2(y, x), cx = Math.cos(a) * R0, cy = Math.sin(a) * R0;
    const k = 1 + amt * Math.cos(n * a) + fur * wob(x / r * 0.35, y / r * 0.35, z / r * 0.35);
    p.setXYZ(i, cx + (x - cx) * k, cy + (y - cy) * k, z * k);
  }
  g.rotateX(Math.PI / 2); g.computeVertexNormals();
  return g;
}
// A fluffy pom-pom.
function pom(r, seg = 10) {
  const g = new THREE.SphereGeometry(r, seg, Math.round(seg * 0.75)), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) { _v.fromBufferAttribute(p, i); const k = 1 + 0.12 * wob(_v.x / r * 0.8, _v.y / r * 0.8, _v.z / r * 0.8); p.setXYZ(i, _v.x * k, _v.y * k, _v.z * k); }
  g.computeVertexNormals();
  return g;
}
// A side profile [[radius, y], ...] from the bottom up, smoothed into n + 1 evenly spaced points.
function smooth(ctrl, n) {
  const c = new THREE.SplineCurve(ctrl.map(([r, y]) => new THREE.Vector2(r, y)));
  return c.getSpacedPoints(n).map(v => [Math.max(0.0005, v.x), v.y]);
}
// The radius of a profile at height y.
function rAt(pts, y) {
  if (y <= pts[0][1]) return pts[0][0];
  for (let i = 1; i < pts.length; i++) if (pts[i][1] >= y) { const [r0, y0] = pts[i - 1], [r1, y1] = pts[i]; return r0 + (r1 - r0) * (y - y0) / Math.max(1e-6, y1 - y0); }
  return pts[pts.length - 1][0];
}
// Turn a geometry so that its +z points along the unit vector (nx, ny, nz).
function aim(g, nx, ny, nz) { g.rotateX(-Math.asin(Math.max(-1, Math.min(1, ny)))); g.rotateY(Math.atan2(nx, nz)); return g; }

// Builds one skinned mesh, like the reindeer's. Pieces are drawn in the frame of a bone; wfn says which bone(s)
// move them: a Bone, or fn(p) -> [boneA, wA, boneB, wB] so that a joint bends softly instead of creasing.
class Rig {
  constructor() { this.root = new THREE.Bone(); this.bones = [this.root]; this.index = new Map([[this.root, 0]]); this.parts = []; }
  bone(parent, x, y, z) {
    const b = new THREE.Bone(); b.position.set(x, y, z); parent.add(b);
    this.index.set(b, this.bones.length); this.bones.push(b); return b;
  }
  add(geo, color, frame, xf, wfn) {
    let g = geo.index ? geo.toNonIndexed() : geo;
    if (xf) T(g, xf);
    for (const k of Object.keys(g.attributes)) if (k !== 'position' && k !== 'normal') g.deleteAttribute(k);
    if (!g.attributes.normal) g.computeVertexNormals();
    const pos = g.attributes.position, n = pos.count, col = new Float32Array(n * 3), si = new Uint16Array(n * 4), sw = new Float32Array(n * 4);
    const fixed = typeof color === 'function' ? null : new THREE.Color(color);
    const one = wfn && wfn.isBone ? this.index.get(wfn) : wfn ? -1 : this.index.get(frame);
    for (let i = 0; i < n; i++) {
      _v.fromBufferAttribute(pos, i);
      const c = fixed || color(_v, _c);
      col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b;
      if (one >= 0) { si[i * 4] = one; sw[i * 4] = 1; }
      else { const w = wfn(_v); si[i * 4] = this.index.get(w[0]); sw[i * 4] = w[1]; si[i * 4 + 1] = this.index.get(w[2]); sw[i * 4 + 1] = w[3]; }
    }
    g.setAttribute('color', new THREE.BufferAttribute(col, 3));
    g.setAttribute('skinIndex', new THREE.BufferAttribute(si, 4));
    g.setAttribute('skinWeight', new THREE.BufferAttribute(sw, 4));
    g.applyMatrix4(frame.matrixWorld);          // into the mesh's frame (the rig is at the mesh's origin)
    this.parts.push(g);
    return this;
  }
  mesh() {
    const geo = mergeGeometries(this.parts, false); for (const p of this.parts) p.dispose(); this.parts = [];
    const m = new THREE.SkinnedMesh(geo, VCOL);
    m.add(this.root); m.updateMatrixWorld(true); m.bind(new THREE.Skeleton(this.bones));
    m.castShadow = m.receiveShadow = true;
    // Poses reach outside the standing shape (cheering arms, sitting legs), so cull with a generous fixed sphere.
    m.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 0.5, 0), 0.95);
    return m;
  }
}

/* ---------------- The figure ---------------- */

export class Figure extends Mover {
  // kind: 'finn' | 'zeb' | 'mum' | 'daddy' | 'santa' | 'elf'. opts: { look (0..3, elves), peg (a clothes peg on
  // the nose), hat (false for none), and any SPECS field to override }.
  constructor(kind = 'finn', opts = {}) {
    super();
    const S = { ...SPECS[kind] || SPECS.finn, ...(kind === 'elf' ? ELF_LOOKS[(opts.look || 0) % ELF_LOOKS.length] : {}), ...opts };
    this.kind = kind; this.S = S; this.h = S.h;
    // Stride: the feet should not skate, so the step rate follows the leg length (a little slide is fine).
    this.walkSpeed = 1.1 + S.h * 0.5; this.stride = (Math.PI * 2) / (4 * S.hip * S.h * Math.sin(STEP)) * 0.85;
    this.pose = 'stand'; this.poseT = 0;
    this.j = { aPx: 0, aPz: 0.1, ePx: -0.2, ePz: 0, aNx: 0, aNz: 0.1, eNx: -0.2, eNz: 0, lP: 0, lN: 0, kP: 0, kN: 0, legOut: 0, lean: 0, bob: 0, jump: 0, sway: 0,
      sit: 0, hipY: S.hip, headX: 0, headY: 0, headZ: 0, twist: 0, mx: 1, my: 1, squint: 0 };
    this._p = { aP: [0, 0, 0, 0], aN: [0, 0, 0, 0], legs: [0, 0], knees: [0, 0] }; resetPose(this._p);
    this.look = { x: 0, y: 0 }; this.blink = 2 + Math.random() * 3; this._shut = 0;
    this._build(S);
    this.group.scale.setScalar(S.h);
    this.group.userData.figure = this;
  }

  _build(S) {
    const R = S.headR, HS = S.headS, W = S.wide, TT = S.torso, B = S.belly || 1, ZS = S.depth || 0.82, L = S.hip, hem = S.hem;
    const skin = S.skin || SKIN, dark = (hex, k) => new THREE.Color(hex).multiplyScalar(k);
    const rig = new Rig(), b = rig.bone.bind(rig), W4 = [null, 0, null, 0];

    // ---- Bones ----
    this.pelvis = b(rig.root, 0, L, 0);
    this.body = b(this.pelvis, 0, 0, 0);
    this.skirt = b(this.body, 0, 0, 0);
    const headY = TT + 0.006 + R * HS[1] * 0.84;
    this.head = b(this.body, 0, headY, 0);
    const eyeY = S.eyeY, mouthY = eyeY - (S.beard === 'santa' ? 0.5 : 0.4);
    // A point on the face (x, y in head radii): where it is and which way the skin faces there.
    const surf = (x, y) => {
      const u = x / HS[0], v = y / HS[1], z = Math.sqrt(Math.max(0, 1 - u * u - v * v)) * HS[2];
      let nx = x / (HS[0] * HS[0]), ny = y / (HS[1] * HS[1]), nz = z / (HS[2] * HS[2]); const l = Math.hypot(nx, ny, nz);
      return [x, y, z, nx / l, ny / l, nz / l];
    };
    // Move a piece onto the face at (x, y), facing out, lifted off the skin by `lift` head radii.
    const onHead = (g, x, y, lift = 0, rz = 0) => {
      const [px, py, pz, nx, ny, nz] = surf(x, y);
      if (rz) g.rotateZ(rz);
      aim(g, nx, ny, nz); g.translate((px + nx * lift) * R, (py + ny * lift) * R, (pz + nz * lift) * R);
      return g;
    };
    this.eyeBone = b(this.head, 0, eyeY * R, 0);
    const ms = surf(0, mouthY), mouthLift = S.beard === 'short' ? 0.05 : 0;     // a beard pushes the mouth out
    const mz = S.beard === 'santa' ? 1.04 : ms[2] + mouthLift;
    this.mouthBone = b(this.head, 0, mouthY * R, mz * R);
    const shY = TT * (S.shoulder || 0.78), armX = W * 1.0 + S.armR * 0.6, La = S.arm, aR = S.armR;
    this.armP = b(this.body, armX, shY, 0); this.foreP = b(this.armP, 0, -La * 0.5, 0);
    this.armN = b(this.body, -armX, shY, 0); this.foreN = b(this.armN, 0, -La * 0.5, 0);
    const legX = W * 0.48, lR = S.legR, fH = lR * 1.25, L1 = L * 0.5;
    this.legP = b(this.pelvis, legX, 0, 0); this.shinP = b(this.legP, 0, -L1, 0); this.footP = b(this.shinP, 0, -(L - L1 - fH), 0);
    this.legN = b(this.pelvis, -legX, 0, 0); this.shinN = b(this.legN, 0, -L1, 0); this.footN = b(this.shinN, 0, -(L - L1 - fH), 0);
    this._leg = { L, L1, fH, Lk: L - L1 - fH, seat: lR * 0.85 };
    rig.root.updateMatrixWorld(true);

    /* ---- Torso and coat ---- */
    // The body bone holds everything above the hips; below them the coat hangs from the skirt bone.
    const bodyW = p => { const k = sm(0.005, -Math.max(0.02, hem * 0.35), p.y); W4[0] = this.body; W4[1] = 1 - k; W4[2] = this.skirt; W4[3] = k; return W4; };
    const addB = (g, col, xf) => rig.add(g, col, this.body, xf, bodyW);
    const nR = R * 0.42;
    const ctrl = {
      puffer: [[W * 1.0, -hem], [W * 1.08, -hem * 0.3], [W * 1.1, TT * 0.22], [W * 1.07, TT * 0.5], [W * 1.0, TT * 0.74], [W * 0.84, TT * 0.9], [W * 0.55, TT * 0.98], [nR, TT]],
      parka: [[W * 1.2, -hem], [W * 1.17, -hem * 0.45], [W * 1.12, TT * 0.12], [W * 1.08, TT * 0.45], [W * 1.03, TT * 0.72], [W * 0.86, TT * 0.89], [W * 0.55, TT * 0.975], [nR, TT]],
      coat: [[W * 1.55, -hem], [W * 1.3, -hem * 0.55], [W * 1.1, -hem * 0.05], [W * 0.95, TT * 0.3], [W * 1.04, TT * 0.6], [W * 1.0, TT * 0.76], [W * 0.82, TT * 0.89], [W * 0.5, TT * 0.975], [nR, TT]],
      santa: [[W * 1.12, -hem], [W * 1.16 * B, TT * 0.12], [W * 1.08 * B, TT * 0.42], [W * 0.98, TT * 0.72], [W * 0.8, TT * 0.9], [W * 0.45, TT * 0.99], [nR, TT]],
      tunic: [[W * 1.3, -hem], [W * 1.12, -hem * 0.3], [W * 1.0, TT * 0.25], [W * 1.02, TT * 0.55], [W * 0.95, TT * 0.75], [W * 0.78, TT * 0.9], [W * 0.45, TT * 0.98], [nR, TT]],
    }[S.style];
    let pts = smooth(ctrl, 18);
    if (S.style === 'puffer') {   // quilting: soft bulges between stitched bands
      const y0 = -hem * 0.6, y1 = TT * 0.88, n = 4;
      pts = pts.map(([r, y]) => { if (y <= y0 || y >= y1) return [r, y]; const f = (y - y0) / (y1 - y0) * n; return [r + W * 0.045 * Math.pow(Math.sin(Math.PI * (f % 1)), 0.6), y]; });
    }
    const R_ = y => rAt(pts, y);
    // A point on the coat's surface at angle a round from the front, height y, `out` beyond the cloth.
    const onCoat = (a, y, out = 0) => { const r = R_(y) + out; return [Math.sin(a) * r, y, Math.cos(a) * r * ZS]; };
    const coatCol = S.style === 'santa' ? S.coat : (p, c) => c.set(S.coat).lerp(_c2.set(S.coat2), sm(-hem * 0.2, -hem, p.y) * 0.35);
    const upper = pts.filter(([, y]) => y >= -0.012), lower = pts.filter(([, y]) => y <= 0.012);
    addB(T(lathe([...upper, [0.0005, TT + 0.001]], 16), { s: [1, 1, ZS] }), coatCol);
    if (lower.length > 1) addB(T(lathe(lower, 16), { s: [1, 1, ZS] }), coatCol);
    // neck
    addB(cyl(R * 0.34, R * 0.36, R * 0.5, 10), skin, { p: [0, TT + R * 0.2, 0] });

    const zip = (col, r = 0.0055, a = 0) => {
      const zp = []; for (let i = 0; i <= 10; i++) { const y = -hem * 0.85 + (TT * 0.93 + hem * 0.85) * i / 10; zp.push(onCoat(a, y, 0.002)); }
      addB(tube(zp, r, 12, 4), col);
    };
    const patch = (a, y, w, h, col, d = 0.012, out = 0.003) => { const p = onCoat(a, y, out); addB(box(w, h, d), col, { r: [-0.05, a, 0], p }); };
    if (S.style === 'puffer') {
      zip(S.coat2);
      addB(rbox(0.016, 0.03, 0.01, 0.004, 1), '#c9ccd6', { p: onCoat(0, TT * 0.8, 0.012) });                               // zip pull
      for (const s of [-1, 1]) patch(s * 0.62, TT * 0.08, W * 0.42, TT * 0.16, S.coat2);                                  // pockets
      addB(ring(R_(-hem) * 0.99, 0.011, { amt: 0.08, n: 30 }), S.coat2, { s: [1, 1, ZS], p: [0, -hem + 0.008, 0] });        // hem band
      // a stand-up collar and the hood lying behind it
      addB(cyl(nR * 1.18, nR * 1.08, R * 0.42, 14, true), S.coat, { s: [1, 1, 0.92], p: [0, TT + R * 0.12, 0] });
      addB(ring(nR * 1.16, R * 0.07, { amt: 0, ts: 24 }), S.coat2, { s: [1, 1, 0.92], p: [0, TT + R * 0.33, 0] });
      addB(sph(R * 0.62, 12, 8), S.coat2, { s: [1.3, 0.62, 0.75], p: [0, TT + R * 0.02, -R * 0.52] });
    } else if (S.style === 'parka') {
      zip(S.coat2, 0.009);
      for (const y of [0.1, 0.32, 0.54, 0.76]) addB(caps(0.007, 0.022, 5), '#c9a46a', { r: [0, 0, Math.PI / 2], p: onCoat(0, TT * y, 0.01) });   // toggles
      for (const s of [-1, 1]) { patch(s * 0.6, -hem * 0.45, W * 0.52, hem * 0.7, S.coat2); patch(s * 0.6, -hem * 0.08, W * 0.56, hem * 0.22, S.coat2, 0.016, 0.009); }   // pockets and flaps
      patch(0.5, TT * 0.6, W * 0.32, TT * 0.14, S.coat2);                                                                  // chest pocket
      addB(ring(R_(TT * 0.15) * 1.0, 0.006, { amt: 0, ts: 30 }), S.coat2, { s: [1, 1, ZS], p: [0, TT * 0.15, 0] });         // waist drawcord
      // the furry hood ring round the neck, and the hood behind it
      addB(sph(R * 0.7, 12, 8), S.coat2, { s: [1.25, 0.75, 0.85], p: [0, TT + R * 0.12, -R * 0.55] });
      addB(ring(R * 0.62, R * 0.2, { amt: 0, fur: 0.35, ts: 32, rs: 7 }), S.fur, { s: [1, 1, 0.95], r: [-0.35, 0, 0], p: [0, TT + R * 0.25, -R * 0.1] });
    } else if (S.style === 'coat') {
      // A belted A-line coat with a double row of buttons and a front edge, and a chunky scarf.
      const wy = TT * 0.3;
      addB(ring(R_(wy) * 1.01, 0.011, { amt: 0, ts: 30, rs: 4 }), S.coat2, { s: [1, 1.6, ZS], p: [0, wy, 0] });
      addB(rbox(0.04, 0.035, 0.012, 0.006, 1), '#d9b25a', { p: onCoat(0, wy, 0.012) });
      for (const s of [-1, 1]) for (const y of [0.48, 0.66]) addB(sph(0.0085, 6, 5), '#2f1a27', { s: [1, 1, 0.5], p: onCoat(s * 0.3, TT * y, 0.002) });
      { const ep = []; for (let i = 0; i <= 8; i++) { const y = -hem * 0.98 + (wy + hem * 0.98) * i / 8; ep.push(onCoat(0.12, y, 0.001)); } addB(tube(ep, 0.004, 16, 4), S.coat2); }
      for (const s of [-1, 1]) patch(s * 0.55, -hem * 0.3, W * 0.4, 0.008, S.coat2, 0.012, 0.004);                         // pocket slits
      addB(ring(nR * 1.25, R * 0.2, { n: 12, amt: 0.1, ts: 30, rs: 5 }), S.scarf, { s: [1, 1, 0.92], p: [0, TT + R * 0.05, 0] });
      addB(ring(nR * 1.1, R * 0.17, { n: 12, amt: 0.1, ts: 30, rs: 5 }), S.scarf, { s: [1, 1, 0.92], p: [0, TT + R * 0.28, 0] });
      for (const [x, y, h, rz] of [[0.32, 0.72, 0.16, 0.12], [0.18, 0.66, 0.2, 0.05]]) {
        const p = onCoat(x, TT * y, 0.01);
        addB(box(0.05, h, 0.018), S.scarf, { r: [-0.15, x, rz], p });
        for (let i = -1; i <= 1; i++) addB(cyl(0.004, 0.004, 0.025, 4), S.scarf, { p: [p[0] + i * 0.014, p[1] - h / 2 - 0.01, p[2] + 0.003] });   // tassels
      }
    } else if (S.style === 'santa') {
      addB(ring(R_(-hem) * 1.0, 0.04, { amt: 0, fur: 0.25, ts: 30, rs: 5 }), S.trim, { s: [1, 1, ZS], p: [0, -hem + 0.01, 0] });
      const strip = pts.filter(([, y]) => y > -hem + 0.02 && y < TT * 0.9).map(([r, y]) => new THREE.Vector2(r * 1.03, y));
      addB(T(new THREE.LatheGeometry(strip, 5, -0.2, 0.4), { s: [1, 1, ZS] }), S.trim);
      addB(ring(W * 0.5, 0.045, { amt: 0, fur: 0.25, ts: 24, rs: 5 }), S.trim, { p: [0, TT - 0.01, 0] });
      const by = TT * 0.33;
      addB(T(lathe([[R_(by - 0.035) * 1.02, by - 0.035], [R_(by + 0.035) * 1.02, by + 0.035]], 22), { s: [1, 1, ZS] }), '#262831');
      addB(rbox(0.075, 0.07, 0.02, 0.008), C.gold, { p: onCoat(0, by, 0.012) });
      addB(rbox(0.045, 0.04, 0.024, 0.006), '#262831', { p: onCoat(0, by, 0.014) });
    } else if (S.style === 'tunic') {
      const by = TT * 0.22;
      addB(T(lathe([[R_(by - 0.022) * 1.02, by - 0.022], [R_(by + 0.022) * 1.02, by + 0.022]], 22), { s: [1, 1, ZS] }), '#2b2220');
      addB(rbox(0.05, 0.05, 0.015, 0.006), C.gold, { p: onCoat(0, by, 0.01) });
      for (const y of [0.5, 0.7]) addB(sph(0.013, 6, 5), C.gold, { p: onCoat(0, TT * y, 0.004) });
      // a zigzag hem, and a jagged collar of points in the trim colour
      const rh = R_(-hem), n = 12;
      for (let i = 0; i < n; i++) { const a = (i + 0.5) / n * Math.PI * 2; addB(cone(rh * 0.27, hem * 0.55, 4), S.coat, { s: [1, 1, 0.45], r: [Math.PI, a, 0], p: [Math.sin(a) * rh * 0.97, -hem - hem * 0.2, Math.cos(a) * rh * ZS * 0.97] }); }
      for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2, g = cone(R * 0.16, R * 0.4, 4); g.scale(1, 1, 0.4); g.rotateX(Math.PI * 0.72); g.rotateY(a); g.translate(Math.sin(a) * nR * 1.25, TT + 0.002, Math.cos(a) * nR * 1.1); addB(g, S.trim); }
    }

    /* ---- Head ---- */
    const H = (g, col) => rig.add(g, col, this.head, null, this.head);
    H(T(sph(R, 16, 12), { s: HS }), skin);
    // Ears (pointed for elves).
    for (const s of [-1, 1]) {
      if (S.ears) { H(T(cone(R * 0.17, R * 0.62, 6), { s: [1, 1, 0.45], r: [0, 0, -s * 1.15], p: [s * R * HS[0] * 1.08, R * (eyeY + 0.12), -R * 0.05] }), skin); H(T(sph(R * 0.17, 8, 6), { s: [0.45, 0.95, 0.7], p: [s * R * HS[0] * 0.96, R * (eyeY - 0.06), -R * 0.04] }), skin); }
      else H(T(sph(R * 0.18, 8, 6), { s: [0.42, 0.9, 0.72], p: [s * R * HS[0] * 0.98, R * (eyeY - 0.08), -R * 0.04] }), dark(skin, 0.96));
    }
    // Nose, cheeks and freckles.
    const nose = S.beard === 'santa' ? 0.17 : S.h > 1.5 ? 0.115 : 0.09;
    H(onHead(T(sph(R * nose, 10, 8), { s: [1.05, S.h > 1.5 ? 1.12 : 0.9, 0.8] }), 0, eyeY - 0.2, S.beard === 'santa' ? 0.08 : 0.02), S.nose || '#efb497');
    for (const s of [-1, 1]) H(onHead(T(sph(R * 0.17, 10, 6), { s: [1.1, 0.68, 0.25] }), s * 0.56, eyeY - 0.24, 0.0), BLUSH);
    if (S.freckles) for (const s of [-1, 1]) for (const [x, y] of [[0.2, -0.13], [0.29, -0.19], [0.37, -0.12], [0.27, -0.06]]) H(onHead(sph(R * 0.024, 5, 4), s * x, eyeY + y, 0.0), '#cf8a5e');
    // Eyebrows: kind ones, the inner ends a little higher.
    const browC = S.browColor || dark(S.hair, 0.78), bw = S.brow || 0.034;
    for (const s of [-1, 1]) H(onHead(caps(R * bw, R * 0.13, 6), s * (S.eyeX + 0.02), eyeY + (S.h > 1.5 ? 0.27 : 0.3), 0.01, Math.PI / 2 - s * 0.14), browC);

    // Hair: a cap over the back and top of the head, then fringe and tufts per style.
    const capG = (rad, beta, len, ws = 16) => { const g = new THREE.SphereGeometry(R * rad, ws, 7, 0, Math.PI * 2, 0, len); g.rotateX(-beta); g.scale(HS[0], HS[1], HS[2]); return g; };
    const lump = (x, y, size, sx, sy, rz = 0, lift = 0.02, col = S.hair) => H(onHead(T(sph(R * size, 7, 5), { s: [sx, sy, 0.5] }), x, y, lift, rz), col);
    const hairCol = (p, c) => c.set(S.hair).multiplyScalar(0.86 + 0.14 * sm(-R, R * 0.6, p.y + p.z * 0.4));
    if (S.hairStyle === 'short') {
      H(capG(1.035, 0.78, Math.PI * 0.6), hairCol);
      for (const [x, y, sz, rz] of [[-0.34, 0.4, 0.2, 0.5], [-0.12, 0.45, 0.22, 0.25], [0.12, 0.45, 0.21, -0.1], [0.33, 0.39, 0.19, -0.45]]) lump(x, y, sz, 1.3, 0.75, rz);
      for (const s of [-1, 1]) lump(s * 0.86, eyeY + 0.2, 0.17, 0.7, 1.25, 0, 0.0);
    } else if (S.hairStyle === 'bowl') {
      const beta = 0.32, len = Math.PI * 0.56;
      H(capG(1.06, beta, len), hairCol);
      // a thick rolled edge all the way round: the bowl cut's straight fringe
      // a thick, scalloped edge all the way round: the bowl cut's straight fringe, in little locks
      const er = R * 1.04 * Math.sin(len), ey = R * 1.04 * Math.cos(len), g = ring(er, R * 0.07, { n: 22, amt: 0.32, ts: 66, rs: 5 });
      g.translate(0, ey - R * 0.02, 0); g.rotateX(-beta); g.scale(HS[0], HS[1], HS[2]); H(g, hairCol);
    } else if (S.hairStyle === 'dad') {
      H(capG(1.035, 0.7, Math.PI * 0.6), hairCol);
      for (const [x, y, sz, rz] of [[-0.28, 0.52, 0.2, 0.4], [-0.05, 0.57, 0.22, 0.15], [0.2, 0.55, 0.2, -0.2]]) lump(x, y, sz, 1.35, 0.7, rz);
      for (const s of [-1, 1]) lump(s * 0.88, eyeY + 0.12, 0.15, 0.6, 1.5, 0, 0.0);
    } else if (S.hairStyle === 'long') {
      H(capG(1.04, 0.62, Math.PI * 0.62), hairCol);
      lump(-0.18, 0.42, 0.3, 1.6, 0.5, 0.3, 0.02); lump(0.26, 0.38, 0.2, 1.3, 0.5, -0.4, 0.02);               // side-swept fringe
      H(T(sph(R, 12, 9), { s: [1.1 * HS[0], 1.45, 0.62], p: [0, -R * 0.55, -R * 0.4] }), hairCol);                    // the fall down the back
      for (const s of [-1, 1]) {                                                                                       // locks framing the face
        H(T(caps(R * 0.21, R * 0.9, 8), { s: [0.75, 1, 0.75], r: [0, 0, s * 0.1], p: [s * R * 0.9, -R * 0.42, R * 0.02] }), S.hair);
        H(T(sph(R * 0.24, 8, 6), { s: [0.9, 0.7, 0.8], r: [0, 0, s * 0.4], p: [s * R * 0.98, -R * 1.02, R * 0.05] }), S.hair);
      }
    } else if (S.hairStyle === 'santa') {
      H(capG(1.03, 1.05, Math.PI * 0.55), S.hair);
      for (const s of [-1, 1]) lump(s * 0.9, eyeY + 0.0, 0.26, 0.8, 1.2, 0, 0.02, '#ffffff');
    }

    // Beards.
    if (S.beard === 'santa') {
      const fluffy = (r, ws, hs) => pom(r, ws);
      H(T(fluffy(R * 1.0, 10), { s: [1.02, 1.05, 0.72], p: [0, -R * 0.66, R * 0.34] }), '#ffffff');
      H(T(fluffy(R * 0.55, 8), { s: [1, 1.15, 0.8], p: [0, -R * 1.28, R * 0.42] }), '#ffffff');
      for (const s of [-1, 1]) H(T(sph(R * 0.32, 10, 8), { s: [1.25, 0.55, 0.6], r: [0, 0, s * 0.32], p: [s * R * 0.3, -R * 0.33, R * 0.94] }), '#ffffff');   // moustache
    } else if (S.beard === 'short') {
      // A short, neat beard over the jaw and chin, and a moustache.
      // (a cap of a sphere, tipped forwards so that it rises up the cheeks to the sideburns and dips under the nose)
      const g = new THREE.SphereGeometry(R * 1.03, 18, 7, Math.PI / 2 - 1.42, 2.84, Math.PI * 0.49, Math.PI * 0.51);
      g.rotateX(0.3); g.scale(HS[0] * 1.0, HS[1] * 1.02, HS[2] * 1.05);
      H(g, (p, c) => c.set(S.beardColor).multiplyScalar(0.9 + 0.1 * sm(-R, -R * 0.3, p.y)));
      H(onHead(T(sph(R * 0.17, 8, 6), { s: [1.3, 0.8, 0.5] }), 0, mouthY - 0.3, 0.05), S.beardColor);                  // chin
      for (const s of [-1, 1]) H(onHead(T(caps(R * 0.065, R * 0.16, 6), { r: [0, 0, Math.PI / 2 - s * 0.3] }), s * 0.13, mouthY + 0.12, 0.06), dark(S.beardColor, 0.9));
    }

    // Hats.
    const hat = S.hat === false ? null : S.hat;
    if (hat === 'bobble' || hat === 'beanie') {
      // A knitted hat: a lathed dome with ribs, sitting on the head, a ribbed turn-up brim, and (bobble) a pom-pom.
      const yb = S.hatYB, top = S.hatTop, tilt = S.hatTilt, rb = Math.sqrt(Math.max(0.05, 1 - (yb / HS[1]) ** 2)) * 1.0 + 0.075;
      const d = top - yb, prof = smooth([[rb, yb], [rb + 0.035, yb + d * 0.22], [rb * 0.96, yb + d * 0.5], [rb * 0.74, yb + d * 0.79], [rb * 0.4, yb + d * 0.96], [0.0005, top]], 8);
      const dg = lathe(prof, 20);
      dg.scale(HS[0] * R, R, HS[2] * R); dg.rotateX(-tilt); H(dg, S.hatColor);
      const bg = ring(rb + 0.02, hat === 'beanie' ? 0.14 : 0.16, { n: 12, amt: 0.1, ts: 36, rs: 5 }); bg.scale(HS[0] * R, R, HS[2] * R); bg.translate(0, yb * R, 0); bg.rotateX(-tilt); H(bg, S.hatTrim);
      if (hat === 'bobble') { const pg = pom(R * 0.3); pg.translate(0, (top + 0.2) * R, 0); pg.rotateX(-tilt); H(pg, S.bobble || S.hatTrim); }
    } else if (hat === 'santa' || hat === 'elf') {
      const tall = hat === 'elf' ? 2.3 : 2.0, base = hat === 'elf' ? 0.32 : 0.42, tilt = 0.14;
      const g = new THREE.ConeGeometry(R * 1.02, R * tall, 18, 10), p = g.attributes.position;
      g.translate(0, R * tall / 2, 0);
      // The tip bends over to one side; Father Christmas's flops right over and droops.
      const bend = hat === 'elf' ? 0.55 : 1.3, squash = hat === 'elf' ? 0.32 : 0.42, droop = hat === 'elf' ? 0 : 0.45;
      for (let i = 0; i < p.count; i++) { const k = p.getY(i) / (R * tall); p.setX(i, p.getX(i) + k * k * R * bend); p.setY(i, p.getY(i) * (1 - k * squash) - k * k * k * R * droop); }
      g.computeVertexNormals(); g.translate(0, R * base, 0); g.rotateX(-tilt);
      H(g, S.hatColor);
      const brim = ring(R * 1.02, R * (hat === 'elf' ? 0.13 : 0.22), hat === 'elf' ? { amt: 0, ts: 36 } : { amt: 0, fur: 0.3, ts: 32, rs: 6 });
      brim.translate(0, R * (base + 0.02), 0); brim.rotateX(-tilt); H(brim, S.hatTrim);
      _v.set(R * bend, R * (base + tall * (1 - squash) - droop), 0).applyAxisAngle(_x, -tilt);
      const tx = _v.x, ty = _v.y, tz = _v.z;
      if (hat === 'elf') {                                        // a little gold bell hanging from the tip
        H(T(sph(R * 0.14, 10, 8), { s: [1, 1.1, 1], p: [tx, ty - R * 0.1, tz] }), C.gold);
        H(T(sph(R * 0.04, 5, 4), { p: [tx, ty - R * 0.23, tz] }), C.goldDark);
      } else H(T(pom(R * 0.28), { p: [tx, ty - R * 0.05, tz] }), S.hatTrim);
    }
    if (S.peg) {   // a wooden clothes peg pinching the nose (two wooden jaws and a wire spring), for smelly jobs
      for (const s of [-1, 1]) H(onHead(rbox(R * 0.1, R * 0.16, R * 0.56, R * 0.03, 1), s * 0.1, eyeY - 0.21, nose + 0.2, 0), '#e23a2e');
      H(onHead(T(torus(R * 0.11, R * 0.028, 4, 10), { r: [0, Math.PI / 2, 0] }), 0, eyeY - 0.21, nose + 0.28), '#c9d0dd');
    }
    if (S.glasses) {   // little round gold spectacles
      for (const s of [-1, 1]) H(onHead(torus(R * 0.15, R * 0.02, 5, 16), s * S.eyeX, eyeY, 0.1), C.gold);
      H(onHead(T(cyl(R * 0.015, R * 0.015, R * 0.26, 4), { r: [0, 0, Math.PI / 2] }), 0, eyeY + 0.02, 0.12), C.gold);
    }

    // Eyes: tall pills with a catch-light (and lashes for Mum). They ride the eyes bone, which squashes to blink.
    const E = S.eyeR, EB = this.eyeBone, eye = (g, col) => rig.add(g, col, this.head, null, EB);
    for (const s of [-1, 1]) {
      const x = s * S.eyeX;
      eye(onHead(T(sph(R * E, 10, 8), { s: [0.82, 1.28, 0.5] }), x, eyeY, -0.005), S.eye || EYE);
      eye(onHead(sph(R * E * 0.34, 6, 5), x + E * 0.32, eyeY + E * 0.5, E * 0.45), '#ffffff');
      eye(onHead(sph(R * E * 0.16, 5, 4), x - E * 0.25, eyeY - E * 0.55, E * 0.45), '#ffffff');
      if (S.lashes) eye(onHead(caps(R * 0.022, R * 0.08, 4), x + s * E * 0.95, eyeY + E * 1.05, 0.02, -s * 0.9), EYE);
    }

    // Mouth: a "D" smile (dark mouth, tongue, top teeth). It rides the mouth bone, which stretches it open.
    const MB = this.mouthBone, mw = S.mouthW, mo = (g, col) => rig.add(g, col, this.head, null, MB);
    const [, , , mnx, mny, mnz] = surf(0, mouthY), mpos = [0, mouthY * R, mz * R];
    const placeM = (g, dx, dy, dz) => { aim(g, mnx, mny, mnz); g.translate(mpos[0] + dx, mpos[1] + dy, mpos[2] + dz); return g; };
    const half = r => new THREE.SphereGeometry(r, 10, 4, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2);
    mo(placeM(T(half(R * mw), { s: [1, 0.72, 0.38] }), 0, 0, 0), S.lips && S.style === 'coat' ? '#6e2433' : '#6b2a2a');
    mo(placeM(T(half(R * mw * 0.62), { s: [1, 0.5, 0.3] }), 0, -R * mw * 0.32, R * 0.012), '#e77a82');
    mo(placeM(T(rbox(R * mw * 1.45, R * mw * 0.2, R * 0.03, R * 0.01, 1), {}), 0, -R * mw * 0.1, R * 0.006), '#ffffff');
    if (S.lips) mo(placeM(T(torus(R * mw * 0.98, R * 0.03, 4, 14, Math.PI), { r: [0, 0, Math.PI], s: [1, 0.74, 0.5] }), 0, 0, -R * 0.004), S.lips);

    /* ---- Arms ---- */
    const mR = aR * 1.25, cuffH = aR * 0.7;
    const sleeve = [];
    for (let i = 0; i <= 9; i++) {
      const f = i / 9, y = -La + cuffH * 0.5 + (La - cuffH * 0.5) * f;
      let r = aR * (0.86 + 0.14 * f);
      if (S.style === 'puffer') r += aR * 0.12 * Math.pow(Math.sin(Math.PI * ((f * 3) % 1)), 0.6);
      sleeve.push([r, y]);
    }
    sleeve.push([aR * 0.3, aR * 0.4]);
    const cuffCol = S.style === 'santa' ? S.trim : S.style === 'tunic' ? S.trim : S.coat2;
    for (const side of [1, -1]) {
      const arm = side > 0 ? this.armP : this.armN, fore = side > 0 ? this.foreP : this.foreN, el = -La * 0.5;
      const aw = p => { const k = sm(el + aR * 1.3, el - aR * 1.3, p.y); W4[0] = arm; W4[1] = 1 - k; W4[2] = fore; W4[3] = k; return W4; };
      const A = (g, col, xf) => rig.add(g, col, arm, xf, aw);
      A(sph(aR * 1.06, 8, 6), S.coat);
      A(lathe(sleeve, 8), S.coat);
      if (S.style === 'santa') A(ring(aR * 0.95, aR * 0.42, { amt: 0, fur: 0.3, ts: 14, rs: 5 }), S.trim, { p: [0, -La + cuffH * 0.4, 0] });
      else A(ring(aR * 0.9, aR * 0.3, { n: 7, amt: S.style === 'puffer' ? 0.1 : 0, ts: 14, rs: 4 }), cuffCol, { p: [0, -La + cuffH * 0.4, 0] });
      // mitten with a thumb, palm to the body
      A(sph(mR, 10, 7), S.mitts, { s: [0.78, 1.08, 0.98], p: [0, -La - mR * 0.72, 0] });
      A(caps(mR * 0.3, mR * 0.42, 6), S.mitts, { r: [0.95, 0, side * 0.25], p: [-side * mR * 0.32, -La - mR * 0.45, mR * 0.6] });
      if (S.style === 'puffer' || S.style === 'coat') A(ring(mR * 0.72, mR * 0.18, { n: 6, amt: 0.12, ts: 12, rs: 3 }), S.mitts, { p: [0, -La - mR * 0.02, 0] });
    }
    const handG = new THREE.Group(); handG.position.set(0, -La * 0.5 - mR * 0.7, 0);
    this.handP = handG; this.foreP.add(handG);

    /* ---- Legs ---- */
    const ankY = -(L - fH), knY = -L1, kb = lR * 1.2, ab = lR * 0.5, bootH = Math.max(fH * 1.4, S.bootTop * L), sole = lR * 0.38;
    for (const side of [1, -1]) {
      const leg = side > 0 ? this.legP : this.legN, shin = side > 0 ? this.shinP : this.shinN, foot = side > 0 ? this.footP : this.footN;
      const lw = p => {
        if (p.y > knY - kb) { const k = sm(knY + kb, knY - kb, p.y); W4[0] = leg; W4[1] = 1 - k; W4[2] = shin; W4[3] = k; }
        else { const k = sm(ankY + ab, ankY - ab, p.y); W4[0] = shin; W4[1] = 1 - k; W4[2] = foot; W4[3] = k; }
        return W4;
      };
      const Lg = (g, col, xf) => rig.add(g, col, leg, xf, lw);
      Lg(sph(lR * 1.05, 8, 6), S.legs);
      const trouserL = L - bootH * 0.6;
      if (S.stripe) {   // stripy elf tights
        const n = 8;
        for (let i = 0; i < n; i++) { const y0 = -trouserL * i / n, y1 = -trouserL * (i + 1) / n, r0 = lR * (1 - 0.12 * i / n), r1 = lR * (1 - 0.12 * (i + 1) / n);
          Lg(new THREE.CylinderGeometry(r0, r1, y0 - y1, 8, 1, true), i % 2 ? S.stripe : S.legs, { p: [0, (y0 + y1) / 2, 0] }); }
      } else Lg(new THREE.CylinderGeometry(lR, lR * 0.88, trouserL, 8, 6, true), S.legs, { p: [0, -trouserL / 2, 0] });
      // the boot: a shaft, a turned-down cuff, the foot and a darker sole
      const by0 = -L + sole, by1 = -L + bootH;
      Lg(new THREE.CylinderGeometry(lR * 1.12, lR * 1.08, by1 - by0, 8, 3, false), S.boots, { p: [0, (by0 + by1) / 2, 0] });
      if (S.style === 'elf' || S.style === 'tunic') {
        Lg(rbox(lR * 1.9, fH * 0.95, lR * 3.0, lR * 0.6), S.boots, { p: [0, -L + sole + fH * 0.45, lR * 0.5] });
        const tz = lR * 2.0, ty = -L + sole + fH * 0.4;
        Lg(tube([[0, ty, tz - lR * 0.2], [0, ty + lR * 0.2, tz + lR * 0.7], [0, ty + lR * 1.0, tz + lR * 1.05], [0, ty + lR * 1.35, tz + lR * 0.6]], lR * 0.32, 12, 6), S.boots);
        Lg(sph(lR * 0.3, 6, 5), C.gold, { p: [0, ty + lR * 1.4, tz + lR * 0.5] });
        Lg(ring(lR * 1.12, lR * 0.28, { amt: 0, ts: 18, rs: 5 }), S.trim, { p: [0, by1, 0] });
      } else {
        Lg(sph(lR * 1.08, 10, 7), S.boots, { s: [1, 0.85, 1.6], p: [0, -L + sole + fH * 0.42, lR * 0.6] });                      // a round-toed boot
        Lg(cyl(lR * 1.14, lR * 1.14, sole, 10), S.sole, { s: [1, 1, 1.62], p: [0, -L + sole / 2, lR * 0.6] });
        const fur = S.style === 'santa' || S.style === 'coat';
        Lg(ring(lR * 1.12, lR * (fur ? 0.42 : 0.3), fur ? { amt: 0, fur: 0.35, ts: 16, rs: 5 } : { amt: 0, ts: 16, rs: 4 }), S.bootCuff || S.boots, { p: [0, by1, 0] });
      }
    }

    // Things to carry go here: in front of the tummy, between the hands (in the figure's own scale: 1 = its height).
    this.hold = new THREE.Group(); this.hold.position.set(0, TT * 0.42, W * 1.12 + 0.11); this.body.add(this.hold);

    this.mesh = rig.mesh();
    this.group.add(this.mesh);
    this.eyes = this.eyeBone; this.mouth = this.mouthBone;
  }

  // Give the figure something to carry (it is scaled so that its size stays in metres). Returns the object.
  carry(obj, where = 'hold') {
    const slot = where === 'hand' ? this.handP : this.hold;
    obj.position.set(0, 0, 0); obj.scale.multiplyScalar(1 / this.h);
    slot.add(obj);
    return obj;
  }
  drop(obj, parent) {
    const p = new THREE.Vector3(); obj.getWorldPosition(p);
    obj.parent?.remove(obj); obj.scale.multiplyScalar(this.h);
    if (parent) { parent.worldToLocal(p); obj.position.copy(p); parent.add(obj); }
    return obj;
  }

  setPose(name) { if (POSES[name] && this.pose !== name) { this.pose = name; this.poseT = 0; } return this; }
  // A pose for a few seconds, then back to what it was.
  gesture(name, sec = 1.6) { const back = this._gesture ? this._gesture.back : this.pose; this.setPose(name); this._gesture = { back, left: sec }; return this; }
  lookAt(x = 0, y = 0) { this.look.x = x; this.look.y = y; return this; }     // turn the head: x left/right, y up/down (radians)

  update(dt) {
    this.t += dt; this.poseT += dt;
    if (this._gesture && (this._gesture.left -= dt) <= 0) { this.pose = this._gesture.back; this._gesture = null; }
    this._move(dt);
    const o = this._p, j = this.j, g = this.gait, lg = this._leg;
    resetPose(o); POSES[this.pose](this.t, o);
    // Walking: legs swing from the hips with the knee folding as each foot comes through; arms swing against
    // the legs (unless the hands are busy), the shoulders twist a little and the head stays steady.
    const s = Math.sin(this.phase), c = Math.cos(this.phase), free = o.hold ? 0 : g;
    j.aPx = damp(j.aPx, o.aP[0] - s * 0.6 * free, dt); j.aPz = damp(j.aPz, o.aP[1] + 0.04 * g, dt);
    j.ePx = damp(j.ePx, o.aP[2] - (0.15 + Math.max(0, s) * 0.55) * free, dt); j.ePz = damp(j.ePz, o.aP[3], dt);
    j.aNx = damp(j.aNx, o.aN[0] + s * 0.6 * free, dt); j.aNz = damp(j.aNz, o.aN[1] + 0.04 * g, dt);
    j.eNx = damp(j.eNx, o.aN[2] - (0.15 + Math.max(0, -s) * 0.55) * free, dt); j.eNz = damp(j.eNz, o.aN[3], dt);
    j.lP = damp(j.lP, o.legs[0] + s * STEP * g, dt, 18); j.lN = damp(j.lN, o.legs[1] - s * STEP * g, dt, 18);
    j.kP = damp(j.kP, o.knees[0] + (Math.max(0, -c) * 1.1 + 0.08) * g, dt, 18); j.kN = damp(j.kN, o.knees[1] + (Math.max(0, c) * 1.1 + 0.08) * g, dt, 18);
    j.legOut = damp(j.legOut, o.legOut, dt); j.lean = damp(j.lean, o.lean + g * 0.06, dt);
    j.bob = damp(j.bob, o.bob, dt, 20); j.jump = damp(j.jump, o.jump, dt, 20);
    j.sway = damp(j.sway, o.sway, dt); j.sit = damp(j.sit, o.sit, dt); j.twist = damp(j.twist, o.twist - s * 0.09 * g, dt);
    j.headX = damp(j.headX, o.headX + this.look.y, dt, 8); j.headY = damp(j.headY, this.look.x, dt, 8); j.headZ = damp(j.headZ, o.headZ, dt, 8);
    j.mx = damp(j.mx, o.mx, dt, 14); j.my = damp(j.my, o.my, dt, 14); j.squint = damp(j.squint, o.squint, dt, 10);
    // Hip height: standing, it is set by the straighter leg (so bent knees crouch); sitting, the seat is the origin.
    const hP = lg.L1 * Math.cos(j.lP) + lg.Lk * Math.cos(j.lP + j.kP) + lg.fH, hN = lg.L1 * Math.cos(j.lN) + lg.Lk * Math.cos(j.lN + j.kN) + lg.fH;
    let stand = Math.max(hP, hN) * Math.cos(j.legOut); stand = lg.L - (lg.L - stand) * (1 - 0.6 * g);
    const hipY = stand + (lg.seat - stand) * j.sit;
    this.pelvis.position.y = hipY + j.jump;
    this.body.position.y = j.bob; this.body.rotation.set(j.lean, j.twist, j.sway);
    this.head.rotation.set(j.headX - j.lean * 0.5, j.headY - j.twist * 0.8, j.headZ);
    const ao = this.S.armOut || 0;
    this.armP.rotation.set(j.aPx, 0, j.aPz + ao); this.foreP.rotation.set(j.ePx, 0, j.ePz);
    this.armN.rotation.set(j.aNx, 0, -j.aNz - ao); this.foreN.rotation.set(j.eNx, 0, -j.eNz);
    this.legP.rotation.set(j.lP, 0, j.legOut); this.shinP.rotation.x = j.kP; this.footP.rotation.x = -(j.lP + j.kP) * 0.85;
    this.legN.rotation.set(j.lN, 0, -j.legOut); this.shinN.rotation.x = j.kN; this.footN.rotation.x = -(j.lN + j.kN) * 0.85;
    // A long coat folds up over the lap when the thighs come forwards (sitting, crouching).
    const fold = sm(0.1, 1.4, -(j.lP + j.lN) * 0.5);
    this.skirt.scale.set(1 + fold * 0.06, 1 - fold * 0.72, 1 + fold * 0.3); this.skirt.position.z = fold * this.S.wide * 0.25;
    // Blinking, squinting and the mouth.
    if ((this.blink -= dt) < 0) { this.blink = 2.4 + Math.random() * 3.5; this._shut = 0.12; }
    if (this._shut > 0) this._shut -= dt;
    this.eyeBone.scale.y = this._shut > 0 ? 0.1 : 1 - j.squint * 0.75;
    this.mouthBone.scale.set(j.mx, j.my, 1);
  }
}
const STEP = 0.55;     // how far the legs swing when walking (radians either side)
const _x = new THREE.Vector3(1, 0, 0), _c2 = new THREE.Color();
