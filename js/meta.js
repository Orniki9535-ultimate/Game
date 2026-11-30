// Progress kept between runs: gem balance and upgrade levels, saved in this browser.
let save = { gems: 0, up: Object.fromEntries(UPGRADES.map(u => [u.id, 0])), cards: HEROES.map(() => 0), pity: RARITY.map(() => 0) };
try {
  const s = JSON.parse(localStorage.getItem('critSave'));
  if (s) {
    save.gems = Math.max(0, s.gems | 0);
    for (const u of UPGRADES) save.up[u.id] = Math.min(u.max, Math.max(0, (s.up || {})[u.id] | 0));
    save.cards = save.cards.map((_, i) => Math.max(0, (s.cards || [])[i] | 0));
    if (Array.isArray(s.pity)) save.pity = save.pity.map((_, i) => Math.max(0, s.pity[i] | 0));
  }
} catch (e) {}
function persist() { try { localStorage.setItem('critSave', JSON.stringify(save)) } catch (e) {} }

const upCost = u => u.base * (save.up[u.id] + 1);
function buy(u) {
  if (save.up[u.id] >= u.max || save.gems < upCost(u)) return false;
  save.gems -= upCost(u); save.up[u.id]++; persist(); return true;
}
const runReward = (wave, bosses) => (wave - 1) * GEMS_PER_WAVE + bosses * GEMS_PER_BOSS;
function grantReward(n) { save.gems += n; persist(); }

// Cards needed in total to reach each star, e.g. Common [1, 11, 31, ...].
const STAR_AT = RARITY.map(r => r.steps.reduce((a, s) => [...a, (a[a.length - 1] || 0) + s], []));
const stars = lv => STAR_AT[cardRarity(lv)].filter(n => save.cards[lv] >= n).length;
const nextStarAt = lv => STAR_AT[cardRarity(lv)][stars(lv)];  // undefined once at MAX_STARS
const cardBonus = lv => stars(lv) * RARITY[cardRarity(lv)].per;

// Tiers that currently have heroes; only these are rolled.
const ACTIVE = RARITY.map((_, r) => r).filter(r => HERO_RARITY.includes(r));
const ACTIVE_W = ACTIVE.reduce((a, r) => a + RARITY[r].w, 0);

// One gacha pull: roll a rarity among ACTIVE (highest due pity wins), pick a hero of it, add a stack of its cards.
function pull() {
  if (save.gems < PULL_COST) return null;
  save.gems -= PULL_COST;
  let x = Math.random() * ACTIVE_W, r = ACTIVE.find(q => (x -= RARITY[q].w) < 0) ?? ACTIVE[ACTIVE.length - 1];
  save.pity = save.pity.map(n => n + 1);
  const forced = [...ACTIVE].reverse().find(q => q > r && RARITY[q].pity && save.pity[q] >= RARITY[q].pity);
  if (forced !== undefined) r = forced;
  for (let q = 0; q <= r; q++) save.pity[q] = 0;
  const pool = HEROES.map((_, i) => i).filter(i => cardRarity(i) === r), lv = pool[Math.random() * pool.length | 0];
  const [a, b] = RARITY[r].copies, got = a + (Math.random() * (b - a + 1) | 0), before = stars(lv);
  save.cards[lv] += got; persist();
  return { lv, got, isNew: before === 0, starUp: stars(lv) - before };
}
