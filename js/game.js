// Game state and rules. Knows nothing about drawing beyond triggering fx.
let map, routes, ROAD, startLives, walls, grid, cd, frost, born, pop, kick, sel, pick, enemies, shots, gold, lives, wave, spawnQ, spawnT, spawnIndex, pause, over, bossKills, best = save.bestWave;
let runDifficulty = 1;
let runDaily = false;                                         // Endless: whether this run's element is the element of the day
let boon, picking = false, offer = [], xp = 0, lvl = 1, cardsDue = 0, rerolls = 0;                        // Endless cards taken this run (see BOONS), and the 3 on offer
const newBoon = () => ({ dmg: 1, spd: 1, rng: 0, crit: 0, boss: 0, gold: 0, farm: 0, cap: 0, capK: {}, lives: 0, taken: {} });   // taken: card name -> picks per tier
let roadTraps = [];
const STAGE_DIFFICULTIES = [1, 2, 3, 4, 5];

const pos = (d, route = 0) => {                                // distance along a route -> [x, y]
  const { path, segments } = routes[route];
  for (let i = 0; i < segments.length; i++) {
    if (d <= segments[i]) { const t = d / segments[i]; return [path[i][0] + (path[i+1][0] - path[i][0]) * t, path[i][1] + (path[i+1][1] - path[i][1]) * t]; }
    d -= segments[i];
  }
  return path.at(-1);
};
const enemyPos = e => pos(e.d, e.route);
const remainingRoad = e => routes[e.route ?? 0].length - e.d;
const stagePaths = m => [m.path, ...(m.alternatePaths || [])];
const center = i => [(i % COLS) * CELL + CELL / 2, (i / COLS | 0) * CELL + CELL / 2];
const segDist = (x, y, [ax, ay], [bx, by]) => {
  const t = Math.max(0, Math.min(1, ((x - ax) * (bx - ax) + (y - ay) * (by - ay)) / ((bx - ax) ** 2 + (by - ay) ** 2)));
  return Math.hypot(x - ax - t * (bx - ax), y - ay - t * (by - ay));
};
const stageRoad = m => Array.from({ length: N }, (_, i) => stagePaths(m).some(path => path.slice(1).some((b, k) => segDist(...center(i), path[k], b) < 28)));
function setMap(m, difficulty = 1) {                          // pick the stage; start() then plays it
  runDifficulty = hasStageMultipliers(m) && STAGE_DIFFICULTIES.includes(difficulty) ? difficulty : 1;
  map = m; ROAD = stageRoad(m); ENEMIES = m.enemies; ENEMY_SPR = m.spr;
  routes = stagePaths(m).map(path => {
    const segments = path.slice(1).map((p, i) => Math.hypot(p[0] - path[i][0], p[1] - path[i][1]));
    return { path, segments, length: segments.reduce((a, b) => a + b) };
  });
}
const spent = tw => TOWERS[tw.t].cost * 2 ** tw.lv;        // gold sunk into a tower = price of its next upgrade
const refund = tw => Math.floor(spent(tw) * 0.7);
const dmgOf = tw => Math.round(TOWERS[tw.t].dmg * DMG_GROWTH ** tw.lv * (1 + save.up.dmg * 0.1 + cardBonus(tw.t) + codexBonus()) * (1 + (tw.bf ? tw.bf.dmg : 0)) * (trait(tw.t).dmg || 1) * boon.dmg * (map.waves ? 1 : 1.05 ** save.up.eAtk));
// Support aura radius grows with levels, stars and Resonance.
const rangeOf = tw => {
  const T = TOWERS[tw.t], tr = trait(tw.t);
  return T.range * (T.buff ? (1 + (tw.lv || 0) * 0.1 + stars(tw.t) * 0.04) * (tr.outgoingBuff ? tr.range : 1)
    : (1 + (tw.bf ? tw.bf.rng : 0)) * (tr.range || 1) * (1 + boon.rng));
};
const outgoingBuffOf = k => trait(k).outgoingBuff || 1;
const auraStrength = (k, lv) => (1 + lv * 0.25) * outgoingBuffOf(k);
const AURA_STATUS = { dmg: 'damage', spd: 'speed', rng: 'range' };
function towerStatuses(tw, frozen = 0) {
  const active = [];
  if (frozen > 0) active.push({ key: 'freeze', seconds: frozen, source: tw.frozenBy });
  for (const [stat, key] of Object.entries(AURA_STATUS)) if (tw.bf?.[stat]) active.push({ key, bonus: tw.bf[stat], source: tw.buffBy?.[stat] });
  if (tw.haste > 0) active.push({ key: 'haste', bonus: tw.hasteBonus, seconds: tw.haste, source: tw.hasteBy });
  if (tw.richT > 0) active.push({ key: 'rich', gold: tw.richN, seconds: tw.richT, source: tw.richBy });
  return active;
}
const farmOf = tw => Math.round(TOWERS[tw.t].farm * ((tw.lv || 0) + 1) * (1 + cardBonus(tw.t)) * (trait(tw.t).farm || 1) * (1 + boon.farm));   // gold per tick; card stars add gold like they add damage
const cdOf = tw => TOWERS[tw.t].cd * (trait(tw.t).cd || 1) / (1 + (tw.bf ? tw.bf.spd : 0)) / (tw.haste > 0 ? 1 + tw.hasteBonus : 1) / boon.spd;
// Per-wave hp growth: x1.22 a wave, softened on Infinity after rotate.soft (see js/maps/infinity/map.js).
const hpScale = w => map.rotate && w > map.rotate.soft ? 1.22 ** (map.rotate.soft - 1) * map.rotate.growth ** (w - map.rotate.soft) : 1.22 ** (w - 1);
const lvMax = () => map.waves ? MAX_LV : MAX_LV + ENDLESS_EXTRA_LV;
const baseHp = () => 18 * hpScale(wave) * waveK(wave).hp;   // a plain enemy's hp this wave
const killGold = tw => (trait(tw.t).gold || 0) + (tw.richT > 0 ? tw.richN : 0) + boon.gold;   // extra gold per kill: Greedy trait + Golden Rain
const near = (i, x, y, r) => { const [a, b] = center(i); return Math.hypot(a - x, b - y) <= r; };

function start() {
  roadTraps = []; boon = newBoon(); picking = false; xp = 0; lvl = 1; cardsDue = 0; rerolls = save.up.eReroll;
  grid = Array(N).fill(null); cd = Array(N).fill(0); frost = Array(N).fill(0); born = []; pop = Array(N).fill(0); kick = Array(N).fill(0);
  sel = -1; pick = teamTowers()[0]; enemies = []; shots = []; walls = []; gold = Math.round((30 + save.up.gold * 10) * map.goldK); startLives = lives = map.lives + save.up.lives; wave = 1; over = false; bossKills = 0;
  runDaily = !map.waves && map.element === dailyEl(); if (!map.waves) best = save.bestEl[map.element] || 1;
  resetFx(); newWave();
  if (!map.waves && save.up.eStart) { cardsDue = save.up.eStart; dealCards(); }   // Head Start: picked before wave 1 spawns
}
function newWave() {
  const last = wave === map.waves, q = waveList(wave);
  if (last && map.finalBosses) q.push(...Array(map.finalBosses - 1).fill('boss'));
  const source = map.rotate ? stageOf(wave).src : map;
  const counts = {};
  spawnQ = q.map(role => {
    const variant = source.variants?.[role];
    if (wave < 3 || !variant) return pickKind(role);
    const ordinal = counts[role] = (counts[role] || 0) + 1;
    return pickKind((ordinal + wave) % 3 === 0 ? variant : role);
  });
  spawnT = 0; spawnIndex = 0; pause = 0;
  const boss = spawnQ.find(k => roleOf(k) === 'boss');
  fx.banner = last ? { text: 'Final Wave!', t: 0, color: '#fca5a5' } : boss ? { text: ENEMIES[boss].name + '!', t: 0, color: '#fca5a5' } : { text: 'Wave ' + wave, t: 0 };
  if (map.rotate && (wave - 1) % map.rotate.every === 0) {   // Infinity: a new stage's enemies take over
    const { src, loop } = stageOf(wave); fx.banner = { text: ELEMENTS[map.element].icon + ' ' + src.name + (loop ? ' +' + loop : ''), t: 0, color: src.color === '#7c3aed' ? '#c4b5fd' : '#fde047' };
  }
  sfx(boss ? 'boss' : 'wave');
}

// Tap: a tower selects it (upgrade/sell), empty grass builds the tower picked in the bar; while one is selected, any tap closes it.
function tap(i) {
  if (over || i < 0 || ROAD[i] || sel >= 0) { sel = -1; return; }   // any tap while a tower is selected just closes it
  if (grid[i]) { sel = i; return; }
  const T = TOWERS[pick], [x, y] = center(i);
  if (placed(pick) >= capOf(pick)) { floatText(x, y, 'Max ' + capOf(pick), '#fca5a5', 13); return; }
  if (gold < T.cost) { floatText(x, y, 'Need ' + T.cost, '#fca5a5', 13); return; }
  gold -= T.cost; grid[i] = { t: pick, lv: 0 }; cd[i] = 0; pop[i] = 1;
  ring(x, y, '#fff'); burst(x, y, T.aura, 8, 80); sfx('summon');
}
const placed = k => grid.filter(g => g?.t === k).length;   // selling frees the slot
const canUpgrade = () => !over && sel >= 0 && grid[sel].lv < lvMax() && gold >= spent(grid[sel]);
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
  roadTraps = roadTraps.filter(trap => trap.owner !== grid[sel]);
  gold += n; grid[sel] = null; sel = -1;
  floatText(x, y - 20, '+' + n, '#fde047', 15); burst(x, y, '#fef3c7', 8, 80); sfx('kill');
}

// Endless XP: level ups earn cards until the cap; XP past the cap is dropped.
function gainXp(n) {
  const cap = lvCap();
  if (lvl >= cap) return;
  const from = lvl; xp += Math.round(n * (1 + save.up.eXp * 0.1));
  while (lvl < cap && xp >= xpNeed(lvl)) { xp -= xpNeed(lvl); lvl++; cardsDue++; }
  if (lvl > from) { floatText(W / 2, H / 2, 'Level ' + lvl + '!', '#c4b5fd', 22); sfx('star'); }
  if (lvl >= cap) xp = 0;
}
// Endless: when a wave ends with cards earned, deal 3 different cards with rolled tiers, once per card earned;
// the run waits until all are taken, then the next wave starts.
function dealCards() {
  const full = grid.every((g, i) => g || ROAD[i]);           // board full: placement-limit cards would do nothing
  const pool = BOONS.filter(b => !(full && (b.add?.cap || b.hero))), team = teamTowers(), tiers = CARD_TIERS.map(t => ({ ...t, w: t.r ? t.w * (1 + save.up.eLuck * 0.1) : t.w }));
  offer = Array.from({ length: 3 + save.up.eChoice }, () => ({ b: pool.splice(Math.random() * pool.length | 0, 1)[0], tier: tiers[pickW(tiers)], k: team[Math.random() * team.length | 0] }));
  picking = true; sfx('star'); showCards();
}
function takeCard({ b, tier: { m, r }, k }) {
  if (!picking || over) return;
  (boon.taken[b.name] ||= CARD_TIERS.map(() => 0))[r]++;
  for (const s in b.add) boon[s] += b.add[s] * m;
  for (const s in b.mul) boon[s] *= b.mul[s] ** m;
  if (b.hero) boon.capK[k] = (boon.capK[k] || 0) + b.hero * m;
  b.now?.(m);
  if (--cardsDue > 0) return dealCards();
  picking = false; sfx('merge');
  if (!spawnQ.length && !enemies.length) { wave++; newWave(); }   // wave-end picks start the next wave; Head Start picks don't
}
function reroll() {                                           // Reroll upgrade: deal the current card again
  if (!picking || over || rerolls <= 0) return;
  rerolls--; dealCards();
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
  if (runDaily) { r.daily = Math.ceil(r.gems * (DAILY_GEMS - 1)); r.gems += r.daily; }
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
function spawn(kind, d = 0, hpK = 1, mini = false, route = 0) {
  const T = ENEMIES[kind], K = waveK(wave), hp = Math.max(1, Math.round(18 * hpScale(wave) * T.hp * K.hp * hpK));
  enemies.push({ kind, d: Math.max(0, d), route, hp, max: hp, v: (38 + wave) * T.speed * K.speed, flash: 0, slowT: 0, slowK: 1, ph: Math.random() * TAU, t: 0, mini, mad: false,
    shield: T.shield || 0, blinkCd: T.blink?.every || 0, el: (map.rotate || !kind.includes('.') ? map : mapById(kind.split('.')[0])).element });
}
function freezeAt(x, y, r, t, source) {                               // towers within r stop for t seconds
  ring(x, y, '#7dd3fc'); burst(x, y, '#e0f2fe', 14, 120);
  grid.forEach((tw, i) => { if (tw && Math.hypot(center(i)[0] - x, center(i)[1] - y) < r) { cd[i] = Math.max(cd[i], t); frost[i] = t; tw.frozenBy = source; } });
}

// Enemy abilities (set per enemy in js/maps/<id>/enemies.js): dodge, armor, noSlow, regen, dash, enrage,
// summon, freezeAura, plus on death: split, freeze. Kids from split/summon go to `born` and join next frame.
function hit(e, s) {
  if (e.hp <= 0) return;
  const [x, y] = enemyPos(e), T = ENEMIES[e.kind];
  if (!s.direct && T.dodge && Math.random() < T.dodge) { floatText(x, y - 14, 'Miss', '#e5e7eb', 12); return; }
  if (!s.direct && e.shield > 0) {
    e.shield--; ring(x, y, '#67e8f9'); floatText(x, y - 14, 'Blocked', '#a5f3fc', 13); return;
  }
  const ek = elemK(s.T.element, e.el), dmg = Math.max(1, Math.round(s.dmg * ek * (1 - (T.armor || 0)) * (1 + (e.expose?.power || 0)) * (roleOf(e.kind) === 'boss' ? 1 + boon.boss : 1)));
  e.hp -= dmg; e.flash = 0.1;
  if (s.T.slow && !T.noSlow) { e.slowT = SLOW_TIME; e.slowK = s.T.slow; }
  burst(x, y, s.color, 4, 70); floatText(x + (Math.random() * 16 - 8), y - 14, dmg, s.crit ? '#fde047' : ek > 1 ? '#fb923c' : ek < 1 || T.armor ? '#cbd5e1' : '#fff', s.crit || ek > 1 ? 16 : 12); sfx('hit');
  if (e.hp > 0) return;
  const g = (e.mini ? 1 : T.gold) + (s.gold || 0) + (e.bounty?.power || 0); gold += g; sfx('kill');
  burst(x, y, T.body, T.size / 3, 130 + T.size); floatText(x, y - 30, '+' + g, '#fde047', 15);
  if (roleOf(e.kind) === 'boss') { bossKills++; fx.shake = 0.4; ring(x, y, '#facc15'); }
  if (!map.waves && !e.mini) {
    gainXp(xpOf(roleOf(e.kind), wave));
    if (roleOf(e.kind) === 'boss' && wave % BOSS_CARD_EVERY === 0) { cardsDue++; floatText(x, y - 48, '+1 card!', '#c4b5fd', 16); }
  }
  if (T.split && !e.mini) for (let k = 0; k < T.split.n; k++) born.push([T.split.kind, e.d - k * 12, T.split.hp, true, e.route]);
  if (T.freeze) freezeAt(x, y, T.freeze.r, T.freeze.t, T.name);
  if (e.expose?.burst && !s.sealBlast) {
    const { radius, damage } = e.expose.burst;
    ring(x, y, '#7dd3fc');
    for (const other of enemies) {
      if (other.hp <= 0) continue;
      const [ox, oy] = enemyPos(other);
      if (Math.hypot(ox - x, oy - y) > radius) continue;
      hit(other, { dmg: damage, T: {}, color: '#7dd3fc', sealBlast: true });
    }
  }
}

function enemyStatus(e, key, duration, power) {
  const active = e[key];
  if (!active || power >= active.power) e[key] = { ...active, remaining: Math.max(duration, active?.remaining || 0), power, tick: active?.tick ?? 1 };
}

function stunEnemy(e, seconds, afterSlow) {
  enemyStatus(e, 'stun', seconds * (roleOf(e.kind) === 'boss' ? .5 : 1), 1);
  if (afterSlow) e.stun.afterSlow = Math.min(e.stun.afterSlow || 1, afterSlow);
}

function advanceEnemyStatuses(e, dt) {
  if (e.poison) {
    e.poison.tick -= Math.min(dt, e.poison.remaining);
    if (e.poison.tick <= 1e-9) {
      e.poison.tick += 1;
      hit(e, { dmg: e.poison.power, T: {}, color: '#c084fc', direct: true });
    }
  }
  for (const key of ['expose', 'stun', 'poison', 'bounty']) {
    const active = e[key];
    if (!active || (active.remaining -= dt) > 1e-9) continue;
    if (key === 'stun' && active.afterSlow && !ENEMIES[e.kind].noSlow && (e.slowT <= 0 || e.slowK > active.afterSlow)) {
      e.slowT = SLOW_TIME;
      e.slowK = active.afterSlow;
    }
    delete e[key];
  }
}

function castMoonSkill(tw, [cx, cy], candidates) {
  const T = TOWERS[tw.t], S = T.skill, lead = candidates.reduce((a, b) => remainingRoad(a) <= remainingRoad(b) ? a : b);
  const [x, y] = enemyPos(lead), dx = x - cx, dy = y - cy, length = Math.hypot(dx, dy) || 1;
  const shot = { dmg: Math.round(dmgOf(tw) * (S.mult || 1)), T: { slow: S.slow, element: T.element }, gold: killGold(tw), color: T.aura };
  let targets = candidates;
  if (S.area) targets = enemies.filter(e => e.hp > 0 && Math.hypot(enemyPos(e)[0] - x, enemyPos(e)[1] - y) <= S.area);
  if (S.fan || S.pierce) targets = candidates.filter(e => {
    const [ex, ey] = enemyPos(e), ox = ex - cx, oy = ey - cy;
    const along = (dx * ox + dy * oy) / length, off = Math.abs(dx * oy - dy * ox) / length;
    return e === lead || (along > 0 && (S.fan ? along >= Math.hypot(ox, oy) * S.fan : off <= S.pierce));
  });
  if (S.chain) {
    targets = [lead];
    while (targets.length < S.chain) {
      const [px, py] = enemyPos(targets.at(-1));
      const next = enemies.filter(e => e.hp > 0 && !targets.includes(e)).map(e => ({ e, dist: Math.hypot(enemyPos(e)[0] - px, enemyPos(e)[1] - py) }))
        .filter(o => o.dist <= S.jump).sort((a, b) => a.dist - b.dist)[0];
      if (!next) break;
      targets.push(next.e);
    }
  }
  if (S.trap) {
    if (roadTraps.some(trap => trap.owner === tw)) return false;
    const route = lead.route ?? 0, d = Math.min(routes[route].length - 1, lead.d + 24);
    roadTraps.push({ owner: tw, d, route, radius: S.trap, shot, remaining: 7, fx: S.fx, stun: S.stun });
    ring(...pos(d, route), T.aura);
    return true;
  }
  for (const e of targets) {
    if (S.expose) {
      enemyStatus(e, 'expose', S.duration, S.expose);
      if (S.sealBurst) {
        const damage = Math.round(dmgOf(tw) * S.sealBurst.mult);
        if (damage >= (e.expose.burst?.damage || 0)) e.expose.burst = { radius: S.sealBurst.radius, damage };
      }
    }
    if (S.stun) stunEnemy(e, S.stun, S.afterSlow);
    if (S.poison) enemyStatus(e, 'poison', S.duration, Math.max(1, Math.round(dmgOf(tw) * S.poison)));
    if (S.bounty) enemyStatus(e, 'bounty', S.duration, S.bounty);
    if (S.mult) hit(e, shot);
  }
  const origin = S.area ? [x, y] : [cx, cy];
  skillFx(S.fx, ...origin, S.area || S.r, targets.map(e => enemyPos(e)), S.col || T.aura);
  return true;
}

// Legendary+ skill. Returns false (keeps charging) while no enemy qualifies.
function cast(tw, i) {
  const T = TOWERS[tw.t], S = T.skill, [cx, cy] = center(i);
  let es = enemies.filter(e => e.hp > 0 && (!S.r || Math.hypot(enemyPos(e)[0] - cx, enemyPos(e)[1] - cy) < S.r));
  if (S.top) es = es.sort((a, b) => b.hp - a.hp).slice(0, S.top);
  if (!es.length) return false;
  if (T.moonWeight && !S.walls) {
    if (!castMoonSkill(tw, [cx, cy], es)) return false;
    sfx('summon'); return true;
  }
  let pts = es.map(e => enemyPos(e));
  if (S.mult) { const s = { dmg: Math.round(dmgOf(tw) * S.mult), T: { slow: S.slow, element: T.element }, gold: killGold(tw), color: T.aura }; for (const e of es) hit(e, s); }
  if (S.gold) { const n = S.gold * (tw.lv + 1); gold += n; floatText(cx, cy - 34, '+' + n, '#fde047', 15); }
  if (S.haste || S.rich) {                                     // timed boosts for allies in the aura
    pts = [];
    const n = Math.round(S.rich ? S.rich.n * auraStrength(tw.t, tw.lv) * (1 + cardBonus(tw.t)) : 0);
    grid.forEach((o, j) => {
      if (!o || j === i || !near(j, cx, cy, rangeOf(tw))) return;
      if (S.haste) {
        const strength = outgoingBuffOf(tw.t);
        if (!(o.haste > 0) || strength >= o.hasteBonus) { o.hasteBonus = strength; o.hasteBy = T.name; }
        o.haste = S.haste;
      }
      if (S.rich) {
        if (!(o.richT > 0) || n >= o.richN) { o.richN = n; o.richBy = T.name; }
        o.richT = S.rich.t;
      }
      pts.push(center(j));
    });
  }
  if (S.wisps) { pts = [[cx, cy]]; for (let k = 0; k < S.wisps; k++) tw.wisps.push({ x: cx, y: cy, cd: 0, life: S.wispT, ph: k * 2 }); }
  if (S.walls) {
    for (const w of walls) if (w.owner === tw) w.hp = w.max;
    while (walls.filter(w => w.owner === tw).length < T.walls && placeWall(tw, i));
    pts = walls.filter(w => w.owner === tw).map(w => pos(w.d, w.route));
  }
  skillFx(S.fx, cx, cy, S.r, pts, S.col || T.aura); sfx('summon');
  return true;
}

// Summoner: a wall on the road spot in range closest to the castle, not on top of another wall.
function placeWall(tw, i) {
  const [cx, cy] = center(i);
  const range = rangeOf(tw);
  const order = routes.map((_, i) => i).sort((a, b) => walls.filter(w => w.owner === tw && w.route === a).length - walls.filter(w => w.owner === tw && w.route === b).length);
  for (const route of order) for (let d = routes[route].length - 20; d > 20; d -= 4) {
    const [x, y] = pos(d, route);
    if (Math.hypot(x - cx, y - cy) >= range || walls.some(w => w.route === route && Math.abs(w.d - d) <= 30)) continue;
    const hp = baseHp() * 4 * (tw.lv + 1) * (TOWERS[tw.t].wallHp || 1);
    walls.push({ d, route, hp, max: hp, owner: tw }); burst(x, y, '#a16207', 8, 80); return true;
  }
  return false;
}

// Summoner: wisps fly to the furthest enemy in range and strike it, otherwise orbit their owner.
function updateWisps(tw, i, dt) {
  const T = TOWERS[tw.t], [cx, cy] = center(i);
  tw.wisps = (tw.wisps || []).filter(w => (w.life -= dt) > 0);
  while (tw.wisps.filter(w => w.life === Infinity).length < T.wisps) tw.wisps.push({ x: cx, y: cy, cd: 0, life: Infinity, ph: Math.random() * TAU });
  let tgt = null;
  for (const e of enemies) if (e.hp > 0 && (!tgt || remainingRoad(e) < remainingRoad(tgt)) && Math.hypot(enemyPos(e)[0] - cx, enemyPos(e)[1] - cy) < rangeOf(tw)) tgt = e;
  for (const w of tw.wisps) {
    w.cd -= dt; w.ph += dt * 3;
    const [tx, ty] = tgt ? enemyPos(tgt) : [cx + Math.cos(w.ph) * 18, cy - 10 + Math.sin(w.ph) * 8];
    const dx = tx - w.x, dy = ty - w.y, dist = Math.hypot(dx, dy), step = 200 * dt;
    if (dist > step) { w.x += dx / dist * step; w.y += dy / dist * step; } else { w.x = tx; w.y = ty; }
    if (tgt && tgt.hp > 0 && dist < 12 && w.cd <= 0) { hit(tgt, { dmg: dmgOf(tw), T: { element: T.element }, gold: killGold(tw), color: T.aura }); w.cd = cdOf(tw); }
  }
}

// Support auras: each tower takes the strongest of each buff kind from supports in range (no stacking).
function applyBuffs() {
  grid.forEach(tw => { if (tw) { tw.bf = { dmg: 0, spd: 0, rng: 0 }; tw.buffBy = {}; } });
  grid.forEach((s, j) => {
    const B = s && TOWERS[s.t].buff; if (!B) return;
    const [sx, sy] = center(j), k = auraStrength(s.t, s.lv);
    const range = rangeOf(s);
    grid.forEach((tw, i) => {
      if (!tw || i === j || !near(i, sx, sy, range)) return;
      for (const b in B) if (B[b] * k > tw.bf[b]) { tw.bf[b] = B[b] * k; tw.buffBy[b] = TOWERS[s.t].name; }
    });
  });
}

function update(dt) {
  updateFx(dt);
  if (over || picking) return;
  if (spawnQ.length) {
    if ((spawnT -= dt) <= 0) {
      const kind = spawnQ.shift(), lane = (spawnIndex++ + wave - 1) % routes.length;
      spawn(kind, 0, 1, false, lane);
      spawnT = roleOf(kind) === 'runner' ? 0.5 : 0.8;
    }
  } else if (!enemies.length && (pause += dt) > 2) { if (wave === map.waves) return endRun(true); if (cardsDue) return dealCards(); wave++; newWave(); }

  roadTraps = roadTraps.filter(trap => (trap.remaining -= dt) > 0);
  for (const e of enemies) {
    if (e.hp <= 0) continue;
    const stopped = Boolean(e.stun), route = e.route ?? 0;
    advanceEnemyStatuses(e, dt);
    if (e.hp <= 0) continue;
    const T = ENEMIES[e.kind], [x, y] = enemyPos(e); e.t += dt;
    if (T.regen && e.hp < e.max) e.hp = Math.min(e.max, e.hp + e.max * T.regen * dt);
    if (T.enrage && !e.mad && e.hp < e.max * T.enrage.below) { e.mad = true; e.v *= T.enrage.speed; floatText(x, y - 40, 'Enraged!', '#f87171', 16); fx.shake = 0.2; }
    if (T.summon && e.t >= T.summon.every) {
      e.t = 0; ring(x, y, T.body); floatText(x, y - 40, 'Summon!', '#fde68a', 14);
      for (let k = 0; k < T.summon.n; k++) born.push([T.summon.kind, e.d - 14 - k * 14, T.summon.hp, true, e.route]);
    }
    if (T.freezeAura && e.t >= T.freezeAura.every) { e.t = 0; freezeAt(x, y, T.freezeAura.r, T.freezeAura.t, T.name); }
    if (T.blink && !stopped && (e.blinkCd -= dt) <= 0 && remainingRoad(e) > T.blink.distance + 24) {
      e.blinkCd = T.blink.every;
      ring(x, y, '#c084fc');
      e.d += T.blink.distance;
      ring(...enemyPos(e), '#e9d5ff');
    }
    const before = e.d;
    const dash = T.dash && e.t % T.dash.every < T.dash.time ? T.dash.k : 1;
    const step = e.v * (e.slowT > 0 ? e.slowK : 1) * dash * dt;  // the nearest wall ahead stops the enemy, which bites it
    if (!stopped) {
      const w = walls.reduce((b, w) => w.route === route && w.d - 14 >= e.d - 0.5 && w.d - 14 <= e.d + step && (!b || w.d < b.d) ? w : b, null);
      if (w) { e.d = Math.max(e.d, w.d - 14); w.hp -= BITE[roleOf(e.kind)] * baseHp() * dt; } else e.d += step;
    }
    for (const trap of roadTraps) if (trap.route === route && trap.remaining > 0 && before <= trap.d && e.d >= trap.d) {
      trap.remaining = 0;
      const [tx, ty] = pos(trap.d, trap.route);
      ring(tx, ty, trap.shot.color);
      skillFx(trap.fx, tx, ty, trap.radius, [[tx, ty]], trap.shot.color);
      for (const other of enemies) {
        const [ox, oy] = enemyPos(other);
        if (other.hp <= 0 || Math.hypot(ox - tx, oy - ty) > trap.radius) continue;
        if (trap.stun) stunEnemy(other, trap.stun);
        hit(other, trap.shot);
      }
    }
    e.flash -= dt; e.slowT -= dt;
  }
  for (const w of walls) if (w.hp <= 0) { const [x, y] = pos(w.d, w.route); burst(x, y, '#a16207', 12, 120); sfx('hit'); }
  walls = walls.filter(w => w.hp > 0);
  for (const e of enemies) if (remainingRoad(e) <= 0 && e.hp > 0) {
    const n = ENEMIES[e.kind].leak; lives -= n; e.hp = 0; fx.shake = 0.25 + n * 0.1; fx.hurt = 0.4; sfx('leak');
    const [x, y] = enemyPos(e); floatText(x, y - 30, '-' + n, '#f87171', 18); burst(x, y, '#ef4444', 12);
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
    let tgt = null, top = -Infinity;                                // furthest along, or most hp for 'strong'
    for (const e of enemies) {
      const [x, y] = enemyPos(e), score = T.target === 'strong' ? e.hp : -remainingRoad(e);
      if (e.hp > 0 && Math.hypot(x - cx, y - cy) < rangeOf(tw) && score > top) { top = score; tgt = e; }
    }
    if (!tgt) return;
    const crit = Math.random() < (tr.crit || 0) + boon.crit;
    shots.push({ x: cx, y: cy - 6, tgt, T, dmg: dmgOf(tw) * (crit ? 2 : 1), crit, gold: killGold(tw), color: T.aura, size: 3 + tw.lv * 0.6 + (T.splash ? 2 : 0) });
    cd[i] = cdOf(tw); kick[i] = 1; sfx('shoot');
  });

  // ponytail: damage lands when the shot arrives, so a shot at an already-dead target fizzles (tiny overkill loss vs. instant hits)
  for (const s of shots) {
    const e = s.tgt; if (e.hp <= 0) { s.done = true; continue; }
    const [x, y] = enemyPos(e), dx = x - s.x, dy = y - s.y, dist = Math.hypot(dx, dy), step = SHOT_SPEED * dt;
    if (dist > step + 6) { s.x += dx / dist * step; s.y += dy / dist * step; continue; }
    s.done = true;
    if (!s.T.splash) { hit(e, s); continue; }
    ring(x, y, s.color);
    for (const o of enemies) { const [ox, oy] = enemyPos(o); if (o.hp > 0 && Math.hypot(ox - x, oy - y) < s.T.splash) hit(o, s); }
  }
  shots = shots.filter(s => !s.done);
  enemies = enemies.filter(e => e.hp > 0);
  for (const b of born.splice(0)) spawn(...b);
  for (let i = 0; i < N; i++) { frost[i] = Math.max(0, frost[i] - dt); pop[i] = Math.max(0, pop[i] - dt * 2.5); kick[i] = Math.max(0, kick[i] - dt * 6); }

  if (lives <= 0) endRun();
  if (!map.waves && wave > best) { best = save.bestEl[map.element] = wave; save.bestWave = Math.max(save.bestWave, wave); persist(); }
}
