import {hazardPhase,PERIOD,WARNING} from './hazards.js';
import {prepareScenery,fracture} from './fractures.js';

export function resetEnvironment(g){
  prepareScenery(g.floor);
  g.fractures=[];
}

function sound(g,p,key,type,remaining){
  const listener=g.watching||g.player;
  const dx=p.x-listener.x,dy=p.y-listener.y;
  const distance=Math.hypot(dx,dy);
  if(distance>=12)return;
  const volume=Math.min(1,(12-distance)/9)**2;
  const pan=Math.max(-1,Math.min(1,(dx-dy)/12));
  g.audio.play(key,{type,volume,pan,remaining});
  if(key!=='ventWarning' && !g.app.data.settings.reducedMotion)
    g.fx.shake(volume*(key==='ventImpact'?1.8:type==='stone'?1.3:.65));
  return true;
}

export function breakScenery(g,id,old=false){
  const part=fracture(g.floor,id);
  if(!part)return;
  const {x,y,kind}=part;
  g.fractures.push({x,y,kind,age:old?Infinity:0,seed:(g.floor.seed^Math.imul(id,7919))>>>0});
  g._collisionFloor=g.pursuit=g.floorRoute=null;
  if(g.routeStop)g.routeStop.tile=-1;
  if(kind==='wall'){
    g.chartFloor=g.hud.floor=null;
    if(g.paving)g.paving.floor=null;
  }
  if(!old)sound(g,part,'break',kind==='urn'?'ceramic':kind==='banner'?'wood':'stone');
}

export function advanceEnvironment(g,dt){
  if(g.fractures?.length)for(let i=g.fractures.length-1;i>=0;i--){
    const part=g.fractures[i];
    if(part.age>=1.2)break;
    part.age+=dt;
  }
  if(!g.hazards?.length)return;
  // Phase crossings also work with sparse multiplayer snapshots. Never
  // replay an old blast when joining a room or returning from suspension.
  for(const h of g.hazards){
    const age=hazardPhase(g,h);
    if(age>=PERIOD-WARNING && age<PERIOD-4 && !h.warned)
      h.warned=sound(g,h,'ventWarning',h.type,(PERIOD-age)/20);
    if(age<PERIOD-WARNING)h.warned=false;
    if(age<6 && h.previous>PERIOD-WARNING)
      sound(g,h,'ventImpact',h.type);
    h.previous=age;
  }
}
