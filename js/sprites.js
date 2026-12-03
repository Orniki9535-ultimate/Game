// Characters are drawn once with canvas paths into offscreen canvases, then blitted each frame.
const SPR_RES = 3, OUTLINE = '#2b1d14';
const NINJA_CRESTS = Object.fromEntries(Object.entries(MOON_SKILL_ICONS).map(([id, path]) => [id, new Path2D(path)]));
// Star (20x20) and left wing (24x16, tip at x=0, root at x=24). Shared by canvas (Path2D) and the HTML <symbol>s.
const STAR_D = 'M10 1.5l2.6 5.4 5.9.8-4.3 4.1 1 5.8L10 14.8l-5.2 2.8 1-5.8L1.5 7.7l5.9-.8z';
const WING_D = 'M24 7C20 1 11 0 1 1c3 1.5 5 2.6 6 3.6C4 4.6 2 5.2 0 6.6c3 .6 5 1.2 6.6 2.2C4.5 9 3 9.8 2 11.4c4 .4 7 .4 9.6-.4C10 12.6 9.6 14 10 15.6c6-1.4 11-4.4 14-8.6z';

function sprite(size, draw) {
  const c = document.createElement('canvas');
  c.width = c.height = size * SPR_RES;
  const x = c.getContext('2d');
  x.scale(SPR_RES, SPR_RES); x.translate(size / 2, size / 2);
  x.lineWidth = 1.6; x.strokeStyle = OUTLINE; x.lineJoin = 'round'; x.lineCap = 'round';
  draw(x);
  return c;
}
function shape(x, path, fill, stroke = true) {
  x.beginPath(); path(x); x.fillStyle = fill; x.fill(); if (stroke) x.stroke();
}
const circ = (cx, cy, r) => x => x.arc(cx, cy, r, 0, TAU);
const oval = (cx, cy, rx, ry, rot = 0) => x => x.ellipse(cx, cy, rx, ry, rot, 0, TAU);
const poly = (...pts) => x => { pts.forEach(([a, b], i) => i ? x.lineTo(a, b) : x.moveTo(a, b)); x.closePath(); };

const NINJA_OUTFITS = {
  'moon-fox': { band: '#263347', detail(x) {
    for (const side of [-1, 1]) for (let row = 0; row < 3; row++) sceneLine(x, '#843b28', 1, [[side * 8, 5 + row * 2], [side * 14, 3 + row * 3]]);
    shape(x, circ(17, 12, 6), '#38bdf8');
    sceneLine(x, '#ecfeff', 1.2, [[14, 13], [17, 8], [21, 11], [18, 15], [16, 13]]);
  } },
  'fog-crow': { band: '#242831', detail(x) {
    for (const side of [-1, 1]) {
      shape(x, circ(side * 6.5, 1, 2.8), '#ef4444');
      shape(x, circ(side * 6.5, 1, 1.2), '#1b1623', false);
    }
    for (const [cx, cy, r] of [[-9, 13, 3], [-6, 11, 3], [-3, 13, 2.5]]) shape(x, circ(cx, cy, r), '#be344a', false);
    shape(x, poly([-3, 6], [5, 7], [0, 11]), '#777b91');
  } },
  'volt-cat': { detail(x) {
    sceneLine(x, '#8747b9', 3.6, [[-13, 13], [-5, 15], [6, 15], [13, 12]]);
    sceneLine(x, '#ae7bdd', 2, [[2, 15], [9, 10], [13, 15], [7, 18], [2, 15], [10, 21]]);
    shape(x, poly([17, 2], [12, 10], [17, 10], [13, 18], [23, 8], [18, 8]), '#93e1ff');
  } },
  'seal-turtle': { back(x) {
    shape(x, oval(15, -9, 10, 13, -.45), '#c19459');
    shape(x, oval(12, -19, 5, 6, -.45), '#e2b97a');
    sceneLine(x, '#67443a', 2.8, [[9, -13], [16, -16], [23, -12]]);
  }, detail(x) {
    for (const side of [-1, 1]) shape(x, oval(side * 6.5, 1, 3.4, 3.9), '#52433f');
    for (const side of [-1, 1]) shape(x, circ(side * 6.5, .5, 1.3), '#83bbb0', false);
  } },
  'riptide-otter': { back(x) {
    shape(x, poly([9, 19], [14, -23], [22, -25], [25, -20], [17, 20]), '#d5e1e6');
    for (let y = -18; y <= 6; y += 5) sceneLine(x, '#8299a8', 1.3, [[15 - (y + 18) / 8, y + 2], [22 - (y + 18) / 8, y]]);
  }, detail(x) {
    for (const side of [-1, 1]) for (let i = 0; i < 3; i++) sceneLine(x, '#315a72', 1.2, [[side * (11 + i * 2), 5], [side * (10 + i * 2), 10]]);
  } },
  'smoke-frog': { detail(x) {
    shape(x, poly([12, 8], [18, 8], [19, 19], [12, 19]), '#ce9df1');
    shape(x, poly([12, 7], [18, 7], [18, 10], [12, 10]), '#ecd9a9');
    sceneLine(x, '#fcf0ff', 1.2, [[14, 12], [14, 16]]);
  } },
  'wind-hare': { back(x) {
    shape(x, poly([10, 19], [10, -10], [17, -20], [26, -19], [27, -10], [10, 19]), '#ebdfce');
    for (const [cx, cy] of [[16, -12], [23, -13], [19, -5]]) shape(x, circ(cx, cy, 2.3), '#9358ba', false);
    sceneLine(x, '#573c53', 1.3, [[11, 16], [22, -8]]);
  } },
  'earth-mole': { band: '#344c55', bandAngle: -.24, detail(x) {
    shape(x, poly([-14, 5], [0, 2], [14, 5], [11, 13], [0, 16], [-12, 12]), '#303743');
    shape(x, poly([3, -7], [14, -9], [14, -1], [5, 1]), '#46617a');
    sceneLine(x, '#b8c1ce', 1.2, [[7, -4], [12, -5]]);
  } },
  'coin-raccoon': { back(x) {
    shape(x, poly([-3, -12], [-9, -23], [-2, -21], [0, -27], [4, -23], [9, -24], [5, -14]), '#26252b');
    sceneLine(x, '#b3b485', 1.5, [[-5, -18], [5, -19]]);
  }, detail(x) {
    for (const side of [-1, 1]) sceneLine(x, '#b6bc8a', 1.5, [[side * 9, 11], [side * 12, 14]]);
  } },
  'star-hedgehog': { back(x) {
    for (const side of [-1, 1]) shape(x, circ(side * 12, -18, 6), '#402e33');
  }, detail(x) {
    shape(x, poly([8, 18], [12, 5], [23, 8], [19, 21]), '#ebd0ad');
    for (const [cx, cy] of [[10, 18], [21, 9]]) shape(x, oval(cx, cy, 3, 2, .3), '#ac4a61');
    sceneLine(x, '#aa4b65', 1.5, [[12, 13], [20, 15]]);
  } },
};

function drawHero(x, h) {
  const S = [-1, 1];
  const outfit = NINJA_OUTFITS[h.id];
  if (h.shell) {
    shape(x, oval(0, -4, 23, 17), h.shell);
    shape(x, poly([-18, -10], [-10, -18], [0, -15], [10, -18], [18, -10], [0, -4]), '#79a68a');
  }
  if (h.halo) { x.lineWidth = 2.6; x.strokeStyle = h.halo; x.beginPath(); x.ellipse(0, -21, 10, 3, 0, 0, TAU); x.stroke(); x.strokeStyle = OUTLINE; x.lineWidth = 1.6; }
  if (h.tails) for (const a of [-0.9, -0.45, 0.45, 0.9]) {
    shape(x, oval(Math.sin(a) * 17, 4 - Math.cos(a) * 9, 5.5, 12, a), h.tails);
    shape(x, oval(Math.sin(a) * 24, 4 - Math.cos(a) * 15, 3, 4.5, a), '#fff', false);
  }
  if (h.wings) for (const s of S) shape(x, poly([s*10, -2], [s*27, -16], [s*25, -2], [s*28, 8], [s*12, 11]), h.wings);
  if (h.mane) {
    for (let a = 0; a < 12; a++) { const t = a / 12 * TAU; shape(x, circ(Math.cos(t) * 17, 2 + Math.sin(t) * 17, 6.5), h.mane); }
    shape(x, circ(0, 2, 18), h.mane, false);
  }
  if (outfit?.back) { x.save(); outfit.back(x); x.restore(); }
  for (const s of S) {
    if (h.ear === 'pointy') {
      shape(x, poly([s*16, -3], [s*13, -24], [s*3, -12]), h.earBody || h.body);
      shape(x, poly([s*13.5, -8], [s*12.3, -19], [s*7, -12]), h.earCol, false);
    } else if (h.ear === 'round') {
      shape(x, circ(s*12, -12, 6), h.earBody || h.body);
      shape(x, circ(s*12, -12, 3.2), h.earCol, false);
    } else if (h.ear === 'long') {
      shape(x, oval(s*7, -16, 4.6, 11, s * 0.18), h.earBody || h.body);
      shape(x, oval(s*7, -15, 2.2, 7.5, s * 0.18), h.earCol, false);
    }
  }
  if (h.crest) {
    shape(x, x => { x.moveTo(-7, -12); x.quadraticCurveTo(-8, -22, -2, -27); x.quadraticCurveTo(-2, -20, 1, -18);
      x.quadraticCurveTo(3, -25, 8, -24); x.quadraticCurveTo(5, -18, 7, -12); x.closePath(); }, h.crest);
    shape(x, x => { x.moveTo(-3, -12); x.quadraticCurveTo(-3, -18, 0, -21); x.quadraticCurveTo(1, -16, 3, -12); x.closePath(); }, '#fde047', false);
  }
  shape(x, oval(0, 2, 17, 15.5), h.body);
  if (outfit?.band) {
    x.save(); x.rotate(outfit.bandAngle || 0);
    shape(x, poly([-15, -7], [-12, -13], [12, -13], [15, -7], [0, -9]), outfit.band);
    shape(x, poly([-5, -9], [-4, -15], [4, -15], [5, -9]), '#b9c9d4', false);
    x.translate(-2.8, -14.4); x.scale(.23, .23);
    x.fillStyle = '#211831'; x.fill(NINJA_CRESTS[h.skill.icon], 'evenodd'); x.restore();
  }
  if (h.horns) for (const s of S) shape(x, poly([s*4, -11], [s*9, -24], [s*11, -9]), h.horns);
  if (h.ear === 'floppy') for (const s of S) shape(x, oval(s*14.5, 0, 5.5, 10.5, -s * 0.35), h.earCol);
  if (h.crown) shape(x, poly([-8, -12], [-9, -25], [-4, -19], [0, -27], [4, -19], [9, -25], [8, -12]), h.crown);
  shape(x, oval(0, 8, 9, 6.5), h.belly, false);
  if (h.patches) for (const s of S) {
    shape(x, oval(s*6.5, 1.5, 4.6, 5.6, -s * 0.5), h.patches, false);
    shape(x, circ(s*6.5, 1, 2.9), '#fff', false);
  }
  if (h.mark === 'bolt') shape(x, poly([1, -14], [-4, -6], [0, -6], [-2, -1], [4, -9], [0, -9]), h.markCol, false);
  if (h.mark === 'moon') { shape(x, circ(0, -8, 4.2), h.markCol, false); shape(x, circ(1.8, -9.2, 3.6), h.body, false); }
  if (h.mark === 'star') { x.save(); x.translate(-4.5, -12.5); x.scale(0.45, 0.45); x.fillStyle = h.markCol; x.fill(new Path2D(STAR_D)); x.restore(); }
  if (h.mark === 'snow') {
    x.strokeStyle = h.markCol; x.lineWidth = 1.3;
    for (let k = 0; k < 3; k++) { const a = k * Math.PI / 3; x.beginPath(); x.moveTo(-Math.cos(a) * 4, -8 - Math.sin(a) * 4); x.lineTo(Math.cos(a) * 4, -8 + Math.sin(a) * 4); x.stroke(); }
    x.strokeStyle = OUTLINE; x.lineWidth = 1.6;
  }
  for (const s of S) {
    shape(x, oval(s*6.5, 1, 2.6, 3.3), OUTLINE, false);
    shape(x, circ(s*6.5 - 0.9, -0.3, 1), '#fff', false);
    shape(x, circ(s*11, 7, 2.6), 'rgba(244,114,182,.5)', false);
  }
  shape(x, oval(0, 5.5, 2.4, 1.7), OUTLINE, false);
  x.lineWidth = 1.2; x.beginPath(); x.moveTo(-3, 8.2);
  x.quadraticCurveTo(-1.5, 10.5, 0, 8.2); x.quadraticCurveTo(1.5, 10.5, 3, 8.2); x.stroke(); x.lineWidth = 1.6;
  if (outfit) {
    shape(x, poly([-15, 9], [-5, 13], [0, 16], [5, 13], [15, 9], [13, 18], [0, 21], [-13, 18]), h.coat);
    sceneLine(x, h.trim, 1.6, [[-12, 11], [0, 17], [12, 11]]);
    x.strokeStyle = OUTLINE; x.lineWidth = 1.6;
    if (outfit.detail) { x.save(); outfit.detail(x); x.restore(); }
  }
  if (h.collar) { shape(x, oval(0, 16.5, 11, 3.2), h.collar); shape(x, circ(0, 20, 2.6), '#facc15'); }
}

// Shared slime body; each enemy adds its own look with back(x) (behind the body) and deco(x) (on top, under the eyes).
const slimeBody = x => {
  x.moveTo(-16, 12); x.bezierCurveTo(-18, -6, -8, -17, 0, -17);
  x.bezierCurveTo(8, -17, 18, -6, 16, 12); x.quadraticCurveTo(0, 17, -16, 12);
};
function drawSlime(x, E, flash) {
  if (E.back) E.back(x);
  shape(x, slimeBody, E.body);
  shape(x, oval(-7, -8, 3, 5, 0.5), 'rgba(255,255,255,.55)', false);
  if (E.deco) E.deco(x);
  for (const s of [-1, 1]) {
    shape(x, oval(s*6, -1, 4, 4.5), '#fff');
    shape(x, circ(s*5, 0, 2), OUTLINE, false);
    x.lineWidth = 2; x.beginPath(); x.moveTo(s*10, -8); x.lineTo(s*2.5, -5); x.stroke(); x.lineWidth = 1.6;
  }
  shape(x, x => { x.moveTo(-5, 7); x.quadraticCurveTo(0, 3.5, 5, 7); x.quadraticCurveTo(0, 10, -5, 7); }, '#7f1d1d');
  shape(x, poly([1, 5.2], [3, 5.6], [2, 7.4]), '#fff', false);
  if (flash) { x.globalCompositeOperation = 'source-atop'; x.fillStyle = 'rgba(255,255,255,.55)'; x.fillRect(-30, -30, 60, 60); }
}

const TOWER_SPR = TOWERS.map(h => sprite(56, x => drawHero(x, h)));
const CARD_SPR = TOWER_SPR;
// Per map: [normal, hit-flash] per enemy kind. 56px box leaves room for the boss crown.
let ENEMY_SPR;
const sprOf = new Map();                                     // Endless maps share one enemy set, so they share its sprites
for (const m of MAPS) m.spr = sprOf.get(m.enemies) || sprOf.set(m.enemies, Object.fromEntries(Object.entries(m.enemies).map(([k, E]) => [k, [false, true].map(f => sprite(56, x => drawSlime(x, E, f)))]))).get(m.enemies);
