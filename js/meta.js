// Progress kept between runs: gem balance and upgrade levels, saved in this browser.
let save = { gems: 0, up: Object.fromEntries(UPGRADES.map(u => [u.id, 0])) };
try {
  const s = JSON.parse(localStorage.getItem('critSave'));
  if (s) {
    save.gems = Math.max(0, s.gems | 0);
    for (const u of UPGRADES) save.up[u.id] = Math.min(u.max, Math.max(0, (s.up || {})[u.id] | 0));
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
