// Every sentence the app can read aloud: each game's lines() plus its start-card blurb and talk question, and the
// lines the map and the patch screen say. dev/voice-build.html records them; tools/voice_pack.py bundles them.
// If a game's words change, run both again (clips that already exist are kept).
import { splitSentences, sentenceId, wordKey } from '../js/core/speak.js';
import { GAMES, EXTRAS } from '../js/games/index.js';

export function coreTexts() {
  const out = ["Zeb's turn!", 'A new patch!', 'You did it again!', 'What was your favourite part?', 'Ho ho ho!', 'Merry Christmas!',
    'You have every patch. Merry Christmas!', 'Play a game to earn a patch.',
    'Welcome to the North Pole! Father Christmas needs helpers. Tap a place to start.',
    'Every job is done, and the sleigh is ready for Christmas Eve. Thank you, Finn and Zeb. Merry Christmas!'];
  for (let n = 1; n <= 40; n++) out.push(`${n} ${n === 1 ? 'sleep' : 'sleeps'} until Christmas.`);
  for (let k = 1; k <= 6; k++) out.push(`You have ${k} ${k === 1 ? 'patch' : 'patches'}.`);
  return out;
}

// -> { sentences: [{ id, text, trays: [owners] }], words: [], collisions, games: [ids found] }
export async function allLines(base = '../') {
  const sents = new Map(), collisions = [], games = [], problems = [];
  const add = (text, owner) => {
    for (const s of splitSentences(text)) {
      const id = sentenceId(s), have = sents.get(id);
      if (have && have.text !== s) collisions.push([have.text, s]);
      if (!have) sents.set(id, { id, text: s, trays: [owner] });
      else if (!have.trays.includes(owner)) have.trays.push(owner);
    }
  };
  coreTexts().forEach(t => add(t, 'core'));
  for (const g of [...GAMES, ...EXTRAS]) {
    try {
      const mod = await import(`${base}js/games/${g.id}.js`);
      const texts = [...(mod.lines ? mod.lines() : []), mod.meta.blurb, mod.meta.talk];
      texts.filter(Boolean).forEach(t => add(t, g.id));
      games.push(g.id);
    } catch (e) { problems.push(`${g.id}: ${e.message}`); }
  }
  return { sentences: [...sents.values()], words: [], collisions, games, problems };
}
export { wordKey };
