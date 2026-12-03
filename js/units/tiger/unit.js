// Divine Tiger. Stats first, then the look (see drawHero in js/sprites.js).
TOWERS.push({
  id: 'tiger',   name: 'Divine Tiger',   rarity: 5, element: 'light', desc: 'Royal strikes on the toughest', cost: 120, dmg: 130, cd: 0.9, range: 160, target: 'strong',
  aura: '#fbbf24', body: '#f59e0b', belly: '#fffbeb', ear: 'round',  earCol: '#1f2937', crown: '#facc15', wings: '#fef3c7', mark: 'bolt', markCol: '#1f2937', collar: '#dc2626',
  skill: { name: 'Royal Decree', desc: 'x8 hit on the 3 toughest, +gold', cd: 10, r: 0, top: 3, mult: 8, gold: 30, fx: 'slash', col: '#facc15' },
});
