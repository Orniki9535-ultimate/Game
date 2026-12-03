// Gold Squirrel. Stats first, then the look (see drawHero in js/sprites.js).
TOWERS.push({
  id: 'squirrel', name: 'Gold Squirrel', rarity: 4, element: 'thunder', desc: 'Support + gold: small dmg/speed aura, Golden Rain pays gold', cost: 100, max: 2, dmg: 0, cd: 1, range: 90,
  buff: { dmg: 0.08, spd: 0.08 },   // deliberately the weakest support aura: it's a gold maker first
  aura: '#facc15', body: '#c2703d', belly: '#fde68a', ear: 'pointy', earCol: '#7c2d12', tails: '#e0a060', halo: '#facc15', mark: 'star', markCol: '#facc15', collar: '#facc15',
  skill: { name: 'Golden Rain', desc: 'allies nearby earn +3 gold per kill for 5s, +8 gold', cd: 12, r: 0, mult: 0, rich: { n: 3, t: 5 }, gold: 8, fx: 'coins', col: '#eab308' },
});
