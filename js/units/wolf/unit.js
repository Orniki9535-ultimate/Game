// Storm Wolf. Stats first, then the look (see drawHero in js/sprites.js).
TOWERS.push({
  id: 'wolf',    name: 'Storm Wolf',     rarity: 3, element: 'thunder', desc: 'Rapid bites on the toughest', cost: 65, dmg: 24, cd: 0.5, range: 130, target: 'strong',
  aura: '#60a5fa', body: '#64748b', belly: '#e2e8f0', ear: 'pointy', earCol: '#1e293b', mark: 'bolt', markCol: '#facc15', collar: '#3b82f6',
  skill: { name: 'Chain Lightning', desc: 'x3 hit on the 5 toughest', cd: 7, r: 0, top: 5, mult: 3, fx: 'chain', col: '#bfdbfe' },
});
