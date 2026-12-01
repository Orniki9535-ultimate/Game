// Everything drawn on the canvas. Static scenery is baked once into BG.
const BG = (() => {
  const c = document.createElement('canvas'); c.width = W * 2; c.height = H * 2;
  const g = c.getContext('2d'); g.scale(2, 2);
  const grad = g.createRadialGradient(W / 2, H / 2, 40, W / 2, H / 2, 300);
  grad.addColorStop(0, '#9ad46a'); grad.addColorStop(1, '#6fae4f'); g.fillStyle = grad; g.fillRect(0, 0, W, H);

  let seed = 7; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  g.strokeStyle = 'rgba(40,90,30,.35)'; g.lineWidth = 1.4; g.lineCap = 'round';
  for (let i = 0; i < 140; i++) {
    const x = rnd() * W, y = rnd() * H;
    g.beginPath(); g.moveTo(x - 3, y); g.lineTo(x - 4, y - 5); g.moveTo(x, y); g.lineTo(x, y - 7); g.moveTo(x + 3, y); g.lineTo(x + 4, y - 5); g.stroke();
  }
  for (let i = 0; i < 26; i++) {
    const x = rnd() * W, y = rnd() * H;
    g.fillStyle = ['#fff', '#fde68a', '#f9a8d4'][i % 3];
    for (let a = 0; a < 5; a++) { g.beginPath(); g.arc(x + Math.cos(a * 1.26) * 2.4, y + Math.sin(a * 1.26) * 2.4, 1.7, 0, TAU); g.fill(); }
    g.fillStyle = '#f59e0b'; g.beginPath(); g.arc(x, y, 1.3, 0, TAU); g.fill();
  }

  const road = (w, col, dash) => {
    g.lineWidth = w; g.strokeStyle = col; g.lineJoin = 'round'; g.lineCap = 'round'; g.setLineDash(dash || []);
    g.beginPath(); PATH.forEach((p, i) => i ? g.lineTo(...p) : g.moveTo(...p)); g.stroke(); g.setLineDash([]);
  };
  for (let i = 0; i < N; i++) if (!ROAD[i]) {               // faint build spots; road is drawn over their edges
    const [cx, cy] = center(i);
    g.fillStyle = 'rgba(255,255,255,.14)'; g.beginPath(); g.roundRect(cx - 16, cy - 16, 32, 32, 8); g.fill();
  }
  g.save(); g.translate(0, 4); road(36, 'rgba(0,0,0,.15)'); g.restore();
  road(36, '#9a6a3a'); road(28, '#efd29c'); road(2, '#d9b277', [6, 10]);

  const [bx, by] = PATH[PATH.length - 1];                    // little castle at the goal
  g.fillStyle = 'rgba(0,0,0,.18)'; g.beginPath(); g.ellipse(bx, by + 18, 22, 6, 0, 0, TAU); g.fill();
  g.fillStyle = '#cbd5e1'; g.strokeStyle = '#475569'; g.lineWidth = 2;
  g.beginPath(); g.moveTo(bx - 18, by + 18); g.lineTo(bx - 18, by - 10);
  for (let k = 0; k < 4; k++) { const x0 = bx - 18 + k * 12; g.lineTo(x0, by - 16); g.lineTo(x0 + 6, by - 16); g.lineTo(x0 + 6, by - 10); g.lineTo(x0 + 12, by - 10); }
  g.lineTo(bx + 18, by + 18); g.closePath(); g.fill(); g.stroke();
  g.fillStyle = '#7c2d12'; g.beginPath(); g.roundRect(bx - 6, by + 4, 12, 14, [6, 6, 0, 0]); g.fill(); g.stroke();
  g.beginPath(); g.moveTo(bx, by - 16); g.lineTo(bx, by - 32); g.stroke();
  g.fillStyle = '#ef4444'; g.beginPath(); g.moveTo(bx, by - 32); g.lineTo(bx + 12, by - 28); g.lineTo(bx, by - 24); g.fill();
  return c;
})();

let now = 0;
const STAR_P = new Path2D(STAR_D), WING_P = new Path2D(WING_D);

// 1-5 stars: plain gold. 6-10: (n-5) glowing stars flanked by flapping wings.
function drawStars(cx, y, n) {
  if (!n) return;
  const fancy = n > 5, k = fancy ? n - 5 : n, s = fancy ? 9 : 8, x0 = cx - k * s / 2;
  g.lineJoin = 'round';
  if (fancy) for (const d of [-1, 1]) {
    const flap = Math.sin(now * 8) * 0.18;
    g.save(); g.translate(d < 0 ? x0 : x0 + k * s, y);
    g.rotate(d * flap); g.scale(-d * 0.5, 0.5); g.translate(-24, -8);
    g.fillStyle = '#fffbeb'; g.strokeStyle = '#d97706'; g.lineWidth = 2;
    g.fill(WING_P); g.stroke(WING_P); g.restore();
  }
  for (let i = 0; i < k; i++) {
    g.save(); g.translate(x0 + i * s, y - s / 2); g.scale(s / 20, s / 20);
    if (fancy) {
      const gr = g.createLinearGradient(0, 0, 0, 20);
      gr.addColorStop(0, '#fff7ae'); gr.addColorStop(0.5, '#fde047'); gr.addColorStop(1, '#f472b6');
      g.fillStyle = gr; g.shadowColor = '#f472b6'; g.shadowBlur = 6 + Math.sin(now * 5 + i) * 3;
      g.strokeStyle = '#be185d';
    } else { g.fillStyle = '#fbbf24'; g.strokeStyle = '#92400e'; }
    g.lineWidth = 2.4; g.fill(STAR_P); g.shadowBlur = 0; g.stroke(STAR_P); g.restore();
  }
}
const cv = document.getElementById('cv'), g = cv.getContext('2d');

function drawPortal() {
  const [x, y] = PATH[0];
  const grad = g.createRadialGradient(x, y, 2, x, y, 20);
  grad.addColorStop(0, '#f5d0fe'); grad.addColorStop(0.5, '#a855f7'); grad.addColorStop(1, 'rgba(88,28,135,0)');
  g.fillStyle = grad; g.beginPath(); g.arc(x, y, 20, 0, TAU); g.fill();
  g.strokeStyle = 'rgba(255,255,255,.7)'; g.lineWidth = 2;
  for (let k = 0; k < 3; k++) { g.beginPath(); g.arc(x, y, 7 + k * 4, now * (3 - k) + k * 2, now * (3 - k) + k * 2 + 2); g.stroke(); }
}

function drawBoard() {
  if (sel >= 0) {
    const [sx, sy] = center(sel), range = rangeOf(grid[sel]);
    g.fillStyle = 'rgba(255,255,255,.12)'; g.strokeStyle = 'rgba(255,255,255,.6)'; g.lineWidth = 2; g.setLineDash([6, 6]);
    g.beginPath(); g.arc(sx, sy, range, 0, TAU); g.fill(); g.stroke(); g.setLineDash([]);
    g.strokeStyle = '#fff'; g.lineWidth = 3; g.beginPath(); g.roundRect(sx - 19, sy - 19, 38, 38, 9); g.stroke();
  }
  for (let i = 0; i < N; i++) {
    const tw = grid[i]; if (!tw) continue;
    const lv = tw.lv, h = TOWERS[tw.t], [cx, cy] = center(i);
    if (lv >= 3) {                                            // high tiers get a pulsing glow
      const r = 20 + Math.sin(now * 4 + i) * 2, glow = g.createRadialGradient(cx, cy, 3, cx, cy, r);
      glow.addColorStop(0, h.aura + 'aa'); glow.addColorStop(1, h.aura + '00');
      g.fillStyle = glow; g.beginPath(); g.arc(cx, cy, r, 0, TAU); g.fill();
    }
    g.fillStyle = h.aura + '88'; g.beginPath(); g.ellipse(cx, cy + 14, 13, 4, 0, 0, TAU); g.fill();
    const sc = 1 + Math.sin(pop[i] * Math.PI) * 0.35, bob = Math.sin(now * 3 + i) * 1 - kick[i] * 2.5, s = 44 * sc;
    g.drawImage(TOWER_SPR[tw.t], cx - s / 2, cy - s / 2 - 2 + bob, s, s);
    if (h.skill) {                                            // skill charge ring, white when ready
      const k = Math.min(1, (tw.sk || 0) / h.skill.cd);
      g.strokeStyle = k >= 1 ? '#fff' : h.aura; g.lineWidth = 2.5;
      g.beginPath(); g.arc(cx, cy, 21, -Math.PI / 2, -Math.PI / 2 + k * TAU); g.stroke();
    }
    if (tw.bf) [['dmg', '#f87171'], ['spd', '#facc15'], ['rng', '#60a5fa']].filter(([b]) => tw.bf[b]).forEach(([, c], n) => {
      g.fillStyle = c; g.strokeStyle = '#1f2937'; g.lineWidth = 1.2;                    // buff dots, top-left
      g.beginPath(); g.arc(cx - 15, cy - 8 + n * 6, 2.6, 0, TAU); g.fill(); g.stroke();
    });
    drawStars(cx, cy - 18, stars(tw.t));
    g.fillStyle = h.aura; g.strokeStyle = '#1f2937'; g.lineWidth = 2;
    g.beginPath(); g.arc(cx + 13, cy + 13, 7, 0, TAU); g.fill(); g.stroke();
    g.fillStyle = '#1f2937'; g.font = '800 10px system-ui'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText(lv + 1, cx + 13, cy + 13.5);
  }
}

function drawWalls() {                                        // summoned log barricades with an hp bar
  for (const w of walls) {
    const [x, y] = pos(w.d);
    g.fillStyle = '#8b5a2b'; g.strokeStyle = '#3b2416'; g.lineWidth = 2;
    for (const dy of [-7, 1, 9]) { g.beginPath(); g.roundRect(x - 15, y + dy - 4, 30, 8, 4); g.fill(); g.stroke(); }
    g.fillStyle = 'rgba(20,20,20,.7)'; g.beginPath(); g.roundRect(x - 15, y - 19, 30, 5, 2.5); g.fill();
    g.fillStyle = '#fbbf24'; g.beginPath(); g.roundRect(x - 14, y - 18, 28 * Math.max(0, w.hp / w.max), 3, 1.5); g.fill();
  }
}
function drawWisps() {
  for (const tw of grid) if (tw && tw.wisps) for (const w of tw.wisps) {
    const a = Math.min(1, w.life), y = w.y + Math.sin(now * 6 + w.ph) * 2;
    g.globalAlpha = a * 0.4; g.fillStyle = TOWERS[tw.t].aura; g.beginPath(); g.arc(w.x, y, 9, 0, TAU); g.fill();
    g.globalAlpha = a; g.beginPath(); g.arc(w.x, y, 5, 0, TAU); g.fill();
    g.fillStyle = '#fff'; g.beginPath(); g.arc(w.x, y, 2.4, 0, TAU); g.fill();
  }
  g.globalAlpha = 1;
}

function drawEnemies() {
  for (const e of [...enemies].sort((a, b) => pos(a.d)[1] - pos(b.d)[1])) {
    const [x, y] = pos(e.d), size = ENEMIES[e.kind].size, sq = Math.sin(now * (e.kind === 'runner' ? 16 : 9) + e.ph);
    g.fillStyle = 'rgba(0,0,0,.2)'; g.beginPath(); g.ellipse(x, y + 13, size * 0.36 - sq, size * 0.1, 0, 0, TAU); g.fill();
    const s = size * 56 / 44, w = s * (1 + sq * 0.06), h = s * (1 - sq * 0.06), top = y + 12 - h * 0.77;
    g.drawImage(ENEMY_SPR[e.kind][e.flash > 0 ? 1 : 0], x - w / 2, top, w, h);
    if (e.slowT > 0) { g.fillStyle = 'rgba(125,211,252,.4)'; g.beginPath(); g.ellipse(x, top + h * 0.55, w * 0.42, h * 0.4, 0, 0, TAU); g.fill(); }
    const k = Math.max(0, e.hp / e.max), bw = Math.max(32, size * 0.8), by = top + h * (e.kind === 'boss' ? 0.04 : 0.2) - 9;
    g.fillStyle = 'rgba(20,20,20,.7)'; g.beginPath(); g.roundRect(x - bw / 2, by, bw, 6, 3); g.fill();
    g.fillStyle = k > 0.5 ? '#4ade80' : k > 0.25 ? '#facc15' : '#f87171';
    g.beginPath(); g.roundRect(x - bw / 2 + 1, by + 1, (bw - 2) * k, 4, 2); g.fill();
  }
}

function drawShots() {
  for (const s of shots) {
    g.fillStyle = s.color; g.globalAlpha = 0.35; g.beginPath(); g.arc(s.x, s.y, s.size * 2, 0, TAU); g.fill();
    g.globalAlpha = 1; g.beginPath(); g.arc(s.x, s.y, s.size, 0, TAU); g.fill();
    g.fillStyle = '#fff'; g.beginPath(); g.arc(s.x, s.y, s.size * 0.45, 0, TAU); g.fill();
  }
}

function draw(dt) {
  now += dt;
  const dpr = cv.width / W, sh = fx.shake * 16;
  g.setTransform(dpr, 0, 0, dpr, 0, 0);
  g.translate((Math.random() - 0.5) * sh, (Math.random() - 0.5) * sh);
  g.drawImage(BG, 0, 0, W, H);
  drawPortal(); drawBoard(); drawWalls(); drawEnemies(); drawShots(); drawWisps();
  if (fx.dim) { g.fillStyle = `rgba(15,10,40,${fx.dim * 0.7})`; g.fillRect(-20, -20, W + 40, H + 40); }   // Total Eclipse
  drawFx(g);
  g.setTransform(dpr, 0, 0, dpr, 0, 0);
  if (fx.hurt > 0) {
    const v = g.createRadialGradient(W / 2, H / 2, 120, W / 2, H / 2, 300);
    v.addColorStop(0, 'rgba(239,68,68,0)'); v.addColorStop(1, `rgba(239,68,68,${fx.hurt * 1.2})`);
    g.fillStyle = v; g.fillRect(0, 0, W, H);
  }
  drawBanner(g);
  if (over) { g.fillStyle = 'rgba(15,30,20,.55)'; g.fillRect(0, 0, W, H); }       // results card is HTML (#result)
  else if (paused) {
    g.fillStyle = 'rgba(15,30,20,.45)'; g.fillRect(0, 0, W, H);
    g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.font = '900 34px system-ui'; g.fillText('Paused', W / 2, H / 2 - 10);
    g.font = '600 14px system-ui'; g.fillText('Tap to resume', W / 2, H / 2 + 22);
  }
}
