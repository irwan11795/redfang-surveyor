// main.js — boot and the fixed-step loop. Live play runs at 60 Hz with a
// fixed 1/60 s step; staged screenshots (?shot=...) run the same update a
// fixed number of times and paint twice, then signal __shotReady.

import { CANVAS_W, CANVAS_H, WORLD_W, WORLD_H } from './config.js';
import { createGame, addLog, stepFlare, checkEnd, updateScore } from './world.js';
import { stepShip } from './ship.js';
import { stepScan } from './scan.js';
import { stepPirate } from './pirates.js';
import { createInput, readShotParams } from './input.js';
import { createAudio } from './audio.js';
import { draw } from './render.js';
import { stageShot } from './shots.js';

const canvas = document.getElementById('game');
canvas.width = CANVAS_W;
canvas.height = CANVAS_H;

const { shot, seed } = readShotParams();
const isShot = shot !== null;
const game = createGame(seed);
game.canvas = canvas;
game.audio = isShot
  ? { thrust() {}, ping() {}, chime() {}, alarm() {}, setMuted() {}, resume() {} }
  : createAudio();
window.__game = game;

const input = createInput(canvas);

let lastBanner = null;
function playBannerSounds() {
  if (isShot) return;
  const b = game.banner;
  const key = b ? `${b.text}|${b.kind}` : null;
  if (key && key !== lastBanner) {
    if (b.kind === 'gold') game.audio.chime();
    else if (b.kind === 'danger') game.audio.alarm();
    else if (b.kind === 'info') game.audio.ping();
  }
  lastBanner = key;
}

// One fixed step of the game. Shared by live play and by the staged shots,
// so a frame is a real state of the same rules.
function update(g, inp, dt) {
  if (g.screen !== 'play') return;
  g.time += dt;
  stepShip(g, inp, dt);
  stepScan(g, inp, dt);
  stepPirate(g, dt);
  stepFlare(g, dt);
  checkEnd(g);
  if (g.fuel < 30 && !g.lowFuelLogged) {
    g.lowFuelLogged = true;
    addLog(g, 'Low fuel — Meridian depot or Kestrel scoop?');
  }
  // Camera follows the ship (the route shot overrides this after staging).
  const targetX = Math.max(CANVAS_W / 2 / g.camera.zoom, Math.min(WORLD_W - CANVAS_W / 2 / g.camera.zoom, g.ship.x));
  const targetY = Math.max(CANVAS_H / 2 / g.camera.zoom, Math.min(WORLD_H - CANVAS_H / 2 / g.camera.zoom, g.ship.y));
  const k = 1 - Math.exp(-5 * dt);
  g.camera.x += (targetX - g.camera.x) * k;
  g.camera.y += (targetY - g.camera.y) * k;
  playBannerSounds();
  g.audio.thrust(g.ship.thrusting && !isShot);
}

function handleEdge(edge) {
  if (edge.mute) {
    game.muted = !game.muted;
    game.audio.setMuted(game.muted);
    addLog(game, game.muted ? 'Sound muted' : 'Sound on');
  }
  if (game.screen === 'title') {
    if (edge.start || edge.clicked) {
      game.audio.resume();
      game.screen = 'play';
      addLog(game, 'Launch — S.V. KESTREL clears Meridian depot');
      addLog(game, 'Survey 12 worlds — REDFANG is out there');
    }
    return;
  }
  if (edge.pause && (game.screen === 'play' || game.screen === 'paused')) {
    game.screen = game.screen === 'play' ? 'paused' : 'play';
    addLog(game, game.screen === 'paused' ? 'Paused' : 'Resumed');
  }
  if (edge.restart && (game.screen === 'complete' || game.screen === 'stranded')) {
    const best = game.best;
    const fresh = createGame((Math.random() * 1e9) | 0);
    Object.assign(game, fresh, { best, canvas: game.canvas, audio: game.audio });
    game.screen = 'title';
  }
  if (edge.clicked && game.screen === 'play') {
    const wx = (edge.clickX - CANVAS_W / 2) / game.camera.zoom + game.camera.x;
    const wy = (edge.clickY - CANVAS_H / 2) / game.camera.zoom + game.camera.y;
    let best = null;
    let bestD = 80 / game.camera.zoom;
    for (const w of game.worlds) {
      const d = Math.hypot(w.x - wx, w.y - wy);
      if (d < bestD + w.r) {
        bestD = d;
        best = w;
      }
    }
    if (best) {
      game.route = best.id;
      addLog(game, `Autopilot set: ${best.name} — ${Math.round(Math.hypot(best.x - game.ship.x, best.y - game.ship.y))}m`);
    } else {
      game.route = null;
    }
  }
}

if (isShot) {
  // Staged frame: run the same rules, paint twice, signal readiness.
  stageShot(game, shot, update);
  draw(game);
  draw(game);
  window.__shotReady = true;
} else {
  // Live play.
  let last = performance.now();
  let acc = 0;
  function frame(now) {
    const dt = Math.min(0.1, (now - last) / 1000);
    last = now;
    acc += dt;
    while (acc >= 1 / 60) {
      handleEdge(input.consume());
      update(game, input, 1 / 60);
      acc -= 1 / 60;
    }
    draw(game);
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}

export { game, update };
