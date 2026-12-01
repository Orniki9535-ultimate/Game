// Normal: a stepped stone road across golden dunes.
MAPS.push({
  id: 'desert', name: 'Golden Desert', label: 'Normal', color: '#d97706', needs: 'meadow',
  waves: 15, hp: 1, speed: 1, lives: 10, goldK: 1, clear: 50,
  path: [[20, 420], [20, 140], [180, 140], [180, 340], [340, 340], [340, 60]],
  ground: ['#f6dc98', '#d9a85a'], spot: 'rgba(255,255,255,.18)', road: ['#7c5a3a', '#c9a77a', '#a8865a'],
  air: { color: 'rgba(255,240,200,.7)', n: 22, vx: 45, vy: 4, r: 1.4 },   // blowing sand
  decor(g, rnd) {
    g.strokeStyle = 'rgba(160,100,40,.28)'; g.lineWidth = 1.5;
    for (let i = 0; i < 45; i++) {                            // dune ripples
      const x = rnd() * W, y = rnd() * H;
      g.beginPath(); g.arc(x, y + 12, 10 + rnd() * 8, Math.PI * 1.2, Math.PI * 1.8); g.stroke();
    }
    g.fillStyle = '#b77d42';
    for (let i = 0; i < 20; i++) { g.beginPath(); g.ellipse(rnd() * W, rnd() * H, 2 + rnd() * 2.5, 1.6 + rnd() * 1.5, 0, 0, TAU); g.fill(); }
    g.strokeStyle = '#2f6b30'; g.lineWidth = 1.4;
    for (let i = 0; i < 8; i++) {                             // little cacti
      const x = rnd() * W, y = rnd() * H;
      g.fillStyle = '#5aa354';
      for (const [rx, ry, rw, rh] of [[-3, -14, 6, 17], [-8, -9, 4, 7], [4, -11, 4, 7]]) { g.beginPath(); g.roundRect(x + rx, y + ry, rw, rh, 2); g.fill(); g.stroke(); }
    }
  },
});
