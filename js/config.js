// Tunables shared by every other script.
const W = 360, H = 440, TAU = Math.PI * 2;
const CELL = 40, COLS = W / CELL, ROWS = H / CELL, N = COLS * ROWS;  // build grid covers the whole map
const SHOT_SPEED = 520;
const GEMS_PER_WAVE = 2, GEMS_PER_BOSS = 5;                  // end-of-run reward: per wave cleared, per boss killed

// Permanent upgrades bought with gems in the lobby. Cost of the next level = base * (level + 1).
const UPGRADES = [
  { id: 'gold',  name: 'Starting gold', icon: '🪙', color: '#eab308', max: 10, base: 5, effect: n => '+' + n * 10 + ' gold' },
  { id: 'lives', name: 'Extra lives',   icon: '❤️', color: '#ef4444', max: 5,  base: 8, effect: n => '+' + n + ' lives' },
  { id: 'dmg',   name: 'Hero damage',   icon: '⚔️', color: '#f97316', max: 10, base: 6, effect: n => '+' + n * 10 + '%' },
  // Endless only (listed under their own heading in the shop):
  { id: 'eAtk',  name: 'Endless ATK',   icon: '🗡️', color: '#2563eb', max: 20, base: 10, endless: true, effect: n => '×' + (1.05 ** n).toFixed(2) + ' damage' },
  { id: 'eLv',   name: 'Max Level',     icon: '📈', color: '#7c3aed', max: 6,  base: 20, endless: true, effect: n => 'Lv ' + (LV_CAP + n * LV_CAP_STEP) },
  { id: 'eXp',   name: 'XP Boost',      icon: '✨', color: '#0d9488', max: 10, base: 8,  endless: true, effect: n => '+' + n * 10 + '% XP' },
  { id: 'eLuck', name: 'Lucky Draw',    icon: '🍀', color: '#16a34a', max: 10, base: 15, endless: true, effect: n => 'Rare+ cards ×' + (1 + n * 0.1).toFixed(1) },
  { id: 'eStart', name: 'Head Start',   icon: '🎁', color: '#db2777', max: 3,  base: 50, endless: true, effect: n => n + ' card' + (n === 1 ? '' : 's') + ' before wave 1' },
  { id: 'eReroll', name: 'Reroll',      icon: '🎲', color: '#ea580c', max: 3,  base: 40, endless: true, effect: n => n + ' reroll' + (n === 1 ? '' : 's') + ' per run' },
  { id: 'eChoice', name: 'More Choices', icon: '🃏', color: '#0284c7', max: 1, base: 300, endless: true, effect: n => 3 + n + ' cards to choose from' },
];

// Gacha: each pull grants a stack of cards (`copies` range) for one hero of the rolled rarity.
// Cards raise stars: `steps[k]` = cards needed for star k+1 (star 1 = first copy). Each star adds `per` damage.
// Rarity rates `w` are fixed percentages (must total 100); a hero is then picked evenly within the rolled rarity.
// pity: a hero of this tier or better is guaranteed within that many pulls.
// max: copies of one hero on the board at once (a hero's own `max` overrides it; gold makers get 2-3).
// refund: gems per card pulled after the hero is already at MAX_STARS (rounded up per pull).
// Simulated median pulls to 10 stars, ~5 pulls per run:
//   pool 3/3/3/2/1: Common ~415, Rare ~735, Epic ~875, Legendary ~1070, Mythic ~1315 (before the Secret tier and 15 new heroes)
const PULL_COST = 10, MAX_STARS = 10;
const RARITY = [
  { name: 'Common',    w: 61.5, max: 8, per: 0.05, color: '#64748b', copies: [8, 16], pity: 0,   refund: 0.25, steps: [1, 10, 20, 35, 55, 80, 120, 170, 230, 300] },
  { name: 'Rare',      w: 20, max: 6, per: 0.10, color: '#0284c7', copies: [1, 3],  pity: 10,  refund: 2,    steps: [1, 2, 3, 5, 7, 9, 12, 16, 20, 25] },
  { name: 'Epic',      w: 12, max: 5, per: 0.15, color: '#7c3aed', copies: [1, 2],  pity: 40,  refund: 5,    steps: [1, 1, 2, 3, 4, 5, 6, 8, 10, 13] },
  { name: 'Legendary', w: 5, max: 4,  per: 0.20, color: '#ea580c', copies: [1, 1],  pity: 100, refund: 10,   steps: [1, 1, 2, 2, 2, 3, 3, 4, 4, 5] },
  { name: 'Mythic',    w: 1, max: 3,  per: 0.25, color: '#c026d3', copies: [1, 1],  pity: 200, refund: 25,   steps: [1, 1, 1, 1, 1, 2, 2, 2, 2, 2] },
  { name: 'Secret',    w: 0.5, max: 2, per: 0.30, color: '#1e293b', copies: [1, 1],  pity: 400, refund: 50,   steps: [1, 1, 1, 1, 1, 1, 2, 2, 2, 2] },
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
const ENDLESS_EXTRA_LV = 5;                                   // Endless: towers can level this far past MAX_LV (a late-game gold sink)
// Filled by js/units/<id>/unit.js. Saves index cards by position, so keep the <script> order in index.html
// and add new units at the end.
const TOWERS = [];
const MOON_PULL_COST = 250;
// Rate Up banner: Standard's rates, cost and pity. Every RATE_UP_MINUTES the featured heroes rotate, one per tier in
// RATE_UP_TIERS (Epic, Legendary, Mythic), picked from the clock so every player sees the same ones. A pull that lands on
// one of those tiers is that tier's featured hero RATE_UP_SHARE of the time, otherwise any hero of the tier.
const RATE_UP_MINUTES = 30, RATE_UP_TIERS = [2, 3, 4], RATE_UP_SHARE = 0.5;
// Secret Surprise: a rotation is picked at random (from its slot number, so the same for every player) with SURPRISE_CHANCE.
// For that rotation the Secret rate is multiplied by SURPRISE_SECRET_K (taken from Common) and one Secret hero is featured too,
// winning a Secret pull SURPRISE_SHARE of the time (else any Secret): 0.5% -> 1.125%, featured 0.75%, the other 0.375%.
const SURPRISE_CHANCE = 0.15, SURPRISE_SECRET_K = 2.25, SURPRISE_SHARE = 1 / 3, SECRET = 5;
const upShare = r => r === SECRET ? SURPRISE_SHARE : RATE_UP_SHARE;
const MOON_SKILL_ICONS = {
  seal: 'M5 2h14v5l-3 3v7l-4 5-4-5v-7L5 7zm6 3v5h2V5zm0 8v5h2v-5z',
  clone: 'M3 5h8v3H6v10H3zm5 5h5V7l8 5v7H8z',
  spark: 'M13 1L4 13h7l-1 10 10-13h-7z',
  barrier: 'M2 7h20v13H2zm2 3v3h6v-3zm8 0v3h8v-3zm-8 5v3h10v-3zm12 0v3h4v-3z',
  vortex: 'M21 8c-2-7-14-8-18-1-4 7 2 15 9 15 5 0 9-4 9-8 0-5-6-8-10-5-3 2-3 6 0 7 2 1 4 0 4-2-3 1-4-2-1-3 4-1 6 4 3 7-5 5-13 1-13-5 0-7 10-11 17-5z',
  venom: 'M12 1C8 7 4 11 4 16a8 7 0 0 0 16 0c0-5-4-9-8-15zm-3 16 1 2h4l1-2-2-2h-2z',
  wind: 'M2 6h13a3 3 0 1 0-3-3h2c0-1 2-1 2 0 0 1-1 1-2 1H2zm0 5h17a3 3 0 1 1-3 3h2c0 1 2 1 2 0 0-1-1-1-2-1H2zm3 6h7l4 4H5z',
  trap: 'M12 2l10 17H2zm-1 7v5h2V9zm0 7v2h2v-2z',
  bounty: 'M12 2a10 10 0 1 0 0 20 10 10 0 1 0 0-20zm-1 4h2v2h3v2h-5v1h5v5h-3v2h-2v-2H8v-2h6v-1H8V8h3z',
  shuriken: 'M10 2l4 5 7-2-2 7 3 3-7 1-1 6-5-4-7 1 2-7-2-3 7-1zm2 8a2 2 0 1 0 0 4 2 2 0 1 0 0-4z',
};
const STATUS = {
  damage: { name: 'Damage up', color: '#fca5a5', path: 'M12 2l4 5-2 2 4 4-2 2-4-4-5 5 2 2-2 2-5-5 2-2 2 2 5-5-2-2z', info: 'Support aura increases an ally’s damage.' },
  speed: { name: 'Attack speed up', color: '#fde047', path: MOON_SKILL_ICONS.spark, info: 'Support aura raises an ally’s attack speed.' },
  range: { name: 'Range up', color: '#93c5fd', path: 'M12 2a10 10 0 1 0 0 20 10 10 0 1 0 0-20zm0 3a7 7 0 1 1 0 14 7 7 0 1 1 0-14zm0 4a3 3 0 1 0 0 6 3 3 0 1 0 0-6z', info: 'Support aura increases an ally’s attack range.' },
  haste: { name: 'Haste', color: '#86efac', path: 'M3 3l8 9-8 9 3 1 9-10-9-10zm8 0 8 9-8 9 3 1 9-10-9-10z', info: 'A skill temporarily increases an ally’s attack speed.' },
  rich: { name: 'Golden Rain', color: '#fcd34d', path: MOON_SKILL_ICONS.bounty, info: 'An affected ally earns extra gold for each enemy it defeats.' },
  freeze: { name: 'Frozen', color: '#bae6fd', path: 'M11 2h2v20h-2zM2 11h20v2H2zM4 5l1-1 15 15-1 1zM19 4l1 1L5 20l-1-1z', info: 'An enemy ability temporarily stops a critter’s attacks and skills.' },
  expose: { name: 'Exposed', color: '#f0abfc', path: MOON_SKILL_ICONS.seal, info: 'The marked enemy takes more damage.' },
  stun: { name: 'Stopped', color: '#fde68a', path: 'M5 3h5v18H5zm9 0h5v18h-5z', info: 'The enemy temporarily stops moving and biting walls.' },
  poison: { name: 'Poisoned', color: '#c4b5fd', path: MOON_SKILL_ICONS.venom, info: 'The enemy takes damage over time, including through hit-count shields.' },
  bounty: { name: 'Bounty', color: '#fbbf24', path: MOON_SKILL_ICONS.bounty, info: 'Defeating the marked enemy awards extra gold.' },
  slow: { name: 'Slowed', color: '#a5f3fc', path: 'M3 3h18v3h-2c0 4-2 5-4 6 2 1 4 2 4 6h2v3H3v-3h2c0-4 2-5 4-6-2-1-4-2-4-6H3zm5 3c0 3 2 4 4 5 2-1 4-2 4-5zm0 12h8c-.5-3-2-4-4-5-2 1-3.5 2-4 5z', info: 'The enemy walks more slowly for a short time.' },
  shield: { name: 'Hit shield', color: '#67e8f9', path: 'M12 2l8 3v7c0 5-4 8-8 10-4-2-8-5-8-10V5zm0 4-4 2v4c0 3 1 4 4 6 3-2 4-3 4-6V8z', info: 'The number shows how many direct hits the enemy can still block.' },
  enrage: { name: 'Enraged', color: '#fb923c', path: 'M12 2c1 4 6 6 9 11 2 5-2 9-8 9-7 0-11-4-9-9 1-3 3-5 5-7 0 3 1 4 2 5 2-3 2-6 1-9z', info: 'Some enemies move faster once their health drops below a threshold.' },
  regen: { name: 'Regenerating', color: '#86efac', path: 'M9 2h6v7h7v6h-7v7H9v-7H2V9h7z', info: 'The enemy recovers health over time.' },
};

// Stages, filled by js/maps/<id>/map.js in lobby order. Each map carries its road, theme and difficulty:
// waves (0 = endless), hp/speed (enemy multipliers), lives, goldK (starting gold multiplier), clear (gem bonus,
// doubled on first clear), needs (map id that must be cleared first), finalBosses (bosses in the last wave), scrollsPerBoss (Endless boss reward).
const MAPS = [];
const infinityStages = () => MAPS.filter(m => !m.rotate);

// Endless XP: every kill (not split-offs) gives XP_ROLE[role] * 25 * wave^1.2, so later waves pay far more.
// Level L -> L+1 costs xpNeed(L); this keeps the level close to the wave number (Lv ~30 at wave 30, ~100 at wave 100).
// Each level up earns a card, until the level cap (LV_CAP, +LV_CAP_STEP per Max Level upgrade). Every BOSS_CARD_EVERY-th
// wave's boss also gives a card, cap or not. Earned cards are dealt when the wave ends.
const XP_ROLE = { slime: 1, runner: 1, tank: 3, boss: 20 }, LV_CAP = 30, LV_CAP_STEP = 20, BOSS_CARD_EVERY = 10;
const xpOf = (role, w) => Math.round(XP_ROLE[role] * 25 * w ** 1.2);
const xpNeed = L => 100 * L * L;
const lvCap = () => LV_CAP + save.up.eLv * LV_CAP_STEP;

// Endless cards: pick 1 of 3 for each card earned (level ups, boss bonus). No limit: every pick stacks until the run ends.
// Each dealt card rolls a tier by `w`; the tier's `m` multiplies the card's effect. r = index into RARITY (name, color).
// `add` raises fields of `boon` (see game.js) by value * m, `mul` multiplies them by value^m (stacks multiplicatively), `now(m)` runs on pick, `hero` cards name a random team hero when dealt.
const CARD_TIERS = [
  { r: 0, w: 60, m: 1 },
  { r: 1, w: 28, m: 2 },
  { r: 2, w: 10, m: 3 },
  { r: 3, w: 2,  m: 5 },
];
const BOONS = [
  { name: 'Sharp Claws',    icon: '⚔️', mul: { dmg: 1.04 },  desc: m => `+${Math.round((1.04 ** m - 1) * 100)}% damage (multiplies)` },
  { name: 'Quick Paws',     icon: '⚡', mul: { spd: 1.03 },  desc: m => `+${Math.round((1.03 ** m - 1) * 100)}% attack speed (multiplies)` },
  { name: 'Eagle Eyes',     icon: '🎯', add: { rng: 0.05 },  desc: m => `+${5 * m}% attack range` },
  { name: 'Lucky Strike',   icon: '🍀', add: { crit: 0.04 }, desc: m => `+${4 * m}% crit chance (×2 hit)` },
  { name: 'Boss Slayer',    icon: '👑', add: { boss: 0.2 },  desc: m => `+${20 * m}% damage to bosses` },
  { name: 'Bounty Hunter',  icon: '💰', add: { gold: 1 },    desc: m => `+${m} gold per kill` },
  { name: 'Golden Harvest', icon: '🌾', add: { farm: 0.15 }, desc: m => `+${15 * m}% gold from gold makers` },
  { name: 'Bigger Team',    icon: '👥', add: { cap: 1 },     desc: m => `+${m} placement limit for every critter` },
  { name: 'Specialist',     icon: '⭐', hero: 2,             desc: (m, k) => `${TOWERS[k].name}: +${2 * m} placement limit` },
  { name: 'Second Wind',    icon: '❤️', add: { lives: 2 }, now: m => lives += 2 * m, desc: m => `+${2 * m} lives` },
];

// Traits: one permanent bonus per hero, rolled with a Trait Scroll or gems.
// A roll picks a trait by `w`, then a tier (I/II/III) by TRAIT_TIERS[].w. `v[tier]` is the value of the trait's stat:
// dmg/cd/range/farm multiply the hero's stat (cd lower = faster), crit = chance of a x2 hit, gold = extra gold per kill.
// Any hero can roll Rich, but only gold makers (farm) get anything from it.
// Traits with `all` apply every listed stat and can only roll with a Scroll.
const GEM_TRAIT_COST = 1000;
const TRAIT_TIERS = [
  { name: 'I',   w: 70, color: '#64748b' },
  { name: 'II',  w: 25, color: '#0284c7' },
  { name: 'III', w: 5,  color: '#c026d3' },
];
const GEM_TRAIT_TIERS = [{ w: 85 }, { w: 12.5 }, { w: 2.5 }];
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
  { name: 'Resonance', w: 1, color: '#0e7490', all: { range: 2, outgoingBuff: 1.25 },
    desc: () => '+100% unit range · +25% strength of buffs given to allies' },
];
const GEM_TRAITS = TRAITS.filter(t => !t.all);

const CARDS = TOWERS;                                         // every tower is also a gacha card (same index)
const cardRarity = i => CARDS[i].rarity;
const capOf = k => (TOWERS[k].max ?? RARITY[TOWERS[k].rarity].max) + boon.cap + (boon.capK[k] || 0);   // placement limit per hero (+ Endless cards)

// Enemy types live in js/maps/<id>/enemies.js: every map defines the same four roles (slime = normal,
// runner = fast, tank, boss) with its own look and stats. setMap() points ENEMIES at the current map's set.
// hp/speed are multipliers on the wave's base stats; size is drawn width; leak = lives lost.
let ENEMIES;
const BITE = { slime: 0.5, runner: 0.3, tank: 1.2, boss: 4 };   // wall damage per second by role, x the wave's base hp
const roleOf = kind => kind.split(/[.-]/).pop();       // 'desert.sealed-tank' -> 'tank'
const mapById = id => MAPS.find(m => m.id === id);
// Elements: one 5-way wheel, each beats the next (Light > Dark > Fire > Ice > Thunder > Light).
// Towers and stages carry one (or none). A hit on the element it beats does x1.5; on the one that beats it, x0.75; the other two x1.
const ELEMENTS = {
  light:   { icon: '✨', name: 'Light',   beats: 'dark',    color: '#fde68a' },
  dark:    { icon: '🌑', name: 'Dark',    beats: 'fire',    color: '#8b5cf6' },
  fire:    { icon: '🔥', name: 'Fire',    beats: 'ice',     color: '#f97316' },
  ice:     { icon: '❄️', name: 'Ice',     beats: 'thunder', color: '#67e8f9' },
  thunder: { icon: '⚡', name: 'Thunder', beats: 'light',   color: '#facc15' },
};
// Endless runs one element at a time (all its enemies carry it). The element of the day (by UTC date) pays x DAILY_GEMS gems.
const ENDLESS_ELS = ['fire', 'ice', 'thunder', 'light', 'dark'], DAILY_GEMS = 1.5;
const dailyEl = (t = Date.now()) => ENDLESS_ELS[Math.floor(t / 864e5) % ENDLESS_ELS.length];
const elemK = (atk, def) => !atk || !def ? 1 : ELEMENTS[atk].beats === def ? 1.5 : ELEMENTS[def].beats === atk ? 0.75 : 1;
const weakTo = el => Object.keys(ELEMENTS).find(k => ELEMENTS[k].beats === el);
const elemTag = el => el ? ELEMENTS[el].icon + ' ' + ELEMENTS[el].name : '';
const elemIcon = (T, cls = 'elem') => T.element ? `<i class="${cls}" title="${ELEMENTS[T.element].name}">${ELEMENTS[T.element].icon}</i>` : '';
const elemLine = el => !el ? '' : `${elemTag(el)} · beats ${elemTag(ELEMENTS[el].beats)} · weak to ${elemTag(weakTo(el))}`;
// Who shows up in wave w: runners from wave 3, tanks from wave 5, a boss closes every 5th wave.
function waveList(w) {
  const q = [];
  for (let i = 0; i < 5 + w; i++) q.push(w >= 5 && i % 4 === 3 ? 'tank' : w >= 3 && i % 3 === 1 ? 'runner' : 'slime');
  if (w % 5 === 0) q.push('boss');
  return q;
}
