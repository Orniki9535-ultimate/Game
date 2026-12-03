// Hero badges, stars, and the tooltip (bar hover/long-press or the selected board tower).
// Role badges derived from tower traits: single/AoE attack, slow (CC), gold farm.
const TAGS = { single: 'Single target', aoe: 'Area damage (AoE)', cc: 'Slows enemies (CC)', gold: 'Makes gold', buff: 'Support: buffs nearby allies', summon: 'Summoner: calls walls or wisps' };
const tagsOf = T => T.farm ? ['gold'] : T.buff ? ['buff', ...(T.skill && T.skill.rich ? ['gold'] : [])] : T.walls ? ['summon', 'cc'] : T.wisps ? ['summon'] : [T.splash ? 'aoe' : 'single', ...(T.slow ? ['cc'] : [])];
const tagsHTML = T => `${T.element ? elemIcon(T).replace('class="elem"', 'class="elem ebadge"') : ''}<span class="tags">${tagsOf(T).map(t => `<svg aria-label="${TAGS[t]}"><title>${TAGS[t]}</title><use href="#t-${t}"/></svg>`).join('')}</span>`;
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
    b.innerHTML = `<span class="card">${tagsHTML(T)}<img src="${TOWER_IMG[k]}" alt="${T.name}">${coin(T.cost)}</span><small class="cap"></small>`;
    b.onclick = () => { if (!longPressed) { pick = k; sel = -1; } };   // a long-press only shows the tooltip
    return b;
  }));
}
function traitHTML(k, entry = save.traits[k]) {
  if (!entry) return '<small class="trait">No trait</small>';
  const [t, r] = entry, T = TRAITS[t], R = TRAIT_TIERS[r];
  return `<small class="trait" style="color:${T.color || R.color}"><b>${T.all ? T.name : T.name + ' ' + R.name}</b> ${T.all ? T.desc() : T.desc(T.v[r])}</small>`;
}
// Tooltip: a bar unit (mouse hover / touch long-press) or the clicked tower on the board.
// On the board `tw` is the placed tower, so stats include support buffs (tw.bf) and haste.
const BUFF_NAMES = { dmg: 'damage', spd: 'attack speed', rng: 'range' };
const buffText = (b, v) => `+${Math.round(v * 100)}% ${BUFF_NAMES[b]}`;
function statusSvg(key) {
  const { path, color } = STATUS[key];
  return `<svg class="statusIcon" aria-hidden="true" viewBox="0 0 24 24"><circle cx="12" cy="12" r="12" fill="#211b30"/><path d="${path}" transform="translate(3 3) scale(.75)" fill="${color}" fill-rule="evenodd"/></svg>`;
}
const statusLabel = key => statusSvg(key) + `<b>${STATUS[key].name}</b>`;
$('statusHelp').onclick = () => $('statusGuide').showModal();
$('statusList').innerHTML = [
  ['On your critters', ['damage', 'speed', 'range', 'haste', 'rich', 'freeze']],
  ['On monsters', ['expose', 'stun', 'slow', 'poison', 'bounty', 'shield', 'enrage', 'regen']],
].map(([title, keys]) => `<section><h3>${title}</h3>${keys.map(key => `<p>${statusLabel(key)} · ${STATUS[key].info}</p>`).join('')}</section>`).join('')
  + `<section><h3>Elements</h3><p>${Object.keys(ELEMENTS).concat('light').map(elemTag).join(' › ')}</p><p>Each beats the next: x1.5 damage to the one it beats, x0.75 to the one that beats it.</p></section>`;

function tipHTML(k, lv, tw = { t: k, lv }, frozen = 0) {
  const T = TOWERS[k], R = RARITY[T.rarity], s = [], bf = tw.bf || {};
  const tr = trait(k), every = +cdOf(tw).toFixed(2), up = b => bf[b] ? `<em class="bup">+${Math.round(bf[b] * 100)}%</em>` : '';
  const stat = (n, v, b) => `<div><small>${n}</small><b>${v}</b>${b ? up(b) : ''}</div>`;
  let stats = '';
  if (T.farm) s.push(`Makes <b>+${farmOf(tw)}</b> gold every ${every}s`);
  else stats = `<div class="tstats">${stat('Damage', T.buff || T.walls ? '–' : dmgOf(tw), 'dmg')}${stat('Every', every + 's', 'spd')}${stat('Range', Math.round(rangeOf(tw)) || '–', !T.buff && 'rng')}</div>`;
  for (const { key, bonus, gold, seconds, source } of towerStatuses(tw, frozen)) {
    const value = bonus ? ` +${Math.round(bonus * 100)}%` : gold !== undefined ? ` +${gold} gold per kill` : '';
    const remaining = seconds ? ` · ${Math.ceil(seconds)}s left` : '';
    s.push(`<span>${statusLabel(key)}${value}${remaining}${source ? ` · from ${source}` : ''}</span>`);
  }
  s.push(`Place up to <b>${capOf(k)}</b> on the board`, ...abilityLines(k, lv));
  return `<b style="color:${R.color}">${T.name}</b> <small>${R.name} · Lv ${lv + 1}${T.element ? ' · ' + elemTag(T.element) + ' (beats ' + ELEMENTS[ELEMENTS[T.element].beats].icon + ')' : ''}</small><br><i>${T.desc}</i>${save.traits[k] ? '<br>' + traitHTML(k) : ''}${stats}${stats ? '' : '<br>'}${s.join('<br>')}`;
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
  coins: '<path d="M5 1h2v6H5zm6 2h2v5h-2zm6-2h2v6h-2z" opacity=".6"/><circle cx="7" cy="16" r="5.5"/><circle cx="17" cy="13" r="5.5"/><path d="M7 13.5v5M17 10.5v5" stroke="#fff" stroke-width="1.8" stroke-linecap="round"/>',
  aurora: '<path d="M9 4l11-2v13a3 3 0 1 1-2-2.8V6l-7 1.3V17a3 3 0 1 1-2-2.8z"/>',
};
const skillIcon = S => MOON_SKILL_ICONS[S.icon] ? `<path d="${MOON_SKILL_ICONS[S.icon]}" fill-rule="evenodd"/>` : SIC[S.fx];
function abilityLines(k, lv) {                                // special abilities, shared by the tooltip and the unit info popup
  const T = TOWERS[k], s = [];
  if (T.splash) s.push(`Splash: hits all within ${T.splash}`);
  if (T.slow) s.push(`${statusLabel('slow')} · enemies move ${Math.round((1 - T.slow) * 100)}% slower for ${SLOW_TIME}s on hit`);
  if (T.target === 'strong') s.push('Targets the enemy with most HP');
  if (T.buff) s.push(...Object.entries(T.buff).map(([b, v]) => `${statusSvg(AURA_STATUS[b])}<b>${buffText(b, v * auraStrength(k, lv))}</b> · support aura for allies within ${Math.round(rangeOf({ t: k, lv }))}`));
  if (T.walls) s.push(`Summoner: up to ${T.walls} road walls, a new one every ${T.cd}s`);
  if (T.wisps) s.push(`Summoner: ${T.wisps} wisps strike for the damage above`);
  if (T.skill) {
    const S = T.skill;
    s.push(`<svg class="sic" viewBox="0 0 24 24" fill="currentColor" style="color:${S.col || T.aura}">${skillIcon(S)}</svg><b>${S.name}</b> · ${S.desc} (every ${S.cd}s)`);
    const allies = ['haste', 'rich'].filter(key => S[key]);
    const foes = ['expose', 'stun', 'poison', 'bounty'].filter(key => S[key]);
    if (S.slow || S.afterSlow) foes.push('slow');
    if (allies.length) s.push(`On allies · ${allies.map(statusLabel).join(' · ')}`);
    if (foes.length) s.push(`On monsters · ${foes.map(statusLabel).join(' · ')}`);
  }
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
    html = tipHTML(grid[f].t, grid[f].lv, grid[f], frost[f]); top = c.top + (cy - 26) * s; bottom = c.top + (cy + 22) * s;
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
