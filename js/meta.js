// Progress kept between runs: gem balance and upgrade levels, saved in this browser.
let save = { gems: 0, up: Object.fromEntries(UPGRADES.map(u => [u.id, 0])), cards: HEROES.map(() => 0), pity: 0 };
try {
  const s = JSON.parse(localStorage.getItem('critSave'));
  if (s) {
    save.gems = Math.max(0, s.gems | 0);
    for (const u of UPGRADES) save.up[u.id] = Math.min(u.max, Math.max(0, (s.up || {})[u.id] | 0));
    save.cards = save.cards.map((_, i) => Math.max(0, (s.cards || [])[i] | 0));
    save.pity = Math.max(0, s.pity | 0);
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

// One gacha pull: spend gems, roll a rarity (Rare forced on the PITY-th pull without one), then a hero of that rarity.
function pull() {
  if (save.gems < PULL_COST) return -1;
  save.gems -= PULL_COST;
  let r = 0, x = Math.random() * 100;
  while (r < RARITY.length - 1 && (x -= RARITY[r].w) >= 0) r++;
  if (++save.pity >= PITY) r = RARITY.length - 1;
  if (r === RARITY.length - 1) save.pity = 0;
  const pool = HEROES.map((_, i) => i).filter(i => cardRarity(i) === r), lv = pool[Math.random() * pool.length | 0];
  save.cards[lv]++; persist(); return lv;
}
const stars = lv => Math.min(save.cards[lv], CARD_MAX);      // 1 star per copy owned, capped
const cardBonus = lv => Math.min(save.cards[lv], CARD_MAX) * RARITY[cardRarity(lv)].per;
