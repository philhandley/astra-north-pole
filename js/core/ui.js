// Everything drawn over the 3D scene: the top bar, story cards, questions, Zeb's-turn ribbon, big buttons,
// toasts and the patch screen. A game gets a Layer (ctx.ui); everything a Layer shows disappears when the
// game ends or is left half-way.
import { ICON, FACE, PATCH } from './icons.js';
import { speak, stopSpeaking, missingClips } from './speak.js';
import { sfx, music } from './sfx.js';
import { store } from './store.js';

export const el = (tag, cls = '', html = '') => { const e = document.createElement(tag); if (cls) e.className = cls; if (html) e.innerHTML = html; return e; };
const words = t => String(t || '').trim().split(/\s+/).filter(Boolean).length;
const PRAISE = ['Yes!', 'Brilliant!', 'Spot on!', 'You did it!', 'Super!', 'Great thinking!', 'Cracking!'];
// Taps, not clicks: fires once per press, straight away, and never on a drag that started elsewhere.
export function onTap(node, fn) {
  node.addEventListener('pointerdown', e => { if (e.button > 0) return; e.preventDefault(); e.stopPropagation(); if (!node.disabled) fn(e); });
  node.addEventListener('click', e => { if (e.detail === 0 && !node.disabled) fn(e); });      // keyboard and switch access
}
const choiceOf = c => (c !== null && typeof c === 'object' ? { value: c.value ?? c.label, ...c } : { label: String(c), value: c });

export class UI {
  constructor(root) {
    this.root = root;
    this.auto = false;                    // tests: true answers everything correctly, 'wrong' gets each question wrong once first
    this.autoLeft = null;                 // tests: after this many automatic taps, stop and let a person (or a screenshot) take over
    this.top = el('div', 'top');
    this.topL = el('div', 'top-l'); this.topR = el('div', 'top-r');
    this.top.append(this.topL, this.topR);
    this.homeBtn = el('button', 'rb home', ICON.home); this.homeBtn.setAttribute('aria-label', 'Back to the North Pole');
    this.title = el('div', 'chip title');
    this.topL.append(this.homeBtn, this.title);
    onTap(this.homeBtn, () => { sfx('tap'); this.onHome && this.onHome(); });
    this.voiceBtn = this._toggle('voice', 'speaker', 'speakerOff', 'Read to me', on => { if (!on) stopSpeaking(); });
    this.musicBtn = this._toggle('music', 'music', 'musicOff', 'Music', on => { if (on) { store.set('sound', true); this.onMusic && this.onMusic(); } else music(null); });
    this.topR.append(this.voiceBtn, this.musicBtn);
    root.append(this.top);
    this.setTop({ home: false, title: '' });
  }
  _toggle(key, onIcon, offIcon, name, changed) {
    const b = el('button', 'rb');
    const draw = () => { const on = store.get(key) !== false; b.innerHTML = on ? ICON[onIcon] : ICON[offIcon]; b.classList.toggle('off', !on); b.setAttribute('aria-label', `${name}: ${on ? 'on' : 'off'}`); };
    onTap(b, () => { store.set(key, store.get(key) === false); draw(); sfx('tap'); changed && changed(store.get(key) !== false); });
    draw();
    return b;
  }
  setTop({ home = true, title = '', onHome = null } = {}) {
    this.homeBtn.hidden = !home; this.onHome = onHome;
    this.title.textContent = title; this.title.hidden = !title;
  }
  layer(scope) { return new Layer(this, scope); }
  // Called where a test would tap for the child: says whether to do it, and counts it.
  takeAuto() { if (!this.auto) return false; if (this.autoLeft != null && --this.autoLeft < 0) { this.auto = false; return false; } return this.auto; }
}

export class Layer {
  constructor(ui, scope) {
    this.ui = ui; this.scope = scope;
    this.el = el('div', 'layer');
    this.promptEl = el('div', 'prompt'); this.promptEl.hidden = true;
    this.top = el('div', 'slot slot-top');
    this.dock = el('div', 'dock');
    this.corners = { br: el('div', 'btns br'), bl: el('div', 'btns bl'), bc: el('div', 'btns bc'), tr: el('div', 'btns tr'), tl: el('div', 'btns tl') };
    this.toastEl = el('div', 'toast');
    this.el.append(this.promptEl, this.top, this.dock, ...Object.values(this.corners), this.toastEl);
    ui.root.append(this.el);
    scope.onCancel(() => { stopSpeaking(); this.el.remove(); });
  }
  get auto() { return this.ui.auto; }

  /* ---------------- Voice ---------------- */

  // Reads text aloud (if Read to me is on). Resolves when the voice has finished, so `await ctx.say(...)` paces a
  // scene; without the await it just talks while things carry on.
  say(text) {
    if (!text) return Promise.resolve();
    // (&voicecheck: tests log any line that would fall back to the tablet's own voice)
    if (this.ui.voiceCheck) missingClips(text).then(m => { if (m.length) console.warn('[voice] no clip: ' + JSON.stringify(m)); });
    const n = words(text);
    if (this.auto) return this.scope.wait(0.05);
    if (store.get('voice') === false) return this.scope.wait(Math.min(2.4, 0.5 + n * 0.2));
    return this.scope.promise(res => {
      let done = false;
      const fin = () => { if (!done) { done = true; res(); } };
      speak(text, { onend: fin });
      this.scope.wait(Math.min(16, 1.5 + n * 0.55)).then(fin);        // never hang if the voice does not report its end
    });
  }
  hush() { stopSpeaking(); }
  _sayBtn(text) {
    const b = el('button', 'say', ICON.speaker); b.setAttribute('aria-label', 'Read aloud');
    onTap(b, () => { sfx('tap'); speak(text); });
    return b;
  }
  _who(who) { return who && FACE[who] ? el('div', 'who', FACE[who]) : null; }
  _show(card) { this.dock.replaceChildren(card); requestAnimationFrame(() => card.classList.add('in')); }
  _hide(card) { card.classList.remove('in'); card.classList.add('out'); this.scope.wait(0.2).then(() => card.remove()); setTimeout(() => card.remove(), 400); }

  /* ---------------- Cards ---------------- */

  // A story card with a Next button. Resolves when the button is tapped.
  // opts: { title, who ('santa' | 'elf' | 'finn' | 'zeb' | 'daddy' | 'mum' | 'reindeer'), button, speak (default true), kind }
  card(text, opts = {}) {
    const { title, who, button = 'Next', speak: read = true, kind = '', source } = opts;
    const card = el('div', `card ${kind}`), body = el('div', 'body');
    const w = this._who(who); if (w) card.append(w);
    if (title) body.append(el('div', 'ttl', title));
    const p = el('p', 'txt'); p.textContent = text; body.append(p);
    if (source) { const a = el('a', 'src'); a.href = source; a.target = '_blank'; a.rel = 'noopener'; a.textContent = 'Source: ' + new URL(source).hostname.replace(/^www\./, ''); body.append(a); }
    const row = el('div', 'row'), next = el('button', 'btn primary', `<span>${button}</span>${ICON.next}`);
    row.append(this._sayBtn(text), next); body.append(row);
    card.append(body);
    this._show(card);
    if (read) this.say((title && opts.sayTitle ? title + '. ' : '') + text);
    return this.scope.promise(res => {
      let done = false;
      const go = () => { if (done) return; done = true; sfx('tap'); stopSpeaking(); this._hide(card); res(); };
      onTap(next, go);
      if (this.ui.takeAuto()) this.scope.wait(0.15).then(go);
    });
  }
  // A "Did you know?" card: one true thing about the Arctic, with where it comes from in small print.
  fact(text, opts = {}) { return this.card(text, { title: 'Did you know?', who: 'reindeer', kind: 'fact', button: 'Wow!', ...opts }); }

  // A question. choices: numbers, strings or { label, value, html, sub }. Resolves with the value picked.
  // opts: { title, who, zeb (two or three huge buttons for Zeb), speak, cols, auto (the value tests should pick) }
  ask(text, choices, opts = {}) {
    const { card, buttons } = this._question(text, choices, opts);
    return this.scope.promise(res => {
      let done = false;
      const pick = (c, b) => { if (done) return; done = true; sfx('pop'); stopSpeaking(); b.classList.add('picked'); this.scope.wait(0.25).then(() => { this._hide(card); res(c.value); }); };
      buttons.forEach(([c, b]) => onTap(b, () => pick(c, b)));
      if (this.ui.takeAuto()) this.scope.wait(0.2).then(() => { const i = Math.max(0, buttons.findIndex(([c]) => c.value === opts.auto)); pick(...buttons[i]); });
    });
  }
  // A question with one right answer. Wrong picks are never called wrong: the button dims, onWrong(value, tries)
  // can show what that answer would look like, and the child tries again. Resolves { tries } once it is right.
  // opts as for ask(), plus { onWrong: async (value, tries) => {}, help: async (taps) => {}, praise (default true) }
  quiz(text, choices, correct, opts = {}) {
    const { card, buttons, helpBtn } = this._question(text, choices, { ...opts, help: !!opts.help });
    return this.scope.promise(res => {
      let tries = 0, busy = false, done = false, helps = 0;
      const lock = on => { busy = on; card.classList.toggle('busy', on); };
      const pick = async (c, b) => {
        if (busy || done || b.disabled) return;
        tries++;
        if (c.value === correct) {
          done = true; sfx('ding'); stopSpeaking(); b.classList.add('yes');
          if (opts.praise !== false) this.toast(PRAISE[Math.floor(Math.random() * PRAISE.length)]);
          await this.scope.wait(0.7);
          this._hide(card); res({ tries });
        } else {
          sfx('nope'); b.classList.add('no'); b.disabled = true; lock(true);
          if (opts.onWrong) await opts.onWrong(c.value, tries);
          lock(false);
          if (this.auto) auto();
        }
      };
      buttons.forEach(([c, b]) => onTap(b, () => pick(c, b)));
      if (helpBtn) onTap(helpBtn, async () => { if (busy || done) return; sfx('tap'); lock(true); await opts.help(++helps); lock(false); });
      let wronged = false;
      const auto = () => this.scope.wait(0.2).then(() => {
        const right = buttons.find(([c]) => c.value === correct), wrong = buttons.find(([c, b]) => c.value !== correct && !b.disabled);
        if (this.auto === 'wrong' && !wronged && wrong) { wronged = true; pick(...wrong); } else if (right) pick(...right);
      });
      if (this.ui.takeAuto()) auto();
    });
  }
  _question(text, choices, opts) {
    const { title, who, zeb, speak: read = true, cols } = opts;
    const card = el('div', `card q ${zeb ? 'zebq' : ''}`), body = el('div', 'body');
    const w = this._who(zeb ? 'zeb' : who); if (w) card.append(w);
    if (title || zeb) body.append(el('div', 'ttl', title || "Zeb's turn"));
    if (text) { const p = el('p', 'txt'); p.textContent = text; body.append(p); }
    const row = el('div', 'choices'); if (cols) row.style.setProperty('--cols', cols);
    const buttons = choices.map(choiceOf).map(c => {
      const b = el('button', 'choice', c.html || `<span>${c.label}</span>${c.sub ? `<small>${c.sub}</small>` : ''}`);
      if (c.color) b.style.setProperty('--c', c.color);
      row.append(b);
      return [c, b];
    });
    body.append(row);
    const tools = el('div', 'tools');
    if (text) tools.append(this._sayBtn(text));
    let helpBtn = null;
    if (opts.help) { helpBtn = el('button', 'btn ghost help', `${ICON.help}<span>Help</span>`); tools.append(helpBtn); }
    body.append(tools);
    card.append(body);
    this._show(card);
    if (read && text) this.say(text);
    return { card, buttons, helpBtn };
  }
  clearDock() { this.dock.replaceChildren(); }

  /* ---------------- Prompts, ribbons, toasts ---------------- */

  // The instruction at the top while the child plays in the scene. prompt(null) hides it.
  prompt(text, opts = {}) {
    const p = this.promptEl;
    if (!text) { p.hidden = true; return; }
    p.hidden = false; p.className = 'prompt' + (opts.zeb ? ' zeb' : '');
    p.replaceChildren();
    const w = this._who(opts.zeb ? 'zeb' : opts.who); if (w) p.append(w);
    const s = el('span'); s.textContent = text; p.append(s, this._sayBtn(text));
    p.classList.remove('pop'); void p.offsetWidth; p.classList.add('pop');
    if (opts.speak !== false) this.say(text);
  }
  // Announces Zeb's turn with a big blue ribbon, then leaves a small one up until .end() is called.
  async zebTurn(text) {
    sfx('jingle');
    const splash = el('div', 'zebsplash', `${FACE.zeb}<span>Zeb's turn!</span>`);
    this.el.append(splash);
    requestAnimationFrame(() => splash.classList.add('in'));
    const said = this.say("Zeb's turn!");
    await this.scope.wait(this.auto ? 0.1 : 1.3);
    await said;
    splash.remove();
    const tag = el('div', 'zebtag', `${FACE.zeb}<span>Zeb's turn</span>`);
    this.el.append(tag);
    if (text) this.prompt(text, { zeb: true });
    return { end: () => { tag.remove(); this.prompt(null); } };
  }
  toast(text, sec = 1.4) {
    const t = this.toastEl;
    t.textContent = text; t.classList.remove('show'); void t.offsetWidth; t.classList.add('show');
    this.scope.wait(sec).then(() => t.classList.remove('show'));
  }
  praise() { this.toast(PRAISE[Math.floor(Math.random() * PRAISE.length)]); sfx('ding'); }

  /* ---------------- Buttons and slots ---------------- */

  // A big button in a corner that stays until removed. opts: { icon (an ICON name or SVG text), pos ('br' | 'bl' |
  // 'bc' | 'tr' | 'tl'), kind ('primary' | 'white' | 'gold' | 'zeb' | 'green'), sub, onTap, round }
  // Returns { el, set(label), enable(bool), remove(), pulse() }.
  button(label, opts = {}) {
    const { icon, pos = 'br', kind = 'white', sub, round } = opts;
    const b = el('button', `big ${kind} ${round ? 'round' : ''}`);
    const draw = l => { b.innerHTML = `${icon ? (ICON[icon] || icon) : ''}<span>${l}</span>${sub ? `<small>${sub}</small>` : ''}`; };
    draw(label);
    (this.corners[pos] || this.corners.br).append(b);
    onTap(b, e => { sfx('tap'); opts.onTap && opts.onTap(e); });
    return { el: b, set: draw, enable: on => { b.disabled = !on; }, remove: () => b.remove(), pulse: () => { b.classList.remove('pulse'); void b.offsetWidth; b.classList.add('pulse'); } };
  }
  // A button that waits to be tapped once, then goes away.
  waitButton(label, opts = {}) {
    return this.scope.promise(res => {
      const h = this.button(label, { kind: 'primary', ...opts, onTap: () => { h.remove(); res(); } });
      if (this.ui.takeAuto()) this.scope.wait(0.15).then(() => { h.remove(); res(); });
    });
  }
  // An empty box for a game's own display (a number strip, a tally chart). pos: 'top' (under the prompt, centred)
  // or a corner name. Returns the element.
  slot(pos = 'top', cls = '') {
    const s = el('div', `box ${cls}`);
    (pos === 'top' ? this.top : this.corners[pos] || this.top).append(s);
    return s;
  }
}

/* ---------------- Screens outside the games ---------------- */

// The start card of a game: what it is, a level to pick, Play.
export function introCard(ui, scope, meta, level, onLevel) {
  const layer = ui.layer(scope);
  ui.title.hidden = true;                  // (the card carries the title while it is up)
  const card = el('div', 'card intro'), body = el('div', 'body');
  card.append(el('div', 'who patch', PATCH[meta.id] || PATCH.star));
  body.append(el('div', 'ttl', meta.title));
  const p = el('p', 'txt'); p.textContent = meta.blurb; body.append(p);
  const lv = el('div', 'levels');
  const names = ['Easy', 'Tricky', 'Super'];
  const btns = [1, 2, 3].map(n => {
    const b = el('button', 'lvl', `${ICON.flake.repeat(n)}<span>${names[n - 1]}</span>`);
    onTap(b, () => { level = n; draw(); sfx('tap'); onLevel && onLevel(n); });
    lv.append(b); return b;
  });
  const draw = () => btns.forEach((b, i) => b.classList.toggle('on', i + 1 === level));
  draw();
  const row = el('div', 'row'), play = el('button', 'btn primary', `<span>Play</span>${ICON.go}`);
  row.append(layer._sayBtn(meta.blurb), lv, play);
  body.append(row); card.append(body);
  layer._show(card);
  return scope.promise(res => {
    let done = false;
    const go = () => { if (done) return; done = true; sfx('tap'); stopSpeaking(); layer.el.remove(); ui.title.hidden = !ui.title.textContent; res(level); };
    onTap(play, go);
    if (ui.takeAuto()) scope.wait(0.15).then(go);
  });
}

// The end of a game: the patch, a favourite-part pick, one thing to talk about, and where to go next.
// Resolves 'again' or 'home'.
export function finishCard(ui, scope, meta, { first }) {
  const layer = ui.layer(scope);
  const wrap = el('div', 'finish'), card = el('div', 'card done');
  const badge = el('div', 'bigpatch', PATCH[meta.id] || PATCH.star);
  const body = el('div', 'body');
  body.append(el('div', 'ttl', first ? 'A new patch!' : 'You did it again!'));
  const p = el('p', 'txt'); p.textContent = `${meta.patch} patch`; p.classList.add('patchname'); body.append(p);
  const favQ = 'What was your favourite part?';
  body.append(el('div', 'sub', favQ));
  const favs = el('div', 'favs');
  (meta.favs || []).forEach(f => {
    const b = el('button', 'fav', `<span>${f}</span>`);
    onTap(b, () => { sfx('star'); favs.querySelectorAll('.fav').forEach(x => x.classList.toggle('on', x === b)); store.setFav(meta.id, f); });
    favs.append(b);
  });
  body.append(favs);
  if (meta.talk) { const t = el('div', 'talk', `<b>Talk about it:</b> `); const s = el('span'); s.textContent = meta.talk; t.append(s, layer._sayBtn(meta.talk)); body.append(t); }
  const row = el('div', 'row'), again = el('button', 'btn ghost', `${ICON.again}<span>Play again</span>`), home = el('button', 'btn primary', `<span>North Pole</span>${ICON.next}`);
  row.append(again, home); body.append(row);
  card.append(badge, body); wrap.append(card);
  const confetti = el('div', 'confetti'), cols = ['#f3c24f', '#cf332b', '#1f7d50', '#ffffff', '#f6a6b6', '#3b74d1'];
  for (let i = 0; i < 36; i++) { const c = el('i'); c.style.cssText = `left:${(i * 37 + 11) % 100}%;background:${cols[i % cols.length]};animation-delay:${(i % 9) * 0.12}s;animation-duration:${2.2 + (i % 5) * 0.35}s;transform:rotate(${i * 47}deg)`; confetti.append(c); }
  wrap.prepend(confetti);
  layer.el.append(wrap);
  requestAnimationFrame(() => card.classList.add('in'));
  sfx('fanfare');
  layer.say(`${first ? 'A new patch!' : 'You did it again!'} ${favQ}`);
  return scope.promise(res => {
    let done = false;
    const go = v => { if (done) return; done = true; sfx('tap'); stopSpeaking(); res(v); };
    onTap(again, () => go('again')); onTap(home, () => go('home'));
    if (ui.auto && !ui.holdAtPatch) scope.wait(0.3).then(() => go('home'));
  });
}
