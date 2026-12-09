// DIOBLO — Loka Kadhaton · collision.
//
// A circle against a tile grid. The naive version — "all four corner tiles
// must be walkable" — has a fatal flaw: an entity that drifts to within its
// radius of a wall corner is blocked on BOTH axes at once and can never move
// again. The player gets wedged in a doorway and the game silently eats the
// rest of the run.
//
// The correct test is the distance from the circle's centre to the solid
// tile's rectangle. Touching a corner exactly (distance == radius) is not a
// collision, so the entity can always slide along a wall.

import { isFloorAt } from './dungeon.js';

// Position of the first solid grid edge along the segment, as a fraction
// of its total length. Infinity means the whole path is open. An exact grid
// corner crossing requires both adjacent tiles to be open.
export function firstWallFraction(floor, x, y, tx, ty) {
  if (!Number.isFinite(tx) || !Number.isFinite(ty)) return 0;
  let cx = Math.floor(x), cy = Math.floor(y);
  if (!isFloorAt(floor, cx, cy)) return 0;
  const endX = Math.floor(tx), endY = Math.floor(ty);
  const dx = tx - x, dy = ty - y;
  const sx = Math.sign(dx), sy = Math.sign(dy);
  const stepX = dx ? 1 / Math.abs(dx) : Infinity;
  const stepY = dy ? 1 / Math.abs(dy) : Infinity;
  let edgeX = dx ? ((sx > 0 ? cx + 1 : cx) - x) / dx : Infinity;
  let edgeY = dy ? ((sy > 0 ? cy + 1 : cy) - y) / dy : Infinity;
  while (cx !== endX || cy !== endY) {
    const crossX = cx === endX ? Infinity : edgeX;
    const crossY = cy === endY ? Infinity : edgeY;
    const at = Math.min(crossX, crossY);
    if (Math.abs(crossX - crossY) < 1e-8) {
      if (!isFloorAt(floor, cx + sx, cy) || !isFloorAt(floor, cx, cy + sy)) return at;
      cx += sx; cy += sy;
      edgeX += stepX; edgeY += stepY;
    } else if (crossX < crossY) {
      cx += sx;
      edgeX += stepX;
    } else {
      cy += sy;
      edgeY += stepY;
    }
    if (!isFloorAt(floor, cx, cy)) return at;
  }
  return Infinity;
}

export function blockedAt(isSolid, x, y, r) {
  const minX = Math.floor(x - r), maxX = Math.floor(x + r);
  const minY = Math.floor(y - r), maxY = Math.floor(y + r);
  for (let ty = minY; ty <= maxY; ty++) {
    for (let tx = minX; tx <= maxX; tx++) {
      if (!isSolid(tx, ty)) continue;
      // Closest point on this tile's rectangle to the circle centre.
      const cx = tx > x ? tx : (tx + 1 < x ? tx + 1 : x);
      const cy = ty > y ? ty : (ty + 1 < y ? ty + 1 : y);
      const dx = x - cx, dy = y - cy;
      if (dx * dx + dy * dy < r * r) return true;
    }
  }
  return false;
}

// Moves an entity, sliding along a wall instead of stopping dead against it.
// Returns true if anything moved.
export function moveWithSlide(isSolid, ent, dx, dy, r) {
  if (dx === 0 && dy === 0) return false;
  const nx = ent.x + dx, ny = ent.y + dy;
  if (!blockedAt(isSolid, nx, ny, r)) {
    ent.x = nx; ent.y = ny;
    return true;
  }
  let moved = false;
  if (dx !== 0 && !blockedAt(isSolid, nx, ent.y, r)) {
    ent.x = nx;
    moved = true;
  }
  if (dy !== 0 && !blockedAt(isSolid, ent.x, ny, r)) {
    ent.y = ny;
    moved = true;
  }

  // Guaranteed-progress fallback. The circle model can consider an entity
  // blocked while the tile it stands in is perfectly walkable — a body that
  // has drifted a few hundredths into a wall face. Without this escape
  // hatch, that entity can never move again and the run silently dies.
  // The fallback ignores the radius and only asks whether the destination
  // tile is walkable, so it only ever fires when the strict test would have
  // trapped the entity.
  if (!moved) {
    const tileFree = (x, y) => !isSolid(Math.floor(x), Math.floor(y));
    if (dx !== 0 && tileFree(nx, ent.y)) { ent.x = nx; moved = true; }
    else if (dy !== 0 && tileFree(ent.x, ny)) { ent.y = ny; moved = true; }
  }
  return moved;
}

// Nudges an entity out of a solid tile. Without this, an entity that spawns
// or gets knocked into a wall stays inside it forever.
export function pushOut(isSolid, ent, r) {
  if (!blockedAt(isSolid, ent.x, ent.y, r)) return false;
  // Sixteen directions, tried at a couple of distances.
  const dirs = [];
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2;
    dirs.push([Math.cos(a), Math.sin(a)]);
  }
  dirs.sort((p, q) => (p[0] * p[0] + p[1] * p[1]) - (q[0] * q[0] + q[1] * q[1]));
  for (const d of [r + 0.02, r * 0.6, 0.05]) {
    for (const [sx, sy] of dirs) {
      const px = ent.x + sx * d;
      const py = ent.y + sy * d;
      if (!blockedAt(isSolid, px, py, r)) {
        ent.x = px; ent.y = py;
        return true;
      }
    }
  }
  return false;
}
