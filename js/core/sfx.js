// Synthesised sounds and a little music box. No audio files: sleigh bells, snow crunches, plops and chimes are
// made with oscillators and noise, and three old carols (all long out of copyright) play on a soft bell voice.
// Nothing here is used for game timing: sounds are decoration.
import { store } from './store.js';

let ac = null, master = null, musicGain = null;
function ctx() {
  if (!ac) {
    try {
      ac = new (window.AudioContext || window.webkitAudioContext)();
      master = ac.createGain(); master.gain.value = 0.9; master.connect(ac.destination);
      musicGain = ac.createGain(); musicGain.gain.value = 0.5; musicGain.connect(master);
    } catch (e) { ac = null; }
  }
  if (ac && ac.state === 'suspended') ac.resume().catch(() => {});
  return ac;
}

function tone(freq, dur, { type = 'sine', vol = 0.12, slide = 0, delay = 0, attack = 0.008, out = null } = {}) {
  const a = ctx(); if (!a) return;
  const t0 = a.currentTime + delay, o = a.createOscillator(), g = a.createGain();
  o.type = type; o.frequency.setValueAtTime(freq, t0);
  if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(30, freq + slide), t0 + dur);
  g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(vol, t0 + attack); g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  o.connect(g).connect(out || master); o.start(t0); o.stop(t0 + dur + 0.02);
}
function noise(dur, { vol = 0.05, delay = 0, lp = 1200, hp = 0, sweep = 0 } = {}) {
  const a = ctx(); if (!a) return;
  const t0 = a.currentTime + delay, n = Math.floor(a.sampleRate * dur), buf = a.createBuffer(1, n, a.sampleRate), d = buf.getChannelData(0);
  for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n);
  const src = a.createBufferSource(); src.buffer = buf;
  const f = a.createBiquadFilter(); f.type = hp ? 'bandpass' : 'lowpass'; f.frequency.setValueAtTime(hp || lp, t0);
  if (sweep) f.frequency.exponentialRampToValueAtTime(Math.max(60, (hp || lp) + sweep), t0 + dur);
  const g = a.createGain(); g.gain.setValueAtTime(vol, t0); g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  src.connect(f).connect(g).connect(master); src.start(t0);
}
// One shake of sleigh bells: several high, slightly out-of-tune partials with a quick jangle.
function jangle(delay = 0, vol = 0.05) {
  for (const f of [2637, 3136, 3520, 4186, 4699]) tone(f * (0.985 + Math.random() * 0.03), 0.22, { vol: vol * (0.5 + Math.random() * 0.5), delay: delay + Math.random() * 0.012, attack: 0.002 });
  noise(0.05, { vol: vol * 0.6, delay, hp: 6000 });
}

const SOUNDS = {
  tap: () => { tone(520, 0.06, { type: 'triangle', vol: 0.1, slide: -140 }); },
  pop: () => tone(520, 0.09, { vol: 0.11, slide: 260 }),
  ding: () => { tone(1047, 0.5, { vol: 0.09 }); tone(1568, 0.7, { vol: 0.07, delay: 0.09 }); tone(2093, 0.5, { vol: 0.03, delay: 0.1 }); },
  nope: () => { tone(330, 0.16, { type: 'triangle', vol: 0.09, slide: -70 }); tone(262, 0.22, { type: 'triangle', vol: 0.08, delay: 0.12, slide: -50 }); },
  bell: () => { tone(1318, 0.9, { vol: 0.08 }); tone(2637, 0.6, { vol: 0.03, delay: 0.01 }); tone(1975, 0.5, { vol: 0.02, delay: 0.02 }); },
  jingle: () => { jangle(0); jangle(0.14, 0.035); },
  jingles: () => { for (let i = 0; i < 6; i++) jangle(i * 0.16, 0.045); },
  crunch: () => { noise(0.12, { vol: 0.09, lp: 2600 }); noise(0.08, { vol: 0.05, lp: 900, delay: 0.05 }); },
  thud: () => { tone(120, 0.14, { type: 'sine', vol: 0.16, slide: -60 }); noise(0.1, { vol: 0.07, lp: 1400 }); },
  whoosh: () => noise(0.5, { vol: 0.07, hp: 500, sweep: 2600 }),
  swish: () => noise(0.28, { vol: 0.05, hp: 1800, sweep: -1200 }),
  carve: () => noise(0.4, { vol: 0.045, hp: 2600, sweep: -1500 }),
  plop: () => { tone(260, 0.16, { vol: 0.16, slide: -190 }); tone(120, 0.12, { vol: 0.1, delay: 0.07, slide: -50 }); noise(0.07, { vol: 0.05, lp: 500, delay: 0.05 }); },
  squelch: () => { noise(0.2, { vol: 0.08, lp: 700, sweep: 500 }); tone(180, 0.14, { type: 'sawtooth', vol: 0.04, slide: 90 }); },
  scoop: () => { noise(0.22, { vol: 0.08, hp: 900, sweep: 1500 }); tone(240, 0.1, { type: 'triangle', vol: 0.05, delay: 0.16, slide: 120 }); },
  boing: () => tone(220, 0.3, { type: 'triangle', vol: 0.11, slide: 330 }),
  sparkle: () => { [1568, 1976, 2349, 3136].forEach((f, i) => tone(f, 0.3, { vol: 0.05, delay: i * 0.06 })); },
  star: () => { tone(1760, 0.25, { vol: 0.07 }); tone(2637, 0.35, { vol: 0.05, delay: 0.07 }); },
  count: () => tone(784, 0.09, { type: 'triangle', vol: 0.08 }),
  tick: () => tone(1500, 0.03, { type: 'square', vol: 0.02 }),
  munch: () => { for (let i = 0; i < 3; i++) noise(0.06, { vol: 0.07, lp: 1800, delay: i * 0.12 }); },
  snort: () => noise(0.25, { vol: 0.06, lp: 500, sweep: 300 }),
  fanfare: () => { [[784, 0], [988, 0.14], [1175, 0.28], [1568, 0.42]].forEach(([f, d]) => { tone(f, 0.5, { type: 'triangle', vol: 0.1, delay: d }); tone(f * 2, 0.4, { vol: 0.03, delay: d }); }); jangle(0.42); jangle(0.6); },
  land: () => { tone(90, 0.18, { vol: 0.16, slide: -40 }); noise(0.2, { vol: 0.09, lp: 2000 }); },
  horn: () => { tone(196, 0.5, { type: 'sawtooth', vol: 0.05 }); tone(294, 0.5, { type: 'sawtooth', vol: 0.04 }); },
  go: () => { tone(880, 0.5, { type: 'triangle', vol: 0.11 }); tone(1320, 0.5, { vol: 0.05 }); },
};

export function sfx(name, ...args) {
  try { if (store.get('sound') === false) return; (SOUNDS[name] || SOUNDS.tap)(...args); } catch (e) { /* ignore */ }
}
export const SFX_NAMES = Object.keys(SOUNDS);

/* ---------------- Music ---------------- */

const NOTE = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
const hz = n => { const m = /^([A-G])(#|b)?(\d)$/.exec(n); return m ? 440 * Math.pow(2, (NOTE[m[1]] + (m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0) + (m[3] - 4) * 12 - 9) / 12) : 0; };
// "E4 E4 E4:2" = two beats on the last note; "-" is a rest.
const tune = s => s.trim().split(/\s+/).map(t => { const [n, d] = t.split(':'); return [n === '-' ? 0 : hz(n), +d || 1]; });
const TUNES = {
  // Jingle Bells (James Pierpont, 1857)
  jingle: { bpm: 176, notes: tune(`E4 E4 E4:2 E4 E4 E4:2 E4 G4 C4:1.5 D4:0.5 E4:4 F4 F4 F4:1.5 F4:0.5 F4 E4 E4 E4:0.5 E4:0.5 E4 D4 D4 E4 D4:2 G4:2
    E4 E4 E4:2 E4 E4 E4:2 E4 G4 C4:1.5 D4:0.5 E4:4 F4 F4 F4:1.5 F4:0.5 F4 E4 E4 E4:0.5 E4:0.5 G4 G4 F4 D4 C4:4`) },
  // Deck the Halls (Welsh air, Nos Galan, 18th century)
  halls: { bpm: 150, notes: tune(`G4:1.5 F4:0.5 E4 D4 C4 D4 E4 C4 D4:0.5 E4:0.5 F4:0.5 D4:0.5 E4:1.5 D4:0.5 C4 B3 C4:2
    G4:1.5 F4:0.5 E4 D4 C4 D4 E4 C4 D4:0.5 E4:0.5 F4:0.5 D4:0.5 E4:1.5 D4:0.5 C4 B3 C4:2
    D4:1.5 E4:0.5 F4 D4 E4:1.5 F4:0.5 G4 D4 E4:0.5 F#4:0.5 G4 A4:0.5 B4:0.5 C5 B4 A4 G4:2
    G4:1.5 F4:0.5 E4 D4 C4 D4 E4 C4 A4:0.5 A4:0.5 A4:0.5 A4:0.5 G4:1.5 F4:0.5 E4 D4 C4:2`) },
  // We Wish You a Merry Christmas (English, traditional)
  wish: { bpm: 168, notes: tune(`G3 C4 C4:0.5 D4:0.5 C4:0.5 B3:0.5 A3 A3 A3 D4 D4:0.5 E4:0.5 D4:0.5 C4:0.5 B3 G3 G3 E4 E4:0.5 F4:0.5 E4:0.5 D4:0.5 C4 A3 G3:0.5 G3:0.5 A3 D4 B3 C4:2
    G3 C4 C4 C4 B3:2 B3 C4 B3 A3 G3:2 D4 E4 D4:0.5 D4:0.5 C4:0.5 C4:0.5 G4 G3 G3:0.5 G3:0.5 A3 D4 B3 C4:2 -`) },
  // Silent Night (Franz Gruber, 1818)
  silent: { bpm: 100, notes: tune(`G4:1.5 A4:0.5 G4 E4:3 G4:1.5 A4:0.5 G4 E4:3 D5:2 D5 B4:3 C5:2 C5 G4:3
    A4:2 A4 C5:1.5 B4:0.5 A4 G4:1.5 A4:0.5 G4 E4:3 A4:2 A4 C5:1.5 B4:0.5 A4 G4:1.5 A4:0.5 G4 E4:3
    D5:2 D5 F5:1.5 D5:0.5 B4 C5:3 E5:3 C5 G4 E4 G4:1.5 F4:0.5 D4 C4:5 -`) },
};

let playing = null;
function bellNote(f, dur, t0, vol) {
  const a = ac; if (!a || !f) return;
  for (const [mult, v, len] of [[1, vol, dur * 1.6 + 0.3], [2, vol * 0.3, dur + 0.2], [3.01, vol * 0.12, 0.25]]) {
    const o = a.createOscillator(), g = a.createGain();
    o.type = 'sine'; o.frequency.value = f * mult;
    g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(v, t0 + 0.012); g.gain.exponentialRampToValueAtTime(0.0001, t0 + len);
    o.connect(g).connect(musicGain); o.start(t0); o.stop(t0 + len + 0.05);
  }
}
// Start a tune (it loops). name: 'jingle' | 'halls' | 'wish' | 'silent'. music() with no name stops.
export function music(name, { vol = 0.045, up = 0 } = {}) {
  if (playing) { clearInterval(playing.timer); playing = null; }
  if (!name || !TUNES[name] || store.get('music') === false) return;
  const a = ctx(); if (!a) return;
  const T = TUNES[name], beat = 60 / T.bpm, k = Math.pow(2, up / 12);
  const st = { i: 0, at: a.currentTime + 0.3, name };
  const pump = () => {
    if (document.hidden) { st.at = a.currentTime + 0.3; return; }
    while (st.at < a.currentTime + 0.5) {
      const [f, d] = T.notes[st.i];
      bellNote(f * k * 2, d * beat, st.at, vol);
      if (st.i % 4 === 0 && f) bellNote(f * k / 2, d * beat * 2, st.at, vol * 0.5);
      st.at += d * beat;
      st.i = (st.i + 1) % T.notes.length;
      if (st.i === 0) st.at += beat * 2;
    }
  };
  st.timer = setInterval(pump, 120);
  playing = st;
  pump();
}
export const musicPlaying = () => (playing ? playing.name : null);

// Wake the audio on the first touch so later sounds can play.
if (typeof window !== 'undefined') {
  const unlock = () => { ctx(); window.removeEventListener('pointerdown', unlock, true); };
  window.addEventListener('pointerdown', unlock, true);
}
