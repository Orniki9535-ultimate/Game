// Hard: a short Z of ash road over cracked, glowing rock.
MAPS.push({
  id: 'volcano', element: 'fire', name: 'Fire Volcano', label: 'Hard', color: '#dc2626', needs: 'desert',
  waves: 20, hp: 1.4, speed: 1.15, lives: 5, goldK: 1, clear: 120, finalBosses: 2,
  path: [[20, 20], [20, 220], [340, 220], [340, 400]],
  ground: ['#5b4a48', '#2a2120'], spot: 'rgba(255,255,255,.09)', road: ['#1c1412', '#7a716e', '#57504d'],
  air: { color: '#fb923c', n: 18, vx: 6, vy: -28, r: 1.8 },   // rising embers
  decor(g, rnd) {
    g.fillStyle = '#3b2e2c';
    for (let i = 0; i < 26; i++) { g.beginPath(); g.ellipse(rnd() * W, rnd() * H, 3 + rnd() * 5, 2 + rnd() * 3, rnd() * 3, 0, TAU); g.fill(); }
    g.strokeStyle = '#f97316'; g.lineWidth = 2; g.shadowColor = '#fbbf24'; g.shadowBlur = 8;
    for (let i = 0; i < 14; i++) {                            // lava cracks
      let x = rnd() * W, y = rnd() * H; g.beginPath(); g.moveTo(x, y);
      for (let k = 0; k < 4; k++) g.lineTo(x += rnd() * 22 - 11, y += rnd() * 22 - 11);
      g.stroke();
    }
    for (let i = 0; i < 4; i++) {                             // lava pools
      const x = rnd() * W, y = rnd() * H, gr = g.createRadialGradient(x, y, 1, x, y, 12);
      gr.addColorStop(0, '#fde047'); gr.addColorStop(0.6, '#f97316'); gr.addColorStop(1, 'rgba(220,38,38,0)');
      g.fillStyle = gr; g.beginPath(); g.ellipse(x, y, 12, 8, 0, 0, TAU); g.fill();
    }
    g.shadowBlur = 0;
  },
});
