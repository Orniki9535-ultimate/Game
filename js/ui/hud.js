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
  $('best').textContent = best; $('quit').disabled = over; $('cards').hidden = !picking || over;
  const tw = sel >= 0 ? grid[sel] : null;
  $('upCost').textContent = !tw ? '-' : tw.lv >= MAX_LV ? 'Max' : spent(tw);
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
