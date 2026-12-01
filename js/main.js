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
  $('upg').disabled = paused || !canUpgrade(); $('sell').disabled = paused || over || !tw; $('pauseBtn').disabled = over;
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
$('upg').onclick = upgrade; $('sell').onclick = sell; $('quit').onclick = endRun;

// Pause: freezes the simulation (game.js's `pause` is the between-waves timer, unrelated).
let paused = false;
function setPaused(p) { paused = p && !over; $('pauseBtn').textContent = paused ? 'Resume' : 'Pause'; }
$('pauseBtn').onclick = () => setPaused(!paused);

// Game speed: Off (x1) -> x1.5 -> x2, remembered in this browser.
const SPEEDS = [1, 1.5, 2];
let speed = 1;
try { speed = SPEEDS.includes(+localStorage.getItem('critSpeed')) ? +localStorage.getItem('critSpeed') : 1 } catch (e) {}
const showSpeed = () => $('speedTxt').textContent = speed === 1 ? 'Off' : '×' + speed;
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
// Same rule as drawStars(): 1-5 plain stars; 6-10 show (n-5) glowing stars with wings either side.
function starsHTML(n) {
  if (!n) return '<span class="stars"></span>';
  const f = n > 5, star = `<svg><use href="#${f ? 'star2' : 'star'}"/></svg>`.repeat(f ? n - 5 : n);
  return f ? `<span class="stars fancy" aria-label="${n} stars"><svg class="wing l"><use href="#wingL"/></svg>${star}<svg class="wing r"><use href="#wingR"/></svg></span>`
           : `<span class="stars" aria-label="${n} stars">${star}</span>`;
}
function show(screen) {                                       // 'lobby' | 'game'
  $('lobby').hidden = screen !== 'lobby'; $('game').hidden = screen !== 'game'; $('result').hidden = true;
  if (screen === 'lobby') { tab('home'); renderLobby(); } else { start(); buildBar(); setPaused(false); }
}
function buildBar() {                                         // the 5 team towers; pick one, then tap grass to build it
  $('bar').replaceChildren(...teamTowers().map(k => {
    const b = document.createElement('button'), T = TOWERS[k];
    b.dataset.k = k; b.title = T.name + ': ' + T.desc + skillTxt(T);
    b.innerHTML = `<img src="${TOWER_IMG[k]}" alt="${T.name}">${coin(T.cost)}`;
    b.onclick = () => { pick = k; sel = -1; };
    return b;
  }));
}
function renderTeam() {
  $('teamN').textContent = save.team.length; $('play').disabled = save.team.length !== TEAM_SIZE;
  $('parade').replaceChildren(...teamTowers().map(k => Object.assign(new Image(), { src: TOWER_IMG[k], alt: TOWERS[k].name })));
  $('roster').replaceChildren(...TOWERS.map((T, k) => {
    const b = document.createElement('button'), lock = !owned(k);
    b.className = 'tcard' + (save.team.includes(T.id) ? ' on' : '') + (lock ? ' locked' : '');
    b.setAttribute('aria-pressed', save.team.includes(T.id));
    b.innerHTML = `<img src="${TOWER_IMG[k]}" alt=""><b style="color:${RARITY[T.rarity].color}">${T.name}</b>${starsHTML(stars(k))}<small>${lock ? 'Pull it in the Gacha to unlock' : T.desc + skillTxt(T)}</small>${coin(T.cost)}`;
    b.onclick = () => { if (toggleTeam(T.id)) { sfx('summon'); renderTeam(); } };
    return b;
  }));
}
const tab = t => ['home', 'teamPanel', 'upPanel', 'gachaPanel'].forEach(id => $(id).hidden = id !== t);
$('toTeam').onclick = () => tab('teamPanel'); $('toUp').onclick = () => tab('upPanel'); $('toGacha').onclick = () => tab('gachaPanel');
document.querySelectorAll('.back').forEach(b => b.onclick = () => tab('home'));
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
  for (const b of document.querySelectorAll('.pullBtn')) {
    const cost = PULL_COST * b.dataset.n; b.querySelector('.cost span').textContent = cost; b.disabled = save.gems < cost;
  }
  const open = [...$('rates').children].map(d => d.open);      // keep dropdowns open across re-renders
  $('rates').replaceChildren(...RARITY.map((R, r) => {
    const d = document.createElement('details');
    d.className = 'r-' + R.name.toLowerCase(); d.open = !!open[r]; d.style.setProperty('--c', R.color);
    d.innerHTML = `<summary><b style="color:${R.color}">${R.name}</b><span>${R.w}% · ${POOLS[r].length} critters</span></summary>
      <div class="rateList">${POOLS[r].map(lv => `<div class="${save.cards[lv] ? '' : 'new'}"><img src="${TOWER_IMG[lv]}" alt="">
        <small>${owned(lv) ? '' : '🔒 '}${CARDS[lv].name}</small>${starsHTML(stars(lv))}</div>`).join('')}</div>
      <small class="rateEach">Each critter: ${+(R.w / POOLS[r].length).toFixed(2)}%</small>`;
    return d;
  }));
  $('pullInfo').textContent = 'Guaranteed: ' +
    RARITY.map((_, r) => r).filter(r => RARITY[r].pity).map(r => `${RARITY[r].name}${r < RARITY.length - 1 ? '+' : ''} in ${RARITY[r].pity - save.pity[r]}`).join(' · ');
  $('cards').replaceChildren(...CARDS.map((_, lv) => {
    const n = save.cards[lv], R = RARITY[cardRarity(lv)], el = document.createElement('div');
    el.className = 'cardSlot' + (n ? '' : ' locked') + ' r-' + R.name.toLowerCase(); el.style.borderColor = R.color;
    el.innerHTML = `<img src="${CARD_SPR[lv].toDataURL()}" alt=""><b style="color:${R.color}">${R.name}</b>
      ${starsHTML(stars(lv))}<small>${CARDS[lv].name} · ${nextStarAt(lv) ? `${n}/${nextStarAt(lv)}` : 'MAX'}</small><small>+${Math.round(cardBonus(lv) * 100)}% dmg</small>`;
    return el;
  }));
}
// Pull n times. One pull shows the card; several show one tile per hero gained, rarest first.
function pullMany(n) {
  if (save.gems < PULL_COST * n) return;
  const res = Array.from({ length: n }, pull), el = $('pullShow');
  const top = Math.max(...res.map(r => cardRarity(r.lv))), R = RARITY[top];
  const tag = r => r.isNew ? 'NEW!' : r.starUp ? 'Star up!' : '';
  if (n === 1) {
    const { lv, got } = res[0];
    el.innerHTML = `<img src="${TOWER_IMG[lv]}" alt=""><b style="color:${R.color}">${R.name}!</b>
      ${starsHTML(stars(lv))}<small>${CARDS[lv].name} · +${got} card${got > 1 ? 's' : ''} · ${tag(res[0]) || (nextStarAt(lv) ? `${save.cards[lv]}/${nextStarAt(lv)}` : 'Max stars')}</small>`;
  } else {
    const by = new Map();                                     // hero -> merged result of all its pulls
    for (const r of res) { const a = by.get(r.lv) || { lv: r.lv, got: 0, isNew: false, starUp: 0 }; a.got += r.got; a.isNew ||= r.isNew; a.starUp += r.starUp; by.set(r.lv, a); }
    const list = [...by.values()].sort((a, b) => cardRarity(b.lv) - cardRarity(a.lv) || b.got - a.got);
    el.innerHTML = `<b style="color:${R.color}">${n} pulls · best: ${R.name}!</b><div class="pullGrid">${list.map(r =>
      `<div style="border-color:${RARITY[cardRarity(r.lv)].color}"><img src="${TOWER_IMG[r.lv]}" alt="${CARDS[r.lv].name}"><small>+${r.got}</small>${tag(r) ? `<i>${tag(r)}</i>` : ''}</div>`).join('')}</div>`;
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
  if (!$('game').hidden) { if (!paused) update(dt * speed); draw(paused ? 0 : dt); hud(); }
  requestAnimationFrame(loop);
})(last);
