// config.js — tuning, palette, and the survey data for Slingshot Surveyor.
// All numbers here are the game's own design: three star systems, twelve worlds,
// one pirate, scheduled solar flares, and the resource economy behind them.

export const CANVAS_W = 1280;
export const CANVAS_H = 720;
export const WORLD_W = 3840;
export const WORLD_H = 2160;

export const TUNE = {
  thrustAccel: 300, // px per second squared while thrusting
  turnRate: 3.4, // radians per second
  brakeDecel: 230, // px per second squared while braking
  damp: 0.05, // light drift damping per second, keeps space feeling like space
  maxSpeed: 560,
  thrustFuel: 5, // fuel per second of thrust
  brakeFuel: 1.5, // fuel per second of braking
  scanFuel: 0.5, // fuel per second while the scanner runs
  scanRate: 0.34, // survey progress per second inside scan range
  scanSlow: 0.45, // speed multiplier while scanning
  scanRangePad: 140, // extra pixels past a world's radius where scanning works
  scoopRate: 9, // fuel per second inside a gas giant's scoop band
  scoopHeat: 2.5, // hull per second lost when scooping too deep
  depotRate: 16, // fuel per second at a station depot
  reserveHe3: 8, // Helium-3 spent by the one emergency reserve
  reserveFuel: 30, // fuel the reserve buys
  flareWarnLead: 20, // seconds of warning before a flare goes active
  flareActive: 20, // seconds a flare stays active
  flareHull: 1.2, // hull per second during a flare outside a nebula
  pirateSpeed: 300,
  pirateRamHull: 12,
  pirateSteal: 0.15, // fraction of credits stolen on a ram
  pirateRamRange: 58,
  pirateLoseRange: 820, // pirate gives up past this distance
  slingBand: 150, // extra pixels past a world's radius where gravity bends flight
  slingBoost: 150, // tangential acceleration inside the band
  slingCooldown: 4, // seconds before the next slingshot banner can fire
  logKeep: 30,
};

export const FLARE_SCHEDULE = [
  { warnAt: 75, startAt: 95, endAt: 115 },
  { warnAt: 195, startAt: 215, endAt: 235 },
  { warnAt: 255, startAt: 275, endAt: 295 },
];

export const PALETTE = {
  bg: '#05070f',
  panel: 'rgba(8, 14, 28, 0.82)',
  panelEdge: '#2b3d5c',
  text: '#eef1f5',
  dim: '#9fb2cc',
  cyan: '#7ee7ff',
  amber: '#ffd166',
  gold: '#ffcf4d',
  green: '#b8ff9e',
  red: '#ff6b5e',
  orange: '#ff9a3d',
  violet: '#b78cff',
};

export const SYSTEMS = [
  { id: 'helios', name: 'HELIOS REACH', cx: 800, cy: 650, tint: '#3d6fb4' },
  { id: 'shallows', name: 'THE SHALLOWS', cx: 2050, cy: 900, tint: '#2b8a7a' },
  { id: 'rim', name: 'THE FAR RIM', cx: 3250, cy: 1500, tint: '#8a3d6b' },
];

// Twelve survey targets. kind drives how a world is painted and what it does:
// station = safe depot refuel, gas = scoopable + slingshot, the rest are survey
// targets with hidden anomalies that only a scan reveals.
export const WORLDS = [
  { id: 'vesta', name: 'VESTA PRIME', system: 'helios', kind: 'rocky', x: 640, y: 520, r: 46,
    yield: { credits: 120, he3: 0, ti: 6, xeno: 0 },
    anomalies: [
      { label: 'Titanium seam', bonus: { credits: 0, he3: 0, ti: 8, xeno: 0 } },
      { label: 'Fuel cache', bonus: { credits: 60, he3: 0, ti: 0, xeno: 0 } },
    ] },
  { id: 'kepler', name: 'KEPLER-442b', system: 'helios', kind: 'jungle', x: 960, y: 470, r: 54,
    yield: { credits: 150, he3: 0, ti: 0, xeno: 1 },
    anomalies: [
      { label: 'Xenocrystal sprout', bonus: { credits: 0, he3: 0, ti: 0, xeno: 1 } },
      { label: 'Ancient marker', bonus: { credits: 90, he3: 0, ti: 0, xeno: 0 } },
    ] },
  { id: 'meridian', name: 'MERIDIAN STATION', system: 'helios', kind: 'station', x: 820, y: 780, r: 42,
    yield: { credits: 80, he3: 0, ti: 0, xeno: 0 },
    anomalies: [
      { label: 'Depot manifest', bonus: { credits: 50, he3: 0, ti: 0, xeno: 0 } },
    ] },
  { id: 'solace', name: 'SOLACE MOON', system: 'helios', kind: 'ice', x: 590, y: 800, r: 34,
    yield: { credits: 100, he3: 6, ti: 0, xeno: 0 },
    anomalies: [
      { label: 'Helium-3 pocket', bonus: { credits: 0, he3: 8, ti: 0, xeno: 0 } },
    ] },
  { id: 'emberfall', name: 'EMBERFALL', system: 'shallows', kind: 'lava', x: 1830, y: 790, r: 48,
    yield: { credits: 180, he3: 0, ti: 10, xeno: 0 },
    anomalies: [
      { label: 'Magma titanium', bonus: { credits: 0, he3: 0, ti: 10, xeno: 0 } },
      { label: 'Obsidian cache', bonus: { credits: 120, he3: 0, ti: 0, xeno: 0 } },
    ] },
  { id: 'glacies', name: 'GLACIES', system: 'shallows', kind: 'ice', x: 2160, y: 750, r: 44,
    yield: { credits: 140, he3: 10, ti: 0, xeno: 0 },
    anomalies: [
      { label: 'Helium-3 vent', bonus: { credits: 0, he3: 10, ti: 0, xeno: 0 } },
    ] },
  { id: 'thaleia', name: 'THALEIA', system: 'shallows', kind: 'ocean', x: 2040, y: 1060, r: 56,
    yield: { credits: 200, he3: 0, ti: 0, xeno: 2 },
    anomalies: [
      { label: 'Xenocrystal reef', bonus: { credits: 0, he3: 0, ti: 0, xeno: 2 } },
      { label: 'Deep current', bonus: { credits: 100, he3: 0, ti: 0, xeno: 0 } },
    ] },
  { id: 'kestrel', name: 'KESTREL GATE', system: 'shallows', kind: 'gas', x: 2300, y: 970, r: 80,
    yield: { credits: 160, he3: 12, ti: 0, xeno: 0 },
    anomalies: [
      { label: 'Ring ice', bonus: { credits: 0, he3: 8, ti: 0, xeno: 0 } },
    ] },
  { id: 'nyx', name: 'NYX PRIME', system: 'rim', kind: 'xeno', x: 3040, y: 1370, r: 50,
    yield: { credits: 260, he3: 0, ti: 0, xeno: 3 },
    anomalies: [
      { label: 'Xenocrystal vein', bonus: { credits: 0, he3: 0, ti: 0, xeno: 3 } },
      { label: 'Crystal cache', bonus: { credits: 200, he3: 0, ti: 0, xeno: 0 } },
    ] },
  { id: 'vortex', name: 'VORTEX', system: 'rim', kind: 'gas', x: 3360, y: 1440, r: 96,
    yield: { credits: 220, he3: 16, ti: 0, xeno: 0 },
    anomalies: [
      { label: 'Storm helium', bonus: { credits: 0, he3: 12, ti: 0, xeno: 0 } },
    ] },
  { id: 'obsidian', name: 'OBSIDIAN', system: 'rim', kind: 'artifact', x: 3170, y: 1690, r: 42,
    yield: { credits: 300, he3: 0, ti: 0, xeno: 1 },
    anomalies: [
      { label: 'Ancient artifact', bonus: { credits: 250, he3: 0, ti: 0, xeno: 1 } },
    ] },
  { id: 'dreadnought', name: 'DREADNOUGHT WRECK', system: 'rim', kind: 'wreck', x: 3460, y: 1630, r: 46,
    yield: { credits: 340, he3: 0, ti: 0, xeno: 0 },
    anomalies: [
      { label: 'Wreck manifest', bonus: { credits: 200, he3: 0, ti: 0, xeno: 0 } },
      { label: 'Salvage titanium', bonus: { credits: 0, he3: 0, ti: 12, xeno: 0 } },
    ] },
];

// Nebulae double as pirate cover and solar-flare shelter.
export const NEBULAE = [
  { x: 1400, y: 520, r: 330, hue: 288 },
  { x: 2620, y: 1420, r: 390, hue: 190 },
  { x: 980, y: 1620, r: 300, hue: 160 },
];

export function worldById(id) {
  return WORLDS.find((w) => w.id === id) || null;
}

export function systemById(id) {
  return SYSTEMS.find((s) => s.id === id) || null;
}

export function emptyBonus() {
  return { credits: 0, he3: 0, ti: 0, xeno: 0 };
}
