// Celestial Qilin. Stats first, then the look (see drawHero in js/sprites.js).
TOWERS.push({
  id: 'qilin', name: 'Celestial Qilin', desc: 'Huge slowing blast', rarity: 4, element: 'light', cost: 90, dmg: 70, cd: 1.5, range: 160, splash: 70, slow: 0.5,
  aura: '#facc15', body: '#fde68a', belly: '#fffbeb', ear: 'none', mane: '#60a5fa', horns: '#e0f2fe', wings: '#fbbf24', halo: '#facc15', mark: 'star', markCol: '#f472b6',
  skill: { name: "Heaven's Blessing", desc: 'hits every enemy, slows', cd: 10, r: 0, mult: 2, slow: 0.5, fx: 'pillar', col: '#facc15' },
});
