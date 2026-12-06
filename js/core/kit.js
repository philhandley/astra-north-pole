// The model kit: colours, shape helpers, and the things the North Pole is made of (snow, pines, the workshop,
// the stable, igloo blocks, the sleigh, sacks, presents, lamps). Everything is drawn in code.
// World units are metres. Models stand on y = 0 with their front towards +z, unless a comment says otherwise.
// Most models are ONE mesh with vertex colours (a Bag), so a whole cabin costs one draw call.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

export const C = {
  snow: '#f6f9ff', snowShade: '#d5e3f8', snowBlue: '#b9d0f0', ice: '#cfeaf8', iceDeep: '#9fd0ee',
  pine: '#1d5a49', pineLight: '#2f7d60', trunk: '#6a4734',
  wood: '#93603e', woodDark: '#633f2a', woodLight: '#c08a5a', plank: '#b0503a',
  red: '#cf332b', redDark: '#9d2420', green: '#1f7d50', greenDark: '#145a3a', gold: '#f3c24f', goldDark: '#c9952a',
  cream: '#fbf1dc', white: '#ffffff', coal: '#262831', iron: '#454a59', stone: '#8d94a8', brick: '#a8553f',
  warm: '#ffd98a', warmHot: '#fff1c4', night: '#14254a', sky: '#5b86e0', pink: '#f6a6b6', orange: '#f08a3c',
  blue: '#3b74d1', teal: '#2a9d9a', purple: '#7b5cd6', yellow: '#f6d04d', brown: '#8a5a3c', hay: '#e3c36a',
};
export const PRESENT_COLOURS = [['#cf332b', '#f3c24f'], ['#1f7d50', '#fbf1dc'], ['#3b74d1', '#f6d04d'], ['#f3c24f', '#cf332b'], ['#7b5cd6', '#fbf1dc'], ['#2a9d9a', '#f6a6b6'], ['#fbf1dc', '#cf332b'], ['#f6a6b6', '#7b5cd6']];

/* ---------------- Shapes ---------------- */

export const box = (w, h, d) => new THREE.BoxGeometry(w, h, d);
export const rbox = (w, h, d, r = 0.05, seg = 2) => new RoundedBoxGeometry(w, h, d, seg, Math.min(r, w / 2 - 0.001, h / 2 - 0.001, d / 2 - 0.001));
export const cyl = (rt, rb, h, seg = 16, open = false) => new THREE.CylinderGeometry(rt, rb, h, seg, 1, open);
export const cone = (r, h, seg = 12) => new THREE.ConeGeometry(r, h, seg);
export const sph = (r, ws = 16, hs = 12) => new THREE.SphereGeometry(r, ws, hs);
export const dome = (r, ws = 16, hs = 8, a = Math.PI / 2) => new THREE.SphereGeometry(r, ws, hs, 0, Math.PI * 2, 0, a);
export const caps = (r, len, seg = 10) => new THREE.CapsuleGeometry(r, len, 4, seg);
export const torus = (R, r, rs = 8, ts = 20, arc = Math.PI * 2) => new THREE.TorusGeometry(R, r, rs, ts, arc);
export const lathe = (pts, seg = 16) => new THREE.LatheGeometry(pts.map(([r, y]) => new THREE.Vector2(r, y)), seg);
export const tube = (pts, r = 0.03, seg = 24, rs = 6, closed = false) =>
  new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(...p)), closed), seg, r, rs, closed);
// A flat outline [[x, y], ...] pushed out along z by `depth` (centred on z = 0).
export function extrude(pts, depth, bevel = 0) {
  const s = new THREE.Shape(pts.map(([x, y]) => new THREE.Vector2(x, y)));
  const g = new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: bevel > 0, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 2, curveSegments: 10 });
  return g.translate(0, 0, -depth / 2);
}
export function starGeo(R = 0.5, r = 0.22, depth = 0.12, points = 5) {
  const pts = [];
  for (let i = 0; i < points * 2; i++) { const a = Math.PI / 2 + i * Math.PI / points, q = i % 2 ? r : R; pts.push([Math.cos(a) * q, Math.sin(a) * q]); }
  return extrude(pts, depth, depth * 0.25);
}
// Scale, then turn (about x, then y, then z), then move. Changes and returns the geometry.
export function T(geo, { p, r, s } = {}) {
  if (s != null) Array.isArray(s) ? geo.scale(s[0], s[1], s[2]) : geo.scale(s, s, s);
  if (r) { if (r[0]) geo.rotateX(r[0]); if (r[1]) geo.rotateY(r[1]); if (r[2]) geo.rotateZ(r[2]); }
  if (p) geo.translate(p[0], p[1], p[2]);
  return geo;
}

/* ---------------- Materials ---------------- */

const share = m => { m.userData.shared = true; return m; };
export const VCOL = share(new THREE.MeshLambertMaterial({ vertexColors: true }));
export const VCOL_FLAT = share(new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true }));
const MOUNTAIN = share(new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true, fog: false }));
export const VCOL_GLOW = share(new THREE.MeshBasicMaterial({ vertexColors: true }));       // lit from inside: lamps, windows, bulbs
const mats = new Map();
// A soft (Lambert) material in one colour, shared. opts: { flat, glow (unlit), transparent, opacity, side }.
export function mat(hex = '#ffffff', opts = {}) {
  const key = hex + JSON.stringify(opts);
  if (!mats.has(key)) {
    const { flat, glow, ...rest } = opts;
    const m = glow ? new THREE.MeshBasicMaterial({ color: hex, ...rest }) : new THREE.MeshLambertMaterial({ color: hex, flatShading: !!flat, ...rest });
    mats.set(key, share(m));
  }
  return mats.get(key);
}

// Several pieces in different colours, baked into one mesh. add() takes the geometry (it is consumed),
// a colour and optionally a transform as for T().
export class Bag {
  constructor() { this.parts = []; }
  add(geo, color, xf) {
    let g = geo.index ? geo.toNonIndexed() : geo;
    if (xf) T(g, xf);
    for (const k of Object.keys(g.attributes)) if (k !== 'position' && k !== 'normal') g.deleteAttribute(k);
    if (!g.attributes.normal) g.computeVertexNormals();
    const c = new THREE.Color(color), n = g.attributes.position.count, arr = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) { arr[i * 3] = c.r; arr[i * 3 + 1] = c.g; arr[i * 3 + 2] = c.b; }
    g.setAttribute('color', new THREE.BufferAttribute(arr, 3));
    this.parts.push(g);
    return this;
  }
  geometry() { const g = mergeGeometries(this.parts, false); for (const p of this.parts) p.dispose(); this.parts = []; return g; }
  // opts: { flat (faceted), glow (unlit), cast (default true), receive (default true) }
  mesh(opts = {}) {
    const m = new THREE.Mesh(this.geometry(), opts.glow ? VCOL_GLOW : opts.flat ? VCOL_FLAT : VCOL);
    m.castShadow = opts.cast !== false && !opts.glow; m.receiveShadow = opts.receive !== false && !opts.glow;
    return m;
  }
}

// A soft round light to put over lamps, windows and stars (it does not light anything, it just glows).
let glowTex = null;
export function glow(hex = '#ffd98a', size = 1, opacity = 0.8) {
  if (!glowTex) {
    const c = document.createElement('canvas'); c.width = c.height = 128;
    const g = c.getContext('2d'), gr = g.createRadialGradient(64, 64, 0, 64, 64, 64);
    gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.25, 'rgba(255,255,255,0.55)'); gr.addColorStop(0.6, 'rgba(255,255,255,0.14)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
    glowTex = new THREE.CanvasTexture(c); glowTex.userData.shared = true;
  }
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color: hex, transparent: true, opacity, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }));
  s.scale.setScalar(size);
  s.raycast = () => {};
  return s;
}

// Words or a number on a flat card in the scene. h is the card's height in metres; the width follows the text.
// opts: { color, bg (a colour, or null for none), font weight, round (0..1), border (colour), pad, double (both sides) }.
// The mesh has userData.setText(newText).
export function label(text, opts = {}) {
  const { h = 0.5, color = '#14254a', bg = null, weight = 700, round = 0.35, border = null, pad = 0.28, double = false, family = 'Lexend, system-ui, sans-serif' } = opts;
  const canvas = document.createElement('canvas'), g = canvas.getContext('2d');
  const tex = new THREE.CanvasTexture(canvas); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
  const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: tex, transparent: true, side: double ? THREE.DoubleSide : THREE.FrontSide, depthWrite: false }));
  m.renderOrder = 5;
  const draw = t => {
    const F = 120, font = `${weight} ${F}px ${family}`;
    g.font = font;
    const tw = Math.ceil(g.measureText(String(t)).width), H = Math.round(F * 1.5), W = Math.max(H, tw + Math.round(F * pad * 2));
    // (a texture cannot change size once the graphics card has it: drop the old one when the text gets wider or narrower)
    if (canvas.width !== W || canvas.height !== H) { tex.dispose(); canvas.width = W; canvas.height = H; }
    g.clearRect(0, 0, W, H);
    if (bg) {
      const r = H * round * 0.5, b = border ? 8 : 0;
      g.beginPath(); g.roundRect(b / 2, b / 2, W - b, H - b, r); g.fillStyle = bg; g.fill();
      if (border) { g.lineWidth = b; g.strokeStyle = border; g.stroke(); }
    }
    g.font = font; g.fillStyle = color; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText(String(t), W / 2, H / 2 + F * 0.04);
    tex.needsUpdate = true;
    m.scale.set(h * W / H, h, 1);
    m.userData.text = String(t);
  };
  draw(text);
  m.userData.setText = draw;
  return m;
}

/* ---------------- Small random helper for the scenery ---------------- */

export function rng(seed = 1) {
  let s = (seed * 2654435761) >>> 0 || 1;
  const r = () => { s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; };
  for (let i = 0; i < 4; i++) r();
  return r;
}

/* ---------------- Snow, mountains, trees, rocks ---------------- */

// Smooth, repeatable bumps for snowy ground: about -1..1.
export function bumps(x, z) {
  return (Math.sin(x * 0.11 + 1.3) * Math.cos(z * 0.09 - 0.4) + Math.sin(x * 0.23 - z * 0.17 + 2.1) * 0.5 + Math.sin(z * 0.31 + x * 0.07) * 0.25) / 1.75;
}
// The ground. height(x, z) gives the surface (default: flat in the middle, gentle drifts further out).
// Returns a mesh with userData.height so scenery can sit on it.
export function snowGround({ size = 220, seg = 72, height = null, flatR = 14, amp = 1.2, glints = 240, glintR = 34 } = {}) {
  const hgt = height || ((x, z) => { const d = Math.hypot(x, z); return bumps(x, z) * amp * THREE.MathUtils.smoothstep(d, flatR, flatR * 3); });
  const g = new THREE.PlaneGeometry(size, size, seg, seg).rotateX(-Math.PI / 2), p = g.attributes.position;
  const cols = new Float32Array(p.count * 3), a = new THREE.Color(C.snow), b = new THREE.Color(C.snowBlue), c = new THREE.Color();
  for (let i = 0; i < p.count; i++) p.setY(i, hgt(p.getX(i), p.getZ(i)));
  g.computeVertexNormals();
  const n = g.attributes.normal;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), z = p.getZ(i), patch = Math.max(0, bumps(x * 1.7 + 11, z * 1.7 - 5)) * 0.2 + Math.max(0, bumps(x * 4.1 - 3, z * 4.1 + 9)) * 0.1;
    const shade = THREE.MathUtils.clamp((1 - n.getY(i)) * 5 + patch, 0, 0.55);
    c.copy(a).lerp(b, shade); cols.set([c.r, c.g, c.b], i * 3);
  }
  g.setAttribute('color', new THREE.BufferAttribute(cols, 3));
  const m = new THREE.Mesh(g, VCOL);
  m.receiveShadow = true; m.userData.height = hgt;
  if (glints) m.add(snowGlints(hgt, glints, glintR));
  return m;
}
// Tiny glints on the snow that wink on and off, as frost does under a lamp. One draw call.
function snowGlints(hgt, n, radius) {
  const R = rng(77), pos = new Float32Array(n * 3), seed = new Float32Array(n);
  for (let i = 0; i < n; i++) { const a = R() * Math.PI * 2, d = Math.sqrt(R()) * radius, x = Math.sin(a) * d, z = Math.cos(a) * d; pos.set([x, hgt(x, z) + 0.04, z], i * 3); seed[i] = R(); }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('seed', new THREE.BufferAttribute(seed, 1));
  const mat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false, uniforms: { t: { value: 0 }, px: { value: 1 } },
    vertexShader: `attribute float seed; uniform float t, px; varying float a;
      void main(){ float w = sin(t * (0.7 + seed * 1.6) + seed * 50.0); a = pow(max(w, 0.0), 14.0);
        vec4 mv = modelViewMatrix * vec4(position, 1.0); gl_PointSize = px * (5.0 + seed * 5.0) * (16.0 / max(4.0, -mv.z)); gl_Position = projectionMatrix * mv; }`,
    fragmentShader: `varying float a; void main(){ vec2 p = abs(gl_PointCoord - 0.5); float s = max(0.0, 1.0 - (p.x + p.y) * 3.2) + max(0.0, 0.5 - length(p) * 2.2); gl_FragColor = vec4(1.0, 1.0, 1.0, s * a); }`,
  });
  const pts = new THREE.Points(g, mat);
  pts.frustumCulled = false; pts.raycast = () => {}; pts.renderOrder = 2;
  // (decoration only, so it keeps its own time and needs no updater)
  pts.onBeforeRender = renderer => { mat.uniforms.t.value = performance.now() / 1000; mat.uniforms.px.value = renderer.getPixelRatio(); };
  return pts;
}

// A ring of far snowy mountains for the horizon. One mesh, no shadows.
export function mountains({ r = 150, n = 16, seed = 3, from = -Math.PI, to = Math.PI, h = 38 } = {}) {
  const R = rng(seed), bag = new Bag();
  for (let i = 0; i < n; i++) {
    const a = from + (to - from) * (i + R() * 0.7) / n, hh = h * (0.55 + R() * 0.75), rad = hh * (0.9 + R() * 0.6), d = r * (0.9 + R() * 0.35);
    const g = new THREE.ConeGeometry(rad, hh, 5 + Math.floor(R() * 3), 3).toNonIndexed(), p = g.attributes.position;
    for (let k = 0; k < p.count; k++) { const y = p.getY(k); if (y < hh * 0.45) { p.setX(k, p.getX(k) + Math.sin(p.getZ(k) * 3 + i) * rad * 0.05); } }
    g.rotateY(R() * 6); g.translate(Math.sin(a) * d, hh / 2 - 2, -Math.cos(a) * d);
    g.computeVertexNormals();
    // Blue rock below, snow above.
    const cols = new Float32Array(p.count * 3), lo = new THREE.Color('#7d97dc'), hi = new THREE.Color('#ffffff'), c = new THREE.Color();
    for (let k = 0; k < p.count; k++) { c.copy(lo).lerp(hi, THREE.MathUtils.smoothstep(p.getY(k) + Math.sin(p.getX(k) * 0.35 + p.getZ(k) * 0.3) * hh * 0.06, hh * 0.28, hh * 0.5)); cols.set([c.r, c.g, c.b], k * 3); }
    g.deleteAttribute('uv'); g.setAttribute('color', new THREE.BufferAttribute(cols, 3));
    bag.parts.push(g);
  }
  const m = new THREE.Mesh(bag.geometry(), MOUNTAIN);
  m.raycast = () => {};
  return m;
}

// The geometry of one snowy pine, h metres tall, standing on y = 0.
export function pineGeo(h = 3, seed = 1, tiers = 3) {
  const R = rng(seed), bag = new Bag(), sides = 7;
  bag.add(cyl(h * 0.035, h * 0.05, h * 0.2, 6), C.trunk, { p: [0, h * 0.1, 0] });
  const pine = new THREE.Color(C.pine), light = new THREE.Color(C.pineLight);
  for (let i = 0; i < tiers; i++) {
    const k = i / (tiers - 1 || 1), r = h * (0.3 - k * 0.14), hh = h * (0.5 - k * 0.1), y = h * (0.14 + k * 0.5);
    const spin = R() * 3;
    bag.add(cone(r, hh, sides), '#' + pine.clone().lerp(light, k * 0.8).getHexString(), { r: [0, spin, 0], p: [0, y + hh / 2, 0] });
    // Snow on the upper half of each tier: a cap that shares the tier's tip.
    bag.add(cone(r * 0.6, hh * 0.56, sides), C.snow, { r: [0, spin, 0], p: [0, y + hh - hh * 0.28 + h * 0.012, 0] });
  }
  return bag.geometry();
}
export function pine(h = 3, seed = 1) {
  const m = new THREE.Mesh(pineGeo(h, seed), VCOL_FLAT);
  m.castShadow = true; m.receiveShadow = true;
  return m;
}
// Lots of pines in one draw call. list: [{ x, z, y = 0, h = 3, rot = 0 }]
export function forest(list, seed = 5) {
  const g = pineGeo(1, seed), m = new THREE.InstancedMesh(g, VCOL_FLAT, list.length), o = new THREE.Object3D();
  list.forEach((t, i) => { o.position.set(t.x, t.y || 0, t.z); o.rotation.y = t.rot || 0; o.scale.setScalar(t.h || 3); o.updateMatrix(); m.setMatrixAt(i, o.matrix); });
  m.castShadow = true; m.receiveShadow = true;
  m.raycast = () => {};
  return m;
}
export function rock(s = 1, seed = 1) {
  const R = rng(seed), bag = new Bag();
  const g = new THREE.IcosahedronGeometry(0.6, 0), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) { const k = 0.85 + ((Math.sin(p.getX(i) * 9 + p.getY(i) * 7 + p.getZ(i) * 5 + seed) + 1) / 2) * 0.3; p.setXYZ(i, p.getX(i) * k, p.getY(i) * k * 0.75, p.getZ(i) * k); }
  g.computeVertexNormals();
  bag.add(g, '#8792ad', { r: [0, R() * 6, 0], p: [0, 0.3, 0] });
  bag.add(sph(0.48, 8, 6), C.snow, { s: [1, 0.35, 0.95], p: [0, 0.66, 0] });
  const m = bag.mesh({ flat: true }); m.scale.setScalar(s);
  return m;
}
export function snowMound(r = 1, hgt = 0.5) {
  const m = new THREE.Mesh(T(sph(1, 18, 10), { s: [r, hgt, r] }), mat(C.snow));
  m.receiveShadow = true; m.castShadow = true;
  return m;
}

/* ---------------- Presents, sacks, small things ---------------- */

// A wrapped present. Its bottom is on y = 0. colour and ribbon are hex; pass i to pick a pair from PRESENT_COLOURS.
export function present({ w = 0.4, h = 0.35, d = 0.4, color, ribbon, i = 0, bow = true } = {}) {
  const [c0, r0] = PRESENT_COLOURS[((i % PRESENT_COLOURS.length) + PRESENT_COLOURS.length) % PRESENT_COLOURS.length];
  const col = color || c0, rib = ribbon || r0, bag = new Bag(), t = Math.min(w, d) * 0.16;
  bag.add(rbox(w, h, d, Math.min(w, h, d) * 0.08), col, { p: [0, h / 2, 0] });
  bag.add(box(t, h * 1.02, d * 1.02), rib, { p: [0, h / 2, 0] });
  bag.add(box(w * 1.02, h * 1.02, t), rib, { p: [0, h / 2, 0] });
  if (bow) {
    const b = Math.min(w, d) * 0.2;
    for (const s of [-1, 1]) bag.add(sph(b, 8, 6), rib, { s: [1, 0.55, 0.6], r: [0, 0, s * 0.5], p: [s * b * 0.85, h + b * 0.35, 0] });
    bag.add(sph(b * 0.45, 8, 6), rib, { p: [0, h + b * 0.3, 0] });
  }
  const m = bag.mesh();
  m.userData.size = [w, h, d];
  return m;
}
// Father Christmas's sack, 1 m tall at scale 1 (bottom on y = 0). text adds a number card on the front.
export function sack({ color = '#b8322b', rope = C.gold, text = null, s = 1 } = {}) {
  const bag = new Bag(), g = new THREE.Group();
  bag.add(lathe([[0, 0], [0.3, 0.01], [0.43, 0.14], [0.47, 0.36], [0.42, 0.6], [0.26, 0.78], [0.15, 0.84], [0.17, 0.9], [0.25, 0.99], [0.22, 1.0], [0, 0.93]], 14), color);
  bag.add(torus(0.16, 0.035, 6, 14), rope, { r: [Math.PI / 2, 0, 0], p: [0, 0.85, 0] });
  bag.add(sph(0.06, 6, 5), rope, { p: [0.17, 0.82, 0.06] });
  g.add(bag.mesh());
  if (text != null) { const l = label(text, { h: 0.3, color: C.night, bg: C.cream, round: 1 }); l.position.set(0, 0.42, 0.475); l.rotation.x = -0.08; g.add(l); g.userData.label = l; }
  g.scale.setScalar(s);
  return g;
}
export function carrot(len = 0.35) {
  const bag = new Bag();
  bag.add(cone(len * 0.17, len, 8), C.orange, { r: [Math.PI, 0, 0], p: [0, len / 2, 0] });
  for (const a of [-0.4, 0, 0.4]) bag.add(cone(len * 0.07, len * 0.4, 5), '#3f9a4e', { r: [0, 0, a], p: [-Math.sin(a) * len * 0.15, len * 1.12, 0] });
  return bag.mesh();
}
export function bucket(r = 0.25, color = '#7f8aa3') {
  const bag = new Bag();
  bag.add(cyl(r, r * 0.78, r * 1.5, 14, true), color, { p: [0, r * 0.75, 0] });
  bag.add(cyl(r * 0.78, r * 0.78, 0.02, 14), color, { p: [0, 0.01, 0] });
  bag.add(torus(r, r * 0.06, 5, 16), '#aab4c8', { r: [Math.PI / 2, 0, 0], p: [0, r * 1.5, 0] });
  const m = bag.mesh(); m.material = mat('#ffffff', { vertexColors: true, side: THREE.DoubleSide });
  return m;
}
// A lamp post with a warm lantern, 2.6 m tall.
export function lamp(h = 2.6) {
  const g = new THREE.Group(), bag = new Bag();
  bag.add(cyl(0.05, 0.07, h, 8), C.iron, { p: [0, h / 2, 0] });
  bag.add(cyl(0.12, 0.14, 0.12, 8), C.iron, { p: [0, 0.06, 0] });
  bag.add(cone(0.24, 0.16, 4), C.iron, { r: [0, Math.PI / 4, 0], p: [0, h + 0.42, 0] });
  bag.add(sph(0.2, 8, 5), C.snow, { s: [1, 0.4, 1], p: [0, h + 0.5, 0] });
  g.add(bag.mesh());
  const l = new THREE.Mesh(T(box(0.26, 0.3, 0.26), { p: [0, h + 0.18, 0] }), mat(C.warmHot, { glow: true }));
  const gl = glow('#ffd89a', 1.5, 0.5); gl.position.set(0, h + 0.18, 0);
  g.add(l, gl, lightPool(2.6, 0.34));
  return g;
}
// A soft warm pool of light lying on the snow (under a lamp, in front of a lit window).
export function lightPool(r = 2.6, opacity = 0.34, hex = '#ffd89a') {
  glow(hex, 1, 1);                                   // (makes sure the shared round texture exists)
  const m = new THREE.Mesh(new THREE.CircleGeometry(r, 24).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: glowTex, color: hex, transparent: true, opacity, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }));
  m.position.y = 0.03; m.renderOrder = 1; m.raycast = () => {};
  return m;
}
// A string of coloured bulbs hanging between two points [x, y, z].
export function stringLights(a, b, n = 9, sag = 0.3, size = 0.07) {
  const bag = new Bag(), wire = new Bag(), cols = [C.red, C.gold, C.green, C.blue, C.pink], pts = [];
  for (let i = 0; i <= n; i++) {
    const k = i / n, x = a[0] + (b[0] - a[0]) * k, y = a[1] + (b[1] - a[1]) * k - Math.sin(k * Math.PI) * sag, z = a[2] + (b[2] - a[2]) * k;
    pts.push([x, y, z]);
    if (i > 0 && i < n) bag.add(sph(size, 6, 5), cols[i % cols.length], { p: [x, y - size * 0.8, z] });
  }
  wire.add(tube(pts, 0.012, n * 2, 4), C.coal);
  const g = new THREE.Group();
  g.add(wire.mesh({ cast: false }), bag.mesh({ glow: true }));
  return g;
}
export function snowman(s = 1) {
  const bag = new Bag();
  bag.add(sph(0.5, 16, 12), C.snow, { s: [1, 0.9, 1], p: [0, 0.42, 0] });
  bag.add(sph(0.36, 16, 12), C.snow, { p: [0, 1.05, 0] });
  bag.add(sph(0.26, 16, 12), C.snow, { p: [0, 1.56, 0] });
  bag.add(cone(0.05, 0.26, 7), C.orange, { r: [Math.PI / 2, 0, 0], p: [0, 1.56, 0.36] });
  for (const x of [-0.09, 0.09]) bag.add(sph(0.03, 6, 5), C.coal, { p: [x, 1.64, 0.235] });
  for (const y of [0.95, 1.1, 1.22]) bag.add(sph(0.03, 6, 5), C.coal, { p: [0, y, Math.sqrt(0.36 * 0.36 - (y - 1.05) * (y - 1.05)) + 0.005] });
  bag.add(torus(0.24, 0.07, 6, 16), C.red, { r: [Math.PI / 2, 0, 0], p: [0, 1.36, 0] });
  bag.add(box(0.12, 0.34, 0.05), C.red, { r: [0.1, 0, -0.15], p: [0.16, 1.2, 0.26] });
  bag.add(cyl(0.2, 0.2, 0.24, 12), C.coal, { p: [0, 1.88, 0] });
  bag.add(cyl(0.3, 0.3, 0.03, 12), C.coal, { p: [0, 1.77, 0] });
  for (const s2 of [-1, 1]) bag.add(cyl(0.02, 0.025, 0.6, 5), C.woodDark, { r: [0, 0, s2 * 1.1], p: [s2 * 0.58, 1.18, 0] });
  const m = bag.mesh(); m.scale.setScalar(s);
  return m;
}
export function fence(len = 4, posts = 4) {
  const bag = new Bag();
  for (let i = 0; i < posts; i++) {
    const x = -len / 2 + len * i / (posts - 1);
    bag.add(box(0.12, 0.9, 0.12), C.wood, { p: [x, 0.45, 0] });
    bag.add(sph(0.11, 6, 4), C.snow, { s: [1, 0.5, 1], p: [x, 0.92, 0] });
  }
  for (const y of [0.35, 0.7]) bag.add(box(len, 0.08, 0.06), C.woodLight, { p: [0, y, 0] });
  bag.add(box(len, 0.03, 0.08), C.snow, { p: [0, 0.755, 0] });
  return bag.mesh();
}

/* ---------------- The North Pole itself, the big tree ---------------- */

function stripeTexture(a = C.red, b = '#ffffff') {
  const c = document.createElement('canvas'); c.width = c.height = 128;
  const g = c.getContext('2d');
  g.fillStyle = b; g.fillRect(0, 0, 128, 128);
  g.fillStyle = a; g.beginPath();
  for (const o of [-128, 0, 128]) { g.moveTo(o, 128); g.lineTo(o + 64, 128); g.lineTo(o + 192, 0); g.lineTo(o + 128, 0); g.closePath(); }
  g.fill();
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
}
// The red and white striped pole with a golden ball, 3.4 m tall, and a signboard.
export function northPole({ h = 3.4, sign = 'North Pole' } = {}) {
  const g = new THREE.Group(), t = stripeTexture();
  t.repeat.set(2, h * 1.1);
  const pole = new THREE.Mesh(T(cyl(0.17, 0.17, h, 18), { p: [0, h / 2, 0] }), new THREE.MeshLambertMaterial({ map: t }));
  pole.castShadow = true;
  const bag = new Bag();
  bag.add(sph(0.3, 18, 12), C.gold, { p: [0, h + 0.24, 0] });
  bag.add(cyl(0.22, 0.24, 0.08, 16), C.goldDark, { p: [0, h + 0.02, 0] });
  bag.add(sph(0.75, 16, 8), C.snow, { s: [1, 0.3, 1], p: [0, 0.02, 0] });
  const ballGlow = glow(C.warm, 1.8, 0.5); ballGlow.position.set(0, h + 0.24, 0);
  g.add(pole, bag.mesh(), ballGlow);
  if (sign) {
    const board = new Bag();
    board.add(rbox(1.7, 0.5, 0.08, 0.05), C.woodLight, { p: [0, 0, 0] });
    board.add(box(1.72, 0.06, 0.1), C.snow, { p: [0, 0.27, 0] });
    const b = board.mesh(); b.position.set(0, h * 0.6, 0.2);
    const l = label(sign, { h: 0.3, color: C.woodDark }); l.position.set(0, h * 0.6, 0.25);
    g.add(b, l);
    g.userData.sign = l;
  }
  return g;
}
// A big Christmas tree with fairy lights, baubles and a star. userData.twinkle(t) makes the lights shimmer.
export function bigTree(h = 7) {
  const g = new THREE.Group(), bag = new Bag(), tiers = 5, R = rng(11);
  bag.add(cyl(h * 0.035, h * 0.05, h * 0.16, 8), C.trunk, { p: [0, h * 0.08, 0] });
  const pineC = new THREE.Color(C.pine), light = new THREE.Color(C.pineLight), spots = [];
  for (let i = 0; i < tiers; i++) {
    const k = i / (tiers - 1), r = h * (0.3 - k * 0.2), hh = h * (0.34 - k * 0.07), y = h * (0.1 + k * 0.58);
    bag.add(cone(r, hh, 10), '#' + pineC.clone().lerp(light, k * 0.7).getHexString(), { r: [0, i * 0.5, 0], p: [0, y + hh / 2, 0] });
    bag.add(cone(r * 0.5, hh * 0.45, 10), C.snow, { r: [0, i * 0.5, 0], p: [0, y + hh - hh * 0.225 + 0.04, 0] });
    const n = Math.round(9 - k * 5);
    for (let j = 0; j < n; j++) { const a = j / n * Math.PI * 2 + i * 0.7, q = 0.12 + R() * 0.5; spots.push([Math.sin(a) * r * (1 - q) * 1.02, y + hh * q, Math.cos(a) * r * (1 - q) * 1.02, R()]); }
  }
  const tree = bag.mesh({ flat: true });
  const lights = new Bag(), baubles = new Bag(), lc = [C.warmHot, C.red, C.gold, '#7fd0ff', C.pink];
  spots.forEach((s, i) => { if (i % 3 === 2) baubles.add(sph(h * 0.022, 8, 6), i % 2 ? C.red : C.gold, { p: [s[0], s[1], s[2]] }); else lights.add(sph(h * 0.014, 6, 5), lc[i % lc.length], { p: [s[0], s[1], s[2]] }); });
  const lm = lights.mesh({ glow: true });
  lm.material = new THREE.MeshBasicMaterial({ vertexColors: true });
  const star = new THREE.Mesh(T(starGeo(h * 0.07, h * 0.03, h * 0.02), { p: [0, h * 1.01, 0] }), mat(C.gold, { glow: true }));
  const sg = glow(C.warm, h * 0.5, 0.8); sg.position.set(0, h * 1.01, 0);
  const halo = glow(C.warm, h * 1.1, 0.16); halo.position.set(0, h * 0.5, 0);
  g.add(tree, lm, baubles.mesh(), star, sg, halo);
  g.userData.twinkle = t => { lm.material.color.setScalar(0.82 + Math.sin(t * 3.1) * 0.18); sg.material.opacity = 0.7 + Math.sin(t * 2.3) * 0.15; };
  return g;
}

/* ---------------- Buildings ---------------- */

// A window that glows: a frame with a lit pane, facing +z, centred on its own middle.
function windowParts(bag, glowBag, x, y, z, w = 0.9, h = 1.0) {
  glowBag.add(box(w, h, 0.02), C.warm, { p: [x, y, z + 0.02] });
  bag.add(box(w + 0.16, 0.08, 0.1), C.cream, { p: [x, y + h / 2 + 0.04, z + 0.04] });
  bag.add(box(w + 0.22, 0.1, 0.16), C.cream, { p: [x, y - h / 2 - 0.05, z + 0.06] });
  for (const s of [-1, 1]) bag.add(box(0.08, h, 0.1), C.cream, { p: [x + s * (w / 2 + 0.04), y, z + 0.04] });
  bag.add(box(0.05, h, 0.05), C.cream, { p: [x, y, z + 0.04] });
  bag.add(box(w, 0.05, 0.05), C.cream, { p: [x, y, z + 0.04] });
  bag.add(sph(0.12, 6, 4), C.snow, { s: [w * 4.6, 0.45, 1], p: [x, y - h / 2 + 0.02, z + 0.1] });
}
// A pitched roof with a thick layer of snow. The ridge runs front to back (along z), so the gable faces +z.
// w, d are the building's size; over is the overhang.
function roofParts(bag, w, d, y, rise, color = C.woodDark, over = 0.4) {
  // Two sloping boards with a thick, soft slab of snow on each, so the gable walls show underneath.
  const hw = w / 2 + over, len = d + over * 2, L = Math.hypot(hw, rise), a = Math.atan2(rise, hw);
  for (const s of [-1, 1]) {
    const cx = s * hw / 2, cy = y + rise / 2, nx = s * Math.sin(a), ny = Math.cos(a);
    bag.add(box(L + 0.1, 0.14, len), color, { r: [0, 0, -s * a], p: [cx, cy, 0] });
    bag.add(rbox(L + 0.28, 0.3, len + 0.2, 0.13, 3), C.snow, { r: [0, 0, -s * a], p: [cx + nx * 0.2, cy + ny * 0.2, 0] });
  }
  bag.add(T(caps(0.2, len, 8), { r: [Math.PI / 2, 0, 0], p: [0, y + rise + 0.28, 0] }), C.snow);
}
// The elves' workshop: a red timber cabin whose gable end faces +z. opts: { w, d, h, color, sign, door }.
// userData.door is the spot in front of the door, userData.chimney the top of the chimney (for smoke()).
export function cabin({ w = 6.4, d = 5.5, h = 2.7, color = C.plank, sign = null, door = C.greenDark } = {}) {
  const g = new THREE.Group(), bag = new Bag(), lit = new Bag(), over = 0.4, rise = w * 0.42, y0 = h + 0.3, f = d / 2;
  bag.add(box(w + 0.2, 0.3, d + 0.2), C.stone, { p: [0, 0.15, 0] });
  bag.add(box(w, h, d), color, { p: [0, h / 2 + 0.3, 0] });
  for (let y = 0.75; y < h + 0.2; y += 0.42) bag.add(box(w + 0.02, 0.03, 0.02), C.redDark, { p: [0, y, f + 0.005] });
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) bag.add(box(0.22, h, 0.22), C.cream, { p: [sx * (w / 2), h / 2 + 0.3, sz * f] });
  // Gable ends (front and back), then the roof.
  const gr = rise * (w / 2) / (w / 2 + over);
  for (const sz of [-1, 1]) bag.add(extrude([[-w / 2, 0], [w / 2, 0], [0, gr]], 0.14), color, { p: [0, y0, sz * (f - 0.07)] });
  bag.add(box(w + 0.1, 0.12, 0.2), C.cream, { p: [0, y0, f + 0.02] });
  roofParts(bag, w, d, y0, rise, C.woodDark, over);
  // Door with a wreath.
  bag.add(rbox(1.1, 1.9, 0.12, 0.06), door, { p: [0, 1.25, f + 0.03] });
  bag.add(box(1.34, 0.12, 0.16), C.cream, { p: [0, 2.26, f + 0.05] });
  for (const s of [-1, 1]) bag.add(box(0.12, 1.96, 0.16), C.cream, { p: [s * 0.61, 1.28, f + 0.05] });
  bag.add(sph(0.06, 8, 6), C.gold, { p: [0.38, 1.2, f + 0.12] });
  bag.add(torus(0.26, 0.085, 7, 16), C.green, { p: [0, 1.6, f + 0.13] });
  bag.add(sph(0.07, 6, 5), C.red, { s: [1.5, 1, 1], p: [0, 1.36, f + 0.2] });
  bag.add(box(1.5, 0.14, 0.7), C.stone, { p: [0, 0.2, f + 0.4] });
  bag.add(sph(0.5, 10, 5), C.snow, { s: [1.6, 0.16, 0.8], p: [0, 0.3, f + 0.4] });
  // Windows either side of the door, and a round one in the gable.
  const wx = w * 0.31;
  for (const s of [-1, 1]) windowParts(bag, lit, s * wx, 1.7, f);
  const ay = y0 + gr * 0.4;
  lit.add(cyl(0.34, 0.34, 0.02, 20), C.warm, { r: [Math.PI / 2, 0, 0], p: [0, ay, f + 0.02] });
  bag.add(torus(0.36, 0.06, 6, 20), C.cream, { p: [0, ay, f + 0.04] });
  bag.add(box(0.05, 0.68, 0.05), C.cream, { p: [0, ay, f + 0.04] });
  bag.add(box(0.68, 0.05, 0.05), C.cream, { p: [0, ay, f + 0.04] });
  // Chimney, on the +x slope near the back.
  const cx = w * 0.24, cz = -d * 0.2, cy = y0 + rise * (1 - cx / (w / 2 + over));
  bag.add(box(0.62, 1.7, 0.62), C.brick, { p: [cx, cy + 0.35, cz] });
  bag.add(box(0.76, 0.12, 0.76), C.stone, { p: [cx, cy + 1.22, cz] });
  bag.add(sph(0.42, 10, 6), C.snow, { s: [1, 0.35, 1], p: [cx, cy + 1.3, cz] });
  g.add(bag.mesh(), lit.mesh({ glow: true }));
  for (const s of [-1, 1]) { const gl = glow('#ffd89a', 2.1, 0.36); gl.position.set(s * wx, 1.65, f + 0.4); g.add(gl); }
  const pool = lightPool(3.2, 0.26); pool.position.set(0, 0.03, f + 1.6); pool.scale.set(1.5, 1, 0.8); g.add(pool);
  const ag = glow(C.warm, 1.8, 0.45); ag.position.set(0, ay, f + 0.3); g.add(ag);
  // Fairy lights up both edges of the gable.
  const hw = w / 2 + over, lz = f + over + 0.1;
  g.add(stringLights([-hw, y0 + 0.02, lz], [0, y0 + rise + 0.05, lz], 11, 0.12), stringLights([0, y0 + rise + 0.05, lz], [hw, y0 + 0.02, lz], 11, 0.12));
  if (sign) {
    const board = new Bag(); board.add(rbox(1, 0.6, 0.08, 0.06), C.cream, {}); board.add(box(1, 0.05, 0.1), C.snow, { p: [0, 0.32, 0] });
    const l = label(sign, { h: 0.4, color: C.redDark });
    const b = board.mesh(); b.scale.x = l.scale.x + 0.4; b.position.set(0, 2.76, f + 0.14); l.position.set(0, 2.76, f + 0.2);
    g.add(b, l);
  }
  g.userData.door = new THREE.Vector3(0, 0, f + 0.7);
  g.userData.chimney = new THREE.Vector3(cx, cy + 1.45, cz);
  return g;
}
// The reindeer stable: an open-fronted timber shed with hay. userData.stalls are places for reindeer to stand.
export function stable({ w = 8, d = 3.6, h = 2.6 } = {}) {
  const g = new THREE.Group(), bag = new Bag();
  bag.add(box(w, h, 0.16), C.wood, { p: [0, h / 2, -d / 2] });
  for (const s of [-1, 1]) bag.add(box(0.16, h, d), C.wood, { p: [s * w / 2, h / 2, 0] });
  for (let y = 0.5; y < h; y += 0.5) bag.add(box(w - 0.1, 0.03, 0.02), C.woodDark, { p: [0, y, -d / 2 + 0.09] });
  const stalls = [];
  for (let i = 0; i <= 3; i++) {
    const x = -w / 2 + w * i / 3;
    bag.add(box(0.22, h + 0.5, 0.22), C.woodDark, { p: [x, (h + 0.5) / 2, d / 2] });
    if (i > 0 && i < 3) bag.add(box(0.1, 1.1, d * 0.75), C.woodLight, { p: [x, 0.55, -d * 0.1] });
    if (i < 3) stalls.push(new THREE.Vector3(x + w / 6, 0, 0));
  }
  bag.add(box(w + 0.3, 0.2, 0.26), C.woodDark, { p: [0, h + 0.5, d / 2] });
  // A lean-to roof that slopes to the back, with snow.
  const roof = [[-d / 2 - 0.5, h - 0.15], [d / 2 + 0.6, h + 0.6], [d / 2 + 0.6, h + 0.75], [-d / 2 - 0.5, h]];
  bag.add(T(extrude(roof.map(([z, y]) => [-z, y]), w + 0.8), { r: [0, Math.PI / 2, 0] }), C.woodDark);
  const snow = [[-d / 2 - 0.58, h - 0.02], [d / 2 + 0.68, h + 0.74], [d / 2 + 0.66, h + 1.02], [-d / 2 - 0.5, h + 0.3]];
  bag.add(T(extrude(snow.map(([z, y]) => [-z, y]), w + 0.95, 0.05), { r: [0, Math.PI / 2, 0] }), C.snow);
  // Hay and a trough.
  bag.add(rbox(1.1, 0.6, 0.7, 0.1), C.hay, { p: [-w / 2 + 0.9, 0.3, -d / 2 + 0.6] });
  bag.add(rbox(1.1, 0.6, 0.7, 0.1), C.hay, { r: [0, 0.3, 0], p: [-w / 2 + 1.1, 0.9, -d / 2 + 0.65] });
  bag.add(rbox(1.6, 0.35, 0.5, 0.06), C.woodLight, { p: [w / 2 - 1.3, 0.5, -d / 2 + 0.5] });
  bag.add(box(1.4, 0.06, 0.34), C.hay, { p: [w / 2 - 1.3, 0.68, -d / 2 + 0.5] });
  for (const s of [-1, 1]) bag.add(box(0.1, 0.4, 0.4), C.woodDark, { p: [w / 2 - 1.3 + s * 0.6, 0.2, -d / 2 + 0.5] });
  g.add(bag.mesh());
  const lan = new THREE.Mesh(T(box(0.22, 0.28, 0.22), { p: [0, h + 0.12, d / 2 + 0.18] }), mat(C.warmHot, { glow: true }));
  const gl = glow('#ffd89a', 1.9, 0.45); gl.position.set(0, h + 0.12, d / 2 + 0.3);
  g.add(lan, gl);
  g.userData.stalls = stalls;
  return g;
}

/* ---------------- The igloo ---------------- */

// The edges of the igloo's rings, as angles up from the ground (radians). Ring i lies between edge i and i + 1;
// the cap closes the top.
export const IGLOO_EDGES = [0, 0.37, 0.72, 1.02, 1.27];
// One curved snow block of an igloo of radius R: ring `ring` (0 at the ground), block k of n.
// Returns a mesh whose position is the block's own centre (in igloo space), so it can fly in and turn about itself.
export function iglooBlock(R, ring, k, n, { t = 0.42, gap = 0.06, tint = 0 } = {}) {
  const e0 = IGLOO_EDGES[ring], e1 = IGLOO_EDGES[ring + 1], da = Math.PI * 2 / n, a0 = k * da + (ring % 2) * da / 2;
  const g = new THREE.BoxGeometry(1, 1, 1, 6, 2, 1), p = g.attributes.position, mid = new THREE.Vector3();
  const ga = gap / (R * Math.cos((e0 + e1) / 2)), ge = gap / R;
  for (let i = 0; i < p.count; i++) {
    const u = p.getX(i) + 0.5, v = p.getY(i) + 0.5, w = p.getZ(i);
    const az = a0 + ga / 2 + u * (da - ga), el = e0 + ge / 2 + v * (e1 - e0 - ge), r = R + w * t;
    p.setXYZ(i, Math.sin(az) * Math.cos(el) * r, Math.sin(el) * r, Math.cos(az) * Math.cos(el) * r);
  }
  const azm = a0 + da / 2, elm = (e0 + e1) / 2;
  mid.set(Math.sin(azm) * Math.cos(elm) * R, Math.sin(elm) * R, Math.cos(azm) * Math.cos(elm) * R);
  g.translate(-mid.x, -mid.y, -mid.z);
  g.computeVertexNormals();
  const shades = ['#f6faff', '#e7f1fd', '#dcebfb', '#eef5ff'];
  const m = new THREE.Mesh(g, mat(shades[(k + ring * 2 + tint) % shades.length]));
  m.castShadow = true; m.receiveShadow = true;
  m.position.copy(mid);
  m.userData.home = mid.clone(); m.userData.azimuth = azm;
  return m;
}
// The round block that closes the top.
export function iglooCap(R, { t = 0.42 } = {}) {
  const e = IGLOO_EDGES[IGLOO_EDGES.length - 1] + 0.02;
  const g = new THREE.SphereGeometry(R + t / 2, 16, 5, 0, Math.PI * 2, 0, Math.PI / 2 - e);
  const y = Math.sin(e) * R;
  g.translate(0, -y, 0);
  const m = new THREE.Mesh(g, mat('#f2f8ff'));
  m.castShadow = true; m.position.set(0, y, 0); m.userData.home = m.position.clone();
  return m;
}
// The entrance: a short snow tunnel that pokes out at +z, with a warm glow inside.
export function iglooPorch(R) {
  const g = new THREE.Group(), bag = new Bag(), r = 0.78, len = 1.15;
  const arch = new THREE.CylinderGeometry(r, r, len, 14, 1, true, -Math.PI / 2, Math.PI);
  bag.add(arch, '#eef5ff', { r: [-Math.PI / 2, 0, 0], p: [0, 0, R + len / 2 - 0.25] });
  const inner = new THREE.CylinderGeometry(r - 0.2, r - 0.2, len, 14, 1, true, -Math.PI / 2, Math.PI);
  bag.add(inner, '#bcd3ee', { r: [-Math.PI / 2, 0, 0], p: [0, 0, R + len / 2 - 0.25] });
  bag.add(new THREE.RingGeometry(r - 0.2, r, 14, 1, 0, Math.PI), '#f6faff', { p: [0, 0, R + len - 0.25] });
  const m = bag.mesh(); m.material = mat('#ffffff', { vertexColors: true, side: THREE.DoubleSide });
  const dark = new THREE.Mesh(T(new THREE.CircleGeometry(r - 0.2, 14, 0, Math.PI), { p: [0, 0, R + 0.05] }), mat('#ffb85c', { glow: true }));
  const gl = glow('#ffb85c', 2.6, 0.65); gl.position.set(0, 0.35, R + len - 0.1);
  g.add(m, dark, gl);
  return g;
}
// A whole finished igloo (for scenery). counts: blocks in each ring.
export function igloo(R = 2.2, counts = [12, 10, 8, 6]) {
  const g = new THREE.Group();
  counts.forEach((n, ring) => { for (let k = 0; k < n; k++) g.add(iglooBlock(R, ring, k, n)); });
  g.add(iglooCap(R), iglooPorch(R));
  return g;
}

/* ---------------- The sleigh ---------------- */

// Father Christmas's sleigh. It points along +x (the curled front), is 4 m long and 1.4 m wide, runners on y = 0.
// userData: seat (where the driver sits), seats (two more beside and behind), cargo (the middle of the floor at
// the back, y is the floor), hitch (front, for the reins).
export function sleigh({ color = C.red, trim = C.gold } = {}) {
  const g = new THREE.Group(), bag = new Bag(), W = 0.66, dark = '#8f211d', deep = '#1c5a3c';
  const side = new THREE.Shape();
  side.moveTo(-1.55, 0.42); side.lineTo(1.15, 0.42);
  side.quadraticCurveTo(1.9, 0.5, 1.98, 1.25); side.quadraticCurveTo(2.0, 1.78, 1.6, 1.72);
  side.quadraticCurveTo(1.42, 1.66, 1.5, 1.5); side.quadraticCurveTo(1.62, 1.2, 1.1, 1.0);
  side.lineTo(0.1, 0.94); side.quadraticCurveTo(-0.9, 1.0, -1.45, 1.72);
  side.lineTo(-1.74, 1.8); side.quadraticCurveTo(-1.8, 1.2, -1.55, 0.42);
  for (const s of [-1, 1]) {
    const e = new THREE.ExtrudeGeometry(side, { depth: 0.07, bevelEnabled: true, bevelSize: 0.025, bevelThickness: 0.025, bevelSegments: 3, curveSegments: 14 });
    bag.add(e, color, { p: [0, 0, s * W - 0.035] });
  }
  // Floor, dashboard and back board, a shade darker inside.
  bag.add(box(2.9, 0.08, W * 2), dark, { p: [-0.2, 0.46, 0] });
  bag.add(box(0.08, 0.86, W * 2), color, { r: [0, 0, -0.38], p: [1.42, 0.82, 0] });
  bag.add(box(0.08, 1.38, W * 2), color, { r: [0, 0, 0.16], p: [-1.6, 1.1, 0] });
  bag.add(box(0.03, 1.2, W * 2 - 0.1), dark, { r: [0, 0, 0.16], p: [-1.55, 1.08, 0] });
  // The bench: a deep green padded seat and a buttoned back with a rolled top.
  bag.add(box(0.5, 0.36, W * 2 - 0.14), dark, { p: [0.4, 0.66, 0] });
  bag.add(rbox(0.66, 0.2, W * 2 - 0.1, 0.09, 3), deep, { p: [0.4, 0.9, 0] });
  bag.add(rbox(0.2, 0.7, W * 2 - 0.1, 0.09, 3), deep, { r: [0, 0, 0.14], p: [0.0, 1.22, 0] });
  bag.add(T(caps(0.1, W * 2 - 0.34, 8), { r: [Math.PI / 2, 0, 0], p: [-0.05, 1.58, 0] }), deep);
  for (const z of [-0.36, -0.12, 0.12, 0.36]) for (const y of [1.12, 1.36]) bag.add(sph(0.028, 6, 5), trim, { p: [0.12 - (y - 1.12) * 0.14, y, z] });
  // Gold: piping along the top of each side, scrollwork on the panels, a line along the sill, three bells in front.
  const top = [[1.5, 1.5, 0], [1.6, 1.72, 0], [1.9, 1.68, 0], [1.98, 1.25, 0], [1.75, 0.7, 0]];
  const rail = [[1.1, 1.02, 0], [0.1, 0.96, 0], [-0.7, 1.08, 0], [-1.45, 1.74, 0], [-1.74, 1.82, 0]];
  const scroll = (cx, cy, r0, turns, dir, z) => { const pts = []; for (let i = 0; i <= 26; i++) { const t = i / 26, a2 = dir * t * turns * Math.PI * 2 + Math.PI * 0.2, r = r0 * (1 - t * 0.82); pts.push([cx + Math.cos(a2) * r, cy + Math.sin(a2) * r, z]); } return pts; };
  for (const s of [-1, 1]) {
    const zo = s * (W + 0.045);
    bag.add(tube(top.map(([x, y]) => [x, y, s * (W + 0.02)]), 0.038, 16, 6), trim);
    bag.add(tube(rail.map(([x, y]) => [x, y, s * (W + 0.02)]), 0.038, 16, 6), trim);
    bag.add(tube(scroll(-0.95, 0.98, 0.3, 1.5, s, zo), 0.022, 40, 5), trim);
    bag.add(tube(scroll(1.25, 0.82, 0.2, 1.3, -s, zo), 0.02, 36, 5), trim);
    bag.add(tube([[-0.62, 0.86, zo], [-0.2, 0.7, zo], [0.4, 0.66, zo], [0.95, 0.72, zo]], 0.02, 14, 5), trim);
    bag.add(tube([[-1.5, 0.5, zo], [0, 0.48, zo], [1.2, 0.5, zo]], 0.022, 10, 5), trim);
    // Runners that curl right round at the front, on three struts.
    const rz = s * 0.56;
    bag.add(tube([[-1.95, 0.2, rz], [-1.72, 0.06, rz], [0, 0.04, rz], [1.3, 0.05, rz], [1.98, 0.24, rz], [2.34, 0.68, rz], [2.3, 1.12, rz], [2.02, 1.3, rz], [1.8, 1.14, rz], [1.9, 0.96, rz]], 0.05, 40, 7), trim);
    for (const x of [-1.15, 0, 1.05]) bag.add(cyl(0.035, 0.035, 0.4, 6), C.goldDark, { p: [x, 0.24, rz] });
    bag.add(sph(0.075, 8, 6), trim, { p: [1.6, 1.72, s * (W + 0.02)] });
  }
  for (const z of [-0.36, 0, 0.36]) { bag.add(sph(0.07, 8, 6), trim, { p: [1.6, 1.0, z] }); bag.add(sph(0.022, 5, 4), C.goldDark, { p: [1.64, 0.94, z] }); }
  // A lantern on a little hook at the front.
  bag.add(tube([[1.84, 1.66, 0], [2.02, 1.74, 0], [2.14, 1.62, 0], [2.14, 1.5, 0]], 0.016, 10, 5), C.iron);
  bag.add(cone(0.1, 0.07, 6), C.iron, { p: [2.14, 1.47, 0] });
  bag.add(cyl(0.085, 0.085, 0.03, 6), C.iron, { p: [2.14, 1.22, 0] });
  for (let i = 0; i < 4; i++) { const a2 = i * Math.PI / 2 + Math.PI / 4; bag.add(cyl(0.008, 0.008, 0.22, 4), C.iron, { p: [2.14 + Math.cos(a2) * 0.075, 1.33, Math.sin(a2) * 0.075] }); }
  g.add(bag.mesh());
  const lan = new THREE.Mesh(T(cyl(0.06, 0.06, 0.18, 8), { p: [2.14, 1.33, 0] }), mat(C.warmHot, { glow: true }));
  const gl = glow('#ffd89a', 0.7, 0.5); gl.position.set(2.14, 1.33, 0);
  g.add(lan, gl);
  g.userData.seat = new THREE.Vector3(0.42, 1.0, 0);
  g.userData.seats = [new THREE.Vector3(0.42, 1.0, 0.3), new THREE.Vector3(0.42, 1.0, -0.3), new THREE.Vector3(-0.55, 0.5, 0)];
  g.userData.cargo = new THREE.Vector3(-0.8, 0.5, 0);
  g.userData.hitch = new THREE.Vector3(2.25, 0.7, 0);
  return g;
}

/* ---------------- Effects ---------------- */

// Chimney smoke: soft puffs that rise and fade. scope is a Scope or a game ctx (anything with every()).
export function smoke(scope, parent, at, { n = 5, size = 0.35, color = '#eef3ff' } = {}) {
  const g = new THREE.Group(), puffs = [];
  for (let i = 0; i < n; i++) {
    const m = new THREE.Mesh(sph(size, 8, 6), new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.6, depthWrite: false }));
    m.userData.k = i / n; g.add(m); puffs.push(m);
  }
  g.position.copy(at); parent.add(g);
  scope.every((dt, t) => {
    for (const m of puffs) {
      const k = (m.userData.k + t * 0.16) % 1;
      m.position.set(Math.sin(k * 5 + m.userData.k * 9) * 0.3 * k + k * 0.6, k * 2.6, 0);
      m.scale.setScalar(0.5 + k * 1.3); m.material.opacity = 0.55 * (1 - k) * Math.min(1, k * 6);
    }
  });
  return g;
}
// A burst of little coloured pieces from a point (for happy moments). Removes itself.
export function burst(scope, parent, at, { n = 26, colors = [C.gold, C.red, C.green, '#ffffff', C.pink], speed = 4, size = 0.09, life = 1.3, star = false } = {}) {
  const geo = star ? starGeo(size, size * 0.45, size * 0.3) : box(size, size, size * 0.3);
  const bits = [];
  for (let i = 0; i < n; i++) {
    const m = new THREE.Mesh(geo, mat(colors[i % colors.length], { glow: true }));
    const a = Math.random() * Math.PI * 2, e = 0.3 + Math.random() * 1.1;
    m.position.copy(at);
    m.userData.v = new THREE.Vector3(Math.cos(a) * Math.cos(e), Math.sin(e), Math.sin(a) * Math.cos(e)).multiplyScalar(speed * (0.5 + Math.random() * 0.7));
    m.userData.w = new THREE.Vector3(Math.random() * 8, Math.random() * 8, Math.random() * 8);
    parent.add(m); bits.push(m);
  }
  let age = 0;
  const off = scope.every(dt => {
    age += dt;
    for (const m of bits) {
      m.userData.v.y -= 7 * dt; m.position.addScaledVector(m.userData.v, dt);
      m.rotation.x += m.userData.w.x * dt; m.rotation.y += m.userData.w.y * dt;
      m.scale.setScalar(Math.max(0.001, 1 - age / life));
    }
    if (age >= life) { off(); for (const m of bits) parent.remove(m); geo.dispose(); }
  });
}
// Snow kicked up: white puffs from a point.
export function puff(scope, parent, at, { n = 8, size = 0.18, color = '#ffffff', life = 0.6, spread = 1.4 } = {}) {
  const bits = [];
  for (let i = 0; i < n; i++) {
    const m = new THREE.Mesh(sph(size, 6, 5), new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.85, depthWrite: false }));
    const a = Math.random() * Math.PI * 2;
    m.position.copy(at);
    m.userData.v = new THREE.Vector3(Math.cos(a) * spread, 0.6 + Math.random() * 1.2, Math.sin(a) * spread).multiplyScalar(0.5 + Math.random() * 0.6);
    parent.add(m); bits.push(m);
  }
  let age = 0;
  const off = scope.every(dt => {
    age += dt;
    for (const m of bits) { m.userData.v.y -= 3 * dt; m.position.addScaledVector(m.userData.v, dt); m.material.opacity = 0.85 * Math.max(0, 1 - age / life); m.scale.setScalar(1 + age * 1.5); }
    if (age >= life) { off(); for (const m of bits) { parent.remove(m); m.geometry.dispose(); m.material.dispose(); } }
  });
}
