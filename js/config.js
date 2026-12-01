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
//   pool 3/3/3/2/1: Common ~415, Rare ~735, Epic ~875, Legendary ~1070, Mythic ~1315 (before the Secret tier and 10 new heroes)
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
    skill: { name: 'Rebirth Blaze', desc: 'fire nova around it', cd: 8, r: 140, mult: 3, fx: 'nova', col: '#f97316' },
    aura: '#ef4444', body: '#fb923c', belly: '#fef3c7', ear: 'pointy', earCol: '#7c2d12', crest: '#ef4444', wings: '#dc2626' },
  { id: 'kitsune', name: 'Moon Kitsune',    rarity: 3, desc: 'Far sniper that slows',      cost: 60, dmg: 60, cd: 1.8, range: 200, target: 'strong', slow: 0.6,
    skill: { name: 'Moon Arrow', desc: 'x6 hit on the toughest, slows', cd: 7, r: 0, top: 1, mult: 6, slow: 0.3, fx: 'beam' },
    aura: '#c4b5fd', body: '#f8fafc', belly: '#ffffff', ear: 'pointy', earCol: '#f9a8d4', tails: '#e9d5ff', mark: 'moon', markCol: '#8b5cf6' },
  { id: 'qilin',   name: 'Celestial Qilin', rarity: 4, desc: 'Huge slowing blast',         cost: 90, dmg: 70, cd: 1.5, range: 160, splash: 70, slow: 0.5,
    skill: { name: "Heaven's Blessing", desc: 'hits every enemy, slows', cd: 10, r: 0, mult: 2, slow: 0.5, fx: 'pillar', col: '#facc15' },
    aura: '#facc15', body: '#fde68a', belly: '#fffbeb', ear: 'none',   mane: '#60a5fa', horns: '#e0f2fe', wings: '#fbbf24', halo: '#facc15', mark: 'star', markCol: '#f472b6' },
  // Added later. Appended (not grouped by rarity) so saved card counts keep their indexes.
  { id: 'hamster', name: 'Hamster',        rarity: 0, desc: 'Cheap and quick',            cost: 8,  dmg: 4,  cd: 0.55, range: 95,
    aura: '#fcd34d', body: '#fbbf77', belly: '#fff7ed', ear: 'round',  earCol: '#f9a8d4' },
  { id: 'owl',     name: 'Night Owl',      rarity: 1, desc: 'Sniper for the toughest',    cost: 25, dmg: 12, cd: 1.2, range: 170, target: 'strong',
    aura: '#d6a77a', body: '#92745a', belly: '#fef3c7', ear: 'pointy', earCol: '#fef3c7', wings: '#6b4f3a' },
  { id: 'penguin', name: 'Ice Penguin',    rarity: 2, desc: 'Icy slide splash',           cost: 35, dmg: 7,  cd: 1,   range: 105, splash: 45, slow: 0.45,
    aura: '#93c5fd', body: '#334155', belly: '#ffffff', ear: 'none',   collar: '#38bdf8' },
  { id: 'koala',   name: 'Lucky Koala',    rarity: 2, desc: 'Makes lots of gold',         cost: 40, dmg: 0,  cd: 6,   range: 0,   farm: 9,
    aura: '#86efac', body: '#a8a29e', belly: '#e7e5e4', ear: 'round',  earCol: '#f5f5f4', collar: '#22c55e' },
  { id: 'wolf',    name: 'Storm Wolf',     rarity: 3, desc: 'Rapid bites on the toughest', cost: 65, dmg: 24, cd: 0.5, range: 130, target: 'strong',
    aura: '#60a5fa', body: '#64748b', belly: '#e2e8f0', ear: 'pointy', earCol: '#1e293b', mark: 'bolt', markCol: '#facc15', collar: '#3b82f6',
    skill: { name: 'Chain Lightning', desc: 'x3 hit on the 5 toughest', cd: 7, r: 0, top: 5, mult: 3, fx: 'chain', col: '#bfdbfe' } },
  { id: 'deer',    name: 'Sakura Deer',    rarity: 3, desc: 'Petal splash that slows',    cost: 60, dmg: 26, cd: 1.1, range: 150, splash: 50, slow: 0.6,
    aura: '#f9a8d4', body: '#d6a77a', belly: '#fff1f2', ear: 'long',   earCol: '#fbcfe8', horns: '#fce7f3', mark: 'snow', markCol: '#f472b6',
    skill: { name: 'Petal Storm', desc: 'near-freezes everything nearby', cd: 9, r: 160, mult: 1, slow: 0.15, fx: 'petals' } },
  { id: 'abyss',   name: 'Abyss Dragon',   rarity: 4, desc: 'Dark flame blast',           cost: 95, dmg: 90, cd: 1.8, range: 140, splash: 70,
    aura: '#6366f1', body: '#312e81', belly: '#a5b4fc', ear: 'none',   horns: '#e11d48', wings: '#1e1b4b', mark: 'moon', markCol: '#f43f5e',
    skill: { name: 'Black Flame', desc: 'x4 nova around it', cd: 9, r: 140, mult: 4, fx: 'nova', col: '#3b0764' } },
  { id: 'unicorn', name: 'Star Unicorn',   rarity: 4, desc: 'Fast long-range strikes',    cost: 90, dmg: 55, cd: 0.9, range: 180, target: 'strong',
    aura: '#f0abfc', body: '#fdf2f8', belly: '#ffffff', ear: 'pointy', earCol: '#f9a8d4', mane: '#c4b5fd', horns: '#fde68a', wings: '#bae6fd', mark: 'star', markCol: '#f472b6',
    skill: { name: 'Starfall', desc: 'x3 hit on every enemy', cd: 10, r: 0, mult: 3, fx: 'pillar', col: '#f472b6' } },
  { id: 'eclipse', name: 'Eclipse Cat',    rarity: 5, desc: 'Huge slowing void blast',    cost: 120, dmg: 110, cd: 1.3, range: 170, splash: 60, slow: 0.5,
    aura: '#a78bfa', body: '#1e1b4b', belly: '#4338ca', ear: 'pointy', earCol: '#fde047', tails: '#312e81', halo: '#fde047', mark: 'moon', markCol: '#fde047',
    skill: { name: 'Total Eclipse', desc: 'x5 hit on every enemy and freezes them', cd: 12, r: 0, mult: 5, slow: 0.01, fx: 'eclipse', col: '#fde047' } },
  { id: 'tiger',   name: 'Divine Tiger',   rarity: 5, desc: 'Royal strikes on the toughest', cost: 120, dmg: 130, cd: 0.9, range: 160, target: 'strong',
    aura: '#fbbf24', body: '#f59e0b', belly: '#fffbeb', ear: 'round',  earCol: '#1f2937', crown: '#facc15', wings: '#fef3c7', mark: 'bolt', markCol: '#1f2937', collar: '#dc2626',
    skill: { name: 'Royal Decree', desc: 'x8 hit on the 3 toughest, +gold', cd: 10, r: 0, top: 3, mult: 8, gold: 30, fx: 'slash', col: '#facc15' } },
  // Support (buffs allies in range, never attacks) and summoner classes.
  { id: 'chick',   name: 'Cheer Chick',    rarity: 1, desc: 'Support: +20% damage nearby', cost: 30, dmg: 0, cd: 1, range: 90, buff: { dmg: 0.2 },
    aura: '#fde047', body: '#fde047', belly: '#fef9c3', ear: 'none',   crest: '#f97316' },
  { id: 'otter',   name: 'Tea Otter',      rarity: 2, desc: 'Support: +25% attack speed nearby', cost: 45, dmg: 0, cd: 1, range: 90, buff: { spd: 0.25 },
    aura: '#5eead4', body: '#a16b3f', belly: '#fde68a', ear: 'round',  earCol: '#78350f', collar: '#14b8a6' },
  { id: 'swan',    name: 'Aurora Swan',    rarity: 4, desc: 'Support: +25% dmg, +20% speed, +15% range nearby', cost: 100, dmg: 0, cd: 1, range: 110,
    buff: { dmg: 0.25, spd: 0.2, rng: 0.15 },
    aura: '#86efac', body: '#ffffff', belly: '#f0fdfa', ear: 'none',   wings: '#a5f3fc', halo: '#86efac', crest: '#f0abfc', mark: 'star', markCol: '#22d3ee',
    skill: { name: 'Aurora Song', desc: 'allies nearby attack x2 speed for 4s', cd: 12, r: 0, mult: 0, haste: 4, fx: 'aurora' } },
  { id: 'beaver',  name: 'Builder Beaver', rarity: 3, desc: 'Summoner: builds 2 road walls enemies must chew', cost: 55, dmg: 0, cd: 8, range: 110, walls: 2,
    aura: '#d97706', body: '#8b5a2b', belly: '#f5deb3', ear: 'round',  earCol: '#5b3a1a', collar: '#facc15',
    skill: { name: 'Timber Rush', desc: 'repairs and refills its walls', cd: 12, r: 0, mult: 0, walls: true, fx: 'timber', col: '#a16207' } },
  { id: 'lantern', name: 'Lantern Cat',    rarity: 4, desc: 'Summoner: 2 spirit wisps fly out to strike', cost: 90, dmg: 30, cd: 0.8, range: 140, wisps: 2,
    aura: '#fb923c', body: '#fef3c7', belly: '#ffffff', ear: 'pointy', earCol: '#f97316', tails: '#fdba74', halo: '#fdba74', mark: 'star', markCol: '#f97316',
    skill: { name: 'Spirit Parade', desc: '+3 wisps for 6s', cd: 10, r: 0, mult: 0, wisps: 3, wispT: 6, fx: 'wisps' } },
];
if (TOWERS.some(t => (t.rarity >= 3) !== !!t.skill)) throw new Error('Tower config: exactly the Legendary+ heroes need a skill');
const skillTxt = T => T.skill ? ` · ✦ ${T.skill.name}: ${T.skill.desc} (${T.skill.cd}s)` : '';

const CARDS = TOWERS;                                         // every tower is also a gacha card (same index)
const cardRarity = i => CARDS[i].rarity;

// Enemy types. hp/speed are multipliers on the wave's base stats; size is drawn width; leak = lives lost;
// bite = wall damage per second, as a multiple of the wave's base hp.
const ENEMIES = {
  slime:  { hp: 1,   speed: 1,   gold: 3,  size: 40, leak: 1, bite: 0.5, body: '#5fbf4a' },
  runner: { hp: 0.5, speed: 1.8, gold: 3,  size: 32, leak: 1, bite: 0.3, body: '#38bdf8' },
  tank:   { hp: 2.8, speed: 0.6, gold: 6,  size: 48, leak: 2, bite: 1.2, body: '#a78bfa' },
  boss:   { hp: 14,  speed: 0.5, gold: 40, size: 66, leak: 5, bite: 4,   body: '#ef4444' },
};
// Who shows up in wave w: runners from wave 3, tanks from wave 5, a boss closes every 5th wave.
function waveList(w) {
  const q = [];
  for (let i = 0; i < 5 + w; i++) q.push(w >= 5 && i % 4 === 3 ? 'tank' : w >= 3 && i % 3 === 1 ? 'runner' : 'slime');
  if (w % 5 === 0) q.push('boss');
  return q;
}
