// Frostfang Leopard. Stats first, then the look (see drawHero in js/sprites.js).
TOWERS.push({
  id: 'leopard', name: 'Frostfang Leopard', desc: 'Boss hunter: long-range strikes on the toughest foe', rarity: 4, element: 'ice', cost: 95, dmg: 72, cd: 1, range: 170, target: 'strong', slow: 0.8,
  aura: '#7dd3fc', body: '#e0f2fe', belly: '#ffffff', ear: 'round', earCol: '#0c4a6e', mark: 'snow', markCol: '#0ea5e9',
  skill: { name: 'Glacial Lance', desc: 'x5 hit + slow on the 3 toughest foes', cd: 10, r: 0, top: 3, mult: 5, slow: 0.5, fx: 'beam', col: '#38bdf8' },
});
