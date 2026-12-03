// Lantern Cat. Stats first, then the look (see drawHero in js/sprites.js).
TOWERS.push({
  id: 'lantern', name: 'Lantern Cat',    rarity: 4, element: 'light', desc: 'Summoner: 2 spirit wisps fly out to strike', cost: 90, dmg: 30, cd: 0.8, range: 140, wisps: 2,
  aura: '#fb923c', body: '#fef3c7', belly: '#ffffff', ear: 'pointy', earCol: '#f97316', tails: '#fdba74', halo: '#fdba74', mark: 'star', markCol: '#f97316',
  skill: { name: 'Spirit Parade', desc: '+3 wisps for 6s', cd: 10, r: 0, mult: 0, wisps: 3, wispT: 6, fx: 'wisps' },
});
