// DIOBLO — Loka Kadhaton · global constants, palette, combat tuning.
//
// Every number that a designer would want to touch lives here. Nothing else in
// the codebase should own a magic constant that gameplay depends on.

export const W = 480;
export const H = 270;
export const STEP_MS = 1000 / 60;

// ── Isometry ───────────────────────────────────────────────────────────────
// 2:1 dimetric, the same scheme Diablo 1 used. A tile is TILE_W x TILE_H on
// screen; the wall face above it is WALL_H tall.
export const TILE_W = 20;
export const TILE_H = 10;
export const WALL_H = 26;

// Depth ordering: a tile at (x,y) is drawn after any tile with a smaller
// (x+y). Ties are broken by y so overlapping walls never z-fight.
export const DEPTH = {
  FLOOR: 0,
  DECAL: 1,
  PROP: 2,
  ENTITY: 3,
  OVERHEAD: 4,
  UI: 5,
};

// ── Shared pixel palette ───────────────────────────────────────────────────
// '.' and ' ' are always transparent. Keys are single characters so sprites can
// be authored as plain ASCII maps.
export const PAL = {
  '.': null,
  ' ': null,
  K: '#08080c', // outline
  k: '#1a1a22', // soft outline / shadow

  // stone / temple
  A: '#3b352c', // stone mid
  a: '#2a251f', // stone dark
  B: '#4d4639', // stone light
  b: '#5a5142', // stone highlight
  V: '#232019', // mortar / deep shadow
  v: '#6b6152', // worn stone

  // blood
  R: '#8e1f18', // blood dark
  r: '#bf3324', // blood
  r2: '#e04a30', // blood fresh
  q: '#5c110f', // dried blood

  // fire / torch
  o: '#ff9a3c',
  O: '#d1601a',
  y: '#f7d648',
  Y: '#fff6a8',
  t: '#ffb347',

  // gold
  P: '#c8a03c',
  L: '#f0d070',
  p: '#8a6a22',

  // bone / cloth
  w: '#cfc4a0',
  W: '#e8dfc0',
  s: '#6b5a3e',
  S: '#42351f',

  // cold / blue
  c: '#7fe8f2',
  C: '#2a8fb0',
  z: '#2b3a67', // indigo ai
  Z: '#41548c',
  E: '#7b6bb0',

  // poison / green
  g: '#4f8f42',
  G: '#2f5c2c',
  u: '#8b5a9c',
  U: '#5d7a4a',

  // skin
  e: '#c98f6a',
  E2: '#a06b48',
  h: '#f0c8a0',

  // metal
  m: '#c9d4e0',
  M: '#7a8698',
  i: '#5a6478',

  f: '#ffffff', // flash
  x: '#ff5c5c', // hit flash red
  n: '#2a1a1a', // very dark warm (hair, shroud shadow)
  N: '#141018', // near black
};

// ── Combat tuning ──────────────────────────────────────────────────────────
export const COMBAT = {
  baseCrit: 5,
  baseCritDmg: 50,
  invulnAfterHit: 22,      // frames of i-frames after taking a hit
  knockbackDecay: 0.86,
  critMult: 1.5,
  xpCurveBase: 42,         // xp needed for level 2
  xpCurveGrow: 1.34,       // per-level growth
  levelCap: 60,
  attackAnimFrames: 18,
  pickupRadius: 22,
  corpseFadeFrames: 600,
};

// ── Player movement ────────────────────────────────────────────────────────
export const MOVE = {
  speed: 3.4,              // tiles per second
  accel: 0.35,
  friction: 0.30,
  dashSpeed: 7.2,
  dashFrames: 13,
  dashCooldown: 34,
  radius: 0.34,            // collision radius in tiles
};

// ── Item rarity colours (mirrors data/items.js RARITY) ─────────────────────
export const RARITY_COLOR = {
  putih: '#d8d4c8',
  biru: '#5b8fd6',
  kuning: '#e0b93c',
  merah: '#c8402f',
  warisan: '#4fa060',
};

// ── Save keys ──────────────────────────────────────────────────────────────
export const SAVE_KEY = 'dioblo.save.v1';
export const SETTINGS_KEY = 'dioblo.settings.v1';

// ── Difficulty ─────────────────────────────────────────────────────────────
export const DIFFICULTIES = {
  ringan: { id: 'ringan', name: 'Ringan', dmgTaken: 0.6, dmgDealt: 1.0, xp: 1.25 },
  biasa: { id: 'biasa', name: 'Biasa', dmgTaken: 1.0, dmgDealt: 1.0, xp: 1.0 },
  berat: { id: 'berat', name: 'Berat', dmgTaken: 1.45, dmgDealt: 1.15, xp: 0.9 },
};

// ── Small math helpers ─────────────────────────────────────────────────────
export const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
export const lerp = (a, b, t) => a + (b - a) * t;
export const rand = (a, b) => a + Math.random() * (b - a);
export const randInt = (a, b) => Math.floor(a + Math.random() * (b - a + 1));
export const choice = (arr) => arr[Math.floor(Math.random() * arr.length)];
export const dist2 = (ax, ay, bx, by) => {
  const dx = ax - bx, dy = ay - by;
  return dx * dx + dy * dy;
};
export const dist = (ax, ay, bx, by) => Math.sqrt(dist2(ax, ay, bx, by));
export const sign = (v) => (v < 0 ? -1 : v > 0 ? 1 : 0);
