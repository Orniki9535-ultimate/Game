// Tunables shared by every other script.
const W = 360, H = 440, TAU = Math.PI * 2;
const CELL = 40, COLS = W / CELL, ROWS = H / CELL, N = COLS * ROWS;  // build grid covers the whole map
const SHOT_SPEED = 520;
const GEMS_PER_WAVE = 2, GEMS_PER_BOSS = 5;                  // end-of-run reward: per wave cleared, per boss killed

// Permanent upgrades bought with gems in the lobby. Cost of the next level = base * (level + 1).
const UPGRADES = [
  { id: 'gold',  name: 'Starting gold', max: 10, base: 5, effect: n => '+' + n * 10 + ' gold' },
  { id: 'lives', name: 'Extra lives',   max: 5,  base: 8, effect: n => '+' + n + ' lives' },
  { id: 'dmg',   name: 'Hero damage',   max: 10, base: 6, effect: n => '+' + n * 10 + '%' },
];

// Gacha: each pull grants a stack of cards (`copies` range) for one hero of the rolled rarity.
// Cards raise stars: `steps[k]` = cards needed for star k+1 (star 1 = first copy). Each star adds `per` damage.
// Rarity rates `w` are fixed percentages (must total 100); a hero is then picked evenly within the rolled rarity.
// pity: a hero of this tier or better is guaranteed within that many pulls.
// Simulated median pulls to 10 stars, ~5 pulls per run:
//   pool 3/3/3/2/1: Common ~415, Rare ~735, Epic ~875, Legendary ~1070, Mythic ~1315 (before the Secret tier and 15 new heroes)
const PULL_COST = 10, MAX_STARS = 10;
const RARITY = [
  { name: 'Common',    w: 61.5, per: 0.05, color: '#64748b', copies: [8, 16], pity: 0,   steps: [1, 10, 20, 35, 55, 80, 120, 170, 230, 300] },
  { name: 'Rare',      w: 20, per: 0.10, color: '#0284c7', copies: [1, 3],  pity: 10,  steps: [1, 2, 3, 5, 7, 9, 12, 16, 20, 25] },
  { name: 'Epic',      w: 12, per: 0.15, color: '#7c3aed', copies: [1, 2],  pity: 40,  steps: [1, 1, 2, 3, 4, 5, 6, 8, 10, 13] },
  { name: 'Legendary', w: 5,  per: 0.20, color: '#ea580c', copies: [1, 1],  pity: 100, steps: [1, 1, 2, 2, 2, 3, 3, 4, 4, 5] },
  { name: 'Mythic',    w: 1,  per: 0.25, color: '#c026d3', copies: [1, 1],  pity: 200, steps: [1, 1, 1, 1, 1, 2, 2, 2, 2, 2] },
  { name: 'Secret',    w: 0.5, per: 0.30, color: '#1e293b', copies: [1, 1],  pity: 400, steps: [1, 1, 1, 1, 1, 1, 2, 2, 2, 2] },
];

// Tower roster. The lobby picks TEAM_SIZE of these. Damage grows x2.3 per level, upgrade price = cost * 2^level.
// Legendary+ (rarity >= 3) must have a `skill`: auto-cast every `cd` seconds once an enemy qualifies.
//   Targets enemies within `r` of the tower (0 = whole map), optionally only the `top` N with most hp;
//   each takes dmg * `mult` (0 = no hit), plus optional `slow`; `gold` * tower level is paid per cast.
//   Extras: `haste` secs of x2 attack speed for allies in the tower's range, `wisps` extra wisps for `wispT` secs,
//   `walls` refills this tower's walls. `fx` picks the look (see skillFx), `col` overrides the aura color.
// Classes: support `buff` {dmg, spd, rng} fractions to allies within range (+25% per level, same kind never stacks);
//   summoners: `walls` N road walls placed every cd (enemies stop to bite them), `wisps` N flyers hitting for dmg every cd.
// rarity = gacha tier (see RARITY). Optional traits: target 'strong' (most hp instead of furthest along), splash radius, slow factor, farm (gold per tick, no attack).
const TEAM_SIZE = 5, MAX_LV = 5, DMG_GROWTH = 2.3, SLOW_TIME = 1.5;
// Filled by js/units/<id>/unit.js. Saves index cards by position, so keep the <script> order in index.html
// and add new units at the end.
const TOWERS = [];

// Stages, filled by js/maps/<id>/map.js in lobby order. Each map carries its road, theme and difficulty:
// waves (0 = endless), hp/speed (enemy multipliers), lives, goldK (starting gold multiplier), clear (gem bonus,
// doubled on first clear), needs (map id that must be cleared first), finalBosses (bosses in the last wave).
const MAPS = [];

const CARDS = TOWERS;                                         // every tower is also a gacha card (same index)
const cardRarity = i => CARDS[i].rarity;

// Enemy types live in js/maps/<id>/enemies.js: every map defines the same four roles (slime = normal,
// runner = fast, tank, boss) with its own look and stats. setMap() points ENEMIES at the current map's set.
// hp/speed are multipliers on the wave's base stats; size is drawn width; leak = lives lost.
let ENEMIES;
const BITE = { slime: 0.5, runner: 0.3, tank: 1.2, boss: 4 };   // wall damage per second by role, x the wave's base hp
const roleOf = kind => kind.split('.').pop();          // 'desert.tank' -> 'tank' (Infinity mixes every map's enemies)
const mapById = id => MAPS.find(m => m.id === id);
// Who shows up in wave w: runners from wave 3, tanks from wave 5, a boss closes every 5th wave.
function waveList(w) {
  const q = [];
  for (let i = 0; i < 5 + w; i++) q.push(w >= 5 && i % 4 === 3 ? 'tank' : w >= 3 && i % 3 === 1 ? 'runner' : 'slime');
  if (w % 5 === 0) q.push('boss');
  return q;
}
