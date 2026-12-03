// Reinforcements slot into existing waves without replacing a map's signature enemies.
const oldStageReinforcements = [
  ['desert', 'runner', 'Mirage Scout', '#f9a8d4', { dodge: 0, blink: { every: 5, distance: 40 } }],
  ['volcano', 'tank', 'Cinder Bulwark', '#a85571', { armor: .2, shield: 2 }],
  ['snow', 'runner', 'Whiteout Phantom', '#818cf8', { freeze: null, blink: { every: 4.8, distance: 44 } }],
  ['sunken', 'runner', 'Undertow Ray', '#8ee7e6', { dash: null, blink: { every: 5.5, distance: 32 } }],
  ['sunken', 'tank', 'Pearl Sentinel', '#528da3', { armor: .15, shield: 3 }],
  ['clockwork', 'runner', 'Phase-step Drone', '#f0b45c', { noSlow: false, blink: { every: 5.2, distance: 36 } }],
  ['clockwork', 'tank', 'Aegis Drone', '#5a656f', { armor: .2, shield: 4 }],
  ['sporewood', 'runner', 'Spore Flicker', '#db78ae', { blink: { every: 5, distance: 38 } }],
  ['sporewood', 'tank', 'Barkshield Rootback', '#836c94', { regen: 0, shield: 3 }],
  ['mooncrypt', 'runner', 'Veil Jumper', '#8b5cf6', { dodge: 0, blink: { every: 4.2, distance: 48 } }],
  ['mooncrypt', 'tank', 'Graveward Sentinel', '#6f72ac', { noSlow: false, shield: 4 }],
  ['skyhold', 'runner', 'Cloudskip Diver', '#91ceff', { dash: null, blink: { every: 4.6, distance: 42 } }],
  ['skyhold', 'tank', 'Stormward Knight', '#6c85c1', { armor: .16, noSlow: false, shield: 5 }],
];

for (const [id, role, name, body, abilities] of oldStageReinforcements) {
  const stage = mapById(id), key = 'reinforced-' + role;
  stage.variants = { ...stage.variants, [role]: key };
  stage.enemies[key] = {
    ...stage.enemies[role], ...abilities, name, body,
    deco(g) {
      if (abilities.shield) shape(g, poly([-8, -14], [8, -14], [6, -7], [0, -3], [-6, -7]), '#a5f3fc');
      else for (const x of [-7, 0, 7]) shape(g, poly([x - 3, -12], [x + 4, -15], [x + 1, -9]), '#f5d0fe');
    },
  };
}

MAPS.push({
  id: 'moon-sanctuary', element: 'light', name: 'Moonveil Sanctuary', label: 'Dual Routes', color: '#a855f7', needs: 'skyhold',
  waves: 30, hp: 3.2, speed: 1.43, lives: 3, goldK: 1, clear: 1000, finalBosses: 4, difficultyAfterClear: true,
  path: [[20, 20], [20, 140], [100, 140], [100, 300], [60, 300], [60, 380], [180, 380]],
  alternatePaths: [[[340, 20], [340, 140], [260, 140], [260, 300], [300, 300], [300, 380], [180, 380]]],
  alternateRoadAccent: '#c4b5fd',
  ground: ['#403b62', '#171729'], spot: 'rgba(196,181,253,.18)', road: ['#27213c', '#655375', '#f9a8d4'],
  air: { color: '#fbcfe8', n: 18, vx: 10, vy: 8, r: 1.4 },
  decor(g, rnd) {
    for (let i = 0; i < 38; i++) sceneOval(g, 'rgba(196,181,253,.19)', rnd() * W, rnd() * H, 2.5, 1.2);
    // Moon gate, stone lanterns and flowering trees between the two roads.
    sceneOval(g, '#ddd6fe', 180, 100, 32, 32);
    sceneOval(g, '#403b62', 193, 89, 29, 29);
    g.fillStyle = '#a54865'; g.fillRect(146, 158, 8, 48); g.fillRect(206, 158, 8, 48);
    sceneShape(g, '#e58095', [[128, 146], [153, 151], [208, 151], [232, 146], [222, 160], [138, 160]]);
    sceneLine(g, '#ca607d', 5, [[139, 174], [221, 174]]);
    for (const [x, y] of [[72, 110], [288, 110], [154, 300], [206, 300]]) {
      sceneLine(g, '#635371', 4, [[x, y], [x, y - 20]]);
      sceneShape(g, '#9c8aad', [[x - 9, y - 20], [x, y - 29], [x + 9, y - 20]]);
      sceneOval(g, '#fde68a', x, y - 16, 4, 5);
    }
    for (const [x, y] of [[139, 268], [219, 258]]) {
      sceneLine(g, '#6b455c', 6, [[x, y], [x - 3, y - 24], [x + 9, y - 35]]);
      for (const [dx, dy] of [[-10, -23], [2, -31], [11, -38], [15, -22]]) sceneOval(g, '#bf688e', x + dx, y + dy, 11, 7);
    }
  },
  enemies: {
    slime: { name: 'Dusk Acolyte', hp: 1.15, speed: 1.05, gold: 4, size: 39, leak: 1, body: '#64609c',
      deco(g) { shape(g, poly([-15, -7], [0, -14], [15, -7], [0, -9]), '#e9d5ff'); } },
    runner: { name: 'Moonstep Shinobi', hp: .58, speed: 1.38, gold: 5, size: 33, leak: 1, body: '#a855f7', blink: { every: 4, distance: 48 },
      deco(g) { shape(g, poly([-13, -8], [-5, -13], [12, -12], [12, -6]), '#2f2350'); } },
    tank: { name: 'Wardmask Guardian', hp: 3.8, speed: .6, gold: 9, size: 52, leak: 2, body: '#455477', shield: 4,
      deco(g) { shape(g, poly([-12, -15], [12, -15], [10, -7], [0, -4], [-10, -7]), '#a5f3fc'); } },
    boss: { name: 'Veil Shogun', hp: 24, speed: .55, gold: 52, size: 70, leak: 5, body: '#69285b', shield: 5, blink: { every: 7, distance: 36 },
      back(g) { for (const s of [-1, 1]) shape(g, poly([s * 9, -11], [s * 24, -22], [s * 15, -7]), '#f9a8d4'); },
      deco(g) { shape(g, poly([-14, -10], [-10, -20], [10, -20], [14, -10], [0, -8]), '#fbbf24'); } },
  },
});
