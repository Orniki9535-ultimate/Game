// Nightmare: an icy road spiralling into the heart of a frozen snowfield.
MAPS.push({
  id: 'snow', element: 'ice', name: 'Snowfield', label: 'Nightmare', color: '#7c3aed', needs: 'volcano',
  waves: 25, hp: 1.8, speed: 1.25, lives: 3, goldK: 1, clear: 250, finalBosses: 3,
  path: [[20, 420], [20, 20], [340, 20], [340, 380], [100, 380], [100, 100], [260, 100], [260, 300]],
  ground: ['#cbdaef', '#7890b8'], spot: 'rgba(255,255,255,.3)', road: ['#4f6f99', '#d6ecff', '#a9c9ea'],
  air: { color: '#fff', n: 30, vx: 8, vy: 26, r: 1.8 },      // falling snow
  decor(g, rnd) {
    g.fillStyle = 'rgba(255,255,255,.65)';
    for (let i = 0; i < 16; i++) { g.beginPath(); g.ellipse(rnd() * W, rnd() * H, 10 + rnd() * 10, 4 + rnd() * 3, 0, 0, TAU); g.fill(); }
    g.fillStyle = '#fff';
    for (let i = 0; i < 60; i++) { g.beginPath(); g.arc(rnd() * W, rnd() * H, 0.6 + rnd(), 0, TAU); g.fill(); }
    g.strokeStyle = '#173d33'; g.lineWidth = 1.2;
    for (let i = 0; i < 9; i++) {                             // pines with snowy tips
      const x = rnd() * W, y = rnd() * H;
      g.fillStyle = '#7c4a2a'; g.fillRect(x - 1.5, y - 2, 3, 5);
      for (let k = 0; k < 3; k++) {
        const ty = y - 4 - k * 6, w = 9 - k * 2.5;
        g.fillStyle = '#2f7a5f'; g.beginPath(); g.moveTo(x - w, ty); g.lineTo(x, ty - 9); g.lineTo(x + w, ty); g.closePath(); g.fill(); g.stroke();
      }
      g.fillStyle = '#fff'; g.beginPath(); g.moveTo(x - 2.5, y - 20); g.lineTo(x, y - 25); g.lineTo(x + 2.5, y - 20); g.fill();
    }
  },
});
