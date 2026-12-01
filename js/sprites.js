// Characters are drawn once with canvas paths into offscreen canvases, then blitted each frame.
const SPR_RES = 3, OUTLINE = '#2b1d14';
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

function drawHero(x, h) {
  const S = [-1, 1];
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
  if (h.collar) { shape(x, oval(0, 16.5, 11, 3.2), h.collar); shape(x, circ(0, 20, 2.6), '#facc15'); }
}

function drawSlime(x, kind, flash) {
  shape(x, x => {
    x.moveTo(-16, 12); x.bezierCurveTo(-18, -6, -8, -17, 0, -17);
    x.bezierCurveTo(8, -17, 18, -6, 16, 12); x.quadraticCurveTo(0, 17, -16, 12);
  }, ENEMIES[kind].body);
  shape(x, oval(-7, -8, 3, 5, 0.5), 'rgba(255,255,255,.55)', false);
  if (kind === 'runner') {                                    // headband with fluttering tails
    shape(x, x => { x.moveTo(-14.5, -6); x.quadraticCurveTo(0, -11, 14.5, -6); x.lineTo(15.5, -2); x.quadraticCurveTo(0, -7, -15.5, -2); x.closePath(); }, '#ef4444');
    shape(x, poly([-15, -4], [-25, -9], [-23, -3]), '#ef4444');
    shape(x, poly([-15, -3], [-24, 0], [-20, 3]), '#ef4444');
  }
  if (kind === 'tank') {                                      // iron helmet with rivets
    shape(x, x => { x.moveTo(-15, -4); x.bezierCurveTo(-15, -20, 15, -20, 15, -4); x.closePath(); }, '#94a3b8');
    shape(x, x => x.rect(-17, -6, 34, 4), '#64748b');
    for (const rx of [-10, 0, 10]) shape(x, circ(rx, -4, 1.2), '#e2e8f0', false);
  }
  if (kind === 'boss')                                        // crown
    shape(x, poly([-11, -14], [-13, -27], [-6, -20], [0, -28], [6, -20], [13, -27], [11, -14]), '#facc15');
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
// [normal, hit-flash] per enemy kind. 56px box leaves room for the boss crown.
const ENEMY_SPR = Object.fromEntries(Object.keys(ENEMIES).map(k => [k, [false, true].map(f => sprite(56, x => drawSlime(x, k, f)))]));
