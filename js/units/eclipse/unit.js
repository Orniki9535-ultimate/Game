// Eclipse Cat. Stats first, then the look (see drawHero in js/sprites.js).
TOWERS.push({
  id: 'eclipse', name: 'Eclipse Cat',    rarity: 5, element: 'dark', desc: 'Huge slowing void blast',    cost: 120, dmg: 110, cd: 1.3, range: 170, splash: 60, slow: 0.5,
  aura: '#a78bfa', body: '#1e1b4b', belly: '#4338ca', ear: 'pointy', earCol: '#fde047', tails: '#312e81', halo: '#fde047', mark: 'moon', markCol: '#fde047',
  skill: { name: 'Total Eclipse', desc: 'x5 hit on every enemy and freezes them', cd: 12, r: 0, mult: 5, slow: 0.01, fx: 'eclipse', col: '#fde047' },
});
