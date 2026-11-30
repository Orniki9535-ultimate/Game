// Game state and rules. Knows nothing about drawing beyond triggering fx.
let autoCd = 0, grid, cd, pop, kick, sel, enemies, shots, gold, lives, wave, spawnQ, spawnT, pause, over, bossKills, best = 1;
try { best = +localStorage.getItem('critBest') || 1 } catch (e) {}

const SEG = PATH.slice(1).map((p, i) => Math.hypot(p[0] - PATH[i][0], p[1] - PATH[i][1]));
const LEN = SEG.reduce((a, b) => a + b);
const pos = d => {                                            // distance along path -> [x, y]
  for (let i = 0; i < SEG.length; i++) {
    if (d <= SEG[i]) { const t = d / SEG[i]; return [PATH[i][0] + (PATH[i+1][0] - PATH[i][0]) * t, PATH[i][1] + (PATH[i+1][1] - PATH[i][1]) * t]; }
    d -= SEG[i];
  }
  return PATH[PATH.length - 1];
};
const center = i => [GX + (i % 4) * CELL + CELL / 2, GY + (i / 4 | 0) * CELL + CELL / 2];

function start() {
  grid = Array(16).fill(-1); cd = Array(16).fill(0); pop = Array(16).fill(0); kick = Array(16).fill(0);
  sel = -1; autoCd = 0; enemies = []; shots = []; gold = 30 + save.up.gold * 10; lives = 10 + save.up.lives; wave = 1; over = false; bossKills = 0;
  resetFx(); newWave();
}
function newWave() {
  spawnQ = waveList(wave); spawnT = 0; pause = 0;
  const boss = spawnQ.includes('boss');
  fx.banner = boss ? { text: 'Boss Wave ' + wave + '!', t: 0, color: '#fca5a5' } : { text: 'Wave ' + wave, t: 0 };
  sfx(boss ? 'boss' : 'wave');
}

function summon() {
  const free = grid.map((v, i) => v < 0 ? i : -1).filter(i => i >= 0);
  if (over || gold < COST || !free.length) return;
  const i = free[Math.random() * free.length | 0];
  gold -= COST; grid[i] = 0; pop[i] = 1;
  const [x, y] = center(i); ring(x, y, '#fff'); burst(x, y, '#fef3c7', 8, 80); sfx('summon');
}
function tap(i) {
  if (over || i < 0) return;
  if (sel < 0) { if (grid[i] >= 0) sel = i; }
  else if (sel === i) sel = -1;
  else if (grid[i] < 0) { grid[i] = grid[sel]; grid[sel] = -1; pop[i] = 0.5; sel = -1; }
  else if (grid[i] === grid[sel] && grid[i] < HEROES.length - 1) {
    const lv = ++grid[i]; grid[sel] = -1; sel = -1; pop[i] = 1;
    const [x, y] = center(i), c = HEROES[lv].aura;
    ring(x, y, c); burst(x, y, c, 16, 140); burst(x, y, '#fff', 8, 90);
    floatText(x, y - 30, 'Lv ' + (lv + 1) + '!', c, 16); sfx('merge');
  }
  else sel = i;
}

// Merge every same-level pair on the board, lowest level first so results can cascade upward.
const hasPair = () => HEROES.slice(0, -1).some((_, lv) => grid.filter(v => v === lv).length >= 2);
const autoReady = () => !over && wave >= AUTO_UNLOCK_WAVE && autoCd <= 0 && hasPair();
function autoMerge() {
  if (!autoReady()) return;
  for (let lv = 0; lv < HEROES.length - 1; lv++) {
    const idx = grid.map((v, i) => v === lv ? i : -1).filter(i => i >= 0);
    while (idx.length >= 2) {
      const a = idx.shift(), b = idx.shift(), [x, y] = center(b), c = HEROES[lv + 1].aura;
      grid[a] = -1; grid[b] = lv + 1; pop[b] = 1;
      ring(x, y, c); burst(x, y, c, 10, 120);
    }
  }
  sel = -1; autoCd = AUTO_CD; sfx('merge');
}

// Ends the run (death or quitting), pays out gems, and hands off to the results screen.
function endRun() {
  if (over) return;
  over = true; lives = Math.max(0, lives); sel = -1; fx.banner = null; sfx('over');
  const gems = runReward(wave, bossKills); grantReward(gems); onRunEnd(gems);
}

function update(dt) {
  updateFx(dt);
  if (over) return;
  autoCd = Math.max(0, autoCd - dt);
  if (spawnQ.length) {
    if ((spawnT -= dt) <= 0) {
      const kind = spawnQ.shift(), T = ENEMIES[kind], hp = Math.round(18 * 1.22 ** (wave - 1) * T.hp);
      enemies.push({ kind, d: 0, hp, max: hp, v: (38 + wave) * T.speed, flash: 0, ph: Math.random() * TAU });
      spawnT = kind === 'runner' ? 0.5 : 0.8;
    }
  } else if (!enemies.length && (pause += dt) > 2) { wave++; newWave(); }

  for (const e of enemies) { e.d += e.v * dt; e.flash -= dt; }
  for (const e of enemies) if (e.d >= LEN && e.hp > 0) {
    const n = ENEMIES[e.kind].leak; lives -= n; e.hp = 0; fx.shake = 0.25 + n * 0.1; fx.hurt = 0.4; sfx('leak');
    const [x, y] = PATH[PATH.length - 1]; floatText(x, y - 30, '-' + n, '#f87171', 18); burst(x, y, '#ef4444', 12);
  }

  grid.forEach((lv, i) => {
    if (lv < 0 || (cd[i] -= dt) > 0) return;
    const [cx, cy] = center(i);
    let tgt = null;                                           // furthest-along enemy in range
    for (const e of enemies) { const [x, y] = pos(e.d); if (e.hp > 0 && Math.hypot(x - cx, y - cy) < RANGE && (!tgt || e.d > tgt.d)) tgt = e; }
    if (!tgt) return;
    shots.push({ x: cx, y: cy - 6, tgt, dmg: Math.round(HEROES[lv].dmg * (1 + save.up.dmg * 0.1 + cardBonus(lv))), color: HEROES[lv].aura, size: 3 + lv * 0.6 });
    cd[i] = FIRE_CD; kick[i] = 1; sfx('shoot');
  });

  // ponytail: damage lands when the shot arrives, so a shot at an already-dead target fizzles (tiny overkill loss vs. instant hits)
  for (const s of shots) {
    const e = s.tgt; if (e.hp <= 0) { s.done = true; continue; }
    const [x, y] = pos(e.d), dx = x - s.x, dy = y - s.y, dist = Math.hypot(dx, dy), step = SHOT_SPEED * dt;
    if (dist > step + 6) { s.x += dx / dist * step; s.y += dy / dist * step; continue; }
    s.done = true; e.hp -= s.dmg; e.flash = 0.1;
    burst(x, y, s.color, 4, 70); floatText(x + (Math.random() * 16 - 8), y - 14, s.dmg, '#fff', 12); sfx('hit');
    if (e.hp <= 0) {
      const T = ENEMIES[e.kind]; gold += T.gold; sfx('kill');
      burst(x, y, T.body, T.size / 3, 130 + T.size); floatText(x, y - 30, '+' + T.gold, '#fde047', 15);
      if (e.kind === 'boss') { bossKills++; fx.shake = 0.4; ring(x, y, '#facc15'); }
    }
  }
  shots = shots.filter(s => !s.done);
  enemies = enemies.filter(e => e.hp > 0);
  for (let i = 0; i < 16; i++) { pop[i] = Math.max(0, pop[i] - dt * 2.5); kick[i] = Math.max(0, kick[i] - dt * 6); }

  if (lives <= 0) endRun();
  if (wave > best) { best = wave; try { localStorage.setItem('critBest', best) } catch (e) {} }
}
