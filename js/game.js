// Game state and rules. Knows nothing about drawing beyond triggering fx.
let grid, cd, pop, kick, sel, enemies, shots, gold, lives, wave, spawnQ, spawnT, pause, over, bossKills, best = 1;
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
const center = i => [(i % COLS) * CELL + CELL / 2, (i / COLS | 0) * CELL + CELL / 2];
const segDist = (x, y, [ax, ay], [bx, by]) => {
  const t = Math.max(0, Math.min(1, ((x - ax) * (bx - ax) + (y - ay) * (by - ay)) / ((bx - ax) ** 2 + (by - ay) ** 2)));
  return Math.hypot(x - ax - t * (bx - ax), y - ay - t * (by - ay));
};
const ROAD = Array.from({ length: N }, (_, i) => PATH.slice(1).some((b, k) => segDist(...center(i), PATH[k], b) < 28)); // unbuildable cells
const spent = lv => COST * 2 ** lv;                         // gold sunk into a tower of this level = price of its next upgrade
const refund = lv => Math.floor(spent(lv) * 0.7);

function start() {
  grid = Array(N).fill(-1); cd = Array(N).fill(0); pop = Array(N).fill(0); kick = Array(N).fill(0);
  sel = -1; enemies = []; shots = []; gold = 30 + save.up.gold * 10; lives = 10 + save.up.lives; wave = 1; over = false; bossKills = 0;
  resetFx(); newWave();
}
function newWave() {
  spawnQ = waveList(wave); spawnT = 0; pause = 0;
  const boss = spawnQ.includes('boss');
  fx.banner = boss ? { text: 'Boss Wave ' + wave + '!', t: 0, color: '#fca5a5' } : { text: 'Wave ' + wave, t: 0 };
  sfx(boss ? 'boss' : 'wave');
}

// Tap: empty grass builds, a tower selects (for upgrade/sell), road deselects.
function tap(i) {
  if (over || i < 0 || ROAD[i]) { sel = -1; return; }
  if (grid[i] >= 0) { sel = sel === i ? -1 : i; return; }
  sel = -1;
  const [x, y] = center(i);
  if (gold < COST) { floatText(x, y, 'Need ' + COST, '#fca5a5', 13); return; }
  gold -= COST; grid[i] = 0; pop[i] = 1;
  ring(x, y, '#fff'); burst(x, y, '#fef3c7', 8, 80); sfx('summon');
}
const canUpgrade = () => !over && sel >= 0 && grid[sel] < HEROES.length - 1 && gold >= spent(grid[sel]);
function upgrade() {
  if (!canUpgrade()) return;
  gold -= spent(grid[sel]); const lv = ++grid[sel]; pop[sel] = 1;
  const [x, y] = center(sel), c = HEROES[lv].aura;
  ring(x, y, c); burst(x, y, c, 16, 140); burst(x, y, '#fff', 8, 90);
  floatText(x, y - 24, 'Lv ' + (lv + 1) + '!', c, 16); sfx('merge');
}
function sell() {
  if (over || sel < 0) return;
  const n = refund(grid[sel]), [x, y] = center(sel);
  gold += n; grid[sel] = -1; sel = -1;
  floatText(x, y - 20, '+' + n, '#fde047', 15); burst(x, y, '#fef3c7', 8, 80); sfx('kill');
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
    shots.push({ x: cx, y: cy - 6, tgt, dmg: Math.round(HEROES[lv].dmg * (1 + save.up.dmg * 0.1)), color: HEROES[lv].aura, size: 3 + lv * 0.6 });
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
  for (let i = 0; i < N; i++) { pop[i] = Math.max(0, pop[i] - dt * 2.5); kick[i] = Math.max(0, kick[i] - dt * 6); }

  if (lives <= 0) endRun();
  if (wave > best) { best = wave; try { localStorage.setItem('critBest', best) } catch (e) {} }
}
