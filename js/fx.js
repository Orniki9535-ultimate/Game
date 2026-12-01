// Purely cosmetic effects: particles, floating text, rings, screen shake, wave banner.
const fx = { parts: [], texts: [], rings: [], sk: [], shake: 0, hurt: 0, dim: 0, banner: null };

function resetFx() { Object.assign(fx, { parts: [], texts: [], rings: [], sk: [], shake: 0, hurt: 0, dim: 0, banner: null }); }
// Skill looks, one per skill so they read apart: nova ring, beam, chain lightning, light pillars,
// petals, eclipse (board dims + gold rings), slash, aurora bands, sparks (wisps / timber).
function skillFx(k, x, y, r, pts, color) {
  if (k === 'wisps' || k === 'timber' || k === 'coins') { for (const [px, py] of pts) burst(px, py, color, 8, 70); return; }
  if (k === 'petals') {
    for (let n = 0; n < 24; n++) {
      const a = Math.random() * TAU, d = Math.random() * r;
      fx.parts.push({ x: x + Math.cos(a) * d, y: y + Math.sin(a) * d - 20, vx: (Math.random() - 0.5) * 40, vy: -70, t: 0, life: 0.9, r: 2.6, color });
    }
    return;
  }
  if (k === 'eclipse') fx.dim = 0.7;
  if (k === 'chain') {                                         // jagged path tower -> each target in turn
    const p = [[x, y]];
    for (const q of pts) { const [a, b] = p[p.length - 1]; for (const t of [0.33, 0.66]) p.push([a + (q[0] - a) * t + Math.random() * 16 - 8, b + (q[1] - b) * t + Math.random() * 16 - 8]); p.push(q); }
    pts = p;
  }
  fx.sk.push({ k, x, y, r, pts, color, t: 0, life: k === 'eclipse' ? 0.7 : 0.5 });
}
function burst(x, y, color, n = 10, speed = 110) {
  for (let i = 0; i < n; i++) {
    const a = Math.random() * TAU, s = speed * (0.4 + Math.random() * 0.8);
    fx.parts.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - 50, t: 0, life: 0.45 + Math.random() * 0.3, r: 1.8 + Math.random() * 2.4, color });
  }
}
function floatText(x, y, text, color = '#fff', size = 13) { fx.texts.push({ x, y, text, color, size, t: 0, life: 0.8 }); }
function ring(x, y, color) { fx.rings.push({ x, y, color, t: 0, life: 0.45 }); }

function updateFx(dt) {
  for (const p of fx.parts) { p.t += dt; p.vy += 320 * dt; p.x += p.vx * dt; p.y += p.vy * dt; }
  for (const t of fx.texts) { t.t += dt; t.y -= 34 * dt; }
  for (const r of fx.rings) r.t += dt;
  fx.parts = fx.parts.filter(p => p.t < p.life);
  fx.texts = fx.texts.filter(t => t.t < t.life);
  fx.rings = fx.rings.filter(r => r.t < r.life);
  for (const s of fx.sk) s.t += dt;
  fx.sk = fx.sk.filter(s => s.t < s.life);
  fx.dim = Math.max(0, fx.dim - dt);
  fx.shake = Math.max(0, fx.shake - dt);
  fx.hurt = Math.max(0, fx.hurt - dt);
  if (fx.banner && (fx.banner.t += dt) > 1.6) fx.banner = null;
}

function drawFx(g) {
  g.lineCap = 'round';
  for (const s of fx.sk) {
    const k = s.t / s.life;
    g.globalAlpha = 1 - k; g.strokeStyle = g.fillStyle = s.color;
    if (s.k === 'nova') { g.lineWidth = 10 * (1 - k) + 2; g.beginPath(); g.arc(s.x, s.y, s.r * Math.min(1, k * 1.6), 0, TAU); g.stroke(); }
    if (s.k === 'beam') for (const [px, py] of s.pts) { g.lineWidth = 7 * (1 - k) + 1; g.beginPath(); g.moveTo(s.x, s.y); g.lineTo(px, py); g.stroke(); }
    if (s.k === 'chain') { g.lineWidth = 3; g.beginPath(); s.pts.forEach((p, i) => i ? g.lineTo(...p) : g.moveTo(...p)); g.stroke(); }
    for (const [px, py] of s.pts) {
      if (s.k === 'pillar') { const w = 10 * (1 - k) + 2; g.fillRect(px - w / 2, py - 200 * (1 - k * 0.5), w, 200 * (1 - k * 0.5)); }
      if (s.k === 'eclipse') { g.lineWidth = 3; g.beginPath(); g.arc(px, py, 8 + 10 * k, 0, TAU); g.stroke(); }
      if (s.k === 'slash') { g.lineWidth = 3; for (const o of [-6, 0, 6]) { g.beginPath(); g.moveTo(px - 10 + o, py - 12); g.lineTo(px + 6 + o, py + 10); g.stroke(); } }
      if (s.k === 'aurora') ['#86efac', '#a5f3fc', '#f0abfc'].forEach((c, n) => {
        g.strokeStyle = c; g.lineWidth = 3; g.beginPath(); g.arc(px, py - 14 - k * 10 + n * 4, 14 - n * 2, Math.PI * 1.1, Math.PI * 1.9); g.stroke(); });
    }
  }
  for (const r of fx.rings) {
    const k = r.t / r.life;
    g.globalAlpha = 1 - k; g.strokeStyle = r.color; g.lineWidth = 4 * (1 - k) + 1;
    g.beginPath(); g.arc(r.x, r.y, 10 + 30 * k, 0, TAU); g.stroke();
  }
  for (const p of fx.parts) {
    g.globalAlpha = 1 - p.t / p.life; g.fillStyle = p.color;
    g.beginPath(); g.arc(p.x, p.y, p.r, 0, TAU); g.fill();
  }
  g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round';
  for (const t of fx.texts) {
    const k = t.t / t.life, pop = k < 0.15 ? 0.6 + k / 0.15 * 0.5 : 1.1 - Math.min(k, 0.4) * 0.25;
    g.globalAlpha = k > 0.6 ? (1 - k) / 0.4 : 1;
    g.font = `800 ${t.size * pop}px system-ui`;
    g.lineWidth = 3.5; g.strokeStyle = 'rgba(30,20,10,.85)'; g.strokeText(t.text, t.x, t.y);
    g.fillStyle = t.color; g.fillText(t.text, t.x, t.y);
  }
  g.globalAlpha = 1;
}

function drawBanner(g) {
  if (!fx.banner) return;
  const t = fx.banner.t, inK = Math.min(t / 0.25, 1), outK = t > 1.3 ? (t - 1.3) / 0.3 : 0;
  const x = W / 2 + (1 - inK) * -W + outK * W;
  g.globalAlpha = 1 - outK;
  g.fillStyle = 'rgba(30,58,43,.85)';
  g.beginPath(); g.roundRect(x - 110, 22, 220, 44, 22); g.fill();
  g.fillStyle = fx.banner.color || '#fde047'; g.font = '800 24px system-ui'; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillText(fx.banner.text, x, 45);
  g.globalAlpha = 1;
}
