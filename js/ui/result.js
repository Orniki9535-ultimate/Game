// Result screen after a run.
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
  $('rStats').innerHTML = `<span>${RIC.flag}Wave <b>${wave}</b></span>${map.waves ? '' : `<span>⭐Lv <b>${lvl}</b></span>`}${r.won ? `<span>${RIC.heart}<b>${lives}</b> lives</span>` : ''}${newBest ? '<span class="newBest">NEW BEST!</span>' : ''}`;
  const row = (ic, label, v) => `<div>${ic}<span>${label}</span><b>${v}</b></div>`;
  const perWave = GEMS_PER_WAVE * runDifficulty, perBoss = GEMS_PER_BOSS * runDifficulty;
  $('rDetail').innerHTML = row(RIC.flag, `Waves cleared ${r.cleared} × ${perWave}`, r.cleared * perWave) +
    row(RIC.crown, `Bosses ${bossKills} × ${perBoss}`, bossKills * perBoss) +
    (r.bonus ? row(RIC.trophy, 'Clear bonus', r.bonus) : '') +
    (r.daily ? row('<span>' + ELEMENTS[map.element].icon + '</span>', `Element of the day ×${DAILY_GEMS}`, '+' + r.daily) : '') +
    (r.scrolls ? row(RIC.scroll, map.waves ? 'First 3-star clear · Trait Scroll' : 'Trait Scrolls', '+' + r.scrolls) : '');
  const total = $('rTotal'), gems = $('rGems'), t0 = performance.now(), dur = calm ? 0 : 900;
  total.textContent = save.gems - r.gems; cancelAnimationFrame(countT);
  (function count(t) {                                        // gem count-up, then the total catches up
    const k = dur ? Math.min(1, (t - t0) / dur) : 1;
    gems.textContent = Math.round(r.gems * k);
    if (k < 1) countT = requestAnimationFrame(count); else total.textContent = save.gems;
  })(t0);
  res.hidden = false;
}
$('play').onclick = () => playStage(STAGES[cur]);
$('again').onclick = () => show('game');
$('toLobby').onclick = () => { show('lobby'); tab(map.rotate ? 'endlessPanel' : 'stagePanel'); };   // back to the page the run came from
