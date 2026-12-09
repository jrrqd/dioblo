import { paintedTile, drawPaintedProp } from './painted.js';
// DIOBLO — Loka Kadhaton · tile and sprite rendering.
//
// Tiles are pre-rendered once per biome into small canvases and blitted. A
// path-filled diamond per tile per frame is far too slow once a floor holds a
// few hundred visible tiles.
//
// Every biome ships a whole set of ground and wall variants, the way a
// hand-authored tile set does, so a large floor never reads as one repeating
// sheet. Nothing here may call Math.random: a mark has to land in the same
// spot on every run, or the dungeon would reshuffle itself on reload.

import { TILE_W, TILE_H, WALL_H, PAL } from './config.js';
import { makeCanvas, px, S } from './art.js';

const HW = TILE_W / 2;
const HH = TILE_H / 2;

// Variants per biome. A ground tile is drawn from the floor set, a wall block
// from the wall set.
export const FLOOR_VARIANTS = 24;
export const WALL_VARIANTS = 8;

// ---------------------------------------------------------------------------
// biome tile palettes
// ---------------------------------------------------------------------------

// Colours for the marks that break a tile up. The base palette above only
// covers the slab; these cover the dust, chips, moss and veins that make two
// tiles of the same biome look different.
const DETAIL_BASE = {
  dust: '#6b6152',
  dustDim: '#4c453a',
  chip: '#51493c',
  chipLit: '#6f6656',
  crack: '#1e1a15',
  crackLit: '#463f34',
  joint: '#28231d',
  jointLit: '#544b3e',
  scorch: '#14110d',
  soot: '#100e0a',
  soil: '#3a3129',
  soilLit: '#4d4238',
  grain: '#413830',
  grainLit: '#554a3e',
  root: '#463620',
  rootLit: '#68512e',
  rind: '#7c6430',
  rindLit: '#a3853f',
  moss: '#3a4a29',
  mossLit: '#557038',
  vein: '#5e7d73',
  veinLit: '#93bcae',
  sheen: 'rgba(140,190,180,0.16)',
  fungus: '#c6c0a2',
  fungusDark: '#8b8467',
  fleck: '#c8a03c',
  fleckLit: '#f0d070',
  scratch: '#6d5a30',
  wet: '#1d2b28',
  chain: '#5f6673',
  chainDark: '#383d47',
  banner: '#5c2424',
  bannerLit: '#7e3434',
  bannerDark: '#3a1414',
};

function detailOf(over) {
  return Object.assign({}, DETAIL_BASE, over);
}

export const BIOME_TILES = {
  reruntuhan_kuil: {
    name: 'reruntuhan_kuil',
    floor: ['#3b352c', '#38322a', '#403930', '#332e26'],
    floorCrack: '#2a251f',
    wallTop: '#4d4639',
    wallLeft: '#241f1a',
    wallRight: '#332d25',
    wallEdge: '#6b6152',
    fog: '#3a2f22',
    ambient: '#241f1a',
    // Ruined temple: cracked flagstones, fallen masonry, scorch, pale dust.
    detail: detailOf({
      dust: '#7e7466',
      dustDim: '#5b5346',
      chip: '#5f5646',
      chipLit: '#877c69',
      crack: '#211c16',
      crackLit: '#524939',
      joint: '#2a251e',
      jointLit: '#5d5443',
      scorch: '#17130e',
      soil: '#393126',
      soilLit: '#4d4437',
      grain: '#443a2f',
      grainLit: '#5a4e40',
      moss: '#3a4a2a',
      mossLit: '#546a38',
      chain: '#6e727c',
      chainDark: '#3a3f47',
      banner: '#5a2422',
      bannerLit: '#7c3532',
      bannerDark: '#381413',
    }),
  },
  goa_nangka: {
    name: 'goa_nangka',
    floor: ['#2f3326', '#2b2f23', '#343827', '#282c21'],
    floorCrack: '#1d2018',
    wallTop: '#3a3f2c',
    wallLeft: '#1e2118',
    wallRight: '#282c20',
    wallEdge: '#55603a',
    fog: '#22301f',
    ambient: '#1a1e16',
    // Jackfruit cave: damp earth, roots, jackfruit rind, wet moss.
    detail: detailOf({
      dust: '#5c6249',
      dustDim: '#414634',
      chip: '#463f2c',
      chipLit: '#61583f',
      crack: '#171a13',
      crackLit: '#3b4030',
      joint: '#222619',
      jointLit: '#4a5040',
      soil: '#2c3021',
      soilLit: '#3d4430',
      grain: '#39402c',
      grainLit: '#4b533b',
      root: '#4d3a20',
      rootLit: '#6f5630',
      rind: '#8b6f2c',
      rindLit: '#b99749',
      moss: '#3c5a2c',
      mossLit: '#58823c',
      fungus: '#cdc7a6',
      fungusDark: '#8f8969',
    }),
  },

  sumur_abadi: {
    name: 'sumur_abadi',
    floor: ['#26332f', '#222e2b', '#2b3833', '#1f2a27'],
    floorCrack: '#17201e',
    wallTop: '#2f3d38',
    wallLeft: '#192220',
    wallRight: '#222c29',
    wallEdge: '#3f5c52',
    fog: '#1c3330',
    ambient: '#151f1e',
    // Eternal well: wet stone, mineral streaks, algae, standing water.
    detail: detailOf({
      dust: '#63756e',
      dustDim: '#455450',
      chip: '#3d4a45',
      chipLit: '#576761',
      crack: '#121a18',
      crackLit: '#33443f',
      joint: '#1a2422',
      jointLit: '#3d504b',
      scorch: '#0f1716',
      soil: '#232f2c',
      soilLit: '#33433e',
      grain: '#2b3936',
      grainLit: '#3d4d48',
      moss: '#2f5a45',
      mossLit: '#4c8a68',
      vein: '#5e8f83',
      veinLit: '#9fd0c0',
      sheen: 'rgba(130,205,190,0.18)',
      wet: '#1c2a27',
      chain: '#5d6a6e',
      chainDark: '#364043',
      banner: '#2c3a3e',
      bannerLit: '#43565b',
      bannerDark: '#1a2528',
    }),
  },
  akar_prahara: {
    name: 'akar_prahara',
    floor: ['#33241f', '#2e201c', '#382822', '#2a1d19'],
    floorCrack: '#1d1310',
    wallTop: '#402b23',
    wallLeft: '#221512',
    wallRight: '#2c1c17',
    wallEdge: '#6a3a2a',
    fog: '#3a1c16',
    ambient: '#1d1210',
    // Prehistoric roots: red earth, thick roots, bark shards, pale fungus.
    detail: detailOf({
      dust: '#7a5a44',
      dustDim: '#55392a',
      chip: '#4a2f22',
      chipLit: '#6d4835',
      crack: '#1c1210',
      crackLit: '#43291f',
      joint: '#251713',
      jointLit: '#4c2f26',
      scorch: '#1a100d',
      soil: '#3a241c',
      soilLit: '#4f3126',
      grain: '#432a20',
      grainLit: '#5a3b2c',
      root: '#3f2a1a',
      rootLit: '#6b4630',
      moss: '#3d4a26',
      mossLit: '#57693a',
      fungus: '#d3caa4',
      fungusDark: '#948b69',
      chain: '#6f6259',
      chainDark: '#40382f',
      banner: '#4a3226',
      bannerLit: '#664636',
      bannerDark: '#2c1e15',
    }),
  },
  kadhaton_murni: {
    name: 'kadhaton_murni',
    floor: ['#3a3222', '#443a26', '#352d1f', '#4a4029'],
    floorCrack: '#241d12',
    wallTop: '#54452a',
    wallLeft: '#2a2214',
    wallRight: '#3a2f1c',
    wallEdge: '#8a7038',
    fog: '#4a3818',
    ambient: '#241c10',
    // Pure Kadhaton: gold-veined stone, gold flecks, soot, ritual scratches.
    detail: detailOf({
      dust: '#6d5c37',
      dustDim: '#4a3f26',
      chip: '#4a4029',
      chipLit: '#6a5c3c',
      crack: '#15110a',
      crackLit: '#3a3020',
      joint: '#241d12',
      jointLit: '#4a3d26',
      scorch: '#0e0b06',
      soot: '#0b0905',
      soil: '#2f281a',
      soilLit: '#453b26',
      grain: '#3c3320',
      grainLit: '#51462c',
      root: '#3c3018',
      rootLit: '#5e4d26',
      vein: '#9a7a2e',
      veinLit: '#e6c05a',
      fleck: '#d8b44a',
      fleckLit: '#f6e08e',
      scratch: '#8a6d2e',
      sheen: 'rgba(220,180,90,0.14)',
      moss: '#42451f',
      mossLit: '#5e622c',
      chain: '#9a8f6a',
      chainDark: '#5a5340',
      banner: '#4a3418',
      bannerLit: '#664822',
      bannerDark: '#2c1f0e',
    }),
  },
};

export const BIOME_IDS = Object.keys(BIOME_TILES);

// ---------------------------------------------------------------------------
// biome detail recipes
// ---------------------------------------------------------------------------
//
// Eight layouts per biome. A floor variant takes one layout, so the 24
// variants are 8 different compositions with 3 different placements each.
// That is what keeps a large floor from reading as one repeating texture.

const BIOME_DETAIL = {
  reruntuhan_kuil: {
    layouts: [
      ['flagstone', 'dust'],
      ['crack', 'chip'],
      ['flagstone', 'crack'],
      ['chip', 'dust'],
      ['scorch', 'chip'],
      ['flagstone', 'chip', 'dust'],
      ['crack', 'dust'],
      ['scorch', 'flagstone', 'dust'],
    ],
  },
  goa_nangka: {
    layouts: [
      ['soil', 'moss'],
      ['root', 'moss'],
      ['rind', 'soil'],
      ['root', 'rind'],
      ['moss', 'soil'],
      ['rind', 'moss'],
      ['root', 'soil'],
      ['moss', 'rind', 'soil'],
    ],
  },
  sumur_abadi: {
    layouts: [
      ['wet', 'sheen'],
      ['vein', 'moss'],
      ['wet', 'moss'],
      ['sheen', 'vein'],
      ['vein', 'wet'],
      ['moss', 'sheen'],
      ['wet', 'sheen', 'moss'],
      ['vein', 'moss', 'sheen'],
    ],
  },
  akar_prahara: {
    layouts: [
      ['soil', 'chip'],
      ['root', 'fungus'],
      ['root', 'soil'],
      ['chip', 'fungus'],
      ['root', 'chip'],
      ['soil', 'fungus'],
      ['chip', 'soil', 'fungus'],
      ['root', 'fungus', 'soil'],
    ],
  },
  kadhaton_murni: {
    layouts: [
      ['vein', 'fleck'],
      ['scratch', 'soot'],
      ['vein', 'soot'],
      ['fleck', 'soot'],
      ['scratch', 'fleck'],
      ['vein', 'fleck', 'soot'],
      ['scratch', 'scratch'],
      ['vein', 'scratch'],
    ],
  },
};

// ---------------------------------------------------------------------------
// deterministic randomness
// ---------------------------------------------------------------------------
//
// Every mark is placed from a hash of the variant index, so the same tile
// looks the same on every run and in every session.

function mix32(a, b, c) {
  let h = (a | 0) ^ Math.imul(b | 0, 0x9e3779b1) ^ Math.imul(c | 0, 0x85ebca6b);
  h = Math.imul(h ^ (h >>> 15), 0x2545f491);
  h ^= h >>> 13;
  h = Math.imul(h, 0x27d4eb2f);
  return (h ^ (h >>> 16)) >>> 0;
}

function seedRng(seed) {
  let s = seed >>> 0;
  return function next() {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function strSeed(str) {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

// Float in [a,b) and integer in [a,b], both from the seeded stream.
function rr(rng, a, b) { return a + rng() * (b - a); }
function ri(rng, a, b) { return a + Math.floor(rng() * (b - a + 1)); }

// ---------------------------------------------------------------------------
// tile geometry
// ---------------------------------------------------------------------------

function diamondPath(g, cx, cy, hw, hh) {
  g.beginPath();
  g.moveTo(cx, cy - hh);
  g.lineTo(cx + hw, cy);
  g.lineTo(cx, cy + hh);
  g.lineTo(cx - hw, cy);
  g.closePath();
}

// The south-west face of a wall block.
function leftFacePath(g) {
  g.beginPath();
  g.moveTo(0, HH);
  g.lineTo(HW, TILE_H);
  g.lineTo(HW, WALL_H + TILE_H);
  g.lineTo(0, WALL_H + HH);
  g.closePath();
}

// The south-east face of a wall block.
function rightFacePath(g) {
  g.beginPath();
  g.moveTo(HW, TILE_H);
  g.lineTo(TILE_W, HH);
  g.lineTo(TILE_W, WALL_H + HH);
  g.lineTo(HW, WALL_H + TILE_H);
  g.closePath();
}

// Both faces together: the silhouette of the block below its top diamond.
function bodyPath(g) {
  g.beginPath();
  g.moveTo(0, HH);
  g.lineTo(HW, TILE_H);
  g.lineTo(TILE_W, HH);
  g.lineTo(TILE_W, WALL_H + HH);
  g.lineTo(HW, WALL_H + TILE_H);
  g.lineTo(0, WALL_H + HH);
  g.closePath();
}

// Pulls a point toward the tile centre until it sits inside the diamond, so
// a mark never has to be clipped by the tile outline.
function pullInside(x, y, inset = 0) {
  const nx = (x - HW) / HW;
  const ny = (y - HH) / HH;
  const d = Math.abs(nx) + Math.abs(ny);
  if (d === 0 || d <= 1 - inset) return [x, y];
  const k = (1 - inset) / d;
  return [HW + nx * k * HW, HH + ny * k * HH];
}

// A point safely inside a wall face, so no mark is cut in half by the edge.
function wallSpot(rng, face) {
  if (face === 'left') {
    const x = rr(rng, 1.5, HW - 1.5);
    const top = HH + (x / HW) * (TILE_H - HH) + 2;
    const bot = WALL_H + HH + (x / HW) * (TILE_H - HH) - 2;
    return [x, rr(rng, top, bot)];
  }
  const x = rr(rng, HW + 1.5, TILE_W - 1.5);
  const top = TILE_H - ((x - HW) / HW) * (TILE_H - HH) + 2;
  const bot = WALL_H + TILE_H - ((x - HW) / HW) * (TILE_H - HH) - 2;
  return [x, rr(rng, top, bot)];
}

// A single pixel of detail.
function dot(g, x, y, color) {
  px(g, Math.round(x), Math.round(y), 1, 1, color);
}

// ---------------------------------------------------------------------------
// ground detail primitives
// ---------------------------------------------------------------------------
//
// Each primitive paints one family of marks. It takes a seeded stream, so
// the same variant always gets the same marks in the same places.

// A soft patch of a different tone, the large scale variation that keeps
// neighbouring tiles apart even when they share a base colour.
function fPatch(g, rng, D) {
  const n = ri(rng, 2, 4);
  for (let i = 0; i < n; i++) {
    const p = pullInside(rr(rng, 2, TILE_W - 2), rr(rng, 1, TILE_H - 1), 0.18);
    const w = ri(rng, 3, 6);
    const h = ri(rng, 1, 2);
    px(g, Math.round(p[0]), Math.round(p[1]), w, h, D.soil);
    if (rng() < 0.6) px(g, Math.round(p[0]), Math.round(p[1]), ri(rng, 1, w), 1, D.soilLit);
  }
}

// Pale dust grains.
function fDust(g, rng, D) {
  const n = ri(rng, 6, 11);
  for (let i = 0; i < n; i++) {
    const p = pullInside(rr(rng, 1, TILE_W - 1), rr(rng, 1, TILE_H - 1), 0.12);
    dot(g, p[0], p[1], rng() < 0.45 ? D.dust : D.dustDim);
  }
}

// Loose earth grains.
function fSoil(g, rng, D) {
  const n = ri(rng, 6, 10);
  for (let i = 0; i < n; i++) {
    const p = pullInside(rr(rng, 1, TILE_W - 1), rr(rng, 1, TILE_H - 1), 0.12);
    dot(g, p[0], p[1], rng() < 0.5 ? D.grain : D.grainLit);
  }
}

// Fallen chips: masonry rubble or bark shards.
function fChip(g, rng, D) {
  const n = ri(rng, 2, 4);
  for (let i = 0; i < n; i++) {
    const p = pullInside(rr(rng, 2, TILE_W - 3), rr(rng, 2, TILE_H - 3), 0.2);
    const bx = Math.round(p[0]);
    const by = Math.round(p[1]);
    const w = ri(rng, 2, 3);
    const h = rng() < 0.55 ? 1 : 2;
    px(g, bx, by, w, h, D.chip);
    px(g, bx, by, w, 1, D.chipLit);
    if (h > 1) px(g, bx, by + h - 1, w, 1, D.crack);
  }
}

// A jagged crack.
function fCrack(g, rng, D) {
  const runs = ri(rng, 1, 2);
  for (let r = 0; r < runs; r++) {
    let x = Math.round(rr(rng, 3, TILE_W - 4));
    let y = Math.round(rr(rng, 2, TILE_H - 3));
    const steps = ri(rng, 4, 8);
    const dir = rng() < 0.5 ? -1 : 1;
    for (let s = 0; s < steps; s++) {
      const p = pullInside(x, y, 0.04);
      dot(g, p[0], p[1], D.crack);
      if (rng() < 0.35) dot(g, p[0], p[1] - 1, D.crackLit);
      x += dir;
      y += rng() < 0.5 ? 0 : (rng() < 0.5 ? 1 : -1);
      if (x < 1 || x > TILE_W - 2) break;
    }
  }
}

// The joints between cracked flagstones.
function fFlagstone(g, rng, D) {
  const lines = ri(rng, 1, 2);
  for (let l = 0; l < lines; l++) {
    let x = Math.round(rr(rng, 2, TILE_W - 3));
    let y = Math.round(rr(rng, 2, TILE_H - 3));
    const len = ri(rng, 4, 8);
    const flat = rng() < 0.65;
    for (let s = 0; s < len; s++) {
      const p = pullInside(x, y, 0.02);
      dot(g, p[0], p[1], D.joint);
      if (rng() < 0.5) dot(g, p[0], p[1] - 1, D.jointLit);
      if (flat) {
        x += 1;
        if (rng() < 0.3) y += 1;
      } else {
        y += 1;
        x += rng() < 0.5 ? 0 : 1;
      }
    }
  }
}

// A scorch mark.
function fScorch(g, rng, D) {
  const p = pullInside(rr(rng, 4, TILE_W - 5), rr(rng, 2, TILE_H - 3), 0.2);
  const n = ri(rng, 5, 9);
  for (let i = 0; i < n; i++) {
    const a = rng() * Math.PI * 2;
    const r = rng() * 2.4;
    const q = pullInside(p[0] + Math.cos(a) * r, p[1] + Math.sin(a) * r, 0.1);
    dot(g, q[0], q[1], D.scorch);
  }
}

// Fine soot, spread wide.
function fSoot(g, rng, D) {
  const n = ri(rng, 8, 13);
  for (let i = 0; i < n; i++) {
    const p = pullInside(rr(rng, 1, TILE_W - 1), rr(rng, 1, TILE_H - 1), 0.1);
    dot(g, p[0], p[1], D.soot);
  }
}

// Moss, or algae in the wet biome.
function fMoss(g, rng, D) {
  const n = ri(rng, 2, 4);
  for (let i = 0; i < n; i++) {
    const p = pullInside(rr(rng, 2, TILE_W - 3), rr(rng, 2, TILE_H - 3), 0.22);
    const bx = Math.round(p[0]);
    const by = Math.round(p[1]);
    const w = ri(rng, 2, 4);
    const h = ri(rng, 1, 2);
    px(g, bx, by, w, h, D.moss);
    dot(g, bx + ri(rng, 0, w - 1), by, D.mossLit);
  }
}

// A root threading across the ground.
function fRoot(g, rng, D) {
  const fromLeft = rng() < 0.5;
  let x = fromLeft ? 1 : TILE_W - 2;
  let y = Math.round(rr(rng, 3, TILE_H - 4));
  const steps = ri(rng, 9, 15);
  const dir = fromLeft ? 1 : -1;
  for (let s = 0; s < steps; s++) {
    const p = pullInside(x, y, 0.02);
    dot(g, p[0], p[1], D.root);
    if (rng() < 0.3) dot(g, p[0], p[1] - 1, D.rootLit);
    if (rng() < 0.16) {
      const b = pullInside(p[0] + (rng() < 0.5 ? -1 : 1), p[1] + (rng() < 0.5 ? -1 : 1), 0.06);
      dot(g, b[0], b[1], D.root);
    }
    x += dir;
    y += rng() < 0.45 ? (rng() < 0.5 ? 1 : -1) : 0;
  }
}

// A piece of jackfruit rind.
function fRind(g, rng, D) {
  const n = ri(rng, 1, 3);
  for (let i = 0; i < n; i++) {
    const p = pullInside(rr(rng, 3, TILE_W - 4), rr(rng, 2, TILE_H - 3), 0.22);
    const bx = Math.round(p[0]);
    const by = Math.round(p[1]);
    px(g, bx, by, 2, 2, D.rind);
    dot(g, bx, by, D.rindLit);
    if (rng() < 0.5) dot(g, bx + 2, by + 1, D.rind);
  }
}

// A mineral streak, or a gold vein.
function fVein(g, rng, D) {
  const n = ri(rng, 2, 3);
  for (let i = 0; i < n; i++) {
    let x = Math.round(rr(rng, 3, TILE_W - 4));
    let y = Math.round(rr(rng, 2, TILE_H - 3));
    const steps = ri(rng, 4, 8);
    const dir = rng() < 0.5 ? -1 : 1;
    for (let s = 0; s < steps; s++) {
      const p = pullInside(x, y, 0.03);
      dot(g, p[0], p[1], D.vein);
      if (rng() < 0.45) dot(g, p[0], p[1] - 1, D.veinLit);
      x += dir;
      y += rng() < 0.5 ? 0 : (rng() < 0.5 ? 1 : -1);
    }
  }
}

// A film of standing water.
function fSheen(g, rng, D) {
  const rows = ri(rng, 1, 2);
  for (let i = 0; i < rows; i++) {
    const p = pullInside(rr(rng, 3, TILE_W - 4), rr(rng, 2, TILE_H - 3), 0.25);
    px(g, Math.round(p[0]), Math.round(p[1]), ri(rng, 5, 10), 1, D.sheen);
  }
}

// A pale fungus.
function fFungus(g, rng, D) {
  const n = ri(rng, 1, 3);
  for (let i = 0; i < n; i++) {
    const p = pullInside(rr(rng, 3, TILE_W - 4), rr(rng, 2, TILE_H - 3), 0.22);
    const bx = Math.round(p[0]);
    const by = Math.round(p[1]);
    px(g, bx, by + 1, 1, 1, D.fungusDark);
    px(g, bx - 1, by, 3, 1, D.fungus);
    dot(g, bx, by, D.fungusDark);
  }
}

// Gold flecks.
function fFleck(g, rng, D) {
  const n = ri(rng, 3, 6);
  for (let i = 0; i < n; i++) {
    const p = pullInside(rr(rng, 2, TILE_W - 2), rr(rng, 1, TILE_H - 1), 0.12);
    dot(g, p[0], p[1], D.fleck);
    if (rng() < 0.4) dot(g, p[0] + 1, p[1], D.fleckLit);
  }
}

// Ritual scratches: short parallel cuts.
function fScratch(g, rng, D) {
  const groups = ri(rng, 1, 2);
  for (let gi = 0; gi < groups; gi++) {
    const p = pullInside(rr(rng, 4, TILE_W - 5), rr(rng, 2, TILE_H - 3), 0.2);
    const lines = ri(rng, 2, 3);
    const len = ri(rng, 2, 4);
    const vertical = rng() < 0.5;
    for (let l = 0; l < lines; l++) {
      for (let s = 0; s < len; s++) {
        const sx = vertical ? p[0] + l : p[0] + s;
        const sy = vertical ? p[1] + s : p[1] + l;
        const q = pullInside(sx, sy, 0.06);
        dot(g, q[0], q[1], D.scratch);
      }
    }
  }
}

// A wet patch of stone.
function fWet(g, rng, D) {
  const n = ri(rng, 1, 3);
  for (let i = 0; i < n; i++) {
    const p = pullInside(rr(rng, 3, TILE_W - 4), rr(rng, 2, TILE_H - 3), 0.2);
    px(g, Math.round(p[0]), Math.round(p[1]), ri(rng, 3, 6), ri(rng, 1, 2), D.wet);
  }
}

const DETAIL_FNS = {
  patch: fPatch,
  dust: fDust,
  soil: fSoil,
  chip: fChip,
  crack: fCrack,
  flagstone: fFlagstone,
  scorch: fScorch,
  soot: fSoot,
  moss: fMoss,
  root: fRoot,
  rind: fRind,
  vein: fVein,
  sheen: fSheen,
  fungus: fFungus,
  fleck: fFleck,
  scratch: fScratch,
  wet: fWet,
};

// ---------------------------------------------------------------------------
// tile construction
// ---------------------------------------------------------------------------

function buildFloorTile(biome, variant) {
  const c = makeCanvas(TILE_W, TILE_H);
  const g = c.getContext('2d');
  const b = BIOME_TILES[biome] || BIOME_TILES.reruntuhan_kuil;
  const cfg = BIOME_DETAIL[biome] || BIOME_DETAIL.reruntuhan_kuil;
  const D = b.detail;
  const salt = strSeed(biome);
  const seed = mix32(salt, variant, 0x51ed);

  // The slab.
  g.fillStyle = b.floor[seed % b.floor.length];
  diamondPath(g, HW, HH, HW, HH);
  g.fill();

  // Everything below is clipped to the diamond. A mark that leaked onto a
  // neighbouring tile would break the grid, and the iso silhouette has to
  // stay a clean diamond.
  g.save();
  diamondPath(g, HW, HH, HW, HH);
  g.clip();

  // A faint tonal wash, so two tiles that share a base colour still read as
  // two different pieces of ground.
  const tone = mix32(salt, variant, 0x2f1d) % 3;
  g.fillStyle = tone === 0 ? 'rgba(255,238,196,0.05)'
    : tone === 1 ? 'rgba(0,0,0,0.08)' : 'rgba(255,255,255,0.03)';
  g.fillRect(0, 0, TILE_W, TILE_H);

  // The layout for this variant, each mark family on its own seeded stream
  // so adding one never shifts the others.
  const order = ['patch'].concat(cfg.layouts[variant % cfg.layouts.length]);
  for (let i = 0; i < order.length; i++) {
    const fn = DETAIL_FNS[order[i]];
    if (!fn) continue;
    fn(g, seedRng(mix32(salt, variant, 0x100 + i * 977)), D);
  }

  // The upper-left bevel catches a faint warm rim; the lower edges sit in
  // shadow, giving every stone slab subtle 3D relief without a harsh grid.
  g.strokeStyle = 'rgba(255,238,205,0.06)';
  g.lineWidth = 1;
  g.beginPath();
  g.moveTo(0.5, HH - 0.5);
  g.lineTo(HW, 0.5);
  g.lineTo(TILE_W - 0.5, HH - 0.5);
  g.stroke();

  g.strokeStyle = 'rgba(0,0,0,0.18)';
  g.lineWidth = 1;
  g.beginPath();
  g.moveTo(0.5, HH + 0.5);
  g.lineTo(HW + 0.5, TILE_H - 0.5);
  g.lineTo(TILE_W - 0.5, HH + 0.5);
  g.stroke();

  g.restore();
  return c;
}

// A crack running down a wall face.
function wallCrack(g, rng, D, face) {
  let [x, y] = wallSpot(rng, face);
  const steps = ri(rng, 8, 14);
  const minX = face === 'left' ? 1.5 : HW + 1.5;
  const maxX = face === 'left' ? HW - 1.5 : TILE_W - 1.5;
  for (let i = 0; i < steps; i++) {
    dot(g, x, y, D.crack);
    if (rng() < 0.45) dot(g, x + 1, y, D.crackLit);
    y += 1;
    if (rng() < 0.5) x += rng() < 0.5 ? -1 : 1;
    if (x < minX) x = minX;
    if (x > maxX) x = maxX;
    const bottom = face === 'left'
      ? WALL_H + HH + (x / HW) * (TILE_H - HH) - 1
      : WALL_H + TILE_H - ((x - HW) / HW) * (TILE_H - HH) - 1;
    if (y > bottom) break;
  }
}

// Moss creeping over a wall face or over the top of a block.
function wallMoss(g, rng, D, face) {
  const n = ri(rng, 2, 5);
  for (let i = 0; i < n; i++) {
    const p = face === 'top'
      ? pullInside(rr(rng, 2, TILE_W - 3), rr(rng, 1, TILE_H - 1), 0.18)
      : wallSpot(rng, face);
    px(g, Math.round(p[0]), Math.round(p[1]), ri(rng, 1, 3), 1, D.moss);
    if (rng() < 0.5) dot(g, Math.round(p[0]), Math.round(p[1]), D.mossLit);
  }
}

function buildWallTile(biome, variant) {
  const H = WALL_H;
  const c = makeCanvas(TILE_W, H + TILE_H);
  const g = c.getContext('2d');
  const b = BIOME_TILES[biome] || BIOME_TILES.reruntuhan_kuil;
  const D = b.detail;
  const salt = strSeed(biome);

  // Left (south-west) face with subtle vertical ground-contact AO gradient.
  g.fillStyle = b.wallLeft;
  leftFacePath(g);
  g.fill();
  g.save();
  leftFacePath(g);
  g.clip();
  const leftAO = g.createLinearGradient(0, HH, 0, H + TILE_H);
  leftAO.addColorStop(0, 'rgba(255,240,210,0.05)');
  leftAO.addColorStop(0.65, 'rgba(0,0,0,0)');
  leftAO.addColorStop(1, 'rgba(0,0,0,0.34)');
  g.fillStyle = leftAO;
  g.fillRect(0, HH, HW, H + HH);
  g.restore();

  // Right (south-east) face with directional bounce & ground-contact AO.
  g.fillStyle = b.wallRight;
  rightFacePath(g);
  g.fill();
  g.save();
  rightFacePath(g);
  g.clip();
  const rightAO = g.createLinearGradient(0, HH, 0, H + TILE_H);
  rightAO.addColorStop(0, 'rgba(255,235,200,0.08)');
  rightAO.addColorStop(0.65, 'rgba(0,0,0,0)');
  rightAO.addColorStop(1, 'rgba(0,0,0,0.30)');
  g.fillStyle = rightAO;
  g.fillRect(HW, HH, HW, H + HH);
  g.restore();

  // Subtle carved stone courses across the wall body.
  g.save();
  bodyPath(g);
  g.clip();
  for (const rowY of [HH + 8, HH + 16]) {
    g.strokeStyle = 'rgba(0,0,0,0.15)';
    g.lineWidth = 1;
    g.beginPath();
    g.moveTo(0, rowY);
    g.lineTo(HW, rowY + HH);
    g.lineTo(TILE_W, rowY);
    g.stroke();
  }
  g.restore();

  // Top diamond with soft upper-left directional gradient.
  g.fillStyle = b.wallTop;
  diamondPath(g, HW, HH, HW, HH);
  g.fill();
  g.save();
  diamondPath(g, HW, HH, HW, HH);
  g.clip();
  const topGrad = g.createLinearGradient(0, 0, TILE_W, TILE_H);
  topGrad.addColorStop(0, 'rgba(255,245,220,0.07)');
  topGrad.addColorStop(1, 'rgba(0,0,0,0.12)');
  g.fillStyle = topGrad;
  g.fillRect(0, 0, TILE_W, TILE_H);
  g.restore();

  // Highlight along the top edges so the block reads as lit from above-left.
  g.strokeStyle = b.wallEdge;
  g.lineWidth = 1;
  g.beginPath();
  g.moveTo(0.5, HH + 0.5);
  g.lineTo(HW + 0.5, 0.5);
  g.lineTo(TILE_W - 0.5, HH + 0.5);
  g.stroke();

  // Vertical seams between blocks.
  if (variant % 2 === 0) {
    g.fillStyle = 'rgba(0,0,0,0.22)';
    g.fillRect(HW - 1, TILE_H, 1, H);
  }

  // Variant detail. The block silhouette never changes: every mark is
  // clipped to the face it belongs to, so walls keep tiling seamlessly.
  const rng = seedRng(mix32(salt, variant, 0x31c9));
  const kind = variant % WALL_VARIANTS;

  if (kind === 1 || kind === 7) {
    g.save();
    leftFacePath(g);
    g.clip();
    wallCrack(g, rng, D, 'left');
    g.restore();
  }
  if (kind === 2 || kind === 7) {
    g.save();
    diamondPath(g, HW, HH, HW, HH);
    g.clip();
    wallMoss(g, rng, D, 'top');
    g.restore();
    g.save();
    leftFacePath(g);
    g.clip();
    wallMoss(g, rng, D, 'left');
    g.restore();
  }
  if (kind === 3) {
    // A brick gone missing from the right face.
    g.save();
    rightFacePath(g);
    g.clip();
    const bx = ri(rng, 12, 17);
    const by = ri(rng, 15, 25);
    px(g, bx, by, 2, 3, 'rgba(0,0,0,0.55)');
    px(g, bx, by, 2, 1, b.wallEdge);
    px(g, bx - 1, by + 1, 1, 2, 'rgba(0,0,0,0.3)');
    g.restore();
  }
  if (kind === 4) {
    // A banner hung down the left face.
    g.save();
    leftFacePath(g);
    g.clip();
    const bx = ri(rng, 1, 3);
    const by = 13;
    const bw = 4;
    const bh = ri(rng, 11, 15);
    px(g, bx, by, bw, bh, D.banner);
    px(g, bx, by, bw, 1, D.bannerLit);
    px(g, bx, by + bh - 1, bw, 1, D.bannerDark);
    px(g, bx, by + 5, bw, 1, D.bannerDark);
    px(g, bx + 1, by + 2, 2, 3, D.bannerLit);
    g.restore();
  }
  if (kind === 5) {
    // A chain hanging down the front seam.
    g.save();
    bodyPath(g);
    g.clip();
    for (let i = 0; i < 10; i++) {
      const y = 12 + i * 2;
      px(g, 9, y, 2, 1, D.chain);
      px(g, 9, y + 1, 2, 1, D.chainDark);
    }
    g.restore();
  }
  if (kind === 6) {
    // Cracks and fallen grit on the right face.
    g.save();
    rightFacePath(g);
    g.clip();
    wallCrack(g, rng, D, 'right');
    for (let i = 0; i < 6; i++) {
      const p = wallSpot(rng, 'right');
      dot(g, p[0], p[1], D.dust);
    }
    g.restore();
  }
  if (kind === 7) {
    g.save();
    rightFacePath(g);
    g.clip();
    wallCrack(g, rng, D, 'right');
    g.restore();
  }

  return c;
}

// ---------------------------------------------------------------------------
// props
// ---------------------------------------------------------------------------

function buildProp(kind) {
  switch (kind) {
    case 'torch': {
      const c = makeCanvas(12, 22);
      const g = c.getContext('2d');
      px(g, 4, 12, 4, 10, PAL.s);
      px(g, 3, 11, 6, 2, PAL.S);
      px(g, 4, 19, 4, 2, PAL.M);
      return c;
    }
    case 'chest': {
      const c = makeCanvas(20, 18);
      const g = c.getContext('2d');
      S(g, 1, 6, 18, 11, PAL.s, PAL.b, PAL.S);
      S(g, 1, 4, 18, 5, PAL.b, PAL.v, PAL.s);
      px(g, 1, 8, 18, 1, PAL.P);
      px(g, 9, 9, 3, 5, PAL.P);
      px(g, 10, 10, 1, 2, PAL.L);
      return c;
    }
    case 'urn': {
      const c = makeCanvas(14, 18);
      const g = c.getContext('2d');
      S(g, 3, 6, 8, 11, PAL.A, PAL.B, PAL.a);
      S(g, 5, 2, 4, 5, PAL.v, PAL.b, PAL.A);
      px(g, 2, 9, 10, 1, PAL.a);
      return c;
    }
    case 'bones': {
      const c = makeCanvas(20, 12);
      const g = c.getContext('2d');
      px(g, 3, 6, 11, 2, PAL.w);
      px(g, 12, 4, 3, 3, PAL.W);
      px(g, 5, 9, 8, 2, PAL.W);
      px(g, 8, 2, 2, 7, PAL.w);
      return c;
    }
    case 'pillar': {
      const c = makeCanvas(22, 38);
      const g = c.getContext('2d');
      S(g, 3, 4, 16, 32, PAL.A, PAL.B, PAL.a);
      px(g, 2, 2, 18, 4, PAL.v);
      px(g, 1, 34, 20, 4, PAL.B);
      px(g, 3, 10, 16, 1, PAL.a);
      px(g, 3, 22, 16, 1, PAL.a);
      return c;
    }
    case 'corpse': {
      const c = makeCanvas(20, 14);
      const g = c.getContext('2d');
      S(g, 3, 4, 14, 7, '#5a4a52', '#6e5c64', '#3a2e34');
      px(g, 16, 5, 3, 4, '#5a4a52');
      px(g, 1, 9, 4, 2, PAL.R);
      px(g, 6, 11, 7, 2, PAL.q);
      return c;
    }
    case 'banner': {
      const c = makeCanvas(16, 30);
      const g = c.getContext('2d');
      px(g, 7, 0, 2, 28, PAL.s);
      S(g, 2, 3, 12, 20, PAL.z, PAL.Z, PAL.k);
      px(g, 5, 8, 6, 6, PAL.P);
      return c;
    }
    case 'rubble': {
      const c = makeCanvas(18, 12);
      const g = c.getContext('2d');
      S(g, 2, 4, 6, 5, PAL.A, PAL.B, PAL.a);
      S(g, 9, 6, 5, 4, PAL.a, PAL.A, PAL.V);
      px(g, 3, 3, 3, 2, PAL.v);
      return c;
    }
    default: {
      return makeCanvas(8, 8);
    }
  }
}

// ---------------------------------------------------------------------------
// caches
// ---------------------------------------------------------------------------

const floorCache = new Map();  // biome -> [canvas x FLOOR_VARIANTS]
const wallCache = new Map();   // biome -> [canvas x WALL_VARIANTS]
const propCache = new Map();

function biomeKey(biome) {
  return BIOME_TILES[biome] ? biome : 'reruntuhan_kuil';
}

// Folds any variant index into the range a biome actually has.
function wrapVariant(variant, count) {
  const v = Math.floor(variant);
  return ((v % count) + count) % count;
}

// The whole variant set of a biome is built the first time it is asked for.
export function getFloorTile(biome, variant) {
  const b = biomeKey(biome);
  let set = floorCache.get(b);
  if (!set) {
    set = [];
    for (let v = 0; v < FLOOR_VARIANTS; v++) set.push(buildFloorTile(b, v));
    floorCache.set(b, set);
  }
  return set[wrapVariant(variant, FLOOR_VARIANTS)];
}

export function getWallTile(biome, variant) {
  const b = biomeKey(biome);
  let set = wallCache.get(b);
  if (!set) {
    set = [];
    for (let v = 0; v < WALL_VARIANTS; v++) set.push(buildWallTile(b, v));
    wallCache.set(b, set);
  }
  return set[wrapVariant(variant, WALL_VARIANTS)];
}

export function getProp(kind) {
  if (!propCache.has(kind)) propCache.set(kind, buildProp(kind));
  return propCache.get(kind);
}

// ---------------------------------------------------------------------------
// drawing
// ---------------------------------------------------------------------------

// Stable pseudo-random per tile, so the same tile always looks the same.
export function tileHash(tx, ty) {
  let h = (tx * 374761393 + ty * 668265263) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) & 0xffff;
}

export function drawFloor(ctx, biome, tx, ty, sx, sy) {
  const v = mix32(tileHash(tx, ty), 0x5f3a, 0x11) % FLOOR_VARIANTS;
  if (paintedTile(ctx,biome,v,sx,sy)) return;
  const t = getFloorTile(biome, v);
  ctx.drawImage(t, Math.round(sx - HW), Math.round(sy - HH));
}

export function drawWall(ctx, biome, tx, ty, sx, sy) {
  const v = mix32(tileHash(tx, ty), 0x2b7d, 0x23) % WALL_VARIANTS;
  if (paintedTile(ctx,biome,v,sx,sy,true)) return;
  const t = getWallTile(biome, v);
  ctx.drawImage(t, Math.round(sx - HW), Math.round(sy - HH - WALL_H));
}

// A prop anchored to the tile centre; its sprite bottom sits on the floor.
export function drawPropAt(ctx, kind, sx, sy) {
  if (kind !== 'bones' && kind !== 'rubble') {
    const w = kind === 'pillar' ? 18 : kind === 'chest' ? 16 : kind === 'banner' ? 10 : 12;
    drawShadow(ctx, sx, sy + 1, w);
  }
  if (drawPaintedProp(ctx,kind,sx,sy)) return;
  const p = getProp(kind);
  ctx.drawImage(p, Math.round(sx - p.width / 2), Math.round(sy - p.height + 2));
}

// Draws a cached sprite with its bottom-centre on the given screen point.
// `flip` mirrors horizontally; every render path must honour it.
export function drawSprite(ctx, sprite, sx, sy, flip = false) {
  if (flip) {
    ctx.save();
    ctx.translate(Math.round(sx), Math.round(sy));
    ctx.scale(-1, 1);
    ctx.drawImage(sprite, -Math.round(sprite.width / 2), -sprite.height);
    ctx.restore();
  } else {
    ctx.drawImage(sprite, Math.round(sx - sprite.width / 2), Math.round(sy - sprite.height));
  }
}

// Crisp two-layer ambient occlusion contact shadow under an entity or prop.
export function drawShadow(ctx, sx, sy, width) {
  const cx = Math.round(sx);
  const cy = Math.round(sy);
  const rx = Math.max(1, Math.round(width * 0.56));
  const ry = Math.max(1, Math.round(width * 0.22));
  ctx.fillStyle = 'rgba(6,5,12,0.22)';
  ctx.beginPath();
  ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(4,3,8,0.44)';
  ctx.beginPath();
  ctx.ellipse(cx, cy, Math.max(1, Math.round(width * 0.36)), Math.max(1, Math.round(width * 0.14)), 0, 0, Math.PI * 2);
  ctx.fill();
}
