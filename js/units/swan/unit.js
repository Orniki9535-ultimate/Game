// Aurora Swan. Stats first, then the look (see drawHero in js/sprites.js).
TOWERS.push({
  id: 'swan',    name: 'Aurora Swan',    rarity: 4, element: 'ice', desc: 'Support: +25% dmg, +20% speed, +15% range nearby', cost: 100, max: 2, dmg: 0, cd: 1, range: 110,
  buff: { dmg: 0.25, spd: 0.2, rng: 0.15 },
  aura: '#86efac', body: '#ffffff', belly: '#f0fdfa', ear: 'none',   wings: '#a5f3fc', halo: '#86efac', crest: '#f0abfc', mark: 'star', markCol: '#22d3ee',
  skill: { name: 'Aurora Song', desc: 'allies nearby attack x2 speed for 4s', cd: 12, r: 0, mult: 0, haste: 4, fx: 'aurora' },
});
