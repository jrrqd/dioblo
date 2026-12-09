import { attachCourt } from './court-plan.js';
// DIOBLO — Loka Kadhaton · dungeon floor generator.
//
// Floors are carved rooms-and-corridors in solid stone, Diablo-style, rather
// than a grid maze. The generator is seeded so a floor can be regenerated
// exactly, which is what makes the verifier in tools/verify_gen.mjs possible.

import { biomeFor, floorKind, lordFor, DEBUTS } from './data/biomes.js';
import { MONSTERS } from './data/monsters.js';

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

// Each digit is a position on a three-by-three plan, numbered left to
// right from the north. Paths sharing a digit meet in the same chamber.
// The first digit marks the gate. Other floors retain freeform generation.
const plans = {
  1: ['pendapa', '741', '345', '30125'],
  2: ['pekuburan', '03678521', '147', '01'],
  4: ['beringin', '630125876', '34'],
  5: ['benteng', '678', '63012', '852', '741'],
  8: ['kaldera', '76301', '78521'],
  9: ['kepundan', '345', '30125', '36785'],
  15: ['pelinggih', '741', '678', '630', '852', '012', '345'],
};
const introduced = new Map(Object.entries(DEBUTS).map(([d,id]) => [id,Number(d)]));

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
  const plan = plans[depth];
  const nodes = new Map();
  if (plan) {
    const mirror = rng() < .5, turn = ri(0, 3);
    for (const path of plan.slice(1)) {
      for (const key of path) {
        if (nodes.has(key)) continue;
        let col = Number(key)%3, row = Math.floor(Number(key)/3);
        if (mirror) col = 2-col;
        for (let i=0; i<turn; i++) [col,row] = [2-row,col];
        const cx = Math.floor(6 + col*(size-13)/2);
        const cy = Math.floor(6 + row*(size-13)/2);
        const round = [4,5,8,9].includes(depth);
        const halfW = depth===2 ? 3 : key==='4' || kind==='lord' ? 5 : ri(4,5);
        const halfH = depth===2 ? 5 : kind==='lord' ? 5 : ri(3,5);
        const room = {cx,cy,x:cx-halfW,y:cy-halfH,w:2*halfW+1,h:2*halfH+1,
          role:'normal', cut:round ? ri(2,3) : 0};
        rooms.push(room);
        nodes.set(key,room);
      }
    }
  }
  const attempts = plan ? 0 : 90;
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
      for (let x = r.x; x < r.x + r.w; x++) {
        if (r.cut && Math.abs(x-r.cx)+Math.abs(y-r.cy) > (r.w+r.h)/2-1-r.cut) continue;
        tiles[idx(x, y)] = FLOOR;
      }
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

  if (plan) {
    for (const path of plan.slice(1)) {
      for (let i=1; i<path.length; i++) connect(nodes.get(path[i-1]),nodes.get(path[i]));
    }
    // A seeded shortcut changes the route without cutting across the caldera.
    if (depth !== 8 && rng() < .5) {
      const edges = ['01','12','34','45','67','78','03','14','25','36','47','58']
        .filter(([a,b]) => nodes.has(a) && nodes.has(b) &&
          !plan.slice(1).some(path => path.includes(a+b) || path.includes(b+a)));
      if (edges.length) {
        const [a,b] = ch(edges);
        connect(nodes.get(a),nodes.get(b));
      }
    }
  } else {
    for (let i = 1; i < sorted.length; i++) connect(sorted[i - 1], sorted[i]);

    // Extra edges make loops. A pure tree forces constant backtracking and the
    // floor stops feeling like a dungeon and starts feeling like a maze.
    const extra = 2 + Math.floor(rng() * 3);
    for (let i = 0; i < extra; i++) {
      const a = rooms[ri(0, rooms.length - 1)];
      const b = rooms[ri(0, rooms.length - 1)];
      if (a !== b) connect(a, b);
    }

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

  const pool = biome.pool.filter(([id]) => {
    const m = MONSTERS[id];
    return m && depth >= (TIER_DEPTH[m.tier] || 1) && depth >= (introduced.get(id) || 1);
  }).flatMap(([id,weight]) => Array(weight).fill(id));

  // Reserve landmarks before rolling packs. Sampling without replacement
  // keeps loot visible and prevents enemies stacking at the mouth of a room.
  const occupied = new Uint8Array(w*h);
  const reserve = (x,y) => {
    occupied[idx(x,y)] = 1;
    return {x,y};
  };
  reserve(entrance.cx,entrance.cy);
  const stairs = reserve(boss.cx,boss.cy+(kind==='lord' ? 2 : 0));
  const treasure = rooms.find(r => r.role==='treasure');
  if (treasure) items.push({...reserve(treasure.cx,treasure.cy),base:'chest',ilvl:depth,chest:true});
  if (kind==='lord') {
    monsters.push({...reserve(boss.cx,boss.cy),type:lordFor(depth),champion:false,lord:true});
  } else if (kind==='champion') {
    monsters.push({...reserve(boss.cx+1,boss.cy),type:ch(pool),champion:true});
  }
  const chambers = rooms.slice(1).sort((a,b)=>dist[idx(a.cx,a.cy)]-dist[idx(b.cx,b.cy)]);
  const spaces = new Map();
  for (const r of rooms) {
    const cells = [];
    for (let y=r.y; y<r.y+r.h; y++) for (let x=r.x; x<r.x+r.w; x++) {
      const i = idx(x,y);
      if (tiles[i]===FLOOR && !occupied[i] && (r===entrance || dist[i]>=8)) cells.push(i);
    }
    spaces.set(r,cells);
  }
  function take(r) {
    const cells = spaces.get(r);
    if (!cells.length) return null;
    const at = ri(0,cells.length-1), i = cells[at];
    cells[at] = cells[cells.length-1];
    cells.pop();
    return {x:i%w,y:Math.floor(i/w)};
  }
  const chance = depth<3 ? 0 : Math.min(.16,.02+depth*.004);
  for (const r of chambers) {
    const count = r===boss && kind==='lord' ? 2 : ri(...biome.count);
    for (let i=0; i<count; i++) {
      const spot = take(r);
      if (!spot) break;
      const debut = r===chambers[0] && i===0 && DEBUTS[depth];
      monsters.push({...spot,type:debut || ch(pool),champion:!debut && rng()<chance});
    }
  }
  for (let i=0; i<2+Math.floor(depth*.35); i++) {
    const spot = take(ch(chambers));
    if (spot) items.push({...spot,base:'loot',ilvl:depth});
  }
  for (const r of rooms) {
    for (let i=0; i<3; i++) {
      if (rng()>.35) continue;
      const spot = take(r);
      if (spot) props.push({...spot,kind:ch(biome.props)});
    }
    for (let x=r.x; x<r.x+r.w; x++) {
      if (rng()>biome.wallTorch) continue;
      let y = r.y;
      while (y<r.cy && !isFloor(x,y)) y++;
      if (tiles[idx(x,y-1)]===WALL) torches.push({x,y:y-1});
    }
  }

  // Frame the entry with fire, leaving connecting corridors clear.
  for (const side of [0,1]) {
    for (const offset of [0,-1,1,-2,2]) {
      const x=side ? entrance.x-1 : entrance.cx+offset;
      const y=side ? entrance.cy+offset : entrance.y-1;
      if(tiles[y*w+x]!==2)continue;
      if(!torches.some(t=>Math.abs(t.x-x)+Math.abs(t.y-y)<3))torches.push({x,y});
      break;
    }
  }


  const floor={
    depth, seed: seed >>> 0, w, h, tiles,
    rooms, biome, kind, layout: plan?.[0] || 'ruins',
    entrance: { x: entrance.cx, y: entrance.cy },
    stairs,
    monsters, items, props, torches,
    dist,
  };
  if(kind==='lord'){
    attachCourt(floor);
    floor.dist=bfsDistances(floor.tiles,floor.w,floor.h,floor.entrance.x,floor.entrance.y);
  }
  return floor;
}

// Breadth-first distance from a start tile across floor tiles.
export function bfsDistances(tiles, w, h, sx, sy) {
  const dist = new Int32Array(w * h).fill(-1);
  if (sx < 0 || sy < 0 || sx >= w || sy >= h) return dist;
  const q = new Int32Array(w*h);
  q[0] = sy*w+sx;
  dist[q[0]] = 0;
  let head = 0, tail = 1;
  function visit(i,d) {
    if (tiles[i]!==FLOOR || dist[i]!==-1) return;
    dist[i] = d;
    q[tail++] = i;
  }
  while (head<tail) {
    const cur = q[head++], x = cur%w, d = dist[cur]+1;
    if (x>0) visit(cur-1,d);
    if (x<w-1) visit(cur+1,d);
    if (cur>=w) visit(cur-w,d);
    if (cur<tiles.length-w) visit(cur+w,d);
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
