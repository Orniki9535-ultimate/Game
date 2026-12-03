// Endless: one map per element (all its enemies take that element). Every stage's monsters show up here:
// each block of `rotate.every` waves brings the next stage's enemies at that stage's hp/speed; after the last stage
// it loops back to the first, with enemy hp x`rotate.hp` and speed +`rotate.speed` per loop (compounding hp).
// After wave `rotate.soft` the per-wave hp growth drops from x1.22 to x`rotate.growth`, so long runs stay winnable.
// Roads are all ~1840 long with ~47 road cells, so the balance holds across elements.
const ENDLESS_BASE = { label: 'Endless', waves: 0, hp: 1, speed: 1, lives: 10, goldK: 1, clear: 0, scrollsPerBoss: 1,
  rotate: { every: 10, hp: 2.2, speed: 0.15, soft: 30, growth: 1.15 } };
const rnds = (rnd, n, f) => { for (let i = 0; i < n; i++) f(rnd() * W, rnd() * H, rnd, i); };
const glowDot = (g, x, y, r, inner, outer) => {
  const gr = g.createRadialGradient(x, y, 1, x, y, r); gr.addColorStop(0, inner); gr.addColorStop(1, outer);
  g.fillStyle = gr; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill();
};
const wiggle = (rnd, x, y, n, dx, dy) => { const p = [[x, y]]; for (let k = 0; k < n; k++) p.push([x += rnd() * dx * 2 - dx, y += dy ? rnd() * dy : rnd() * dx * 2 - dx]); return p; };

const ENDLESS_MAPS = {
  fire: {
    name: 'Ember Caldera', color: '#ea580c',
    path: [[20, 420], [20, 260], [100, 260], [100, 340], [260, 340], [260, 260], [340, 260], [340, 20], [20, 20], [20, 180], [260, 180], [260, 100], [100, 100]],
    ground: ['#7c2d12', '#1c0a05'], spot: 'rgba(254,215,170,.12)', road: ['#1c0f0a', '#57534e', '#fb923c'],
    air: { color: '#fb923c', n: 22, vx: 4, vy: -30, r: 1.8 },   // rising embers
    decor(g, rnd) {
      rnds(rnd, 24, (x, y, r) => sceneShape(g, r() < .5 ? '#2b1410' : '#3f1d14', [[x, y], [x + 6 + r() * 6, y - 4], [x + 10, y + 5], [x + 2, y + 8]]));   // obsidian
      g.shadowColor = '#f97316'; g.shadowBlur = 10;
      rnds(rnd, 5, (x, y) => { const p = wiggle(rnd, x, y, 5, 18, 26); sceneLine(g, '#ea580c', 6, p); sceneLine(g, '#fde047', 2, p); });   // lava rivers
      rnds(rnd, 5, (x, y) => glowDot(g, x, y, 14, '#fde047', 'rgba(220,38,38,0)'));   // lava pools
      rnds(rnd, 9, (x, y) => {                                 // little flames
        for (const [c, s] of [['#f97316', 1], ['#fde047', .55]]) {
          g.fillStyle = c; g.beginPath(); g.moveTo(x, y - 10 * s); g.quadraticCurveTo(x + 7 * s, y, x, y + 5 * s); g.quadraticCurveTo(x - 7 * s, y, x, y - 10 * s); g.fill();
        }
      });
      g.shadowBlur = 0;
    },
  },
  ice: {
    name: 'Frost Glacier', color: '#0284c7',
    path: [[20, 20], [20, 340], [100, 340], [100, 20], [180, 20], [180, 340], [260, 340], [260, 20], [340, 20], [340, 260]],
    ground: ['#f0f9ff', '#7cb7ea'], spot: 'rgba(255,255,255,.4)', road: ['#1e3a8a', '#e0f2fe', '#7dd3fc'],
    air: { color: '#fff', n: 28, vx: -10, vy: 22, r: 1.6 },    // snowfall
    decor(g, rnd) {
      rnds(rnd, 5, (x, y) => {                                 // frozen ponds
        const gr = g.createLinearGradient(x - 20, y - 10, x + 20, y + 10); gr.addColorStop(0, '#a5f3fc'); gr.addColorStop(1, '#38bdf8');
        g.fillStyle = gr; g.beginPath(); g.ellipse(x, y, 22, 11, 0, 0, TAU); g.fill();
        sceneLine(g, 'rgba(255,255,255,.8)', 2, [[x - 12, y - 3], [x - 2, y - 6]]);
      });
      rnds(rnd, 12, (x, y) => sceneLine(g, 'rgba(255,255,255,.7)', 1.2, wiggle(rnd, x, y, 4, 12)));   // cracks
      rnds(rnd, 7, (x, y) => {                                 // crystal clusters
        for (const [dx, h] of [[-7, 14], [0, 22], [7, 12]]) {
          sceneShape(g, '#67e8f9', [[x + dx, y - h], [x + dx + 4, y - h / 2], [x + dx, y], [x + dx - 4, y - h / 2]]);
          sceneShape(g, '#ecfeff', [[x + dx, y - h], [x + dx + 4, y - h / 2], [x + dx, y - h / 2]]);
        }
      });
      rnds(rnd, 50, (x, y) => sceneOval(g, '#fff', x, y, 1, 1));
    },
  },
  thunder: {
    name: 'Storm Peaks', color: '#4f46e5',
    path: [[20, 20], [340, 20], [340, 100], [100, 100], [100, 180], [340, 180], [340, 340], [260, 340], [260, 260], [20, 260], [20, 420], [180, 420], [180, 380]],
    ground: ['#4c4f7a', '#151530'], spot: 'rgba(250,204,21,.1)', road: ['#0b0b1a', '#52525b', '#facc15'],
    air: { color: '#fde047', n: 18, vx: 34, vy: -6, r: 1.3 },  // flying sparks
    decor(g, rnd) {
      rnds(rnd, 8, (x, y) => { for (let k = 0; k < 4; k++) sceneOval(g, 'rgba(30,27,75,.45)', x + k * 9, y + (k % 2) * 4, 12, 9); });   // storm shadows
      rnds(rnd, 16, (x, y, r) => { const s = 8 + r() * 10; sceneShape(g, '#2e2e48', [[x - s, y], [x, y - s * 1.6], [x + s, y]]); sceneShape(g, '#45456a', [[x, y - s * 1.6], [x + s, y], [x + s * .3, y]]); });   // crags
      g.shadowColor = '#fde047'; g.shadowBlur = 8;
      rnds(rnd, 6, (x, y) => sceneLine(g, '#facc15', 2, [[x, y], [x + 6, y + 10], [x - 2, y + 12], [x + 5, y + 24]]));   // lightning scars
      rnds(rnd, 6, (x, y) => sceneShape(g, '#fef08a', [[x, y - 9], [x + 5, y], [x, y + 9], [x - 5, y]]));   // tesla crystals
      g.shadowBlur = 0;
    },
  },
  light: {
    name: 'Sun Sanctum', color: '#d97706',
    path: [[180, 420], [180, 340], [20, 340], [20, 100], [100, 100], [100, 20], [260, 20], [260, 100], [340, 100], [340, 340], [260, 340], [260, 180], [100, 180], [100, 260], [180, 260]],
    ground: ['#fffbeb', '#f6c453'], spot: 'rgba(255,255,255,.5)', road: ['#b45309', '#fef9c3', '#f59e0b'],
    air: { color: '#fff7ae', n: 24, vx: 0, vy: -14, r: 1.8 },  // golden motes
    decor(g, rnd) {
      g.fillStyle = 'rgba(255,255,255,.22)';                    // sun rays from the sanctum
      for (let k = 0; k < 12; k++) { const a = k / 12 * TAU; g.beginPath(); g.moveTo(180, 220); g.arc(180, 220, 320, a, a + .14); g.fill(); }
      rnds(rnd, 6, (x, y) => {                                 // golden rune circles
        g.strokeStyle = 'rgba(217,119,6,.55)'; g.lineWidth = 1.5; g.beginPath(); g.arc(x, y, 12, 0, TAU); g.stroke();
        g.beginPath(); for (let k = 0; k < 5; k++) { const a = k * 4 / 5 * Math.PI - Math.PI / 2; g.lineTo(x + Math.cos(a) * 12, y + Math.sin(a) * 12); } g.closePath(); g.stroke();
      });
      rnds(rnd, 6, (x, y) => {                                 // marble pillars
        sceneOval(g, 'rgba(146,64,14,.2)', x, y + 2, 9, 3);
        g.fillStyle = '#fff'; g.fillRect(x - 5, y - 20, 10, 20); g.fillStyle = '#e7e5e4'; g.fillRect(x + 1, y - 20, 4, 20);
        g.fillStyle = '#fde68a'; g.fillRect(x - 7, y - 23, 14, 4);
      });
      rnds(rnd, 5, (x, y) => { for (let k = 0; k < 3; k++) sceneOval(g, 'rgba(255,255,255,.8)', x + k * 10, y - (k % 2) * 5, 10, 7); });   // clouds
      rnds(rnd, 18, (x, y) => { for (let k = 0; k < 4; k++) sceneOval(g, '#fff', x + Math.cos(k * 1.57) * 2.5, y + Math.sin(k * 1.57) * 2.5, 2, 2); sceneOval(g, '#f59e0b', x, y, 1.4, 1.4); });   // flowers
    },
  },
  dark: {
    name: 'Shadow Abyss', color: '#7c3aed',
    path: [[180, 420], [180, 340], [20, 340], [20, 20], [180, 20], [180, 180], [340, 180], [340, 20], [260, 20], [260, 260], [100, 260], [100, 100]],
    ground: ['#3b0764', '#07010f'], spot: 'rgba(196,181,253,.1)', road: ['#05010a', '#3b2a5c', '#c084fc'],
    air: { color: '#c084fc', n: 22, vx: -8, vy: -10, r: 1.7 }, // drifting wisps
    decor(g, rnd) {
      rnds(rnd, 6, (x, y) => glowDot(g, x, y, 40, 'rgba(147,51,234,.3)', 'rgba(0,0,0,0)'));   // mist
      rnds(rnd, 60, (x, y, r) => sceneOval(g, r() < .5 ? '#a78bfa' : '#f0abfc', x, y, .6 + r(), .6 + r()));
      g.shadowColor = '#a855f7'; g.shadowBlur = 12;
      rnds(rnd, 4, (x, y, r) => { g.save(); g.translate(x, y); g.rotate(r() * 3); sceneOval(g, '#000', 0, 0, 16, 5); g.restore(); });   // void rifts
      g.shadowBlur = 0;
      rnds(rnd, 6, (x, y) => {                                 // dead trees
        sceneLine(g, '#1a0b2e', 3, [[x, y], [x, y - 22]]);
        sceneLine(g, '#1a0b2e', 2, [[x, y - 12], [x - 8, y - 20]]); sceneLine(g, '#1a0b2e', 2, [[x, y - 16], [x + 7, y - 26]]);
      });
      g.shadowColor = '#f472b6'; g.shadowBlur = 6;
      rnds(rnd, 7, (x, y) => { sceneOval(g, '#fde047', x - 4, y, 2.2, 1.4); sceneOval(g, '#fde047', x + 4, y, 2.2, 1.4); });   // eyes in the dark
      g.shadowBlur = 0;
    },
  },
};
for (const [el, m] of Object.entries(ENDLESS_MAPS)) MAPS.push({ ...ENDLESS_BASE, ...m, id: 'endless-' + el, element: el });
