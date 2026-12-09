// Movement profiles are intentionally independent of stats, sprite animation
// and save data. A range is the preferred distance during recovery, in tiles.
import { PursuitField } from './pursuit.js';
import { separate } from './creature-pack.js';
import { firstWallFraction } from './collision.js';

export const TACTICS={
  tuyul:             {range:1.65,flank:.28,orbit:.55,peel:.45},
  jenglot:           {range:.78,flank:.1,orbit:.2},
  pocong:            {range:1.0,hop:true},
  genderuwo:         {range:1.35,heavy:true},
  penanggalan:       {range:1.35,flank:.52,orbit:.9,peel:.35},
  mamat:             {range:4.6,orbit:.24,retreat:true},
  sintren:           {range:1.42,flank:.64,orbit:1,weave:true},
  susuk:             {range:1.05,flank:.32,orbit:.5},
  wewe_gombel:       {range:1.12,heavy:true},
  keong_emas:        {range:1.5,heavy:true},
  babi_ngepet:       {range:2.42,orbit:.27,peel:.68},
  kuntilanak:        {range:2.4,flank:.25,orbit:.62,peel:.58},
  hantu_jeruk_purut: {range:3.85,orbit:.45,retreat:true,weave:true},
  cindaku:           {range:2.55,flank:.66,orbit:.96,peel:.54},
  ahool:             {range:2.92,orbit:.65,retreat:true},
  orang_bati:        {range:3.12,flank:.42,orbit:.84,peel:.62},
  banaspati:         {range:3.34,orbit:.18,retreat:true},
  leak:              {range:4.08,orbit:.7,retreat:true},
  kuyang:            {range:2.28,flank:.53,orbit:.78,peel:.48},
  palasik:           {range:3.66,orbit:.48,retreat:true},
};

// A tile-center sample can miss a corner between samples. Traverse crossed
// grid edges so a diagonal crack between two solid tiles isn't a firing lane.
export function clearLane(floor,x,y,tx,ty) {
  return firstWallFraction(floor,x,y,tx,ty)===Infinity;
}

// An active hunter can be fooled by the Pemburu's visible decoy. The
// decision ends at commitment: a fading decoy does not retarget a shot.
export function creatureTarget(e) {
  const g=e.game,p=g.player,decoys=g.decoys;
  if(!decoys?.length || e.state!=='chase')return p;
  for(let i=decoys.length-1;i>=0;i--) {
    const d=decoys[i];
    if(d.t>0 && (d.x-e.x)**2+(d.y-e.y)**2<=36 &&
       clearLane(g.floor,e.x,e.y,d.x,d.y))return d;
  }
  return p;
}

function fieldStep(e) {
  const g=e.game;
  const field=g.pursuit ||= new PursuitField(g.floor,g.sceneryBodies());
  return field.next(e.x,e.y,g.player);
}

export function heardHero(e,distance) {
  if(e.hurtT>0)return true;
  const p=e.game.player;
  if(distance>5.5 || !(p.attackCd>0 || p.dashT>0))return false;
  // Only wake creatures which can reach the noise in the same chamber
  // or a short corridor. Don't aggro an entire disconnected room.
  let step=fieldStep(e);
  const field=e.game.pursuit;
  for(let n=0;n<8 && step>=0;n++) {
    if(step===field.goal)return true;
    step=field.parent[step];
  }
  return false;
}

export function moveCreature(e,dt,speed,distance,los,pack) {
  if(e.rootT>0){e.anim='idle';return;}
  const g=e.game,t=TACTICS[e.type];
  const ux=e.faceX,uy=e.faceY;
  let vx=ux,vy=uy;
  // A creature can see through a doorway while its shoulders still catch
  // the jamb. Navigate by the shared field until its full body clears.
  const lookAhead=Math.min(distance,1.35);
  const routing=!los || (distance>e.def.attack.range &&
    (!g.canStand(e.x+ux*.48,e.y+uy*.48) ||
     !g.canStand(e.x+ux*lookAhead,e.y+uy*lookAhead)));
  if(routing) {
    const next=fieldStep(e);
    if(next<0){e.anim='idle';return;}
    const dx=next%g.floor.w+.5-e.x,dy=Math.floor(next/g.floor.w)+.5-e.y;
    const length=Math.sqrt(dx*dx+dy*dy)||1;
    vx=dx/length;vy=dy/length;
  } else {
    let forward=1,side=0;
    const remaining=e.cd,cd=e.def.attack.cd;
    const waiting=remaining>0 || distance<=e.def.attack.range;
    if(waiting && distance<t.range+.48) {
      // A committed skirmisher retreats briefly, then returns to the edge
      // of its reach. Casters walk to a firing distance without backpedalling
      // forever. Brutes hold a stable position while preparing the next blow.
      const peel=t.peel && remaining>cd-t.peel;
      forward=peel ? -.92 : distance<t.range-.28&&t.retreat ? -.8 :
        distance<t.range-.3 && !t.heavy ? -.36 : distance>t.range+.19 ? .65 : 0;
      side=(t.orbit||0)*e.orbit;
    } else if(t.flank && distance<6) {
      side=t.flank*e.orbit;
    }
    if(t.weave)side*=Math.sin(g.floorT*3.1+e.sway);
    if(e.mods.erratic)side+=.46*Math.sin(g.floorT*5.6+e.sway);
    if(t.hop) {
      // Same average speed, with a distinct pause between Pocong's hops.
      const phase=(g.floorT*1.45+e.sway)%1;
      speed*=phase<.27 ? .19 : 1.3;
    }
    if(distance<.57)forward=-1;
    vx=ux*forward-uy*side;
    vy=uy*forward+ux*side;
  }
  separate(pack,e,vx,vy);
  if(routing) {
    // Queue behind the next actor rather than drifting sideways into the
    // wall. Preserve a lateral nudge to clear an exactly coincident spawn.
    const forward=Math.max(-.1,Math.min(1,1+vx*e.spaceX+vy*e.spaceY));
    const side=Math.max(-.14,Math.min(.14,vx*e.spaceY-vy*e.spaceX));
    const x=vx;
    vx=x*forward-vy*side;
    vy=vy*forward+x*side;
  } else {
    vx+=e.spaceX;vy+=e.spaceY;
  }
  const length=Math.sqrt(vx*vx+vy*vy);
  if(length<.045){e.anim='idle';return;}
  const step=speed*dt/Math.max(1,length);
  const x=e.x,y=e.y;
  g.moveEntity(e,vx*step,vy*step);
  const moved=(e.x-x)**2+(e.y-y)**2;
  if(moved<step*step*.025 && los && (!e.turnAfter||g.floorT>=e.turnAfter)) {
    e.orbit*=-1;
    e.turnAfter=g.floorT+.28;
  }
  e.anim='walk';
}
