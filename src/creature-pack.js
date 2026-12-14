// A floor can have over 150 actors. Build the neighborhood index lazily,
// only when at least one ordinary creature is actively pursuing. Never push
// a neighbour: the owner of an attack warning must stay where it committed.
const CELL=1.5;
const RANGE=13;
export const ACTIVE_RANGE=17;
const BODY_RANGE=ACTIVE_RANGE+2;
const START_GAP=.21;
const IMPACT_GAP=.17;

export function packFor(game) {
  const list=game.enemies;
  if(!list || list.length<2)return null;
  let pack=game.creaturePack;
  if(!pack || pack.floor!==game.floor || pack.list!==list) {
    const cols=Math.ceil(game.floor.w/CELL)+2;
    const rows=Math.ceil(game.floor.h/CELL)+2;
    pack=game.creaturePack={
      floor:game.floor,list,cols,tick:-1,nextStart:0,
      cells:new Int32Array(cols*rows),links:new Int32Array(list.length),active:[],bodies:[],
    };
  }
  const now=game.floorT;
  if(pack.tick===now)return pack;
  if(now<pack.tick)pack.nextStart=0;
  pack.tick=now;
  pack.cells.fill(-1);
  pack.active.length=0;
  if(pack.links.length<list.length)pack.links=new Int32Array(list.length);
  const hero=game.player;
  pack.left=hero.x-BODY_RANGE;pack.right=hero.x+BODY_RANGE;
  pack.top=hero.y-BODY_RANGE;pack.bottom=hero.y+BODY_RANGE;
  pack.bodies.length=0;
  pack.count=list.length;
  for(let i=0;i<list.length;i++) {
    const other=list[i];
    if(other.dead || other.x<pack.left || other.x>pack.right ||
       other.y<pack.top || other.y>pack.bottom)continue;
    pack.bodies.push(other);
    if(Math.abs(other.x-hero.x)>RANGE||Math.abs(other.y-hero.y)>RANGE)continue;
    const key=(Math.floor(other.y/CELL)+1)*pack.cols+Math.floor(other.x/CELL)+1;
    pack.links[i]=pack.cells[key];
    pack.cells[key]=i;
    if(!other.isBoss)other.packIndex=i;
    if(other.state==='wind'||other.state==='charge')pack.active.push(other);
  }
  return pack;
}

// Reserve a readable beat, not a turn. Packs can layer different warnings,
// but can't open three attacks on one frame or hide a jab under a finisher.
export function reserveAttack(pack,e,windup) {
  if(!pack)return true;
  if(pack.tick<pack.nextStart || pack.active.length>=3)return false;
  for(const other of pack.active) {
    if(other.state==='charge')continue;
    if(Math.abs(other.wind-windup)<IMPACT_GAP || (other.isBoss&&other.cast?.finisher))return false;
  }
  pack.active.push(e);
  pack.nextStart=pack.tick+START_GAP;
  return true;
}

export function separate(pack,e,dirX,dirY) {
  let x=0,y=0,blocked=0;
  if(pack) {
    const cellX=Math.floor(e.x/CELL)+1,cellY=Math.floor(e.y/CELL)+1;
    for(let row=cellY-1;row<=cellY+1;row++)for(let col=cellX-1;col<=cellX+1;col++) {
      for(let i=pack.cells[row*pack.cols+col];i>=0;i=pack.links[i]) {
        const o=pack.list[i];
        if(o===e||o.dead)continue;
        let dx=e.x-o.x,dy=e.y-o.y;
        const d2=dx*dx+dy*dy;
        if(d2>=2.25)continue;
        const d=Math.sqrt(d2);
        if(d<.0001) {
          // Exact overlap after a blink. Give both actors opposite exits.
          dx=e.packIndex<i?-1:1;dy=0;
        } else {dx/=d;dy/=d;}
        const gap=o.isBoss?1.4:1.04;
        if(d<gap) {
          const weight=(gap-d)*3.6;
          x+=dx*weight;
          y+=dy*weight;
        }
        if(d<1.25 && dirX*dx+dirY*dy<-.77)blocked=Math.max(blocked,1.25-d);
      }
    }
  }
  e.spaceX=x+dirY*blocked*e.orbit*1.7;
  e.spaceY=y-dirX*blocked*e.orbit*1.7;
}
