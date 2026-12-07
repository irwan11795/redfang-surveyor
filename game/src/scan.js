// scan.js — the scanner: hold scan near a world to chart it. A scan reveals
// the world's hidden anomalies one by one and, at 100%, banks its yield.
// Scanning slows the ship, so every scan is a decision about time and fuel.

import { TUNE } from './config.js';
import { addLog, setBanner, grantBonus, updateScore, worldById } from './world.js';

export function stepScan(game, input, dt) {
  const ship = game.ship;
  const scan = game.scan;
  if (game.screen !== 'play' || !ship.alive) {
    scan.active = false;
    scan.targetId = null;
    return;
  }
  // Nearest surveyable world inside scan range.
  let target = null;
  let targetD = Infinity;
  for (const w of game.worlds) {
    if (w.surveyed) continue;
    const d = Math.hypot(w.x - ship.x, w.y - ship.y) - w.r;
    if (d < TUNE.scanRangePad && d < targetD) {
      targetD = d;
      target = w;
    }
  }
  const want = (input.scan || input.scanHold) && game.fuel > 0;
  scan.targetId = target ? target.id : null;
  if (!want || !target) {
    if (scan.active && !target) scan.ring = 0;
    scan.active = false;
    return;
  }
  scan.active = true;
  scan.ring = (scan.ring + dt * 260) % 340;
  game.fuel -= TUNE.scanFuel * dt;
  const before = target.progress;
  target.progress = Math.min(1, target.progress + TUNE.scanRate * dt);
  scan.progress = target.progress;
  game.stats.scans += 1;

  // Reveal anomalies as the scan crosses its thresholds.
  const n = target.anomalies.length;
  for (let i = 0; i < n; i++) {
    const at = (i + 1) / (n + 1);
    const a = target.anomalies[i];
    if (!a.revealed && target.progress >= at) {
      a.revealed = true;
      grantBonus(game, a.bonus);
      const parts = [];
      if (a.bonus.credits) parts.push(`+${a.bonus.credits} cr`);
      if (a.bonus.he3) parts.push(`+${a.bonus.he3} He-3`);
      if (a.bonus.ti) parts.push(`+${a.bonus.ti} Ti`);
      if (a.bonus.xeno) parts.push(`+${a.bonus.xeno} Xeno`);
      addLog(game, `FOUND: ${a.label} — ${target.name}${parts.length ? ` (${parts.join(', ')})` : ''}`);
      if (a.bonus.xeno > 0) {
        setBanner(game, `${a.label.toUpperCase()} FOUND!`, `${target.name} — +${a.bonus.xeno} Xenocrystal`, 3, 'gold');
      }
    }
  }

  // Survey complete: bank the yield, count the world, move on.
  if (target.progress >= 1 && !target.surveyed) {
    target.surveyed = true;
    game.surveyedCount += 1;
    grantBonus(game, target.yield);
    addLog(game, `SURVEYED ${target.name} (${game.surveyedCount}/12) — yield banked`);
    if (target.yield.xeno > 0) {
      setBanner(game, `${target.name} SURVEYED`, `+${target.yield.xeno} Xenocrystal banked`, 2.5, 'gold');
    }
    updateScore(game);
  }
  if (before === target.progress) scan.ring = 0;
}

export function scanReadout(game) {
  const scan = game.scan;
  if (!scan.active) return 'SCAN READY — hold E / SPACE near a world';
  const w = scan.targetId ? worldById(game, scan.targetId) : null;
  if (!w) return 'SCAN — no target in range';
  return `SCAN: ${w.name} — ${Math.floor(w.progress * 100)}% — ${w.anomalies.filter((a) => a.revealed).length}/${w.anomalies.length} anomalies`;
}
