// Team page: roster, unit info popup, team lineup; bottom tabs and their alert dots.
const SORTS = {                                                // roster comparators by tower index
  rarity: (a, b) => TOWERS[b].rarity - TOWERS[a].rarity,
  stars: (a, b) => stars(b) - stars(a),
  cost: (a, b) => TOWERS[a].cost - TOWERS[b].cost,
  name: (a, b) => TOWERS[a].name.localeCompare(TOWERS[b].name),
};
// locked always last, then the chosen key, then config order
const sortUnits = (list, key) => list.sort((a, b) => !owned(a) - !owned(b) || (SORTS[key] ? SORTS[key](a, b) : 0) || a - b);
$('sortBy').onchange = () => renderTeam(); $('traitSort').onchange = () => renderTraits();
let showAll = false;                                          // roster lists only owned units unless toggled
$('teamHelp').onclick = () => $('teamGuide').showModal();
for (const b of $('ownSeg').children) b.onclick = () => {   // Owned | All segmented toggle
  showAll = b.dataset.all === '1';
  for (const o of $('ownSeg').children) { o.classList.toggle('on', o === b); o.setAttribute('aria-pressed', o === b); }
  renderTeam();
};
function showUnit(k, teamBtn = true, preview = false) {   // roster card tap: stats, skills and the add/remove button
  const T = TOWERS[k], R = RARITY[T.rarity], lock = !owned(k), inTeam = save.team.includes(T.id), full = save.team.length >= TEAM_SIZE;
  const stat = (n, v) => `<div><small>${n}</small><b>${v}</b></div>`, ab = abilityLines(k, 0);
  const concealed = lock && !preview;
  $('unitBody').innerHTML = `<i class="rtag" style="background:${R.color}">${R.name}</i><img src="${TOWER_IMG[k]}" alt=""${concealed ? ' class="locked"' : ''}>
    <h2 style="color:${R.color}">${concealed ? '???' : T.name}</h2>${starsHTML(stars(k))}${concealed ? '' : `<small class="elemLine">${elemLine(T.element)}</small>`}<p><i>${concealed ? 'Pull it in the Gacha to find out' : T.desc}</i></p>${lock ? '' : traitHTML(k)}
    ${!concealed && T.inspiration ? `<small>Inspired by ${T.inspiration}</small>` : ''}
    <div class="stats">${T.farm ? stat('Gold', '+' + farmOf({ t: k })) : stat('Damage', T.buff || T.walls ? '–' : dmgOf({ t: k, lv: 0 }))}
      ${stat('Every', +cdOf({ t: k }).toFixed(2) + 's')}${stat('Range', Math.round(rangeOf({ t: k })) || '–')}${stat('Cost', coin(T.cost))}</div>
    ${concealed ? '<div class="abil"><b>Skills</b><p>???</p></div>' : ab.length ? `<div class="abil"><b>Skills</b>${ab.map(l => `<p>${l}</p>`).join('')}</div>` : ''}`;
  const btn = $('unitAct'); btn.hidden = !teamBtn;             // the Gacha page shows info only
  btn.textContent = lock ? 'Pull it in the Gacha' : inTeam ? 'Remove from team' : full ? 'Team is full' : 'Add to team';
  btn.disabled = lock || (!inTeam && full); btn.classList.toggle('primary', !inTeam);
  btn.onclick = () => { $('unitPop').close(); teamTap(T.id); };
  $('unitPop').showModal();
}
$('unitPop').onclick = e => { if (e.target === $('unitPop')) $('unitPop').close(); };   // tap the backdrop to close
let justAdded = null;                                          // id that pops into its slot on the next render
function teamTap(id) {
  if (!toggleTeam(id)) {                                      // full team: shake the lineup
    if (save.team.length < TEAM_SIZE) return;
    const el = $('slots'); el.classList.remove('shake'); void el.offsetWidth; el.classList.add('shake'); return;
  }
  justAdded = save.team.includes(id) ? id : null; sfx('summon'); renderTeam();
}
function renderTeam() {
  const cs = codexStars(), next = CODEX_STEP - cs % CODEX_STEP;
  $('codex').textContent = `📖 Codex: ★${cs} · +${Math.round(codexBonus() * 100)}% team damage · ${next} more ★ for +1%`;
  $('teamN').textContent = save.team.length; $('teamCount').classList.toggle('full', save.team.length >= TEAM_SIZE); updatePlay(); badges();
  $('parade').replaceChildren(...teamTowers().map(k => Object.assign(new Image(), { src: TOWER_IMG[k], alt: TOWERS[k].name })));
  $('slots').replaceChildren(...Array.from({ length: TEAM_SIZE }, (_, i) => {
    const b = document.createElement('button'), id = save.team[i], k = TOWERS.findIndex(T => T.id === id);
    if (k < 0) { b.className = 'slot empty'; b.disabled = true; b.innerHTML = '<i>+</i>'; b.setAttribute('aria-label', 'Empty slot'); return b; }
    b.className = 'slot' + (id === justAdded ? ' new' : ''); b.style.setProperty('--rc', RARITY[TOWERS[k].rarity].color);
    b.innerHTML = `${elemIcon(TOWERS[k], 'elem ebadge')}<img src="${TOWER_IMG[k]}" alt=""><span class="nm">${TOWERS[k].name}</span>${starsHTML(stars(k))}`; b.setAttribute('aria-label', 'Remove ' + TOWERS[k].name);
    b.onclick = () => teamTap(id);
    return b;
  }));
  justAdded = null;
  const order = sortUnits(TOWERS.map((_, k) => k).filter(k => showAll || owned(k)), $('sortBy').value);
  $('roster').replaceChildren(...order.map(k => {
    const T = TOWERS[k], b = document.createElement('button'), lock = !owned(k), R = RARITY[T.rarity];
    b.className = 'tcard r-' + R.name.toLowerCase() + (save.team.includes(T.id) ? ' on' : '') + (lock ? ' locked' : '');
    b.style.setProperty('--rc', R.color);
    b.setAttribute('aria-pressed', save.team.includes(T.id));
    b.innerHTML = `<i class="rtag">${R.name}</i>${lock ? '' : tagsHTML(T)}<img src="${TOWER_IMG[k]}" alt=""><b style="color:${R.color}">${lock ? '???' : T.name}</b>${starsHTML(stars(k))}${!lock && save.traits[k] ? traitHTML(k) : ''}${coin(T.cost)}`;
    b.onclick = () => showUnit(k);
    return b;
  }));
}
const tab = t => {
  ['home', 'stagePanel', 'endlessPanel', 'enemyPanel', 'teamPanel', 'upPanel', 'gachaPanel', 'traitPanel'].forEach(id => $(id).hidden = id !== t);
  for (const b of $('tabs').children) b.classList.toggle('on', b.dataset.tab === t || (t === 'stagePanel' || t === 'endlessPanel') && b.dataset.tab === 'home');
  if (t === 'home') goMode(modeI);
  if (t === 'stagePanel') goStage(cur);
  if (t === 'endlessPanel') renderEndless();
};
for (const b of $('tabs').children) b.onclick = () => tab(b.dataset.tab);
$('gemPill').onclick = () => tab('gachaPanel');
$('parade').onclick = () => tab('teamPanel'); $('parade').onkeydown = e => { if (e.key === 'Enter' || e.key === ' ') tab('teamPanel'); };
function badges() {                                          // red dots on the bottom tabs: something to do there
  const dot = (id, on) => $(id).classList.toggle('alert', on);
  dot('toTeam', save.team.length < TEAM_SIZE);
  dot('toUp', UPGRADES.some(u => save.up[u.id] < u.max && save.gems >= upCost(u)));
  dot('toGacha', save.gems >= PULL_COST);
  dot('toTraits', save.scrolls > 0);
}
document.querySelectorAll('.back').forEach(b => b.onclick = () => tab(b.closest('#enemyPanel') ? backTo : 'home'));
const starRow = n => [1, 2, 3].map(k => `<i class="${k <= n ? 'got' : ''}">★</i>`).join('');
