// input.js — keyboard and mouse. The game is played with both: keys fly and
// scan, the mouse picks a survey target for the autopilot.

export function createInput(canvas) {
  const input = {
    thrust: false,
    brake: false,
    left: false,
    right: false,
    scan: false,
    scanHold: false,
    pause: false,
    mute: false,
    start: false,
    restart: false,
    clickX: null,
    clickY: null,
    clicked: false,
    keys: {},
  };
  const down = (e) => {
    const k = e.key.toLowerCase();
    input.keys[k] = true;
    if (k === 'w' || k === 'arrowup') input.thrust = true;
    if (k === 's' || k === 'arrowdown') input.brake = true;
    if (k === 'a' || k === 'arrowleft') input.left = true;
    if (k === 'd' || k === 'arrowright') input.right = true;
    if (k === 'e') input.scan = true;
    if (k === ' ') { input.scan = true; input.scanHold = true; e.preventDefault(); }
    if (k === 'p') input.pause = true;
    if (k === 'm') input.mute = true;
    if (k === 'enter') input.start = true;
    if (k === 'r') input.restart = true;
  };
  const up = (e) => {
    const k = e.key.toLowerCase();
    input.keys[k] = false;
    if (k === 'w' || k === 'arrowup') input.thrust = false;
    if (k === 's' || k === 'arrowdown') input.brake = false;
    if (k === 'a' || k === 'arrowleft') input.left = false;
    if (k === 'd' || k === 'arrowright') input.right = false;
    if (k === 'e') input.scan = false;
    if (k === ' ') { input.scan = false; input.scanHold = false; }
  };
  window.addEventListener('keydown', down);
  window.addEventListener('keyup', up);
  canvas.addEventListener('mousedown', (e) => {
    const rect = canvas.getBoundingClientRect();
    input.clickX = e.clientX - rect.left;
    input.clickY = e.clientY - rect.top;
    input.clicked = true;
  });
  // Edge-triggered flags are consumed by the loop once per frame.
  input.consume = () => {
    const out = { pause: input.pause, mute: input.mute, start: input.start, restart: input.restart, clicked: input.clicked, clickX: input.clickX, clickY: input.clickY };
    input.pause = false;
    input.mute = false;
    input.start = false;
    input.restart = false;
    input.clicked = false;
    return out;
  };
  return input;
}

// ?shot=cover&seed=1 — the staged frame the screenshots are taken from.
export function readShotParams() {
  const q = new URLSearchParams(window.location.search);
  const shot = q.get('shot');
  const seed = Number.parseInt(q.get('seed') || '1', 10);
  return { shot: shot || null, seed: Number.isFinite(seed) ? seed : 1 };
}
