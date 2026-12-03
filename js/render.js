// Everything drawn on the canvas. Each map's static scenery is baked once into m.bg.
function buildBG(m) {
  const c = document.createElement('canvas'); c.width = W * 2; c.height = H * 2;
  const g = c.getContext('2d'); g.scale(2, 2);
  const grad = g.createRadialGradient(W / 2, H / 2, 40, W / 2, H / 2, 300);
  grad.addColorStop(0, m.ground[0]); grad.addColorStop(1, m.ground[1]); g.fillStyle = grad; g.fillRect(0, 0, W, H);
  let seed = 7; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  g.save(); m.decor(g, rnd); g.restore();

  const road = (path, w, col, dash) => {
    g.lineWidth = w; g.strokeStyle = col; g.lineJoin = 'round'; g.lineCap = 'round'; g.setLineDash(dash || []);
    g.beginPath(); path.forEach((p, i) => i ? g.lineTo(...p) : g.moveTo(...p)); g.stroke(); g.setLineDash([]);
  };
  const paths = stagePaths(m), blocked = stageRoad(m);
  for (let i = 0; i < N; i++) if (!blocked[i]) {            // faint build spots; road is drawn over their edges
    const [cx, cy] = center(i);
    g.fillStyle = m.spot; g.beginPath(); g.roundRect(cx - 16, cy - 16, 32, 32, 8); g.fill();
  }
  g.save(); g.translate(0, 4); for (const path of paths) road(path, 36, 'rgba(0,0,0,.15)'); g.restore();
  for (const [i, path] of paths.entries()) {
    road(path, 36, m.road[0]); road(path, 28, m.road[1]); road(path, 2, i ? m.alternateRoadAccent || m.road[2] : m.road[2], [6, 10]);
  }

  const [bx, by] = m.path[m.path.length - 1];                    // little castle at the goal
  g.fillStyle = 'rgba(0,0,0,.18)'; g.beginPath(); g.ellipse(bx, by + 18, 22, 6, 0, 0, TAU); g.fill();
  g.fillStyle = '#cbd5e1'; g.strokeStyle = '#475569'; g.lineWidth = 2;
  g.beginPath(); g.moveTo(bx - 18, by + 18); g.lineTo(bx - 18, by - 10);
  for (let k = 0; k < 4; k++) { const x0 = bx - 18 + k * 12; g.lineTo(x0, by - 16); g.lineTo(x0 + 6, by - 16); g.lineTo(x0 + 6, by - 10); g.lineTo(x0 + 12, by - 10); }
  g.lineTo(bx + 18, by + 18); g.closePath(); g.fill(); g.stroke();
  g.fillStyle = '#7c2d12'; g.beginPath(); g.roundRect(bx - 6, by + 4, 12, 14, [6, 6, 0, 0]); g.fill(); g.stroke();
  g.beginPath(); g.moveTo(bx, by - 16); g.lineTo(bx, by - 32); g.stroke();
  g.fillStyle = '#ef4444'; g.beginPath(); g.moveTo(bx, by - 32); g.lineTo(bx + 12, by - 28); g.lineTo(bx, by - 24); g.fill();
  return c;
}
for (const m of MAPS) m.bg = buildBG(m);

let now = 0;
const reduceSceneryMotion = matchMedia('(prefers-reduced-motion: reduce)');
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

function drawPortal([x, y]) {
  const grad = g.createRadialGradient(x, y, 2, x, y, 20);
  grad.addColorStop(0, '#f5d0fe'); grad.addColorStop(0.5, '#a855f7'); grad.addColorStop(1, 'rgba(88,28,135,0)');
  g.fillStyle = grad; g.beginPath(); g.arc(x, y, 20, 0, TAU); g.fill();
  g.strokeStyle = 'rgba(255,255,255,.7)'; g.lineWidth = 2;
  for (let k = 0; k < 3; k++) { g.beginPath(); g.arc(x, y, 7 + k * 4, now * (3 - k) + k * 2, now * (3 - k) + k * 2 + 2); g.stroke(); }
}

function drawBoard() {
  const badges = [];
  if (sel >= 0) {
    const [sx, sy] = center(sel);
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
    if (frost[i] > 0) {                                       // frozen by an enemy ability
      g.globalAlpha = Math.min(1, frost[i] * 2); g.fillStyle = 'rgba(186,230,253,.6)'; g.strokeStyle = '#e0f2fe'; g.lineWidth = 2;
      g.beginPath(); g.roundRect(cx - 18, cy - 20, 36, 38, 8); g.fill(); g.stroke(); g.globalAlpha = 1;
    }
    if (h.skill) {                                            // skill charge ring, white when ready
      const k = Math.min(1, (tw.sk || 0) / h.skill.cd);
      g.strokeStyle = k >= 1 ? '#fff' : h.aura; g.lineWidth = 2.5;
      g.beginPath(); g.arc(cx, cy, 21, -Math.PI / 2, -Math.PI / 2 + k * TAU); g.stroke();
    }
    const active = towerStatuses(tw, frost[i]);
    active.forEach(({ key }, n) => badges.push([key, statusX(cx, n, active.length, 13), Math.min(H - 7, cy + 24)]));
    drawStars(cx, cy - 18, stars(tw.t));
    g.fillStyle = h.aura; g.strokeStyle = '#1f2937'; g.lineWidth = 2;
    g.beginPath(); g.arc(cx + 13, cy + 13, 7, 0, TAU); g.fill(); g.stroke();
    g.fillStyle = '#1f2937'; g.font = '800 10px system-ui'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText(lv + 1, cx + 13, cy + 13.5);
  }
  for (const [key, x, y] of badges) drawStatusIcon(STATUS_PATHS[key], STATUS[key].color, x, y);
}

// Spotlight the focused tower (hovered or selected): dim everything outside its range, outline the range clearly.
function drawFocus() {
  const f = focusCell(); if (f < 0 || !grid[f] || over) return;
  const T = TOWERS[grid[f].t], [x, y] = center(f), r = rangeOf(grid[f]) || 26;   // farms have no range: just light the tower
  g.fillStyle = 'rgba(10,20,15,.5)'; g.beginPath(); g.rect(-20, -20, W + 40, H + 40); g.arc(x, y, r, 0, TAU); g.fill('evenodd');
  g.strokeStyle = T.aura; g.lineWidth = 3; g.shadowColor = T.aura; g.shadowBlur = 12;
  g.beginPath(); g.arc(x, y, r, 0, TAU); g.stroke(); g.shadowBlur = 0;
  g.strokeStyle = '#fff'; g.lineWidth = 1.5; g.setLineDash([6, 6]); g.lineDashOffset = -now * 20;
  g.stroke(); g.setLineDash([]);
}

function drawWalls() {                                        // summoned log barricades with an hp bar
  for (const w of walls) {
    const [x, y] = pos(w.d, w.route);
    const sand = TOWERS[w.owner?.t]?.skill?.fx === 'sand';
    g.fillStyle = sand ? '#e4bd84' : '#8b5a2b'; g.strokeStyle = sand ? '#9c7446' : '#3b2416'; g.lineWidth = 2;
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

const STATUS_PATHS = Object.fromEntries(Object.entries(STATUS).map(([id, effect]) => [id, new Path2D(effect.path)]));
const ENEMY_STATUS_KEYS = ['expose', 'stun', 'poison', 'bounty'];

function drawStatusIcon(path, color, x, y) {
  g.save(); g.translate(x, y);
  g.fillStyle = '#211b30'; g.beginPath(); g.arc(0, 0, 6.5, 0, TAU); g.fill();
  g.fillStyle = color; g.translate(-4.5, -4.5); g.scale(.375, .375); g.fill(path, 'evenodd');
  g.restore();
}

function statusX(centerX, index, count, gap) {
  const half = (count - 1) * gap / 2;
  return Math.max(8 + half, Math.min(W - 12 - half, centerX)) - half + index * gap;
}

const TRAP_ICON = new Path2D(MOON_SKILL_ICONS.trap);
function drawRoadTraps() {
  for (const trap of roadTraps) if (trap.remaining > 0) drawStatusIcon(TRAP_ICON, trap.shot.color, ...pos(trap.d, trap.route));
}

function drawEnemies() {
  const badges = [];
  for (const e of [...enemies].sort((a, b) => enemyPos(a)[1] - enemyPos(b)[1])) {
    const [x, y] = enemyPos(e), size = ENEMIES[e.kind].size * (e.mini ? 0.7 : 1), sq = Math.sin(now * (roleOf(e.kind) === 'runner' ? 16 : 9) + e.ph);
    g.fillStyle = 'rgba(0,0,0,.2)'; g.beginPath(); g.ellipse(x, y + 13, size * 0.36 - sq, size * 0.1, 0, 0, TAU); g.fill();
    const s = size * 56 / 44, w = s * (1 + sq * 0.06), h = s * (1 - sq * 0.06), top = y + 12 - h * 0.77;
    if (e.el && map.rotate) {                                 // Endless: glow in the run's element color
      const r = w * 0.62, gl = g.createRadialGradient(x, top + h * 0.55, 2, x, top + h * 0.55, r);
      gl.addColorStop(0, ELEMENTS[e.el].color + 'aa'); gl.addColorStop(1, ELEMENTS[e.el].color + '00');
      g.globalAlpha = 0.75 + 0.25 * Math.sin(now * 4 + e.ph); g.fillStyle = gl; g.beginPath(); g.arc(x, top + h * 0.55, r, 0, TAU); g.fill(); g.globalAlpha = 1;
    }
    if (e.mad) { g.fillStyle = `rgba(239,68,68,${0.3 + 0.15 * Math.sin(now * 12)})`; g.beginPath(); g.ellipse(x, top + h * 0.55, w * 0.55, h * 0.5, 0, 0, TAU); g.fill(); }
    g.drawImage(ENEMY_SPR[e.kind][e.flash > 0 ? 1 : 0], x - w / 2, top, w, h);
    if (e.slowT > 0) { g.fillStyle = 'rgba(125,211,252,.4)'; g.beginPath(); g.ellipse(x, top + h * 0.55, w * 0.42, h * 0.4, 0, 0, TAU); g.fill(); }
    const k = Math.max(0, e.hp / e.max), bw = Math.max(32, size * 0.8), by = top + h * (roleOf(e.kind) === 'boss' ? 0.04 : 0.2) - 9;
    g.fillStyle = 'rgba(20,20,20,.7)'; g.beginPath(); g.roundRect(x - bw / 2, by, bw, 6, 3); g.fill();
    g.fillStyle = k > 0.5 ? '#4ade80' : k > 0.25 ? '#facc15' : '#f87171';
    g.beginPath(); g.roundRect(x - bw / 2 + 1, by + 1, (bw - 2) * k, 4, 2); g.fill();
    const active = ENEMY_STATUS_KEYS.filter(key => e[key]);
    if (e.slowT > 0) active.push('slow');
    if (e.shield > 0) active.push('shield');
    if (e.mad) active.push('enrage');
    if (ENEMIES[e.kind].regen && e.hp < e.max) active.push('regen');
    active.forEach((key, i) => badges.push([key, statusX(x, i, active.length, 16), Math.max(8, by - 8), key === 'shield' ? e.shield : 0]));
  }
  for (const [key, x, y, count] of badges) {
    drawStatusIcon(STATUS_PATHS[key], STATUS[key].color, x, y);
    if (count) {
      g.save(); g.font = 'bold 8px system-ui'; g.textAlign = 'center';
      g.lineWidth = 2; g.strokeStyle = '#102737'; g.strokeText(count, x + 6, y + 5);
      g.fillStyle = '#ecfeff'; g.fillText(count, x + 6, y + 5); g.restore();
    }
  }
}

// Theme particles (petals, sand, embers, snow). Stateless: each one's position is a function of time.
function drawAir() {
  const a = map.air, mod = (v, n) => (v % n + n) % n;
  g.fillStyle = a.color;
  for (let i = 0; i < a.n; i++) {
    const h1 = (i * 0.618) % 1, h2 = (i * 0.377 + 0.13) % 1;
    const x = mod(h1 * W + now * a.vx * (0.7 + h2 * 0.6) + Math.sin(now * 1.3 + i) * 6, W), y = mod(h2 * H + now * a.vy * (0.7 + h1 * 0.6), H);
    g.globalAlpha = 0.5 + 0.4 * Math.sin(now * 2 + i); g.beginPath(); g.arc(x, y, a.r, 0, TAU); g.fill();
  }
  g.globalAlpha = 1;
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
  g.drawImage(map.bg, 0, 0, W, H);
  if (map.drawLife) {
    g.save();
    map.drawLife(g, reduceSceneryMotion.matches ? 0 : now);
    g.restore();
  }
  for (const { path } of routes) drawPortal(path[0]);
  drawBoard(); drawWalls(); drawRoadTraps(); drawEnemies(); drawShots(); drawWisps(); drawAir();
  if (fx.dim) { g.fillStyle = `rgba(15,10,40,${fx.dim * 0.7})`; g.fillRect(-20, -20, W + 40, H + 40); }   // Total Eclipse
  drawFx(g); drawFocus();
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
