// ship.js — KESTREL flight: thrust, drift, brake, and the gravity slingshot.
// Flying is the economy: every burn costs fuel, and the slingshot is the only
// free speed in the game, so routes are decisions, not straight lines.

import { TUNE, WORLD_W, WORLD_H } from './config.js';
import { addLog, setBanner, inNebula, updateScore } from './world.js';

function clampSpeed(ship) {
  const sp = Math.hypot(ship.vx, ship.vy);
  if (sp > TUNE.maxSpeed) {
    ship.vx = (ship.vx / sp) * TUNE.maxSpeed;
    ship.vy = (ship.vy / sp) * TUNE.maxSpeed;
  }
  return sp;
}

export function stepShip(game, input, dt) {
  const ship = game.ship;
  if (!ship.alive || game.screen !== 'play') return;
  const prevX = ship.x;
  const prevY = ship.y;

  // Steering.
  if (input.left) ship.angle -= TUNE.turnRate * dt;
  if (input.right) ship.angle += TUNE.turnRate * dt;

  // Autopilot: point at the route target and burn toward it.
  let auto = false;
  if (game.route && !input.left && !input.right && !input.thrust && !input.brake) {
    const t = game.worlds.find((w) => w.id === game.route);
    if (t) {
      auto = true;
      const want = Math.atan2(t.y - ship.y, t.x - ship.x);
      let diff = want - ship.angle;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      ship.angle += Math.max(-TUNE.turnRate * dt, Math.min(TUNE.turnRate * dt, diff));
      const d = Math.hypot(t.x - ship.x, t.y - ship.y);
      if (d < t.r + 30) {
        game.route = null;
        addLog(game, `Arrived at ${t.name} — hold scan to survey`);
      }
    } else {
      game.route = null;
    }
  }

  // Thrust burns fuel; scanning throttles the burn.
  const scanning = input.scan && game.fuel > 0;
  ship.thrusting = false;
  ship.braking = false;
  if ((input.thrust || auto) && game.fuel > 0) {
    const power = scanning ? 0.45 : 1;
    ship.vx += Math.cos(ship.angle) * TUNE.thrustAccel * power * dt;
    ship.vy += Math.sin(ship.angle) * TUNE.thrustAccel * power * dt;
    game.fuel -= TUNE.thrustFuel * power * dt;
    ship.thrusting = true;
  }
  if (input.brake && game.fuel > 0) {
    const sp = Math.hypot(ship.vx, ship.vy);
    if (sp > 1) {
      const cut = Math.min(sp, TUNE.brakeDecel * dt);
      ship.vx -= (ship.vx / sp) * cut;
      ship.vy -= (ship.vy / sp) * cut;
    }
    game.fuel -= TUNE.brakeFuel * dt;
    ship.braking = true;
  }

  // Gravity slingshot: only the big bodies bend a flight — the gas giants and
  // the massive xeno world. Small worlds do not slingshot a ship.
  let inSling = null;
  for (const w of game.worlds) {
    if (w.kind !== 'gas' && w.kind !== 'xeno') continue;
    const dx = w.x - ship.x;
    const dy = w.y - ship.y;
    const d = Math.hypot(dx, dy);
    const band = w.r + TUNE.slingBand;
    if (d < band && d > w.r + 6) {
      const strength = 1 - d / band;
      // Tangential push (same rotational sense as the orbit) plus a light pull in.
      const tx = -dy / d;
      const ty = dx / d;
      ship.vx += tx * TUNE.slingBoost * strength * dt;
      ship.vy += ty * TUNE.slingBoost * strength * dt;
      ship.vx += (dx / d) * 42 * strength * dt;
      ship.vy += (dy / d) * 42 * strength * dt;
      inSling = w;
    }
  }
  if (inSling && game.time - game.slingAt > TUNE.slingCooldown) {
    game.slingAt = game.time;
    game.stats.slingshots += 1;
    setBanner(game, 'SLINGSHOT!', `${inSling.name} gravity — free speed, zero fuel`, 2.2, 'info');
    addLog(game, `SLINGSHOT around ${inSling.name} — free boost`);
  }

  // Light damping, then integrate and clamp to the map.
  const dampF = Math.max(0, 1 - TUNE.damp * dt);
  ship.vx *= dampF;
  ship.vy *= dampF;
  ship.x += ship.vx * dt;
  ship.y += ship.vy * dt;
  ship.x = Math.max(40, Math.min(WORLD_W - 40, ship.x));
  ship.y = Math.max(40, Math.min(WORLD_H - 40, ship.y));
  const speed = clampSpeed(ship);
  game.stats.distance += Math.hypot(ship.x - prevX, ship.y - prevY);

  // Gas-giant scoop: fuel for free, hull heat if you dive too deep.
  let scooping = false;
  let heating = false;
  for (const w of game.worlds) {
    if (w.kind !== 'gas') continue;
    const d = Math.hypot(w.x - ship.x, w.y - ship.y);
    if (d < w.r + 70) {
      scooping = true;
      game.fuel = Math.min(game.fuelMax, game.fuel + TUNE.scoopRate * dt);
      if (d < w.r + 25) {
        heating = true;
        game.hull -= TUNE.scoopHeat * dt;
      }
    }
  }
  game.scooping = scooping;
  game.heating = heating;

  // Station depot: safe refuel, slower than a scoop but with no heat.
  let docked = false;
  for (const w of game.worlds) {
    if (w.kind !== 'station') continue;
    const d = Math.hypot(w.x - ship.x, w.y - ship.y);
    if (d < w.r + 90) {
      docked = true;
      game.fuel = Math.min(game.fuelMax, game.fuel + TUNE.depotRate * dt);
    }
  }
  game.docked = docked;

  // Fuel out: one emergency reserve, then stranded.
  if (game.fuel <= 0) {
    game.fuel = 0;
    if (!game.reserveUsed && game.res.he3 >= TUNE.reserveHe3) {
      game.reserveUsed = true;
      game.res.he3 -= TUNE.reserveHe3;
      game.fuel += TUNE.reserveFuel;
      setBanner(game, 'EMERGENCY RESERVE', `${TUNE.reserveHe3} Helium-3 converted — +${TUNE.reserveFuel} fuel`, 3.5, 'warn');
      addLog(game, `EMERGENCY RESERVE: ${TUNE.reserveHe3} He-3 → +${TUNE.reserveFuel} fuel`);
      updateScore(game);
    }
  }
  game.shipSpeed = speed;
}

export { inNebula };
