// Stage carousel (Stages page): swipe (native scroll-snap) or use the arrows; Play starts the one in view. Endless has its own page.
const STAGES = MAPS.filter(m => m.waves);
let cur = 0;
try { cur = Math.max(0, STAGES.findIndex(m => m.id === localStorage.getItem('critMap'))) } catch (e) {}
const stageDifficulties = new Map();
const difficultyOf = m => hasStageMultipliers(m) ? stageDifficulties.get(m.id) ?? 1 : 1;
const playStage = m => { setMap(m, difficultyOf(m)); show('game'); };
// Difficulty picker: a row of ×1–×5 buttons, green to red. Picking redraws both pickers' pages.
const DIFF_C = ['#22c55e', '#84cc16', '#f59e0b', '#f97316', '#dc2626'];
const DIFF_PICKED = {
  homeDifficulty: () => showStage(),
  infoDifficulty: () => { showDifficulty('homeDifficulty', STAGES[cur]); showInfo(infoMap, infoView); },
};
function showDifficulty(id, m) {
  const box = $(id), d = difficultyOf(m);
  box.parentElement.hidden = !hasStageMultipliers(m) || !unlocked(m);
  box.replaceChildren(...STAGE_DIFFICULTIES.map((n, i) => {
    const b = document.createElement('button');
    b.type = 'button'; b.textContent = '×' + n; b.className = n === d ? 'on' : ''; b.setAttribute('aria-pressed', n === d);
    b.style.setProperty('--dc', DIFF_C[i]);
    b.onclick = () => { stageDifficulties.set(m.id, n); DIFF_PICKED[id](); };
    return b;
  }));
  box.nextElementSibling.textContent = d === 1 ? 'Normal' : `Enemy HP ×${d} · Gems ×${d}`;
}
// Swipe carousel (native scroll-snap) with arrows and dots, built into an empty box. Returns go(i, smooth);
// onChange(i) fires when the slide in view changes. Call go() again once a hidden box is shown, to scroll it into place.
function carousel(box, slides, start, onChange) {
  box.className = 'car';
  box.innerHTML = '<div class="carousel"><button class="nav" aria-label="Previous">‹</button><div class="track"></div><button class="nav" aria-label="Next">›</button></div><div class="dots"></div>';
  const [prev, track, next] = box.firstChild.children, dots = box.lastChild; let i = -1;
  track.replaceChildren(...slides); dots.innerHTML = slides.map(() => '<i></i>').join('');
  const set = k => {
    if (k === i) return; i = k;
    [...dots.children].forEach((d, j) => d.classList.toggle('on', j === i)); prev.disabled = !i; next.disabled = i === slides.length - 1; onChange(i);
  };
  const go = (k, smooth) => { k = Math.max(0, Math.min(slides.length - 1, k)); track.scrollTo({ left: k * track.clientWidth, behavior: smooth ? 'smooth' : 'instant' }); set(k); };
  track.onscroll = () => { if (track.clientWidth) set(Math.round(track.scrollLeft / track.clientWidth)); };
  prev.onclick = () => go(i - 1, true); next.onclick = () => go(i + 1, true);
  go(start); return go;
}
const thumb = m => m.thumb ||= m.bg.toDataURL();
// Stat tiles under a card's map: [value, label, class?] each.
const tiles = list => `<div class="tiles">${list.map(([v, l, c = '']) => `<div class="${c}"><b>${v}</b><small>${l}</small></div>`).join('')}</div>`;
let goStage = () => {};
function renderStages() {
  goStage = carousel($('stageCar'), STAGES.map(m => {
    const el = document.createElement('div'), lock = !unlocked(m);
    el.className = 'stage' + (lock ? ' locked' : '');
    el.innerHTML = `<div class="scard" style="--mc:${m.color}"><div class="shot"><img src="${thumb(m)}" alt="">${lock ? '<span class="lock">🔒</span>' : ''}<button class="info" aria-label="Enemies in ${m.name}">?</button><button class="info gift" aria-label="Rewards in ${m.name}">🎁</button></div>
      <b class="ribbon">${m.name} <span class="tag" style="background:${m.color}">${m.label}</span></b>
      ${lock ? `<small class="why">🔒 Clear ${mapById(m.needs).name} to unlock</small>`
        : tiles([['🌊 ' + m.waves, 'Waves'], ['❤️ ' + m.lives, 'Lives'], ['💎 +' + m.clear * (save.stars[m.id] ? 1 : 2), 'Clear']])}
      ${!lock && m.difficultyAfterClear && !hasStageMultipliers(m) ? '<small>Clear once to unlock ×2–×5</small>' : ''}
      <span class="srow">${starRow(save.stars[m.id] || 0)}</span></div>`;
    el.querySelector('.info').onclick = () => showInfo(m, 'enemies');
    el.querySelector('.gift').onclick = () => showInfo(m, 'rewards');
    return el;
  }), cur, i => { cur = i; showStage(); });
}
// Stage info page ("?" opens Enemies, "🎁" opens Rewards): built from the same data the game and endRun() use.
const ROLES = { slime: 'Normal', runner: 'Fast', tank: 'Tank', boss: 'Boss' };
const ROLE_C = { slime: '#22c55e', runner: '#0ea5e9', tank: '#64748b', boss: '#dc2626' };
const AIC = {                                                 // ability chip icons (24x24, drawn in currentColor)
  split: '<circle cx="8" cy="12" r="5"/><circle cx="17" cy="12" r="4"/>',
  summon: '<circle cx="12" cy="12" r="9" fill="none" stroke="currentColor" stroke-width="2.5"/><path d="M11 7h2v4h4v2h-4v4h-2v-4H7v-2h4z"/>',
  dash: '<path d="M4 5l7 7-7 7V5zm8 0l7 7-7 7V5z"/>',
  dodge: '<path d="M3 17c4 0 4-10 9-10s5 10 9 10" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round"/>',
  armor: '<path d="M12 2l8 3v7c0 5-4 8-8 10-4-2-8-5-8-10V5z"/>',
  noSlow: '<circle cx="12" cy="12" r="9" fill="none" stroke="currentColor" stroke-width="2.5"/><path d="M5.6 4.2l14.2 14.2-1.4 1.4L4.2 5.6z"/>',
  blink: '<path d="M2 6h3v3H2zm5 0h3v3H7zm5 0h3v3h-3zm4-4 6 5.5-6 5.5V9h-2V6h2z"/>',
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
  if (E.freeze) s.push(['freeze', 'Freeze', `Applies Frozen to nearby critters for ${E.freeze.t}s on defeat, stopping attacks and skills`]);
  if (E.freezeAura) s.push(['freeze', 'Freeze aura', `Applies Frozen to nearby critters for ${E.freezeAura.t}s every ${E.freezeAura.every}s, stopping attacks and skills`]);
  if (E.noSlow) s.push(['noSlow', 'No slow', `Can't be slowed`]);
  if (E.blink) s.push(['blink', 'Blink', `Warps ${E.blink.distance} ahead every ${E.blink.every}s while far from the goal`]);
  if (E.shield) s.push(['shield', `${E.shield}-hit shield`, `Blocks the first ${E.shield} direct hits. Poison can still deal damage.`]);
  return s;
}
let infoMap, infoView = 'enemies';
for (const b of $('infoSeg').children) b.onclick = () => showInfo(infoMap, b.dataset.v);
function showInfo(m, view) {
  infoMap = m; infoView = view;
  const difficulty = difficultyOf(m);
  showDifficulty('infoDifficulty', m);
  for (const b of $('infoSeg').children) b.classList.toggle('on', b.dataset.v === view);
  $('enemyTitle').textContent = m.name;
  $('stageHead').style.setProperty('--mc', m.color);
  $('stageHead').innerHTML = `<img src="${thumb(m)}" alt=""><div><b>${m.name}</b><span class="tag" style="background:${m.color}">${m.label}</span>
    <small>${m.waves ? `${m.waves} waves · ${m.lives} lives` : 'Never ends · best wave ' + save.bestEl[m.element]}</small>${m.element ? `<small>Enemies: ${elemTag(m.element)} · weak to ${elemTag(weakTo(m.element))}</small>` : ''}<span class="srow">${m.waves ? starRow(save.stars[m.id] || 0) : '♾️'}</span></div>`;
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
          ${ab.map(([ic, short, full], i) => `<button type="button" class="chip ab${i === 0 ? ' on' : ''}" data-full="${full}">${STATUS[ic] ? statusSvg(ic) : `<svg viewBox="0 0 24 24" fill="currentColor">${AIC[ic]}</svg>`}${short}</button>`).join('')}</div>
        <small class="adesc">${ab[0]?.[2] || 'No special ability'}</small></div>`;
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
        : `<p>Endless: earn gems for every wave and boss. Best wave so far: <b>${save.bestEl[m.element]}</b>.</p>`);
  }
  const lock = !unlocked(m), short = save.team.length !== TEAM_SIZE;
  $('enemyPlay').disabled = lock || short; $('enemyPlay').textContent = 'Play ' + m.name;
  $('playWhy').textContent = lock ? `Clear ${mapById(m.needs).name} to unlock` : short ? `Team needs ${TEAM_SIZE} critters`
    : m.difficultyAfterClear && !hasStageMultipliers(m) ? 'Clear once to unlock ×2–×5' : '';
  $('enemyPlay').onclick = () => m.rotate ? playEndless(m.element) : playStage(m);
  backTo = m.rotate ? 'endlessPanel' : 'stagePanel';
  tab('enemyPanel');
}
function showStage() {
  try { localStorage.setItem('critMap', STAGES[cur].id) } catch (e) {}
  showDifficulty('homeDifficulty', STAGES[cur]);
  updatePlay();
}
const updatePlay = () => $('play').disabled = save.team.length !== TEAM_SIZE || !unlocked(STAGES[cur]);

// Endless page: one map per element, all open at once. The element of the day pays x DAILY_GEMS gems.
let backTo = 'home';                                          // where the stage info page's Back goes
let elI = 0;
try { elI = Math.max(0, ENDLESS_ELS.indexOf(localStorage.getItem('critEl') || dailyEl())) } catch (e) {}
const endlessMap = el => mapById('endless-' + el);
const playEndless = el => { try { localStorage.setItem('critEl', el) } catch (e) {} setMap(endlessMap(el)); show('game'); };
const todayTag = el => `<i class="todayTag">TODAY ${elemTag(el)} ×${DAILY_GEMS} 💎</i>`;
function renderEndless() {
  const today = dailyEl(), left = 864e5 - Date.now() % 864e5;
  $('dailyNote').innerHTML = `Today's element: <b>${elemTag(today)}</b> · ×${DAILY_GEMS} gems · changes in ${Math.floor(left / 36e5)}h ${Math.floor(left / 6e4) % 60}m`;
  carousel($('endlessCar'), ENDLESS_ELS.map(el => {
    const E = ELEMENTS[el], m = endlessMap(el), card = document.createElement('div');
    card.className = 'stage';
    card.innerHTML = `<div class="scard" style="--mc:${m.color}"><div class="shot"><img src="${thumb(m)}" alt="">${el === today ? todayTag(el) : ''}
      <button class="info" aria-label="Enemies in ${m.name}">?</button><button class="info gift" aria-label="Rewards in ${m.name}">🎁</button></div>
      <b class="ribbon">${E.icon} ${m.name} <span class="tag" style="background:${m.color}">${E.name}</span></b>
      ${tiles([['🏆 ' + (save.bestEl[el] || 1), 'Best wave'], [elemTag(weakTo(el)), 'Strong here', 'good'], [elemTag(E.beats), 'Weak here', 'bad']])}</div>`;
    card.querySelector('.info').onclick = () => showInfo(m, 'enemies');
    card.querySelector('.gift').onclick = () => showInfo(m, 'rewards');
    return card;
  }), elI, i => elI = i);
  $('endlessPlay').disabled = save.team.length !== TEAM_SIZE;
}
$('endlessPlay').onclick = () => playEndless(ENDLESS_ELS[elI]);

// Home: pick a mode the same way you pick a stage.
let modeI = 0, goMode = () => {};
const MODES = ['stagePanel', 'endlessPanel'];
function renderHome() {
  const open = STAGES.filter(unlocked), stars = STAGES.reduce((a, m) => a + (save.stars[m.id] || 0), 0), today = dailyEl();
  const slide = (img, title, color, lines, panel) => {
    const el = document.createElement('div'); el.className = 'stage';
    el.innerHTML = `<div class="scard" style="--mc:${color}"><div class="shot">${img}</div><b class="ribbon">${title}</b>${lines}</div>`;
    el.querySelector('.shot').onclick = () => tab(panel);
    return el;
  };
  goMode = carousel($('modeCar'), [
    slide(`<img src="${thumb(open.at(-1) || STAGES[0])}" alt="">`, '📖 Stages', '#16a34a',
      tiles([[`🏁 ${STAGES.filter(m => save.stars[m.id]).length}/${STAGES.length}`, 'Cleared'], [`⭐ ${stars}/${STAGES.length * 3}`, 'Stars']]), 'stagePanel'),
    slide(`<img src="${thumb(endlessMap(today))}" alt="">${todayTag(today)}`, '♾️ Endless', '#2563eb',
      tiles([['🗺️ ' + ENDLESS_ELS.length, 'Element maps'], ['🏆 ' + save.bestWave, 'Best wave']]), 'endlessPanel'),
  ], modeI, i => modeI = i);
}
$('modeGo').onclick = () => tab(MODES[modeI]);
