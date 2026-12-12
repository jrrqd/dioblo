// Cosmetic history belongs to this generated floor only. It never touches
// the character save, the simulation RNG or the online snapshot.
import { FLOOR } from './dungeon.js';

const journeys=new WeakMap();
const STEP=.70; // two footfalls per four-frame stride at 2.85 frames/tile
const CAPACITY=48;
export const DUST=0, WET=1, LEAF=2, RED=3;
const carry=[0,5,2,6];

function roomAt(f,tile){
  const x=tile%f.w,y=Math.floor(tile/f.w);
  if(f.rooms)for(let i=0;i<f.rooms.length;i++){
    const r=f.rooms[i];
    if(x>=r.x && y>=r.y && x<r.x+r.w && y<r.y+r.h)return i;
  }
  return -1;
}

function visit(j,tile){
  if(j.tile===tile)return;
  j.tile=tile;
  const i=roomAt(j.floor,tile);
  if(i>=0 && !j.seen[i]){
    j.seen[i]=1;
    j.visited++;
  }
  j.inCourt=i>=0 && !!j.floor.rooms[i].court;
}

export function floorJourney(floor){
  let j=journeys.get(floor);
  if(!j){
    const total=floor.rooms?.length||0;
    j={floor,total,visited:0,seen:new Uint8Array(total),tile:-1,
      steps:Array.from({length:CAPACITY},()=>({})),head:0,count:0,remaining:STEP,
      foot:1,coating:DUST,left:0,until:0};
    journeys.set(floor,j);
  }
  return j;
}

// The same ring feeds the recent path on the chart and a much shorter
// sequence of fading scuffs on the masonry. No allocations on the walk path.
export function recentStep(j,back){
  return j.steps[(j.head+CAPACITY-1-back)%CAPACITY];
}

function surfaceAt(plan,hero,tile,x,y){
  const stains=hero.game?.fx?.decals;
  // Look up combat residue only on contact, bounded even after a long fight.
  if(stains)for(let n=stains.length-1;n>=0;n--){
    const d=stains[n];
    if((x-d.x)**2+(y-d.y)**2<(.077*d.r)**2)return RED;
  }
  return plan[tile]||DUST;
}

export function traceJourney(f,hero,time,surfaces,animate){
  const j=floorJourney(f);
  if(!hero || hero.dead)return j;
  const {x,y}=hero;
  const tile=Math.floor(y)*f.w+Math.floor(x);
  if(!(x>=0 && y>=0 && x<f.w && y<f.h) || f.tiles[tile]!==FLOOR)return j;
  visit(j,tile);
  const startX=j.x,startY=j.y;
  if(x===startX && y===startY)return j;
  j.x=x;j.y=y;
  if(startX===undefined)return j;
  const dx=x-startX,dy=y-startY;
  const length=Math.hypot(dx,dy);
  // On spawn, teleport or a large correction, start a fresh trace and
  // never draw a straight trail through the intervening walls.
  if(length>2){
    j.count=0;j.remaining=STEP;j.left=0;
    return j;
  }
  if(j.remaining>length){
    j.remaining-=length;
    return j;
  }
  const ux=dx/length,uy=dy/length;
  // Rotate into screen space before the 2:1 vertical foreshortening.
  const direction=Math.round(Math.atan2(dx+dy,dx-dy)*4/Math.PI)&7;
  for(;j.remaining<=length;j.remaining+=STEP){
    const px=startX+ux*j.remaining,py=startY+uy*j.remaining;
    const index=Math.floor(py)*f.w+Math.floor(px);
    if(f.tiles[index]!==FLOOR)continue;
    const s=j.steps[j.head];
    j.head=(j.head+1)%CAPACITY;
    j.count=Math.min(j.count+1,CAPACITY);
    j.foot=-j.foot;
    s.x=px-uy*j.foot*.115;s.y=py+ux*j.foot*.115;
    s.dir=direction;s.at=time;s.material=DUST;s.strength=0;
    if(!animate || j.inCourt || hero.dashT>0 || hero.networkPose?.state==='dash'){
      j.left=0;
      continue;
    }
    const surface=surfaceAt(surfaces,hero,index,px,py);
    if(surface){
      j.coating=surface;
      j.left=carry[surface];
      j.until=time+4;
    }
    if(j.left && time<j.until){
      s.material=j.coating;
      s.strength=.34+.60*j.left/carry[j.coating];
      j.left--;
    }else s.strength=.43;
  }
  j.remaining-=length;
  return j;
}

// A wash of verdigris on explored rooms, clipped to the actual paved tiles.
// Bake only when opening the chart after entering a new chamber.
function exploredInk(j){
  if(j.ink && j.washed===j.visited)return j.ink;
  const {floor:f}=j;
  if(!j.ink){
    j.ink=document.createElement('canvas');
    j.ink.width=f.w*4;j.ink.height=f.h*4;
    j.washed=0;
    j.painted=new Uint8Array(j.total);
  }
  const c=j.ink.getContext('2d');
  c.fillStyle='#397f748f';
  for(let n=0;n<j.total;n++){
    if(!j.seen[n] || j.painted[n])continue;
    const room=f.rooms[n];
    for(let y=room.y;y<room.y+room.h;y++)for(let x=room.x;x<room.x+room.w;x++){
      if(f.tiles[y*f.w+x]===FLOOR)c.fillRect(x*4,y*4,4,4);
    }
    j.painted[n]=1;
  }
  j.washed=j.visited;
  return j.ink;
}

export function drawJourney(ctx,f,basis){
  const j=floorJourney(f);
  if(!j.visited && !j.count)return;
  const z=basis.zoom;
  ctx.save();
  ctx.transform(z/4,z/8,-z/4,z/8,basis.x,basis.y);
  if(j.visited)ctx.drawImage(exploredInk(j),0,0);
  ctx.restore();
  // Keep each dot round at every chart scale. Dot size and brightness
  // taper toward the older end, distinct from the solid navigation line.
  ctx.save();
  ctx.fillStyle='#b7ffde';ctx.strokeStyle='#132e2b';ctx.lineWidth=.68;
  const spacing=Math.max(1,Math.ceil(2.2/z));
  for(let n=2;n<j.count;n+=spacing){
    const s=recentStep(j,n);
    const u=1-n/CAPACITY;
    ctx.globalAlpha=.3+.7*u;
    ctx.beginPath();
    ctx.arc(basis.x+(s.x-s.y)*z,basis.y+(s.x+s.y)*z*.5,.52+.46*u,0,Math.PI*2);
    ctx.stroke();ctx.fill();
  }
  ctx.restore();
}
