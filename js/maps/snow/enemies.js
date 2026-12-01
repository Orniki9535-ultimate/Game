// Snowfield (Nightmare): snow slimes in hats, ice sprites, yetis and a Frost Giant.
// Abilities (see hit() in js/game.js): split = pieces on death, dash = speed bursts, regen = hp/sec share,
// summon = minions every few seconds, dodge = miss chance, armor = damage cut, enrage = faster below hp share,
// freeze = freezes towers on death, noSlow = ignores slow, freezeAura = freezes nearby towers every few seconds.
mapById('snow').enemies = {
  slime: { name: 'Snow Slime', hp: 1, speed: 1, gold: 3, size: 40, leak: 1, body: '#dbeafe',
    deco(x) {                                                 // bobble hat
      shape(x, x => { x.moveTo(-12, -10); x.bezierCurveTo(-12, -24, 12, -24, 12, -10); x.closePath(); }, '#ef4444');
      shape(x, x => x.roundRect(-13, -12, 26, 5, 2.5), '#fff');
      shape(x, circ(0, -22, 3.5), '#fff');
    } },
  runner: { name: 'Ice Sprite', freeze: { r: 70, t: 1.5 }, hp: 0.5, speed: 1.8, gold: 3, size: 32, leak: 1, body: '#67e8f9',
    back(x) { for (const [cx, tx, l] of [[-7, -12, 9], [0, 0, 13], [7, 12, 9]]) shape(x, poly([cx - 5, -10], [tx, -12 - l], [cx + 5, -10]), '#e0f2fe'); } },   // ice spikes
  tank: { name: 'Yeti', noSlow: true, hp: 3.2, speed: 0.5, gold: 7, size: 50, leak: 2, body: '#f8fafc',
    back(x) { for (const s of [-1, 1]) shape(x, x => { x.moveTo(s * 9, -13); x.quadraticCurveTo(s * 20, -16, s * 17, -26); x.quadraticCurveTo(s * 14, -18, s * 6, -16); x.closePath(); }, '#cbd5e1'); },   // curled horns
    deco(x) { shape(x, oval(0, 0, 11, 9), '#93c5fd', false); } },   // blue face patch
  boss: { name: 'Frost Giant', freezeAura: { every: 5, r: 100, t: 2.5 }, hp: 15, speed: 0.5, gold: 40, size: 66, leak: 5, body: '#60a5fa',
    deco(x) {
      shape(x, poly([-11, -14], [-12, -28], [-6, -19], [0, -31], [6, -19], [12, -28], [11, -14]), '#e0f2fe');   // ice crown
      shape(x, x => { x.moveTo(-16, 8); x.quadraticCurveTo(0, 14, 16, 8); x.lineTo(15, 12); x.quadraticCurveTo(0, 18, -15, 12); x.closePath(); }, '#a855f7');   // scarf
    } },
};
