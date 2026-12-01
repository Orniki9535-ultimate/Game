// Stage carousel on the home screen: swipe (native scroll-snap) or use the arrows; Play starts the one in view.
let cur = 0;
try { cur = Math.max(0, MAPS.findIndex(m => m.id === localStorage.getItem('critMap'))) } catch (e) {}
const stageDifficulties = new Map();
const difficultyOf = m => hasStageMultipliers(m) ? stageDifficulties.get(m.id) ?? 1 : 1;
const playStage = m => { setMap(m, difficultyOf(m)); show('game'); };
for (const id of ['homeDifficulty', 'infoDifficulty']) {
  $(id).replaceChildren(...STAGE_DIFFICULTIES.map(n => new Option(n === 1 ? '×1 Normal' : `×${n}`, n)));
}
function showDifficulty(id, m) {
  const select = $(id);
  select.parentElement.hidden = !hasStageMultipliers(m) || !unlocked(m);
  select.value = difficultyOf(m);
}
$('homeDifficulty').onchange = () => {
  stageDifficulties.set(MAPS[cur].id, Number($('homeDifficulty').value));
  showStage();
};
function renderStages() {
  $('stages').replaceChildren(...MAPS.map(m => {
    const el = document.createElement('div'), lock = !unlocked(m);
    el.className = 'stage' + (lock ? ' locked' : '');
    el.innerHTML = `<div class="scard" style="--mc:${m.color}"><div class="shot"><img src="${m.thumb ||= m.bg.toDataURL()}" alt="">${lock ? '<span class="lock">🔒</span>' : ''}<button class="info" aria-label="Enemies in ${m.name}">?</button><button class="info gift" aria-label="Rewards in ${m.name}">🎁</button></div>
      <b class="ribbon">${m.name} <span class="tag" style="background:${m.color}">${m.label}</span></b>
      <small>${lock ? 'Clear ' + MAPS.find(n => n.id === m.needs).name + ' to unlock'
        : m.waves ? `${m.waves} waves · ${m.lives} lives · clear +${m.clear * (save.stars[m.id] ? 1 : 2)} gems at ×1` : `Never ends · best wave ${best}`}</small>
      ${!lock && m.difficultyAfterClear && !hasStageMultipliers(m) ? '<small>Clear once to unlock ×2–×5</small>' : ''}
      <span class="srow">${m.waves ? starRow(save.stars[m.id] || 0) : '♾️'}</span></div>`;
    el.querySelector('.info').onclick = () => showInfo(m, 'enemies');
    el.querySelector('.gift').onclick = () => showInfo(m, 'rewards');
    return el;
  }));
  $('dots').innerHTML = MAPS.map(() => '<i></i>').join('');
  goStage(cur);
}
// Stage info page ("?" opens Enemies, "🎁" opens Rewards): built from the same data the game and endRun() use.
const ROLES = { slime: 'Normal', runner: 'Fast', tank: 'Tank', boss: 'Boss' };
const ROLE_C = { slime: '#22c55e', runner: '#0ea5e9', tank: '#64748b', boss: '#dc2626' };
const AIC = {                                                 // ability chip icons (24x24, drawn in currentColor)
  split: '<circle cx="8" cy="12" r="5"/><circle cx="17" cy="12" r="4"/>',
  summon: '<circle cx="12" cy="12" r="9" fill="none" stroke="currentColor" stroke-width="2.5"/><path d="M11 7h2v4h4v2h-4v4h-2v-4H7v-2h4z"/>',
  dash: '<path d="M4 5l7 7-7 7V5zm8 0l7 7-7 7V5z"/>',
  regen: '<path d="M9 3h6v6h6v6h-6v6H9v-6H3V9h6z"/>',
  dodge: '<path d="M3 17c4 0 4-10 9-10s5 10 9 10" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round"/>',
  armor: '<path d="M12 2l8 3v7c0 5-4 8-8 10-4-2-8-5-8-10V5z"/>',
  enrage: '<path d="M12 2c1 4 6 6 6 12a6 6 0 0 1-12 0c0-3 2-5 3-6 0 3 1 4 2 4 0-4-1-7 1-10z"/>',
  freeze: '<path d="M11 2h2v20h-2zM2 11h20v2H2zM4.9 6.3l1.4-1.4 12.8 12.8-1.4 1.4zM17.7 4.9l1.4 1.4L6.3 19.1l-1.4-1.4z"/>',
  noSlow: '<circle cx="12" cy="12" r="9" fill="none" stroke="currentColor" stroke-width="2.5"/><path d="M5.6 4.2l14.2 14.2-1.4 1.4L4.2 5.6z"/>',
  blink: '<path d="M2 6h3v3H2zm5 0h3v3H7zm5 0h3v3h-3zm4-4 6 5.5-6 5.5V9h-2V6h2z"/>',
  shield: '<path d="M12 2l8 3v7c0 5-4 8-8 10-4-2-8-5-8-10V5z"/><path d="M9 11l2 2 4-5" fill="none" stroke="#fff" stroke-width="1.5"/>',
};
function abilities(E, m) {                                    // [icon, short label, full sentence]
  const pc = v => Math.round(v * 100) + '%', nm = k => m.enemies[k].name, s = [];
  if (E.split) s.push(['split', `Splits ×${E.split.n}`, `Splits into ${E.split.n} small ${nm(E.split.kind)}s when defeated`]);
  if (E.summon) s.push(['summon', `Summons ×${E.summon.n}`, `Summons ${E.summon.n} small ${nm(E.summon.kind)}s every ${E.summon.every}s`]);
  if (E.dash) s.push(['dash', 'Dash', `Dashes at ×${E.dash.k} speed every ${E.dash.every}s`]);
  if (E.regen) s.push(['regen', `Regen ${pc(E.regen)}`, `Regenerates ${pc(E.regen)} HP per second`]);
  if (E.dodge) s.push(['dodge', `Dodge ${pc(E.dodge)}`, `Dodges ${pc(E.dodge)} of shots`]);
  if (E.armor) s.push(['armor', `Armor ${pc(E.armor)}`, `Armor: takes ${pc(E.armor)} less damage`]);
  if (E.enrage) s.push(['enrage', 'Enrage', `Below ${pc(E.enrage.below)} HP it enrages: ×${E.enrage.speed} speed`]);
  if (E.freeze) s.push(['freeze', 'Freeze', `Freezes nearby critters for ${E.freeze.t}s when defeated`]);
  if (E.freezeAura) s.push(['freeze', 'Freeze aura', `Freezes nearby critters for ${E.freezeAura.t}s every ${E.freezeAura.every}s`]);
  if (E.noSlow) s.push(['noSlow', 'No slow', `Can't be slowed`]);
  if (E.blink) s.push(['blink', 'Blink', `Warps ${E.blink.distance} ahead every ${E.blink.every}s while far from the goal`]);
  if (E.shield) s.push(['shield', `${E.shield}-hit shield`, `Blocks the first ${E.shield} direct hits. Poison can still deal damage.`]);
  return s;
}
let infoMap, infoView = 'enemies';
$('infoDifficulty').onchange = () => {
  stageDifficulties.set(infoMap.id, Number($('infoDifficulty').value));
  showDifficulty('homeDifficulty', MAPS[cur]);
  showInfo(infoMap, infoView);
};
for (const b of $('infoSeg').children) b.onclick = () => showInfo(infoMap, b.dataset.v);
function showInfo(m, view) {
  infoMap = m; infoView = view;
  const difficulty = difficultyOf(m);
  showDifficulty('infoDifficulty', m);
  for (const b of $('infoSeg').children) b.classList.toggle('on', b.dataset.v === view);
  $('enemyTitle').textContent = m.name;
  $('stageHead').style.setProperty('--mc', m.color);
  $('stageHead').innerHTML = `<img src="${m.thumb ||= m.bg.toDataURL()}" alt=""><div><b>${m.name}</b><span class="tag" style="background:${m.color}">${m.label}</span>
    <small>${m.waves ? `${m.waves} waves · ${m.lives} lives` : 'Never ends · best wave ' + best}</small><span class="srow">${m.waves ? starRow(save.stars[m.id] || 0) : '♾️'}</span></div>`;
  const R = m.rotate, src = infinityStages();
  $('enemyNote').hidden = view !== 'enemies' || !(R || m.alternatePaths?.length);
  if (R) $('enemyNote').textContent = src.map((n, i) => `Waves ${i * R.every + 1}–${(i + 1) * R.every}: ${n.name}`).join(' · ') +
    ` · then it loops: each loop enemies get ×${R.hp} HP and +${R.speed * 100}% speed.`;
  else if (m.alternatePaths?.length) $('enemyNote').textContent = 'Enemies alternate between the two entrances. Both roads lead to the same gate.';
  if (view === 'enemies') {
    const list = Object.entries(m.enemies), maxHp = Math.max(...list.map(([, E]) => E.hp)), maxSp = Math.max(...list.map(([, E]) => E.speed));
    $('enemyList').replaceChildren(...list.map(([k, E]) => {
      const role = roleOf(k), ab = abilities(E, m), el = document.createElement('div');
      el.className = 'foe ' + role; el.style.setProperty('--fc', ROLE_C[role]);
      const bar = (n, v, max) => `<div class="sbar"><small>${n}</small><i><i style="width:${v / max * 100}%"></i></i><b>×${v}</b></div>`;
      el.innerHTML = `<span class="fimg"><img src="${m.spr[k][0].toDataURL()}" alt=""></span><div class="fbody">
        <b>${E.name} <span class="tag" style="background:var(--fc)">${ROLES[role]}</span></b>
        ${k.includes('.') ? `<small>From ${mapById(k.split('.')[0]).name}</small>` : ''}
        ${bar('HP', E.hp * difficulty, maxHp * difficulty)}${bar('Speed', E.speed, maxSp)}
        <div class="chips"><span class="chip leak">${RIC.heart}−${E.leak}</span><span class="chip gold"><i class="coin"></i>+${E.gold}</span>
          ${ab.map(([ic, short, full]) => `<button type="button" class="chip ab" data-full="${full}"><svg viewBox="0 0 24 24" fill="currentColor">${AIC[ic]}</svg>${short}</button>`).join('')}</div>
        <small class="adesc">${ab.length ? 'Tap an ability for details' : 'No special ability'}</small></div>`;
      el.onclick = e => { const c = e.target.closest('.ab'); if (!c) return;
        el.querySelectorAll('.ab').forEach(x => x.classList.toggle('on', x === c)); el.querySelector('.adesc').textContent = c.dataset.full; };
      return el;
    }));
  } else {
    const got = save.stars[m.id] || 0, tile = (ic, v, what, extra = '') => `<div class="rtile">${ic}<b>${v}</b><small>${what}</small>${extra}</div>`;
    const gem = '<svg><use href="#gem"/></svg>';
    $('enemyList').innerHTML = `<div class="rtiles">${tile(gem, '+' + GEMS_PER_WAVE * difficulty, 'per wave')}${tile(RIC.crown, '+' + GEMS_PER_BOSS * difficulty, 'per boss')}` +
      (m.waves ? tile(RIC.trophy, '+' + m.clear * (got ? 1 : 2) * difficulty, 'clear bonus', got ? '' : '<i class="first">FIRST CLEAR ×2</i>') : '') +
      (m.waves && got < 3 ? tile(RIC.scroll, '+1', 'first 3-star clear') : '') +
      (!m.waves && m.scrollsPerBoss ? tile(RIC.scroll, '+' + m.scrollsPerBoss, 'scroll per boss') : '') + '</div>' +
      (m.waves ? `<div class="starRules">${[[1, 'Clear the stage'], [2, 'Half or more lives left'], [3, 'No lives lost']].map(([n, t]) =>
        `<div class="${got >= n ? 'got' : ''}"><span class="srow">${starRow(n)}</span>${t}</div>`).join('')}</div>`
        : `<p>Endless: earn gems for every wave and boss. Best wave so far: <b>${best}</b>.</p>`);
  }
  const lock = !unlocked(m), short = save.team.length !== TEAM_SIZE;
  $('enemyPlay').disabled = lock || short; $('enemyPlay').textContent = 'Play ' + m.name;
  $('playWhy').textContent = lock ? `Clear ${mapById(m.needs).name} to unlock` : short ? `Team needs ${TEAM_SIZE} critters`
    : m.difficultyAfterClear && !hasStageMultipliers(m) ? 'Clear once to unlock ×2–×5' : '';
  $('enemyPlay').onclick = () => playStage(m);
  tab('enemyPanel');
}
function goStage(i, smooth) {
  cur = Math.max(0, Math.min(MAPS.length - 1, i)); const s = $('stages');
  s.scrollTo({ left: cur * s.clientWidth, behavior: smooth ? 'smooth' : 'instant' });
  showStage();
}
function showStage() {
  [...$('dots').children].forEach((d, k) => d.classList.toggle('on', k === cur));
  $('prevMap').disabled = cur === 0; $('nextMap').disabled = cur === MAPS.length - 1;
  try { localStorage.setItem('critMap', MAPS[cur].id) } catch (e) {}
  showDifficulty('homeDifficulty', MAPS[cur]);
  updatePlay();
}
const updatePlay = () => $('play').disabled = save.team.length !== TEAM_SIZE || !unlocked(MAPS[cur]);
$('stages').addEventListener('scroll', () => {
  const s = $('stages'), i = Math.round(s.scrollLeft / s.clientWidth);
  if (s.clientWidth && i !== cur) { cur = i; showStage(); }
});
$('prevMap').onclick = () => goStage(cur - 1, true);
$('nextMap').onclick = () => goStage(cur + 1, true);
