// What the app remembers on this tablet: patches earned, the level reached in each game, favourite parts and
// the sound switches. One localStorage entry; nothing leaves the device.
const KEY = 'astranorth.v1';
const blank = () => ({ patches: {}, level: {}, plays: {}, favs: {}, voice: true, sound: true, music: true });

let state = blank();
try { state = { ...blank(), ...JSON.parse(localStorage.getItem(KEY) || '{}') }; } catch (e) { /* private mode: keep going without saving */ }
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) { /* ignore */ } };

export const store = {
  get: k => state[k],
  set(k, v) { state[k] = v; save(); },
  level: id => Math.min(3, Math.max(1, state.level[id] || 1)),
  setLevel(id, n) { state.level[id] = Math.min(3, Math.max(1, n | 0)); save(); },
  hasPatch: id => !!state.patches[id],
  patchCount: () => Object.keys(state.patches).length,
  // A finished game: earns its patch, counts the play and offers the next level next time.
  finish(id, level) {
    const first = !state.patches[id];
    if (first) state.patches[id] = new Date().toISOString().slice(0, 10);
    state.plays[id] = (state.plays[id] || 0) + 1;
    if (level >= (state.level[id] || 1) && level < 3) state.level[id] = level + 1;
    save();
    return first;
  },
  plays: id => state.plays[id] || 0,
  setFav(id, what) { state.favs[id] = what; save(); },
  reset() { state = blank(); save(); },
};
