// Flower Meadow: the classic slimes.
// Abilities (see hit() in js/game.js): split = pieces on death, dash = speed bursts, regen = hp/sec share,
// summon = minions every few seconds, dodge = miss chance, armor = damage cut, enrage = faster below hp share,
// freeze = freezes towers on death, noSlow = ignores slow, freezeAura = freezes nearby towers every few seconds.
mapById('meadow').enemies = {
  slime: { name: 'Slime', hp: 1, speed: 1, gold: 3, size: 40, leak: 1, body: '#5fbf4a',
    deco(x) { shape(x, circ(5, -16, 3), '#f9a8d4'); shape(x, circ(5, -16, 1.3), '#fde047', false); } },   // flower on top
  runner: { name: 'Speedy Slime', hp: 0.5, speed: 1.8, gold: 3, size: 32, leak: 1, body: '#38bdf8',
    deco(x) {                                                 // headband with fluttering tails
      shape(x, x => { x.moveTo(-14.5, -6); x.quadraticCurveTo(0, -11, 14.5, -6); x.lineTo(15.5, -2); x.quadraticCurveTo(0, -7, -15.5, -2); x.closePath(); }, '#ef4444');
      shape(x, poly([-15, -4], [-25, -9], [-23, -3]), '#ef4444');
      shape(x, poly([-15, -3], [-24, 0], [-20, 3]), '#ef4444');
    } },
  tank: { name: 'Knight Slime', hp: 2.8, speed: 0.6, gold: 6, size: 48, leak: 2, body: '#a78bfa',
    deco(x) {                                                 // iron helmet with rivets
      shape(x, x => { x.moveTo(-15, -4); x.bezierCurveTo(-15, -20, 15, -20, 15, -4); x.closePath(); }, '#94a3b8');
      shape(x, x => x.rect(-17, -6, 34, 4), '#64748b');
      for (const rx of [-10, 0, 10]) shape(x, circ(rx, -4, 1.2), '#e2e8f0', false);
    } },
  boss: { name: 'Slime King', split: { kind: 'slime', n: 3, hp: 0.4 }, hp: 14, speed: 0.5, gold: 40, size: 66, leak: 5, body: '#ef4444',
    deco(x) { shape(x, poly([-11, -14], [-13, -27], [-6, -20], [0, -28], [6, -20], [13, -27], [11, -14]), '#facc15'); } },   // crown
};
