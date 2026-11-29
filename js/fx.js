// Purely cosmetic effects: particles, floating text, rings, screen shake, wave banner.
const fx = { parts: [], texts: [], rings: [], shake: 0, hurt: 0, banner: null };

function resetFx() { Object.assign(fx, { parts: [], texts: [], rings: [], shake: 0, hurt: 0, banner: null }); }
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
  fx.shake = Math.max(0, fx.shake - dt);
  fx.hurt = Math.max(0, fx.hurt - dt);
  if (fx.banner && (fx.banner.t += dt) > 1.6) fx.banner = null;
}

function drawFx(g) {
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
