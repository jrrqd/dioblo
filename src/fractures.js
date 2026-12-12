// Index by tile instead of prop order. Removing one prop must never change
// the identity of another, including when a party restores a saved floor.
import {FLOOR,WALL} from './dungeon.js';
import {firstWallFraction,circleContact} from './collision.js';

const radii={pillar:.35,urn:.27,banner:.19,rubble:.25};

export function prepareScenery(f){
  const parts=f.breakables=new Map();
  if(f.layout==='practice' || f.kind==='lord')return;
  const {w,h,tiles}=f;
  for(const prop of f.props){
    const {x,y,kind}=prop;
    if(radii[kind])parts.set(y*w+x,{x:x+.5,y:y+.5,kind,radius:radii[kind],prop});
  }
  // Only split thin interior partitions and projecting corners. Outer walls,
  // fixtures and the immediate surroundings of either gate are permanent.
  const walls=[];
  for(let y=1;y<h-1;y++)for(let x=1;x<w-1;x++){
    const id=y*w+x;
    if(tiles[id]!==WALL)continue;
    const sides=[tiles[id-1],tiles[id+1],tiles[id-w],tiles[id+w]];
    if(sides.includes(0) || sides.filter(t=>t===FLOOR).length<2)continue;
    if(f.torches.some(t=>t.x===x && t.y===y) ||
       [f.stairs,f.entrance].some(t=>Math.abs(t.x-x)+Math.abs(t.y-y)<3))continue;
    const through=(sides[0]===FLOOR && sides[1]===FLOOR) || (sides[2]===FLOOR && sides[3]===FLOOR);
    if(!through && ((Math.imul(id,2654435761)^f.seed)>>>0)%3!==0)continue;
    if(walls.some(p=>Math.abs(p.x-x)+Math.abs(p.y-y)<6))continue;
    walls.push({x,y});
    parts.set(id,{x:x+.5,y:y+.5,kind:'wall'});
  }
}

// The grid traversal resolves exact corner ties. Probe just inside the
// struck edge, including the two side tiles when crossing a diagonal.
function struckWall(f,x,y,dx,dy,fraction){
  if(!Number.isFinite(fraction))return;
  const ix=x+dx*fraction,iy=y+dy*fraction;
  const sx=Math.sign(dx)*1e-7,sy=Math.sign(dy)*1e-7;
  const a=Math.floor(ix+sx),b=Math.floor(iy+sy);
  const ids=[Math.floor(iy-sy)*f.w+a,b*f.w+Math.floor(ix-sx),b*f.w+a];
  return ids.find(id=>f.tiles[id]===WALL);
}

export function sceneryHit(f,x,y,dx,dy,wall){
  if(!f.breakables?.size)return null;
  let first=wall,id=struckWall(f,x,y,dx,dy,wall);
  for(const prop of f.props){
    const key=prop.y*f.w+prop.x,part=f.breakables.get(key);
    if(!part)continue;
    const at=circleContact(x,y,dx,dy,part,part.radius);
    if(at<first){first=at;id=key;}
  }
  return f.breakables.has(id)?{id,at:first}:null;
}

export function sweepScenery(f,origin,radius,aim,cos=-1){
  const hits=[];
  if(!f.breakables)return hits;
  for(const [id,p] of f.breakables){
    const dx=p.x-origin.x,dy=p.y-origin.y,d=Math.hypot(dx,dy);
    if(d>radius || (aim && dx*aim.x+dy*aim.y<cos*d))continue;
    const wall=firstWallFraction(f,origin.x,origin.y,p.x,p.y);
    if(wall===Infinity || struckWall(f,origin.x,origin.y,dx,dy,wall)===id)hits.push(id);
  }
  return hits;
}

export function fracture(f,id){
  const part=f.breakables?.get(id);
  if(!part)return;
  // Retain the generated layout for seeded art, including late joiners.
  // Rebuilding a neighbouring chunk must not move statues or vegetation.
  f.sceneryPlan ||= {tiles:f.tiles.slice(),props:f.props.slice()};
  f.breakables.delete(id);
  if(part.kind==='wall')f.tiles[id]=FLOOR;
  else f.props.splice(f.props.indexOf(part.prop),1);
  // Wall faces and contact shading extend into adjacent mesh chunks.
  const dirty=f.chunkRevisions ||= new Map();
  const x=Math.floor(part.x),y=Math.floor(part.y);
  const revision=f.revision=(f.revision||0)+1;
  for(let j=y-1;j<=y+1;j++)for(let i=x-1;i<=x+1;i++)
    dirty.set((j&~7)*f.w+(i&~7),revision);
  return part;
}
