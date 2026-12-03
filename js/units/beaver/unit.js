// Builder Beaver. Stats first, then the look (see drawHero in js/sprites.js).
TOWERS.push({
  id: 'beaver',  name: 'Builder Beaver', rarity: 3, element: 'ice', desc: 'Summoner: builds 2 road walls enemies must chew', cost: 55, max: 3, dmg: 0, cd: 8, range: 110, walls: 2,
  aura: '#d97706', body: '#8b5a2b', belly: '#f5deb3', ear: 'round',  earCol: '#5b3a1a', collar: '#facc15',
  skill: { name: 'Timber Rush', desc: 'repairs and refills its walls', cd: 12, r: 0, mult: 0, walls: true, fx: 'timber', col: '#a16207' },
});
