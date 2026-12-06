// Build an igloo with Father Christmas.
// Maths: how many more make the ring (number bonds within 10 at level 1, within 20 at levels 2 and 3).
// The igloo goes up one ring at a time. Father Christmas lays some blocks of a ring, Finn says how many more it
// needs, and the blocks fly in. A wrong number is shown, not marked: too few leaves a gap, too many tumble off.
// Zeb's turns: three snowballs for a snowman (count 1, 2, 3), and popping the last block on top.
// Test switches: ?play=igloo&level=2&auto (or auto=wrong) &fast=4 &seed=3 &debugring=3 (start at that ring).
import * as THREE from 'three';

export const meta = {
  id: 'igloo',
  title: 'Build an igloo',
  blurb: 'Father Christmas needs a snow house. Work out how many more blocks finish each ring.',
  patch: 'Igloo Builder',
  favs: ['Working out the blocks', "Zeb's snowman", 'Popping the top on'],
  talk: 'Why do the rings get smaller as the igloo gets taller?',
};

// Blocks in each ring, bottom to top, and how many Father Christmas lays first (a range to pick from).
const PLANS = {
  1: [{ n: 10, laid: [4, 7] }, { n: 8, laid: [3, 6] }, { n: 6, laid: [2, 4] }, { n: 5, laid: [1, 3] }],
  2: [{ n: 20, laid: [12, 17] }, { n: 16, laid: [9, 13] }, { n: 12, laid: [6, 9] }, { n: 8, laid: [3, 5] }],
  3: [{ n: 20, laid: [4, 9] }, { n: 18, laid: [5, 9] }, { n: 14, laid: [3, 8] }, { n: 11, laid: [2, 7] }],
};
const WORDS = ['One', 'Two', 'Three', 'Four', 'Five'];
const R = 2.2;

// Every sentence this game can say, for recording the voice.
export function lines() {
  const out = new Set([
    "Brrr! Father Christmas needs a snow house to keep warm.", "Let's build an igloo, one ring of blocks at a time.",
    'How many more do we need?', 'They do not all fit.', 'Count the empty spaces.', 'Count with me.',
    "Zeb's turn!", 'Zeb, we need 3 snowballs.', 'Tap the snow!', '3 snowballs make a snowman!', 'Zeb, tap the top block to pop it on!',
    'The igloo is finished!', "Let's go inside.",
    'Snow is full of tiny pockets of air. They keep the warm in, like a puffy coat.',
    'People of the Arctic, the Inuit, built snow houses like this. Their word for house is iglu.',
    ...WORDS.slice(0, 3).map(w => w + '.'),
  ]);
  for (const plan of Object.values(PLANS)) for (const { n, laid } of plan) {
    out.add(`This ring needs ${n} blocks.`);
    for (let k = laid[0]; k <= laid[1]; k++) { out.add(`Father Christmas put down ${k}.`); out.add(`${k} and ${n - k} make ${n}.`); }
  }
  for (let v = 1; v <= 20; v++) { out.add(`${v} more leaves a gap.`); out.add(`${v} is too many.`); }
  return [...out];
}

export async function play(ctx) {
  const { kit, root, ui, rand } = ctx;
  ctx.mood('bluehour');
  ctx.shadows(0, 0, 14);
  // On a wide screen we look across the site so the trees and sky show; upright, down onto it so it fills the height.
  const tall = () => ctx.world.w < ctx.world.h;
  const V = (p, t) => (tall() ? [[p[0], p[1] + 6.5, p[2] - 2.5], [t[0], t[1] - 0.9, t[2] + 0.9]] : [p, t]);
  ctx.view(...V([0, 5.4, 14.2], [0, 1.25, 0.2]), 38);

  /* ----- The place ----- */
  root.add(kit.snowGround({ flatR: 16 }), kit.mountains({ r: 170, h: 30 }));
  const Rr = kit.rng(8), trees = [];
  for (let i = 0; i < 40; i++) { const a = -1.4 + Rr() * 2.8, d = 15 + Rr() * 30; trees.push({ x: Math.sin(a) * d, z: -Math.cos(a) * d + 2, h: 2.6 + Rr() * 3.2, rot: Rr() * 6 }); }
  root.add(kit.forest(trees));
  const shop = kit.cabin(); shop.position.set(-11, 0, -10); shop.rotation.y = 0.5; root.add(shop); ctx.smoke(shop, shop.userData.chimney);
  for (const [x, z] of [[-6.5, -2], [6.8, -3]]) { const l = kit.lamp(); l.position.set(x, 0, z); root.add(l); }
  // A circle marked in the snow where the igloo will stand, and the pile of cut blocks.
  const ring0 = new THREE.Mesh(new THREE.RingGeometry(R - 0.14, R + 0.14, 48).rotateX(-Math.PI / 2), kit.mat('#cfdcf6'));
  ring0.position.y = 0.012; root.add(ring0);
  const PILE = new THREE.Vector3(4.6, 0.3, 1.6), pile = new THREE.Group();
  for (const [x, y, z, r] of [[0, 0, 0, 0.2], [0.75, 0, 0.3, -0.3], [-0.5, 0, 0.6, 0.5], [0.2, 0.42, 0.25, 0.1], [0.5, 0.84, 0.3, 0.4]]) {
    const b = new THREE.Mesh(kit.rbox(0.8, 0.4, 0.45, 0.05), kit.mat('#eef5ff')); b.position.set(x, y + 0.2, z); b.rotation.y = r; b.castShadow = true; pile.add(b);
  }
  pile.position.set(PILE.x, 0, PILE.z); root.add(pile);
  const igloo = new THREE.Group(); root.add(igloo);

  /* ----- The cast ----- */
  const santa = ctx.figure('santa', { at: [-4.2, 2.2], face: 1.1 });
  const finn = ctx.figure('finn', { at: [3.4, 2.7], face: -0.7 });
  const mum = ctx.figure('mum', { at: [-5.2, 3.2], face: 0.9 }), zeb = ctx.figure('zeb', { at: [-4.1, 4.1], face: 0.9 });

  await ui.card("Brrr! Father Christmas needs a snow house to keep warm. Let's build an igloo, one ring of blocks at a time.", { who: 'santa', button: "Let's build" });

  /* ----- Blocks ----- */
  // A block flies from the pile to its place in the wall (or to `to`), with a thud of snow.
  const fly = async (b, to = b.userData.home, sec = 0.42, quiet = false) => {
    if (!b.parent) igloo.add(b);
    b.visible = true;
    await ctx.hop(b, to, ctx.auto ? 0.06 : sec, 1.6);
    if (!quiet) { ctx.sfx('thud'); ctx.puff(b.getWorldPosition(new THREE.Vector3()), { n: 4, size: 0.12, life: 0.4 }); }
  };
  const toPile = b => ctx.hop(b, PILE, ctx.auto ? 0.05 : 0.35, 1.4).then(() => { b.visible = false; });
  // Numbers that float up over a block while we count.
  const floatNum = (n, at) => {
    const l = kit.label(n, { h: 0.5, color: '#14254a', bg: '#f3c24f', round: 1 }); l.position.copy(at); root.add(l);
    ctx.tween(1.1, (e, k) => { l.position.y = at.y + e * 0.7; l.material.opacity = 1 - Math.max(0, k - 0.6) / 0.4; }, 'out').then(() => { root.remove(l); l.geometry.dispose(); l.material.map.dispose(); l.material.dispose(); });
  };

  const plan = PLANS[ctx.level] || PLANS[1], first = Math.min(3, Math.max(0, (+ctx.params.get('debugring') || 1) - 1));
  for (let ring = 0; ring < plan.length; ring++) {
    const { n, laid } = plan[ring], k = rand.int(laid[0], laid[1]), need = n - k;
    const blocks = Array.from({ length: n }, (_, i) => { const b = kit.iglooBlock(R, ring, i, n); b.visible = false; b.position.copy(PILE); return b; });
    // Father Christmas builds from the back, so the gap is at the front where we can see it.
    const front = b => Math.abs(Math.atan2(Math.sin(b.userData.azimuth), Math.cos(b.userData.azimuth)));
    const order = [...blocks].sort((a, b) => front(b) - front(a)), his = order.slice(0, k), gap = order.slice(k).sort((a, b) => Math.sin(a.userData.azimuth) - Math.sin(b.userData.azimuth));
    if (ring < first) { for (const b of blocks) { igloo.add(b); b.visible = true; b.position.copy(b.userData.home); } continue; }
    ctx.flyTo(...V([0, 5.4 + ring * 0.4, 14.2], [0, 1.25 + ring * 0.25, 0.2]), 0.8);
    ui.prompt(`This ring needs ${n} blocks.`, { who: 'santa' });
    santa.setPose('point');
    for (const b of his) { await fly(b, b.userData.home, 0.3); }
    santa.setPose('stand');
    await ctx.wait(0.3);

    // Ghost blocks show the empty spaces (Help), or what a wrong number would look like.
    const ghosts = gap.map((b, gi) => { const g = new THREE.Mesh(b.geometry, new THREE.MeshBasicMaterial({ color: gi % 2 ? '#a5c8ff' : '#4f8df0', transparent: true, opacity: 0.3, depthWrite: false })); g.position.copy(b.userData.home); igloo.add(g); return g; });
    const showGhosts = on => ghosts.forEach(g => { g.visible = true; g.material.opacity = on ? 0.62 : 0.3; });
    const others = ctx.rand.shuffle([need - 1, need + 1, need + 2, need - 2, need + 10, need - 10].filter(v => v > 0 && v <= n && v !== need)).slice(0, 2);
    const choices = ctx.rand.shuffle([need, ...others]).sort((a, b) => a - b);
    await ui.quiz(`Father Christmas put down ${k}. How many more do we need?`, choices, need, {
      who: 'santa',
      help: async taps => {
        showGhosts(true);
        if (taps === 1) { await ctx.say('Count the empty spaces.'); return; }
        ctx.say('Count with me.');
        for (let i = 0; i < gap.length; i++) { ctx.sfx('count'); floatNum(i + 1, gap[i].userData.home.clone().add(new THREE.Vector3(0, 0.5, 0.4))); await ctx.wait(0.45); }
      },
      onWrong: async v => {
        showGhosts(false);
        if (v < need) {
          const some = gap.slice(0, v);
          for (const b of some) await fly(b, b.userData.home, 0.22);
          showGhosts(true); some.forEach((b, i) => { ghosts[i].visible = false; });
          await ctx.say(`${v} more leaves a gap.`);
          await ctx.wait(0.3);
          showGhosts(false);
          await Promise.all(some.map(toPile));
        } else {
          // Fill the gap, then the extra blocks have nowhere to go: they bounce off the wall and tumble down.
          ghosts.forEach(g => { g.visible = false; });
          const extra = Array.from({ length: Math.min(4, v - need) }, (_, i) => { const b = new THREE.Mesh(kit.rbox(0.7, 0.38, 0.42, 0.05), kit.mat('#eef5ff')); b.castShadow = true; b.position.copy(PILE); igloo.add(b); return b; });
          for (const b of gap) await fly(b, b.userData.home, 0.18);
          for (let i = 0; i < extra.length; i++) {
            const top = new THREE.Vector3(Math.sin(i - 1) * 0.8, Math.sin(kit.IGLOO_EDGES[ring + 1]) * R + 0.3, Math.cos(kit.IGLOO_EDGES[ring + 1]) * R + 0.2);
            await ctx.hop(extra[i], top, 0.3, 1.2); ctx.sfx('boing');
            ctx.hop(extra[i], [-1.2 + i * 0.9, 0.2, R + 1.3 + (i % 2) * 0.5], 0.45, 0.9);
            ctx.tween(0.45, e => { extra[i].rotation.x = e * 3; });
          }
          await ctx.say(`${v} is too many. They do not all fit.`);
          await ctx.wait(0.2);
          await Promise.all([...gap.map(toPile), ...extra.map(b => ctx.hop(b, PILE, 0.3, 1).then(() => igloo.remove(b)))]);
          showGhosts(false);
        }
      },
    });
    ui.prompt(null);
    ghosts.forEach(g => { igloo.remove(g); g.material.dispose(); });
    // Right: the blocks fly in while we count on from what was already there.
    finn.setPose('cheer');
    for (let i = 0; i < gap.length; i++) { await fly(gap[i], gap[i].userData.home, 0.26); floatNum(k + i + 1, gap[i].userData.home.clone().add(new THREE.Vector3(0, 0.45, 0.4))); ctx.sfx('count'); }
    const bond = ui.slot('top'); bond.innerHTML = `<span style="font-size:2rem">${k} + ${need} = ${n}</span>`;
    await ctx.say(`${k} and ${need} make ${n}.`);
    await ctx.wait(0.5);
    bond.remove(); finn.setPose('stand');

    // Zeb's snowman, after the second ring.
    if (ring === 1) await snowman();
  }

  /* ----- Zeb's snowman: three taps, three snowballs ----- */
  async function snowman() {
    await ctx.flyTo([-1.2, 3.4, 11.6], [-1.6, 1.15, 3.4], 0.9);
    const z = await ui.zebTurn('Zeb, we need 3 snowballs. Tap the snow!');
    zeb.setPose('point');
    const heap = kit.snowMound(0.9, 0.55); heap.position.set(-1.9, 0, 4.4); root.add(heap);
    await ctx.popIn(heap, 0.3);
    const sizes = [0.42, 0.32, 0.22], balls = [], spot = new THREE.Vector3(-2.3, 0, 3.5);
    for (let i = 0; i < 3; i++) {
      await ctx.tapObject([heap]);
      ctx.sfx('crunch'); ctx.puff(heap.position.clone().setY(0.5), { n: 5, size: 0.14 });
      heap.scale.multiplyScalar(0.86);
      const b = new THREE.Mesh(kit.sph(sizes[i], 16, 12), kit.mat('#ffffff')); b.castShadow = true; b.position.copy(heap.position).setY(sizes[i]); root.add(b); balls.push(b);
      ctx.hop(b, [-0.6 + i * 0.85, sizes[i], 4.9], ctx.auto ? 0.05 : 0.45, 0.6);
      await ctx.say(WORDS[i] + '.');
    }
    zeb.setPose('cheer'); mum.gesture('clap', 2);
    // The three snowballs stack up into a snowman.
    let y = 0;
    for (let i = 0; i < 3; i++) { await ctx.hop(balls[i], [spot.x, y + sizes[i] * 0.92, spot.z], 0.35, 0.7); ctx.sfx('thud'); y += sizes[i] * 1.75; }
    const dressed = kit.snowman(0.62); dressed.position.set(spot.x, 0, spot.z); dressed.rotation.y = 0.45; root.add(dressed);
    for (const b of balls) root.remove(b);
    ctx.popIn(dressed, 0.3);
    ctx.sfx('sparkle'); ctx.burst(new THREE.Vector3(spot.x, 1.4, spot.z), { n: 16, star: true, speed: 2.5 });
    await ctx.say('3 snowballs make a snowman!');
    await ctx.wait(0.6);
    z.end(); zeb.setPose('stand'); ctx.popOut(heap);
    await ctx.flyTo(...V([0, 6.2, 14.2], [0, 1.75, 0.2]), 0.9);
  }

  /* ----- The top block: Zeb's turn again ----- */
  await ctx.flyTo(...V([0, 5.8, 14.2], [0, 2.0, 0.2]), 0.8);
  const cap = kit.iglooCap(R); igloo.add(cap);
  cap.position.set(2.9, 0.5, 2.6);
  await ctx.popIn(cap, 0.3);
  const zt = await ui.zebTurn('Zeb, tap the top block to pop it on!');
  const wob = ctx.every((dt, t) => { cap.rotation.z = Math.sin(t * 5) * 0.12; cap.position.y = 0.5 + Math.abs(Math.sin(t * 3)) * 0.15; });
  await ctx.tapObject([cap]);
  wob(); cap.rotation.z = 0;
  ctx.sfx('whoosh');
  await ctx.hop(cap, cap.userData.home, 0.7, 2.6);
  ctx.sfx('land'); ctx.shake(0.06, 0.3);
  ctx.burst(new THREE.Vector3(0, R + 0.6, 0), { n: 30, star: true, speed: 4 });
  zt.end();
  const porch = kit.iglooPorch(R); igloo.add(porch);
  await ctx.popIn(porch, 0.4);
  ctx.sfx('fanfare');
  ctx.flyTo(...V([0, 5.0, 15.2], [0, 1.1, 0.6]), 1.4);
  for (const f of [santa, finn, zeb, mum]) f.setPose('cheer');
  await ctx.say('The igloo is finished!');
  await ctx.wait(0.8);
  for (const f of [santa, finn, zeb, mum]) f.setPose('stand');
  await ui.fact('Snow is full of tiny pockets of air. They keep the warm in, like a puffy coat.', { source: 'https://en.wikipedia.org/wiki/Igloo' });
  await ui.fact('People of the Arctic, the Inuit, built snow houses like this. Their word for house is iglu.', { source: 'https://en.wikipedia.org/wiki/Igloo', who: 'santa' });
}
