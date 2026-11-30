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
  $('auto').disabled = !autoReady();
  $('autoInfo').textContent = wave < AUTO_UNLOCK_WAVE ? 'Wave ' + AUTO_UNLOCK_WAVE : autoCd > 0 ? Math.ceil(autoCd) + 's' : 'Ready';
}

cv.addEventListener('pointerdown', ev => {
  const r = cv.getBoundingClientRect(), s = W / r.width;
  const px = (ev.clientX - r.left) * s - GX, py = (ev.clientY - r.top) * s - GY;
  const x = px / CELL | 0, y = py / CELL | 0;
  tap(px >= 0 && py >= 0 && x < 4 && y < 4 ? y * 4 + x : -1);
});
$('sum').onclick = summon; $('auto').onclick = autoMerge; $('rst').onclick = start;
addEventListener('pointerdown', unlockAudio);
const sndBtn = $('snd');
sndBtn.classList.toggle('muted', muted);
sndBtn.onclick = () => { setMuted(!muted); sndBtn.classList.toggle('muted', muted); };

start();
let last = performance.now();
(function loop(t) {
  const dt = Math.min((t - last) / 1000, 0.1); last = t;
  update(dt); draw(dt); hud();
  requestAnimationFrame(loop);
})(last);
