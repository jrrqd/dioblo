import {mastery,pathRank,TREE,HEAL,RECOVERY} from './skill-tree.js';
import {insideKum} from './kumbookarno.js';
import {firstWallFraction} from './collision.js';
import {sceneryHit} from './fractures.js';

function visible(f,a,b){
  return firstWallFraction(f,a.x,a.y,b.x,b.y)===Infinity &&
    !sceneryHit(f,a.x,a.y,b.x-a.x,b.y-a.y,Infinity);
}

// Resolve after the base spell. Every extra contact uses the actual
// post-cast position. A ricochet must have its own clear sight line.
export function castMastery(hero,p,floor,enemies,hurt,room=null){
  const build=mastery(hero);
  const strike=pathRank(build,0),vow=pathRank(build,1);
  if((!strike && !vow) || p.dead || p.hp<=0)return null;
  const cls=hero.cls,tree=TREE[cls],stats=p.stats;
  // The seal is temporary and deliberately absent from the floor grid.
  // Neither a chained strike nor a nearby-foe heal can cross its threshold.
  const enclosed=room && insideKum(room,p,p.radius);
  const eligible=e=>!e.dead && (!room || enclosed===insideKum(room,e));
  const effect={cls,x:p.x,y:p.y,strike,vow:0,targets:[]};
  if(vow && enemies.some(e=>eligible(e) && (p.x-e.x)**2+(p.y-e.y)**2<=16 && visible(floor,p,e))){
    effect.vow=vow;
    const heal=Math.ceil(stats.maxHp*HEAL[vow]/100);
    effect.healed=Math.max(0,Math.min(heal,stats.maxHp-p.hp));
    p.hp+=effect.healed;
  }
  if(!strike)return effect.vow?effect:null;
  const power=(stats.dmgMin+stats.dmgMax)*.5*(1+stats.dmgPct/100)*tree.power[strike]/100;
  const hits=[];
  let from=p;
  for(let i=0;i<tree.count[strike];i++){
    const radius=i && cls==='dukun'?3.5:tree.reach;
    let nearest=null,best=radius*radius;
    for(const e of enemies){
      if(!eligible(e) || hits.includes(e))continue;
      const dx=e.x-from.x,dy=e.y-from.y,d=dx*dx+dy*dy;
      if(d>best)continue;
      if(cls==='pemburu' && dx*p.faceX+dy*p.faceY<.3*Math.sqrt(d))continue;
      if(!visible(floor,from,e))continue;
      nearest=e;best=d;
    }
    if(!nearest)break;
    hits.push(nearest);
    effect.targets.push({x:nearest.x,y:nearest.y});
    if(cls==='dukun')from=nearest;
  }
  for(const e of hits)hurt(e,power,tree.element);
  return effect;
}

// Solo cooldowns count down in seconds. Realm cooldowns are absolute ticks.
// Only shorten timers which are already running when the dodge starts.
export function dashMastery(hero,cooldowns,now=0,hz=1){
  const step=pathRank(mastery(hero),2);
  if(!step)return 0;
  const refund=Math.round(RECOVERY[step]*hz*100)/100;
  for(const id in cooldowns)if(cooldowns[id]>now)cooldowns[id]=Math.max(now,cooldowns[id]-refund);
  return step;
}
