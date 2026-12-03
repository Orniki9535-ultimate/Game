// Abyss Dragon. Stats first, then the look (see drawHero in js/sprites.js).
TOWERS.push({
  id: 'abyss',   name: 'Abyss Dragon',   rarity: 4, element: 'dark', desc: 'Dark flame blast',           cost: 95, dmg: 90, cd: 1.8, range: 140, splash: 70,
  aura: '#6366f1', body: '#312e81', belly: '#a5b4fc', ear: 'none',   horns: '#e11d48', wings: '#1e1b4b', mark: 'moon', markCol: '#f43f5e',
  skill: { name: 'Black Flame', desc: 'x4 nova around it', cd: 9, r: 140, mult: 4, fx: 'nova', col: '#3b0764' },
});
