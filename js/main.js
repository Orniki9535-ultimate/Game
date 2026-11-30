// Wiring: canvas sizing, input, HUD, main loop.
const $ = id => document.getElementById(id);

function fit() {                                              // crisp canvas on high-DPI screens
  const dpr = Math.min(window.devicePixelRatio || 1, 3);
  cv.width = W * dpr; cv.height = H * dpr;
}
fit(); addEventListener('resize', fit);

function hud() {
  $('wave').textContent = wave; $('gold').textContent = gold; $('lives').textContent = lives;
  $('best').textContent = best; $('quit').disabled = over;
  const lv = sel >= 0 ? grid[sel] : -1;
  $('upCost').textContent = lv < 0 ? '-' : lv >= HEROES.length - 1 ? 'Max' : spent(lv);
  $('sellVal').textContent = lv < 0 ? '-' : refund(lv);
  $('upg').disabled = !canUpgrade(); $('sell').disabled = over || lv < 0;
}

cv.addEventListener('pointerdown', ev => {
  const r = cv.getBoundingClientRect(), s = W / r.width;
  const px = (ev.clientX - r.left) * s, py = (ev.clientY - r.top) * s;
  const x = px / CELL | 0, y = py / CELL | 0;
  tap(px >= 0 && py >= 0 && x < COLS && y < ROWS ? y * COLS + x : -1);
});
$('upg').onclick = upgrade; $('sell').onclick = sell; $('quit').onclick = endRun;

const gemIcon = '<svg class="ic"><use href="#gem"/></svg>';
function show(screen) {                                       // 'lobby' | 'game'
  $('lobby').hidden = screen !== 'lobby'; $('game').hidden = screen !== 'game'; $('result').hidden = true;
  if (screen === 'lobby') renderLobby(); else start();
}
function renderLobby() {
  $('gems').textContent = save.gems; $('lobbyBest').textContent = best;
  $('shop').replaceChildren(...UPGRADES.map(u => {
    const n = save.up[u.id], maxed = n >= u.max, el = document.createElement('div');
    el.className = 'up';
    el.innerHTML = `<div><b>${u.name}</b><small>Lv ${n}/${u.max} · ${u.effect(n)}</small></div>
      <button ${maxed || save.gems < upCost(u) ? 'disabled' : ''}>${maxed ? 'Max' : gemIcon + upCost(u)}</button>`;
    el.querySelector('button').onclick = () => { if (buy(u)) { sfx('merge'); renderLobby(); } };
    return el;
  }));
}
function onRunEnd(gems) {                                     // called by endRun() in game.js
  $('rWave').textContent = wave; $('rGems').textContent = gems; $('rTotal').textContent = save.gems;
  $('rDetail').textContent = `${wave - 1} waves × ${GEMS_PER_WAVE} + ${bossKills} bosses × ${GEMS_PER_BOSS}`;
  $('result').hidden = false;
}
$('play').onclick = () => show('game');
$('again').onclick = () => show('game');
$('toLobby').onclick = () => show('lobby');
$('parade').append(...HERO_SPR.map(c => Object.assign(new Image(), { src: c.toDataURL(), alt: '' })));
addEventListener('pointerdown', unlockAudio);
const sndBtn = $('snd');
sndBtn.classList.toggle('muted', muted);
sndBtn.onclick = () => { setMuted(!muted); sndBtn.classList.toggle('muted', muted); };

start(); show('lobby');
let last = performance.now();
(function loop(t) {
  const dt = Math.min((t - last) / 1000, 0.1); last = t;
  if (!$('game').hidden) { update(dt); draw(dt); hud(); }
  requestAnimationFrame(loop);
})(last);
