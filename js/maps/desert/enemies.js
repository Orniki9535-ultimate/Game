// Golden Desert: sand slimes, quick dune scarabs, bandaged mummies and a pharaoh.
// Abilities (see hit() in js/game.js): split = pieces on death, dash = speed bursts, regen = hp/sec share,
// summon = minions every few seconds, dodge = miss chance, armor = damage cut, enrage = faster below hp share,
// freeze = freezes towers on death, noSlow = ignores slow, freezeAura = freezes nearby towers every few seconds.
mapById('desert').enemies = {
  slime: { name: 'Sand Slime', hp: 1, speed: 1, gold: 3, size: 40, leak: 1, body: '#e0b050',
    deco(x) {                                                 // cactus sprout
      shape(x, x => x.roundRect(-1.8, -25, 3.6, 10, 1.8), '#5aa354');
      shape(x, x => x.roundRect(1, -21, 5, 2.6, 1.3), '#5aa354', false);
    } },
  runner: { name: 'Dune Scarab', dash: { every: 2.5, time: 0.6, k: 2.6 }, hp: 0.5, speed: 2, gold: 3, size: 32, leak: 1, body: '#14b8a6',
    back(x) { for (const s of [-1, 1]) shape(x, oval(s * 13, -8, 9, 5, s * -0.5), 'rgba(224,242,254,.85)'); },   // buzzing wings
    deco(x) { x.beginPath(); x.moveTo(0, -17); x.lineTo(0, -6); x.stroke(); for (const s of [-1, 1]) { x.beginPath(); x.moveTo(s * 3, -16); x.lineTo(s * 7, -24); x.stroke(); } } },
  tank: { name: 'Mummy Slime', regen: 0.04, hp: 3, speed: 0.55, gold: 6, size: 48, leak: 2, body: '#e7e0c9',
    deco(x) {                                                 // bandage wraps
      x.save(); x.beginPath(); slimeBody(x); x.clip();      // keep wraps inside the body
      x.strokeStyle = '#b8ad8a'; x.lineWidth = 2.2;
      for (const [y, t] of [[-12, 0.25], [-4, -0.15], [6, 0.2]]) { x.beginPath(); x.moveTo(-18, y + t * 18); x.lineTo(18, y - t * 18); x.stroke(); }
      x.restore();
    } },
  boss: { name: 'Pharaoh Slime', summon: { kind: 'tank', n: 2, every: 6, hp: 0.35 }, hp: 15, speed: 0.5, gold: 40, size: 66, leak: 5, body: '#eab308',
    back(x) { for (const s of [-1, 1]) shape(x, poly([s * 8, -14], [s * 19, -6], [s * 19, 10], [s * 12, 10]), '#1d4ed8'); },   // headdress sides
    deco(x) {
      shape(x, x => { x.moveTo(-13, -8); x.bezierCurveTo(-13, -26, 13, -26, 13, -8); x.closePath(); }, '#facc15');
      x.strokeStyle = '#1d4ed8'; x.lineWidth = 2.2;
      for (const y of [-19, -14]) { x.beginPath(); x.moveTo(-11, y); x.lineTo(11, y); x.stroke(); }
      x.strokeStyle = OUTLINE; x.lineWidth = 1.6;
      shape(x, poly([0, -27], [-3, -21], [3, -21]), '#22c55e');   // cobra jewel
    } },
};
