import { createFlight } from './flight.js';
import { playAmbience, playCue, unlockAudio } from './music.js';

const host = document.querySelector('.flight-art');
const star = document.querySelector('#star');
const status = document.querySelector('#flag-status');
const sound = document.querySelector('#sound');
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const renderer = createFlight(host,[]);
let started, signaledAt = 0, held = false, stopMusic;
function signal() {
  if (signaledAt) return;
  held = false;
  signaledAt = performance.now();
  star.dataset.held = 'false';
  star.disabled = true;
  status.textContent = 'Santa saw your star. Merry Christmas!';
  unlockAudio();
  playCue('bank');
  if (reduced.matches) renderer?.draw(performance.now(),{village:true,elapsed:0,signal:0,held:false});
}
star.addEventListener('pointerdown',event => {
  if (event.button !== 0 || signaledAt) return;
  held = true;
  star.dataset.held = 'true';
  star.setPointerCapture(event.pointerId);
});
star.addEventListener('pointerup',() => { if (held) signal(); });
star.addEventListener('pointercancel',() => { held = false; star.dataset.held = 'false'; });
star.addEventListener('click',event => { if (event.detail === 0) signal(); });
sound.addEventListener('click',() => {
  if (stopMusic) { stopMusic(); stopMusic = undefined; sound.textContent = 'Tap for sound'; }
  else { unlockAudio(); stopMusic = playAmbience('flight'); sound.textContent = 'Mute sound'; }
});
function draw(now) {
  started ??= now;
  const elapsed=(now-started)/1000;
  renderer?.draw(now,{village:true,elapsed,signal:signaledAt ? (now-signaledAt)/1000 : null,held});
  if (!reduced.matches) requestAnimationFrame(draw);
}
requestAnimationFrame(draw);
