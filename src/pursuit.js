// An entire pursuing pack can follow the same field. Rebuild only when the
// hero crosses a tile, and only if a creature has actually lost sight of them.
import { FLOOR } from './dungeon.js';

const RADIUS = 16;

export class PursuitField {
  constructor(floor) {
    this.floor = floor;
    this.goal = -1;
    this.parent = new Int32Array(floor.tiles.length).fill(-1);
    this.queue = new Int32Array((RADIUS * 2 + 1) ** 2);
    this.count = 0;
  }

  rebuild(x, y, goal) {
    const { w, h, tiles } = this.floor;
    const { queue, parent } = this;
    for (let i = 0; i < this.count; i++) parent[queue[i]] = -1;
    this.goal = goal;
    parent[goal] = goal;
    queue[0] = goal;
    let end = 1;
    const minX = Math.max(0, x - RADIUS), maxX = Math.min(w - 1, x + RADIUS);
    const minY = Math.max(0, y - RADIUS), maxY = Math.min(h - 1, y + RADIUS);
    for (let i = 0; i < end; i++) {
      const current = queue[i], cx = current % w, cy = Math.floor(current / w);
      for (let ny = Math.max(minY, cy - 1); ny <= Math.min(maxY, cy + 1); ny++) {
        for (let nx = Math.max(minX, cx - 1); nx <= Math.min(maxX, cx + 1); nx++) {
          const index = ny * w + nx;
          if (parent[index] !== -1 || tiles[index] !== FLOOR) continue;
          if (nx !== cx && ny !== cy && (tiles[cy*w+nx] !== FLOOR || tiles[ny*w+cx] !== FLOOR)) continue;
          parent[index] = current;
          queue[end++] = index;
        }
      }
    }
    this.count = end;
  }

  next(x, y, player) {
    const w = this.floor.w;
    const gx = Math.floor(player.x), gy = Math.floor(player.y);
    const goal = gy * w + gx;
    if (goal !== this.goal) this.rebuild(gx, gy, goal);
    return this.parent[Math.floor(y) * w + Math.floor(x)];
  }
}
