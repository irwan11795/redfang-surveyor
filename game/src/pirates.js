// pirates.js — REDFANG, the void pirate who hunts the survey run. He stalks,
// closes, rams to steal credits and hull, then breaks off to circle again.
// A slingshot outruns him; a nebula makes him lose the trail entirely.

import { TUNE } from './config.js';
import { addLog, setBanner, inNebula, updateScore } from './world.js';

export function stepPirate(game, dt) {
  const p = game.pirate;
  const ship = game.ship;
  if (game.screen !== 'play' || !ship.alive) return;
  const dist = Math.hypot(ship.x - p.x, ship.y - p.y);
  const shipSpeed = Math.hypot(ship.vx, ship.vy);

  // Wakes after 25 seconds of mission time, near the Far Rim.
  if (p.state === 'dormant') {
    if (game.time > 25) {
      p.state = 'stalk';
      p.x = 3360;
      p.y = 1440;
      addLog(game, 'REDFANG spotted — 900m — pirate skiff on an intercept course');
    }
    return;
  }

  // A nebula swallows the trail: REDFANG loses the ship for a while.
  if (inNebula(game, ship.x, ship.y) && p.state !== 'lost' && p.state !== 'retreat') {
    p.state = 'lost';
    p.timer = 8;
    addLog(game, 'REDFANG lost your trail in the nebula');
    return;
  }
  if (p.state === 'lost') {
    p.timer -= dt;
    p.vx *= 0.98;
    p.vy *= 0.98;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    if (p.timer <= 0) p.state = 'stalk';
    return;
  }

  if (p.state === 'retreat') {
    p.timer -= dt;
    const away = Math.atan2(p.y - ship.y, p.x - ship.x);
    p.vx = Math.cos(away) * TUNE.pirateSpeed;
    p.vy = Math.sin(away) * TUNE.pirateSpeed;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    if (p.timer <= 0) p.state = 'stalk';
    return;
  }

  // Stalk then chase: close the distance, then commit to the ram.
  const want = Math.atan2(ship.y - p.y, ship.x - p.x);
  const speed = p.state === 'chase' ? TUNE.pirateSpeed : TUNE.pirateSpeed * 0.7;
  p.vx = Math.cos(want) * speed;
  p.vy = Math.sin(want) * speed;
  p.x += p.vx * dt;
  p.y += p.vy * dt;
  if (dist < 520 && p.state === 'stalk') p.state = 'chase';
  if (dist > TUNE.pirateLoseRange && p.state === 'chase') {
    p.state = 'stalk';
    addLog(game, 'REDFANG falling behind — you outran him');
  }
  // A slingshot burst breaks a chase only once the ship is truly pulling away:
  // he cannot match free speed at range, but up close he keeps coming.
  if (shipSpeed > 480 && p.state === 'chase' && dist > 600) {
    p.state = 'retreat';
    p.timer = 6;
    addLog(game, 'Slingshot burst — REDFANG cannot match your speed');
  }

  // The ram: hull damage plus a cut of the credits, then he breaks off.
  if (dist < TUNE.pirateRamRange && game.time - p.lastRamAt > 3) {
    p.lastRamAt = game.time;
    const stolen = Math.floor(game.credits * TUNE.pirateSteal);
    game.credits -= stolen;
    game.hull -= TUNE.pirateRamHull;
    p.state = 'retreat';
    p.timer = 10;
    setBanner(game, 'RAMMED BY REDFANG', `−${TUNE.pirateRamHull} hull — stole ${stolen} cr`, 3, 'danger');
    addLog(game, `REDFANG RAMMED YOU — stole ${stolen} cr, hull −${TUNE.pirateRamHull}`);
    updateScore(game);
  }
}

export function pirateStatus(game) {
  const p = game.pirate;
  const ship = game.ship;
  const d = Math.round(Math.hypot(ship.x - p.x, ship.y - p.y));
  if (p.state === 'dormant') return { name: 'REDFANG', dist: null, status: 'NOT YET SPOTTED', intent: 'patrolling the Far Rim' };
  if (p.state === 'lost') return { name: 'REDFANG', dist: d, status: 'LOST TRAIL', intent: 'searching the nebula' };
  if (p.state === 'retreat') return { name: 'REDFANG', dist: d, status: 'BREAKING OFF', intent: 'circling back for another pass' };
  if (p.state === 'chase') return { name: 'REDFANG', dist: d, status: 'CLOSING', intent: 'ramming to steal credits' };
  return { name: 'REDFANG', dist: d, status: 'STALKING', intent: 'shadowing your survey run' };
}
