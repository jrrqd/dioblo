// A cast snapshots its geometry once. Movement, damage and the displayed
// warning all read the same points, even if the hero moves during the tell.
import { prepareBossCast } from './boss-fight.js';
import { releaseBossCast, bossCharge } from './boss-patterns.js';
import { drawBossWarning } from './boss-warning.js';
import { rand, W, clamp } from './config.js';
import { clearLane } from './creature-tactics.js';
import { creatureSpecial, drawCloser, EchoShot } from './creature-attacks.js';
import { Projectile } from './entities/projectile.js';

const styles = {
  rush:    { color:'#ffc576', width:.59, travel:1.1 },
  dive:    { color:'#f59cd2', width:.53, travel:1.6 },
  blink:   { color:'#c1e5ff', radius:1.18 },
  pounce:  { color:'#ffbe75', radius:1.05 },
  twins:   { color:'#a2e0ff', spread:.14, count:2 },
  fan:     { color:'#ff894d', spread:.32, count:3 },
  echo:    { color:'#9ce6ff', radius:4.25, inner:1.43 },
  flare:   { color:'#ff8148', radius:1.44 },
  siphon:  { color:'#ff7597', radius:1.05 },
  wither:  { color:'#bc98ff', radius:1.32 },
};

const TAU=Math.PI*2;
export function prepareCast(e,distance,target=e.game.player,special=e.isBoss?null:creatureSpecial(e,distance)) {
  const kind=e.def.attack.type;
  const cast=e.isBoss ? prepareBossCast(e,distance) :
    special || styles[kind] ? prepareCreatureCast(e,distance,kind,target,special) : null;
  const g=e.game;
  const pan=clamp(g.cam.project(e.x,e.y,e._p).x*2/W-1,-1,1);
  g.audio.creature?.(e.type,pan,cast?.windup ?? e.def.attack.windup,cast?.kind ?? kind);
  return cast;
}

function prepareCreatureCast(e,distance,kind,p,special) {
  const g=e.game;
  e.castCount++;
  const c={kind,...(special||styles[kind]),x:e.x,y:e.y,dx:e.faceX,dy:e.faceY,marks:[],rays:[]};
  if(c.rest)e.altReady=g.floorT+c.rest;
  const mark=(x,y)=>{
    if(g.floorSolid(Math.floor(x),Math.floor(y)) && clearLane(g.floor,e.x,e.y,x,y))c.marks.push({x,y});
  };
  if(c.width) {
    // Sweep a body-sized corridor before drawing a charge lane. Avoid
    // corner cutting or sliding sideways through an unmarked patch.
    const reach=distance+c.travel;
    c.length=0;
    for(let i=1;i<=Math.ceil(reach*10);i++){
      const s=Math.min(i*.1,reach);
      if(!g.canStand(c.x+c.dx*s,c.y+c.dy*s))break;
      c.length=s;
    }
    c.at=0;
  } else if(c.count) {
    for(let i=0;i<c.count;i++) {
      const angle=Math.atan2(c.dy,c.dx)+(i-(c.count-1)*.5)*c.spread;
      const dx=Math.cos(angle),dy=Math.sin(angle);
      let reach=0;
      for(let s=.2;s<=e.def.attack.range+1;s+=.2) {
        if(!g.floorSolid(Math.floor(e.x+dx*s),Math.floor(e.y+dy*s)))break;
        reach=s;
      }
      c.rays.push({dx,dy,reach});
    }
  } else if(c.origin || kind==='echo') {
    mark(e.x,e.y);
  } else {
    mark(p.x,p.y);
    if(c.kind==='shadow') {
      // One dancer, a cast shadow on her flank, and one shared damage
      // check. No additional enemy, loot, or journal entries are created.
      mark(p.x-c.dy*e.orbit*1.95,p.y+c.dx*e.orbit*1.95);
      e.orbit*=-1;
    }
    if(kind==='pounce' && g.canStand(p.x-c.dx*.58,p.y-c.dy*.58))
      c.landing={x:p.x-c.dx*.58,y:p.y-c.dy*.58};
  }
  return c;
}

function strike(e,c) {
  const p=e.game.player;
  if(!clearLane(e.game.floor,e.x,e.y,p.x,p.y))return;
  const pull=c.kind==='snatch';
  const dealt=p.hurt(rand(e.dmgMin,e.dmgMax),pull?undefined:e.x,pull?undefined:e.y,e.def.name);
  if(!dealt)return;
  if(pull && !p.dead)drawCloser(e);
  if(c.kind==='siphon' || c.drain) {
    e.hp=Math.min(e.maxHp,e.hp+Math.ceil(dealt*(c.drain??.65)));
    e.game.combatVfx.emit('bolt',p.x,p.y,{to:e,color:c.color,life:.35});
  }
  if(c.kind==='wither') {
    const lost=Math.min(p.mana,Math.ceil(p.stats.maxMana*.14));
    p.mana-=lost;
    if(lost>0)e.game.combatVfx.emit('rise',p.x,p.y,{radius:.7,color:c.color,life:.55});
  }
}

export function advancePounce(e) {
  const c=e.cast, target=c.landing||c.marks[0];
  if (!target || c.blocked || e.wind>.2)return;
  const u=Math.min(1,1-e.wind/.2);
  const x=c.x+(target.x-c.x)*u, y=c.y+(target.y-c.y)*u;
  if(e.rootT>0 || !e.game.canStand(x,y)) {
    c.blocked=true;
    return;
  }
  e.x=x;e.y=y;
}

export function advanceCharge(e,dt) {
  if(e.cast.boss)return bossCharge(e,dt);
  const c=e.cast,p=e.game.player;
  const to=Math.min(c.length,c.at+dt*(c.speed??(c.kind==='dive'?16:12)));
  const steps=Math.max(1,Math.ceil((to-c.at)*10));
  const start=c.at;
  for(let i=1;i<=steps;i++) {
    c.at=start+(to-start)*i/steps;
    const x=c.x+c.dx*c.at,y=c.y+c.dy*c.at;
    e.game.moveEntity(e,x-e.x,y-e.y,false);
    const blocked=Math.hypot(x-e.x,y-e.y)>1e-5;
    if(!c.hit && Math.hypot(p.x-e.x,p.y-e.y)<=Math.max(c.width,p.radius+e.radius+1e-5)) {
      c.hit=true;
      strike(e,c);
    }
    if(blocked){c.blocked=true;break;}
  }
  if(c.blocked || c.at>=c.length || e.rootT>0) {
    e.state='attack';
    e.animT=0;
    e.game.combatVfx.emit('impact',e.x,e.y,{color:c.color,radius:c.width,life:.3});
  }
}

export function releaseCast(e) {
  if(e.cast.boss)return releaseBossCast(e);
  const c=e.cast,g=e.game,p=g.player;
  if(c.width) {
    if(e.rootT>0)return;
    e.state='charge';
    g.audio.play('swing');
    g.combatVfx.emit('wake',e.x,e.y,{angle:Math.atan2(c.dy,c.dx),radius:c.length,color:c.color,life:.38});
    return;
  }
  g.audio.play(c.origin || c.kind==='pounce' || c.kind==='stone' ? 'swing':'magic');
  if(c.count) {
    const speed=c.kind==='twins'?5.7:5;
    for(let i=0;i<c.rays.length;i++) {
      const ray=c.rays[i];
      const Shot=c.kind==='twins' && i===1 ? EchoShot : Projectile;
      g.projectiles.push(new Shot(g,{
        x:e.x,y:e.y,dx:ray.dx,dy:ray.dy,speed,life:(e.def.attack.range+1)/speed,
        owner:'enemy',sourceName:e.def.name,color:c.color,kind:c.kind==='fan'?'fire':'spirit',
        dmg:rand(e.dmgMin,e.dmgMax),
      }));
    }
    return;
  }
  let hit=false;
  for(const point of c.marks) {
    const {x,y}=point;
    if(c.kind==='blink'||c.kind==='pounce') {
      if(c.blocked || e.rootT>0 || !g.canStand(x,y))return;
      g.combatVfx.emit(c.kind==='blink'?'rise':'wake',c.x,c.y,{
        angle:Math.atan2(c.dy,c.dx),radius:Math.hypot(x-c.x,y-c.y),color:c.color,life:.32,
      });
      // Both land inside the marked area, with room for the hero to leave.
      const behind=c.kind==='blink' && g.canStand(x+c.dx*.62,y+c.dy*.62) &&
        clearLane(g.floor,x,y,x+c.dx*.62,y+c.dy*.62);
      e.x=behind ? x+c.dx*.62 : c.landing?.x ?? x;
      e.y=behind ? y+c.dy*.62 : c.landing?.y ?? y;
      g.settleEntity(e);
    }
    g.combatVfx.emit('ring',x,y,{color:c.color,radius:c.radius,life:.44});
    if(c.kind==='stone')g.combatVfx.emit('impact',x,y,{color:c.color,radius:c.radius,life:.33});
    if(c.kind==='flare')g.combatVfx.emit('cone',x,y,{color:c.color,radius:c.radius,arc:Math.PI,life:.52});
    if(c.kind==='flare') {
      g.combatVfx.emit('rise',x,y,{color:c.color,radius:c.radius,life:.52});
      g.combatVfx.emit('impact',x,y,{color:c.color,radius:c.radius,life:.3});
    }
    const d=Math.hypot(p.x-x,p.y-y);
    if(d<=c.radius && d>=(c.inner||0) && clearLane(g.floor,x,y,p.x,p.y))hit=true;
  }
  if(hit)strike(e,c);
}

// Keep target markers in floor space. Squeezing the vertical axis by half
// lets circles, lanes and arrowheads share the same isometric transform.
export function drawCast(ctx,cam,e,progress,scratch) {
  if(e.cast.boss)return drawBossWarning(ctx,cam,e,progress,scratch);
  const c=e.cast,origin=cam.project(c.x,c.y,scratch);
  const scale=cam.zoom*Math.SQRT2*10;
  ctx.save();
  ctx.translate(origin.x,origin.y);
  ctx.scale(1,.5);
  ctx.rotate(Math.PI/4);
  ctx.strokeStyle=c.color;
  ctx.fillStyle=c.color;
  ctx.lineWidth=1.3;
  if(c.width) {
    ctx.rotate(Math.atan2(c.dy,c.dx));
    const width=c.width*scale,length=c.length*scale;
    ctx.globalAlpha=.13;
    ctx.fillRect(0,-width,length,width*2);
    ctx.globalAlpha=.92;
    ctx.strokeRect(0,-width,length,width*2);
    for(let i=0;i<3;i++) {
      const x=length*(progress+i)/3;
      ctx.beginPath();ctx.moveTo(x-3,-width*.6);ctx.lineTo(x,0);ctx.lineTo(x-3,width*.6);ctx.stroke();
    }
  } else if(c.count) {
    for(const ray of c.rays) {
      const x=ray.dx*ray.reach*scale,y=ray.dy*ray.reach*scale;
      ctx.globalAlpha=.45;
      ctx.beginPath();ctx.moveTo(0,0);ctx.lineTo(x,y);ctx.stroke();
      ctx.globalAlpha=.95;
      ctx.beginPath();ctx.moveTo(x*progress,y*progress);ctx.lineTo(x*(progress-.1),y*(progress-.1));ctx.stroke();
    }
  } else for(const m of c.marks) {
    const x=(m.x-c.x)*scale,y=(m.y-c.y)*scale,r=c.radius*scale;
    ctx.beginPath();ctx.arc(x,y,r,0,TAU);
    if(c.inner){ctx.moveTo(x+c.inner*scale,y);ctx.arc(x,y,c.inner*scale,0,TAU,true);}
    ctx.globalAlpha=.11+.11*progress;ctx.fill();
    ctx.globalAlpha=.92;ctx.lineWidth=1.2;ctx.stroke();
    ctx.beginPath();ctx.arc(x,y,r,-Math.PI*.75,-Math.PI*.75+TAU*progress);
    ctx.lineWidth=2.9;ctx.stroke();
    if(!c.inner) {
      const arm=r*(.28+.53*(1-progress));
      ctx.beginPath();ctx.moveTo(x-arm,y);ctx.lineTo(x+arm,y);ctx.moveTo(x,y-arm);ctx.lineTo(x,y+arm);ctx.stroke();
    }
  }
  ctx.restore();
}
