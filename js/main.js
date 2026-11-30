// Wiring: canvas sizing, input, HUD, main loop.
const $ = id => document.getElementById(id);

function fit() {                                              // crisp canvas on high-DPI screens
  const dpr = Math.min(window.devicePixelRatio || 1, 3);
  cv.width = W * dpr; cv.height = H * dpr;
}
fit(); addEventListener('resize', fit);

function hud() {
  $('wave').textContent = wave; $('gold').textContent = gold; $('lives').textContent = lives;
  $('best').textContent = best; $('cost').textContent = COST; $('sum').disabled = over || gold < COST;
  $('auto').disabled = !autoReady(); $('quit').disabled = over;
  $('autoInfo').textContent = wave < AUTO_UNLOCK_WAVE ? 'Wave ' + AUTO_UNLOCK_WAVE : autoCd > 0 ? Math.ceil(autoCd) + 's' : 'Ready';
}

cv.addEventListener('pointerdown', ev => {
  const r = cv.getBoundingClientRect(), s = W / r.width;
  const px = (ev.clientX - r.left) * s - GX, py = (ev.clientY - r.top) * s - GY;
  const x = px / CELL | 0, y = py / CELL | 0;
  tap(px >= 0 && py >= 0 && x < 4 && y < 4 ? y * 4 + x : -1);
});
$('sum').onclick = summon; $('auto').onclick = autoMerge; $('quit').onclick = endRun;

const gemIcon = '<svg class="ic"><use href="#gem"/></svg>';
function show(screen) {                                       // 'lobby' | 'game'
  $('lobby').hidden = screen !== 'lobby'; $('game').hidden = screen !== 'game'; $('result').hidden = true;
  if (screen === 'lobby') { tab('home'); renderLobby(); } else start();
}
const tab = t => ['home', 'upPanel', 'gachaPanel'].forEach(id => $(id).hidden = id !== t);
$('toUp').onclick = () => tab('upPanel'); $('toGacha').onclick = () => tab('gachaPanel');
document.querySelectorAll('.back').forEach(b => b.onclick = () => tab('home'));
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
  $('pullCost').textContent = PULL_COST; $('pull').disabled = save.gems < PULL_COST;
  $('pullInfo').textContent = RARITY.map(r => r.name + ' ' + r.w + '%').join(' · ') + ` · Rare guaranteed in ${PITY - save.pity}`;
  $('cards').replaceChildren(...HEROES.map((_, lv) => {
    const n = save.cards[lv], R = RARITY[cardRarity(lv)], el = document.createElement('div');
    el.className = 'cardSlot' + (n ? '' : ' locked'); el.style.borderColor = R.color;
    el.innerHTML = `<img src="${HERO_SPR[lv].toDataURL()}" alt=""><b style="color:${R.color}">${R.name}</b>
      <small>Lv${lv + 1} ×${n}</small><small>+${Math.round(cardBonus(lv) * 100)}% dmg</small>`;
    return el;
  }));
}
$('pull').onclick = () => {
  const lv = pull(); if (lv < 0) return;
  const R = RARITY[cardRarity(lv)], el = $('pullShow');
  el.innerHTML = `<img src="${HERO_SPR[lv].toDataURL()}" alt=""><b style="color:${R.color}">${R.name}!</b><small>Lv${lv + 1} critter</small>`;
  el.style.borderColor = R.color; el.classList.remove('reveal'); void el.offsetWidth; el.classList.add('reveal');
  sfx(cardRarity(lv) ? 'merge' : 'summon'); renderLobby();
};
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
