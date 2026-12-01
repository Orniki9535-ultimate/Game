// Wiring: canvas sizing, input, HUD, main loop.
const $ = id => document.getElementById(id);

function fit() {                                              // crisp canvas on high-DPI screens
  const dpr = Math.min(window.devicePixelRatio || 1, 3);
  cv.width = W * dpr; cv.height = H * dpr;
}
fit(); addEventListener('resize', fit);

let waveSeen = 0, waveTotal = 0, waveBoss = false;            // wave progress bar: enemies at wave start (splits can add more)
function hud() {
  if (over) { if (!$('confirmEnd').hidden) askEnd(false); if (paused) { paused = false; $('toast').hidden = true; } }  // run ended while paused: drop the sticky popup
  $('wave').textContent = map.waves ? wave + '/' + map.waves : wave; $('bestPill').hidden = !!map.waves; $('gold').textContent = gold; $('lives').textContent = lives;
  $('best').textContent = best; $('quit').disabled = over;
  const tw = sel >= 0 ? grid[sel] : null;
  $('upCost').textContent = !tw ? '-' : tw.lv >= MAX_LV ? 'Max' : spent(tw);
  $('sellVal').textContent = !tw ? '-' : refund(tw);
  $('upg').disabled = !canUpgrade(); $('pauseBtn').disabled = over;
  if (wave !== waveSeen) { waveSeen = wave; waveTotal = spawnQ.length + enemies.length; waveBoss = spawnQ.some(k => roleOf(k) === 'boss'); }
  const left = spawnQ.length + enemies.length;
  $('waveBar').classList.toggle('boss', waveBoss);
  $('waveBar').firstChild.style.width = (waveTotal ? Math.min(1, 1 - left / waveTotal) * 100 : 0) + '%';
  $('waveLeft').textContent = (waveBoss ? '👑 ' : '') + (left ? left + ' left' : 'Clear!');
  for (const b of $('bar').children) {
    b.classList.toggle('on', +b.dataset.k === pick);
    b.classList.toggle('poor', gold < TOWERS[b.dataset.k].cost);
  }
}

cv.addEventListener('pointerdown', ev => {
  if (paused) return setPaused(false);                        // tapping the frozen board resumes
  const r = cv.getBoundingClientRect(), s = W / r.width;
  const px = (ev.clientX - r.left) * s, py = (ev.clientY - r.top) * s;
  const x = px / CELL | 0, y = py / CELL | 0;
  tap(px >= 0 && py >= 0 && x < COLS && y < ROWS ? y * COLS + x : -1);
});
addEventListener('pointerdown', e => { if (sel >= 0 && !e.target.closest('#act, canvas')) sel = -1; });   // a tap off the board closes the selected tower too
$('upg').onclick = upgrade; $('sell').onclick = sell; $('quit').onclick = () => { askEnd(true); $('ceNo').focus(); };  // guard the run-ending button
$('ceNo').onclick = () => askEnd(false);
$('ceYes').onclick = () => { askEnd(false); endRun(); };
function askEnd(open) { $('confirmEnd').hidden = !open; $('bar').inert = $('act').inert = $('ctl').inert = open; }  // inert locks the controls

// Pause: freezes the simulation (game.js's `pause` is the between-waves timer, unrelated).
let paused = false, toastT;
function toast(msg, stay, ms = 1500) {                              // short popup over the board
  const t = $('toast'); t.textContent = msg; t.hidden = false; t.classList.toggle('long', ms > 1500);
  t.style.animation = 'none'; t.offsetWidth; t.style.animation = '';  // replay pop on rapid toggles
  clearTimeout(toastT); if (!stay) toastT = setTimeout(() => t.hidden = true, ms);
}
function setPaused(p) {
  p = p && !over; if (p !== paused) { sfx(p ? 'pause' : 'resume'); toast(p ? '⏸ หยุดเกมชั่วคราว' : '▶ เล่นต่อแล้ว', p); }
  paused = p; $('pauseBtn').classList.toggle('paused', paused); $('pauseBtn').ariaLabel = paused ? 'Resume' : 'Pause'; }
$('pauseBtn').onclick = () => setPaused(!paused);

// Game speed: Off (x1) -> x1.5 -> x2, remembered in this browser.
const SPEEDS = [1, 1.5, 2];
let speed = 1;
try { speed = SPEEDS.includes(+localStorage.getItem('critSpeed')) ? +localStorage.getItem('critSpeed') : 1 } catch (e) {}
const showSpeed = () => $('speedTxt').textContent = '×' + speed;
$('speed').onclick = () => {
  speed = SPEEDS[(SPEEDS.indexOf(speed) + 1) % SPEEDS.length]; showSpeed();
  try { localStorage.setItem('critSpeed', speed) } catch (e) {}
};
showSpeed();

const gemIcon = '<svg class="ic"><use href="#gem"/></svg>';
const TOWER_IMG = TOWER_SPR.map(c => c.toDataURL());
const coin = n => `<span class="cost"><i class="coin"></i>${n}</span>`;
document.body.insertAdjacentHTML('afterbegin', `<svg width="0" height="0" style="position:absolute" aria-hidden="true">
  <defs>
    <linearGradient id="gStar" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fde68a"/><stop offset="1" stop-color="#f59e0b"/></linearGradient>
    <linearGradient id="gStar2" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff7ae"/><stop offset=".5" stop-color="#fde047"/><stop offset="1" stop-color="#f472b6"/></linearGradient>
    <linearGradient id="gWing" x1="1" y1="0" x2="0" y2="0"><stop offset="0" stop-color="#fff"/><stop offset="1" stop-color="#fde68a"/></linearGradient>
  </defs>
  <symbol id="star" viewBox="0 0 20 20"><path d="${STAR_D}" fill="url(#gStar)" stroke="#92400e" stroke-width="1.2" stroke-linejoin="round"/></symbol>
  <symbol id="star2" viewBox="0 0 20 20"><path d="${STAR_D}" fill="url(#gStar2)" stroke="#fff" stroke-width="1.3" stroke-linejoin="round"/></symbol>
  <symbol id="wingL" viewBox="0 0 24 16"><path d="${WING_D}" fill="url(#gWing)" stroke="#d97706"/></symbol>
  <symbol id="wingR" viewBox="0 0 24 16"><path d="${WING_D}" transform="matrix(-1 0 0 1 24 0)" fill="url(#gWing)" stroke="#d97706"/></symbol>
</svg>`);
// Role badges derived from tower traits: single/AoE attack, slow (CC), gold farm.
const TAGS = { single: 'Single target', aoe: 'Area damage (AoE)', cc: 'Slows enemies (CC)', gold: 'Makes gold', buff: 'Support: buffs nearby allies', summon: 'Summoner: calls walls or wisps' };
const tagsOf = T => T.farm ? ['gold'] : T.buff ? ['buff'] : T.walls ? ['summon', 'cc'] : T.wisps ? ['summon'] : [T.splash ? 'aoe' : 'single', ...(T.slow ? ['cc'] : [])];
const tagsHTML = T => `<span class="tags">${tagsOf(T).map(t => `<svg aria-label="${TAGS[t]}"><title>${TAGS[t]}</title><use href="#t-${t}"/></svg>`).join('')}</span>`;
// Same rule as drawStars(): 1-5 plain stars; 6-10 show (n-5) glowing stars with wings either side.
function starsHTML(n) {
  if (!n) return '<span class="stars"></span>';
  const f = n > 5, star = `<svg><use href="#${f ? 'star2' : 'star'}"/></svg>`.repeat(f ? n - 5 : n);
  return f ? `<span class="stars fancy" aria-label="${n} stars"><svg class="wing l"><use href="#wingL"/></svg>${star}<svg class="wing r"><use href="#wingR"/></svg></span>`
           : `<span class="stars" aria-label="${n} stars">${star}</span>`;
}
function show(screen) {                                       // 'lobby' | 'game'
  $('lobby').hidden = screen !== 'lobby'; $('game').hidden = screen !== 'game'; $('result').hidden = true; askEnd(false);
  if (screen === 'lobby') { tab('home'); renderLobby(); } else {
    start(); buildBar(); setPaused(false); waveSeen = 0; runBest = best;
    if (!tipShown) { tipShown = true; toast('Pick a critter below, then tap the grass to build it. Tap a tower to upgrade or sell it.', false, 4500); }
  }
}
let tipShown = false;                                         // how-to toast: first run of the session only
function buildBar() {                                         // the 5 team towers; pick one, then tap grass to build it
  $('bar').replaceChildren(...teamTowers().map(k => {
    const b = document.createElement('button'), T = TOWERS[k], R = RARITY[T.rarity];
    b.dataset.k = k; b.className = 'r-' + R.name.toLowerCase(); b.style.setProperty('--rc', R.color);
    b.innerHTML = `${tagsHTML(T)}<img src="${TOWER_IMG[k]}" alt="${T.name}">${coin(T.cost)}`;
    b.onclick = () => { if (!longPressed) { pick = k; sel = -1; } };   // a long-press only shows the tooltip
    return b;
  }));
}
const traitHTML = k => {
  if (!save.traits[k]) return '<small class="trait">No trait</small>';
  const [t, r] = save.traits[k], T = TRAITS[t], R = TRAIT_TIERS[r];
  return `<small class="trait" style="color:${T.color || R.color}"><b>${T.all ? T.name : T.name + ' ' + R.name}</b> ${T.all ? T.desc() : T.desc(T.v[r])}</small>`;
};
// Tooltip: a bar unit (mouse hover / touch long-press) or the clicked tower on the board.
// On the board `tw` is the placed tower, so stats include support buffs (tw.bf) and haste.
const BUFF_NAMES = { dmg: 'damage', spd: 'attack speed', rng: 'range' };
function tipHTML(k, lv, tw = { t: k, lv }) {
  const T = TOWERS[k], R = RARITY[T.rarity], s = [], bf = tw.bf || {};
  const tr = trait(k), every = +cdOf(tw).toFixed(2), up = b => bf[b] ? `<em class="bup">+${Math.round(bf[b] * 100)}%</em>` : '';
  const stat = (n, v, b) => `<div><small>${n}</small><b>${v}</b>${b ? up(b) : ''}</div>`;
  let stats = '';
  if (T.farm) s.push(`Makes <b>+${Math.round(T.farm * (lv + 1) * (tr.farm || 1))}</b> gold every ${every}s`);
  else stats = `<div class="tstats">${stat('Damage', T.buff || T.walls ? '–' : dmgOf(tw), 'dmg')}${stat('Every', every + 's', 'spd')}${stat('Range', Math.round(rangeOf(tw)) || '–', !T.buff && 'rng')}</div>`;
  const buffs = Object.keys(BUFF_NAMES).filter(b => bf[b]);
  if (buffs.length) s.push(`<span class="bup">▲ Support buff: ${buffs.map(b => `+${Math.round(bf[b] * 100)}% ${BUFF_NAMES[b]}`).join(', ')}</span>`);
  s.push(...abilityLines(k, lv));
  return `<b style="color:${R.color}">${T.name}</b> <small>${R.name} · Lv ${lv + 1}</small><br><i>${T.desc}</i>${save.traits[k] ? '<br>' + traitHTML(k) : ''}${stats}${stats ? '' : '<br>'}${s.join('<br>')}`;
}
const SIC = {                                                 // skill icons by skill.fx (24x24, drawn in currentColor)
  nova: '<circle cx="12" cy="12" r="4"/><circle cx="12" cy="12" r="9" fill="none" stroke="currentColor" stroke-width="2.5"/>',
  beam: '<path d="M3 19L17 5l-1-2h5v5l-2-1L5 21z"/>',
  chain: '<path d="M14 2L5 13h6l-2 9 9-12h-6z"/>',
  pillar: '<path d="M5 2h3v20H5zm5.5 0h3v20h-3zM16 2h3v20h-3z"/>',
  eclipse: '<path d="M14 3a9 9 0 1 0 7 12A7 7 0 1 1 14 3z"/>',
  slash: '<path d="M6 3l3-1 7 19-3 1zM2 7l3-1 5 14-3 1zm12-4l3-1 5 14-3 1z"/>',
  wisps: '<path d="M7 22a4 4 0 0 1-4-4c0-3 4-5 4-9 2 2 4 5 4 9a4 4 0 0 1-4 4zm10-6a3 3 0 0 1-3-3c0-2 3-4 3-7 2 2 3 4 3 7a3 3 0 0 1-3 3z"/>',
  petals: '<circle cx="12" cy="6" r="4"/><circle cx="18" cy="12" r="4"/><circle cx="12" cy="18" r="4"/><circle cx="6" cy="12" r="4"/><circle cx="12" cy="12" r="2.5" fill="#fff"/>',
  timber: '<path d="M2 5h20v4H2zm0 5h9v4H2zm11 0h9v4h-9zM2 15h20v4H2z"/>',
  aurora: '<path d="M9 4l11-2v13a3 3 0 1 1-2-2.8V6l-7 1.3V17a3 3 0 1 1-2-2.8z"/>',
};
function abilityLines(k, lv) {                                // special abilities, shared by the tooltip and the unit info popup
  const T = TOWERS[k], s = [];
  if (T.splash) s.push(`Splash: hits all within ${T.splash}`);
  if (T.slow) s.push(`Slow: ${Math.round((1 - T.slow) * 100)}% for ${SLOW_TIME}s`);
  if (T.target === 'strong') s.push('Targets the enemy with most HP');
  if (T.buff) s.push('Support: ' + Object.entries(T.buff).map(([b, v]) => `+${Math.round(v * (1 + lv * 0.25) * 100)}% ${BUFF_NAMES[b]}`).join(', ') + ` to allies within ${T.range}`);
  if (T.walls) s.push(`Summoner: up to ${T.walls} road walls, a new one every ${T.cd}s`);
  if (T.wisps) s.push(`Summoner: ${T.wisps} wisps strike for the damage above`);
  if (T.skill) s.push(`<svg class="sic" viewBox="0 0 24 24" fill="currentColor" style="color:${T.skill.col || T.aura}">${SIC[T.skill.fx]}</svg><b>${T.skill.name}</b>: ${T.skill.desc} (every ${T.skill.cd}s)`);
  return s;
}
const tip = document.body.appendChild(document.createElement('div')); tip.id = 'tip'; tip.hidden = true;
let barK = -1, tipHtml = '';                                  // bar unit under mouse/long-press
const focusCell = () => sel;                                  // board tooltip + range spotlight only for the clicked tower (render.js)
addEventListener('pointermove', ev => {
  if (ev.pointerType !== 'mouse') return;                     // touch: long-press the bar
  const b = ev.target.closest('#bar button'); barK = b ? +b.dataset.k : -1;
});
function updateTip() {                                        // every frame: place the tip above its unit, or below if no room
  let html = '', r, top, bottom;
  const f = focusCell();
  if (barK >= 0 && !$('game').hidden) {
    r = [...$('bar').children].find(b => +b.dataset.k === barK).getBoundingClientRect();
    html = tipHTML(barK, 0); top = r.top - 8; bottom = r.bottom + 8;
  } else if (f >= 0 && grid[f] && !$('game').hidden && !paused && !over) {
    const c = cv.getBoundingClientRect(), s = c.width / W, [cx, cy] = center(f);
    r = { left: c.left + (cx - 20) * s, width: 40 * s };
    html = tipHTML(grid[f].t, grid[f].lv, grid[f]); top = c.top + (cy - 26) * s; bottom = c.top + (cy + 22) * s;
  }
  const act = $('act'), board = html && barK < 0;               // Upgrade/Sell panel sits under the selected tower (above it near the bottom)
  act.hidden = !board;
  tip.hidden = !html; if (!html) return;
  if (html !== tipHtml) tip.innerHTML = tipHtml = html;
  const w = tip.offsetWidth, h = tip.offsetHeight, mid = r.left + r.width / 2;
  let tipTop = top - h >= 8 ? top - h : bottom;
  if (board) {
    const aw = act.offsetWidth, ah = act.offsetHeight, below = bottom + ah <= cv.getBoundingClientRect().bottom;
    const aTop = below ? bottom : top - ah;
    act.style.left = Math.max(8, Math.min(mid - aw / 2, innerWidth - aw - 8)) + 'px'; act.style.top = aTop + 'px';
    tipTop = below ? (top - h >= 8 ? top - h : aTop + ah + 4) : aTop - h - 4;
  }
  tip.style.left = Math.max(8, Math.min(mid - w / 2, innerWidth - w - 8)) + 'px';
  tip.style.top = tipTop + 'px';
}
// Touch: long-press a bar button to show its tooltip; lifting the finger hides it.
let pressT, longPressed = false;
$('bar').addEventListener('pointerdown', ev => {
  longPressed = false;
  const b = ev.target.closest('button');
  if (!b || ev.pointerType === 'mouse') return;
  pressT = setTimeout(() => { longPressed = true; barK = +b.dataset.k; }, 450);
});
for (const e of ['pointerup', 'pointercancel', 'pointerleave']) $('bar').addEventListener(e, ev => { if (ev.pointerType !== 'mouse') { clearTimeout(pressT); barK = -1; } });
$('bar').addEventListener('contextmenu', ev => ev.preventDefault());   // no browser menu on long-press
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
$('showAll').onclick = () => { showAll = !showAll; $('showAll').setAttribute('aria-pressed', showAll); $('showAll').textContent = showAll ? 'Owned only' : 'Show all'; renderTeam(); };
function showUnit(k, teamBtn = true) {   // roster card tap: stats, skills and the add/remove button
  const T = TOWERS[k], R = RARITY[T.rarity], lock = !owned(k), inTeam = save.team.includes(T.id), full = save.team.length >= TEAM_SIZE;
  const stat = (n, v) => `<div><small>${n}</small><b>${v}</b></div>`, ab = abilityLines(k, 0);
  $('unitBody').innerHTML = `<i class="rtag" style="background:${R.color}">${R.name}</i><img src="${TOWER_IMG[k]}" alt=""${lock ? ' class="locked"' : ''}>
    <h2 style="color:${R.color}">${lock ? '???' : T.name}</h2>${starsHTML(stars(k))}<p><i>${lock ? 'Pull it in the Gacha to find out' : T.desc}</i></p>${lock ? '' : traitHTML(k)}
    <div class="stats">${T.farm ? stat('Gold', '+' + Math.round(T.farm * (trait(k).farm || 1))) : stat('Damage', T.buff || T.walls ? '–' : dmgOf({ t: k, lv: 0 }))}
      ${stat('Every', +cdOf({ t: k }).toFixed(2) + 's')}${stat('Range', Math.round(rangeOf({ t: k })) || '–')}${stat('Cost', coin(T.cost))}</div>
    ${lock ? '<div class="abil"><b>Skills</b><p>???</p></div>' : ab.length ? `<div class="abil"><b>Skills</b>${ab.map(l => `<p>${l}</p>`).join('')}</div>` : ''}`;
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
  $('teamN').textContent = save.team.length; updatePlay(); badges();
  $('parade').replaceChildren(...teamTowers().map(k => Object.assign(new Image(), { src: TOWER_IMG[k], alt: TOWERS[k].name })));
  $('slots').replaceChildren(...Array.from({ length: TEAM_SIZE }, (_, i) => {
    const b = document.createElement('button'), id = save.team[i], k = TOWERS.findIndex(T => T.id === id);
    if (k < 0) { b.className = 'slot empty'; b.disabled = true; b.textContent = '+'; b.setAttribute('aria-label', 'Empty slot'); return b; }
    b.className = 'slot' + (id === justAdded ? ' new' : ''); b.style.setProperty('--rc', RARITY[TOWERS[k].rarity].color);
    b.innerHTML = `<img src="${TOWER_IMG[k]}" alt="">${TOWERS[k].name}`; b.setAttribute('aria-label', 'Remove ' + TOWERS[k].name);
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
    b.innerHTML = `<i class="rtag">${R.name}</i>${lock ? '' : tagsHTML(T)}<img src="${TOWER_IMG[k]}" alt=""><b style="color:${R.color}">${lock ? '???' : T.name}</b>${starsHTML(stars(k))}${lock ? '' : traitHTML(k)}<small>${lock ? 'Pull it in the Gacha to unlock' : T.desc}</small>${coin(T.cost)}`;
    b.onclick = () => showUnit(k);
    return b;
  }));
}
const tab = t => {
  ['home', 'enemyPanel', 'teamPanel', 'upPanel', 'gachaPanel', 'traitPanel'].forEach(id => $(id).hidden = id !== t);
  for (const b of $('tabs').children) b.classList.toggle('on', b.dataset.tab === t);
  if (t === 'home') goStage(cur);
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
document.querySelectorAll('.back').forEach(b => b.onclick = () => tab('home'));
const starRow = n => [1, 2, 3].map(k => `<i class="${k <= n ? 'got' : ''}">★</i>`).join('');
// Stage carousel on the home screen: swipe (native scroll-snap) or use the arrows; Play starts the one in view.
let cur = 0;
try { cur = Math.max(0, MAPS.findIndex(m => m.id === localStorage.getItem('critMap'))) } catch (e) {}
function renderStages() {
  $('stages').replaceChildren(...MAPS.map(m => {
    const el = document.createElement('div'), lock = !unlocked(m);
    el.className = 'stage' + (lock ? ' locked' : '');
    el.innerHTML = `<div class="scard" style="--mc:${m.color}"><div class="shot"><img src="${m.thumb ||= m.bg.toDataURL()}" alt="">${lock ? '<span class="lock">🔒</span>' : ''}<button class="info" aria-label="Enemies in ${m.name}">?</button><button class="info gift" aria-label="Rewards in ${m.name}">🎁</button></div>
      <b class="ribbon">${m.name} <span class="tag" style="background:${m.color}">${m.label}</span></b>
      <small>${lock ? 'Clear ' + MAPS.find(n => n.id === m.needs).name + ' to unlock'
        : m.waves ? `${m.waves} waves · ${m.lives} lives · clear +${m.clear * (save.stars[m.id] ? 1 : 2)} gems` : `Never ends · best wave ${best}`}</small>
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
  return s;
}
let infoMap, infoView = 'enemies';
for (const b of $('infoSeg').children) b.onclick = () => showInfo(infoMap, b.dataset.v);
function showInfo(m, view) {
  infoMap = m; infoView = view;
  for (const b of $('infoSeg').children) b.classList.toggle('on', b.dataset.v === view);
  $('enemyTitle').textContent = m.name;
  $('stageHead').style.setProperty('--mc', m.color);
  $('stageHead').innerHTML = `<img src="${m.thumb ||= m.bg.toDataURL()}" alt=""><div><b>${m.name}</b><span class="tag" style="background:${m.color}">${m.label}</span>
    <small>${m.waves ? `${m.waves} waves · ${m.lives} lives` : 'Never ends · best wave ' + best}</small><span class="srow">${m.waves ? starRow(save.stars[m.id] || 0) : '♾️'}</span></div>`;
  const R = m.rotate, src = MAPS.filter(n => !n.rotate);
  $('enemyNote').hidden = view !== 'enemies' || !R;
  if (R) $('enemyNote').textContent = src.map((n, i) => `Waves ${i * R.every + 1}–${(i + 1) * R.every}: ${n.name}`).join(' · ') +
    ` · then it loops: each loop enemies get ×${R.hp} HP and +${R.speed * 100}% speed.`;
  if (view === 'enemies') {
    const list = Object.entries(m.enemies), maxHp = Math.max(...list.map(([, E]) => E.hp)), maxSp = Math.max(...list.map(([, E]) => E.speed));
    $('enemyList').replaceChildren(...list.map(([k, E]) => {
      const role = roleOf(k), ab = abilities(E, m), el = document.createElement('div');
      el.className = 'foe ' + role; el.style.setProperty('--fc', ROLE_C[role]);
      const bar = (n, v, max) => `<div class="sbar"><small>${n}</small><i><i style="width:${v / max * 100}%"></i></i><b>×${v}</b></div>`;
      el.innerHTML = `<span class="fimg"><img src="${m.spr[k][0].toDataURL()}" alt=""></span><div class="fbody">
        <b>${E.name} <span class="tag" style="background:var(--fc)">${ROLES[role]}</span></b>
        ${k.includes('.') ? `<small>From ${mapById(k.split('.')[0]).name}</small>` : ''}
        ${bar('HP', E.hp, maxHp)}${bar('Speed', E.speed, maxSp)}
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
    $('enemyList').innerHTML = `<div class="rtiles">${tile(gem, '+' + GEMS_PER_WAVE, 'per wave')}${tile(RIC.crown, '+' + GEMS_PER_BOSS, 'per boss')}` +
      (m.waves ? tile(RIC.trophy, '+' + m.clear * (got ? 1 : 2), 'clear bonus', got ? '' : '<i class="first">FIRST CLEAR ×2</i>') : '') +
      (m.scrollsPerBoss ? tile(RIC.scroll, '+' + m.scrollsPerBoss, 'scroll per boss') : '') + '</div>' +
      (m.waves ? `<div class="starRules">${[[1, 'Clear the stage'], [2, 'Half or more lives left'], [3, 'No lives lost']].map(([n, t]) =>
        `<div class="${got >= n ? 'got' : ''}"><span class="srow">${starRow(n)}</span>${t}</div>`).join('')}</div>`
        : `<p>Endless: earn gems for every wave and boss. Best wave so far: <b>${best}</b>.</p>`);
  }
  const lock = !unlocked(m), short = save.team.length !== TEAM_SIZE;
  $('enemyPlay').disabled = lock || short; $('enemyPlay').textContent = 'Play ' + m.name;
  $('playWhy').textContent = lock ? `Clear ${MAPS.find(n => n.id === m.needs).name} to unlock` : short ? `Team needs ${TEAM_SIZE} critters` : '';
  $('enemyPlay').onclick = () => { setMap(m); show('game'); };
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
  updatePlay();
}
const updatePlay = () => $('play').disabled = save.team.length !== TEAM_SIZE || !unlocked(MAPS[cur]);
$('stages').addEventListener('scroll', () => {
  const s = $('stages'), i = Math.round(s.scrollLeft / s.clientWidth);
  if (s.clientWidth && i !== cur) { cur = i; showStage(); }
});
$('prevMap').onclick = () => goStage(cur - 1, true);
$('nextMap').onclick = () => goStage(cur + 1, true);
let justBought = null;                                        // upgrade id that pops on the next render
function renderLobby() {
  renderTeam(); renderStages();
  $('gems').textContent = save.gems; $('lobbyBest').textContent = best; $('lobbyScrolls').textContent = save.scrolls; badges();
  $('shop').replaceChildren(...UPGRADES.map(u => {
    const n = save.up[u.id], maxed = n >= u.max, el = document.createElement('div');
    el.className = 'up' + (u.id === justBought ? ' bought' : ''); el.style.setProperty('--uc', u.color);
    const pips = Array.from({ length: u.max }, (_, i) => `<i class="${i < n ? 'on' : ''}${i === n - 1 && u.id === justBought ? ' new' : ''}"></i>`).join('');
    el.innerHTML = `<span class="upIc">${u.icon}</span><div class="upInfo"><b>${u.name}</b><span class="pips">${pips}</span>
      <small>${maxed ? u.effect(n) : `${u.effect(n)} → <b>${u.effect(n + 1)}</b>`}</small></div>
      ${maxed ? '<span class="maxTag">MAX</span>' : `<button ${save.gems < upCost(u) ? 'disabled' : ''}>${gemIcon + upCost(u)}</button>`}`;
    if (!maxed) el.querySelector('button').onclick = () => { if (buy(u)) { justBought = u.id; sfx('merge'); renderLobby(); } };
    return el;
  }));
  justBought = null;
  for (const b of document.querySelectorAll('.pullBtn')) {
    const cost = PULL_COST * b.dataset.n; b.querySelector('.cost span').textContent = cost; b.disabled = save.gems < cost;
  }
  const open = [...$('rates').children].map(d => d.open);      // keep dropdowns open across re-renders
  $('rates').replaceChildren(...RARITY.map((R, r) => {
    const d = document.createElement('details');
    d.className = 'r-' + R.name.toLowerCase(); d.open = !!open[r]; d.style.setProperty('--c', R.color);
    d.innerHTML = `<summary><b style="color:${R.color}">${R.name}</b><span>${R.w}% · ${POOLS[r].length} critters</span></summary>
      <div class="rateList">${POOLS[r].map(lv => `<button type="button" data-k="${lv}" class="${save.cards[lv] ? '' : 'new'}${owned(lv) ? '' : ' locked'}"><img src="${TOWER_IMG[lv]}" alt="">
        <small>${owned(lv) ? CARDS[lv].name : '???'}</small>${starsHTML(stars(lv))}</button>`).join('')}</div>
      <small class="rateEach">Each critter: ${+(R.w / POOLS[r].length).toFixed(2)}%</small>`;
    return d;
  }));
  $('pity').replaceChildren(...RARITY.map((R, r) => {           // one bar per rarity with a pity counter
    if (!R.pity) return '';
    const d = document.createElement('div'), left = R.pity - save.pity[r];
    d.className = 'pityBar'; d.style.setProperty('--c', R.color);
    d.innerHTML = `<span>${R.name}${r < RARITY.length - 1 ? '+' : ''}</span><i><i style="width:${save.pity[r] / R.pity * 100}%"></i></i><small>in ${left}</small>`;
    return d;
  }));
  $('featured').innerHTML = [...POOLS[RARITY.length - 1], ...POOLS[RARITY.length - 2]]
    .map(lv => `<img src="${TOWER_IMG[lv]}" alt=""${owned(lv) ? '' : ' class="locked"'}>`).join('');
  renderTraits();
}
// Traits page: pick an owned hero, spend a scroll to roll its trait. Odds come straight from TRAITS / TRAIT_TIERS.
let traitK = 0;
function renderTraits(rolled) {
  const T = TOWERS[traitK], el = $('traitShow');
  $('scrolls').textContent = save.scrolls; $('rollBtn').disabled = !save.scrolls;
  $('rollBtn').firstChild.textContent = save.traits[traitK] ? 'Reroll trait ' : 'Roll trait ';
  el.innerHTML = `<img src="${TOWER_IMG[traitK]}" alt=""><b style="color:${RARITY[T.rarity].color}">${T.name}</b>${starsHTML(stars(traitK))}${traitHTML(traitK)}`;
  el.style.setProperty('--rc', RARITY[T.rarity].color);
  if (rolled) { el.classList.remove('reveal'); void el.offsetWidth; el.classList.add('reveal'); }
  $('traitHeroes').replaceChildren(...sortUnits(TOWERS.map((_, k) => k).filter(owned), $('traitSort').value).map(k => {
    const H = TOWERS[k], R = RARITY[H.rarity], b = document.createElement('button');
    b.className = 'tcard r-' + R.name.toLowerCase() + (k === traitK ? ' on' : '');
    b.style.setProperty('--rc', R.color);
    b.innerHTML = `<i class="rtag">${R.name}</i><img src="${TOWER_IMG[k]}" alt=""><b style="color:${R.color}">${H.name}</b>${starsHTML(stars(k))}${traitHTML(k)}`;
    b.onclick = () => { traitK = k; renderTraits(); };
    return b;
  }));
  const tw = TRAITS.reduce((a, t) => a + t.w, 0), rw = TRAIT_TIERS.reduce((a, t) => a + t.w, 0), p = (w, s) => +(w / s * 100).toFixed(1) + '%';
  $('traitOdds').lastChild.innerHTML = '<p>' + TRAIT_TIERS.map(r => `<b style="color:${r.color}">${r.name}</b> ${p(r.w, rw)}`).join(' · ') + '</p><ul>' +
    TRAITS.map(t => `<li><b>${t.name}</b> ${p(t.w, tw)} — ${t.all ? t.desc() : t.v.map((v, i) => TRAIT_TIERS[i].name + ' ' + t.desc(v)).join(' / ')}</li>`).join('') + '</ul>';
}
$('rollBtn').onclick = () => { if (rollTrait(traitK)) { sfx(TRAITS[save.traits[traitK][0]].all || save.traits[traitK][1] ? 'boss' : 'merge'); renderTraits(true); } };

// Pull n times. One pull shows the card; several show one tile per hero gained, rarest first.
function pullMany(n) {
  if (save.gems < PULL_COST * n) return;
  const res = Array.from({ length: n }, pull), el = $('pullShow');
  const top = Math.max(...res.map(r => cardRarity(r.lv))), R = RARITY[top];
  const tag = r => r.isNew ? 'NEW!' : r.starUp ? 'Star up!' : '';
  if (n === 1) {
    const { lv, got, refund } = res[0];
    el.innerHTML = `${tagsHTML(CARDS[lv])}<img src="${TOWER_IMG[lv]}" alt=""><b style="color:${R.color}">${R.name}!</b>
      ${starsHTML(stars(lv))}<small>${CARDS[lv].name} · +${got} card${got > 1 ? 's' : ''} · ${tag(res[0]) || (nextStarAt(lv) ? `${save.cards[lv]}/${nextStarAt(lv)}` : 'Max stars')}${refund ? ` · +${gemIcon}${refund}` : ''}</small>`;
  } else {
    const by = new Map();                                     // hero -> merged result of all its pulls
    for (const r of res) { const a = by.get(r.lv) || { lv: r.lv, got: 0, isNew: false, starUp: 0 }; a.got += r.got; a.isNew ||= r.isNew; a.starUp += r.starUp; by.set(r.lv, a); }
    const refund = res.reduce((s, r) => s + r.refund, 0);
    const list = [...by.values()].sort((a, b) => cardRarity(b.lv) - cardRarity(a.lv) || b.got - a.got);
    el.innerHTML = `<b style="color:${R.color}">${n} pulls · best: ${R.name}!${refund ? ` · +${gemIcon}${refund} refund` : ''}</b><div class="pullGrid">${list.map(r =>
      `<div class="r-${RARITY[cardRarity(r.lv)].name.toLowerCase()}" style="--rc:${RARITY[cardRarity(r.lv)].color}"><i class="rtag">${RARITY[cardRarity(r.lv)].name}</i>${tagsHTML(CARDS[r.lv])}<img src="${TOWER_IMG[r.lv]}" alt="${CARDS[r.lv].name}"><small>+${r.got}</small>${tag(r) ? `<i class="ptag">${tag(r)}</i>` : ''}</div>`).join('')}</div>`;
  }
  el.classList.toggle('multi', n > 1);
  el.style.borderColor = R.color; el.classList.remove('reveal'); void el.offsetWidth; el.classList.add('reveal');
  renderLobby();
  const best = [...new Set(res.filter(r => cardRarity(r.lv) === top).map(r => r.lv))];
  pullFx(top, best[0], best.length - 1, () => sfx(top >= 2 ? 'boss' : top ? 'merge' : 'summon'));
}
// Full-screen reveal over the results. Common-Epic share the 'basic' look; Legendary < Mythic < Secret get grander.
// --rev = when the card flips. Closes itself 2.2s after the flip, on Skip, or on a tap after the flip.
const FX_TIER = ['basic', 'basic', 'basic', 'legendary', 'mythic', 'secret'];
const FX = { basic: [0.5, 10, 0], legendary: [1.1, 18, 1], mythic: [1.8, 28, 2], secret: [2.7, 40, 4] };   // [flip at s, sparks, rings]
function pullFx(r, lv, more, sound) {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return sound();
  const el = $('pullFx'), R = RARITY[r], tier = FX_TIER[r], [rev, ns, nr] = FX[tier], rnd = (a, b) => (a + Math.random() * (b - a)).toFixed(2);
  const many = (n, f) => Array.from({ length: n }, (_, k) => f(k)).join('');
  el.className = 'fx-' + tier; el.style.cssText = `--c:${R.color};--rev:${rev}s`;
  el.innerHTML = `<div class="rays"></div><div class="crack"></div><div class="flash"></div>
    ${many(nr, k => `<i class="ring" style="--k:${k}"></i>`)}${many(ns, () => `<i class="spark" style="--a:${rnd(0, 360)}deg;--d:${rnd(80, 190)}px"></i>`)}
    ${tier === 'secret' ? many(10, () => `<i class="meteor" style="left:${rnd(10, 110)}%;--t:${rnd(1.3, 3.2)}s"></i>`) : ''}
    <div class="drop"><div class="flip">
      <div class="back"><img src="${TOWER_IMG[lv]}" alt=""></div>
      <div class="front"><img src="${TOWER_IMG[lv]}" alt=""><b class="${tier === 'secret' ? 'rainbow' : ''}">${tier === 'secret' ? 'SECRET!' : R.name + '!'}</b>
        <span>${CARDS[lv].name}${more > 0 ? ` +${more} more` : ''}</span></div>
    </div></div>
    <button id="skipFx" class="small">Skip ›</button>`;
  el.hidden = false;
  let flipped = false;
  const t1 = setTimeout(() => { flipped = true; sound(); }, rev * 1000), t2 = setTimeout(close, rev * 1000 + 2200);
  function close() { el.hidden = true; clearTimeout(t1); clearTimeout(t2); if (!flipped) sound(); el.onclick = null; }
  el.onclick = e => { if (e.target.id === 'skipFx' || flipped) close(); };
}

for (const b of document.querySelectorAll('.pullBtn')) b.onclick = () => pullMany(+b.dataset.n);
$('rates').onclick = e => { const b = e.target.closest('[data-k]'); if (b) showUnit(+b.dataset.k, false); };
const RIC = {                                                 // small inline icons for the result table
  flag: '<svg viewBox="0 0 20 20"><path d="M4 18V3h10l-2 3.5L14 10H6v8z" fill="#3b82f6"/></svg>',
  crown: '<svg viewBox="0 0 20 20"><path d="M2 6l4 4 4-6 4 6 4-4-2 10H4z" fill="#f59e0b"/></svg>',
  trophy: '<svg viewBox="0 0 20 20"><path d="M5 2h10v5a5 5 0 0 1-10 0zM8 12h4v3h3v3H5v-3h3z" fill="#eab308"/><path d="M5 4H2v2a3 3 0 0 0 3 3M15 4h3v2a3 3 0 0 1-3 3" fill="none" stroke="#eab308" stroke-width="1.6"/></svg>',
  scroll: '<svg viewBox="0 0 20 20"><path d="M5 3h10a2 2 0 0 1 0 4h-1v8a2 2 0 0 1-2 2H4a2 2 0 0 1 0-4h1V5a2 2 0 0 1 0-2z" fill="#fde68a" stroke="#b45309" stroke-width="1.4" stroke-linejoin="round"/></svg>',
  heart: '<svg viewBox="0 0 20 20"><path d="M10 17.5S2.5 13 2.5 7.5A4 4 0 0 1 10 5.3a4 4 0 0 1 7.5 2.2C17.5 13 10 17.5 10 17.5z" fill="#ef4444"/></svg>',
};
let runBest = 1, countT;                                      // Endless best when the run started (for NEW BEST!)
function onRunEnd(r) {                                        // called by endRun() in game.js
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches, res = $('result');
  $('toast').hidden = true; clearTimeout(toastT);
  res.className = r.won ? 'win' : 'lose';
  $('rTitle').textContent = r.won ? 'STAGE CLEAR!' : 'GAME OVER';
  $('rStars').innerHTML = r.won ? [1, 2, 3].map(k => `<i class="${k <= r.stars ? 'got' : ''}" style="animation-delay:${.3 + k * .35}s">★</i>`).join('') : '';
  if (r.won && !calm) for (let k = 1; k <= r.stars; k++) setTimeout(() => sfx('star'), (.3 + k * .35) * 1000);
  const newBest = !map.waves && best > runBest;
  $('rStats').innerHTML = `<span>${RIC.flag}Wave <b>${wave}</b></span>${r.won ? `<span>${RIC.heart}<b>${lives}</b> lives</span>` : ''}${newBest ? '<span class="newBest">NEW BEST!</span>' : ''}`;
  const row = (ic, label, v) => `<div>${ic}<span>${label}</span><b>${v}</b></div>`;
  $('rDetail').innerHTML = row(RIC.flag, `Waves cleared ${r.cleared} × ${GEMS_PER_WAVE}`, r.cleared * GEMS_PER_WAVE) +
    row(RIC.crown, `Bosses ${bossKills} × ${GEMS_PER_BOSS}`, bossKills * GEMS_PER_BOSS) +
    (r.bonus ? row(RIC.trophy, 'Clear bonus', r.bonus) : '') + (r.scrolls ? row(RIC.scroll, 'Trait Scrolls', '+' + r.scrolls) : '');
  const total = $('rTotal'), gems = $('rGems'), t0 = performance.now(), dur = calm ? 0 : 900;
  total.textContent = save.gems - r.gems; cancelAnimationFrame(countT);
  (function count(t) {                                        // gem count-up, then the total catches up
    const k = dur ? Math.min(1, (t - t0) / dur) : 1;
    gems.textContent = Math.round(r.gems * k);
    if (k < 1) countT = requestAnimationFrame(count); else total.textContent = save.gems;
  })(t0);
  res.hidden = false;
}
$('play').onclick = () => { setMap(MAPS[cur]); show('game'); };
$('again').onclick = () => show('game');
$('toLobby').onclick = () => show('lobby');
addEventListener('pointerdown', unlockAudio);
const sndBtn = $('snd');
sndBtn.classList.toggle('muted', muted);
sndBtn.onclick = () => { setMuted(!muted); sndBtn.classList.toggle('muted', muted); };

// Phones freeze the page when the screen turns off or you switch apps, so on return
// run the missed time at once (silently) — the run carries on as if it never stopped.
let hiddenAt = 0;
function catchUp(sec) {
  const m = muted; muted = true;
  // ponytail: capped at 2.5h of game time so a tab left overnight doesn't hang on return
  for (sec = Math.min(sec, 9000); sec > 0 && !over; sec -= 0.1) update(Math.min(sec, 0.1) * speed);
  muted = m;
}
document.addEventListener('visibilitychange', () => {
  if (document.hidden) hiddenAt = Date.now();                 // wall clock: performance.now() can stall while asleep
  else if (hiddenAt && !$('game').hidden && !paused && $('confirmEnd').hidden) catchUp((Date.now() - hiddenAt) / 1000);
});

setMap(MAPS[0]); start(); show('lobby');
if (oldRefund) { $('refundGems').textContent = oldRefund; $('refundPop').showModal(); }
let last = performance.now();
(function loop(t) {
  const dt = Math.min((t - last) / 1000, 0.1); last = t;
  if (!$('game').hidden) { const frozen = paused || !$('confirmEnd').hidden; if (!frozen) update(dt * speed); draw(frozen ? 0 : dt); hud(); }
  updateTip();
  requestAnimationFrame(loop);
})(last);
