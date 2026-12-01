// Lobby pages: Upgrade and Gacha (renderLobby), Traits, pulls and the pull reveal.
let justBought = null;                                        // upgrade id that pops on the next render
function renderLobby(rolledTrait) {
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
  for (const [buttons, unitCost] of pullActions) {
    for (const b of buttons) {
      const cost = unitCost * b.dataset.n;
      b.querySelector('.cost span').textContent = cost.toLocaleString('en-US'); b.disabled = save.gems < cost;
    }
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
  renderTraits(rolledTrait === true);
}
// Traits page: pick an owned hero and roll with a Scroll or gems.
let traitK = 0;
const traitPayments = [['rollBtn', 'scrolls', 1], ['rollGemBtn', 'gems', GEM_TRAIT_COST]];
$('traitGemCost').textContent = GEM_TRAIT_COST.toLocaleString('en-US');
function renderTraits(rolled) {
  const T = TOWERS[traitK], el = $('traitShow');
  const current = save.traits[traitK], pending = save.pendingTraits[traitK];
  $('scrolls').textContent = save.scrolls;
  for (const [id, currency, cost] of traitPayments) {
    $(id).disabled = !owned(traitK) || save[currency] < cost;
    $(id).firstChild.textContent = pending ? 'Roll again ' : current ? 'Reroll trait ' : 'Roll trait ';
  }
  el.innerHTML = `<img src="${TOWER_IMG[traitK]}" alt=""><b style="color:${RARITY[T.rarity].color}">${T.name}</b>${starsHTML(stars(traitK))}${pending ? '<small>Current Trait</small>' : ''}${traitHTML(traitK)}`;
  el.style.setProperty('--rc', RARITY[T.rarity].color);
  $('pendingTrait').hidden = !pending;
  $('pendingTraitResult').innerHTML = pending ? `<b>New Trait</b>${traitHTML(traitK, pending)}` : '';
  $('keepTrait').textContent = current ? 'Keep current' : 'Discard roll';
  $('applyTrait').textContent = current ? 'Replace Trait' : 'Use new Trait';
  if (rolled) {
    const result = $('pendingTrait');
    result.classList.remove('reveal'); void result.offsetWidth; result.classList.add('reveal');
  }
  $('traitHeroes').replaceChildren(...sortUnits(TOWERS.map((_, k) => k).filter(owned), $('traitSort').value).map(k => {
    const H = TOWERS[k], R = RARITY[H.rarity], b = document.createElement('button');
    b.className = 'tcard r-' + R.name.toLowerCase() + (k === traitK ? ' on' : '');
    b.style.setProperty('--rc', R.color);
    b.innerHTML = `<i class="rtag">${R.name}</i><img src="${TOWER_IMG[k]}" alt=""><b style="color:${R.color}">${H.name}</b>${starsHTML(stars(k))}${traitHTML(k)}`;
    b.onclick = () => { traitK = k; renderTraits(); };
    return b;
  }));
  const weight = pool => pool.reduce((a, t) => a + t.w, 0), scrollWeight = weight(TRAITS), gemWeight = weight(GEM_TRAITS);
  const percent = (value, total) => +(value / total * 100).toFixed(2) + '%';
  const tiers = pool => TRAIT_TIERS.map((r, i) => `<b style="color:${r.color}">${r.name}</b> ${percent(pool[i].w, weight(pool))}`).join(' · ');
  $('traitOdds').lastChild.innerHTML = `<p>Tier chances for tiered traits</p><p>Scroll · ${tiers(TRAIT_TIERS)}</p><p>Gems · ${tiers(GEM_TRAIT_TIERS)}</p><ul>` +
    TRAITS.map(t => `<li><b>${t.name}</b> · ${t.all ? `${percent(t.w, scrollWeight)} Scroll only — ${t.desc()}`
      : `${percent(t.w, scrollWeight)} Scroll / ${percent(t.w, gemWeight)} gems — ${t.v.map((v, i) => TRAIT_TIERS[i].name + ' ' + t.desc(v)).join(' / ')}`}</li>`).join('') + '</ul>';
}
for (const [id, currency] of traitPayments) $(id).onclick = () => {
  if (!rollTrait(traitK, currency)) return;
  const [t, tier] = save.pendingTraits[traitK];
  sfx(TRAITS[t].all || tier ? 'boss' : 'merge');
  renderLobby(true);
};
$('keepTrait').onclick = () => { if (resolveTraitRoll(traitK, false)) renderTraits(); };
$('applyTrait').onclick = () => {
  if (!resolveTraitRoll(traitK, true)) return;
  sfx('merge'); renderLobby();
};

// Pull n times. One pull shows the card; several show one tile per hero gained, rarest first.
function pullMany(n, moon = false) {
  if (save.gems < (moon ? MOON_PULL_COST : PULL_COST) * n) return;
  const res = Array.from({ length: n }, moon ? pullMoon : pull), el = $(moon ? 'moonResult' : 'pullShow');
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

const pullActions = [
  [document.querySelectorAll('#gacha .pullBtn'), PULL_COST, false],
  [document.querySelectorAll('#moonBanner .moonPullBtn'), MOON_PULL_COST, true],
];
for (const [buttons, , moon] of pullActions) {
  for (const b of buttons) b.onclick = () => pullMany(+b.dataset.n, moon);
}
$('rates').onclick = e => { const b = e.target.closest('[data-k]'); if (b) showUnit(+b.dataset.k, false); };

for (const button of $('bannerTabs').children) button.onclick = () => {
  for (const tab of $('bannerTabs').children) {
    const selected = tab === button;
    $(tab.dataset.banner).hidden = !selected;
    tab.classList.toggle('on', selected);
    tab.setAttribute('aria-pressed', selected);
  }
};
$('moonFeatured').innerHTML = MOON_POOL.slice(0, 5).map(({ lv }) => `<img src="${TOWER_IMG[lv]}" alt="${TOWERS[lv].name}">`).join('');
$('moonRates').innerHTML = [5, 4, 3].map(r => {
  const R = RARITY[r], pool = MOON_POOL.filter(({ lv }) => cardRarity(lv) === r);
  return `<details class="r-${R.name.toLowerCase()}" style="--c:${R.color}"><summary><b style="color:${R.color}">${R.name}</b><span>${pool.reduce((sum, card) => sum + card.w, 0) / 10}% · ${pool.length} critters</span></summary>
    <div class="rateList">${pool.map(({ lv, w }) => `<button type="button" data-k="${lv}"><img src="${TOWER_IMG[lv]}" alt=""><small>${TOWERS[lv].name}</small><small>${w / 10}%</small></button>`).join('')}</div></details>`;
}).join('');
$('moonRates').onclick = e => {
  const card = e.target.closest('[data-k]');
  if (card) showUnit(Number(card.dataset.k), false, true);
};
