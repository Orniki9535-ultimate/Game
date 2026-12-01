// Synthesized sound effects (Web Audio, no files). Browsers only allow audio after a user gesture.
let ac = null, muted = false;
try { muted = localStorage.getItem('critMute') === '1' } catch (e) {}

function unlockAudio() {
  if (!ac) try { ac = new (window.AudioContext || window.webkitAudioContext)() } catch (e) { return }
  if (ac.state === 'suspended') ac.resume();
}
function setMuted(m) { muted = m; try { localStorage.setItem('critMute', m ? '1' : '0') } catch (e) {} }

function tone(freq, dur, type = 'square', vol = 0.06, slide = 1, at = 0) {
  if (muted || !ac) return;
  const t = ac.currentTime + at, o = ac.createOscillator(), gn = ac.createGain();
  o.type = type; o.frequency.setValueAtTime(freq, t);
  if (slide !== 1) o.frequency.exponentialRampToValueAtTime(freq * slide, t + dur);
  gn.gain.setValueAtTime(vol, t); gn.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(gn).connect(ac.destination); o.start(t); o.stop(t + dur);
}

const SFX = {
  shoot:  () => tone(900, 0.05, 'triangle', 0.025, 0.6),
  hit:    () => tone(240, 0.05, 'square', 0.02, 0.5),
  kill:   () => { tone(520, 0.07, 'square', 0.04, 1.6); tone(900, 0.06, 'triangle', 0.03, 1, 0.05); },
  summon: () => tone(600, 0.14, 'sine', 0.08, 1.6),
  merge:  () => [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.12, 'triangle', 0.06, 1, i * 0.06)),
  leak:   () => tone(180, 0.3, 'sawtooth', 0.07, 0.4),
  wave:   () => { tone(392, 0.12, 'triangle', 0.06); tone(523, 0.18, 'triangle', 0.06, 1, 0.1); },
  boss:   () => { tone(110, 0.5, 'sawtooth', 0.08, 0.7); tone(98, 0.6, 'sawtooth', 0.07, 0.7, 0.35); },
  pause:  () => { tone(660, 0.1, 'triangle', 0.06); tone(440, 0.14, 'triangle', 0.06, 1, 0.09); },
  resume: () => { tone(440, 0.1, 'triangle', 0.06); tone(660, 0.14, 'triangle', 0.06, 1, 0.09); },
  star:   () => tone(1046, 0.16, 'triangle', 0.07, 1.5),
  over:   () => [392, 330, 262].forEach((f, i) => tone(f, 0.25, 'triangle', 0.07, 1, i * 0.2)),
};
const lastPlayed = {};
function sfx(name) {                                          // throttle so 16 heroes firing don't turn into noise
  const t = performance.now();
  if (t - (lastPlayed[name] || 0) < 60) return;
  lastPlayed[name] = t; SFX[name]();
}
