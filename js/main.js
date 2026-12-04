// Entry point: sound button, first render, main loop. Pages live in js/ui/*.js.
addEventListener('pointerdown', unlockAudio);
const sndBtn = $('snd');
sndBtn.classList.toggle('muted', muted);
sndBtn.onclick = () => { setMuted(!muted); sndBtn.classList.toggle('muted', muted); };

// Phones freeze the page when the screen turns off or you switch apps, so on return
// run the missed time at once (silently) — the run carries on as if it never stopped.
let hiddenAt = 0;
function catchUp(sec) {
  const m = muted; muted = true;
  // ponytail: capped at 2.5h of game time so a tab left overnight doesn't hang on return
  for (sec = Math.min(sec, 9000); sec > 0 && !over; sec -= 0.1) update(Math.min(sec, 0.1) * speed);
  muted = m;
}
document.addEventListener('visibilitychange', () => {
  if (document.hidden) hiddenAt = Date.now();                 // wall clock: performance.now() can stall while asleep
  else if (hiddenAt && !$('game').hidden && !paused && $('confirmEnd').hidden && !$('statusGuide').open && !$('bag').open && !$('towerList').open) catchUp((Date.now() - hiddenAt) / 1000);
});

setMap(MAPS[0]); start(); show('lobby');
if (oldRefund) { $('refundGems').textContent = oldRefund; $('refundPop').showModal(); }
let last = performance.now();
(function loop(t) {
  const dt = Math.min((t - last) / 1000, 0.1); last = t;
  if (!$('game').hidden) { const frozen = paused || !$('confirmEnd').hidden || $('statusGuide').open || $('bag').open || $('towerList').open; if (!frozen) update(dt * speed); draw(frozen ? 0 : dt); hud(); }
  updateTip();
  requestAnimationFrame(loop);
})(last);
