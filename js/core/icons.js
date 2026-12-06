// Pictures drawn as SVG: button icons, the little faces on cards, and the patches. No emoji (they look different
// on every tablet) and no image files.
const svg = (body, vb = '0 0 64 64') => `<svg viewBox="${vb}" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">${body}</svg>`;
const S = 'fill="none" stroke="currentColor" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"';

export const ICON = {
  home: svg(`<path ${S} d="M10 30 32 11l22 19M16 26v25h12V38h8v13h12V26"/>`),
  speaker: svg(`<path fill="currentColor" d="M8 25h11l14-12v38L19 39H8z"/><path ${S} d="M41 23c4 5 4 13 0 18M48 16c8 9 8 23 0 32"/>`),
  speakerOff: svg(`<path fill="currentColor" d="M8 25h11l14-12v38L19 39H8z"/><path ${S} d="m42 24 14 16M56 24 42 40"/>`),
  music: svg(`<path ${S} d="M24 46V16l26-6v30"/><circle cx="17" cy="46" r="7" fill="currentColor"/><circle cx="43" cy="40" r="7" fill="currentColor"/>`),
  musicOff: svg(`<path ${S} d="M24 46V16l26-6v30" opacity=".45"/><circle cx="17" cy="46" r="7" fill="currentColor" opacity=".45"/><circle cx="43" cy="40" r="7" fill="currentColor" opacity=".45"/><path ${S} d="M10 10l44 44"/>`),
  next: svg(`<path ${S} d="M14 32h34M36 18l14 14-14 14"/>`),
  again: svg(`<path ${S} d="M50 32a18 18 0 1 1-6-13"/><path ${S} d="M46 8v12H34"/>`),
  help: svg(`<circle cx="32" cy="32" r="23" ${S}/><path ${S} d="M24 25c0-11 16-11 16-1 0 6-8 6-8 13"/><circle cx="32" cy="46" r="3.4" fill="currentColor"/>`),
  check: svg(`<path ${S} d="m12 34 13 13 27-30"/>`),
  close: svg(`<path ${S} d="M16 16l32 32M48 16 16 48"/>`),
  install: svg(`<path ${S} d="M32 8v30M20 28l12 12 12-12M10 52h44"/>`),
  star: svg(`<path fill="currentColor" d="m32 5 8 17 19 2.5-14 13 3.7 18.5L32 47l-16.700 9 3.700-18.500-14-13 19-2.500z"/>`),
  flake: svg(`<g ${S} stroke-width="4"><path d="M32 6v52M9.500 19l45 26M9.500 45l45-26"/><path d="m25 11 7 7 7-7M25 53l7-7 7 7M10 28l9.500-2.500L17 16M54 36l-9.500 2.500L47 48M10 36l9.500 2.500L17 48M54 28l-9.500-2.500L47 16"/></g>`),
  bell: svg(`<path fill="currentColor" d="M32 6c-12 0-17 9-17 20 0 12-6 16-6 21h46c0-5-6-9-6-21 0-11-5-20-17-20z"/><circle cx="32" cy="53" r="6" fill="currentColor"/>`),
  grown: svg(`<circle cx="32" cy="20" r="11" fill="currentColor"/><path fill="currentColor" d="M10 58c0-14 10-22 22-22s22 8 22 22z"/>`),
  go: svg(`<path fill="currentColor" d="M18 10v44l36-22z"/>`),
  undo: svg(`<path ${S} d="M22 14 8 28l14 14"/><path ${S} d="M8 28h30a14 14 0 0 1 0 28H26"/>`),
};

/* ---------------- Faces for the cards ---------------- */

const face = (skin, parts) => svg(`<circle cx="32" cy="32" r="31" fill="#dfe9fb"/><circle cx="32" cy="37" r="17" fill="${skin}"/>${parts}
  <circle cx="25.500" cy="37" r="2.300" fill="#2a2523"/><circle cx="38.500" cy="37" r="2.300" fill="#2a2523"/>
  <circle cx="21" cy="43" r="3" fill="#f2a7a0" opacity=".8"/><circle cx="43" cy="43" r="3" fill="#f2a7a0" opacity=".8"/>`);
const smile = '<path d="M26 45c3.500 4 8.500 4 12 0" fill="none" stroke="#a9584c" stroke-width="2.400" stroke-linecap="round"/>';
const bobble = (c, hair) => `<path d="M14 33c0-7 6-9 18-9s18 2 18 9z" fill="${hair}"/><path d="M13 30c0-14 8-21 19-21s19 7 19 21z" fill="${c}"/><rect x="11" y="26" width="42" height="8" rx="4" fill="#fbf1dc"/><circle cx="32" cy="8" r="6" fill="#fbf1dc"/>`;
export const FACE = {
  finn: face('#f6d6c0', bobble('#cf332b', '#dc9a62') + smile + '<circle cx="28" cy="42" r=".9" fill="#c98d6b"/><circle cx="36" cy="42" r=".9" fill="#c98d6b"/><circle cx="32" cy="41" r=".9" fill="#c98d6b"/>'),
  zeb: face('#f6d6c0', bobble('#3b74d1', '#ecd08f') + smile),
  daddy: face('#f1cdb4', `<path d="M14 34c0-8 6-10 18-10s18 2 18 10z" fill="#5a3d2b"/><path d="M13 30c0-13 8-19 19-19s19 6 19 19z" fill="#c8642e"/><rect x="11" y="25" width="42" height="8" rx="4" fill="#b2552a"/>` + smile),
  mum: face('#f6d6c0', `<path d="M12 36c0-16 9-24 20-24s20 8 20 24v18c-4 2-6 0-7-4V34H19v16c-1 4-3 6-7 4z" fill="#ecc56e"/><path d="M14 29c0-12 8-18 18-18s18 6 18 18z" fill="#fbf1dc"/><rect x="12" y="24" width="40" height="7" rx="3.500" fill="#efe0c0"/><circle cx="32" cy="9" r="5.500" fill="#8a3d6b"/>` + smile),
  santa: face('#f6d6c0', `<path d="M13 31c0-14 8-21 19-21s19 7 19 21z" fill="#cf332b"/><path d="M44 14c8-2 12 4 12 12" fill="none" stroke="#cf332b" stroke-width="8" stroke-linecap="round"/><circle cx="56" cy="28" r="5" fill="#fff"/><rect x="10" y="26" width="44" height="9" rx="4.500" fill="#fff"/><path d="M15 41c0 14 8 21 17 21s17-7 17-21c-4 5-9 4-17 4s-13 1-17-4z" fill="#fff"/><path d="M22 45c4-4 8-3 10 0 2-3 6-4 10 0-4 4-8 3-10 1-2 2-6 3-10-1z" fill="#eef3fb"/><circle cx="32" cy="42" r="3" fill="#f0988e"/>`),
  elf: face('#f6d6c0', `<path d="M12 36l-8-7 11 1zM52 36l8-7-11 1z" fill="#f6d6c0"/><path d="M14 30C16 16 26 12 40 2c-2 9 6 16 10 28z" fill="#2f9a5a"/><circle cx="40" cy="3" r="3.500" fill="#f3c24f"/><rect x="11" y="26" width="42" height="7" rx="3.500" fill="#cf332b"/>` + smile),
  reindeer: svg(`<circle cx="32" cy="32" r="31" fill="#dfe9fb"/><path d="M22 22C14 20 10 12 12 5m6 12c-4-2-6-6-5-10M42 22c8-2 12-10 10-17m-6 12c4-2 6-6 5-10" fill="none" stroke="#c9b48a" stroke-width="4" stroke-linecap="round"/>
    <path d="M14 30l-9-4 7 10zM50 30l9-4-7 10z" fill="#8f5e40"/><ellipse cx="32" cy="36" rx="16" ry="18" fill="#8f5e40"/><ellipse cx="32" cy="46" rx="10" ry="9" fill="#f1e2c8"/>
    <circle cx="25" cy="34" r="2.600" fill="#2a2523"/><circle cx="39" cy="34" r="2.600" fill="#2a2523"/><ellipse cx="32" cy="43" rx="5" ry="3.800" fill="#3a2a26"/>`),
};

/* ---------------- Patches ---------------- */

const badge = (bg, rim, art) => svg(`<circle cx="60" cy="60" r="57" fill="${rim}"/><circle cx="60" cy="60" r="50" fill="${bg}"/>
  <circle cx="60" cy="60" r="45" fill="none" stroke="#ffffff" stroke-opacity=".6" stroke-width="2" stroke-dasharray="5 5"/>${art}`, '0 0 120 120');
export const PATCH = {
  igloo: badge('#2a4a94', '#f3c24f', `<path d="M24 82a36 36 0 0 1 72 0z" fill="#eef5ff"/><path d="M24 82a36 36 0 0 1 72 0M30 64h60M40 50h40M48 82V64M72 82V64M60 64V50M44 64V57M76 64V57" fill="none" stroke="#9fc0e8" stroke-width="2.500"/>
    <path d="M50 82a10 12 0 0 1 20 0z" fill="#ffb85c"/><circle cx="86" cy="34" r="3" fill="#fff"/><circle cx="34" cy="38" r="2" fill="#fff"/><circle cx="60" cy="26" r="2.500" fill="#fff"/>`),
  board: badge('#1f8f8c', '#f3c24f', `<path d="M22 86 92 40" stroke="#cf332b" stroke-width="15" stroke-linecap="round"/><path d="M22 86 92 40" stroke="#fbf1dc" stroke-width="15" stroke-linecap="round" stroke-dasharray="1 30" stroke-dashoffset="-14"/>
    <path d="m44 28 4 8.500 9.500 1.200-7 6.500 1.800 9.300L44 49l-8.300 4.500 1.800-9.300-7-6.500 9.500-1.200z" fill="#f3c24f"/><path d="M70 84c8-4 16-4 24 0" stroke="#fff" stroke-width="3" fill="none" stroke-linecap="round"/>`),
  elves: badge('#1f7d50', '#f3c24f', `<rect x="34" y="48" width="52" height="40" rx="5" fill="#cf332b"/><rect x="30" y="38" width="60" height="14" rx="4" fill="#e04a40"/><rect x="55" y="38" width="10" height="50" fill="#f3c24f"/>
    <path d="M60 38c-12-16-24-6-12 0zM60 38c12-16 24-6 12 0z" fill="#f3c24f"/>`),
  load: badge('#7b3fa0', '#f3c24f', `<path d="M38 50c-10 14-10 40 22 40s32-26 22-40c-6 4-12-2-22-2s-16 6-22 2z" fill="#cf332b"/><path d="M46 46c-4-8 2-14 14-14s18 6 14 14c-8-4-20-4-28 0z" fill="#e04a40"/><path d="M44 47c10-5 22-5 32 0" stroke="#f3c24f" stroke-width="4" fill="none" stroke-linecap="round"/>
    <circle cx="60" cy="70" r="13" fill="#fbf1dc"/><text x="60" y="76" font-family="Lexend, sans-serif" font-weight="700" font-size="16" text-anchor="middle" fill="#14254a">10</text>`),
  ride: badge('#14254a', '#f3c24f', `<circle cx="82" cy="40" r="17" fill="#fff6d8"/><path d="M26 70h38c8 0 12-6 12-14-2 8-8 8-12 6H40c-2-8-10-10-16-6 4 2 4 8 2 14z" fill="#cf332b"/><path d="M24 80h44c6 0 10-3 12-8" stroke="#f3c24f" stroke-width="3.500" fill="none" stroke-linecap="round"/><path d="M34 70v10M58 70v10" stroke="#f3c24f" stroke-width="3"/>
    <circle cx="30" cy="30" r="2" fill="#fff"/><circle cx="46" cy="22" r="1.500" fill="#fff"/><circle cx="22" cy="48" r="1.500" fill="#fff"/><circle cx="98" cy="70" r="1.500" fill="#fff"/>`),
  poo: badge('#3f6f52', '#f3c24f', `<path d="M36 84c-10 0-10-12 0-13-4-9 6-13 10-9 0-9 12-10 14-2 8-2 12 6 7 11 9 1 9 13-1 13z" fill="#8a5a3c"/><circle cx="46" cy="72" r="3" fill="#2a2523"/><circle cx="58" cy="72" r="3" fill="#2a2523"/><path d="M46 79c4 3 8 3 12 0" stroke="#2a2523" stroke-width="2.500" fill="none" stroke-linecap="round"/>
    <path d="M86 26 74 62" stroke="#c08a5a" stroke-width="5" stroke-linecap="round"/><path d="M68 60l14 5-3 16c-8 0-14-5-15-10z" fill="#aab4c8"/><path d="M40 44c2-4-2-6 0-10M52 40c2-4-2-6 0-10" stroke="#fff" stroke-width="2.500" fill="none" stroke-linecap="round" opacity=".8"/>`),
  star: badge('#cf332b', '#f3c24f', `<path d="m60 20 11 24 26 3.500-19 18 5 26-23-12.500L37 91.500l5-26-19-18 26-3.500z" fill="#f3c24f"/><path d="m60 34 6.500 14 15 2-11 10.500 3 15-13.500-7.300-13.500 7.300 3-15-11-10.500 15-2z" fill="#ffe9a8"/>`),
};
