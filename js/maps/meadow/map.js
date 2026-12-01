// Easy: a long S-shaped dirt road through a spring meadow.
MAPS.push({
  id: 'meadow', name: 'Flower Meadow', label: 'Easy', color: '#16a34a',
  waves: 10, hp: 0.7, speed: 0.9, lives: 15, goldK: 1.5, clear: 20,
  path: [[20, 60], [340, 60], [340, 180], [20, 180], [20, 300], [340, 300], [340, 400]],
  ground: ['#9ad46a', '#6fae4f'], spot: 'rgba(255,255,255,.14)', road: ['#9a6a3a', '#efd29c', '#d9b277'],
  air: { color: '#fbcfe8', n: 14, vx: 18, vy: 10, r: 2.2 },   // drifting petals
  decor(g, rnd) {
    g.strokeStyle = 'rgba(40,90,30,.35)'; g.lineWidth = 1.4; g.lineCap = 'round';
    for (let i = 0; i < 140; i++) {                           // grass tufts
      const x = rnd() * W, y = rnd() * H;
      g.beginPath(); g.moveTo(x - 3, y); g.lineTo(x - 4, y - 5); g.moveTo(x, y); g.lineTo(x, y - 7); g.moveTo(x + 3, y); g.lineTo(x + 4, y - 5); g.stroke();
    }
    for (let i = 0; i < 26; i++) {                            // flowers
      const x = rnd() * W, y = rnd() * H;
      g.fillStyle = ['#fff', '#fde68a', '#f9a8d4'][i % 3];
      for (let a = 0; a < 5; a++) { g.beginPath(); g.arc(x + Math.cos(a * 1.26) * 2.4, y + Math.sin(a * 1.26) * 2.4, 1.7, 0, TAU); g.fill(); }
      g.fillStyle = '#f59e0b'; g.beginPath(); g.arc(x, y, 1.3, 0, TAU); g.fill();
    }
  },
});
