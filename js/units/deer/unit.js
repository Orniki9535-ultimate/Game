// Sakura Deer. Stats first, then the look (see drawHero in js/sprites.js).
TOWERS.push({
  id: 'deer',    name: 'Sakura Deer',    rarity: 3, element: 'light', desc: 'Petal splash that slows',    cost: 60, dmg: 26, cd: 1.1, range: 150, splash: 50, slow: 0.6,
  aura: '#f9a8d4', body: '#d6a77a', belly: '#fff1f2', ear: 'long',   earCol: '#fbcfe8', horns: '#fce7f3', mark: 'snow', markCol: '#f472b6',
  skill: { name: 'Petal Storm', desc: 'near-freezes everything nearby', cd: 9, r: 160, mult: 1, slow: 0.15, fx: 'petals' },
});
