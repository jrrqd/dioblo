// An entire pursuing pack can follow the same field. Rebuild only when the
// hero crosses a tile, and only if a creature has actually lost sight of them.
import { FLOOR } from './dungeon.js';

const RADIUS = 16;

export class PursuitField {
  constructor(floor, scenery=[]) {
    this.floor = floor;
    this.occupied = new Set(scenery.map(body=>Math.floor(body.y)*floor.w+Math.floor(body.x)));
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
          if (parent[index] !== -1 || tiles[index] !== FLOOR || this.occupied.has(index)) continue;
          if (nx !== cx && ny !== cy && (tiles[cy*w+nx] !== FLOOR || tiles[ny*w+cx] !== FLOOR || this.occupied.has(cy*w+nx) || this.occupied.has(ny*w+cx))) continue;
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
    const sx=Math.floor(x),sy=Math.floor(y),start=sy*w+sx;
    if(this.parent[start]>=0 || !this.occupied.has(start))return this.parent[start];
    // A body can stand on the edge of a prop tile. Step into the nearest
    // reachable neighbour to rejoin the centre-to-centre field.
    let best=-1,score=Infinity;
    for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]]){
      const nx=sx+dx,ny=sy+dy,index=ny*w+nx;
      if(nx<0||nx>=w||ny<0||ny>=this.floor.h||this.parent[index]<0)continue;
      const cost=(nx+.5-x)**2+(ny+.5-y)**2+.03*((gx-nx)**2+(gy-ny)**2);
      if(cost<score){score=cost;best=index;}
    }
    return best;
  }
}
