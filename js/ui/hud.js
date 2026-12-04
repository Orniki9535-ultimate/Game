// Wiring: canvas sizing, input, HUD, pause, game speed, shared SVG symbols.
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
  $('best').textContent = best; $('quit').disabled = over; $('bagBtn').hidden = !!map.waves; $('listBtn').disabled = over; $('cards').hidden = !picking || over;
  const tw = sel >= 0 ? grid[sel] : null;
  $('upCost').textContent = !tw ? '-' : tw.lv >= lvMax() ? 'Max' : spent(tw);
  $('sellVal').textContent = !tw ? '-' : refund(tw);
  $('upg').disabled = !canUpgrade(); $('pauseBtn').disabled = over;
  if (wave !== waveSeen) { waveSeen = wave; waveTotal = spawnQ.length + enemies.length; waveBoss = spawnQ.some(k => roleOf(k) === 'boss'); }
  const left = spawnQ.length + enemies.length;
  $('waveBar').classList.toggle('boss', waveBoss);
  $('waveBar').firstChild.style.width = (waveTotal ? Math.min(1, 1 - left / waveTotal) * 100 : 0) + '%';
  $('waveLeft').textContent = (waveBoss ? '👑 ' : '') + (left ? left + ' left' : 'Clear!');
  const xb = $('xpBar'); xb.hidden = !!map.waves;
  if (!map.waves) {
    const cap = lvCap(), maxed = lvl >= cap, n = v => v.toLocaleString('en-US');
    xb.firstChild.style.width = (maxed ? 100 : xp / xpNeed(lvl) * 100) + '%';
    $('xpTxt').textContent = `Lv ${lvl}/${cap} · ${maxed ? 'MAX' : n(xp) + ' / ' + n(xpNeed(lvl)) + ' XP'}${cardsDue ? ' · 🎴×' + cardsDue : ''}`;
  }
  for (const b of $('bar').children) {
    b.classList.toggle('on', +b.dataset.k === pick);
    const k = +b.dataset.k, n = placed(k), cap = capOf(k);
    b.classList.toggle('poor', gold < TOWERS[k].cost || n >= cap);
    b.querySelector('.cap').textContent = n + '/' + cap;
  }
}

function showCards() {                                        // called by dealCards() in game.js
  $('cardsTitle').textContent = cardsDue > 1 ? `Choose a card (${cardsDue} left)` : 'Choose a card';
  const rb = $('reroll'); rb.hidden = !save.up.eReroll; rb.disabled = !rerolls; rb.textContent = `🎲 Reroll (${rerolls})`;
  $('cardRow').replaceChildren(...offer.map(o => {
    const b = document.createElement('button'), R = RARITY[o.tier.r];
    b.className = 'boon'; b.style.setProperty('--rc', R.color);
    b.innerHTML = `<em>${R.name}</em><i>${o.b.icon}</i><b>${o.b.name}</b><small>${o.b.desc(o.tier.m, o.k)}</small>`;
    b.onclick = () => takeCard(o);
    return b;
  }));
}

$('reroll').onclick = reroll;

// Endless card bag: every bonus the run's cards add up to, then the cards taken by tier.
function renderBag() {
  const p = v => Math.round(v * 100) + '%', line = (icon, label, v) => `<div><i>${icon}</i><span>${label}</span><b>${v}</b></div>`;
  const s = [
    boon.dmg > 1 && line('⚔️', 'Damage', '+' + p(boon.dmg - 1)),
    save.up.eAtk && line('🗡️', 'Endless ATK (upgrade)', '+' + p(1.05 ** save.up.eAtk - 1)),
    boon.spd > 1 && line('⚡', 'Attack speed', '+' + p(boon.spd - 1)),
    boon.rng && line('🎯', 'Attack range', '+' + p(boon.rng)),
    boon.crit && line('🍀', 'Crit chance (×2)', '+' + p(boon.crit)),
    boon.boss && line('👑', 'Damage to bosses', '+' + p(boon.boss)),
    boon.gold && line('💰', 'Gold per kill', '+' + boon.gold),
    boon.farm && line('🌾', 'Gold from gold makers', '+' + p(boon.farm)),
    boon.cap && line('👥', 'Placement limit (all)', '+' + boon.cap),
    ...Object.entries(boon.capK).map(([k, n]) => line('⭐', TOWERS[k].name + ' limit', '+' + n)),
    boon.lives && line('❤️', 'Lives gained', '+' + boon.lives),
  ].filter(Boolean);
  $('bagStats').innerHTML = s.join('') || '<p>No bonuses yet: level up or beat a 10th-wave boss to earn cards.</p>';
  const taken = Object.entries(boon.taken).map(([name, t]) => [BOONS.find(b => b.name === name), t, t.reduce((a, b) => a + b, 0)]).sort((a, b) => b[2] - a[2]);
  $('bagCount').textContent = taken.reduce((a, c) => a + c[2], 0);
  $('bagCards').innerHTML = taken.map(([b, t, n]) => `<div><i>${b.icon}</i><span>${b.name} <small>×${n}</small></span><em>${
    t.map((c, r) => c ? `<u style="--rc:${RARITY[CARD_TIERS[r].r].color}">${RARITY[CARD_TIERS[r].r].name} ×${c}</u>` : '').join('')}</em></div>`).join('');
}
$('bagBtn').onclick = () => { renderBag(); $('bag').showModal(); };

// Placed critters: upgrade or sell any tower from one list. The game freezes while it is open (main.js).
function renderTowers() {
  $('towerGold').textContent = gold;
  const rows = grid.flatMap((tw, i) => tw ? [[tw, i]] : []);
  $('towerRows').replaceChildren(...rows.map(([tw, i]) => {
    const T = TOWERS[tw.t], max = tw.lv >= lvMax(), d = document.createElement('div');
    d.style.setProperty('--rc', RARITY[T.rarity].color);
    d.innerHTML = `<img src="${TOWER_IMG[tw.t]}" alt=""><span><b>${T.name}</b><small>Lv ${tw.lv + 1}${max ? ' · MAX' : ''}</small></span>
      <button type="button" class="small primary" ${max || gold < spent(tw) ? 'disabled' : ''}>${max ? 'Max' : 'Upgrade ' + coin(spent(tw))}</button>
      <button type="button" class="small sellBtn">Sell ${coin(refund(tw))}</button>`;
    const [up, sl] = d.querySelectorAll('button');
    up.onclick = () => { sel = i; upgrade(); sel = -1; renderTowers(); };   // upgrade()/sell() act on the selected tower
    sl.onclick = () => { sel = i; sell(); renderTowers(); };
    return d;
  }));
  if (!rows.length) $('towerRows').innerHTML = '<p>No critters on the board yet.</p>';
}
$('listBtn').onclick = () => { sel = -1; renderTowers(); $('towerList').showModal(); };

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
function askEnd(open) { $('confirmEnd').hidden = !open; $('dock').inert = $('act').inert = $('ctl').inert = open; }  // inert locks the controls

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
  <symbol id="star2" viewBox="0 0 20 20"><path d="${STAR_D}" fill="url(#gStar2)" stroke="#7c3aed" stroke-width="1.4" stroke-linejoin="round"/></symbol>
  <symbol id="wingL" viewBox="0 0 24 16"><path d="${WING_D}" fill="url(#gWing)" stroke="#d97706"/></symbol>
  <symbol id="wingR" viewBox="0 0 24 16"><path d="${WING_D}" transform="matrix(-1 0 0 1 24 0)" fill="url(#gWing)" stroke="#d97706"/></symbol>
</svg>`);
