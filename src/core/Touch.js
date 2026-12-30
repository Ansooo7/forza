import { tiltSteer } from './tilt.js';
export function setupTouch(input, press, sound) {
  document.body.classList.add('mobile');
  const ui = document.getElementById('touch'), start = document.getElementById('start');
  ui.hidden = start.hidden = false;
  for (const b of ui.querySelectorAll('[data-hold]')) {
    const code = b.dataset.hold;
    b.onpointerdown = e => { e.preventDefault(); b.setPointerCapture(e.pointerId); input.held.add(code); };
    b.onpointerup = b.onpointercancel = b.onlostpointercapture = () => input.held.delete(code);
  }
  for (const b of ui.querySelectorAll('[data-tap]')) b.onclick = () => press(b.dataset.tap);
  const listen = () => addEventListener('deviceorientation', e => {
    if (e.beta === null) return;
    input.tilt = tiltSteer(e.beta, e.gamma, screen.orientation?.angle ?? window.orientation ?? 90);
    document.body.classList.add('tilting'); // hides the arrow buttons
  });
  start.onclick = async () => {
    sound.start();
    try {
      const D = window.DeviceOrientationEvent;
      if (D && (!D.requestPermission || await D.requestPermission() === 'granted')) listen();
    } catch { /* arrows stay available */ }
    start.hidden = true;
    try { await document.documentElement.requestFullscreen(); await screen.orientation.lock('landscape'); } catch { /* not supported on every phone */ }
  };
}
