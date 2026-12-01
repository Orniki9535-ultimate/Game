// Infinity: every other stage's enemies, keyed '<map>.<role>' (e.g. 'volcano.tank'). Waves still ask for a role
// ('slime', 'runner', 'tank', 'boss'); newWave() picks a random enemy of that role. Load this after all other maps.
mapById('infinity').enemies = Object.fromEntries(MAPS.filter(m => m.id !== 'infinity').flatMap(m =>
  Object.entries(m.enemies).map(([k, E]) => {
    const q = a => a && { ...a, kind: m.id + '.' + a.kind };   // split/summon kids stay from the same stage
    return [m.id + '.' + k, { ...E, split: q(E.split), summon: q(E.summon) }];
  })));
