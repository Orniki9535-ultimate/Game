// Entry point: sound button, first render, main loop. Pages live in js/ui/*.js.
addEventListener('pointerdown', unlockAudio);
const sndBtn = $('snd');
sndBtn.classList.toggle('muted', muted);
sndBtn.onclick = () => { setMuted(!muted); sndBtn.classList.toggle('muted', muted); };

setMap(MAPS[0]); start(); show('lobby');
if (oldRefund) { $('refundGems').textContent = oldRefund; $('refundPop').showModal(); }
let last = performance.now();
(function loop(t) {
  const dt = Math.min((t - last) / 1000, 0.1); last = t;
  if (!$('game').hidden) { const frozen = paused || !$('confirmEnd').hidden; if (!frozen) update(dt * speed); draw(frozen ? 0 : dt); hud(); }
  updateTip();
  requestAnimationFrame(loop);
})(last);
