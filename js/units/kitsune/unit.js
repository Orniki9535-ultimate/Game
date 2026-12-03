// Moon Kitsune. Stats first, then the look (see drawHero in js/sprites.js).
TOWERS.push({
  id: 'kitsune', name: 'Moon Kitsune', desc: 'Far sniper that slows', rarity: 3, element: 'dark', cost: 60, dmg: 60, cd: 1.8, range: 200, target: 'strong', slow: 0.6,
  aura: '#c4b5fd', body: '#f8fafc', belly: '#ffffff', ear: 'pointy', earCol: '#f9a8d4', tails: '#e9d5ff', mark: 'moon', markCol: '#8b5cf6',
  skill: { name: 'Moon Arrow', desc: 'x6 hit on the toughest, slows', cd: 7, r: 0, top: 1, mult: 6, slow: 0.3, fx: 'beam' },
});
