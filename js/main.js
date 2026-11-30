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
// Same rule as drawStars(): 1-5 plain stars; 6-10 show (n-5) glowing stars with wings either side.
function starsHTML(n) {
  if (!n) return '<span class="stars"></span>';
  const f = n > 5, star = `<svg><use href="#${f ? 'star2' : 'star'}"/></svg>`.repeat(f ? n - 5 : n);
  return f ? `<span class="stars fancy" aria-label="${n} stars"><svg class="wing l"><use href="#wingL"/></svg>${star}<svg class="wing r"><use href="#wingR"/></svg></span>`
           : `<span class="stars" aria-label="${n} stars">${star}</span>`;
}
function show(screen) {                                       // 'lobby' | 'game'
  $('lobby').hidden = screen !== 'lobby'; $('game').hidden = screen !== 'game'; $('result').hidden = true;
  if (screen === 'lobby') { tab('home'); renderLobby(); } else start();
}
const tab = t => ['home', 'upPanel', 'gachaPanel'].forEach(id => $(id).hidden = id !== t);
$('toUp').onclick = () => tab('upPanel'); $('toGacha').onclick = () => tab('gachaPanel');
document.querySelectorAll('.back').forEach(b => b.onclick = () => tab('home'));
const cardLabel = i => CARDS[i].name || 'Lv' + (i + 1);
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
  $('pullInfo').textContent = ACTIVE.map(r => `${RARITY[r].name} ${(100 * RARITY[r].w / ACTIVE_W).toFixed(1)}%`).join(' · ') + '\nGuaranteed: ' +
    ACTIVE.filter(r => RARITY[r].pity).map(r => `${RARITY[r].name}${r < RARITY.length - 1 ? '+' : ''} in ${RARITY[r].pity - save.pity[r]}`).join(' · ');
  $('cards').replaceChildren(...CARDS.map((_, lv) => {
    const n = save.cards[lv], R = RARITY[cardRarity(lv)], el = document.createElement('div');
    el.className = 'cardSlot' + (n ? '' : ' locked') + ' r-' + R.name.toLowerCase(); el.style.borderColor = R.color;
    el.innerHTML = `<img src="${CARD_SPR[lv].toDataURL()}" alt=""><b style="color:${R.color}">${R.name}</b>
      ${starsHTML(stars(lv))}<small>${cardLabel(lv)} · ${nextStarAt(lv) ? `${n}/${nextStarAt(lv)}` : 'MAX'}</small><small>${lv < HEROES.length ? `+${Math.round(cardBonus(lv) * 100)}% dmg` : 'Battle: soon'}</small>`;
    return el;
  }));
}
$('pull').onclick = () => {
  const res = pull(); if (!res) return;
  const { lv, got, isNew, starUp } = res, R = RARITY[cardRarity(lv)], el = $('pullShow');
  const tag = isNew ? 'NEW!' : starUp ? 'Star up!' : nextStarAt(lv) ? `${save.cards[lv]}/${nextStarAt(lv)}` : 'Max stars';
  el.innerHTML = `<img src="${CARD_SPR[lv].toDataURL()}" alt=""><b style="color:${R.color}">${R.name}!</b>
    ${starsHTML(stars(lv))}<small>${cardLabel(lv)} · +${got} card${got > 1 ? 's' : ''} · ${tag}</small>`;
  el.style.borderColor = R.color; el.classList.remove('reveal'); void el.offsetWidth; el.classList.add('reveal');
  sfx(cardRarity(lv) >= 2 ? 'boss' : cardRarity(lv) ? 'merge' : 'summon'); renderLobby();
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
