import {KUM,KUM_DEF} from '../kumbookarno.js';
import {HAZARDS} from '../hazards.js';
import { MONSTERS } from '../data/monsters.js';

// Freeze the facts on the first authoritative death frame. A later party
// descent must never add floors or equipment to a fallen hero's report.
export function fallenReport(frame,hero) {
  const events=frame.events || [];
  const death=events.find(e=>e.kind==='death' && e.actor===hero.id);
  const hit=death && events.find(e=>e.kind==='hurt' && e.id===death.id-1 &&
    e.tick===death.tick && e.target===hero.id);
  const enemy=hit && frame.enemies.find(e=>e.id===hit.actor);
  return {online:true,name:hero.name,cls:hero.cls,gender:hero.gender,level:hero.level,
    deepest:frame.depth,kills:hero.kills,gold:hero.gold,room:frame.room,
    learned:hero.skills.filter(s=>hero.level>=s.unlockAt).length,
    cause:enemy?.type===KUM ? KUM_DEF.name : MONSTERS[enemy?.type]?.name ?? HAZARDS[hit?.actor]?.name,lastHit:hit?.value};
}

export function canWatch(a){
  return a && !a.dead && a.snapshotRow?.online;
}

export function watchPeer(g,step=1){
  if(!g.fallen || g.controls.expired)return false;
  const peers=g.allies,from=peers.indexOf(g.watching);
  for(let i=1;i<=peers.length;i++){
    const next=peers[(from+step*i+peers.length)%peers.length];
    if(canWatch(next)){
      g.watching=next;g.deathSummary=null;
      g.cam.x=next.x;g.cam.y=next.y;
      g.controls.root.hidden=false;
      g.controls.showSpectator(next);
      return true;
    }
  }
  return false;
}

export function showResult(g){
  if(!g.fallen)return;
  g.watching=null;
  g.deathSummary=g.fallen;
  g.controls.root.hidden=true;
  g.showMap=false;
  g.controls.party.open=false;
  g.host.input.reset();
}
