// Endless enemies are keyed '<map>.<role>' (e.g. 'volcano.tank') and follow the Endless rotation. All Endless maps share them.
const ENDLESS_ENEMIES = Object.fromEntries(infinityStages().flatMap(m =>
  Object.entries(m.enemies).map(([k, E]) => {
    const q = a => a && { ...a, kind: m.id + '.' + a.kind };   // split/summon kids stay from the same stage
    return [m.id + '.' + k, { ...E, split: q(E.split), summon: q(E.summon) }];
  })));
for (const m of MAPS) if (m.rotate) m.enemies = ENDLESS_ENEMIES;
