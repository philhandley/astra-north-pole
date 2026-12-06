// The six games, in story order. Each lives in js/games/<id>.js and is loaded when first played.
// `at` is where its pin stands on the North Pole map ([x, y, z] in the map's world).
export const GAMES = [
  { id: 'igloo', title: 'Build an igloo', at: [-9.5, 2.9, 6.5] },
  { id: 'board', title: 'Snowboarding', at: [-14, 9.2, -18] },
  { id: 'elves', title: 'Help the elves', at: [-1.5, 6.4, -8.5] },
  { id: 'poo', title: 'Reindeer poo patrol', at: [13, 3.9, -4.5] },
  { id: 'load', title: 'Load the sleigh', at: [6.2, 2.3, 6.2] },
  { id: 'ride', title: 'Sleigh ride', at: [15.5, 9.4, -15] },
];
// Places to play with no patch to earn.
export const EXTRAS = [
  { id: 'build', title: 'Ice block yard', at: [12.2, 2.5, 8.6], free: true },
];
export const loadGame = id => import(`./${id}.js`);
