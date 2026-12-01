// Fire Volcano: magma blobs, ember imps, obsidian golems and the Lava King.
// Abilities (see hit() in js/game.js): split = pieces on death, dash = speed bursts, regen = hp/sec share,
// summon = minions every few seconds, dodge = miss chance, armor = damage cut, enrage = faster below hp share,
// freeze = freezes towers on death, noSlow = ignores slow, freezeAura = freezes nearby towers every few seconds.
mapById('volcano').enemies = {
  slime: { name: 'Magma Slime', split: { kind: 'slime', n: 2, hp: 0.35 }, hp: 1, speed: 1, gold: 3, size: 40, leak: 1, body: '#f97316',
    deco(x) { for (const [cx, cy, r] of [[-9, 6, 2.6], [10, 2, 2], [4, 10, 1.8], [-2, -12, 2]]) shape(x, circ(cx, cy, r), '#7c2d12', false); } },   // cooling crust
  runner: { name: 'Ember Imp', dodge: 0.3, hp: 0.5, speed: 1.9, gold: 3, size: 32, leak: 1, body: '#ef4444',
    back(x) { shape(x, x => { x.moveTo(-14, 6); x.quadraticCurveTo(-26, 0, -22, -12); x.quadraticCurveTo(-18, -2, -12, 0); x.closePath(); }, '#fbbf24'); },   // flame tail
    deco(x) { for (const s of [-1, 1]) shape(x, poly([s * 6, -15], [s * 12, -24], [s * 11, -13]), '#1c1917'); } },   // horns
  tank: { name: 'Obsidian Golem', armor: 0.4, hp: 3.3, speed: 0.55, gold: 7, size: 50, leak: 2, body: '#44403c',
    deco(x) {                                                 // glowing cracks
      x.strokeStyle = '#fb923c'; x.lineWidth = 1.8; x.shadowColor = '#f97316'; x.shadowBlur = 4;
      for (const p of [[[-12, -8], [-7, -3], [-10, 4]], [[8, -12], [5, -5], [10, 0]], [[-2, 9], [3, 12]]]) { x.beginPath(); p.forEach((q, i) => i ? x.lineTo(...q) : x.moveTo(...q)); x.stroke(); }
      x.shadowBlur = 0; x.strokeStyle = OUTLINE; x.lineWidth = 1.6;
    } },
  boss: { name: 'Lava King', enrage: { below: 0.5, speed: 1.8 }, hp: 16, speed: 0.5, gold: 45, size: 66, leak: 5, body: '#dc2626',
    deco(x) {                                                 // crown of fire
      shape(x, poly([-12, -13], [-14, -26], [-7, -19], [-3, -30], [1, -20], [6, -29], [9, -19], [14, -26], [12, -13]), '#f97316');
      shape(x, poly([-8, -14], [-8, -21], [-4, -17], [0, -24], [4, -17], [8, -21], [8, -14]), '#fde047', false);
    } },
};
