// Tunables shared by every other script.
const W = 360, H = 440, TAU = Math.PI * 2;
const PATH = [[30, 400], [30, 90], [330, 90], [330, 400]];   // enemy path, walked in order
const GX = 60, GY = 120, CELL = 60;                          // 4x4 hero board
const RANGE = 160, COST = 10, FIRE_CD = 0.8, SHOT_SPEED = 520;
const AUTO_UNLOCK_WAVE = 5, AUTO_CD = 30;
const GEMS_PER_WAVE = 2, GEMS_PER_BOSS = 5;                  // end-of-run reward: per wave cleared, per boss killed

// Permanent upgrades bought with gems in the lobby. Cost of the next level = base * (level + 1).
const UPGRADES = [
  { id: 'gold',  name: 'Starting gold', max: 10, base: 5, effect: n => '+' + n * 10 + ' gold' },
  { id: 'lives', name: 'Extra lives',   max: 5,  base: 8, effect: n => '+' + n + ' lives' },
  { id: 'dmg',   name: 'Hero damage',   max: 10, base: 6, effect: n => '+' + n * 10 + '%' },
];

// Gacha: each pull grants a stack of cards (`copies` range) for one hero of the rolled rarity.
// Cards raise stars: `steps[k]` = cards needed for star k+1 (star 1 = first copy). Each star adds `per` damage.
// Balance (simulated, median pulls to 10 stars): Common ~345, Rare ~425, Mythic ~530. About 5 pulls per run.
const PULL_COST = 10, MAX_STARS = 10;
const PITY = 10, MYTHIC_PITY = 60;                            // Rare-or-better / Mythic guaranteed by this many pulls
const RARITY = [
  { name: 'Common', w: 76, per: 0.05, color: '#64748b', copies: [8, 16], steps: [1, 10, 20, 35, 55, 80, 120, 170, 230, 300] },
  { name: 'Rare',   w: 22, per: 0.10, color: '#0284c7', copies: [1, 3],  steps: [1, 2, 3, 5, 7, 9, 12, 16, 20, 25] },
  { name: 'Mythic', w: 2,  per: 0.15, color: '#c026d3', copies: [1, 1],  steps: [1, 1, 1, 1, 1, 2, 2, 2, 2, 2] },
];
const cardRarity = lv => lv < 3 ? 0 : lv < 5 ? 1 : 2;     // Lv1-3 Common, Lv4-5 Rare, Lv6 Mythic

// One entry per merge level. Colors feed both the sprite and its aura.
const HEROES = [
  { dmg: 6,   aura: '#a3e635', body: '#f3dcb2', belly: '#fff8ea', ear: 'floppy', earCol: '#c8996a' },
  { dmg: 14,  aura: '#38bdf8', body: '#b7794a', belly: '#f3d9b8', ear: 'floppy', earCol: '#7a4a2a', collar: '#ef4444' },
  { dmg: 32,  aura: '#fb923c', body: '#f28c28', belly: '#fff4e6', ear: 'pointy', earCol: '#3b2416' },
  { dmg: 75,  aura: '#a78bfa', body: '#7c8aa5', belly: '#e2e8f0', ear: 'pointy', earCol: '#475569' },
  { dmg: 170, aura: '#facc15', body: '#f2c14e', belly: '#fff3c4', ear: 'round',  earCol: '#d99a2b', mane: '#b45309' },
  { dmg: 400, aura: '#f472b6', body: '#8b5cf6', belly: '#ddd6fe', ear: 'none',   horns: '#fde68a', wings: '#6d28d9' },
];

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
