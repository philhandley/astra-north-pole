// Reindeer poo patrol: the comedy game. Dasher, Comet and Blitzen keep doing poos in the stable yard; Finn taps each
// one and Daddy (with a peg on his nose) trudges over with his shovel and flings it into the wheelbarrow. Every poo
// is chalked on the Poo Chart as a tally mark (four upright, the fifth across as a gate).
// Maths: statistics. Making a tally chart, reading it (how many, most, fewest, how many more, altogether) and
// pictograms (one picture for one poo at level 2, one picture for two poos at level 3, with a key).
// Zeb's turn, half-way through the patrol: pick the biggest poo, then the smallest.
// Test switches: ?play=poo&level=2&auto (or auto=wrong) &fast=4 &seed=3
//   &debugquiz   skip the patrol: the chart is filled at once and the questions start
//   &debugend    skip to the finale (the compost heap)
import * as THREE from 'three';
import { nearChoices } from '../core/flow.js';

export const meta = {
  id: 'poo',
  title: 'Reindeer poo patrol',
  blurb: 'The reindeer have been busy. Spot the poos, send Daddy with his shovel, and keep the tally.',
  patch: 'Pooper Scooper',
  favs: ['Spotting the poos', 'Daddy and his shovel', 'Reading the tally chart'],
  talk: 'Why is a tally chart quicker than writing every number?',
};

const NAMES = ['Dasher', 'Comet', 'Blitzen'];
const COATS = ['#8f5e40', '#b07a4e', '#6a4330'];          // Comet a little paler, Blitzen a little darker
const SCARF = ['#e0483c', '#f3c24f', '#4a86e0'];          // each reindeer's colour on its board and in the chart
const RANGE = { 1: [2, 6], 2: [3, 9], 3: [4, 11] };
const GRUMBLES = ['Pooh-ee!', 'Not again!', 'Who did that one?', 'My poor nose!', 'Another one?', "That's a whopper!"];

/* ---------------- Words ---------------- */

const T = {
  intro: 'The reindeer have been busy! Daddy has his shovel, his barrow and a peg on his nose.',
  chart: 'We keep count on the Poo Chart. Every poo gets one mark.',
  tapEach: 'Tap each poo to send Daddy!',
  gate: 'The fifth mark goes across. That makes a gate of 5.',
  sigh: 'What a smelly job!',
  three: 'Three more poos, all in a row!',
  zebBig: 'Zeb, which poo is the biggest?',
  notBig: 'That one is small. Find the BIGGEST one!',
  zebSmall: 'Now, which is the smallest?',
  notSmall: 'That one is big. Find the SMALLEST one!',
  tiny: 'Teeny tiny!',
  allDone: 'All done!',
  read: "Let's read the Poo Chart.",
  most: 'Who did the most poos?', fewest: 'Who did the fewest poos?',
  longest: 'Look for the longest row.', shortest: 'Look for the shortest row.',
  whichLong: 'Which row is the longest?', whichShort: 'Which row is the shortest?',
  picto1: 'Now the chart is a pictogram. One picture means one poo.',
  picto2: 'Now one picture means 2 poos. Half a picture means 1 poo.',
  twos: 'Each picture is 2 poos. Count in twos.',
  total: 'How many poos altogether?',
  addRows: 'Count all the rows together.', addTwos: 'Count all the pictures in twos.',
  clean: 'All clean!',
  fact1: 'Both boy and girl reindeer grow antlers. No other kind of deer does that.',
  fact2: 'Poo is good for the soil. Gardeners call it manure, and it helps plants grow.',
};
const howMany = n => `How many poos did ${n} do?`;
const didV = (n, v) => `${n} did ${v}.`;
const recount = n => `Count ${n}'s marks again. A gate is 5.`;
const recountPics = n => `Count ${n}'s pictures again.`;
const lookRow = n => `Look at ${n}'s row.`;
const didMost = n => `${n} did the most.`, didFewest = n => `${n} did the fewest.`;
const howMore = (a, b) => `How many more did ${a} do than ${b}?`;
const matchUp = a => `Match up the marks. Count ${a}'s extra ones.`;
const matchPics = a => `Match up the pictures. Count ${a}'s extra ones.`;
const didMore = (a, d) => `${a} did ${d} more.`;
const makes = t => `That makes ${t}.`;

// Every sentence this game can say, for recording the voice.
export function lines() {
  const out = new Set([...Object.values(T), ...GRUMBLES, "Zeb, which poo is the smallest?"]);
  for (const n of NAMES) {
    out.add(howMany(n)); out.add(recount(n)); out.add(recountPics(n)); out.add(lookRow(n)); out.add(didMost(n)); out.add(didFewest(n));
    out.add(matchUp(n)); out.add(matchPics(n));
    for (let v = 1; v <= 11; v++) { out.add(didV(n, v)); out.add(didMore(n, v)); }
    for (const m of NAMES) if (m !== n) out.add(howMore(n, m));
  }
  for (let t = 3; t <= 40; t++) out.add(makes(t));
  return [...out];
}

/* ---------------- Little pictures for the chart and the answer buttons ---------------- */

const deerFace = i => `<svg viewBox="0 0 64 64" aria-hidden="true">
  <path d="M22 22C14 20 10 12 12 5m6 12c-4-2-6-6-5-10M42 22c8-2 12-10 10-17m-6 12c4-2 6-6 5-10" fill="none" stroke="#d8c194" stroke-width="4.5" stroke-linecap="round"/>
  <path d="M14 30l-10-5 7 11zM50 30l10-5-7 11z" fill="${COATS[i]}"/><ellipse cx="32" cy="35" rx="16" ry="18" fill="${COATS[i]}"/>
  <ellipse cx="32" cy="45" rx="10" ry="9" fill="#f1e2c8"/><path d="M17 52q15 9 30 0l1 6q-16 9-32 0z" fill="${SCARF[i]}"/>
  <circle cx="25" cy="33" r="2.8" fill="#231814"/><circle cx="39" cy="33" r="2.8" fill="#231814"/><circle cx="26" cy="32" r="0.9" fill="#fff"/><circle cx="40" cy="32" r="0.9" fill="#fff"/>
  <ellipse cx="32" cy="42" rx="5" ry="3.6" fill="#3a2a26"/></svg>`;
// A cartoon poo in a 30 x 30 box (for the pictogram and the title).
const POO_SVG = `<ellipse cx="15" cy="25" rx="13.5" ry="5.2" fill="#6b3d1f"/><ellipse cx="15" cy="18.5" rx="10.2" ry="4.8" fill="#7d4a27"/>
  <ellipse cx="15.5" cy="12.5" rx="6.8" ry="4" fill="#8c5630"/><path d="M15 9.5q4-4 0-8" stroke="#8c5630" stroke-width="3.2" fill="none" stroke-linecap="round"/>
  <ellipse cx="10" cy="23.5" rx="3" ry="1.2" fill="#b07a4e"/><ellipse cx="11.5" cy="17" rx="2.4" ry="1.1" fill="#b07a4e"/><ellipse cx="13" cy="11.5" rx="1.6" ry="0.9" fill="#b07a4e"/>`;
const pooIcon = (w = '1.4em') => `<svg viewBox="-2 -2 34 34" style="width:${w};height:${w}" aria-hidden="true">${POO_SVG}</svg>`;

const CSS = `
.pc { font-size: 1rem; color: #f4f1e6; user-select: none; -webkit-user-select: none; transform-origin: top right; }
.pc.pc-pic-mode { font-size: 0.8rem; }
.pc-board { background: radial-gradient(130% 150% at 25% 15%, #3d5e52 0%, #29473d 55%, #1d3530 100%); border: 0.45em solid #9a6a42;
  border-radius: 0.9em; box-shadow: inset 0 0 1.4em rgba(0,0,0,0.5), inset 0 0 0 0.12em #c79868, 0 0.5em 1.4em rgba(8,18,50,0.45); padding: 0.35em 0.7em 0.55em; }
.pc-ttl { display: flex; align-items: center; justify-content: center; gap: 0.35em; font-family: 'Instrument Serif', Georgia, serif; font-style: italic;
  font-size: 1.35em; line-height: 1.1; color: #fff4d2; text-shadow: 0 0 0.35em rgba(255,255,255,0.25); margin-bottom: 0.1em; }
.pc-row { display: flex; align-items: center; gap: 0.45em; padding: 0.1em 0.45em 0.1em 0.2em; border-radius: 0.7em; transition: background 0.25s, box-shadow 0.25s; }
.pc-row + .pc-row { border-top: 0.08em dashed rgba(244,241,230,0.22); }
.pc-row.lit { background: rgba(255,214,90,0.16); box-shadow: inset 0 0 0 0.14em rgba(255,214,90,0.8); }
.pc-row.flash { animation: pcflash 0.7s; }
.pc-face { width: 3em; height: 3em; flex: none; border-radius: 50%; background: rgba(255,255,255,0.12); }
.pc-face svg { width: 100%; height: 100%; display: block; }
.pc-name { width: 4.4em; flex: none; font-weight: 600; font-size: 1.1em; letter-spacing: 0.01em; }
.pc-marks { flex: none; display: block; overflow: visible; }
.pc-marks path { stroke: #f6f3e8; stroke-width: 6.4; stroke-linecap: round; fill: none; transition: stroke 0.2s, opacity 0.2s; }
.pc-marks path.new { stroke-dasharray: 1; stroke-dashoffset: 1; animation: pcdraw 0.32s ease-out forwards; }
.pc-marks path.hot { stroke: #ffd54a; stroke-width: 8; }
.pc-marks .dim { opacity: 0.22; }
.pc-pic { transform-box: fill-box; transform-origin: 50% 80%; transition: transform 0.2s, opacity 0.2s; }
.pc-pic.pop { animation: pcpop 0.45s cubic-bezier(0.2, 1.5, 0.4, 1) backwards; }
.pc-pic.hot { transform: scale(1.22); }
.pc-pic.hot .ring { opacity: 1; }
.pc-pic .ring { opacity: 0; fill: none; stroke: #ffd54a; stroke-width: 2.4; transition: opacity 0.2s; }
.pc-lbl { fill: #ffd54a; font: 700 17px Lexend, system-ui, sans-serif; text-anchor: middle; animation: pcpop 0.3s backwards; }
.pc-num { min-width: 1.4em; font-weight: 700; font-size: 1.45em; color: #ffd54a; opacity: 0; transform: scale(0.3); transition: opacity 0.3s, transform 0.4s cubic-bezier(0.2, 1.6, 0.4, 1); }
.pc-num.show { opacity: 1; transform: none; }
.pc-key { display: flex; justify-content: center; gap: 1.1em; margin-top: 0.3em; padding-top: 0.25em; border-top: 0.08em solid rgba(244,241,230,0.35); font-weight: 600; font-size: 0.95em; }
.pc-key span { display: inline-flex; align-items: center; gap: 0.3em; }
.pq { display: flex; flex-direction: column; align-items: center; gap: 0.1rem; font-size: 1.45rem; font-weight: 700; }
.pq svg { width: 3.2rem; height: 3.2rem; }
@keyframes pcdraw { to { stroke-dashoffset: 0; } }
@keyframes pcpop { from { opacity: 0; transform: scale(0.2); } }
@keyframes pcflash { 0% { background: rgba(255,214,90,0.45); } 100% { background: transparent; } }
`;

/* ---------------- The Poo Chart (a chalkboard drawn in the DOM) ---------------- */

const SVGNS = 'http://www.w3.org/2000/svg';
const svgEl = (tag, attrs = {}) => { const e = document.createElementNS(SVGNS, tag); for (const k in attrs) e.setAttribute(k, attrs[k]); return e; };
const H = 62, GX = 64, SX = 13, X0 = 12, PX = 44;     // viewBox height; tally group width, stroke spacing, first x; picture spacing

class Chart {
  constructor(counts) {
    this.counts = counts; this.mode = 'tally'; this.n = [0, 0, 0];
    this.el = document.createElement('div'); this.el.className = 'pc';
    const st = document.createElement('style'); st.textContent = CSS;
    this.board = document.createElement('div'); this.board.className = 'pc-board';
    this.board.innerHTML = `<div class="pc-ttl">${pooIcon('1.25em')}<span>Poo Chart</span>${pooIcon('1.25em')}</div>`;
    this.rows = NAMES.map((name, i) => {
      const r = document.createElement('div'); r.className = 'pc-row';
      r.innerHTML = `<div class="pc-face">${deerFace(i)}</div><div class="pc-name">${name}</div>`;
      const svg = svgEl('svg', { class: 'pc-marks' }), marks = svgEl('g'), lbls = svgEl('g');
      svg.append(marks, lbls);
      const num = document.createElement('div'); num.className = 'pc-num';
      r.append(svg, num); this.board.append(r);
      return { el: r, svg, marks, lbls, num, items: [] };
    });
    this.key = document.createElement('div'); this.key.className = 'pc-key'; this.key.hidden = true;
    this.board.append(this.key);
    this.el.append(st, this.board);
    this._size();
  }
  _size() {
    const mx = Math.max(...this.counts);
    const w = this.mode === 'tally' ? X0 + Math.ceil(mx / 5) * GX - 16 : 6 + Math.ceil(mx / (this.mode === 'picto2' ? 2 : 1)) * PX;
    for (const r of this.rows) { r.svg.setAttribute('viewBox', `0 0 ${w} ${H}`); r.svg.style.height = '3.4em'; r.svg.style.width = (3.4 * w / H).toFixed(2) + 'em'; }
  }
  // A hand-drawn chalk stroke: a slight wobble that is the same every time for the same mark.
  _wob(i, k, a) { return Math.sin(i * 91.7 + k * 12.9 + a * 4.3) * 1.6; }
  _tally(i, k, animate) {
    const r = this.rows[i], g = Math.floor(k / 5), j = k % 5, x0 = X0 + g * GX, w = (a) => this._wob(i, k, a);
    let d, lx, ly;
    if (j < 4) { const x = x0 + j * SX; d = `M${x + w(1)} ${12 + w(2) * 0.5} Q${x + w(3)} ${36} ${x + w(4) * 0.6} ${59 + w(5) * 0.3}`; lx = x; ly = 6; }
    else { d = `M${x0 - 8 + w(1)} ${50 + w(2)} Q${x0 + 1.5 * SX} ${37 + w(3)} ${x0 + 3 * SX + 8 + w(4)} ${21 + w(5)}`; lx = x0 + 3 * SX + 15; ly = 16; }
    const p = svgEl('path', { d, pathLength: 1 });
    if (animate) p.classList.add('new');
    r.marks.append(p);
    r.items.push({ el: p, value: 1, lx, ly });
  }
  _pic(i, k, value, delay) {
    const r = this.rows[i], x = 6 + k * PX;
    const at = svgEl('g', { transform: `translate(${x} 13) scale(1.4)` }), g = svgEl('g', { class: 'pc-pic' });
    at.append(g);
    const inner = svgEl('g'); inner.innerHTML = POO_SVG;
    g.append(svgEl('circle', { class: 'ring', cx: 15, cy: 17, r: 17 }), inner);
    if (value === 1 && this.mode === 'picto2') {      // half a picture: the left half, and a faint ghost where the other half would be
      const id = `pch${i}${k}`, cp = svgEl('clipPath', { id }); cp.append(svgEl('rect', { x: -2, y: -4, width: 17, height: 40 }));
      const id2 = id + 'g', cp2 = svgEl('clipPath', { id: id2 }); cp2.append(svgEl('rect', { x: 15, y: -4, width: 17, height: 40 }));
      const ghost = svgEl('g', { opacity: 0.16, 'clip-path': `url(#${id2})` }); ghost.innerHTML = POO_SVG;
      g.append(cp, cp2, ghost); inner.setAttribute('clip-path', `url(#${id})`);
      g.append(svgEl('line', { x1: 15, y1: 2, x2: 15, y2: 31, stroke: '#f6f3e8', 'stroke-width': 1.4, 'stroke-dasharray': '2.5 2.5', opacity: 0.7 }));
    }
    if (delay != null) { g.classList.add('pop'); g.style.animationDelay = delay + 's'; }
    r.marks.append(at);
    r.items.push({ el: g, value, lx: x + 21, ly: 8 });
  }
  // One more tally mark on row i (drawn with a chalk stroke).
  add(i) { this._tally(i, this.n[i]++, true); const r = this.rows[i].el; r.classList.remove('flash'); void r.offsetWidth; r.classList.add('flash'); }
  fill() { for (let i = 0; i < 3; i++) while (this.n[i] < this.counts[i]) this._tally(i, this.n[i]++, false); }
  // Turns the tally into a pictogram: 'picto1' one picture per poo, 'picto2' one picture per two poos.
  setMode(mode) {
    this.mode = mode; this._size(); this.clear();
    this.rows.forEach((r, i) => {
      r.marks.replaceChildren(); r.items = [];
      const c = this.counts[i];
      if (mode === 'tally') { for (let k = 0; k < c; k++) this._tally(i, k, false); return; }
      const per = mode === 'picto2' ? 2 : 1, n = Math.ceil(c / per);
      for (let k = 0; k < n; k++) this._pic(i, k, Math.min(per, c - k * per), 0.15 + k * 0.09 + i * 0.12);
    });
    this.key.hidden = mode === 'tally'; this.el.classList.toggle('pc-pic-mode', mode !== 'tally');
    this.key.innerHTML = mode === 'picto2'
      ? `<span>${pooIcon()} = 2 poos</span><span><svg viewBox="-2 -2 34 34" style="width:1.4em;height:1.4em"><defs><clipPath id="pckh"><rect x="-2" y="-4" width="17" height="40"/></clipPath></defs><g clip-path="url(#pckh)">${POO_SVG}</g></svg> = 1 poo</span>`
      : `<span>${pooIcon()} = 1 poo</span>`;
  }
  light(i, on = true) { this.rows[i].el.classList.toggle('lit', on); }
  hot(item, on = true) { item.el.classList.toggle('hot', on); }
  dim(item, on = true) { item.el.classList.toggle('dim', on); }
  // A number over a mark (Help counting along). Two-digit numbers over neighbouring strokes take turns high and low.
  label(i, item, text) {
    const k = this.rows[i].items.indexOf(item), up = text >= 10 && this.mode === 'tally' && k % 5 !== 4 && k % 2;
    const t = svgEl('text', { class: 'pc-lbl', x: item.lx, y: item.ly - (up ? 13 : 0) }); t.textContent = text; this.rows[i].lbls.append(t);
  }
  showNum(i, v) { const n = this.rows[i].num; n.textContent = v; n.classList.add('show'); }
  clear() { for (const r of this.rows) { r.el.classList.remove('lit'); r.lbls.replaceChildren(); for (const it of r.items) it.el.classList.remove('hot', 'dim'); } }
}

/* ---------------- The game ---------------- */

export async function play(ctx) {
  const { kit, root, ui, rand } = ctx, C = kit.C, cam = ctx.world.camera;
  ctx.mood('bluehour');
  ctx.shadows(0, 0.4, 10);
  const YARD = [[0.8, 4.3, 12.4], [0.8, 1.85, 0.1], 38];
  // On a tall (portrait) screen the world opens the lens to keep the width; come closer so the yard stays big.
  // Both camera and target also rise a little, which brings the scene down into the middle of a tall screen.
  const fit = (pos, tgt) => {
    const a = (ctx.world.w || 16) / (ctx.world.h || 10); if (a >= 1.3) return [pos, tgt];
    const k = a < 0.9 ? 0.84 : 0.92, up = Math.hypot(pos[0] - tgt[0], pos[1] - tgt[1], pos[2] - tgt[2]) * (a < 0.9 ? 0.2 : 0.06);
    return [tgt.map((t, i) => t + (pos[i] - t) * k + (i === 1 ? up : 0)), tgt.map((t, i) => t + (i === 1 ? up : 0))];
  };
  const fly = (pos, tgt, sec) => ctx.flyTo(...fit(pos, tgt), sec);
  ctx.view(...fit(YARD[0], YARD[1]), YARD[2]);
  if (ctx.params.has('debugview')) {          // &debugview=x,y,z,tx,ty,tz holds the camera there (for close-up checks)
    const v = ctx.params.get('debugview').split(',').map(Number);
    ctx.every(() => ctx.view(v.slice(0, 3), v.slice(3, 6), 30));
  }

  /* ----- The yard ----- */
  root.add(kit.snowGround({ flatR: 13 }), kit.mountains({ r: 160, h: 32 }));
  const Rr = kit.rng(4), trees = [];
  for (let i = 0; i < 46; i++) { const a = -1.5 + Rr() * 3, d = 9.5 + Rr() * 26; const x = Math.sin(a) * d * 1.25, z = -Math.cos(a) * d - 2; if (Math.abs(x) < 6.5 && z > -7) continue; trees.push({ x, z, h: 2.8 + Rr() * 3.4, rot: Rr() * 6 }); }
  root.add(kit.forest(trees));
  const SW = 8.6, SZ = -3.4, stable = kit.stable({ w: SW, d: 3.6 }); stable.position.set(0, 0, SZ); root.add(stable);
  const STALL = stable.userData.stalls.map(v => v.x), front = SZ + 1.8;
  // Fairy lights along the front beam, and a name board over each stall.
  root.add(kit.stringLights([-SW / 2 - 0.15, 3.02, front + 0.16], [0, 3.02, front + 0.16], 11, 0.32), kit.stringLights([0, 3.02, front + 0.16], [SW / 2 + 0.15, 3.02, front + 0.16], 11, 0.32));
  NAMES.forEach((name, i) => {
    const b = new kit.Bag(), x = STALL[i];
    b.add(kit.rbox(1.55, 0.52, 0.07, 0.05), C.cream, {});
    b.add(kit.box(1.55, 0.09, 0.08), SCARF[i], { p: [0, -0.2, 0.005] });
    b.add(kit.rbox(1.68, 0.06, 0.1, 0.02), C.woodDark, { p: [0, 0.27, 0] });
    for (const s of [-1, 1]) b.add(kit.cyl(0.012, 0.012, 0.34, 4), C.coal, { p: [s * 0.6, 0.44, -0.01] });
    b.add(kit.sph(0.18, 8, 5), C.snow, { s: [3.6, 0.35, 0.6], p: [0, 0.31, 0] });
    const m = b.mesh(); m.position.set(x, 2.38, front + 0.12); root.add(m);
    const l = kit.label(name, { h: 0.34, color: C.woodDark }); l.position.set(x, 2.41, front + 0.165); root.add(l);
  });
  // Fences down each side, lamps, hay, a bucket.
  for (const s of [-1, 1]) {
    const f = kit.fence(4.6, 5); f.rotation.y = Math.PI / 2; f.position.set(s * 6.1, 0, front + 2.3); root.add(f);
    const lp = kit.lamp(2.5); lp.position.set(s * 5.1, 0, front + 0.2); root.add(lp);
  }
  const hay = new kit.Bag();
  hay.add(kit.rbox(1.0, 0.5, 0.62, 0.09), C.hay, { r: [0, 0.25, 0], p: [-5.15, 0.25, 0.1] });
  hay.add(kit.rbox(1.0, 0.5, 0.62, 0.09), '#d9b55c', { r: [0, -0.15, 0], p: [-5.0, 0.75, 0.05] });
  hay.add(kit.sph(0.4, 8, 5), C.snow, { s: [1.2, 0.3, 0.75], p: [-5.0, 1.0, 0.05] });
  for (let i = 0; i < 9; i++) hay.add(kit.box(0.2, 0.02, 0.02), '#e8cc7c', { r: [0, Rr() * 3, 0], p: [-4.4 + Rr() * 0.9, 0.012, 0.4 + Rr() * 0.8] });
  root.add(hay.mesh());
  const bk = kit.bucket(0.2, '#5d7fb8'); bk.position.set(-5.25, 0, 1.0); root.add(bk);

  /* ----- The compost heap ----- */
  const HEAP = new THREE.Vector3(5.0, 0, 1.9), compost = new THREE.Group();
  {
    const b = new kit.Bag(), w = 1.7, d = 1.3, h = 0.78;
    for (let y = 0.12; y < h; y += 0.2) {
      b.add(kit.box(w, 0.15, 0.06), y > 0.5 ? C.woodLight : C.wood, { p: [0, y, -d / 2] });
      for (const s of [-1, 1]) b.add(kit.box(0.06, 0.15, d), C.wood, { p: [s * w / 2, y, 0] });
    }
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) b.add(kit.box(0.1, h + 0.12, 0.1), C.woodDark, { p: [sx * w / 2, (h + 0.12) / 2, sz * d / 2] });
    b.add(kit.box(w + 0.1, 0.05, 0.1), C.snow, { p: [0, h + 0.03, -d / 2] });
    // The heap itself: dark crumbly mounds with straw.
    b.add(kit.sph(0.7, 12, 8), '#4f3320', { s: [1.1, 0.62, 0.85], p: [0, 0.18, -0.05] });
    b.add(kit.sph(0.4, 10, 6), '#5d3c25', { s: [1, 0.7, 1], p: [-0.35, 0.45, 0.05] });
    b.add(kit.sph(0.35, 10, 6), '#57381f', { s: [1, 0.7, 1], p: [0.38, 0.42, -0.1] });
    const R2 = kit.rng(9);
    for (let i = 0; i < 16; i++) b.add(kit.box(0.2, 0.02, 0.025), i % 3 ? '#d9b65a' : '#a8c25a', { r: [R2() * 0.6, R2() * 3, R2() * 0.6], p: [(R2() - 0.5) * 1.1, 0.42 + R2() * 0.24, (R2() - 0.5) * 0.7] });
    // Tufts of straw poking out of the heap, a few cabbage leaves and carrot tops, and a lump of fresh snow.
    for (let i = 0; i < 9; i++) {
      const tx = (R2() - 0.5) * 1.1, tz = (R2() - 0.5) * 0.6, ty = 0.34 + R2() * 0.22;
      for (let k = 0; k < 4; k++) b.add(kit.cone(0.025, 0.24, 4), k % 2 ? '#e8c96a' : '#cfa94c', { r: [(R2() - 0.5) * 1.1, 0, (R2() - 0.5) * 1.1], p: [tx + (R2() - 0.5) * 0.06, ty + 0.1, tz + (R2() - 0.5) * 0.06] });
    }
    for (let i = 0; i < 4; i++) b.add(kit.sph(0.09, 6, 4), i % 2 ? '#7fb04f' : '#e07a35', { s: [1.4, 0.35, 1], r: [0, R2() * 3, 0.3], p: [(R2() - 0.5) * 0.8, 0.52 + R2() * 0.1, (R2() - 0.2) * 0.4] });
    b.add(kit.sph(0.3, 8, 5), C.snow, { s: [1.3, 0.3, 0.8], p: [0.45, 0.5, -0.3] });
    // A sign on a post.
    b.add(kit.box(0.07, 1.35, 0.07), C.woodDark, { p: [-w / 2 - 0.25, 0.67, d / 2 + 0.05] });
    b.add(kit.rbox(1.12, 0.36, 0.05, 0.04), C.cream, { p: [-w / 2 - 0.25, 1.28, d / 2 + 0.1] });
    b.add(kit.sph(0.12, 8, 5), C.snow, { s: [4.2, 0.35, 0.5], p: [-w / 2 - 0.25, 1.47, d / 2 + 0.1] });
    // A little lantern on a bracket above the sign, so the sign catches the light.
    b.add(kit.box(0.04, 0.04, 0.32), C.iron, { p: [-w / 2 - 0.25, 1.62, d / 2 + 0.2] });
    b.add(kit.cone(0.12, 0.1, 4), C.iron, { r: [0, Math.PI / 4, 0], p: [-w / 2 - 0.25, 1.68, d / 2 + 0.38] });
    compost.add(b.mesh({ flat: true }));
    const lan = new THREE.Mesh(kit.box(0.13, 0.16, 0.13), kit.mat(C.warmHot, { glow: true })); lan.position.set(-w / 2 - 0.25, 1.55, d / 2 + 0.38);
    const lg = kit.glow(C.warm, 1.5, 0.75); lg.position.copy(lan.position);
    const pool = kit.lightPool(1.4, 0.3); pool.position.set(-w / 2 - 0.25, 0.03, d / 2 + 0.6);
    compost.add(lan, lg, pool);
    const l = kit.label('COMPOST', { h: 0.24, color: '#3f6b22', bg: '#fff3d6', round: 0.3, pad: 0.2 }); l.position.set(-w / 2 - 0.25, 1.28, d / 2 + 0.135); compost.add(l);
    compost.position.copy(HEAP); compost.rotation.y = -0.55; root.add(compost);
  }

  /* ----- The wheelbarrow (wheel at the front, +z; it tips about the axle) ----- */
  const barrow = new THREE.Group(), tilt = new THREE.Group(), tub = new THREE.Group();
  {
    const AX = new THREE.Vector3(0, 0.19, 0.66);
    tilt.position.copy(AX); tub.position.set(-AX.x, -AX.y, -AX.z); tilt.add(tub); barrow.add(tilt);
    const t = new kit.Bag();
    t.add(kit.lathe([[0, 0], [0.33, 0], [0.5, 0.31], [0.53, 0.33], [0.52, 0.35]], 4), '#cf4a2e', { r: [0, Math.PI / 4, 0], s: [1, 1, 1.32], p: [0, 0.3, 0.02] });
    const tm = t.mesh(); tm.material = kit.mat('#ffffff', { vertexColors: true, side: THREE.DoubleSide });
    const f = new kit.Bag();
    for (const s of [-1, 1]) {
      f.add(kit.tube([[s * 0.1, 0.19, 0.66], [s * 0.22, 0.26, 0.3], [s * 0.27, 0.3, -0.35], [s * 0.3, 0.58, -0.98]], 0.032, 12, 6), C.woodDark);
      f.add(kit.cyl(0.032, 0.032, 0.2, 7), C.coal, { r: [-1.05, 0, 0], p: [s * 0.305, 0.62, -1.05] });
      f.add(kit.box(0.04, 0.3, 0.04), C.iron, { p: [s * 0.26, 0.15, -0.3] });
      f.add(kit.box(0.1, 0.03, 0.06), C.coal, { p: [s * 0.26, 0.015, -0.3] });
    }
    f.add(kit.torus(0.155, 0.055, 7, 16), C.coal, { r: [0, Math.PI / 2, 0], p: [0, 0.19, 0.66] });
    f.add(kit.cyl(0.07, 0.07, 0.09, 10), '#cfd5e2', { r: [0, 0, Math.PI / 2], p: [0, 0.19, 0.66] });
    tub.add(tm, f.mesh());
  }
  const BARROW0 = { x: 2.5, z: 2.95, h: Math.PI / 2 + 0.3 };
  barrow.position.set(BARROW0.x, 0, BARROW0.z); barrow.rotation.y = BARROW0.h; root.add(barrow);
  let inBarrow = 0;
  const barrowSlot = () => {
    const a = inBarrow * 2.4, rr = Math.min(0.2, 0.07 + inBarrow * 0.03);
    const v = new THREE.Vector3(Math.cos(a) * rr * 0.9, 0.36 + Math.min(0.3, inBarrow * 0.022), 0.02 + Math.sin(a) * rr * 1.2);
    inBarrow++;
    tub.updateWorldMatrix(true, false);
    return tub.localToWorld(v);
  };

  /* ----- The shovel ----- */
  const shovel = new THREE.Group();
  {
    const b = new kit.Bag();
    b.add(kit.cyl(0.02, 0.02, 1.05, 6), C.woodLight, { p: [0, -0.28, 0] });
    b.add(kit.torus(0.06, 0.016, 5, 10, Math.PI), C.coal, { p: [0, 0.24, 0] });
    b.add(kit.box(0.12, 0.022, 0.022), C.coal, { p: [0, 0.24, 0] });
    b.add(kit.cyl(0.03, 0.022, 0.12, 6), '#8a93a6', { p: [0, -0.84, 0] });
    b.add(kit.rbox(0.25, 0.3, 0.02, 0.01), '#aab3c6', { r: [0.25, 0, 0], p: [0, -1.02, 0.03] });
    b.add(kit.box(0.25, 0.035, 0.06), '#8a93a6', { r: [0.25, 0, 0], p: [0, -1.16, 0.08] });
    const m = b.mesh(); shovel.add(m);
  }

  /* ----- The cast ----- */
  const deer = NAMES.map((name, i) => ctx.reindeer({ at: [STALL[i], -0.55], face: Math.PI / 2, coat: COATS[i], name }));
  const daddy = ctx.figure('daddy', { at: [0.5, 1.75], face: -0.35, peg: true });
  daddy.carry(shovel, 'hand'); shovel.rotation.set(-0.35, 0, 0.15);
  const mum = ctx.figure('mum', { at: [-4.45, 2.15], face: 1.05 });
  const finn = ctx.figure('finn', { at: [-3.35, 2.75], face: 0.75 });
  const zeb = ctx.figure('zeb', { at: [-3.95, 3.5], face: 0.8 });

  // A little life: the reindeer graze and look about between poos; Mum, Finn and Zeb giggle now and then.
  const busy = [false, false, false], next = [2, 4.5, 3.2], kids = [mum, finn, zeb], LIFE = ['idle', 'look', 'sniff', 'idle', 'shake', 'look'], lr = kit.rng(77);
  let laughT = 6, patrolOn = false;
  ctx.every(dt => {
    for (let i = 0; i < 3; i++) {
      if (busy[i]) continue;
      if ((next[i] -= dt) < 0) { deer[i].setMode(LIFE[Math.floor(lr() * LIFE.length)]); next[i] = 3 + lr() * 4; }
    }
    if (patrolOn && (laughT -= dt) < 0) { const k = kids[Math.floor(lr() * 3)]; k.gesture('laugh', 2.2); laughT = 4 + lr() * 6; }
  });

  /* ----- Poos ----- */
  const POO_GEO = (() => {
    const b = new kit.Bag();
    b.add(kit.sph(0.2, 16, 10), '#6b3d1f', { s: [1, 0.52, 1], p: [0, 0.095, 0] });
    b.add(kit.sph(0.15, 14, 9), '#7b4826', { s: [1, 0.58, 1], p: [0.012, 0.215, 0.005] });
    b.add(kit.sph(0.1, 12, 8), '#89542e', { s: [1, 0.66, 1], p: [-0.01, 0.315, 0] });
    b.add(kit.cone(0.055, 0.13, 8), '#8f5a33', { r: [0, 0, 0.55], p: [-0.04, 0.4, 0] });
    for (const [y, r, z] of [[0.11, 0.06, 0.165], [0.23, 0.045, 0.12], [0.33, 0.03, 0.078]]) b.add(kit.sph(r, 8, 6), '#b9855a', { s: [1.4, 0.55, 0.4], p: [-0.04, y + 0.02, z] });
    return b.geometry();
  })();
  const STEAM_GEO = kit.tube([[0, 0, 0], [0.035, 0.06, 0], [-0.03, 0.13, 0], [0.03, 0.2, 0], [0, 0.26, 0]], 0.011, 16, 4);
  const steamMats = [0, 1, 2].map(() => new THREE.MeshBasicMaterial({ color: '#a9c96a', transparent: true, opacity: 0, depthWrite: false }));
  const HIT = new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false });
  ctx.onCancel(() => { POO_GEO.dispose(); STEAM_GEO.dispose(); steamMats.forEach(m => m.dispose()); HIT.dispose(); });
  const ground = [];          // poos on the snow
  const heapSteam = new THREE.Group(); heapSteam.position.set(HEAP.x, 0.75, HEAP.z - 0.1); root.add(heapSteam);
  [[-0.35, 0.1], [0.05, -0.1], [0.4, 0.15], [-0.05, 0.25]].forEach(([x, z], j) => { const l = new THREE.Mesh(STEAM_GEO, steamMats[j % 3]); l.position.set(x, 0, z); l.scale.setScalar(2.2); l.rotation.y = j; heapSteam.add(l); });
  function makePoo(s = 1) {
    const g = new THREE.Group(), m = new THREE.Mesh(POO_GEO, kit.VCOL);
    m.castShadow = true; g.add(m);
    const steam = new THREE.Group(); steam.position.y = 0.44;
    [-0.09, 0, 0.09].forEach((x, j) => { const l = new THREE.Mesh(STEAM_GEO, steamMats[j]); l.position.x = x; l.rotation.z = -x * 2; steam.add(l); });
    g.add(steam);
    const hit = new THREE.Mesh(new THREE.SphereGeometry(0.5, 8, 6), HIT); hit.position.y = 0.22; g.add(hit);
    g.scale.setScalar(s); g.userData = { steam, hit, s };
    return g;
  }
  // Steam lines rise and fade, over and over; a fly circles each poo on the ground (all in one draw call).
  const FLY_N = 24, flyGeo = (() => { const b = new kit.Bag(); b.add(kit.sph(0.022, 6, 4), C.coal, { s: [1, 0.8, 1.3] }); for (const s of [-1, 1]) b.add(kit.sph(0.022, 6, 4), '#e8f2ff', { s: [1.4, 0.3, 0.8], r: [0, 0, s * 0.5], p: [s * 0.024, 0.016, -0.004] }); return b.geometry(); })();
  const flies = new THREE.InstancedMesh(flyGeo, kit.VCOL_GLOW, FLY_N); flies.count = 0; flies.frustumCulled = false; flies.raycast = () => {}; root.add(flies);
  ctx.onCancel(() => flyGeo.dispose());
  const dummy = new THREE.Object3D(), ks = [0, 0, 0];
  ctx.every((dt, t) => {
    for (let j = 0; j < 3; j++) { const k = (t * 0.55 + j / 3) % 1; ks[j] = k; steamMats[j].opacity = Math.sin(k * Math.PI) * 0.85; }
    let n = 0;
    for (const p of ground) {
      const st = p.userData.steam;
      st.children[0].position.y = ks[0] * 0.2; st.children[1].position.y = ks[1] * 0.2; st.children[2].position.y = ks[2] * 0.2;
      if (n < FLY_N && p.userData.fly) {
        const a = t * 3.2 + p.userData.phase, s = p.userData.s;
        dummy.position.set(p.position.x + Math.cos(a) * 0.3 * s, p.position.y + (0.55 + Math.sin(a * 2.3) * 0.08) * s, p.position.z + Math.sin(a) * 0.3 * s);
        dummy.rotation.set(0, -a, Math.sin(t * 60) * 0.3); dummy.scale.setScalar(1.3); dummy.updateMatrix(); flies.setMatrixAt(n++, dummy.matrix);
      }
    }
    flies.count = n; flies.instanceMatrix.needsUpdate = true;
    heapSteam.children.forEach((l, j) => { l.position.y = ks[j % 3] * 0.45; });
  });

  /* ----- Daddy's speech bubble ----- */
  // (A fresh label each time: changing a label's text to a different width trips a WebGL texture-size error.)
  const bubG = new THREE.Group(); bubG.visible = false; root.add(bubG);
  let bub = null;
  const dropBub = () => { if (bub) { bubG.remove(bub); bub.geometry.dispose(); bub.material.map.dispose(); bub.material.dispose(); bub = null; } };
  ctx.onCancel(dropBub);
  let bubLeft = 0;
  ctx.every(dt => {
    if (!bubG.visible) return;
    bubG.position.set(daddy.group.position.x, daddy.group.position.y + 2.3, daddy.group.position.z);
    bubG.quaternion.copy(cam.quaternion);
    if ((bubLeft -= dt) < 0) bubG.visible = false;
  });
  const grumble = (text, sec = 1.9) => {
    dropBub();
    bub = kit.label(text, { h: 0.36, bg: '#ffffff', border: '#14254a', round: 1, color: '#14254a' });
    bub.material.depthTest = false; bub.renderOrder = 20; bubG.add(bub); bubG.visible = true; bubLeft = sec; bubG.scale.setScalar(0.01);
    ctx.tween(0.3, e => bubG.scale.setScalar(Math.max(0.01, e)), 'back');
    return ctx.say(text);
  };
  let gi = 0, gl = rand.shuffle(GRUMBLES.slice(0, 5));
  const nextGrumble = () => { if (gi >= gl.length) { gl = rand.shuffle(GRUMBLES.slice(0, 5)); gi = 0; } return gl[gi++]; };

  /* ----- How many poos each reindeer does ----- */
  const [lo, hi] = RANGE[ctx.level] || RANGE[1];
  let counts;
  for (let k = 0; k < 200; k++) {
    counts = [rand.int(lo, hi), rand.int(lo, hi), rand.int(lo, hi)];
    const s = [...counts].sort((a, b) => a - b);
    if (s[0] !== s[1] && s[1] !== s[2] && s[2] - s[0] >= 3) break;
  }
  const total = counts[0] + counts[1] + counts[2];
  const most = counts.indexOf(Math.max(...counts)), fewest = counts.indexOf(Math.min(...counts));
  const chart = new Chart(counts);

  /* ----- Daddy at work ----- */
  const LANE = 1.05;
  const queue = [];
  let working = false, cleaned = 0, gateTold = false, sighed = false, hintDone = false;
  const tapped = (p) => {
    if (p.userData.tapped) return;
    p.userData.tapped = true; queue.push(p); ctx.sfx('pop');
    const s = p.userData.s;
    ctx.tween(0.35, (e, k) => p.scale.set(s * (1 + Math.sin(k * Math.PI) * 0.25), s * (1 - Math.sin(k * Math.PI) * 0.18), s * (1 + Math.sin(k * Math.PI) * 0.25)));
    if (hint.visible && hint.userData.poo === p) { hint.visible = false; hintDone = true; }
  };
  ctx.onTap((x, y) => { const list = ground.filter(p => !p.userData.tapped); if (!list.length) return; const h = ctx.pick(x, y, list); if (h) tapped(h.object); });
  // A bouncing gold arrow over the very first poo, until it is tapped.
  const hint = new THREE.Group();
  {
    const a = new THREE.Mesh(kit.T(kit.cone(0.14, 0.32, 10), { r: [Math.PI, 0, 0] }), kit.mat(C.gold, { glow: true }));
    const s = new THREE.Mesh(kit.T(kit.cyl(0.05, 0.05, 0.26, 8), { p: [0, 0.28, 0] }), kit.mat(C.gold, { glow: true }));
    const gw = kit.glow(C.warm, 0.9, 0.6); hint.add(a, s, gw); hint.visible = false; root.add(hint);
    ctx.every((dt, t) => { if (hint.visible) { const p = hint.userData.poo.position; hint.position.set(p.x, p.y + 0.95 + Math.abs(Math.sin(t * 5)) * 0.25, p.z); } });
  }

  // Daddy walks over, shovels the poo, and flings it into the barrow. count: whether it goes on the chart.
  async function scoop(p, { count = true, line = null, heavy = false } = {}) {
    working = true;
    // He stands beside the poo, a little in front (shovel hand towards us) and walks along a lane in front of the reindeer.
    const s = p.userData.s, tx = p.position.x + 0.52 + 0.2 * s, tz = p.position.z + 0.42 + 0.15 * s, speed = heavy ? 1.1 : 2.1;
    daddy.setPose('stand');
    const d0 = daddy.position;
    if (Math.abs(tx - d0.x) > 0.8) {
      if (d0.z < LANE) await daddy.walkTo(d0.x, LANE, { speed });
      await daddy.walkTo(tx, Math.max(LANE, tz), { speed });
    }
    await daddy.walkTo(tx, tz, { speed });
    daddy.faceTo(p.position.x, p.position.z);
    daddy.setPose('shovel');
    await ctx.wait(heavy ? 1.1 : 0.55);
    if (heavy) { ctx.shake(0.05, 0.4); ctx.sfx('thud'); }
    ctx.sfx('scoop');
    p.userData.fly = false;
    const gi2 = ground.indexOf(p); if (gi2 >= 0) ground.splice(gi2, 1);
    p.userData.steam.visible = false;
    const to = barrowSlot(), spin = (rand() - 0.5) * 6;
    const fin = heavy ? 0.8 : 0.62;
    const sc0 = p.scale.x;
    await Promise.all([
      ctx.hop(p, to, heavy ? 1.0 : 0.7, heavy ? 2.6 : 2.0),
      ctx.tween(heavy ? 1.0 : 0.7, e => { p.rotation.set(e * spin, e * spin * 0.6, 0); p.scale.setScalar(sc0 + (fin - sc0) * e); }),
    ]);
    p.rotation.set(0, rand() * 6, 0);
    tub.attach(p);
    ctx.sfx('squelch'); ctx.puff(to, { n: 5, size: 0.05, color: '#8a5a3c', life: 0.45, spread: 0.8 });
    if (count) { cleaned++; }
    daddy.setPose(cleaned > total / 2 ? 'nose' : 'stand');
    const said = grumble(line || nextGrumble());
    working = false;
    return said;
  }
  async function worker() {
    while (patrolOn) {
      await ctx.until(() => queue.length > 0 || !patrolOn);
      if (!patrolOn) break;
      const p = queue.shift();
      await scoop(p);
      chart.add(p.userData.who); ctx.sfx('tick');
      if (!gateTold && chart.n[p.userData.who] === 5) { gateTold = true; await ctx.wait(0.4); await ctx.say(T.gate); }
      if (!sighed && cleaned >= Math.ceil(total / 2)) { sighed = true; daddy.gesture('nose', 2.4); await ctx.wait(0.5); await grumble(T.sigh, 2.2); }
    }
  }

  // One reindeer squats, and a poo appears on the snow behind it.
  async function doPoo(i, { s = 1, at = null, chartIt = true } = {}) {
    const r = deer[i];
    busy[i] = true; r.setMode('poo');
    await ctx.wait(0.85);
    let spot = at;
    if (!spot) {
      const rear = r.rear;
      for (let k = 0; k < 12; k++) {
        const c = new THREE.Vector3(rear.x + (rand() - 0.6) * 0.45, 0, rear.z + 0.15 + rand() * 0.75);
        if (ground.every(q => q.position.distanceTo(c) > 0.5)) { spot = c; break; }
      }
      spot = spot || new THREE.Vector3(rear.x, 0, rear.z + 0.6);
    }
    const p = makePoo(s); p.position.set(spot.x, 0.45, spot.z); p.rotation.y = rand() * 6;
    p.userData.who = i; p.userData.phase = rand() * 6; p.userData.fly = chartIt;
    root.add(p);
    ctx.sfx('plop');
    await ctx.tween(0.22, e => { p.position.y = 0.45 * (1 - e); }, 'in');
    ctx.tween(0.3, (e, k) => p.scale.set(s * (1 + Math.sin(k * Math.PI) * 0.3), s * (1 - Math.sin(k * Math.PI) * 0.25), s * (1 + Math.sin(k * Math.PI) * 0.3)));
    ground.push(p);
    await ctx.wait(0.5);
    r.setMode('idle'); busy[i] = false; next[i] = 2 + lr() * 3;
    return p;
  }

  /* ----- Start ----- */
  const debugQuiz = ctx.params.has('debugquiz'), debugEnd = ctx.params.has('debugend');
  if (!debugQuiz && !debugEnd) {
    await ui.card(T.intro, { who: 'daddy', button: 'Pooh-ee!' });
  }
  const chartSlot = ui.slot('tr', 'clear');
  chartSlot.append(chart.el);

  if (!debugQuiz && !debugEnd) {
    await ui.card(T.chart, { who: 'finn', button: "Let's go" });
    /* ----- 1. Poo patrol ----- */
    const seq = rand.shuffle(counts.flatMap((c, i) => Array(c).fill(i)));
    const half = Math.floor(seq.length / 2), gap = THREE.MathUtils.clamp(64 / total, 2.0, 5.2);
    patrolOn = true;
    const done = worker();
    ui.prompt(T.tapEach);
    for (let k = 0; k < seq.length; k++) {
      if (k === half) await zebsTurn();
      const p = await doPoo(seq[k]);
      if (!hintDone && !hint.visible && !p.userData.tapped) { hint.userData.poo = p; hint.visible = true; }
      if (ctx.auto) ctx.wait(0.7).then(() => tapped(p));
      await ctx.wait(Math.max(0.6, gap - 1.6 + rand() * 1.2));
    }
    await ctx.until(() => ground.length === 0 && queue.length === 0 && !working);
    patrolOn = false;
    await done;
    hint.visible = false;
    ui.prompt(null);
    daddy.setPose('hips');
    ctx.sfx('fanfare'); ui.toast(T.allDone, 1.8);
    await grumble(T.allDone);
    await ctx.wait(0.6);
    daddy.setPose('stand');
  } else {
    chart.fill();
    cleaned = total;
    for (let k = 0; k < Math.min(total, 14); k++) { const p = makePoo(0.62); const v = barrowSlot(); p.userData.steam.visible = false; p.position.copy(v); root.add(p); tub.attach(p); }
  }

  /* ----- 2. Zeb's turn (half-way through the patrol) ----- */
  async function zebsTurn() {
    await ctx.until(() => ground.length === 0 && queue.length === 0 && !working);
    ui.prompt(null);
    daddy.setPose('stand'); daddy.walkTo(daddy.position.x, LANE + 0.5).then(() => daddy.walkTo(2.7, 2.2, { face: -1.2 }));
    await fly([-0.9, 2.7, 6.4], [-0.9, 0.9, 0.4], 1.0);
    const sizes = rand.shuffle([0.5, 1.0, 2.1]), xs = [-2.6, -0.9, 0.8];
    const three = [];
    for (let k = 0; k < 3; k++) {
      const p = makePoo(sizes[k]); p.position.set(xs[k], 1.4, 0.75); p.rotation.y = -0.4 + rand() * 0.8; p.userData.phase = rand() * 6; p.userData.fly = true; p.userData.tapped = true;
      root.add(p); ctx.sfx('plop');
      await ctx.tween(0.25, e => { p.position.y = 1.4 * (1 - e); }, 'in');
      ctx.puff(p.position.clone().setY(0.1), { n: 4, size: 0.08, life: 0.4 });
      ground.push(p); three.push(p);
      await ctx.wait(0.25);
    }
    zeb.setPose('point'); finn.gesture('laugh', 2);
    await ctx.say(T.three);
    const z = await ui.zebTurn(T.zebBig);
    const big = three[sizes.indexOf(2.1)], small = three[sizes.indexOf(0.5)];
    const jiggle = p => { const s = p.userData.s; return ctx.tween(0.6, (e, k) => { const w = Math.sin(k * Math.PI * 6) * (1 - k) * 0.22; p.scale.set(s * (1 + w), s * (1 - w), s * (1 + w)); }); };
    const wrongFirst = list => ctx.auto === 'wrong' ? list : null;
    // Biggest first.
    let tries = wrongFirst(three.filter(p => p !== big));
    for (;;) {
      const p = await ctx.tapObject(three, { auto: tries && tries.length ? tries.shift() : big });
      if (p === big) break;
      ctx.sfx('boing'); jiggle(p); await ctx.say(T.notBig);
    }
    zeb.setPose('cheer'); mum.gesture('laugh', 2.4); ctx.sfx('sparkle');
    ctx.burst(big.position.clone().setY(1.2), { n: 18, star: true, speed: 2.6 });
    await scoop(big, { count: false, line: GRUMBLES[5], heavy: true });
    three.splice(three.indexOf(big), 1);
    zeb.setPose('stand');
    // Then the smallest.
    ui.prompt('Zeb, which poo is the smallest?', { zeb: true, speak: false });
    await ctx.say(T.zebSmall);
    tries = wrongFirst(three.filter(p => p !== small));
    for (;;) {
      const p = await ctx.tapObject(three, { auto: tries && tries.length ? tries.shift() : small });
      if (p === small) break;
      ctx.sfx('boing'); jiggle(p); await ctx.say(T.notSmall);
    }
    zeb.setPose('cheer'); ctx.sfx('sparkle');
    ctx.burst(small.position.clone().setY(0.6), { n: 12, star: true, speed: 2 });
    await scoop(small, { count: false, line: T.tiny }); await ctx.wait(1.4);
    z.end(); zeb.setPose('stand');
    const mid = three.find(p => p !== small);
    await scoop(mid, { count: false, line: GRUMBLES[4] }); await ctx.wait(1.2);
    await fly(...YARD.slice(0, 2), 1.0);
    ui.prompt(T.tapEach, { speak: false });
  }

  /* ----- 3. Reading the chart ----- */
  if (!debugEnd) {
    // The chart glides from the corner to the middle and grows.
    // The chart stays big in the top-right corner; the camera frames Daddy and the reindeer to its left.
    daddy.setPose('stand'); daddy.walkTo(daddy.position.x, LANE + 0.4).then(() => daddy.walkTo(-1.2, 1.9, { face: 0.3 })).then(() => daddy.setPose('hips'));
    await fly([2.2, 3.4, 11.0], [2.2, 1.5, 0.0], 0.9);
    await ctx.say(T.read);

    const others = i => [0, 1, 2].filter(k => k !== i);
    const shown = [false, false, false];
    const reveal = i => { if (!shown[i]) { shown[i] = true; chart.showNum(i, counts[i]); } };      // only after the last question, all rows at once
    const cheer = i => { deer[i].setMode('happy'); busy[i] = true; ctx.wait(1.8).then(() => { deer[i].setMode('idle'); busy[i] = false; }); };
    const unit = () => chart.mode !== 'picto2';
    // Lights the row and makes each mark (or picture) glow in turn, with no numbers.
    const pulse = async i => {
      chart.light(i);
      for (const it of chart.rows[i].items) { chart.hot(it); ctx.sfx('tick'); await ctx.wait(0.3); chart.hot(it, false); }
    };
    // Counts along a row with numbers appearing over the marks. Returns the running total.
    const countAlong = async (i, from = 0) => {
      chart.light(i); let run = from;
      for (const it of chart.rows[i].items) { run += it.value; chart.hot(it); chart.label(i, it, run); ctx.sfx('count'); await ctx.wait(0.4); chart.hot(it, false); }
      return run;
    };
    const nameChoices = () => NAMES.map((n, i) => ({ value: i, label: n, html: `<span class="pq">${deerFace(i)}<span>${n}</span></span>` }));

    async function askCount(i) {
      const v = counts[i], N = NAMES[i];
      await ui.quiz(howMany(N), nearChoices(rand, v, { min: 1 }).sort((a, b) => a - b), v, {
        who: 'daddy',
        help: async taps => {
          if (taps === 1) { chart.light(i); await ctx.say(lookRow(N)); return; }
          chart.clear(); await countAlong(i); await ctx.say(didV(N, v));
        },
        onWrong: async () => {
          chart.clear();
          const said = ctx.say(chart.mode === 'tally' ? recount(N) : chart.mode === 'picto1' ? recountPics(N) : T.twos);
          await pulse(i); await said;
        },
      });
      chart.clear(); cheer(i);
      await ctx.say(didV(N, v));
    }
    async function askMostFewest(isMost) {
      const ans = isMost ? most : fewest;
      await ui.quiz(isMost ? T.most : T.fewest, nameChoices(), ans, {
        who: 'daddy',
        help: async taps => {
          chart.clear();
          if (taps === 1) { for (let i = 0; i < 3; i++) chart.light(i); await ctx.say(isMost ? T.whichLong : T.whichShort); return; }
          for (let i = 0; i < 3; i++) { await countAlong(i); chart.light(i, false); }
          chart.light(ans); await ctx.say(isMost ? didMost(NAMES[ans]) : didFewest(NAMES[ans]));
        },
        onWrong: async v => {
          chart.clear(); chart.light(v);
          const said = ctx.say(isMost ? T.longest : T.shortest);
          for (const it of chart.rows[v].items) { chart.hot(it); await ctx.wait(0.12); }
          await said; await ctx.wait(0.3); chart.clear();
        },
      });
      chart.clear(); cheer(ans);
      await ctx.say(isMost ? didMost(NAMES[ans]) : didFewest(NAMES[ans]));
    }
    async function askMore(a, b) {
      if (counts[a] < counts[b]) [a, b] = [b, a];
      const d = counts[a] - counts[b], A = NAMES[a], B = NAMES[b];
      const matchLine = chart.mode === 'tally' ? matchUp(A) : chart.mode === 'picto1' ? matchPics(A) : T.twos;
      const match = () => { chart.light(a); chart.light(b); chart.rows[a].items.forEach((it, k) => { if (k < counts[b]) { chart.dim(it); chart.dim(chart.rows[b].items[k]); } }); };
      await ui.quiz(howMore(A, B), nearChoices(rand, d, { min: 1 }).sort((x, y) => x - y), d, {
        who: 'daddy',
        help: async taps => {
          chart.clear();
          if (unit()) {
            match();
            if (taps === 1) { await ctx.say(matchLine); return; }
            let n = 0;
            for (const it of chart.rows[a].items.slice(counts[b])) { n++; chart.hot(it); chart.label(a, it, n); ctx.sfx('count'); await ctx.wait(0.45); }
          } else {
            chart.light(a); chart.light(b);
            if (taps === 1) { await ctx.say(T.twos); return; }
            await countAlong(a); await countAlong(b);
          }
          await ctx.say(didMore(A, d));
        },
        onWrong: async () => {
          chart.clear();
          const said = ctx.say(matchLine);
          if (unit()) { match(); await ctx.wait(0.4); for (const it of chart.rows[a].items.slice(counts[b])) { chart.hot(it); ctx.sfx('tick'); await ctx.wait(0.35); chart.hot(it, false); } }
          else { await pulse(a); await pulse(b); }
          await said; await ctx.wait(0.3); chart.clear();
        },
      });
      chart.clear(); cheer(a);
      await ctx.say(didMore(A, d));
    }
    async function askTotal() {
      await ui.quiz(T.total, nearChoices(rand, total, { min: 3 }).sort((x, y) => x - y), total, {
        who: 'daddy',
        help: async taps => {
          chart.clear();
          if (taps === 1) { for (let i = 0; i < 3; i++) chart.light(i); await ctx.say(unit() ? T.addRows : T.addTwos); return; }
          let run = 0;
          for (let i = 0; i < 3; i++) run = await countAlong(i, run);
          await ctx.say(makes(total));
        },
        onWrong: async () => {
          chart.clear();
          const said = ctx.say(unit() ? T.addRows : T.addTwos);
          for (let i = 0; i < 3; i++) { chart.light(i); await ctx.wait(0.35); }
          await said; await ctx.wait(0.3); chart.clear();
        },
      });
      chart.clear(); for (let i = 0; i < 3; i++) cheer(i);
      await ctx.say(makes(total));
    }

    const L = ctx.level;
    if (L === 1) {
      const x = rand.int(0, 2);
      await askCount(x); await askMostFewest(true); await askMostFewest(false);
    } else if (L === 2) {
      const x = rand.int(0, 2), [y, zz] = rand.shuffle(others(x));
      await askCount(x); await askMostFewest(true); await askMostFewest(false);
      await askMore(x, y);
      chart.setMode('picto1'); ctx.sfx('sparkle');
      await ui.card(T.picto1, { who: 'finn', button: 'OK' });
      await askCount(zz);
    } else {
      await askMostFewest(true);
      chart.setMode('picto2'); ctx.sfx('sparkle');
      await ui.card(T.picto2, { who: 'finn', button: 'OK' });
      const odd = [0, 1, 2].filter(i => counts[i] % 2), x = odd.length ? rand.pick(odd) : rand.int(0, 2), [y, zz] = others(x);
      await askCount(x); await askMore(y, zz); await askTotal();
    }
    for (let i = 0; i < 3; i++) reveal(i);
    ctx.sfx('sparkle');
    await ctx.wait(1.6);
    ctx.tween(0.4, e => { chart.el.style.opacity = String(1 - e); }).then(() => chartSlot.remove());
  }

  /* ----- 4. Finish: off to the compost heap ----- */
  await fly([2.6, 4.4, 10.8], [2.8, 0.7, 1.2], 1.1);
  // Daddy puts the shovel in the barrow and pushes it over to the heap.
  const behind = new THREE.Vector3(0, 0, -1.08).applyAxisAngle(new THREE.Vector3(0, 1, 0), barrow.rotation.y).add(barrow.position);
  daddy.setPose('stand');
  await daddy.walkTo(behind.x, behind.z, { face: barrow.rotation.y });
  daddy.drop(shovel, tub); shovel.position.set(0.12, 0.62, -0.1); shovel.rotation.set(Math.PI / 2 - 0.45, 0, 0.2);
  daddy.setPose('push');
  await ctx.wait(0.4);
  const follow = ctx.every(() => {
    const h = daddy.group.rotation.y;
    barrow.position.set(daddy.position.x + Math.sin(h) * 1.08, 0, daddy.position.z + Math.cos(h) * 1.08);
    barrow.rotation.y = h;
  });
  const into = new THREE.Vector3(-0.15, 0, 1.05).applyAxisAngle(new THREE.Vector3(0, 1, 0), compost.rotation.y).add(HEAP);   // the open front of the bin
  const dir = into.clone().sub(daddy.position).setY(0).normalize();
  const stop = into.clone().addScaledVector(dir, -2.05);
  ctx.sfx('crunch');
  await daddy.walkTo(stop.x, stop.z, { speed: 1.4 });
  await ctx.wait(0.35);
  follow();
  // Tip it up: everything slides out onto the heap.
  ctx.sfx('whoosh');
  await ctx.tween(0.6, e => { tilt.rotation.x = e * 0.85; }, 'inOut');
  const load = tub.children.filter(c => c.userData && c.userData.steam);
  load.forEach((p, k) => {
    root.attach(p);
    const to = new THREE.Vector3((rand() - 0.5) * 0.9, 0.55 + rand() * 0.2, (rand() - 0.5) * 0.5).applyAxisAngle(new THREE.Vector3(0, 1, 0), compost.rotation.y).add(HEAP);
    ctx.wait(k * 0.04).then(() => ctx.hop(p, to, 0.45, 0.6).then(() => ctx.popOut(p, 0.35)));
  });
  await ctx.wait(0.3 + load.length * 0.04);
  ctx.sfx('squelch'); ctx.puff(HEAP.clone().setY(0.9), { n: 8, size: 0.09, color: '#7b5534', life: 0.6, spread: 1 });
  await ctx.wait(0.5);
  await ctx.tween(0.5, e => { tilt.rotation.x = 0.85 * (1 - e); }, 'inOut');
  // All clean!
  await daddy.walkTo(daddy.position.x - dir.x * 0.6, daddy.position.z - dir.z * 0.6 + 0.4, { speed: 1.6 });
  daddy.face(-0.35); daddy.setPose('hips');
  ctx.sfx('fanfare');
  for (let i = 0; i < 3; i++) { busy[i] = true; deer[i].setMode('happy'); }
  for (const f of [finn, zeb, mum]) f.setPose('cheer');
  ctx.burst(daddy.position.clone().setY(2.2), { n: 26, star: true, speed: 3.2 });
  await grumble(T.clean, 2.2);
  await ctx.wait(1.0);
  for (let i = 0; i < 3; i++) deer[i].setMode('idle');
  for (const f of [finn, zeb, mum]) f.setPose('stand');
  // One more poo, right behind him.
  // Blitzen trots round behind him, side-on to us, so everyone but Daddy can see what is coming.
  const back = new THREE.Vector3(daddy.position.x - 0.6, 0, daddy.position.z - 0.45), rh = -Math.PI / 2;
  const bl = deer[2], spot = new THREE.Vector3(back.x - 0.95, 0, back.z - 0.1);
  daddy.face(0);
  // The hero shot: Daddy, Blitzen and the spot behind him, framed in the upper two thirds (cards sit below).
  const hx = daddy.position.x - 0.75, hz = daddy.position.z - 0.3;
  fly([hx + 0.4, 3.0, hz + 6.6], [hx, 1.25, hz], 1.4);
  await bl.walkTo(spot.x, spot.z, { face: rh });
  await ctx.wait(0.4);
  finn.setPose('point'); zeb.setPose('point');
  await doPoo(2, { at: back, chartIt: false });
  busy[2] = true; bl.setMode('happy');
  await ctx.wait(0.5);
  daddy.lookAt(-0.9, 0); daddy.setPose('nose');
  ctx.shake(0.03, 0.3);
  await grumble(GRUMBLES[1], 2.4);
  for (const f of [finn, zeb, mum]) f.setPose('laugh');
  await ctx.wait(2.0);
  bl.setMode('idle'); busy[2] = false;
  daddy.setPose('think');      // he stays looking at it, and everyone keeps giggling behind the cards

  await ui.fact(T.fact1, { source: 'https://en.wikipedia.org/wiki/Reindeer' });
  await ui.fact(T.fact2, { source: 'https://en.wikipedia.org/wiki/Manure', who: 'daddy' });
}
