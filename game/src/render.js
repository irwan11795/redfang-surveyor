// render.js — every pixel: the painterly map, the ship, REDFANG, and the dense
// survey-console HUD. The focal identity is the pirate, the resource economy,
// and the flare clock; the slingshot arc stays as a mechanic, never the headline.

import { CANVAS_W, CANVAS_H, WORLD_W, WORLD_H, PALETTE, SYSTEMS, TUNE } from './config.js';
import { fmtClock, fmtCredits, systemOf, inNebula, flareCountdown } from './world.js';
import { pirateStatus } from './pirates.js';
import { scanReadout } from './scan.js';

function w2s(game, x, y) {
  const z = game.camera.zoom;
  return { x: (x - game.camera.x) * z + CANVAS_W / 2, y: (y - game.camera.y) * z + CANVAS_H / 2 };
}

// Whether a screen point sits under a HUD panel (top bar, pirate tracker,
// log panel, minimap, scan readout): labels there would be unreadable, so
// the planet keeps its shape and drops its text.
function inHudPanel(game, x, y) {
  if (y < 64) return true; // top bar
  if (x >= 14 && x <= 444 && y >= 72 && y <= 106) return true; // pirate tracker
  const n = game.log.slice(-6).length;
  const panelH = 10 + 22 + n * 20 + 10;
  const panelY = CANVAS_H - 14 - panelH;
  if (x >= 14 && x <= 484 && y >= panelY && y <= panelY + panelH) return true; // log panel
  if (x >= 1046 && x <= 1266 && y >= 582 && y <= 706) return true; // minimap
  if (x >= 380 && x <= 900 && y >= 680) return true; // scan readout band
  return false;
}

function bar(ctx, x, y, w, h, frac, color, bg) {
  ctx.fillStyle = bg || 'rgba(255,255,255,0.12)';
  ctx.fillRect(x, y, w, h);
  ctx.fillStyle = color;
  ctx.fillRect(x, y, w * Math.max(0, Math.min(1, frac)), h);
  ctx.strokeStyle = 'rgba(255,255,255,0.25)';
  ctx.lineWidth = 1;
  ctx.strokeRect(x + 0.5, y + 0.5, w, h);
}

function drawPlanet(ctx, game, w) {
  const p = w2s(game, w.x, w.y);
  const z = game.camera.zoom;
  const r = Math.max(3, w.r * z);
  if (p.x < -r - 80 || p.x > CANVAS_W + r + 80 || p.y < -r - 80 || p.y > CANVAS_H + r + 80) return;
  ctx.save();
  ctx.translate(p.x, p.y);
  const g = ctx.createRadialGradient(-r * 0.35, -r * 0.4, r * 0.1, 0, 0, r * 1.15);
  switch (w.kind) {
    case 'gas':
      g.addColorStop(0, '#f7d9a0');
      g.addColorStop(0.55, '#c98f4e');
      g.addColorStop(1, '#5e3a1e');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(0, 0, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = 'rgba(247, 217, 160, 0.5)';
      ctx.lineWidth = Math.max(1, r * 0.08);
      for (const f of [-0.45, -0.1, 0.3]) {
        ctx.beginPath();
        ctx.ellipse(0, r * f, r * 0.96, r * 0.16, 0, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.strokeStyle = 'rgba(238, 241, 245, 0.55)';
      ctx.lineWidth = Math.max(1.5, r * 0.05);
      ctx.beginPath();
      ctx.ellipse(0, 0, r * 1.45, r * 0.32, -0.12, 0, Math.PI * 2);
      ctx.stroke();
      break;
    case 'lava':
      g.addColorStop(0, '#ffdf6b');
      g.addColorStop(0.5, '#ff6a2a');
      g.addColorStop(1, '#4a0e02');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(0, 0, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = 'rgba(255, 223, 107, 0.8)';
      ctx.lineWidth = Math.max(1, r * 0.06);
      ctx.beginPath();
      ctx.moveTo(-r * 0.6, -r * 0.2);
      ctx.lineTo(-r * 0.1, r * 0.1);
      ctx.lineTo(r * 0.4, -r * 0.3);
      ctx.stroke();
      break;
    case 'ice':
      g.addColorStop(0, '#eaf7ff');
      g.addColorStop(0.6, '#9fc6e8');
      g.addColorStop(1, '#3d6a94');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(0, 0, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.85)';
      ctx.beginPath();
      ctx.ellipse(0, -r * 0.72, r * 0.55, r * 0.22, 0, 0, Math.PI * 2);
      ctx.fill();
      break;
    case 'jungle':
      g.addColorStop(0, '#b8ff9e');
      g.addColorStop(0.55, '#3f9e4d');
      g.addColorStop(1, '#0e3d1e');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(0, 0, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = 'rgba(238, 241, 245, 0.45)';
      ctx.lineWidth = Math.max(1, r * 0.09);
      ctx.beginPath();
      ctx.ellipse(-r * 0.2, -r * 0.3, r * 0.5, r * 0.18, 0.4, 0, Math.PI * 2);
      ctx.stroke();
      break;
    case 'ocean':
      g.addColorStop(0, '#9fdcff');
      g.addColorStop(0.55, '#2b7fc4');
      g.addColorStop(1, '#0a2c4a');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(0, 0, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.55)';
      ctx.beginPath();
      ctx.ellipse(r * 0.1, -r * 0.25, r * 0.42, r * 0.14, -0.3, 0, Math.PI * 2);
      ctx.fill();
      break;
    case 'rocky':
      g.addColorStop(0, '#d8a077');
      g.addColorStop(0.6, '#8a5a3c');
      g.addColorStop(1, '#3c1f12');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(0, 0, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(60, 31, 18, 0.7)';
      for (const [cx, cy, cr] of [[-0.3, 0.2, 0.18], [0.35, -0.25, 0.13], [0.1, 0.45, 0.1]]) {
        ctx.beginPath();
        ctx.arc(r * cx, r * cy, r * cr, 0, Math.PI * 2);
        ctx.fill();
      }
      break;
    case 'station':
      ctx.strokeStyle = '#c8d6ea';
      ctx.lineWidth = Math.max(2, r * 0.08);
      ctx.beginPath();
      ctx.arc(0, 0, r, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.55, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = PALETTE.amber;
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2 + game.time * 0.15;
        ctx.beginPath();
        ctx.arc(Math.cos(a) * r * 0.78, Math.sin(a) * r * 0.78, Math.max(1.5, r * 0.06), 0, Math.PI * 2);
        ctx.fill();
      }
      break;
    case 'xeno':
      g.addColorStop(0, '#e9d5ff');
      g.addColorStop(0.55, '#9d4edd');
      g.addColorStop(1, '#2d0a4e');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(0, 0, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = 'rgba(233, 213, 255, 0.9)';
      ctx.lineWidth = Math.max(1, r * 0.05);
      ctx.beginPath();
      ctx.moveTo(-r * 0.5, r * 0.4);
      ctx.lineTo(0, -r * 0.7);
      ctx.lineTo(r * 0.5, r * 0.4);
      ctx.closePath();
      ctx.stroke();
      break;
    case 'artifact':
      g.addColorStop(0, '#8d99ae');
      g.addColorStop(0.6, '#2b2d42');
      g.addColorStop(1, '#0a0a12');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(0, 0, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = PALETTE.violet;
      ctx.lineWidth = Math.max(1.5, r * 0.07);
      ctx.strokeRect(-r * 0.22, -r * 0.55, r * 0.44, r * 1.1);
      break;
    default: // wreck
      g.addColorStop(0, '#6c757d');
      g.addColorStop(0.6, '#343a40');
      g.addColorStop(1, '#0d0d0d');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(0, 0, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = 'rgba(255, 107, 94, 0.8)';
      ctx.lineWidth = Math.max(1, r * 0.05);
      ctx.beginPath();
      ctx.moveTo(-r * 0.7, 0);
      ctx.lineTo(r * 0.7, 0);
      ctx.moveTo(0, -r * 0.5);
      ctx.lineTo(r * 0.3, r * 0.5);
      ctx.stroke();
      break;
  }
  // Survey ring.
  ctx.strokeStyle = w.surveyed ? PALETTE.cyan : 'rgba(238, 241, 245, 0.35)';
  ctx.lineWidth = 1.5;
  ctx.setLineDash(w.surveyed ? [] : [4, 4]);
  ctx.beginPath();
  ctx.arc(0, 0, r + 8, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.restore();
}

// World labels (name + revealed-anomaly diamonds) are painted in a second
// pass, after the ship and pirate: a label must never be struck through by
// the scan ring or hidden under the ship's arrow — it reads in full.
function drawPlanetLabels(ctx, game, w) {
  const p = w2s(game, w.x, w.y);
  const z = game.camera.zoom;
  const r = Math.max(3, w.r * z);
  if (p.x < -r - 80 || p.x > CANVAS_W + r + 80 || p.y < -r - 80 || p.y > CANVAS_H + r + 80) return;
  if (!inHudPanel(game, p.x, p.y - r - 14)) {
    ctx.font = `bold ${Math.max(11, 13 * z)}px system-ui, sans-serif`;
    const label = `${w.surveyed ? '✓ ' : ''}${w.name}`;
    const tw = ctx.measureText(label).width;
    // A name centred off-frame would read half-cut: drop it instead of
    // painting a clipped label at the edge.
    if (p.x - tw / 2 >= 0 && p.x + tw / 2 <= CANVAS_W) {
      ctx.textAlign = 'center';
      ctx.fillStyle = w.surveyed ? PALETTE.cyan : PALETTE.text;
      ctx.fillText(label, p.x, p.y - r - 14);
    }
  }
  // Revealed anomalies: diamond markers with labels. The diamonds sit
  // low-right of the world (0.45 rad), clear of the name line above and of
  // the neighbour up-right — the old -0.9 rad put the diamond on the name's
  // last letters at map zoom and ran long labels into the next world.
  w.anomalies.forEach((a, i) => {
    if (!a.revealed) return;
    const ang = 0.45 + i * 0.9;
    const ax = p.x + Math.cos(ang) * (r + 26);
    const ay = p.y + Math.sin(ang) * (r + 26);
    ctx.fillStyle = PALETTE.gold;
    ctx.save();
    ctx.translate(ax, ay);
    ctx.rotate(Math.PI / 4);
    ctx.fillRect(-4, -4, 8, 8);
    ctx.restore();
    if (!inHudPanel(game, ax + 50, ay + 4)) {
      ctx.font = '11px system-ui, sans-serif';
      const tw = ctx.measureText(a.label).width;
      // Dark tag behind the label so it reads over bright planet discs too.
      ctx.fillStyle = 'rgba(5, 7, 15, 0.72)';
      ctx.fillRect(ax + 6, ay - 8, tw + 6, 15);
      ctx.fillStyle = PALETTE.gold;
      ctx.textAlign = 'left';
      ctx.fillText(a.label, ax + 9, ay + 4);
    }
  });
}

function drawShipShape(ctx, x, y, angle, color, scale) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.scale(scale, scale);
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(16, 0);
  ctx.lineTo(-10, -9);
  ctx.lineTo(-5, 0);
  ctx.lineTo(-10, 9);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function drawSlingArc(ctx, game) {
  const ship = game.ship;
  let px = ship.x;
  let py = ship.y;
  let vx = ship.vx;
  let vy = ship.vy;
  ctx.save();
  ctx.strokeStyle = 'rgba(126, 231, 255, 0.65)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  const start = w2s(game, px, py);
  ctx.moveTo(start.x, start.y);
  for (let i = 0; i < 32; i++) {
    const dt = 0.12;
    for (const w of game.worlds) {
      if (w.kind !== 'gas' && w.kind !== 'xeno') continue;
      const dx = w.x - px;
      const dy = w.y - py;
      const d = Math.hypot(dx, dy);
      const band = w.r + TUNE.slingBand;
      if (d < band && d > w.r + 6) {
        const s = 1 - d / band;
        vx += (-dy / d) * TUNE.slingBoost * s * dt + (dx / d) * 42 * s * dt;
        vy += (dx / d) * TUNE.slingBoost * s * dt + (dy / d) * 42 * s * dt;
      }
    }
    px += vx * dt;
    py += vy * dt;
    const s = w2s(game, px, py);
    ctx.lineTo(s.x, s.y);
  }
  ctx.stroke();
  ctx.restore();
}

export function draw(game) {
  const canvas = game.canvas;
  const ctx = canvas.getContext('2d');
  const cam = game.camera;
  const z = cam.zoom;
  ctx.fillStyle = PALETTE.bg;
  ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);

  // Starfield (parallax 0.35) and nebulae.
  for (const s of game.stars) {
    const scrX = (((s.x - cam.x * 0.35) % WORLD_W) + WORLD_W) % WORLD_W / WORLD_W * CANVAS_W;
    const scrY = (((s.y - cam.y * 0.35) % WORLD_H) + WORLD_H) % WORLD_H / WORLD_H * CANVAS_H;
    const a = 0.35 + 0.3 * Math.abs(Math.sin(game.time * 0.7 + s.tw));
    ctx.globalAlpha = a;
    ctx.fillStyle = s.warm ? '#ffd9a0' : '#dfe9ff';
    ctx.beginPath();
    ctx.arc(scrX, scrY, s.r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  for (const n of game.nebulas) {
    const p = w2s(game, n.x, n.y);
    const r = n.r * z;
    const g = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, r);
    g.addColorStop(0, `hsla(${n.hue}, 70%, 45%, 0.20)`);
    g.addColorStop(1, 'hsla(0, 0%, 0%, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(p.x, p.y, r, 0, Math.PI * 2);
    ctx.fill();
  }

  // System labels, drawn only when they sit clear inside the frame.
  ctx.font = 'bold 20px system-ui, sans-serif';
  ctx.textAlign = 'center';
  for (const s of SYSTEMS) {
    const p = w2s(game, s.cx, s.cy - 260);
    if (p.x < 60 || p.x > CANVAS_W - 60 || p.y < 130 || p.y > CANVAS_H - 20) continue;
    ctx.fillStyle = 'rgba(159, 178, 204, 0.5)';
    ctx.fillText(s.name, p.x, p.y);
  }

  // Route line to the autopilot target.
  if (game.route) {
    const t = game.worlds.find((w) => w.id === game.route);
    if (t) {
      const a = w2s(game, game.ship.x, game.ship.y);
      const b = w2s(game, t.x, t.y);
      ctx.strokeStyle = 'rgba(126, 231, 255, 0.7)';
      ctx.lineWidth = 2;
      ctx.setLineDash([8, 6]);
      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      ctx.lineTo(b.x, b.y);
      ctx.stroke();
      ctx.setLineDash([]);
    }
  }

  drawSlingArc(ctx, game);
  for (const w of game.worlds) drawPlanet(ctx, game, w);

  // Scan ring around the ship.
  if (game.scan.active) {
    const s = w2s(game, game.ship.x, game.ship.y);
    ctx.strokeStyle = 'rgba(126, 231, 255, 0.9)';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(s.x, s.y, game.scan.ring * z, 0, Math.PI * 2);
    ctx.stroke();
    const t = game.scan.targetId ? game.worlds.find((w) => w.id === game.scan.targetId) : null;
    if (t) {
      const tp = w2s(game, t.x, t.y);
      ctx.strokeStyle = PALETTE.gold;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(tp.x, tp.y, (t.r + 14) * z, -Math.PI / 2, -Math.PI / 2 + t.progress * Math.PI * 2);
      ctx.stroke();
    }
  }

  // Pirate skiff + trail.
  const p = game.pirate;
  if (p.state !== 'dormant') {
    const pp = w2s(game, p.x, p.y);
    const ang = Math.atan2(game.ship.y - p.y, game.ship.x - p.x);
    ctx.strokeStyle = 'rgba(255, 107, 94, 0.5)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(pp.x - Math.cos(ang) * 26, pp.y - Math.sin(ang) * 26);
    ctx.lineTo(pp.x, pp.y);
    ctx.stroke();
    drawShipShape(ctx, pp.x, pp.y, ang, '#ff6b5e', 1.1);
    ctx.font = 'bold 12px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ff6b5e';
    ctx.fillText('REDFANG', pp.x, pp.y - 20);
  }

  // The ship, with engine flame and speed lines.
  const sp = w2s(game, game.ship.x, game.ship.y);
  const shipSpeed = Math.hypot(game.ship.vx, game.ship.vy);
  if (shipSpeed > 420) {
    ctx.strokeStyle = 'rgba(126, 231, 255, 0.5)';
    ctx.lineWidth = 1.5;
    const back = Math.atan2(game.ship.vy, game.ship.vx) + Math.PI;
    for (let i = 0; i < 5; i++) {
      const off = (i - 2) * 9;
      const ox = Math.cos(back + Math.PI / 2) * off;
      const oy = Math.sin(back + Math.PI / 2) * off;
      ctx.beginPath();
      ctx.moveTo(sp.x + ox, sp.y + oy);
      ctx.lineTo(sp.x + ox + Math.cos(back) * 34, sp.y + oy + Math.sin(back) * 34);
      ctx.stroke();
    }
  }
  if (game.ship.thrusting) {
    ctx.save();
    ctx.translate(sp.x, sp.y);
    ctx.rotate(game.ship.angle);
    ctx.fillStyle = '#ffb347';
    ctx.beginPath();
    ctx.moveTo(-10, -5);
    ctx.lineTo(-10 - 14 - Math.random() * 0, -2);
    ctx.lineTo(-10 - 14, 0);
    ctx.lineTo(-10 - 14, 2);
    ctx.lineTo(-10, 5);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }
  drawShipShape(ctx, sp.x, sp.y, game.ship.angle, '#eaf6ff', 1);
  ctx.font = 'bold 12px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillStyle = PALETTE.cyan;
  ctx.fillText('S.V. KESTREL', sp.x, sp.y - 22);

  // World labels last (before the HUD): names + anomaly diamonds sit on top
  // of the scan ring, the pirate and the ship's arrow, so they read in full.
  for (const w of game.worlds) drawPlanetLabels(ctx, game, w);

  drawHud(ctx, game);
  drawBanner(ctx, game);
  if (game.screen === 'title') drawTitle(ctx, game);
  if (game.screen === 'paused') drawPaused(ctx, game);
  if (game.screen === 'complete') drawEnd(ctx, game, true);
  if (game.screen === 'stranded') drawEnd(ctx, game, false);
}

function chip(ctx, x, y, label, value, color) {
  ctx.font = 'bold 12px system-ui, sans-serif';
  const w = ctx.measureText(`${label} ${value}`).width + 18;
  ctx.fillStyle = 'rgba(8, 14, 28, 0.85)';
  ctx.fillRect(x, y, w, 26);
  ctx.strokeStyle = 'rgba(255,255,255,0.22)';
  ctx.strokeRect(x + 0.5, y + 0.5, w, 26);
  ctx.fillStyle = PALETTE.dim;
  ctx.textAlign = 'left';
  ctx.fillText(label, x + 9, y + 18);
  ctx.fillStyle = color || PALETTE.text;
  ctx.fillText(value, x + 9 + ctx.measureText(`${label} `).width, y + 18);
  return w;
}

function drawHud(ctx, game) {
  // Top bar: fuel, hull, clock, survey, system, speed.
  ctx.fillStyle = PALETTE.panel;
  ctx.fillRect(0, 0, CANVAS_W, 64);
  ctx.strokeStyle = PALETTE.panelEdge;
  ctx.beginPath();
  ctx.moveTo(0, 64.5);
  ctx.lineTo(CANVAS_W, 64.5);
  ctx.stroke();
  ctx.font = 'bold 19px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillStyle = PALETTE.text;
  ctx.fillText('REDFANG SURVEYOR', 14, 26);
  ctx.font = '12px system-ui, sans-serif';
  ctx.fillStyle = PALETTE.dim;
  ctx.fillText(`Sector Deepfield · ${systemOf(game, game.ship.x, game.ship.y).name}`, 14, 46);

  let x = 250;
  ctx.font = 'bold 12px system-ui, sans-serif';
  ctx.fillStyle = PALETTE.dim;
  ctx.fillText('FUEL', x, 22);
  bar(ctx, x, 28, 130, 12, game.fuel / game.fuelMax, game.fuel < 25 ? PALETTE.red : PALETTE.amber);
  ctx.fillStyle = PALETTE.text;
  ctx.fillText(`${game.fuel.toFixed(1)}`, x + 136, 40);
  x = 430;
  ctx.fillStyle = PALETTE.dim;
  ctx.fillText('HULL', x, 22);
  bar(ctx, x, 28, 110, 12, game.hull / game.hullMax, game.hull < 30 ? PALETTE.red : PALETTE.green);
  ctx.fillStyle = PALETTE.text;
  ctx.fillText(`${Math.ceil(game.hull)}%`, x + 116, 40);

  // Resource economy, prominent: credits big, He-3 / Ti / Xeno as labeled chips.
  x = 590;
  ctx.font = 'bold 17px system-ui, sans-serif';
  ctx.fillStyle = PALETTE.gold;
  ctx.fillText(`CR ${fmtCredits(game.credits)}`, x, 30);
  ctx.font = 'bold 12px system-ui, sans-serif';
  ctx.fillStyle = PALETTE.cyan;
  ctx.fillText(`He-3 ${game.res.he3}`, x, 50);
  ctx.fillStyle = '#d8a077';
  ctx.fillText(`Ti ${game.res.ti}`, x + 62, 50);
  ctx.fillStyle = '#c77dff';
  ctx.fillText(`Xeno ${game.res.xeno}`, x + 112, 50);

  x = 800;
  ctx.font = 'bold 15px system-ui, sans-serif';
  ctx.fillStyle = PALETTE.text;
  ctx.fillText(`SURVEY ${game.surveyedCount}/12`, x, 30);
  ctx.font = '12px system-ui, sans-serif';
  ctx.fillStyle = PALETTE.dim;
  ctx.fillText(`TIME ${fmtClock(game.time)} · ${Math.round(game.shipSpeed || 0)} px/s`, x, 50);

  // Solar-flare countdown, prominent: always visible, loud when it matters.
  const fc = flareCountdown(game);
  if (fc) {
    const label = `${fc.label} ${fmtClock(fc.seconds)}`;
    ctx.font = 'bold 15px system-ui, sans-serif';
    const w = ctx.measureText(label).width + 22;
    const fx = CANVAS_W - w - 14;
    ctx.fillStyle = fc.kind === 'danger' ? 'rgba(120, 16, 8, 0.9)' : fc.kind === 'warn' ? 'rgba(120, 84, 8, 0.9)' : 'rgba(8, 14, 28, 0.85)';
    ctx.fillRect(fx, 12, w, 40);
    ctx.strokeStyle = fc.kind === 'idle' ? 'rgba(255,255,255,0.22)' : PALETTE.amber;
    ctx.lineWidth = fc.kind === 'idle' ? 1 : 2;
    ctx.strokeRect(fx + 0.5, 12.5, w, 40);
    ctx.fillStyle = fc.kind === 'idle' ? PALETTE.dim : PALETTE.amber;
    ctx.textAlign = 'left';
    ctx.fillText(label, fx + 11, 38);
  }

  // REDFANG tracker: name + distance + status + intent, its own panel.
  const ps = pirateStatus(game);
  const ty = 72;
  ctx.fillStyle = 'rgba(40, 8, 6, 0.88)';
  ctx.fillRect(14, ty, 430, 34);
  ctx.strokeStyle = '#ff6b5e';
  ctx.lineWidth = 1.5;
  ctx.strokeRect(14.5, ty + 0.5, 430, 34);
  ctx.font = 'bold 14px system-ui, sans-serif';
  ctx.fillStyle = '#ff8a7a';
  ctx.textAlign = 'left';
  const distTxt = ps.dist === null ? '—' : `${ps.dist}m`;
  ctx.fillText(`REDFANG  ·  ${distTxt}  ·  ${ps.status}`, 24, ty + 22);
  ctx.font = '12px system-ui, sans-serif';
  ctx.fillStyle = PALETTE.dim;
  ctx.fillText(ps.intent, 460, ty + 22);

  // Discovery log, bottom-left: title plus every line inside the panel.
  // Up to 6 lines: the discovery frame tallies its score on a sixth line.
  const logs = game.log.slice(-6);
  const lineH = 20;
  const panelH = 10 + 22 + logs.length * lineH + 10;
  const panelY = CANVAS_H - 14 - panelH;
  ctx.fillStyle = PALETTE.panel;
  ctx.fillRect(14, panelY, 470, panelH);
  ctx.strokeStyle = PALETTE.panelEdge;
  ctx.strokeRect(14.5, panelY + 0.5, 470, panelH);
  ctx.font = 'bold 11px system-ui, sans-serif';
  ctx.fillStyle = PALETTE.cyan;
  ctx.textAlign = 'left';
  ctx.fillText('EXPEDITION LOG', 24, panelY + 24);
  ctx.font = '12px system-ui, sans-serif';
  logs.forEach((l, i) => {
    ctx.fillStyle = i === logs.length - 1 ? PALETTE.text : PALETTE.dim;
    ctx.fillText(`SOL ${fmtClock(l.t)} — ${l.text}`, 24, panelY + 24 + (i + 1) * lineH);
  });

  // Scan readout, bottom-centre.
  const readout = scanReadout(game);
  ctx.font = 'bold 13px system-ui, sans-serif';
  const rw = ctx.measureText(readout).width + 24;
  ctx.fillStyle = game.scan.active ? 'rgba(8, 40, 52, 0.9)' : PALETTE.panel;
  ctx.fillRect(CANVAS_W / 2 - rw / 2, CANVAS_H - 34, rw, 26);
  ctx.strokeStyle = game.scan.active ? PALETTE.cyan : PALETTE.panelEdge;
  ctx.strokeRect(CANVAS_W / 2 - rw / 2 + 0.5, CANVAS_H - 33.5, rw, 26);
  ctx.fillStyle = game.scan.active ? PALETTE.cyan : PALETTE.dim;
  ctx.textAlign = 'center';
  ctx.fillText(readout, CANVAS_W / 2, CANVAS_H - 16);

  // Minimap, bottom-right.
  const mw = 220;
  const mh = 124;
  const mx = CANVAS_W - mw - 14;
  const my = CANVAS_H - mh - 14;
  ctx.fillStyle = PALETTE.panel;
  ctx.fillRect(mx, my, mw, mh);
  ctx.strokeStyle = PALETTE.panelEdge;
  ctx.strokeRect(mx + 0.5, my + 0.5, mw, mh);
  ctx.font = 'bold 10px system-ui, sans-serif';
  ctx.fillStyle = PALETTE.dim;
  ctx.textAlign = 'left';
  ctx.fillText('STAR CHART', mx + 8, my + 14);
  const sx = (wx) => mx + 8 + (wx / WORLD_W) * (mw - 16);
  const sy = (wy) => my + 20 + (wy / WORLD_H) * (mh - 28);
  for (const n of game.nebulas) {
    ctx.fillStyle = 'rgba(120, 90, 200, 0.18)';
    ctx.beginPath();
    ctx.ellipse(sx(n.x), sy(n.y), (n.r / WORLD_W) * (mw - 16), (n.r / WORLD_H) * (mh - 28), 0, 0, Math.PI * 2);
    ctx.fill();
  }
  for (const w of game.worlds) {
    ctx.fillStyle = w.surveyed ? PALETTE.cyan : 'rgba(238, 241, 245, 0.75)';
    ctx.beginPath();
    ctx.arc(sx(w.x), sy(w.y), w.surveyed ? 3.5 : 2.5, 0, Math.PI * 2);
    ctx.fill();
  }
  if (game.pirate.state !== 'dormant') {
    ctx.fillStyle = '#ff6b5e';
    ctx.beginPath();
    ctx.arc(sx(game.pirate.x), sy(game.pirate.y), 3.5, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = '#ffffff';
  ctx.save();
  ctx.translate(sx(game.ship.x), sy(game.ship.y));
  ctx.rotate(game.ship.angle);
  ctx.beginPath();
  ctx.moveTo(5, 0);
  ctx.lineTo(-4, -3.5);
  ctx.lineTo(-4, 3.5);
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  // Context hints.
  if (game.scooping) {
    ctx.font = 'bold 12px system-ui, sans-serif';
    ctx.fillStyle = PALETTE.green;
    ctx.textAlign = 'center';
    ctx.fillText('SCOOPING HELIUM — fuel rising' + (game.heating ? ' · TOO DEEP, HULL HEAT!' : ''), CANVAS_W / 2, 118);
  } else if (game.docked) {
    ctx.font = 'bold 12px system-ui, sans-serif';
    ctx.fillStyle = PALETTE.green;
    ctx.textAlign = 'center';
    ctx.fillText('DOCKED AT MERIDIAN DEPOT — refuelling', CANVAS_W / 2, 118);
  }
}

function drawBanner(ctx, game) {
  const b = game.banner;
  if (!b) return;
  const left = b.until - game.time;
  if (left <= 0) return;
  const alpha = Math.min(1, left);
  ctx.save();
  ctx.globalAlpha = alpha;
  const big = b.kind === 'gold' || b.kind === 'danger';
  ctx.font = `bold ${big ? 40 : 26}px system-ui, sans-serif`;
  ctx.textAlign = 'center';
  const col = b.kind === 'gold' ? PALETTE.gold : b.kind === 'danger' ? '#ff6b5e' : b.kind === 'warn' ? PALETTE.amber : PALETTE.cyan;
  ctx.shadowColor = 'rgba(0,0,0,0.9)';
  ctx.shadowBlur = 12;
  ctx.fillStyle = col;
  ctx.fillText(b.text, CANVAS_W / 2, big ? 230 : 180);
  if (b.sub) {
    ctx.font = '18px system-ui, sans-serif';
    ctx.fillStyle = PALETTE.text;
    ctx.fillText(b.sub, CANVAS_W / 2, big ? 262 : 208);
  }
  ctx.restore();
}

function overlay(ctx) {
  ctx.fillStyle = 'rgba(3, 5, 10, 0.78)';
  ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
}

function drawTitle(ctx, game) {
  overlay(ctx);
  ctx.textAlign = 'center';
  ctx.fillStyle = PALETTE.text;
  ctx.font = 'bold 56px system-ui, sans-serif';
  ctx.fillText('REDFANG SURVEYOR', CANVAS_W / 2, 210);
  ctx.font = 'bold 24px system-ui, sans-serif';
  ctx.fillStyle = PALETTE.gold;
  ctx.fillText('— 12 Worlds —', CANVAS_W / 2, 250);
  ctx.font = '19px system-ui, sans-serif';
  ctx.fillStyle = PALETTE.text;
  ctx.fillText('Outrun REDFANG. Survey 12 worlds before the flares find you.', CANVAS_W / 2, 296);
  ctx.font = '16px system-ui, sans-serif';
  ctx.fillStyle = PALETTE.dim;
  const lines = [
    'W / ↑ thrust · A D / ← → steer · S / ↓ brake · E or hold SPACE scan',
    'Click a world to autopilot there · P pause · M mute',
    'Scoop fuel at gas giants · refuel safe at Meridian depot · hide in nebulae',
    'Scan each world to 100% — anomalies pay in credits, Helium-3, Titanium, Xenocrystal',
  ];
  lines.forEach((l, i) => ctx.fillText(l, CANVAS_W / 2, 350 + i * 28));
  ctx.font = 'bold 20px system-ui, sans-serif';
  ctx.fillStyle = PALETTE.cyan;
  ctx.fillText('Press ENTER or click to launch', CANVAS_W / 2, 500);
  if (game.best > 0) {
    ctx.font = '16px system-ui, sans-serif';
    ctx.fillStyle = PALETTE.dim;
    ctx.fillText(`Best score: ${fmtCredits(game.best)}`, CANVAS_W / 2, 536);
  }
}

function drawPaused(ctx) {
  overlay(ctx);
  ctx.textAlign = 'center';
  ctx.fillStyle = PALETTE.text;
  ctx.font = 'bold 44px system-ui, sans-serif';
  ctx.fillText('PAUSED', CANVAS_W / 2, 340);
  ctx.font = '18px system-ui, sans-serif';
  ctx.fillStyle = PALETTE.dim;
  ctx.fillText('Press P to resume', CANVAS_W / 2, 380);
}

function drawEnd(ctx, game, won) {
  overlay(ctx);
  ctx.textAlign = 'center';
  ctx.fillStyle = won ? PALETTE.gold : '#ff6b5e';
  ctx.font = 'bold 48px system-ui, sans-serif';
  ctx.fillText(won ? 'SURVEY COMPLETE!' : 'STRANDED', CANVAS_W / 2, 240);
  ctx.fillStyle = PALETTE.text;
  ctx.font = '20px system-ui, sans-serif';
  ctx.fillText(won ? `12/12 worlds charted in ${fmtClock(game.time)}` : `${game.surveyedCount}/12 worlds charted — the KESTREL is lost`, CANVAS_W / 2, 288);
  ctx.font = '18px system-ui, sans-serif';
  ctx.fillStyle = PALETTE.dim;
  ctx.fillText(`Score ${fmtCredits(game.score)}  ·  Credits ${fmtCredits(game.credits)}  ·  Xenocrystal ${game.res.xeno}  ·  Best ${fmtCredits(game.best)}`, CANVAS_W / 2, 330);
  ctx.font = 'bold 20px system-ui, sans-serif';
  ctx.fillStyle = PALETTE.cyan;
  ctx.fillText('Press R to fly again', CANVAS_W / 2, 400);
}
