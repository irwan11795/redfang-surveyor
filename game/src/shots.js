// shots.js — the four staged frames (?shot=cover|scan|route|discovery&seed=N).
// Each frame is a real state of the same run: the banked credits, resources and
// survey counts are granted through the game's own yield tables, then the real
// update loop runs a fixed number of steps with scripted inputs, and the frame
// is painted twice. The same seed replays the same frame.
//
// The four moments tell one run, in order:
//   scan (t=18, 2/12) -> cover (t=85, 5/12) -> route (t=200, 7/12) -> discovery (t=260, 9/12)
// Every credit and resource on screen traces to a surveyed world or a found
// anomaly; the pirate ram in the cover is the only loss, priced at 15%.

import { TUNE } from './config.js';
import { addLog, setBanner, grantBonus, updateScore, worldById, fmtClock } from './world.js';

// Mark worlds surveyed and anomalies found, granting their yields through the
// game's own tables, so the banked totals are computed, never hand-typed.
function bank(game, surveyedIds, collected) {
  for (const id of surveyedIds) {
    const w = worldById(game, id);
    w.progress = 1;
    w.surveyed = true;
    grantBonus(game, w.yield, true);
  }
  game.surveyedCount = surveyedIds.length;
  for (const c of collected) {
    const w = worldById(game, c.world);
    const a = w.anomalies[c.idx];
    a.revealed = true;
    a.collected = true;
    grantBonus(game, a.bonus, true);
  }
  updateScore(game);
}

function setFlare(game, idx, warned) {
  game.flare.idx = idx;
  game.flare.warned = warned;
  game.flare.active = false;
}

function runSteps(game, step, input, n) {
  for (let i = 0; i < n; i++) step(game, input, 1 / 60);
}

export function stageShot(game, name, step) {
  game.screen = 'play';
  game.shot = name;

  if (name === 'cover') {
    // Mid-slingshot around VORTEX, REDFANG closing, flare warning counting down.
    // Banked: 5 worlds (630 cr, 6 He-3, 16 Ti, 1 Xeno) + anomalies (60 cr, 18 Ti,
    // 1 Xeno) + NYX vein (3 Xeno) = 690 cr, 6 He-3, 34 Ti, 5 Xeno; one pirate
    // ram stole 15% (103 cr) and 12 hull: final 587 cr, hull 88.
    game.time = 85;
    bank(game, ['vesta', 'kepler', 'meridian', 'solace', 'emberfall'], [
      { world: 'vesta', idx: 0 },
      { world: 'vesta', idx: 1 },
      { world: 'kepler', idx: 0 },
      { world: 'emberfall', idx: 0 },
      { world: 'nyx', idx: 0 },
    ]);
    const stolen = Math.floor(game.credits * 0.15);
    game.credits -= stolen;
    game.hull -= 12;
    const nyx = worldById(game, 'nyx');
    nyx.progress = 0.7;
    game.fuel = 62;
    // Approaching VORTEX from up-right, diving down-left past the giant: the
    // ship enters the slingshot band already moving tangentially, so the arc
    // bends visibly around it instead of running away off-frame.
    game.ship.x = 3520;
    game.ship.y = 1280;
    game.ship.vx = -304;
    game.ship.vy = 304;
    game.ship.angle = Math.atan2(304, -304);
    game.pirate.state = 'chase';
    game.pirate.x = 3700;
    game.pirate.y = 1520;
    game.pirate.lastRamAt = game.time - 10;
    setFlare(game, 0, 75);
    runSteps(game, step, { thrust: true, brake: false, left: false, right: false, scan: false, scanHold: false }, 15);
    // Frame the giant and the ship where they actually ended up: camera on
    // the midpoint of the ship's final position and VORTEX.
    const vortex = worldById(game, 'vortex');
    game.camera.x = (game.ship.x + vortex.x) / 2;
    game.camera.y = (game.ship.y + vortex.y) / 2;
    game.camera.zoom = 1.1;
    setBanner(game, 'XENOCRYSTAL VEIN FOUND!', 'NYX PRIME — +3 Xenocrystal', 3, 'gold');
    game.log = [
      { t: 62, text: 'SURVEYED EMBERFALL (5/12) — yield banked' },
      { t: 71, text: 'FOUND: Xenocrystal vein — NYX PRIME (+3 Xeno)' },
      { t: 75, text: 'FLARE WARNING: 20s — shelter in a nebula' },
      { t: 79, text: `REDFANG RAMMED YOU — stole ${stolen} cr, hull −12` },
      { t: 83, text: 'REDFANG spotted — 900m — pirate skiff on an intercept course' },
    ];
    updateScore(game);
    return;
  }

  if (name === 'scan') {
    // Early run: scanning KEPLER-442b, first anomaly already revealed.
    // Banked: 2 worlds (200 cr, 6 Ti) + anomalies (60 cr, 8 Ti) = 260 cr, 14 Ti;
    // KEPLER sprout revealed mid-scan: +1 Xeno.
    game.time = 18;
    bank(game, ['vesta', 'meridian'], [
      { world: 'vesta', idx: 0 },
      { world: 'vesta', idx: 1 },
    ]);
    const kepler = worldById(game, 'kepler');
    kepler.progress = 0.5;
    kepler.anomalies[0].revealed = true;
    grantBonus(game, kepler.anomalies[0].bonus, true);
    game.fuel = 74;
    game.ship.x = 880;
    game.ship.y = 560;
    game.ship.vx = 0;
    game.ship.vy = 0;
    game.ship.angle = Math.atan2(470 - 560, 960 - 880);
    game.scan.active = true;
    game.scan.targetId = 'kepler';
    game.scan.ring = 180;
    game.scan.progress = 0.5;
    setFlare(game, 0, -1);
    runSteps(game, step, { thrust: false, brake: false, left: false, right: false, scan: true, scanHold: true }, 20);
    game.camera.x = game.ship.x;
    game.camera.y = game.ship.y;
    game.camera.zoom = 1;
    game.log = [
      { t: 9, text: 'SURVEYED VESTA PRIME (1/12) — yield banked' },
      { t: 12, text: 'FOUND: Titanium seam — VESTA PRIME (+8 Ti)' },
      { t: 14, text: 'SURVEYED MERIDIAN STATION (2/12) — yield banked' },
      { t: 17, text: 'FOUND: Xenocrystal sprout — KEPLER-442b (+1 Xeno)' },
      { t: 18, text: 'SCAN: 2 anomalies on KEPLER-442b' },
    ];
    updateScore(game);
    return;
  }

  if (name === 'route') {
    // Zoomed-out star map: low fuel, autopilot plotted to KESTREL GATE, second
    // flare warning counting down. Banked: 7 worlds + anomalies = 1,027 cr,
    // 26 He-3, 34 Ti, 9 Xeno (carried from the cover's 587 cr, then Glacies and
    // Thaleia surveyed with their anomalies).
    game.time = 200;
    bank(game, ['vesta', 'kepler', 'meridian', 'solace', 'emberfall', 'glacies', 'thaleia'], [
      { world: 'vesta', idx: 0 },
      { world: 'vesta', idx: 1 },
      { world: 'kepler', idx: 0 },
      { world: 'emberfall', idx: 0 },
      { world: 'nyx', idx: 0 },
      { world: 'glacies', idx: 0 },
      { world: 'thaleia', idx: 0 },
      { world: 'thaleia', idx: 1 },
    ]);
    game.credits -= Math.floor(690 * 0.15);
    game.hull -= 12;
    game.fuel = 28;
    // Clear of the Amber Veil nebula (1400,520 r330) so REDFANG keeps the trail.
    game.ship.x = 1150;
    game.ship.y = 850;
    game.ship.vx = 60;
    game.ship.vy = 20;
    game.ship.angle = Math.atan2(970 - 850, 2300 - 1150);
    game.route = 'kestrel';
    game.pirate.state = 'stalk';
    game.pirate.x = 2000;
    game.pirate.y = 1000;
    setFlare(game, 1, 195);
    runSteps(game, step, { thrust: false, brake: false, left: false, right: false, scan: false, scanHold: false }, 30);
    // Zoomed a touch wider (0.42) and panned right so NYX PRIME's anomaly
    // label clears the right frame edge at the lower-right diamond angle;
    // panned up so KEPLER-442b's name clears the pirate tracker bar.
    game.camera.x = 1930;
    game.camera.y = 940;
    game.camera.zoom = 0.42;
    game.log = [
      { t: 188, text: 'SURVEYED GLACIES (6/12) — yield banked' },
      { t: 191, text: 'FOUND: Xenocrystal reef — THALEIA (+2 Xeno)' },
      { t: 194, text: 'SURVEYED THALEIA (7/12) — yield banked' },
      { t: 195, text: 'FLARE WARNING: 20s — shelter in a nebula' },
      { t: 199, text: 'Low fuel — Meridian depot or Kestrel scoop?' },
    ];
    updateScore(game);
    return;
  }

  if (name === 'discovery') {
    // Late run: NYX PRIME just surveyed, 9/12. Banked: 9 worlds + anomalies =
    // 1,647 cr, 46 He-3, 34 Ti, 12 Xeno (carried from the route's totals, then
    // Kestrel and Nyx surveyed with their anomalies; the Nyx vein was already
    // banked at the cover, so it is not counted twice). Hull 76: 100 − 12
    // (the cover's ram, carried) − 12 (a flare graze); no depot visit in
    // this run.
    game.time = 260;
    bank(game, ['vesta', 'kepler', 'meridian', 'solace', 'emberfall', 'glacies', 'thaleia', 'kestrel', 'nyx'], [
      { world: 'vesta', idx: 0 },
      { world: 'vesta', idx: 1 },
      { world: 'kepler', idx: 0 },
      { world: 'emberfall', idx: 0 },
      { world: 'nyx', idx: 0 },
      { world: 'glacies', idx: 0 },
      { world: 'thaleia', idx: 0 },
      { world: 'thaleia', idx: 1 },
      { world: 'kestrel', idx: 0 },
      { world: 'nyx', idx: 1 },
    ]);
    game.credits -= Math.floor(690 * 0.15);
    game.hull -= 12;
    game.hull -= 12;
    game.fuel = 41;
    game.ship.x = 3060;
    game.ship.y = 1290;
    game.ship.vx = 0;
    game.ship.vy = 0;
    game.ship.angle = Math.atan2(1370 - 1290, 3040 - 3060);
    game.pirate.state = 'chase';
    game.pirate.x = 3300;
    game.pirate.y = 1600;
    setFlare(game, 2, 255);
    runSteps(game, step, { thrust: false, brake: false, left: false, right: false, scan: false, scanHold: false }, 30);
    game.camera.x = game.ship.x;
    game.camera.y = game.ship.y;
    game.camera.zoom = 1;
    setBanner(game, 'NYX PRIME SURVEYED', '9/12 worlds — +3 Xenocrystal banked', 3.5, 'gold');
    game.log = [
      { t: 240, text: 'FUEL SCOOP: Kestrel Gate +15.5 fuel — gas giant skim' },
      { t: 252, text: 'SURVEYED NYX PRIME (9/12) — yield banked' },
      { t: 254, text: 'FOUND: Crystal cache — NYX PRIME (+200 cr)' },
      { t: 255, text: 'FLARE WARNING: 20s — shelter in a nebula' },
      { t: 258, text: 'FLARE IN 00:17 — shelter in a nebula' },
      { t: 259, text: 'SCORE 3.767 = 1.647 + 480 + 510 + 230 + 900' },
    ];
    updateScore(game);
    return;
  }

  // Unknown shot name: fall back to the cover.
  stageShot(game, 'cover', step);
}

export { fmtClock };
