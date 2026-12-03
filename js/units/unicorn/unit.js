// Star Unicorn. Stats first, then the look (see drawHero in js/sprites.js).
TOWERS.push({
  id: 'unicorn', name: 'Star Unicorn',   rarity: 4, element: 'light', desc: 'Fast long-range strikes',    cost: 90, dmg: 55, cd: 0.9, range: 180, target: 'strong',
  aura: '#f0abfc', body: '#fdf2f8', belly: '#ffffff', ear: 'pointy', earCol: '#f9a8d4', mane: '#c4b5fd', horns: '#fde68a', wings: '#bae6fd', mark: 'star', markCol: '#f472b6',
  skill: { name: 'Starfall', desc: 'x3 hit on every enemy', cd: 10, r: 0, mult: 3, fx: 'pillar', col: '#f472b6' },
});
