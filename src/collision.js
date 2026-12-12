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
      if (dx * dx + dy * dy < r * r - 1e-12) return true;
    }
  }
  return false;
}

const EMPTY = [];
const SKIN = 1e-6;

export function bodyBlocked(bodies, ent, x, y, radius) {
  for (const other of bodies) {
    if (other===ent || other.dead) continue;
    const sum=radius+other.radius, dx=x-other.x, dy=y-other.y;
    if (dx*dx+dy*dy < sum*sum-SKIN*SKIN) return true;
  }
  return false;
}

// Clip a displacement to its first contact, then spend the remaining motion
// along that contact. Walls have square faces and round Minkowski corners.
export function moveWithSlide(isSolid, ent, dx, dy, radius, bodies=EMPTY, slide=true) {
  if (!Number.isFinite(dx) || !Number.isFinite(dy)) return false;
  const originalX=ent.x,originalY=ent.y;
  pushOut(isSolid,ent,radius,bodies);
  for(let pass=0;pass<4 && dx*dx+dy*dy>1e-14;pass++){
    const x=ent.x,y=ent.y,lenSq=dx*dx+dy*dy;
    let time=1,normalX=0,normalY=0;
    function contact(t,nx,ny) {
      if(t< -SKIN || t>time || dx*nx+dy*ny>=-1e-10)return;
      time=Math.max(0,t);normalX=nx;normalY=ny;
    }
    function circle(cx,cy,r,cornerX=0,cornerY=0) {
      const sx=x-cx,sy=y-cy,projection=-(sx*dx+sy*dy);
      if(projection<=0)return;
      const outside=sx*sx+sy*sy-r*r;
      const discriminant=projection*projection-lenSq*outside;
      if(discriminant<=0)return;
      const t=Math.max(0,outside/(projection+Math.sqrt(discriminant)));
      if(t>time)return;
      const nx=sx+t*dx,ny=sy+t*dy;
      if(cornerX*nx< -SKIN || cornerY*ny< -SKIN)return;
      const length=Math.hypot(nx,ny)||1;
      contact(t,nx/length,ny/length);
    }
    const left=Math.floor(Math.min(x,x+dx)-radius),right=Math.floor(Math.max(x,x+dx)+radius);
    const top=Math.floor(Math.min(y,y+dy)-radius),bottom=Math.floor(Math.max(y,y+dy)+radius);
    for(let row=top;row<=bottom;row++)for(let col=left;col<=right;col++){
      if(!isSolid(col,row))continue;
      if(dx){
        const nx=dx>0?-1:1,edge=dx>0?col:col+1;
        const t=(edge+nx*radius-x)/dx,along=y+dy*t;
        if(along>=row && along<=row+1)contact(t,nx,0);
      }
      if(dy){
        const ny=dy>0?-1:1,edge=dy>0?row:row+1;
        const t=(edge+ny*radius-y)/dy,along=x+dx*t;
        if(along>=col && along<=col+1)contact(t,0,ny);
      }
      circle(col,row,radius,-1,-1);circle(col+1,row,radius,1,-1);
      circle(col,row+1,radius,-1,1);circle(col+1,row+1,radius,1,1);
    }
    for(const other of bodies){
      if(other!==ent && !other.dead)circle(other.x,other.y,radius+other.radius);
    }
    ent.x=x+dx*time;ent.y=y+dy*time;
    if(time>=1 || !slide)break;
    const inward=dx*normalX+dy*normalY;
    dx=(dx-inward*normalX)*(1-time);
    dy=(dy-inward*normalY)*(1-time);
  }
  return ent.x!==originalX || ent.y!==originalY;
}

// Old saves, spawns and teleports can start inside an obstacle. Search by
// distance and accept only a position clear of both terrain and live bodies.
export function pushOut(isSolid,ent,radius,bodies=EMPTY) {
  const free=(x,y)=>!blockedAt(isSolid,x,y,radius) && !bodyBlocked(bodies,ent,x,y,radius);
  if(free(ent.x,ent.y))return false;
  for(let step=1;step<=40;step++)for(let i=0;i<16;i++){
    const angle=i*Math.PI/8, distance=step*.045;
    const x=ent.x+Math.cos(angle)*distance,y=ent.y+Math.sin(angle)*distance;
    if(free(x,y)){ent.x=x;ent.y=y;return true;}
  }
  return false;
}

// First contact with a circular hitbox, including shots that start inside.
export function circleContact(x, y, dx, dy, target, radius) {
  const ox = x - target.x, oy = y - target.y;
  const nextX = ox + dx, nextY = oy + dy;
  const bound = radius + 1e-9;
  if (Math.min(ox,nextX) > bound || Math.max(ox,nextX) < -bound ||
      Math.min(oy,nextY) > bound || Math.max(oy,nextY) < -bound) return Infinity;
  const outside = ox*ox + oy*oy - radius*radius;
  if (outside <= 0) return 0;
  const lengthSq = dx*dx + dy*dy;
  const toward = -(ox*dx + oy*dy);
  const discriminant = toward*toward - lengthSq*outside;
  if (!lengthSq || toward <= 0 || discriminant < -lengthSq*1e-9) return Infinity;
  const contact = outside / (toward + Math.sqrt(Math.max(0,discriminant)));
  return contact <= 1+1e-9 ? Math.min(1,contact) : Infinity;
}
