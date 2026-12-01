// Tunables shared by every other script.
const W = 360, H = 440, TAU = Math.PI * 2;
const PATH = [[30, 400], [30, 90], [330, 90], [330, 400]];   // enemy path, walked in order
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
//   pool 3/3/3/2/1: Common ~415, Rare ~735, Epic ~875, Legendary ~1070, Mythic ~1315
const PULL_COST = 10, MAX_STARS = 10;
const RARITY = [
  { name: 'Common',    w: 62, per: 0.05, color: '#64748b', copies: [8, 16], pity: 0,   steps: [1, 10, 20, 35, 55, 80, 120, 170, 230, 300] },
  { name: 'Rare',      w: 20, per: 0.10, color: '#0284c7', copies: [1, 3],  pity: 10,  steps: [1, 2, 3, 5, 7, 9, 12, 16, 20, 25] },
  { name: 'Epic',      w: 12, per: 0.15, color: '#7c3aed', copies: [1, 2],  pity: 40,  steps: [1, 1, 2, 3, 4, 5, 6, 8, 10, 13] },
  { name: 'Legendary', w: 5,  per: 0.20, color: '#ea580c', copies: [1, 1],  pity: 100, steps: [1, 1, 2, 2, 2, 3, 3, 4, 4, 5] },
  { name: 'Mythic',    w: 1,  per: 0.25, color: '#c026d3', copies: [1, 1],  pity: 200, steps: [1, 1, 1, 1, 1, 2, 2, 2, 2, 2] },
];

// Tower roster. The lobby picks TEAM_SIZE of these. Damage grows x2.3 per level, upgrade price = cost * 2^level.
// rarity = gacha tier (see RARITY). Optional traits: target 'strong' (most hp instead of furthest along), splash radius, slow factor, farm (gold per tick, no attack).
const TEAM_SIZE = 5, MAX_LV = 5, DMG_GROWTH = 2.3, SLOW_TIME = 1.5;
const TOWERS = [
  { id: 'pup',    name: 'Pup',        desc: 'Steady all-rounder',        cost: 10, rarity: 0, dmg: 6,  cd: 0.8, range: 110,
    aura: '#a3e635', body: '#f3dcb2', belly: '#fff8ea', ear: 'floppy', earCol: '#c8996a' },
  { id: 'fox',    name: 'Fox',        desc: 'Rapid fire, short range',   cost: 15, rarity: 0, dmg: 3,  cd: 0.3, range: 90,
    aura: '#fb923c', body: '#f28c28', belly: '#fff4e6', ear: 'pointy', earCol: '#3b2416' },
  { id: 'hound',  name: 'Hound',      desc: 'Bites the toughest enemy',  cost: 20, rarity: 0, dmg: 14, cd: 1.1, range: 115, target: 'strong',
    aura: '#38bdf8', body: '#b7794a', belly: '#f3d9b8', ear: 'floppy', earCol: '#7a4a2a', collar: '#ef4444' },
  { id: 'cat',    name: 'Frost Cat',  desc: 'Slows what it hits',        cost: 20, rarity: 0, dmg: 3,  cd: 1,   range: 100, slow: 0.5,
    aura: '#67e8f9', body: '#7c8aa5', belly: '#e2e8f0', ear: 'pointy', earCol: '#475569' },
  { id: 'lion',   name: 'Lion',       desc: 'Roar hits a whole group',   cost: 30, rarity: 1, dmg: 10, cd: 1.6, range: 100, splash: 45,
    aura: '#facc15', body: '#f2c14e', belly: '#fff3c4', ear: 'round',  earCol: '#d99a2b', mane: '#b45309' },
  { id: 'bear',   name: 'Bear',       desc: 'Long-range heavy shots',    cost: 30, rarity: 1, dmg: 28, cd: 2.2, range: 190,
    aura: '#a3a3a3', body: '#a16207', belly: '#fde68a', ear: 'round',  earCol: '#713f12' },
  { id: 'piggy',  name: 'Piggy Bank', desc: 'Makes gold, never attacks', cost: 25, rarity: 1, dmg: 0,  cd: 6,   range: 0,   farm: 5,
    aura: '#f472b6', body: '#f9a8d4', belly: '#fce7f3', ear: 'round',  earCol: '#ec4899' },
  { id: 'dragon', name: 'Dragon',     desc: 'Huge splash, pricey',       cost: 60, rarity: 1, dmg: 40, cd: 2,   range: 130, splash: 60,
    aura: '#c084fc', body: '#8b5cf6', belly: '#ddd6fe', ear: 'none',   horns: '#fde68a', wings: '#6d28d9' },
  // Gacha-only (Epic+): must be pulled at least once before joining a team. Drawn with drawHero()'s extra features.
  { id: 'bunny',   name: 'Frost Bunny',     rarity: 2, desc: 'Freezing splash',            cost: 35, dmg: 5,  cd: 1.2, range: 110, splash: 40, slow: 0.4,
    aura: '#7dd3fc', body: '#e0f2fe', belly: '#ffffff', ear: 'long',   earCol: '#93c5fd', mark: 'snow',  markCol: '#38bdf8', collar: '#60a5fa' },
  { id: 'thunder', name: 'Thunder Cat',     rarity: 2, desc: 'Rapid strikes on the toughest', cost: 40, dmg: 8, cd: 0.45, range: 110, target: 'strong',
    aura: '#fde047', body: '#fde047', belly: '#fffbeb', ear: 'pointy', earCol: '#a16207', mark: 'bolt',  markCol: '#7c3aed' },
  { id: 'panda',   name: 'Ember Panda',     rarity: 2, desc: 'Fiery splash',               cost: 40, dmg: 18, cd: 1.4, range: 110, splash: 50,
    aura: '#f97316', body: '#fafafa', belly: '#ffffff', ear: 'round',  earCol: '#f97316', earBody: '#27272a', patches: '#27272a', collar: '#f97316' },
  { id: 'phoenix', name: 'Phoenix Fox',     rarity: 3, desc: 'Fast, wide fire splash',     cost: 60, dmg: 30, cd: 1,   range: 140, splash: 50,
    aura: '#ef4444', body: '#fb923c', belly: '#fef3c7', ear: 'pointy', earCol: '#7c2d12', crest: '#ef4444', wings: '#dc2626' },
  { id: 'kitsune', name: 'Moon Kitsune',    rarity: 3, desc: 'Far sniper that slows',      cost: 60, dmg: 60, cd: 1.8, range: 200, target: 'strong', slow: 0.6,
    aura: '#c4b5fd', body: '#f8fafc', belly: '#ffffff', ear: 'pointy', earCol: '#f9a8d4', tails: '#e9d5ff', mark: 'moon', markCol: '#8b5cf6' },
  { id: 'qilin',   name: 'Celestial Qilin', rarity: 4, desc: 'Huge slowing blast',         cost: 90, dmg: 70, cd: 1.5, range: 160, splash: 70, slow: 0.5,
    aura: '#facc15', body: '#fde68a', belly: '#fffbeb', ear: 'none',   mane: '#60a5fa', horns: '#e0f2fe', wings: '#fbbf24', halo: '#facc15', mark: 'star', markCol: '#f472b6' },
];

// Traits: one permanent bonus per hero, rolled in the Gacha screen with a Trait Scroll (bosses drop SCROLLS_PER_BOSS).
// A roll picks a trait by `w`, then a tier (I/II/III) by TRAIT_TIERS[].w. `v[tier]` is the value of the trait's stat:
// dmg/cd/range/farm multiply the hero's stat (cd lower = faster), crit = chance of a x2 hit, gold = extra gold per kill.
// Any hero can roll Rich, but only gold makers (farm) get anything from it.
// A trait with `all` has a single tier (no I/II/III) and applies every stat in it at once.
const SCROLLS_PER_BOSS = 1;
const TRAIT_TIERS = [
  { name: 'I',   w: 70, color: '#64748b' },
  { name: 'II',  w: 25, color: '#0284c7' },
  { name: 'III', w: 5,  color: '#c026d3' },
];
const pct = v => Math.round(Math.abs(v - 1) * 100) + '%';
const TRAITS = [
  { name: 'Sharp',     w: 30, stat: 'dmg',   v: [1.05, 1.1, 1.15], desc: v => '+' + pct(v) + ' damage' },
  { name: 'Swift',     w: 25, stat: 'cd',    v: [0.95, 0.9, 0.85], desc: v => '+' + pct(v) + ' attack speed' },
  { name: 'Eagle Eye', w: 20, stat: 'range', v: [1.1, 1.15, 1.2],  desc: v => '+' + pct(v) + ' range' },
  { name: 'Lucky',     w: 10, stat: 'crit',  v: [0.1, 0.15, 0.2],  desc: v => Math.round(v * 100) + '% crit (x2)' },
  { name: 'Greedy',    w: 5,  stat: 'gold',  v: [1, 2, 3],         desc: v => '+' + v + ' gold per kill' },
  { name: 'Rich',      w: 10, stat: 'farm',  v: [1.2, 1.4, 1.6],   desc: v => '+' + pct(v) + ' gold made (gold makers only)' },
  { name: 'Mighty',    w: 2,  color: '#f59e0b', all: { dmg: 1.1, cd: 0.9, range: 1.1, crit: 0.1, gold: 1, farm: 1.2 },
    desc: () => '+10% damage, speed, range, crit · +1 gold per kill · +20% gold made' },
];

const CARDS = TOWERS;                                         // every tower is also a gacha card (same index)
const cardRarity = i => CARDS[i].rarity;

// Enemy types. hp/speed are multipliers on the wave's base stats; size is drawn width; leak = lives lost.
const ENEMIES = {
  slime:  { hp: 1,   speed: 1,   gold: 3,  size: 40, leak: 1, body: '#5fbf4a' },
  runner: { hp: 0.5, speed: 1.8, gold: 3,  size: 32, leak: 1, body: '#38bdf8' },
  tank:   { hp: 2.8, speed: 0.6, gold: 6,  size: 48, leak: 2, body: '#a78bfa' },
  boss:   { hp: 14,  speed: 0.5, gold: 40, size: 66, leak: 5, body: '#ef4444' },
};
// Who shows up in wave w: runners from wave 3, tanks from wave 5, a boss closes every 5th wave.
function waveList(w) {
  const q = [];
  for (let i = 0; i < 5 + w; i++) q.push(w >= 5 && i % 4 === 3 ? 'tank' : w >= 3 && i % 3 === 1 ? 'runner' : 'slime');
  if (w % 5 === 0) q.push('boss');
  return q;
}
