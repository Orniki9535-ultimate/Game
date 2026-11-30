// Progress kept between runs: gem balance and upgrade levels, saved in this browser.
let save = { gems: 0, up: Object.fromEntries(UPGRADES.map(u => [u.id, 0])), team: TOWERS.slice(0, TEAM_SIZE).map(t => t.id) };
try {
  const s = JSON.parse(localStorage.getItem('critSave'));
  if (s) {
    save.gems = Math.max(0, s.gems | 0);
    for (const u of UPGRADES) save.up[u.id] = Math.min(u.max, Math.max(0, (s.up || {})[u.id] | 0));
    const t = Array.isArray(s.team) ? [...new Set(s.team)].filter(id => TOWERS.some(T => T.id === id)) : [];
    if (t.length === TEAM_SIZE) save.team = t;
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

const teamTowers = () => save.team.map(id => TOWERS.findIndex(T => T.id === id));   // indexes into TOWERS
function toggleTeam(id) {                                     // add/remove a tower; full team ignores additions
  const k = save.team.indexOf(id);
  if (k >= 0) save.team.splice(k, 1); else if (save.team.length < TEAM_SIZE) save.team.push(id); else return false;
  persist(); return true;
}
