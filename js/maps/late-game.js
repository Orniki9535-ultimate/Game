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

function sceneLine(g, color, width, points) {
  g.strokeStyle = color;
  g.lineWidth = width;
  g.lineCap = 'round';
  g.lineJoin = 'round';
  g.beginPath();
  g.moveTo(...points[0]);
  for (const point of points.slice(1)) g.lineTo(...point);
  g.stroke();
}

function lateScenery(g, rnd, theme) {
  theme.terrain(g, rnd);
  for (const [x, y, scale, draw = theme.landmark] of theme.scenery) {
    g.save();
    g.translate(x, y);
    g.scale(scale, scale);
    draw(g);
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
    drawLife: theme.drawLife,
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
  clear: 330, finalBosses: 3,
  path: [[20, 100], [260, 100], [260, 220], [100, 220], [100, 380], [340, 380]],
}, {
  label: 'Abyssal', paint: ['#0e7490', '#a5f3fc', '#164e63'], ground: ['#205f72', '#0b263b'],
  spot: 'rgba(165,243,252,.2)', paving: '#4e9ea3', drift: -20,
  terrain(g, rnd) {
    for (let i = 0; i < 24; i++) {
      const x = rnd() * W, y = rnd() * H, length = 12 + rnd() * 24;
      sceneLine(g, 'rgba(165,243,252,.18)', 1.4, [[x, y], [x + length * .4, y - 3], [x + length, y]]);
    }
  },
  scenery: [[234, 330, 1.3, sunkenTemple], [145, 155, .85, coralReef], [178, 63, .95, shipwreck], [48, 305, .75, fallenColumns]],
  drawLife: drawReefFish,
  bossArt(g) {
    for (const s of [-1, 1]) shape(g, poly([s * 8, -10], [s * 23, -24], [s * 20, -8], [s * 15, 1]), '#5eead4');
    shape(g, poly([-5, -14], [0, -27], [5, -14]), '#a5f3fc');
  },
}, ['Reef Slime', 'Riptide Ray', 'Coral Guard', 'Tidebound Leviathan'], {
  runner: { dash: { every: 4, k: 1.45 } }, tank: { armor: .25 },
  boss: { hp: 18, summon: { kind: 'runner', n: 2, every: 6, hp: .45 } },
});

function sunkenTemple(g) {
  sceneOval(g, '#123c4f', 0, 7, 39, 9);
  for (const x of [-22, 0, 22]) {
    g.fillStyle = '#83c5bc'; g.fillRect(x - 4, -32, 8, 33);
    g.fillStyle = '#387b7f'; g.fillRect(x, -32, 4, 33);
  }
  sceneShape(g, '#b4ddd0', [[-34, -31], [0, -54], [34, -31]]);
  sceneOval(g, '#0e7490', 0, -37, 5, 5);
  sceneShape(g, '#f5a3a8', [[25, 7], [22, -10], [27, -6], [31, -17], [35, -12], [31, 8]]);
  sceneOval(g, '#a5f3fc', -30, -18, 2, 3);
}

function coralReef(g) {
  sceneOval(g, '#193b55', 0, 4, 27, 7);
  sceneLine(g, '#fb7185', 5, [[-5, 4], [-7, -15], [-17, -24], [-18, -33]]);
  sceneLine(g, '#fda4af', 4, [[-7, -14], [-2, -23], [-2, -36]]);
  sceneLine(g, '#5eead4', 5, [[11, 4], [14, -13], [24, -19], [28, -29]]);
  sceneLine(g, '#2dd4bf', 4, [[14, -13], [9, -26], [14, -34]]);
}

function shipwreck(g) {
  sceneShape(g, '#704f49', [[-33, -14], [-13, -9], [-7, -13], [2, -6], [31, -18], [19, 3], [-22, 3]]);
  sceneLine(g, '#b98762', 3, [[-24, -6], [-12, -2], [13, -3], [25, -11]]);
  sceneLine(g, '#a57c66', 4, [[3, -5], [-2, -34], [-10, -42]]);
  sceneShape(g, '#679a9e', [[-3, -31], [19, -22], [7, -20], [12, -16], [0, -19]]);
}

function fallenColumns(g) {
  sceneOval(g, '#17394a', 0, 2, 23, 8);
  sceneShape(g, '#6eaeaa', [[-18, -3], [8, -18], [17, -9], [-9, 7]]);
  sceneLine(g, '#b8ded1', 2, [[-16, -3], [8, -17]]);
  sceneShape(g, '#407a7e', [[-9, -10], [-4, -12], [-1, -9], [3, -13], [7, -6], [1, -1]]);
}

addLateStage({
  id: 'clockwork', element: 'fire', name: 'Clockwork Foundry', needs: 'sunken', waves: 25, hp: 2.25, speed: 1.29, lives: 3,
  clear: 420, finalBosses: 3,
  path: [[20, 340], [260, 340], [260, 260], [180, 260], [180, 100], [340, 100]],
}, {
  label: 'Industrial', paint: ['#b45309', '#fde68a', '#422e23'], ground: ['#746052', '#292728'],
  spot: 'rgba(253,230,138,.19)', paving: '#9e7653', drift: -26,
  terrain(g) {
    for (let y = 15; y < H; y += 22) {
      sceneLine(g, 'rgba(35,26,25,.24)', 1.4, [[0, y], [W, y]]);
      for (let x = (y % 4) * 10; x < W; x += 40) sceneLine(g, 'rgba(35,26,25,.22)', 1, [[x, y], [x, y + 22]]);
    }
  },
  scenery: [[67, 185, 1.2, foundry], [276, 211, 1, smeltingVat], [115, 310, .8, coalCart], [100, 85, .9, pipeRack]],
  drawLife: drawFoundryWorkers,
  bossArt(g) {
    for (const x of [-16, 16]) {
      shape(g, g => g.rect(x - 5, -23, 10, 24), '#a16207');
      shape(g, g => g.rect(x - 7, -25, 14, 6), '#fbbf24');
    }
  },
}, ['Soot Drone', 'Turbine Scout', 'Boiler Guard', 'Iron Gear Colossus'], {
  runner: { noSlow: true }, tank: { armor: .35 },
  boss: { hp: 19, armor: .16, enrage: { below: .35, speed: 1.45 } },
});

function foundry(g) {
  g.fillStyle = '#382d26'; g.fillRect(-29, -29, 58, 32); g.fillRect(13, -54, 10, 36);
  sceneShape(g, '#b45309', [[-31, -28], [-20, -45], [-8, -28], [3, -45], [15, -28], [29, -28]]);
  const teeth = Array.from({ length: 24 }, (_, i) => {
    const a = i * TAU / 24, r = i % 3 === 0 ? 13 : 10;
    return [-8 + Math.cos(a) * r, -10 + Math.sin(a) * r];
  });
  sceneShape(g, '#f59e0b', teeth);
  sceneOval(g, '#382d26', -8, -10, 5, 5);
  g.fillStyle = '#fde68a'; g.fillRect(12, -16, 10, 5);
}

function smeltingVat(g) {
  sceneShape(g, '#413330', [[-27, -22], [27, -22], [17, 8], [-17, 8]]);
  sceneOval(g, '#783b25', 0, -22, 27, 11);
  sceneOval(g, '#fb923c', 0, -22, 21, 7);
  sceneLine(g, '#fde68a', 2, [[-13, -22], [-7, -25], [3, -21], [12, -24]]);
  sceneLine(g, '#eab676', 4, [[-20, -9], [0, -4], [20, -9]]);
}

function coalCart(g) {
  sceneLine(g, '#a78a75', 3, [[-29, 8], [31, 8]]);
  sceneShape(g, '#28252a', [[-23, -14], [-15, -25], [-3, -18], [8, -26], [23, -13]]);
  sceneShape(g, '#986446', [[-24, -15], [24, -15], [16, 1], [-16, 1]]);
  for (const x of [-13, 13]) sceneOval(g, '#342927', x, 4, 5, 5);
}

function pipeRack(g) {
  sceneLine(g, '#44312a', 11, [[-22, 3], [-22, -24], [15, -24], [15, -3], [26, -3]]);
  sceneLine(g, '#c98554', 6, [[-22, 3], [-22, -24], [15, -24], [15, -3], [26, -3]]);
  sceneOval(g, '#563a30', -2, -24, 10, 10);
  sceneOval(g, '#f4c181', -2, -24, 6, 6);
}

addLateStage({
  id: 'sporewood', name: 'Giant Sporewood', needs: 'clockwork', waves: 25, hp: 2.48, speed: 1.33, lives: 3,
  clear: 520, finalBosses: 4,
  path: [[20, 60], [180, 60], [180, 180], [60, 180], [60, 300], [220, 300], [220, 380], [340, 380]],
}, {
  label: 'Overgrown', paint: ['#a21caf', '#f9a8d4', '#3b214e'], ground: ['#425b3d', '#1f2824'],
  spot: 'rgba(217,249,157,.20)', paving: '#736058', drift: -12,
  terrain(g, rnd) {
    for (let i = 0; i < 42; i++) {
      const x = rnd() * W, y = rnd() * H, r = 4 + rnd() * 10;
      sceneOval(g, 'rgba(144,169,82,.22)', x, y, r, r * .42);
    }
  },
  scenery: [[282, 157, 1.45], [82, 146, .92, rootArch], [146, 254, .9, sporePool], [295, 322, .87, fernBed]],
  drawLife: drawForestCritters,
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
  id: 'mooncrypt', element: 'dark', name: 'Moonlit Necropolis', needs: 'sporewood', waves: 30, hp: 2.65, speed: 1.36, lives: 3,
  clear: 680, finalBosses: 4,
  path: [[20, 380], [140, 380], [140, 260], [300, 260], [300, 140], [100, 140], [100, 60], [220, 60]],
}, {
  label: 'Haunted', paint: ['#6d28d9', '#c4b5fd', '#27243d'], ground: ['#4c405f', '#151628'],
  spot: 'rgba(221,214,254,.17)', paving: '#635d7e', drift: -8,
  terrain(g, rnd) {
    for (let i = 0; i < 22; i++) {
      const x = rnd() * W, y = rnd() * H;
      sceneLine(g, 'rgba(26,21,39,.30)', 1.5, [[x, y], [x + 9, y - 5], [x + 13, y + 2], [x + 23, y + 6]]);
    }
  },
  scenery: [[240, 363, 1.27], [63, 285, 1, graveyard], [192, 216, 1.05, moonGate], [306, 94, .86, deadTree]],
  drawLife: drawEyesInFog,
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
  id: 'skyhold', element: 'thunder', name: 'Stormglass Citadel', needs: 'mooncrypt', waves: 30, hp: 2.95, speed: 1.42, lives: 3,
  clear: 850, finalBosses: 5,
  path: [[20, 220], [100, 220], [100, 100], [300, 100], [300, 300], [180, 300], [180, 380], [340, 380]],
}, {
  label: 'Ascendant', paint: ['#1d4ed8', '#e0f2fe', '#293b68'], ground: ['#83b5d9', '#344671'],
  spot: 'rgba(239,246,255,.30)', paving: '#8fa7cf', drift: 13,
  terrain(g, rnd) {
    for (let i = 0; i < 16; i++) {
      const x = rnd() * W, y = rnd() * H, size = 12 + rnd() * 20;
      sceneOval(g, 'rgba(219,234,254,.24)', x, y, size, size * .23);
      sceneOval(g, 'rgba(219,234,254,.17)', x + size * .35, y - 4, size * .58, size * .23);
    }
  },
  scenery: [[198, 239, 1.34], [53, 157, .83, floatingShards], [202, 66, .88, skyDock], [83, 371, 1.07, lightningTower]],
  drawLife: drawSkyBirds,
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

function rootArch(g) {
  sceneLine(g, '#372b2c', 12, [[-25, 5], [-20, -20], [-9, -36], [6, -40], [20, -25], [25, 4]]);
  sceneLine(g, '#798547', 5, [[-22, -11], [-16, -27], [-7, -36], [7, -41], [19, -31]]);
  sceneLine(g, '#74604c', 4, [[-19, -21], [-29, -30], [-32, -43]]);
  sceneLine(g, '#74604c', 4, [[19, -24], [30, -33], [31, -43]]);
}

function sporePool(g) {
  sceneOval(g, '#2b3035', 0, -3, 32, 14);
  sceneOval(g, '#837051', 0, -4, 27, 11);
  sceneOval(g, '#a3c663', 0, -6, 22, 8);
  sceneOval(g, '#d9f99d', -6, -8, 10, 2);
  for (const [x, y] of [[-22, -17], [15, -23], [25, -12]]) sceneOval(g, '#e9f8aa', x, y, 2.5, 2.5);
}

function fernBed(g) {
  sceneOval(g, '#273c32', 0, 3, 27, 9);
  for (const [x, y] of [[-27, -18], [-14, -31], [0, -36], [14, -27], [27, -15]]) {
    sceneShape(g, '#759751', [[0, 4], [x * .65 - 4, y * .7], [x, y], [x * .65 + 4, y * .7]]);
    sceneLine(g, '#b4c87c', 1.4, [[0, 3], [x * .85, y * .85]]);
  }
}

function graveyard(g) {
  for (const [x, y, h] of [[-22, -5, 14], [0, 4, 20], [24, -10, 12], [13, -24, 10]]) {
    sceneOval(g, '#252439', x + 4, y + 3, 12, 4);
    g.fillStyle = '#817990'; g.fillRect(x - 5, y - h, 10, h);
    sceneOval(g, '#817990', x, y - h, 5, 5);
    sceneLine(g, '#b9aed1', 1.5, [[x - 2, y - h + 3], [x + 2, y - h + 3]]);
  }
}

function moonGate(g) {
  for (const x of [-20, 20]) {
    g.fillStyle = '#8e83a6'; g.fillRect(x - 5, -30, 10, 33);
    sceneShape(g, '#a89cba', [[x - 7, -30], [x, -41], [x + 7, -30]]);
  }
  sceneLine(g, '#332b48', 5, [[-19, -18], [-9, -32], [0, -36], [9, -32], [19, -18]]);
  for (const x of [-11, -4, 4, 11]) sceneLine(g, '#4e405e', 2, [[x, -26], [x, 0]]);
  sceneOval(g, '#ddd6fe', 0, -38, 5, 5);
}

function deadTree(g) {
  sceneLine(g, '#262132', 8, [[0, 5], [-4, -18], [2, -32], [-3, -48]]);
  sceneLine(g, '#302a3a', 5, [[-2, -19], [-18, -25], [-24, -39]]);
  sceneLine(g, '#302a3a', 4, [[0, -29], [15, -35], [22, -45]]);
  sceneLine(g, '#302a3a', 3, [[16, -35], [25, -33]]);
  sceneOval(g, '#bba6d6', -18, -11, 2.5, 3);
}

function floatingShards(g) {
  for (const [x, y, s] of [[-20, -10, .7], [2, -13, 1], [25, -22, .5]]) {
    sceneShape(g, '#4b6bb0', [[x - 8 * s, y], [x, y - 20 * s], [x + 9 * s, y], [x, y + 14 * s]]);
    sceneShape(g, '#c0e7fa', [[x, y - 20 * s], [x + 9 * s, y], [x, y + 14 * s]]);
  }
}

function skyDock(g) {
  sceneOval(g, '#b3d4ec', 5, 4, 32, 9);
  sceneShape(g, '#ad825e', [[-30, -7], [-12, -16], [24, -16], [36, -7], [23, 1], [-21, 1]]);
  for (const x of [-19, -5, 9, 23]) sceneLine(g, '#765d52', 2, [[x, -11], [x + 4, -3]]);
  sceneLine(g, '#e8edff', 3, [[-20, -9], [-20, -24], [23, -24], [23, -9]]);
  sceneShape(g, '#f8e29c', [[10, -25], [10, -43], [30, -36], [10, -31]]);
}

function lightningTower(g) {
  sceneOval(g, '#c3dcf7', 0, 5, 23, 7);
  sceneShape(g, '#8ba1c4', [[-13, 2], [-7, -36], [7, -36], [13, 2]]);
  sceneLine(g, '#e0f2fe', 2, [[-9, -8], [7, -11]]);
  sceneOval(g, '#395488', 0, -37, 13, 5);
  sceneOval(g, '#fef08a', 0, -44, 7, 7);
  sceneLine(g, '#fef9c3', 2.5, [[2, -48], [12, -60], [15, -58], [25, -66]]);
  sceneLine(g, '#fef9c3', 2.5, [[-3, -48], [-10, -55], [-19, -55]]);
}

function drawReefFish(g, t) {
  for (const [i, color] of ['#fde68a', '#a5f3fc', '#fda4af', '#67e8f9'].entries()) {
    const phase = t * .55 - i * .23;
    const facing = Math.cos(phase) >= 0 ? 1 : -1;
    const x = 202 + Math.sin(phase) * 48;
    const y = 270 + i % 2 * 10 + Math.sin(t * 2 + i) * 3;
    const tail = x - 9 * facing;
    sceneShape(g, color, [[x - 3 * facing, y], [tail, y - 3], [tail + Math.sin(t * 12 + i) * 2, y + 3]]);
    sceneOval(g, color, x, y, 5, 2.7);
    sceneOval(g, '#164e63', x + 2.5 * facing, y - .5, .8, .8);
  }
}

function drawFoundryWorkers(g, t) {
  for (const [start, y, stride, coat] of [[88, 203, 34, '#d97706'], [253, 235, 20, '#a8a29e']]) {
    const phase = t * .58 + start;
    const x = start + Math.sin(phase) * stride;
    const facing = Math.cos(phase) >= 0 ? 1 : -1;
    const step = Math.sin(t * 9 + start) * 2.6;
    sceneOval(g, 'rgba(26,22,21,.4)', x, y + 1, 7, 2);
    sceneLine(g, '#242329', 2, [[x - step, y], [x, y - 5], [x + step, y]]);
    sceneLine(g, coat, 5, [[x, y - 5], [x, y - 11]]);
    sceneLine(g, '#5b3f34', 2, [[x, y - 9], [x + facing * 4, y - 6]]);
    sceneOval(g, '#e8b885', x, y - 13, 2.5, 2.6);
    sceneOval(g, '#fde047', x, y - 15, 3.8, 1.5);
  }
}

function drawForestCritters(g, t) {
  for (const [anchor, y, phase, color] of [[258, 214, 0, '#e879a6'], [117, 267, 2, '#fbbf74'], [293, 300, 4, '#a3e635']]) {
    const x = anchor + Math.sin(t * .7 + phase) * 13;
    const bob = Math.sin(t * 3 + phase) * 4;
    const wing = 1.2 + Math.abs(Math.sin(t * 12 + phase)) * 4;
    sceneOval(g, color, x - wing, y + bob - 2, wing, 2.7);
    sceneOval(g, color, x + wing, y + bob - 2, wing, 2.7);
    sceneOval(g, '#36263a', x, y + bob, 1.1, 3.5);
  }
  const x = 65 + Math.sin(t * .52) * 22;
  const step = Math.sin(t * 13) * 2;
  for (const offset of [-3, 0, 3]) sceneLine(g, '#29241e', 1.1, [[x + offset - step, 351], [x + offset, 347], [x + offset + step, 343]]);
  sceneOval(g, '#e56a55', x, 347, 5, 3.4);
  sceneLine(g, '#4a2931', 1, [[x - 3, 347], [x + 3, 347]]);
}

function drawEyesInFog(g, t) {
  for (const [x, y, phase] of [[70, 221, 1], [234, 189, 3.8], [261, 318, 6]]) {
    const drift = Math.sin(t * .55 + phase) * 9;
    sceneOval(g, 'rgba(27,22,43,.32)', x + drift, y, 24, 9);
    sceneOval(g, 'rgba(164,141,195,.14)', x - drift, y + 5, 26, 6);
    const open = Math.max(0, Math.cos(t * .83 + phase));
    if (open < .15) continue;
    g.globalAlpha = open * .85;
    for (const side of [-1, 1]) {
      const eye = x + side * 4 + drift * .3;
      sceneOval(g, '#d8b4fe', eye, y - 2, 2.4, 1.5 * open);
      sceneOval(g, '#fff1ff', eye, y - 2, .9, .8 * open);
    }
    g.globalAlpha = 1;
  }
}

function drawSkyBirds(g, t) {
  for (const [i, wingColor] of ['#f8fafc', '#e0f2fe', '#bfdbfe', '#e0f2fe'].entries()) {
    const x = ((t * 22 + 115 - i * 20) % (W + 48)) - 24;
    const y = 174 + i * 7 + Math.sin(t * 1.1 + i) * 5;
    const flap = Math.sin(t * 6 - i * .9) * 6;
    sceneLine(g, '#5673a4', 3.1, [[x - 8, y - flap], [x, y + 1], [x + 7, y - flap * .65]]);
    sceneLine(g, wingColor, 1.7, [[x - 8, y - flap], [x, y + 1], [x + 7, y - flap * .65]]);
  }
}
