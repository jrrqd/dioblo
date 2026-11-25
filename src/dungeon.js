// DIOBLO — Loka Kadhaton · dungeon floor generator.
//
// Floors are carved rooms-and-corridors in solid stone, Diablo-style, rather
// than a grid maze. The generator is seeded so a floor can be regenerated
// exactly, which is what makes the verifier in tools/verify_gen.mjs possible.

import { biomeFor, floorKind, lordFor } from './data/biomes.js';
import { MONSTERS, CHAMPION_POOL, CHAMPION_TITLES } from './data/monsters.js';

export const VOID = 0;
export const FLOOR = 1;
export const WALL = 2;

// A monster tier unlocks at a depth. Deeper tiers stay out of shallow floors
// so the first minutes of a run teach one idea at a time.
export const TIER_DEPTH = { 1: 1, 2: 4, 3: 9, 4: 15, 5: 22 };

export function mulberry32(seed) {
  let s = seed >>> 0;
  return function () {
    s = (s + 0x6D2B79F5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function generateFloor(depth, seed) {
  const rng = mulberry32(seed >>> 0);
  // Seeded stand-ins for config's randInt/choice. Those use Math.random, so
  // the "seeded" generator was only seeded in part: the same seed produced a
  // different floor every time, which made the floor impossible to
  // regenerate exactly and made screenshots impossible to compare.
  const ri = (a, b) => a + Math.floor(rng() * (b - a + 1));
  const ch = (arr) => arr[Math.floor(rng() * arr.length)];
  const biome = biomeFor(depth);
  const kind = floorKind(depth);

  const size = Math.min(62, 38 + Math.floor(depth * 0.9));
  const w = size, h = size;
  const tiles = new Uint8Array(w * h);
  const idx = (x, y) => y * w + x;

  // ── 1. place rooms ───────────────────────────────────────────────────────
  const rooms = [];
  const attempts = 90;
  for (let i = 0; i < attempts && rooms.length < 14; i++) {
    const rw = ri(8, 13);
    const rh = ri(7, 11);
    const rx = ri(1, w - rw - 2);
    const ry = ri(1, h - rh - 2);
    const room = { x: rx, y: ry, w: rw, h: rh, cx: rx + (rw >> 1), cy: ry + (rh >> 1), role: 'normal' };
    let clash = false;
    for (const o of rooms) {
      if (rx - 1 < o.x + o.w + 1 && rx + rw + 1 > o.x - 1 &&
          ry - 1 < o.y + o.h + 1 && ry + rh + 1 > o.y - 1) { clash = true; break; }
    }
    if (!clash) rooms.push(room);
  }
  if (rooms.length < 3) {
    // Degenerate placement still has to yield a playable floor.
    rooms.length = 0;
    for (let i = 0; i < 4; i++) {
      const rw = 7, rh = 6;
      const rx = 2 + (i % 2) * 16, ry = 2 + Math.floor(i / 2) * 16;
      rooms.push({ x: rx, y: ry, w: rw, h: rh, cx: rx + 3, cy: ry + 3, role: 'normal' });
    }
  }

  // ── 2. carve rooms ───────────────────────────────────────────────────────
  for (const r of rooms) {
    for (let y = r.y; y < r.y + r.h; y++) {
      for (let x = r.x; x < r.x + r.w; x++) tiles[idx(x, y)] = FLOOR;
    }
  }

  // ── 3. connect ───────────────────────────────────────────────────────────
  const sorted = rooms.slice().sort((a, b) => (a.cx + a.cy) - (b.cx + b.cy));
  const carveH = (x1, x2, y) => {
    const lo = Math.min(x1, x2), hi = Math.max(x1, x2);
    for (let x = lo - 1; x <= hi + 1; x++) for (let dy = -1; dy <= 1; dy++)
      if (x > 0 && x < w - 1 && y + dy > 0 && y + dy < h - 1) tiles[idx(x, y + dy)] = FLOOR;
  };
  const carveV = (y1, y2, x) => {
    const lo = Math.min(y1, y2), hi = Math.max(y1, y2);
    for (let y = lo - 1; y <= hi + 1; y++) for (let dx = -1; dx <= 1; dx++)
      if (x + dx > 0 && x + dx < w - 1 && y > 0 && y < h - 1) tiles[idx(x + dx, y)] = FLOOR;
  };
  const connect = (a, b) => {
    if (rng() < 0.5) { carveH(a.cx, b.cx, a.cy); carveV(a.cy, b.cy, b.cx); }
    else { carveV(a.cy, b.cy, a.cx); carveH(a.cx, b.cx, b.cy); }
  };

  for (let i = 1; i < sorted.length; i++) connect(sorted[i - 1], sorted[i]);

  // Extra edges make loops. A pure tree forces constant backtracking and the
  // floor stops feeling like a dungeon and starts feeling like a maze.
  const extra = 2 + Math.floor(rng() * 3);
  for (let i = 0; i < extra; i++) {
    const a = rooms[ri(0, rooms.length - 1)];
    const b = rooms[ri(0, rooms.length - 1)];
    if (a !== b) connect(a, b);
  }

  // Corridors are carved three tiles wide, including their elbows.

  // ── 5. walls hug the carved floor ────────────────────────────────────────
  const isFloor = (x, y) => x >= 0 && y >= 0 && x < w && y < h && tiles[idx(x, y)] === FLOOR;
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      if (tiles[idx(x, y)] !== VOID) continue;
      let touches = false;
      for (let dy = -1; dy <= 1 && !touches; dy++) {
        for (let dx = -1; dx <= 1; dx++) {
          if (isFloor(x + dx, y + dy)) { touches = true; break; }
        }
      }
      if (touches) tiles[idx(x, y)] = WALL;
    }
  }

  // ── 6. room roles ────────────────────────────────────────────────────────
  const dist = bfsDistances(tiles, w, h, rooms[0].cx, rooms[0].cy);
  let boss = rooms[1] || rooms[0];
  let best = -1;
  for (const r of rooms) {
    const d = dist[idx(r.cx, r.cy)];
    if (d > best && d >= 0) { best = d; boss = r; }
  }
  const entrance = rooms[0];
  entrance.role = 'entrance';
  boss.role = 'boss';

  const rest = rooms.filter((r) => r.role === 'normal');
  if (rest.length) {
    const treasure = rest[ri(0, rest.length - 1)];
    treasure.role = 'treasure';
    const shrinePool = rest.filter((r) => r !== treasure);
    if (shrinePool.length) shrinePool[ri(0, shrinePool.length - 1)].role = 'shrine';
  }

  // ── 7. populate ──────────────────────────────────────────────────────────
  const monsters = [];
  const items = [];
  const props = [];
  const torches = [];

  const available = biome.pool.filter(([id]) => {
    const m = MONSTERS[id];
    return m && depth >= (TIER_DEPTH[m.tier] || 1);
  });
  const pool = available.length ? available : biome.pool;

  for (const r of rooms) {
    if (r.role === 'entrance') continue;
    const count = ri(biome.count[0], biome.count[1]);
    for (let i = 0; i < count; i++) {
      const [typeId] = pool[ri(0, pool.length - 1)];
      const m = MONSTERS[typeId];
      if (!m) continue;
      // Champions appear from depth 3 and are rarer as depth climbs.
      const champChance = depth < 3 ? 0 : Math.min(0.16, 0.02 + depth * 0.004);
      monsters.push({
        x: r.x + ri(0, r.w - 1),
        y: r.y + ri(0, r.h - 1),
        type: typeId,
        champion: rng() < champChance ? true : false,
      });
    }
  }

  // The lord floor gets its boss in the boss room.
  if (kind === 'lord') {
    const bossId = lordFor(depth);
    monsters.push({ x: boss.cx, y: boss.cy, type: bossId, champion: false, lord: true });
  } else if (kind === 'champion') {
    // A named champion guards the treasure room.
    const t = rooms.find((r) => r.role === 'treasure') || boss;
    const pick = pool[ri(0, pool.length - 1)];
    monsters.push({ x: t.cx, y: t.cy, type: pick[0], champion: true });
  }

  // Loot
  const treasureRoom = rooms.find((r) => r.role === 'treasure');
  if (treasureRoom) {
    items.push({ x: treasureRoom.cx, y: treasureRoom.cy, base: 'chest', ilvl: depth, chest: true });
  }
  const loose = 2 + Math.floor(depth * 0.35);
  for (let i = 0; i < loose; i++) {
    const r = rooms[ri(0, rooms.length - 1)];
    if (r.role === 'entrance') continue;
    items.push({ x: r.x + ri(0, r.w - 1), y: r.y + ri(0, r.h - 1), base: 'loot', ilvl: depth });
  }

  // Props and torches
  for (const r of rooms) {
    for (let i = 0; i < 3; i++) {
      if (rng() > 0.35) continue;
      props.push({
        x: r.x + ri(0, r.w - 1),
        y: r.y + ri(0, r.h - 1),
        kind: biome.props[ri(0, biome.props.length - 1)],
      });
    }
    // Wall torches along the room's northern edge.
    for (let x = r.x; x < r.x + r.w; x++) {
      if (rng() > biome.wallTorch) continue;
      torches.push({ x, y: r.y - 1 });
    }
  }

  const stairsRoom = kind === 'lord' ? boss : rooms.find((r) => r.role === 'boss') || boss;

  return {
    depth, seed: seed >>> 0, w, h, tiles,
    rooms, biome, kind,
    entrance: { x: entrance.cx, y: entrance.cy },
    stairs: { x: stairsRoom.cx, y: stairsRoom.cy },
    monsters, items, props, torches,
    dist,
  };
}

// Breadth-first distance from a start tile across floor tiles.
export function bfsDistances(tiles, w, h, sx, sy) {
  const dist = new Int32Array(w * h).fill(-1);
  if (sx < 0 || sy < 0 || sx >= w || sy >= h) return dist;
  const q = [sy * w + sx];
  dist[q[0]] = 0;
  let head = 0;
  while (head < q.length) {
    const cur = q[head++];
    const x = cur % w, y = (cur - x) / w;
    const d = dist[cur] + 1;
    const nb = [[x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]];
    for (const [nx, ny] of nb) {
      if (nx < 0 || ny < 0 || nx >= w || ny >= h) continue;
      const ni = ny * w + nx;
      if (tiles[ni] !== FLOOR || dist[ni] !== -1) continue;
      dist[ni] = d;
      q.push(ni);
    }
  }
  return dist;
}

export function isFloorAt(floor, x, y) {
  if (x < 0 || y < 0 || x >= floor.w || y >= floor.h) return false;
  return floor.tiles[y * floor.w + x] === FLOOR;
}

export function tileAt(floor, x, y) {
  if (x < 0 || y < 0 || x >= floor.w || y >= floor.h) return VOID;
  return floor.tiles[y * floor.w + x];
}

// A line of sight test across floor tiles, used by ranged attacks and AI.
export function hasLineOfSight(floor, x0, y0, x1, y1) {
  const dx = x1 - x0, dy = y1 - y0;
  const steps = Math.ceil(Math.max(Math.abs(dx), Math.abs(dy)) * 2);
  if (steps === 0) return true;
  for (let i = 1; i < steps; i++) {
    const t = i / steps;
    const x = Math.floor(x0 + dx * t);
    const y = Math.floor(y0 + dy * t);
    if (!isFloorAt(floor, x, y)) return false;
  }
  return true;
}

// Every problem found with a generated floor. An empty array means the floor
// is structurally sound.
export function validateFloor(floor) {
  const problems = [];
  const { w, h, tiles, rooms } = floor;

  for (const r of rooms) {
    if (!isFloorAt(floor, r.cx, r.cy)) problems.push(`room centre not floor at ${r.cx},${r.cy}`);
  }

  // Every room must be reachable from the entrance.
  const d = bfsDistances(tiles, w, h, floor.entrance.x, floor.entrance.y);
  for (const r of rooms) {
    if (d[r.cy * w + r.cx] < 0) problems.push(`room unreachable at ${r.cx},${r.cy}`);
  }

  // Nothing may spawn inside a wall.
  for (const m of floor.monsters) {
    if (!isFloorAt(floor, m.x, m.y)) problems.push(`monster in wall at ${m.x},${m.y}`);
  }
  for (const it of floor.items) {
    if (!isFloorAt(floor, it.x, it.y)) problems.push(`item in wall at ${it.x},${it.y}`);
  }
  for (const pr of floor.props) {
    if (!isFloorAt(floor, pr.x, pr.y)) problems.push(`prop in wall at ${pr.x},${pr.y}`);
  }
  if (!isFloorAt(floor, floor.stairs.x, floor.stairs.y)) problems.push('stairs not on floor');
  if (!isFloorAt(floor, floor.entrance.x, floor.entrance.y)) problems.push('entrance not on floor');

  return problems;
}
