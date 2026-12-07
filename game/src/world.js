// world.js — the game state: one run of Redfang Surveyor from a seed.
// Holds the ship, the twelve worlds with their survey progress, the log, the
// flare clock, the pirate, and the score. Everything here is deterministic:
// the same seed plays the same run.

import { CANVAS_W, CANVAS_H, WORLD_W, WORLD_H, TUNE, FLARE_SCHEDULE, WORLDS, NEBULAE, SYSTEMS, emptyBonus } from './config.js';
import { mulberry32, randRange } from './random.js';

export function createGame(seed) {
  const rng = mulberry32(seed);
  const worlds = WORLDS.map((w) => ({
    ...w,
    yield: { ...w.yield },
    anomalies: w.anomalies.map((a) => ({ ...a, bonus: { ...a.bonus }, revealed: false, collected: false })),
    progress: 0,
    surveyed: false,
  }));
  const stars = [];
  for (let i = 0; i < 420; i++) {
    stars.push({
      x: rng() * WORLD_W,
      y: rng() * WORLD_H,
      r: randRange(rng, 0.5, 1.9),
      tw: randRange(rng, 0, Math.PI * 2),
      warm: rng() < 0.22,
    });
  }
  const rocks = [];
  for (let i = 0; i < 90; i++) {
    const t = rng();
    rocks.push({
      x: 140 + (980 - 140) * t,
      y: 706 + (600 - 706) * t + (rng() - 0.5) * 46,
      r: 1 + rng() * 2.6,
    });
  }
  return {
    seed,
    rng,
    time: 0,
    screen: 'title',
    ship: { x: 700, y: 600, vx: 0, vy: 0, angle: -0.6, thrusting: false, braking: false, scanning: false, alive: true },
    camera: { x: 700, y: 600, zoom: 1 },
    fuel: 100,
    fuelMax: 100,
    hull: 100,
    hullMax: 100,
    credits: 0,
    res: { he3: 0, ti: 0, xeno: 0 },
    worlds,
    surveyedCount: 0,
    log: [],
    banner: null,
    flare: { warned: -1, active: false, until: 0, nextWarnAt: FLARE_SCHEDULE[0].warnAt, nextStartAt: FLARE_SCHEDULE[0].startAt, nextEndAt: FLARE_SCHEDULE[0].endAt, idx: 0 },
    pirate: { state: 'dormant', x: 3360, y: 1440, vx: 0, vy: 0, timer: 0, lastRamAt: -99 },
    scan: { active: false, targetId: null, ring: 0, progress: 0 },
    route: null,
    reserveUsed: false,
    slingAt: -99,
    score: 0,
    best: 0,
    muted: false,
    stats: { distance: 0, scans: 0, slingshots: 0 },
    nebulas: NEBULAE,
    stars,
    rocks,
    shot: null,
    endAt: 0,
  };
}

export function addLog(game, text) {
  game.log.push({ t: game.time, text });
  if (game.log.length > TUNE.logKeep) game.log.splice(0, game.log.length - TUNE.logKeep);
}

export function fmtClock(t) {
  const m = Math.floor(t / 60);
  const s = Math.floor(t % 60);
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export function fmtCredits(n) {
  return Math.floor(n).toLocaleString('en-US');
}

export function worldById(game, id) {
  return game.worlds.find((w) => w.id === id) || null;
}

export function systemOf(game, x, y) {
  let best = null;
  let bestD = Infinity;
  for (const s of SYSTEMS) {
    const d = Math.hypot(s.cx - x, s.cy - y);
    if (d < bestD) { bestD = d; best = s; }
  }
  return best;
}

export function inNebula(game, x, y) {
  for (const n of game.nebulas) {
    if (Math.hypot(n.x - x, n.y - y) < n.r) return n;
  }
  return null;
}

export function grantBonus(game, bonus, silent) {
  game.credits += bonus.credits;
  game.res.he3 += bonus.he3;
  game.res.ti += bonus.ti;
  game.res.xeno += bonus.xeno;
  if (!silent) updateScore(game);
}

export function updateScore(game) {
  const timeBonus = game.screen === 'complete' ? Math.max(0, 600 - Math.floor(game.time)) : 0;
  game.score = Math.floor(game.credits) + 40 * game.res.xeno + 15 * game.res.ti + 5 * game.res.he3
    + game.surveyedCount * 100 + timeBonus;
}

export function setBanner(game, text, sub, seconds, kind) {
  game.banner = { text, sub: sub || '', until: game.time + seconds, kind: kind || 'info' };
}

// Advance the flare clock: warnings, active windows, shelter checks.
export function stepFlare(game, dt) {
  const f = game.flare;
  const sched = FLARE_SCHEDULE[f.idx];
  if (!sched) { f.active = false; return; }
  if (f.warned < 0 && game.time >= sched.warnAt) {
    f.warned = sched.warnAt;
    setBanner(game, 'SOLAR FLARE WARNING', `Flare hits in ${TUNE.flareWarnLead}s — shelter in a nebula`, 4, 'warn');
    addLog(game, `FLARE WARNING: ${TUNE.flareWarnLead}s — shelter in a nebula`);
  }
  if (!f.active && game.time >= sched.startAt) {
    f.active = true;
    f.until = sched.endAt;
    setBanner(game, 'SOLAR FLARE', 'Radiation storm — hull taking damage outside nebulae', 4, 'danger');
    addLog(game, 'SOLAR FLARE ACTIVE — seek nebula shelter');
  }
  if (f.active) {
    if (game.time >= sched.endAt) {
      f.active = false;
      f.idx += 1;
      f.warned = -1;
      addLog(game, 'Flare passed — skies clear');
    } else if (!inNebula(game, game.ship.x, game.ship.y)) {
      game.hull -= TUNE.flareHull * dt;
    }
  }
}

export function flareCountdown(game) {
  const f = game.flare;
  const sched = FLARE_SCHEDULE[f.idx];
  if (!sched) return null;
  if (f.active) return { label: 'FLARE ACTIVE', seconds: Math.max(0, sched.endAt - game.time), kind: 'danger' };
  if (f.warned >= 0) return { label: 'FLARE IN', seconds: Math.max(0, sched.startAt - game.time), kind: 'warn' };
  return { label: 'FLARE IN', seconds: Math.max(0, sched.startAt - game.time), kind: 'idle' };
}

export function checkEnd(game) {
  if (game.screen !== 'play') return;
  if (game.surveyedCount >= 12) {
    game.screen = 'complete';
    game.endAt = game.time;
    updateScore(game);
    if (game.score > game.best) game.best = game.score;
    setBanner(game, 'SURVEY COMPLETE!', `12/12 worlds charted — score ${fmtCredits(game.score)}`, 6, 'gold');
    addLog(game, `SURVEY COMPLETE — 12/12 in ${fmtClock(game.time)}`);
    return;
  }
  if (game.hull <= 0) {
    game.hull = 0;
    game.screen = 'stranded';
    game.endAt = game.time;
    addLog(game, 'HULL BREACH — KESTREL lost');
  }
}

export { CANVAS_W, CANVAS_H, emptyBonus };
