// Endless: a starlit road that loops back over itself like an infinity sign. Every stage's monsters show up here:
// each block of `rotate.every` waves brings the next stage's enemies at that stage's hp/speed; after the last stage
// it loops back to the first, with enemy hp x`rotate.hp` and speed +`rotate.speed` per loop (compounding hp).
// After wave `rotate.soft` the per-wave hp growth drops from x1.22 to x`rotate.growth`, so long runs stay winnable.
MAPS.push({
  id: 'infinity', name: 'Infinity', label: 'Endless', color: '#2563eb',
  waves: 0, hp: 1, speed: 1, lives: 10, goldK: 1, clear: 0, scrollsPerBoss: 1, rotate: { every: 10, hp: 2.2, speed: 0.15, soft: 30, growth: 1.18 },
  path: [[180, 420], [180, 340], [20, 340], [20, 20], [180, 20], [180, 180], [340, 180], [340, 20], [260, 20], [260, 260], [100, 260], [100, 100]],
  ground: ['#3b2a6b', '#120c2a'], spot: 'rgba(196,181,253,.12)', road: ['#1e1240', '#5b4bb5', '#c4b5fd'],
  air: { color: '#e9d5ff', n: 26, vx: -6, vy: -8, r: 1.5 },   // twinkling stardust
  decor(g, rnd) {
    for (let i = 0; i < 90; i++) {                            // stars
      g.fillStyle = ['#fff', '#c4b5fd', '#93c5fd', '#fbcfe8'][i % 4]; g.globalAlpha = 0.4 + rnd() * 0.6;
      g.beginPath(); g.arc(rnd() * W, rnd() * H, 0.5 + rnd() * 1.3, 0, TAU); g.fill();
    }
    g.globalAlpha = 1;
    for (let i = 0; i < 5; i++) {                             // nebula glows
      const x = rnd() * W, y = rnd() * H, r = 30 + rnd() * 30, gr = g.createRadialGradient(x, y, 1, x, y, r);
      gr.addColorStop(0, ['rgba(236,72,153,.25)', 'rgba(59,130,246,.25)', 'rgba(168,85,247,.25)'][i % 3]); gr.addColorStop(1, 'rgba(0,0,0,0)');
      g.fillStyle = gr; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill();
    }
    g.strokeStyle = '#fde68a'; g.lineWidth = 1.2;
    for (let i = 0; i < 6; i++) {                             // sparkle crosses
      const x = rnd() * W, y = rnd() * H;
      g.beginPath(); g.moveTo(x - 4, y); g.lineTo(x + 4, y); g.moveTo(x, y - 4); g.lineTo(x, y + 4); g.stroke();
    }
  },
});
