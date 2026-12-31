// Pesilat's transient state belongs to a Player, never to a saved character.
// Attack stages are committed at input. Only connecting advances the rhythm.
import { beginHeroCast, releaseHeroCast } from './hero-motion.js';
import { clearLane } from './creature-tactics.js';
import { upgradeValue } from './run-upgrades.js';
import { rand } from './config.js';

const JADE='#77e8ce',IVORY='#fff2cf',GOLD='#ffbd5c',SKY='#a3e9ff';
const BEATS=[
  {cd:.26,wind:.067,radius:1.5,arc:1.3,power:.68,color:JADE},
  {cd:.24,wind:.067,radius:1.6,arc:1.5,power:.76,color:IVORY},
  {cd:.31,wind:.09,radius:1.7,arc:1.8,power:.96,color:JADE},
  {cd:.47,wind:.135,radius:1.95,arc:Math.PI,power:1.52,color:GOLD},
];

export function resetSilat(p) {
  p.silatBeat=p.combo=p.comboT=p.silatGuard=p.silatFinishT=0;
  p.silatQueue=[];
  p.pendingAttack=null;
}

export function startBeat(p,aim) {
  p.silatFinishT=0;
  p.silatBeat=p.combo+1;
  const beat=BEATS[p.combo];
  p.attackCd=beat.cd/Math.max(.3,p.stats.atkSpeed);
  p.pendingAttack={aim,t:Math.min(.7*p.attackCd,beat.wind),beat:p.silatBeat};
}

function cue(p,move,stage,center,radius,color,life,hit=false,aim=null,arc=Math.PI) {
  p.game.combatVfx.emit('pesilat',center.x,center.y,{
    follow:move==='cermin_batin'&&stage===1?p:null,
    move,stage,dx:aim?.x??p.faceX,dy:aim?.y??p.faceY,radius,arc,color,hit,life,
  });
}

function spirit(p,n) {
  p.mana=Math.min(p.stats.maxMana,p.mana+n);
}

function damage(p,mult) {
  const s=p.stats;
  return rand(s.dmgMin,s.dmgMax)*(1+s.dmgPct/100)*mult;
}

// Each stage samples living targets exactly once, including in dense packs.
// Block diagonal cracks as well as solid walls. An echo stays in its own room.
function area(p,center,radius,power,aim=null,arc=Math.PI,kind='physical',isFinisher=false) {
  const g=p.game,base=damage(p,power);
  const threshold=Math.cos(arc);
  let hits=0;
  for(const e of g.enemies) {
    if(e.dead)continue;
    const dx=e.x-center.x,dy=e.y-center.y,d2=dx*dx+dy*dy;
    if(d2>radius*radius)continue;
    if(aim && arc<Math.PI && dx*aim.x+dy*aim.y<threshold*Math.sqrt(d2))continue;
    if(!clearLane(g.floor,center.x,center.y,e.x,e.y))continue;
    if(g.damageEnemy(e,base,{kind,silat:true,isFinisher})>0)hits++;
  }
  g.breakArea?.(center,radius,aim,threshold);
  return hits>0;
}

export function strike(p,aim) {
  const stage=p.pendingAttack?.beat || p.combo+1;
  const beat=BEATS[stage-1],last=stage===4;
  const radius=(beat.radius+p.stats.radius*.1)*(1+(p.stats.aoePct||0)/100)*(1+upgradeValue(p.char,'wide'));
  const power=beat.power*(last?1+upgradeValue(p.char,'finisher'):1);
  const hit=area(p,p,radius,power,aim,beat.arc,'physical',last);
  cue(p,'strike',stage,p,radius,beat.color,last?.38:.24,hit,aim,beat.arc);
  if(!hit)return;
  p.combo=stage%4;
  p.comboT=last?0:1.12;
  if(last) {
    p.silatFinishT=.32;
    spirit(p,5);
    p.game.fx.shake(1.25);
  }
}

export function visibleSilatTarget(p,reach) {
  let best=null,limit=reach*reach;
  for(const e of p.game.enemies) {
    if(e.dead)continue;
    const d2=(e.x-p.x)**2+(e.y-p.y)**2;
    if(d2<=limit && clearLane(p.game.floor,p.x,p.y,e.x,e.y)) {
      best=e;limit=d2;
    }
  }
  return best;
}

function direction(p,to) {
  if(!to)return {x:p.faceX,y:p.faceY};
  const dx=to.x-p.x,dy=to.y-p.y,d=Math.hypot(dx,dy);
  if(d>.001) {p.faceX=dx/d;p.faceY=dy/d;}
  return {x:p.faceX,y:p.faceY};
}

// Short swept movement with a fixed heading. Stopping at the first solid
// shoulder keeps both the visible trail and the damaging capsule straight.
function mistStep(p,aim,scale) {
  const g=p.game,from={x:p.x,y:p.y};
  for(let i=1;i<=30;i++) {
    const x=from.x+aim.x*i*.12,y=from.y+aim.y*i*.12;
    if(!g.canStand(x,y))break;
    // Mist passes through the formation and reforms in clear space.
    if(g.canStand(x,y,p)){p.x=x;p.y=y;}
  }
  const length=Math.hypot(p.x-from.x,p.y-from.y);
  const base=damage(p,1.18*scale);
  let hit=false;
  for(const e of g.enemies) {
    if(e.dead)continue;
    const d=Math.max(0,Math.min(length,(e.x-from.x)*aim.x+(e.y-from.y)*aim.y));
    const x=from.x+d*aim.x,y=from.y+d*aim.y;
    if((e.x-x)**2+(e.y-y)**2>.78**2 || !clearLane(g.floor,x,y,e.x,e.y))continue;
    hit=g.damageEnemy(e,base,{kind:'spirit',silat:true})>0||hit;
  }
  p.iframes=Math.max(p.iframes,10);
  p.dashT=0;
  cue(p,'langkah_kabut',1,from,length,SKY,.36,hit,aim);
}

function pull(p,center,radius) {
  const g=p.game;
  let moved=false;
  for(const e of g.enemies) {
    if(e.dead || e.isBoss || e.rootT>0 || e.state==='wind' || e.state==='charge')continue;
    const dx=center.x-e.x,dy=center.y-e.y;
    const d2=dx*dx+dy*dy;
    if(d2>radius*radius || d2<=.85**2 || !clearLane(g.floor,e.x,e.y,center.x,center.y))continue;
    const d=Math.sqrt(d2),length=Math.min(1.5,d-.85);
    const steps=Math.ceil(length/.12);
    for(let i=0;i<steps;i++)g.moveEntity(e,dx/d*length/steps,dy/d*length/steps);
    moved=true;
  }
  return moved;
}

export function castSilat(p,def,rank,manual) {
  const scale=1+(rank-1)*.17;
  const move=def.id;
  const center={x:p.x,y:p.y};
  switch(move) {
    case 'gema_telapak': {
      const to=!manual && visibleSilatTarget(p,4.65);
      const aim=direction(p,to);
      if(to) {center.x=to.x;center.y=to.y;}
      else for(let s=1;s<=15;s++) {
        const x=p.x+aim.x*s*.12,y=p.y+aim.y*s*.12;
        if(!clearLane(p.game.floor,p.x,p.y,x,y))break;
        center.x=x;center.y=y;
      }
      cue(p,move,1,center,1.45,JADE,.32,false,aim);
      p.silatQueue.push({move,stage:2,center,t:.32,radius:1.45,power:1.72*scale,color:JADE});
      break;
    }
    case 'langkah_kabut':
      mistStep(p,manual || direction(p,visibleSilatTarget(p,5.5)),scale);
      break;
    case 'cermin_batin':
      p.silatGuard=def.dur;
      p.guardScale=scale;
      cue(p,move,1,p,1.85,SKY,def.dur);
      break;
    case 'pusar_bayu':
      cue(p,move,1,center,3.25,JADE,.38,pull(p,center,3.25));
      p.silatQueue.push({move,stage:2,center,t:.38,radius:2.15,power:2.06*scale,color:IVORY});
      break;
    case 'gong_langit':
      cue(p,move,0,center,2.4,GOLD,.38);
      for(let stage=1;stage<=3;stage++) {
        p.silatQueue.push({move,stage,center,t:stage*.38,radius:1.6+stage*.8,
          power:(.98+stage*.35)*scale,color:stage===3?GOLD:IVORY});
      }
      break;
  }
}

// The attacker's release code can still be in progress here. Defer the
// retaliation one simulation tick so a killing blow cannot revive its owner
// by overwriting the death state with attack recovery.
export function guardHit(p) {
  p.silatFinishT=p.silatGuard=0;
  p.iframes=12;
  p.pendingAttack=null;
  p.attackCd=0;
  p.combo=3;p.comboT=1.12;
  spirit(p,4);
  const counter=p.char.runUpgrades?.includes('counter_strike');
  p.silatQueue.push({move:'cermin_batin',stage:2,center:{x:p.x,y:p.y},t:0,
    kind:counter?"shock":"spirit",radius:counter?2.8:1.85,power:(2.25+(counter?1.6:0))*p.guardScale,color:SKY});
}

export function updateSilat(p,dt) {
  p.silatGuard=Math.max(0,p.silatGuard-dt);
  p.silatFinishT=Math.max(0,p.silatFinishT-dt);
  const queue=p.silatQueue;
  let kept=0;
  for(const q of queue) {
    q.t-=dt;
    if(q.t>1e-8) {queue[kept++]=q;continue;}
    // A late guard counter can land after the ward activation pose settled.
    // Show the actual counter while preserving any newer skill gesture.
    if(q.move==='cermin_batin' && (!p.heroCast || p.heroCast.id===q.move))
      beginHeroCast(p,q.move);
    else releaseHeroCast(p,q.move);
    const hit=area(p,q.center,q.radius,q.power,null,Math.PI,q.kind||'spirit');
    cue(p,q.move,q.stage,q.center,q.radius,q.color,.4,hit);
    if(hit && q.move==='gong_langit')p.game.fx.shake(q.stage*.75);
  }
  queue.length=kept;
}
