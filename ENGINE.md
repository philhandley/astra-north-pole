# Astra North Pole: the game contract

A game is one ES module, `js/games/<id>.js`. It is loaded when its pin is tapped on the map. `js/games/igloo.js` is the
reference: read it first and copy its shape.

```js
export const meta = {
  id: 'igloo',                       // the same as the file name and its entry in js/games/index.js
  title: 'Build an igloo',
  blurb: 'One or two sentences for the start card.',
  patch: 'Igloo Builder',            // "<patch> patch" is shown at the end
  favs: ['Three short', 'favourite-part', 'choices'],
  talk: 'One open question for the grown-up and child to talk about afterwards.',
};
export function lines() { return [/* every sentence the game can pass to say(), prompt(), card(), quiz() ... */]; }
export async function play(ctx) { /* the whole game; return when it is finished */ }
```

The runner (`js/core/flow.js`) shows the start card (with the level picker), calls `play(ctx)`, then shows the patch,
the favourite-part picker and the talk question. A game never draws those itself and never shows a score.

## The one rule that makes leaving safe

A game is an async script. When the player taps Home half-way through, the game's Scope is stopped: every pending
`await ctx.…` simply never returns, and everything made through `ctx` is cleared. So:

- Wait ONLY with `ctx.wait / ctx.tween / ctx.until / ctx.promise` and the `ctx.ui` promises. Never `setTimeout`,
  `setInterval`, `requestAnimationFrame` or bare `new Promise` with DOM listeners.
- Put every 3D object under `ctx.root`. Put every DOM element inside an element from `ctx.ui.slot()`.
- Per-frame work goes in `ctx.every((dt, t) => {...})`. Anything else that needs undoing: `ctx.onCancel(fn)`.
- `try/finally` will not run on leaving. Do not rely on it.

Time is the world's clock, so `?fast=4` and the tests work. Never read `Date.now()` or `performance.now()` for game logic.

## ctx

| | |
|---|---|
| `ctx.THREE`, `ctx.kit` | three.js and the model kit (`js/core/kit.js`): colours `kit.C`, shapes, `Bag`, `label`, `glow`, snow, pines, cabin, stable, igloo pieces, sleigh, sack, present, lamp, snowman, fence, `burst`, `puff` |
| `ctx.root` | a `THREE.Group`; the game's whole scene goes in it |
| `ctx.level` | 1, 2 or 3 (Easy, Tricky, Super). Level 1 must suit a six-year-old in the autumn of Year 2 |
| `ctx.rand` | `rand()` 0..1, `rand.int(a, b)`, `rand.pick(list)`, `rand.shuffle(list)`. Use it instead of `Math.random` for anything that decides a question (`?seed=7` then repeats a run) |
| `ctx.params` | the page's URLSearchParams, for `debug…` switches |
| `ctx.auto` | truthy while a test is playing the game by itself (see Testing) |
| `ctx.wait(sec)`, `ctx.tween(sec, (eased, raw) => {}, ease)`, `ctx.until(() => bool)`, `ctx.every((dt, t) => {})` → off() | the clock. Eases: `lin in out inOut back bounce elastic` |
| `ctx.view(pos, target, fov)`, `ctx.flyTo(pos, target, sec, fov)` | the camera (arrays `[x, y, z]`). The view's target sits a tenth of the screen above centre, because cards cover the bottom third: compose the action in the upper two thirds |
| `ctx.mood(name, overrides)` | `'bluehour'` (default), `'moonlit'` (brighter), `'night'`, `'indoor'`. Overrides: any field of MOODS in world.js, e.g. `{ snow: 0, aurora: 0 }` |
| `ctx.shadows(x, z, half)` | where shadows are drawn; keep `half` as small as the scene allows (12 to 25) |
| `ctx.figure(kind, { at: [x, z], face, pose, parent, ...look })` | a person: `finn zeb daddy mum santa elf` (elf `look: 0..3`, daddy `peg: true`). Returns a `Figure` |
| `ctx.reindeer({ at, face, mode, harness, nose, name })` | a `Reindeer` |
| `ctx.say(text)` | read aloud; resolves when the voice finishes (await it to pace a scene, or don't) |
| `ctx.sfx(name)`, `ctx.music(name)` | sounds: `tap pop ding nope bell jingle jingles crunch thud whoosh swish carve plop squelch scoop boing sparkle star count tick munch snort fanfare land horn go`. Tunes: `jingle halls wish silent` (`ctx.music(null)` stops) |
| `ctx.pointer` | live touch: `x`, `y` from -1 to 1 across the screen (y up), `down` |
| `ctx.onTap((clientX, clientY) => {})` → off() | every press on the scene |
| `ctx.pick(x, y, objects)` → `{ object, point }` or null, `ctx.groundAt(x, y, height)` | what is under a screen point |
| `ctx.tapObject(objects, { auto })` | waits for a tap on one of the 3D objects; resolves with it |
| `ctx.hop(obj, to, sec, lift)`, `ctx.popIn(obj)`, `ctx.popOut(obj)`, `ctx.shake(amount, sec)`, `ctx.burst(at, opts)`, `ctx.puff(at, opts)`, `ctx.smoke(parent, at)` | small animations and effects |

### People and reindeer

`Figure` (js/core/people.js): `group`, `h` (height in metres), `hold` (carry point), `place(x, z, facing)`, `face(yaw)`,
`faceTo(x, z)`, `await walkTo(x, z, { speed, face })`, `setPose(name)`, `gesture(name, sec)`, `lookAt(x, y)`,
`carry(obj)`, `drop(obj, parent)`. A figure faces +z at heading 0. Poses: `stand wave cheer carry point clap sit ride
board crouch shovel push nose think hips hooray dance laugh` (people.js lists any newer ones at the top). Sitting
figures: their own origin is the seat surface.

`Reindeer` (js/core/reindeer.js): `group`, `place`, `walkTo`, `setMode(name)`: `idle graze gallop poo happy sit nod`.

Heights: Zeb 0.94 m, Finn 1.2, elf 1.02, Mum 1.7, Daddy 1.85, Father Christmas 1.9; a reindeer is 1.15 m at the shoulder.

## ctx.ui

Every text is read aloud when shown (unless Read to me is off) and has a speaker button.

- `await ui.card(text, { title, who, button })`: a story card with a Next button. `who` puts a face on it:
  `santa elf finn zeb daddy mum reindeer`.
- `await ui.fact(text, { source, who })`: a "Did you know?" card. Real facts only, with the `source` URL.
- `ui.prompt(text, { who })` / `ui.prompt(null)`: the instruction at the top while the child plays in the scene.
- `await ui.quiz(text, choices, correct, { who, help, onWrong })` → `{ tries }`: a question with one right answer.
  `choices` are numbers, strings or `{ label, value, html, sub }`. A wrong pick is never called wrong: its button dims,
  `await onWrong(value, tries)` shows what that answer would look like in the scene, and the child tries again.
  `help: async taps => {}` adds a Help button: tap 1 gives a clue that changes the picture, tap 2 shows how.
- `await ui.ask(text, choices, { zeb, auto })` → the value picked. For choices with no right answer, and Zeb's picks
  (`zeb: true` makes two or three huge buttons).
- `const z = await ui.zebTurn(text)` … `z.end()`: the blue "Zeb's turn!" ribbon. Every game has at least one.
- `ui.button(label, { icon, pos, kind, sub, round, onTap })` → `{ el, set, enable, remove, pulse }`: a big button in a
  corner (`br bl bc tr tl`); kinds `white primary gold green zeb`. `await ui.waitButton(label, opts)` waits for one tap.
- `ui.slot('top' | corner)` → a `<div>` for the game's own display (a number strip, a tally chart). Style it inline
  or with a `<style>` element appended inside it; use `rem` units (1 rem is 2 % of the screen's short side).
- `ui.toast(text)`, `ui.praise()`.

## Rules for the content

- Two children are playing: **Finn (6)** does the thinking; **Zeb (3)** gets a turn that cannot go wrong (tap the
  big thing, count to at most 5 with the voice counting along, pick the biggest, finish a red-green pattern).
- **Never show or say an answer just before asking for it.** No running totals, counters or labels that give away
  the number a question is about to ask. Count along up to the step before, then show "?". Help may reveal.
- Nothing is marked wrong and there is never a sad sound or a cross: show what the answer would do, then try again.
- No scores, timers that can be lost, lives, or anything that compares the two children.
- Nobody is hurt or in danger. Daddy may be exasperated; that is the joke.
- One to three short sentences per card. At most one number per sentence where you can (it also keeps the recorded
  voice small): "This ring needs 10 blocks." "Father Christmas put down 6."
- British English. "Father Christmas" (Santa is fine on a button). Copy says "the grown-up", not "Dad", except for
  the character Daddy.
- Facts must be true and carry a `source` URL. Do not use the name Rudolph.
- `lines()` must return every sentence the game can speak, with all its number variants.

## Budgets (a Samsung tablet)

About 150k triangles and 150 draw calls on screen, shadow pass included (measured on 2 Dec 2026 with `&stats`: games
54k to 130k triangles and 24 to 93 calls; the map 154k and 118). The world steps its quality down by itself if the
middle frame takes longer than 24 ms (js/core/world.js `QUALITY`), never below one drawn pixel per screen point.
`world.clearStage()` frees what a scene made, including each jointed figure's bone texture: keep everything a game
makes under `ctx.root` so it is freed too. Use `kit.Bag` to bake a model into one mesh, `kit.forest` for
trees, and shared materials from `kit.mat(hex)`. No per-frame allocation in `ctx.every` loops. No textures other
than `kit.label` text. Shadows: one light, already set up.

## Testing

The local server is `python tools/serve.py 8900` (no-cache). Open `http://localhost:8900/?play=<id>`.

Address switches: `&level=1..3`, `&skipintro`, `&fresh` (forget saved progress), `&mute`, `&seed=7`,
`&fast=4` (time runs faster), `&auto` (the game answers itself: cards continue, quizzes pick the right answer,
`tapObject` picks `opts.auto` or the first object, `waitButton` taps itself), `&auto=wrong` (each quiz gets one
wrong pick first, so `onWrong` runs), `&autostop=3` (after three automatic taps, stop and wait), `&fps` (frame rate,
triangles, draw calls, pixel ratio and quality level on screen), `&stats` (with `shot.sh`: logs the drawing cost of
the pictured frame), `&quality=0..3` (fix the drawing quality; otherwise it adapts to the tablet), `&noadapt`,
`&voicecheck` (logs any spoken line that has no recorded clip), `&newpatch=<id>` (the map as if that patch was just
earned).
Games that are steered (the snowboard, the sleigh) must steer themselves when `ctx.auto` is truthy.

Headless screenshots: `bash tools/shot.sh <name> "index.html?play=<id>&skipintro&fresh&mute&auto&autostop=2&fast=3&t=9"`
takes the picture after `t` seconds of game time and prints the page's console lines; the PNG goes to
`tools/shots/<name>.png`. A whole run to the patch: `&auto&fast=8&t=200` and look for the patch card. A game is done
when it runs to the patch at every level with `auto` and with `auto=wrong`, with no console errors, and its
screenshots look right at 1280 x 800 and 800 x 1280.
