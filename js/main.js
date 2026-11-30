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
  const tw = sel >= 0 ? grid[sel] : null;
  $('upCost').textContent = !tw ? '-' : tw.lv >= MAX_LV ? 'Max' : spent(tw);
  $('sellVal').textContent = !tw ? '-' : refund(tw);
  $('upg').disabled = !canUpgrade(); $('sell').disabled = over || !tw;
  for (const b of $('bar').children) {
    b.classList.toggle('on', +b.dataset.k === pick);
    b.classList.toggle('poor', gold < TOWERS[b.dataset.k].cost);
  }
}

cv.addEventListener('pointerdown', ev => {
  const r = cv.getBoundingClientRect(), s = W / r.width;
  const px = (ev.clientX - r.left) * s, py = (ev.clientY - r.top) * s;
  const x = px / CELL | 0, y = py / CELL | 0;
  tap(px >= 0 && py >= 0 && x < COLS && y < ROWS ? y * COLS + x : -1);
});
$('upg').onclick = upgrade; $('sell').onclick = sell; $('quit').onclick = endRun;

const gemIcon = '<svg class="ic"><use href="#gem"/></svg>';
const TOWER_IMG = TOWER_SPR.map(c => c.toDataURL());
const coin = n => `<span class="cost"><i class="coin"></i>${n}</span>`;
function show(screen) {                                       // 'lobby' | 'game'
  $('lobby').hidden = screen !== 'lobby'; $('game').hidden = screen !== 'game'; $('result').hidden = true;
  if (screen === 'lobby') renderLobby(); else { start(); buildBar(); }
}
function buildBar() {                                         // the 5 team towers; pick one, then tap grass to build it
  $('bar').replaceChildren(...teamTowers().map(k => {
    const b = document.createElement('button'), T = TOWERS[k];
    b.dataset.k = k; b.title = T.name + ': ' + T.desc;
    b.innerHTML = `<img src="${TOWER_IMG[k]}" alt="${T.name}">${coin(T.cost)}`;
    b.onclick = () => { pick = k; sel = -1; };
    return b;
  }));
}
function renderTeam() {
  $('teamN').textContent = save.team.length; $('play').disabled = save.team.length !== TEAM_SIZE;
  $('roster').replaceChildren(...TOWERS.map((T, k) => {
    const b = document.createElement('button');
    b.className = 'tcard' + (save.team.includes(T.id) ? ' on' : '');
    b.setAttribute('aria-pressed', save.team.includes(T.id));
    b.innerHTML = `<img src="${TOWER_IMG[k]}" alt=""><b>${T.name}</b><small>${T.desc}</small>${coin(T.cost)}`;
    b.onclick = () => { if (toggleTeam(T.id)) { sfx('summon'); renderTeam(); } };
    return b;
  }));
}
function renderLobby() {
  renderTeam();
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
