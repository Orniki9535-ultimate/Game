// Volcano Hedgehog. Stats first, then the look (see drawHero in js/sprites.js).
TOWERS.push({
  id: 'hedgehog', name: 'Volcano Hedgehog', desc: 'Molten quill blasts that splash a crowd', rarity: 4, element: 'fire', cost: 95, dmg: 80, cd: 1.5, range: 150, splash: 70,
  aura: '#f97316', body: '#9a3412', belly: '#fed7aa', ear: 'round', earCol: '#7c2d12', crest: '#fb923c', mark: 'star', markCol: '#fde047',
  skill: { name: 'Meteor Shower', desc: 'x3 hit on the 6 toughest foes', cd: 10, r: 0, top: 6, mult: 3, fx: 'pillar', col: '#f97316' },
});
