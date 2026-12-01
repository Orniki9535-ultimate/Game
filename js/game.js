// Game state and rules. Knows nothing about drawing beyond triggering fx.
let map, PATH, SEG, LEN, ROAD, startLives, walls, grid, cd, frost, born, pop, kick, sel, pick, enemies, shots, gold, lives, wave, spawnQ, spawnT, pause, over, bossKills, best = 1;
try { best = +localStorage.getItem('critBest') || 1 } catch (e) {}
let runDifficulty = 1;
const STAGE_DIFFICULTIES = [1, 2, 3, 4, 5];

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
const roadOf = P => Array.from({ length: N }, (_, i) => P.slice(1).some((b, k) => segDist(...center(i), P[k], b) < 28)); // unbuildable cells
function setMap(m, difficulty = 1) {                          // pick the stage; start() then plays it
  runDifficulty = hasStageMultipliers(m) && STAGE_DIFFICULTIES.includes(difficulty) ? difficulty : 1;
  map = m; PATH = m.path; ROAD = roadOf(PATH); ENEMIES = m.enemies; ENEMY_SPR = m.spr;
  SEG = PATH.slice(1).map((p, i) => Math.hypot(p[0] - PATH[i][0], p[1] - PATH[i][1])); LEN = SEG.reduce((a, b) => a + b);
}
const spent = tw => TOWERS[tw.t].cost * 2 ** tw.lv;        // gold sunk into a tower = price of its next upgrade
const refund = tw => Math.floor(spent(tw) * 0.7);
const dmgOf = tw => Math.round(TOWERS[tw.t].dmg * DMG_GROWTH ** tw.lv * (1 + save.up.dmg * 0.1 + cardBonus(tw.t)) * (1 + (tw.bf ? tw.bf.dmg : 0)) * (trait(tw.t).dmg || 1));
// Support aura radius grows with levels, stars and Resonance.
const rangeOf = tw => {
  const T = TOWERS[tw.t], tr = trait(tw.t);
  return T.range * (T.buff ? (1 + (tw.lv || 0) * 0.1 + stars(tw.t) * 0.04) * (tr.outgoingBuff ? tr.range : 1)
    : (1 + (tw.bf ? tw.bf.rng : 0)) * (tr.range || 1));
};
const outgoingBuffOf = k => trait(k).outgoingBuff || 1;
const auraStrength = (k, lv) => (1 + lv * 0.25) * outgoingBuffOf(k);
const farmOf = tw => Math.round(TOWERS[tw.t].farm * ((tw.lv || 0) + 1) * (1 + cardBonus(tw.t)) * (trait(tw.t).farm || 1));   // gold per tick; card stars add gold like they add damage
const cdOf = tw => TOWERS[tw.t].cd * (trait(tw.t).cd || 1) / (1 + (tw.bf ? tw.bf.spd : 0)) / (tw.haste > 0 ? 1 + tw.hasteBonus : 1);
const baseHp = () => 18 * 1.22 ** (wave - 1) * waveK(wave).hp;   // a plain enemy's hp this wave
const killGold = tw => (trait(tw.t).gold || 0) + (tw.richT > 0 ? tw.richN : 0);   // extra gold per kill: Greedy trait + Golden Rain
const near = (i, x, y, r) => { const [a, b] = center(i); return Math.hypot(a - x, b - y) <= r; };

function start() {
  grid = Array(N).fill(null); cd = Array(N).fill(0); frost = Array(N).fill(0); born = []; pop = Array(N).fill(0); kick = Array(N).fill(0);
  sel = -1; pick = teamTowers()[0]; enemies = []; shots = []; walls = []; gold = Math.round((30 + save.up.gold * 10) * map.goldK); startLives = lives = map.lives + save.up.lives; wave = 1; over = false; bossKills = 0;
  resetFx(); newWave();
}
function newWave() {
  const last = wave === map.waves, q = waveList(wave);
  if (last && map.finalBosses) q.push(...Array(map.finalBosses - 1).fill('boss'));
  spawnQ = q.map(pickKind); spawnT = 0; pause = 0;
  const boss = spawnQ.find(k => roleOf(k) === 'boss');
  fx.banner = last ? { text: 'Final Wave!', t: 0, color: '#fca5a5' } : boss ? { text: ENEMIES[boss].name + '!', t: 0, color: '#fca5a5' } : { text: 'Wave ' + wave, t: 0 };
  if (map.rotate && (wave - 1) % map.rotate.every === 0) {   // Infinity: a new stage's enemies take over
    const { src, loop } = stageOf(wave); fx.banner = { text: src.name + (loop ? ' +' + loop : ''), t: 0, color: src.color === '#7c3aed' ? '#c4b5fd' : '#fde047' };
  }
  sfx(boss ? 'boss' : 'wave');
}

// Tap: a tower selects it (upgrade/sell), empty grass builds the tower picked in the bar; while one is selected, any tap closes it.
function tap(i) {
  if (over || i < 0 || ROAD[i] || sel >= 0) { sel = -1; return; }   // any tap while a tower is selected just closes it
  if (grid[i]) { sel = i; return; }
  const T = TOWERS[pick], [x, y] = center(i);
  if (gold < T.cost) { floatText(x, y, 'Need ' + T.cost, '#fca5a5', 13); return; }
  gold -= T.cost; grid[i] = { t: pick, lv: 0 }; cd[i] = 0; pop[i] = 1;
  ring(x, y, '#fff'); burst(x, y, T.aura, 8, 80); sfx('summon');
}
const canUpgrade = () => !over && sel >= 0 && grid[sel].lv < MAX_LV && gold >= spent(grid[sel]);
function upgrade() {
  if (!canUpgrade()) return;
  const tw = grid[sel]; gold -= spent(tw); tw.lv++; pop[sel] = 1;
  const [x, y] = center(sel), c = TOWERS[tw.t].aura;
  ring(x, y, c); burst(x, y, c, 16, 140); burst(x, y, '#fff', 8, 90);
  floatText(x, y - 24, 'Lv ' + (tw.lv + 1) + '!', c, 16); sfx('merge');
}
function sell() {
  if (over || sel < 0) return;
  const n = refund(grid[sel]), [x, y] = center(sel);
  walls = walls.filter(w => w.owner !== grid[sel]);
  gold += n; grid[sel] = null; sel = -1;
  floatText(x, y - 20, '+' + n, '#fde047', 15); burst(x, y, '#fef3c7', 8, 80); sfx('kill');
}

// Ends the run (death, quitting, or clearing the stage), pays out gems, and hands off to the results screen.
// Clearing gives 1-3 stars by lives kept, plus the map's clear bonus (doubled the first time).
function endRun(won = false) {
  if (over) return;
  over = true; lives = Math.max(0, lives); sel = -1; fx.banner = null; sfx(won ? 'boss' : 'over');
  const cleared = won ? wave : wave - 1, previousStars = save.stars[map.id] || 0;
  const r = { won, cleared, bonus: 0, stars: 0, scrolls: 0 };
  if (won) {
    r.stars = lives >= startLives ? 3 : lives * 2 >= startLives ? 2 : 1;
    r.bonus = map.clear * (previousStars ? 1 : 2) * runDifficulty;
    if (map.waves && r.stars === 3 && previousStars < 3) r.scrolls = 1;
    save.stars[map.id] = Math.max(previousStars, r.stars);
  }
  r.gems = runReward(cleared, bossKills) * runDifficulty + r.bonus;
  if (!map.waves) r.scrolls = bossKills * (map.scrollsPerBoss || 0);
  grantReward(r.gems, r.scrolls); onRunEnd(r);
}

// Infinity: which stage's enemies wave w uses, and how many times the stages have looped.
function stageOf(w) {
  const src = infinityStages(), k = (w - 1) / map.rotate.every | 0;
  return { src: src[k % src.length], loop: k / src.length | 0 };
}
// Enemy stat multipliers for wave w: the map's own, or on Infinity the current stage's grown by loop.
function waveK(w) {
  if (!map.rotate) return { hp: map.hp * runDifficulty, speed: map.speed };
  const { src, loop } = stageOf(w);
  return { hp: map.hp * src.hp * map.rotate.hp ** loop, speed: map.speed * src.speed * (1 + map.rotate.speed * loop) };
}
const pickKind = role => ENEMIES[role] ? role : stageOf(wave).src.id + '.' + role;   // role -> enemy key
// mini = split-off or summoned: drawn smaller, worth 1 gold, never splits again.
function spawn(kind, d = 0, hpK = 1, mini = false) {
  const T = ENEMIES[kind], K = waveK(wave), hp = Math.max(1, Math.round(18 * 1.22 ** (wave - 1) * T.hp * K.hp * hpK));
  enemies.push({ kind, d: Math.max(0, d), hp, max: hp, v: (38 + wave) * T.speed * K.speed, flash: 0, slowT: 0, slowK: 1, ph: Math.random() * TAU, t: 0, mini, mad: false });
}
function freezeAt(x, y, r, t) {                               // towers within r stop for t seconds
  ring(x, y, '#7dd3fc'); burst(x, y, '#e0f2fe', 14, 120);
  grid.forEach((tw, i) => { if (tw && Math.hypot(center(i)[0] - x, center(i)[1] - y) < r) { cd[i] = Math.max(cd[i], t); frost[i] = t; } });
}

// Enemy abilities (set per enemy in js/maps/<id>/enemies.js): dodge, armor, noSlow, regen, dash, enrage,
// summon, freezeAura, plus on death: split, freeze. Kids from split/summon go to `born` and join next frame.
function hit(e, s) {
  const [x, y] = pos(e.d), T = ENEMIES[e.kind];
  if (T.dodge && Math.random() < T.dodge) { floatText(x, y - 14, 'Miss', '#e5e7eb', 12); return; }
  const dmg = Math.max(1, Math.round(s.dmg * (1 - (T.armor || 0))));
  e.hp -= dmg; e.flash = 0.1;
  if (s.T.slow && !T.noSlow) { e.slowT = SLOW_TIME; e.slowK = s.T.slow; }
  burst(x, y, s.color, 4, 70); floatText(x + (Math.random() * 16 - 8), y - 14, dmg, s.crit ? '#fde047' : T.armor ? '#cbd5e1' : '#fff', s.crit ? 16 : 12); sfx('hit');
  if (e.hp > 0) return;
  const g = (e.mini ? 1 : T.gold) + (s.gold || 0); gold += g; sfx('kill');
  burst(x, y, T.body, T.size / 3, 130 + T.size); floatText(x, y - 30, '+' + g, '#fde047', 15);
  if (roleOf(e.kind) === 'boss') { bossKills++; fx.shake = 0.4; ring(x, y, '#facc15'); }
  if (T.split && !e.mini) for (let k = 0; k < T.split.n; k++) born.push([T.split.kind, e.d - k * 12, T.split.hp, true]);
  if (T.freeze) freezeAt(x, y, T.freeze.r, T.freeze.t);
}

// Legendary+ skill. Returns false (keeps charging) while no enemy qualifies.
function cast(tw, i) {
  const T = TOWERS[tw.t], S = T.skill, [cx, cy] = center(i);
  let es = enemies.filter(e => e.hp > 0 && (!S.r || Math.hypot(pos(e.d)[0] - cx, pos(e.d)[1] - cy) < S.r));
  if (S.top) es = es.sort((a, b) => b.hp - a.hp).slice(0, S.top);
  if (!es.length) return false;
  let pts = es.map(e => pos(e.d));
  if (S.mult) { const s = { dmg: Math.round(dmgOf(tw) * S.mult), T: { slow: S.slow }, gold: killGold(tw), color: T.aura }; for (const e of es) hit(e, s); }
  if (S.gold) { const n = S.gold * (tw.lv + 1); gold += n; floatText(cx, cy - 34, '+' + n, '#fde047', 15); }
  if (S.haste || S.rich) {                                     // timed boosts for allies in the aura
    pts = [];
    const n = Math.round(S.rich ? S.rich.n * auraStrength(tw.t, tw.lv) * (1 + cardBonus(tw.t)) : 0);
    grid.forEach((o, j) => {
      if (!o || j === i || !near(j, cx, cy, rangeOf(tw))) return;
      if (S.haste) {
        o.hasteBonus = Math.max(outgoingBuffOf(tw.t), o.haste > 0 ? o.hasteBonus : 0);
        o.haste = S.haste;
      }
      if (S.rich) { o.richN = Math.max(n, o.richT > 0 ? o.richN : 0); o.richT = S.rich.t; }   // two squirrels: keep the bigger bonus
      pts.push(center(j));
    });
  }
  if (S.wisps) { pts = [[cx, cy]]; for (let k = 0; k < S.wisps; k++) tw.wisps.push({ x: cx, y: cy, cd: 0, life: S.wispT, ph: k * 2 }); }
  if (S.walls) {
    for (const w of walls) if (w.owner === tw) w.hp = w.max;
    while (walls.filter(w => w.owner === tw).length < T.walls && placeWall(tw, i));
    pts = walls.filter(w => w.owner === tw).map(w => pos(w.d));
  }
  skillFx(S.fx, cx, cy, S.r, pts, S.col || T.aura); sfx('summon');
  return true;
}

// Summoner: a wall on the road spot in range closest to the castle, not on top of another wall.
function placeWall(tw, i) {
  const [cx, cy] = center(i);
  for (let d = LEN - 20; d > 20; d -= 4) {
    const [x, y] = pos(d);
    if (Math.hypot(x - cx, y - cy) < rangeOf(tw) && walls.every(w => Math.abs(w.d - d) > 30)) {
      const hp = baseHp() * 4 * (tw.lv + 1);
      walls.push({ d, hp, max: hp, owner: tw }); burst(x, y, '#a16207', 8, 80); return true;
    }
  }
  return false;
}

// Summoner: wisps fly to the furthest enemy in range and strike it, otherwise orbit their owner.
function updateWisps(tw, i, dt) {
  const T = TOWERS[tw.t], [cx, cy] = center(i);
  tw.wisps = (tw.wisps || []).filter(w => (w.life -= dt) > 0);
  while (tw.wisps.filter(w => w.life === Infinity).length < T.wisps) tw.wisps.push({ x: cx, y: cy, cd: 0, life: Infinity, ph: Math.random() * TAU });
  let tgt = null;
  for (const e of enemies) if (e.hp > 0 && (!tgt || e.d > tgt.d) && Math.hypot(pos(e.d)[0] - cx, pos(e.d)[1] - cy) < rangeOf(tw)) tgt = e;
  for (const w of tw.wisps) {
    w.cd -= dt; w.ph += dt * 3;
    const [tx, ty] = tgt ? pos(tgt.d) : [cx + Math.cos(w.ph) * 18, cy - 10 + Math.sin(w.ph) * 8];
    const dx = tx - w.x, dy = ty - w.y, dist = Math.hypot(dx, dy), step = 200 * dt;
    if (dist > step) { w.x += dx / dist * step; w.y += dy / dist * step; } else { w.x = tx; w.y = ty; }
    if (tgt && tgt.hp > 0 && dist < 12 && w.cd <= 0) { hit(tgt, { dmg: dmgOf(tw), T: {}, gold: killGold(tw), color: T.aura }); w.cd = cdOf(tw); }
  }
}

// Support auras: each tower takes the strongest of each buff kind from supports in range (no stacking).
function applyBuffs() {
  grid.forEach(tw => { if (tw) tw.bf = { dmg: 0, spd: 0, rng: 0 }; });
  grid.forEach((s, j) => {
    const B = s && TOWERS[s.t].buff; if (!B) return;
    const [sx, sy] = center(j), k = auraStrength(s.t, s.lv);
    grid.forEach((tw, i) => { if (tw && i !== j && near(i, sx, sy, rangeOf(s))) for (const b in B) tw.bf[b] = Math.max(tw.bf[b], B[b] * k); });
  });
}

function update(dt) {
  updateFx(dt);
  if (over) return;
  if (spawnQ.length) {
    if ((spawnT -= dt) <= 0) {
      const kind = spawnQ.shift(); spawn(kind);
      spawnT = roleOf(kind) === 'runner' ? 0.5 : 0.8;
    }
  } else if (!enemies.length && (pause += dt) > 2) { if (wave === map.waves) return endRun(true); wave++; newWave(); }

  for (const e of enemies) {
    const T = ENEMIES[e.kind], [x, y] = pos(e.d); e.t += dt;
    if (T.regen && e.hp < e.max) e.hp = Math.min(e.max, e.hp + e.max * T.regen * dt);
    if (T.enrage && !e.mad && e.hp < e.max * T.enrage.below) { e.mad = true; e.v *= T.enrage.speed; floatText(x, y - 40, 'Enraged!', '#f87171', 16); fx.shake = 0.2; }
    if (T.summon && e.t >= T.summon.every) {
      e.t = 0; ring(x, y, T.body); floatText(x, y - 40, 'Summon!', '#fde68a', 14);
      for (let k = 0; k < T.summon.n; k++) born.push([T.summon.kind, e.d - 14 - k * 14, T.summon.hp, true]);
    }
    if (T.freezeAura && e.t >= T.freezeAura.every) { e.t = 0; freezeAt(x, y, T.freezeAura.r, T.freezeAura.t); }
    const dash = T.dash && e.t % T.dash.every < T.dash.time ? T.dash.k : 1;
    const step = e.v * (e.slowT > 0 ? e.slowK : 1) * dash * dt;  // the nearest wall ahead stops the enemy, which bites it
    const w = walls.reduce((b, w) => w.d - 14 >= e.d - 0.5 && w.d - 14 <= e.d + step && (!b || w.d < b.d) ? w : b, null);
    if (w) { e.d = Math.max(e.d, w.d - 14); w.hp -= BITE[roleOf(e.kind)] * baseHp() * dt; } else e.d += step;
    e.flash -= dt; e.slowT -= dt;
  }
  for (const w of walls) if (w.hp <= 0) { const [x, y] = pos(w.d); burst(x, y, '#a16207', 12, 120); sfx('hit'); }
  walls = walls.filter(w => w.hp > 0);
  for (const e of enemies) if (e.d >= LEN && e.hp > 0) {
    const n = ENEMIES[e.kind].leak; lives -= n; e.hp = 0; fx.shake = 0.25 + n * 0.1; fx.hurt = 0.4; sfx('leak');
    const [x, y] = PATH[PATH.length - 1]; floatText(x, y - 30, '-' + n, '#f87171', 18); burst(x, y, '#ef4444', 12);
  }

  applyBuffs();
  grid.forEach((tw, i) => {
    if (!tw) return;
    const T = TOWERS[tw.t], tr = trait(tw.t), [cx, cy] = center(i);
    tw.haste = (tw.haste || 0) - dt; tw.richT = (tw.richT || 0) - dt;
    if (frost[i] <= 0) {                                       // frozen towers' wisps and skills wait too
      if (T.wisps) updateWisps(tw, i, dt);
      if (T.skill && (tw.sk = (tw.sk || 0) + dt) >= T.skill.cd && cast(tw, i)) tw.sk = 0;
    }
    if (T.buff || T.wisps || (cd[i] -= dt) > 0) return;
    if (T.walls) { if (walls.filter(w => w.owner === tw).length < T.walls) placeWall(tw, i); cd[i] = T.cd; return; }
    if (T.farm) {
      const n = farmOf(tw); gold += n; cd[i] = T.cd * (tr.cd || 1); kick[i] = 1;
      floatText(cx, cy - 22, '+' + n, '#fde047', 14); sfx('kill'); return;
    }
    let tgt = null, top = -1;                                // furthest along, or most hp for 'strong'
    for (const e of enemies) {
      const [x, y] = pos(e.d), score = T.target === 'strong' ? e.hp : e.d;
      if (e.hp > 0 && Math.hypot(x - cx, y - cy) < rangeOf(tw) && score > top) { top = score; tgt = e; }
    }
    if (!tgt) return;
    const crit = Math.random() < (tr.crit || 0);
    shots.push({ x: cx, y: cy - 6, tgt, T, dmg: dmgOf(tw) * (crit ? 2 : 1), crit, gold: killGold(tw), color: T.aura, size: 3 + tw.lv * 0.6 + (T.splash ? 2 : 0) });
    cd[i] = cdOf(tw); kick[i] = 1; sfx('shoot');
  });

  // ponytail: damage lands when the shot arrives, so a shot at an already-dead target fizzles (tiny overkill loss vs. instant hits)
  for (const s of shots) {
    const e = s.tgt; if (e.hp <= 0) { s.done = true; continue; }
    const [x, y] = pos(e.d), dx = x - s.x, dy = y - s.y, dist = Math.hypot(dx, dy), step = SHOT_SPEED * dt;
    if (dist > step + 6) { s.x += dx / dist * step; s.y += dy / dist * step; continue; }
    s.done = true;
    if (!s.T.splash) { hit(e, s); continue; }
    ring(x, y, s.color);
    for (const o of enemies) { const [ox, oy] = pos(o.d); if (o.hp > 0 && Math.hypot(ox - x, oy - y) < s.T.splash) hit(o, s); }
  }
  shots = shots.filter(s => !s.done);
  enemies = enemies.filter(e => e.hp > 0);
  for (const b of born.splice(0)) spawn(...b);
  for (let i = 0; i < N; i++) { frost[i] = Math.max(0, frost[i] - dt); pop[i] = Math.max(0, pop[i] - dt * 2.5); kick[i] = Math.max(0, kick[i] - dt * 6); }

  if (lives <= 0) endRun();
  if (!map.waves && wave > best) { best = wave; try { localStorage.setItem('critBest', best) } catch (e) {} }
}
