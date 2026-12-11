// Progress kept between runs: gem balance and upgrade levels, saved in this browser.
const owned = k => Boolean(TOWERS[k] && (save.cards[k] > 0 || (!TOWERS[k].moonWeight && TOWERS[k].rarity < 2)));
let save = { gems: 0, up: Object.fromEntries(UPGRADES.map(u => [u.id, 0])), team: TOWERS.slice(0, TEAM_SIZE).map(t => t.id),
  cards: CARDS.map(() => 0), pity: RARITY.map(() => 0), stars: {},
  traits: CARDS.map(() => null), pendingTraits: CARDS.map(() => null), scrolls: 0, bestWave: 1, bestEl: {} };   // stars: best 1-3 per cleared map id
function loadTraits(entries) {
  return CARDS.map((_, i) => {
    const t = entries?.[i];
    return Array.isArray(t) && TRAITS[t[0]] && TRAIT_TIERS[t[1]] ? [t[0] | 0, t[1] | 0] : null;
  });
}
try {
  const s = JSON.parse(localStorage.getItem('critSave'));
  save.bestWave = Math.max(1, (s?.bestWave ?? Number(localStorage.getItem('critBest'))) | 0);
  if (s) {
    save.gems = Math.max(0, s.gems | 0);
    for (const u of UPGRADES) save.up[u.id] = Math.min(u.max, Math.max(0, (s.up || {})[u.id] | 0));
    save.cards = save.cards.map((_, i) => Math.max(0, (s.cards || [])[i] | 0));
    const t = Array.isArray(s.team) ? [...new Set(s.team)].filter(id => owned(TOWERS.findIndex(T => T.id === id))) : [];
    if (t.length === TEAM_SIZE) save.team = t;
    save.traits = loadTraits(s.traits);
    save.pendingTraits = loadTraits(s.pendingTraits);
    save.scrolls = Math.max(0, s.scrolls | 0);
    for (const el of ENDLESS_ELS) save.bestEl[el] = Math.max(1, (s.bestEl ? s.bestEl[el] : save.bestWave) | 0);   // older saves: every element starts at the old best
    for (const m of MAPS) if ((s.stars || {})[m.id] > 0) save.stars[m.id] = Math.min(3, s.stars[m.id] | 0);
    if (Array.isArray(s.pity)) save.pity = save.pity.map((_, i) => Math.max(0, s.pity[i] | 0));
  }
} catch (e) {}
function persist() { try { localStorage.setItem('critSave', JSON.stringify(save)) } catch (e) {} }

const upCost = u => u.base * (save.up[u.id] + 1);
function buy(u) {
  if (save.up[u.id] >= u.max || save.gems < upCost(u)) return false;
  save.gems -= upCost(u); save.up[u.id]++; persist(); return true;
}
const runReward = (cleared, bosses) => cleared * GEMS_PER_WAVE + bosses * GEMS_PER_BOSS;
const unlocked = m => !m.needs || save.stars[m.needs] > 0;
const hasStageMultipliers = m => Boolean(m.waves && (!m.difficultyAfterClear || save.stars[m.id] > 0));
function grantReward(n, scrolls = 0) { save.gems += n; save.scrolls += scrolls; persist(); }
// Trait rerolls spend either one Scroll or gems. Single-tier traits are Scroll-only.
const pickW = list => { let x = Math.random() * list.reduce((a, t) => a + t.w, 0); return Math.max(0, list.findIndex(t => (x -= t.w) < 0)); };
const trait = k => { const t = save.traits[k], T = t && TRAITS[t[0]]; return !T ? {} : T.all || { [T.stat]: T.v[t[1]] }; };  // e.g. { dmg: 1.1 }; {} = none
function rollTrait(k, currency = 'scrolls') {
  if (!Number.isInteger(k) || !TOWERS[k] || !owned(k)) return false;
  if (currency !== 'gems' && currency !== 'scrolls') return false;
  const gems = currency === 'gems', cost = gems ? GEM_TRAIT_COST : 1;
  if (save[currency] < cost) return false;
  const pool = gems ? GEM_TRAITS : TRAITS, T = pool[pickW(pool)];
  save.pendingTraits[k] = [TRAITS.indexOf(T), T.all ? 0 : pickW(gems ? GEM_TRAIT_TIERS : TRAIT_TIERS)];
  save[currency] -= cost;
  persist(); return true;
}

function resolveTraitRoll(k, apply) {
  const pending = save.pendingTraits[k];
  if (!pending || !owned(k)) return false;
  if (apply) save.traits[k] = pending;
  save.pendingTraits[k] = null;
  persist(); return true;
}

const teamTowers = () => save.team.map(id => TOWERS.findIndex(T => T.id === id));   // indexes into TOWERS
function toggleTeam(id) {                                     // add/remove a tower; ignores additions to a full team or of a locked tower
  const k = save.team.indexOf(id);
  if (k >= 0) save.team.splice(k, 1);
  else if (save.team.length < TEAM_SIZE && owned(TOWERS.findIndex(T => T.id === id))) save.team.push(id); else return false;
  persist(); return true;
}

// Cards needed in total to reach each star, e.g. Common [1, 11, 31, ...].
const STAR_AT = RARITY.map(r => r.steps.reduce((a, s) => [...a, (a[a.length - 1] || 0) + s], []));
// Old saves kept cards past max stars; cap them and refund gems once (no-op on later loads).
let oldRefund = 0;                                            // shown once by main.js
save.cards = save.cards.map((n, lv) => {
  const r = cardRarity(lv), max = STAR_AT[r].at(-1);
  if (n > max) oldRefund += Math.ceil((n - max) * RARITY[r].refund);
  return Math.min(n, max);
});
save.gems += oldRefund; persist();
const stars = lv => STAR_AT[cardRarity(lv)].filter(n => save.cards[lv] >= n).length;
const nextStarAt = lv => STAR_AT[cardRarity(lv)][stars(lv)];  // undefined once at MAX_STARS
const cardBonus = lv => stars(lv) * RARITY[cardRarity(lv)].per;

// Cards of each rarity. Rates are fixed percentages, so every tier must have a hero and the weights must total 100.
const POOLS = RARITY.map((_, r) => CARDS.map((_, i) => i).filter(i => !CARDS[i].moonWeight && cardRarity(i) === r));
const MOON_POOL = CARDS.flatMap((hero, lv) => hero.moonWeight ? [{ lv, w: hero.moonWeight }] : []);
if (MOON_POOL.reduce((sum, card) => sum + card.w, 0) !== 1000) throw new Error('Moon Shadow weights must sum to 1000');
if (POOLS.some(p => !p.length) || RARITY.reduce((a, r) => a + r.w, 0) !== 100)
  throw new Error('Gacha config: every rarity needs at least one hero and weights must sum to 100');
// Rate Up rotation: each tier walks through a fixed shuffle of its Standard heroes, so every hero gets a turn before any repeats.
const RATE_UP_MS = RATE_UP_MINUTES * 60000;
const rateUpSlot = (t = Date.now()) => Math.floor(t / RATE_UP_MS);
const rateUpEndsIn = () => (rateUpSlot() + 1) * RATE_UP_MS - Date.now();
const RATE_UP_ORDER = RATE_UP_TIERS.map(r => {
  const a = POOLS[r].slice(); let s = 7919 * (r + 1);
  for (let i = a.length - 1; i > 0; i--) { s = s * 16807 % 2147483647; const j = s % (i + 1); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
});
const slotRoll = slot => {                                     // a fixed 0..1 roll per rotation slot (integer hash)
  let h = Math.imul(slot ^ 0x9e3779b9, 0x85ebca6b); h = Math.imul(h ^ h >>> 13, 0xc2b2ae35); h ^= h >>> 16;
  return (h >>> 0) / 4294967296;
};
const isSurprise = (slot = rateUpSlot()) => slotRoll(slot) < SURPRISE_CHANCE;
// Featured heroes: one per RATE_UP_TIERS entry, plus a Secret during a Surprise (Secrets take turns by slot).
const rateUpHeroes = (slot = rateUpSlot()) => [...RATE_UP_ORDER.map(order => order[slot % order.length]),
  ...(isSurprise(slot) ? [POOLS[SECRET][slot % POOLS[SECRET].length]] : [])];
// Tier weights for a pull: Standard's, or during a Surprise the Secret rate multiplied, paid for by Common.
const rarityWeights = rateUp => {
  const w = RARITY.map(t => t.w);
  if (rateUp && isSurprise()) { const extra = w[SECRET] * (SURPRISE_SECRET_K - 1); w[SECRET] += extra; w[0] -= extra; }
  return w;
};
if (TOWERS.some(t => (t.rarity >= 3) !== !!t.skill)) throw new Error('Tower config: exactly the Legendary+ heroes need a skill');

// One gacha pull, two steps: 1) roll the rarity at its fixed rate (a due pity can only raise it),
// 2) pick one hero of that rarity, each equally likely (Rate Up: the tier's featured hero RATE_UP_SHARE of the time).
function pull(rateUp = false) {
  if (save.gems < PULL_COST) return null;
  save.gems -= PULL_COST;
  let x = Math.random() * 100, r = rarityWeights(rateUp === true).findIndex(w => (x -= w) < 0);
  if (r < 0) r = 0;                                           // float edge at exactly 100
  save.pity = save.pity.map(n => n + 1);
  const forced = RARITY.map((_, q) => q).reverse().find(q => q > r && RARITY[q].pity && save.pity[q] >= RARITY[q].pity);
  if (forced !== undefined) r = forced;
  for (let q = 0; q <= r; q++) save.pity[q] = 0;
  const up = rateUp === true ? rateUpHeroes().find(k => cardRarity(k) === r) : undefined;
  const pool = up !== undefined && Math.random() < RATE_UP_SHARE ? [up] : POOLS[r], lv = pool[Math.random() * pool.length | 0];
  return awardCardPull(lv);
}

function pullMoon() {
  if (save.gems < MOON_PULL_COST) return null;
  save.gems -= MOON_PULL_COST;
  return awardCardPull(MOON_POOL[pickW(MOON_POOL)].lv);
}

function awardCardPull(lv) {
  const r = cardRarity(lv);
  const [a, b] = RARITY[r].copies, got = a + (Math.random() * (b - a + 1) | 0), before = stars(lv);
  const room = Math.max(0, STAR_AT[r].at(-1) - save.cards[lv]), extra = Math.max(0, got - room);  // cards past max stars
  const back = Math.ceil(extra * RARITY[r].refund);
  save.cards[lv] += got - extra; save.gems += back; persist();
  return { lv, got, refund: back, isNew: before === 0, starUp: stars(lv) - before };
}
