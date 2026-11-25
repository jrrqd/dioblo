// DIOBLO — Loka Kadhaton · pathfinding.
//
// A* over floor tiles, used by monsters that cannot see the player. The search
// is budgeted so a crowd of monsters can never stall a frame.

import { FLOOR } from './dungeon.js';

// Returns the next step toward the target, or null when no path exists.
// `budget` bounds the number of expanded nodes; when it runs out the search
// gives up rather than blocking the frame.
export function stepToward(floor, sx, sy, tx, ty, budget = 900) {
  const { w, h, tiles } = floor;
  const start = Math.floor(sy) * w + Math.floor(sx);
  const goal = Math.floor(ty) * w + Math.floor(tx);
  if (start === goal) return null;
  if (tx < 0 || ty < 0 || tx >= w || ty >= h) return null;
  if (tiles[goal] !== FLOOR) return null;

  const came = new Int32Array(w * h).fill(-1);
  const gScore = new Float64Array(w * h).fill(Infinity);
  const open = [start];
  gScore[start] = 0;

  const hCost = (i) => {
    const x = i % w, y = (i - x) / w;
    const gx = Math.floor(tx), gy = Math.floor(ty);
    return Math.abs(x - gx) + Math.abs(y - gy);
  };

  const inOpen = new Uint8Array(w * h);
  inOpen[start] = 1;
  let expanded = 0;

  while (open.length && expanded < budget) {
    // Small maps: a linear scan beats a heap and stays allocation-free.
    let bestI = 0;
    let bestF = Infinity;
    for (let i = 0; i < open.length; i++) {
      const f = gScore[open[i]] + hCost(open[i]);
      if (f < bestF) { bestF = f; bestI = i; }
    }
    const cur = open.splice(bestI, 1)[0];
    inOpen[cur] = 0;
    if (cur === goal) return rebuild(came, cur, w);
    expanded++;

    const cx = cur % w, cy = (cur - cx) / w;
    const nb = [
      [cx + 1, cy], [cx - 1, cy], [cx, cy + 1], [cx, cy - 1],
      [cx + 1, cy + 1], [cx - 1, cy - 1], [cx + 1, cy - 1], [cx - 1, cy + 1],
    ];
    for (const [nx, ny] of nb) {
      if (nx < 0 || ny < 0 || nx >= w || ny >= h) continue;
      const ni = ny * w + nx;
      if (tiles[ni] !== FLOOR) continue;
      const diagonal = (nx !== cx && ny !== cy);
      // Do not cut corners. The game's collision uses a circle, so a diagonal
      // move through a wall corner is impossible to execute, and a path that
      // asks for one wedges the follower against the wall forever. Both
      // orthogonal neighbours must be free.
      if (diagonal) {
        if (tiles[cy * w + nx] !== FLOOR || tiles[ny * w + cx] !== FLOOR) continue;
      }
      const step = diagonal ? 1.414 : 1;
      const tentative = gScore[cur] + step;
      if (tentative >= gScore[ni]) continue;
      came[ni] = cur;
      gScore[ni] = tentative;
      if (!inOpen[ni]) { open.push(ni); inOpen[ni] = 1; }
    }
  }
  return null;
}

// Walks the parent chain back to the start and returns the first step.
function rebuild(came, cur, w) {
  let node = cur;
  while (came[node] !== -1) {
    const prev = came[node];
    if (came[prev] === -1) {
      return { x: node % w, y: Math.floor(node / w) };
    }
    node = prev;
  }
  return null;
}

// Simple straight-line steering used when the target is visible.
export function steerToward(sx, sy, tx, ty) {
  const dx = tx - sx, dy = ty - sy;
  const len = Math.hypot(dx, dy);
  if (len < 0.0001) return null;
  return { x: dx / len, y: dy / len };
}
