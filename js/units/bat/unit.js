// Vesper Bat. Stats first, then the look (see drawHero in js/sprites.js).
TOWERS.push({
  id: 'bat', name: 'Vesper Bat', desc: 'Summoner: 3 shadow bats swoop in to strike', rarity: 4, element: 'dark', cost: 90, dmg: 20, cd: 0.8, range: 150, wisps: 3,
  aura: '#a855f7', body: '#4c1d95', belly: '#ddd6fe', ear: 'pointy', earCol: '#2e1065', wings: '#3b0764', mark: 'moon', markCol: '#facc15',
  skill: { name: 'Night Swarm', desc: 'x2 hit on foes in range, +3 bats for 6s', cd: 10, r: 150, mult: 2, wisps: 3, wispT: 6, fx: 'wisps' },
});
