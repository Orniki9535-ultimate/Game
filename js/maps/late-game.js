// Late-game campaign. Scenery and enemy silhouettes use the game's canvas art style.
function sceneShape(g, color, points) {
  g.fillStyle = color;
  g.beginPath();
  g.moveTo(...points[0]);
  for (const p of points.slice(1)) g.lineTo(...p);
  g.closePath();
  g.fill();
}

function sceneOval(g, color, x, y, rx, ry) {
  g.fillStyle = color;
  g.beginPath();
  g.ellipse(x, y, rx, ry, 0, 0, TAU);
  g.fill();
}

function lateScenery(g, rnd, theme) {
  for (let i = 0; i < 80; i++) {
    const x = rnd() * W, y = rnd() * H, size = 1 + rnd() * 3;
    sceneOval(g, theme.spot, x, y, size * 1.5, size);
  }
  for (const [x, y, scale] of theme.landmarks) {
    g.save();
    g.translate(x, y);
    g.scale(scale, scale);
    sceneOval(g, 'rgba(4,10,24,.30)', 0, 6, 34, 10);
    theme.landmark(g);
    g.restore();
  }
}

function addLateStage(stage, theme, names, powers) {
  const [slime, runner, tank, boss] = names;
  const [body, light, dark] = theme.paint;
  MAPS.push({
    ...stage, label: theme.label, color: body, difficultyAfterClear: true, goldK: 1,
    ground: theme.ground, spot: theme.spot, road: [dark, theme.paving, light],
    air: { color: light, n: 22, vx: 8, vy: theme.drift, r: 1.6 },
    decor(g, rnd) { lateScenery(g, rnd, theme); },
    enemies: {
      slime: { name: slime, hp: 1.1, speed: 1, gold: 4, size: 40, leak: 1, body, ...powers.slime,
        deco(g) { shape(g, circ(0, -10, 3), light, false); } },
      runner: { name: runner, hp: 0.55, speed: 1.8, gold: 4, size: 32, leak: 1, body: light, ...powers.runner,
        back(g) { for (const s of [-1, 1]) shape(g, poly([s * 9, 3], [s * 23, -12], [s * 13, -12]), body); } },
      tank: { name: tank, hp: 3.4, speed: 0.55, gold: 8, size: 50, leak: 2, body: dark, ...powers.tank,
        deco(g) { shape(g, poly([-14, -6], [-9, -15], [9, -15], [14, -6], [0, -10]), light); } },
      boss: { name: boss, hp: 17, speed: 0.52, gold: 44, size: 68, leak: 5, body, ...powers.boss,
        back: theme.bossArt,
        deco(g) { shape(g, poly([-13, -12], [0, -17], [13, -12], [0, -8]), light); } },
    },
  });
}

addLateStage({
  id: 'sunken', name: 'Sunken Temple', needs: 'snow', waves: 25, hp: 2.05, speed: 1.27, lives: 3,
  clear: 330, finalBosses: 3, scrollsPerBoss: 1,
  path: [[20, 100], [260, 100], [260, 220], [100, 220], [100, 380], [340, 380]],
}, {
  label: 'Abyssal', paint: ['#0e7490', '#a5f3fc', '#164e63'], ground: ['#205f72', '#0b263b'],
  spot: 'rgba(165,243,252,.2)', paving: '#4e9ea3', drift: -20,
  landmarks: [[142, 68, .9], [167, 181, .85], [234, 330, 1.15], [48, 305, .64]],
  bossArt(g) {
    for (const s of [-1, 1]) shape(g, poly([s * 8, -10], [s * 23, -24], [s * 20, -8], [s * 15, 1]), '#5eead4');
    shape(g, poly([-5, -14], [0, -27], [5, -14]), '#a5f3fc');
  },
  landmark(g) {
    for (const x of [-22, 0, 22]) {
      g.fillStyle = '#83c5bc'; g.fillRect(x - 4, -32, 8, 33);
      g.fillStyle = '#387b7f'; g.fillRect(x, -32, 4, 33);
    }
    sceneShape(g, '#b4ddd0', [[-34, -31], [0, -54], [34, -31]]);
    sceneOval(g, '#0e7490', 0, -37, 5, 5);
    sceneShape(g, '#f5a3a8', [[25, 7], [22, -10], [27, -6], [31, -17], [35, -12], [31, 8]]);
    sceneOval(g, '#a5f3fc', -30, -18, 2, 3);
  },
}, ['Reef Slime', 'Riptide Ray', 'Coral Guard', 'Tidebound Leviathan'], {
  runner: { dash: { every: 4, k: 1.45 } }, tank: { armor: .25 },
  boss: { hp: 18, summon: { kind: 'runner', n: 2, every: 6, hp: .45 } },
});

addLateStage({
  id: 'clockwork', name: 'Clockwork Foundry', needs: 'sunken', waves: 25, hp: 2.25, speed: 1.29, lives: 3,
  clear: 420, finalBosses: 3, scrollsPerBoss: 1,
  path: [[20, 340], [260, 340], [260, 260], [180, 260], [180, 100], [340, 100]],
}, {
  label: 'Industrial', paint: ['#b45309', '#fde68a', '#422e23'], ground: ['#746052', '#292728'],
  spot: 'rgba(253,230,138,.19)', paving: '#9e7653', drift: -26,
  landmarks: [[67, 185, 1.14], [276, 211, .9], [115, 310, .72], [100, 85, .72]],
  bossArt(g) {
    for (const x of [-16, 16]) {
      shape(g, g => g.rect(x - 5, -23, 10, 24), '#a16207');
      shape(g, g => g.rect(x - 7, -25, 14, 6), '#fbbf24');
    }
  },
  landmark(g) {
    g.fillStyle = '#382d26'; g.fillRect(-29, -29, 58, 32); g.fillRect(13, -54, 10, 36);
    sceneShape(g, '#b45309', [[-31, -28], [-20, -45], [-8, -28], [3, -45], [15, -28], [29, -28]]);
    const teeth = Array.from({ length: 24 }, (_, i) => {
      const a = i * TAU / 24, r = i % 3 === 0 ? 13 : 10;
      return [-8 + Math.cos(a) * r, -10 + Math.sin(a) * r];
    });
    sceneShape(g, '#f59e0b', teeth);
    sceneOval(g, '#382d26', -8, -10, 5, 5);
    g.fillStyle = '#fde68a'; g.fillRect(12, -16, 10, 5);
  },
}, ['Soot Drone', 'Turbine Scout', 'Boiler Guard', 'Iron Gear Colossus'], {
  runner: { noSlow: true }, tank: { armor: .35 },
  boss: { hp: 19, armor: .16, enrage: { below: .35, speed: 1.45 } },
});

addLateStage({
  id: 'sporewood', name: 'Giant Sporewood', needs: 'clockwork', waves: 25, hp: 2.48, speed: 1.33, lives: 3,
  clear: 520, finalBosses: 4, scrollsPerBoss: 1,
  path: [[20, 60], [180, 60], [180, 180], [60, 180], [60, 300], [220, 300], [220, 380], [340, 380]],
}, {
  label: 'Overgrown', paint: ['#a21caf', '#f9a8d4', '#3b214e'], ground: ['#425b3d', '#1f2824'],
  spot: 'rgba(217,249,157,.20)', paving: '#736058', drift: -12,
  landmarks: [[82, 146, .82], [282, 157, 1.23], [146, 254, .9], [295, 322, .95]],
  bossArt(g) {
    shape(g, oval(0, -18, 23, 8), '#ec4899');
    for (const [x, y] of [[-11, -20], [0, -23], [10, -18]]) shape(g, circ(x, y, 2.5), '#fce7f3', false);
  },
  landmark(g) {
    for (const [x, y, s] of [[-18, 3, .55], [8, 0, 1], [24, 4, .38]]) {
      sceneOval(g, '#c4b5a5', x, y - 10 * s, 6 * s, 14 * s);
      sceneOval(g, '#5b216a', x, y - 26 * s, 21 * s, 12 * s);
      sceneOval(g, '#d94680', x, y - 31 * s, 16 * s, 10 * s);
      sceneOval(g, '#fce7f3', x - 7 * s, y - 34 * s, 3 * s, 2 * s);
      sceneOval(g, '#fce7f3', x + 5 * s, y - 29 * s, 4 * s, 2 * s);
    }
  },
}, ['Sporeling', 'Cap Hopper', 'Rootback', 'Mycelium Queen'], {
  slime: { split: { kind: 'slime', n: 2, hp: .30 } }, tank: { regen: .015 },
  boss: { hp: 20, regen: .012, summon: { kind: 'slime', n: 2, every: 7, hp: .50 } },
});

addLateStage({
  id: 'mooncrypt', name: 'Moonlit Necropolis', needs: 'sporewood', waves: 30, hp: 2.65, speed: 1.36, lives: 3,
  clear: 680, finalBosses: 4, scrollsPerBoss: 2,
  path: [[20, 380], [140, 380], [140, 260], [300, 260], [300, 140], [100, 140], [100, 60], [220, 60]],
}, {
  label: 'Haunted', paint: ['#6d28d9', '#c4b5fd', '#27243d'], ground: ['#4c405f', '#151628'],
  spot: 'rgba(221,214,254,.17)', paving: '#635d7e', drift: -8,
  landmarks: [[63, 285, .95], [192, 216, 1.1], [240, 363, 1.15], [306, 94, .75]],
  bossArt(g) {
    shape(g, g => {
      g.moveTo(5, -27); g.quadraticCurveTo(-17, -29, -14, -15);
      g.quadraticCurveTo(-11, -5, 5, -12); g.quadraticCurveTo(-8, -16, 5, -27);
    }, '#ede9fe');
  },
  landmark(g) {
    g.fillStyle = '#736b8f'; g.fillRect(-21, -32, 42, 35);
    sceneShape(g, '#352e4f', [[-27, -30], [0, -51], [27, -30]]);
    sceneOval(g, '#ddd6fe', 0, -38, 6, 6);
    sceneOval(g, '#352e4f', 3, -40, 5, 5);
    sceneOval(g, '#29213d', 0, -10, 8, 13);
    g.fillRect(-8, -10, 16, 13);
    for (const x of [-29, 27]) {
      g.fillStyle = '#9c94b1'; g.fillRect(x - 3, -9, 7, 13);
      sceneOval(g, '#9c94b1', x, -9, 3.5, 4);
    }
  },
}, ['Grave Wisp', 'Moon Shade', 'Crypt Sentinel', 'Crescent Wraith'], {
  runner: { dodge: .22 }, tank: { noSlow: true },
  boss: { hp: 20, freezeAura: { every: 6, r: 85, t: 1.7 }, dodge: .10 },
});

addLateStage({
  id: 'skyhold', name: 'Stormglass Citadel', needs: 'mooncrypt', waves: 30, hp: 2.95, speed: 1.42, lives: 3,
  clear: 850, finalBosses: 5, scrollsPerBoss: 2,
  path: [[20, 220], [100, 220], [100, 100], [300, 100], [300, 300], [180, 300], [180, 380], [340, 380]],
}, {
  label: 'Ascendant', paint: ['#1d4ed8', '#e0f2fe', '#293b68'], ground: ['#83b5d9', '#344671'],
  spot: 'rgba(239,246,255,.30)', paving: '#8fa7cf', drift: 13,
  landmarks: [[52, 157, .72], [199, 74, .74], [198, 239, 1.2], [83, 371, 1.15]],
  bossArt(g) {
    for (const s of [-1, 1]) shape(g, poly([s * 10, -8], [s * 24, -20], [s * 19, -5], [s * 13, 5]), '#bfdbfe');
    shape(g, poly([-2, -27], [9, -27], [3, -20], [8, -20], [-5, -11], [-1, -19], [-7, -19]), '#fef08a');
  },
  landmark(g) {
    for (const [x, y] of [[-20, 1], [14, 2], [27, 5]]) sceneOval(g, '#dbeafe', x, y, 18, 6);
    for (const [x, h] of [[-20, 28], [0, 46], [20, 32]]) {
      g.fillStyle = '#a5b7df'; g.fillRect(x - 7, -h, 14, h);
      sceneShape(g, '#334f91', [[x - 10, -h], [x, -h - 12], [x + 10, -h]]);
      g.fillStyle = '#e0f2fe'; g.fillRect(x - 2, -h + 7, 4, 9);
    }
    sceneShape(g, '#fef08a', [[0, -52], [10, -51], [4, -46], [9, -45], [-1, -38], [2, -45], [-3, -46]]);
  },
}, ['Cloud Spark', 'Gale Diver', 'Stormplate', 'Tempest Sovereign'], {
  runner: { dash: { every: 3.5, k: 1.55 } }, tank: { armor: .28, noSlow: true },
  boss: { hp: 22, armor: .12, enrage: { below: .45, speed: 1.65 }, noSlow: true },
});
