# Astra North Pole: working rules

A Christmas game for Finn (6, Year 2) and Zeb (3) to play together on a Samsung tablet with a grown-up, set at the
North Pole. Six jobs, each with some learning in it, a turn for Zeb, and a patch at the end. Mum and Daddy are in the
cast; Daddy shovels the reindeer poo (Phil asked for exactly that).

Read `ENGINE.md` before touching a game: it is the contract every game follows. `js/games/igloo.js` is the reference.

## The six jobs
| id | Job | Learning | Zeb's turn |
|---|---|---|---|
| igloo | Build an igloo | how many more make the ring (bonds to 10 and 20) | three snowballs for a snowman; pops the top block on |
| board | Snowboarding | counting in 2s, 5s, 10s, 3s; quarter, half and whole turns | the 3, 2, 1 starter |
| elves | Help the elves | names, faces and corners of 3D shapes; nets | finishing a red-green paper chain |
| poo | Reindeer poo patrol | tally charts and pictograms: most, fewest, how many more | which poo is the biggest, the smallest |
| load | Load the sleigh | tens and ones (sacks of ten, single presents) | counting carrots for the reindeer |
| ride | Sleigh ride | doubles, near doubles and adding within 20, matched to house numbers | sleigh bells; counting the reindeer |

There is also the **ice block yard** (`js/games/build.js`, `meta.free`): free building with ice and snow blocks, no
patch and no end, saved on the tablet. Phil asked for it as "a freestyle / Minecraft type area to make igloos and
things with ice blocks".

## The look (from the audit Phil asked for on 1 Dec 2026)
- It is the polar night: moods are deliberately dim (`bluehour` hemi 1.3, sun 1.6) so lamps, windows and fairy
  lights carry the warmth. Do not brighten a scene to fix readability; add a lamp (`kit.lamp`, `kit.lightPool`).
- Landscape views show the sky: horizon about 15 to 25 % from the top, action in the upper two thirds (cards cover
  the bottom third). Upright tablets get their own closer view (`ctx.world.w < ctx.world.h`).
- A game ends on a hero shot of the finished thing, held about two seconds; the patch card then docks at the bottom
  over it with confetti.
- People: Mum is blonde with a plum coat and cream bobble hat; Daddy is clean-shaven (Phil asked for no beard), in a
  green parka, rust beanie and wellies, with a big red clothes peg on his nose in the poo game; Finn has the red
  bobble hat, Zeb the blue one.
- Touch targets are at least about 60 px on the tablet. Nothing passes through anything else: route walks round
  the reindeer.

## Hard constraints of this machine
- No Node.js and no npm. No build step, bundler or framework that needs one.
- Python 3.12 with Pillow. git with Git Credential Manager; no `gh`.
- Headless Chrome and Edge for tests. The Bash tool mangles backslashes in heredocs: write files with the Write and
  Edit tools, and run patch scripts from files.

## Technical rules
- Plain HTML, CSS and ES-module JavaScript. three.js 0.170.0 from jsDelivr through the import map; every add-on
  imported is precached by the service worker (tools/build_sw.py finds them).
- Relative paths everywhere (the site lives under a GitHub Pages sub-path).
- `localStorage` only (key `astranorth.v1`). No backend, accounts, analytics or third-party scripts beyond three.js
  and Google Fonts.
- Everything is drawn in code: no image or model files, no emoji in the interface (SVG icons in js/core/icons.js).
- Tablet budget: about 150k triangles and 150 draw calls a scene, device pixel ratio capped at 1.5, the render loop
  pauses when the page is hidden.
- All sister apps share one site, so the service worker only clears caches starting `astranorth-`, the manifest id
  is `/astra-north-pole/`, and the app has its own Install button (the tablet's menu says "already installed").

## Content rules
- Finn is six, Zeb is three. Mostly play; the maths is the game, not a quiz bolted on.
- Never show or say an answer just before asking for it.
- Nothing is marked wrong. Show what the answer would do, then offer another go. No scores, no lives.
- Nobody is hurt or in danger.
- One to three short sentences per card, read aloud, with a speaker button. British English, "Father Christmas".
- Facts are true and carry a source URL. In December the Sun never rises at the North Pole: scenes are moonlit.
- Do not use the name Rudolph (it is not out of copyright). The reindeer names come from the 1823 poem.

## Testing
- `python tools/serve.py 8900` is the local server (no-cache). The browser-pane launch config "northpole" lives in
  `C:\1 Astra Nova - Finn\.claude\launch.json`.
- `bash tools/shot.sh <name> "<path-and-query>" [W,H] [max-seconds]` takes a headless Chrome screenshot and prints
  console lines. Address switches are listed at the top of js/main.js and in ENGINE.md.
- `dev/cast.html?view=cast|props|sleigh|igloo|walk`, `dev/people.html` and `dev/reindeer.html` show the models.
- A game is done when `?play=<id>&auto&fast=8` and `&auto=wrong` both reach `[np] patch <id> level N` in the console
  at levels 1, 2 and 3 with no errors.
- Run `python tools/build_sw.py` after any change, before committing. Offline test: `python tools/slowserve.py 8901`
  then `bash tools/swtest.sh` (headless Edge; headless Chrome fails service-worker cache writes on this PC).
