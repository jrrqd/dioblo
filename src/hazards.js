// The room seed fixes the vents. The simulation clock fixes the strike, even
// after restoring a room or joining an expedition in progress.
import {kumPlan,insideKum} from './kumbookarno.js';
import {isFloorAt} from './dungeon.js';

export const PERIOD=120, WARNING=40, RADIUS=1.35; // ticks at 20 Hz
export const HAZARDS={
  fire:{name:'Semburan Bara',color:'#ff752e',core:'#ffe88d'},
  spores:{name:'Spora Beracun',color:'#a7e43d',core:'#efffa9'},
  storm:{name:'Petir Gaib',color:'#78bbff',core:'#defaff'},
};

export function placeHazards(f){
  if(f.layout==='practice' || f.kind==='lord')return [];
  const type=['kawah_bara','goa_nangka'].includes(f.biome.id)?'fire':
    ['hutan_larangan','akar_prahara','makam_jeruk_purut'].includes(f.biome.id)?'spores':'storm';
  const sites=[],busy=[...f.props,...f.torches,...f.items,...f.monsters];
  for(const r of f.rooms){
    if(r.role!=='normal')continue;
    // Leave a walkable apron outside the strike circle on all four sides.
    let best=null,score=Infinity;
    for(let y=r.y+2;y<r.y+r.h-2;y++)for(let x=r.x+2;x<r.x+r.w-2;x++){
      const d=(x-r.cx)**2+(y-r.cy)**2;
      if(d>=score || f.dist[y*f.w+x]<0 || !isFloorAt(f,x,y))continue;
      if(!isFloorAt(f,x-2,y) || !isFloorAt(f,x+2,y) ||
         !isFloorAt(f,x,y-2) || !isFloorAt(f,x,y+2))continue;
      if(busy.some(b=>(b.x-x)**2+(b.y-y)**2<=2))continue;
      if(f.props.some(b=>Math.max(Math.abs(b.x-x),Math.abs(b.y-y))<=2))continue;
      best={x:x+.5,y:y+.5,type,offset:(f.seed%40+sites.length*40)%PERIOD};
      score=d;
    }
    if(best)sites.push(best);
    if(sites.length>=(f.depth===1?1:3))break;
  }
  // Do not stack an eruption with a compulsory roll dodge. Filter only
  // after selection so all other vents retain their positions and phases.
  const lair=kumPlan(f);
  return lair ? sites.filter(h=>!insideKum(lair,h)) : sites;
}

export function insideHazard(h,p){
  return (h.x-p.x)**2+(h.y-p.y)**2<=RADIUS*RADIUS;
}

export function hazardDamage(maxHp){
  return Math.ceil(maxHp*.14);
}

export function hazardPhase(scene,h){
  return ((scene.lastTick ?? Math.round(scene.floorT*60)/3)+h.offset)%PERIOD;
}
