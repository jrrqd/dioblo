// Shared world-space geometry for HUD warnings, impact effects and damage.
// Disc and sector radii measure the player's center. A lane is a capsule
// with round end caps, matching both moving bodies and travelling shots.
import { rand } from './config.js';
import { Projectile } from './entities/projectile.js';
import { hasLineOfSight } from './dungeon.js';

const TAU=Math.PI*2;
const EPS=1e-7;

function mark(c,x,y,radius,inner=0) {
  const z={type:'disc',x,y,radius,inner};
  c.zones.push(z);
  c.marks.push(z);
}

function sector(c,angle) {
  c.zones.push({type:'sector',x:c.x,y:c.y,radius:c.radius,angle,arc:c.arc,
    dx:Math.cos(angle),dy:Math.sin(angle),edge:Math.cos(c.arc/2)});
}

function lane(c,x,y,dx,dy,length,width) {
  const z={type:'lane',x,y,dx,dy,length,width,angle:Math.atan2(dy,dx)};
  c.zones.push(z);
  return z;
}

function sweep(g,x,y,dx,dy,length,body) {
  let d=0;
  for(let i=1;i<=Math.ceil(length*12);i++) {
    const next=Math.min(length,i/12);
    const tx=x+dx*next,ty=y+dy*next;
    if(body ? !g.canStand(tx,ty) : !g.floorSolid(Math.floor(tx),Math.floor(ty)))break;
    d=next;
  }
  return d;
}

// Build one radial wall mask per cast. Both the canvas clip and collision
// use the same vertices for the full duration of the warning.
function visibility(g,c) {
  const range=14;
  const vertices=[];
  for(let k=0;k<128;k++) {
    const angle=k*TAU/128;
    const dx=Math.cos(angle),dy=Math.sin(angle);
    // Visit tile boundaries, never sample hundreds of intervening pixels.
    const sx=dx>=0?1:-1,sy=dy>=0?1:-1;
    let x=Math.floor(c.x),y=Math.floor(c.y);
    const ix=1/Math.max(1e-9,Math.abs(dx)),iy=1/Math.max(1e-9,Math.abs(dy));
    let px=(sx>0?x+1-c.x:c.x-x)*ix,py=(sy>0?y+1-c.y:c.y-y)*iy;
    let d=range;
    while(Math.min(px,py)<range) {
      const crossing=Math.min(px,py);
      if(px===crossing){x+=sx;px+=ix;}
      if(py===crossing){y+=sy;py+=iy;}
      if(g.solidTile(x,y)){d=crossing;break;}
    }
    vertices.push({x:c.x+dx*d,y:c.y+dy*d});
  }
  return vertices;
}

export function visibleAt(c,x,y) {
  // The origin is inside this angularly sorted polygon. Checking one
  // triangle is enough to reject a point beyond its radial boundary.
  const verts=c.clip;
  if(!verts)return true;
  const theta=Math.atan2(y-c.y,x-c.x);
  const index=Math.floor((theta<0?theta+TAU:theta)*verts.length/TAU)%verts.length;
  const a=verts[index],b=verts[(index+1)%verts.length];
  return (b.x-a.x)*(y-a.y)-(b.y-a.y)*(x-a.x)>=-EPS;
}

export function zoneContains(z,x,y) {
  const dx=x-z.x,dy=y-z.y;
  if(z.type==='lane') {
    const t=Math.max(0,Math.min(z.length,dx*z.dx+dy*z.dy));
    return (dx-z.dx*t)**2+(dy-z.dy*t)**2<=z.width**2+EPS;
  }
  const d2=dx*dx+dy*dy;
  if(d2>z.radius*z.radius+EPS)return false;
  if(z.type==='sector')return dx*z.dx+dy*z.dy>=Math.sqrt(d2)*z.edge-EPS;
  return d2+EPS>=z.inner*z.inner;
}

export function dangerAt(c,x,y) {
  if(!visibleAt(c,x,y))return false;
  for(const zone of c.zones)if(zoneContains(zone,x,y))return true;
  return false;
}

export function buildPattern(e,c,distance) {
  const g=e.game,p=g.player,{x,y,dx,dy}=c;
  const bearing=Math.atan2(dy,dx);
  c.clip=visibility(g,c);
  const place=(tx,ty)=>{
    if(g.floorSolid(Math.floor(tx),Math.floor(ty)) && visibleAt(c,tx,ty))mark(c,tx,ty,c.radius);
  };
  switch(c.shape) {
    case 'disc':case 'ring':case 'eclipse':
      mark(c,x,y,c.radius,c.inner);
      break;
    case 'sector':
      sector(c,bearing);
      break;
    case 'wings':
      sector(c,bearing-1.06);
      sector(c,bearing+1.06);
      break;
    case 'wheel':
      for(let i=0;i<c.arms;i++)sector(c,bearing+i*TAU/c.arms);
      break;
    case 'spokes':
      for(let i=0;i<c.arms;i++) {
        const a=bearing+i*TAU/c.arms;
        lane(c,x,y,Math.cos(a),Math.sin(a),c.radius,c.width);
      }
      break;
    case 'wave':case 'tide': {
      const count=c.shape==='wave'?0:1;
      for(let i=-count;i<=count;i++) {
        const offset=i*3.15;
        lane(c,x-dy*offset-dx*1.5,y+dx*offset-dy*1.5,dx,dy,c.radius+1.5,c.width);
      }
      break;
    }
    case 'cross':
      for(const sign of [-1,1]) {
        const a=bearing+sign*Math.PI/4,vx=Math.cos(a),vy=Math.sin(a);
        lane(c,p.x-vx*c.radius,p.y-vy*c.radius,vx,vy,c.radius*2,c.width);
      }
      break;
    case 'rush':
      c.length=sweep(g,x,y,dx,dy,distance+c.travel,true);
      c.at=0;
      lane(c,x,y,dx,dy,c.length,c.width);
      break;
    case 'blink':case 'leap': {
      // Keep the landing and impact inside the warning without covering
      // the hero's sprite for the entire recovery pose.
      const reach=distance+(c.shape==='blink' ? .72 : 0);
      const d=sweep(g,x,y,dx,dy,reach,true);
      const center=Math.min(distance,d);
      const landing=c.shape==='leap'?Math.max(0,d-.75):d;
      c.landing={x:x+dx*landing,y:y+dy*landing};
      mark(c,x+dx*center,y+dy*center,c.radius);
      // Enraged Veil Step leaves a curse blossom at her departure point.
      if(c.shape==='blink' && c.rage)place(x,y);
      // Phase 3 Giant Stride sends an outer tremor ring around the landing.
      if(c.shape==='leap' && c.phase>=3)mark(c,x+dx*center,y+dy*center,c.radius+3.1,c.radius+1.45);
      break;
    }
    case 'seals':
      place(p.x,p.y);
      for(const offset of [-2.25,2.25]) {
        place(p.x-dy*offset,p.y+dx*offset);
        if(c.rage)place(p.x+dx*offset,p.y+dy*offset);
      }
      break;
    case 'stones':
      place(p.x,p.y);
      for(const s of [-2.35,2.35]) {
        place(p.x+dx*s,p.y+dy*s);
        if(c.rage)place(p.x-dy*s,p.y+dx*s);
      }
      break;
    case 'pools':
      place(p.x,p.y);
      for(const s of [-2.05,2.05]) {
        place(p.x-dy*s-dx*1.8,p.y+dx*s-dy*1.8);
        if(c.phase>=3)place(p.x-dy*s+dx*2.0,p.y+dx*s+dy*2.0);
      }
      break;
    case 'garden': {
      place(p.x,p.y);
      const petals=6;
      for(let i=0;i<petals;i++) {
        const a=bearing+i*TAU/petals;
        place(p.x+3.35*Math.cos(a),p.y+3.35*Math.sin(a));
      }
      break;
    }
    case 'fan':
      for(let i=0;i<c.count;i++) {
        const a=bearing+(i-(c.count-1)*.5)*c.spread;
        const vx=Math.cos(a),vy=Math.sin(a);
        const reach=sweep(g,x,y,vx,vy,e.def.attack.range+1,false);
        // Match the shot radius (.12) plus the hero's hit radius (.35).
        const z=lane(c,x,y,vx,vy,reach,.47);
        c.rays.push(z);
      }
      break;
  }
}

function hit(e,c) {
  const g=e.game,p=g.player;
  if(!hasLineOfSight(g.floor,c.x,c.y,p.x,p.y))return;
  const dealt=p.hurt(rand(e.dmgMin,e.dmgMax)*c.power,e.x,e.y,e.def.name);
  if(dealt && g.drill)g.recordHit(c);
  if(dealt && c.drain) {
    e.hp=Math.min(e.maxHp,e.hp+Math.ceil(dealt*c.drain));
    g.combatVfx.emit('bolt',p.x,p.y,{to:e,color:c.color,life:.36});
  }
}

export function leap(e) {
  const c=e.cast;
  if(c.shape!=='leap'||e.wind>.32||c.cancelled)return;
  if(e.rootT>0){c.cancelled=true;e.leapHeight=0;return;}
  const t=Math.min(1,1-e.wind/.32);
  e.x=c.x+(c.landing.x-c.x)*t;
  e.y=c.y+(c.landing.y-c.y)*t;
  e.leapHeight=e.game.app.data.settings.reducedMotion?0:1.32*4*t*(1-t);
}

export function bossCharge(e,dt) {
  const c=e.cast,p=e.game.player;
  // One swept capsule per simulation tick. A high speed or long frame
  // cannot tunnel through the hero, nor can a single rush strike twice.
  const next=Math.min(c.length,c.at+dt*c.speed);
  if(!e.rootT) {
    const x=c.x+c.dx*next,y=c.y+c.dy*next;
    e.game.moveEntity(e,x-e.x,y-e.y,false);
    const reached=(e.x-c.x)*c.dx+(e.y-c.y)*c.dy;
    const dx=p.x-c.x,dy=p.y-c.y;
    const nearest=Math.min(reached,Math.max(c.at,dx*c.dx+dy*c.dy));
    if(!c.hit && (dx-nearest*c.dx)**2+(dy-nearest*c.dy)**2<=c.width**2 &&
      visibleAt(c,p.x,p.y)) {
      c.hit=true;
      hit(e,c);
    }
    c.at=reached;
    c.blocked=next-reached>1e-5;
    // Remove the spent section of the lane from the moving warning.
    const path=c.zones[0];
    path.x=e.x;path.y=e.y;path.length=c.length-c.at;
  }
  if(c.blocked || e.rootT>0 || next>=c.length) {
    e.state='attack';e.animT=0;
    e.game.combatVfx.emit('impact',e.x,e.y,{radius:c.width,color:c.color,life:.38});
  }
}

export function releaseBossCast(e) {
  const c=e.cast,g=e.game,p=g.player;
  e.leapHeight=0;
  e.recovery=c.recovery;
  if(c.cancelled || (e.rootT>0 && (c.landing||c.shape==='rush'))) {
    c.cancelled=true;
    return;
  }
  if(c.shape==='rush') {
    e.state='charge';
    g.audio.play('swing');
    g.combatVfx.emit('wake',e.x,e.y,{angle:Math.atan2(c.dy,c.dx),radius:c.length,color:c.color,life:c.length/c.speed+.12});
    return;
  }
  if(c.landing) {
    if(c.shape==='blink')g.combatVfx.emit('rise',c.x,c.y,{radius:.84,color:c.color,life:.55});
    e.x=c.landing.x;e.y=c.landing.y;
    g.settleEntity(e);
  }
  g.audio.play(c.shape==='sector'||c.shape==='disc'||c.shape==='leap'?'swing':'magic');
  if(c.shape==='fan') {
    for(const ray of c.rays) {
      const shot=new Projectile(g,{
        x:c.x,y:c.y,dx:ray.dx,dy:ray.dy,speed:c.speed,radius:.12,life:ray.length/c.speed+1/120,
        owner:'enemy',kind:c.kind==='fanfire'?'fire':'spirit',sourceName:e.def.name,
        color:c.color,dmg:rand(e.dmgMin,e.dmgMax)*c.power,
      });
      shot.bossSource=e;
      if(g.drill)shot.drillCast=c;
      g.projectiles.push(shot);
    }
    return;
  }
  if(dangerAt(c,p.x,p.y))hit(e,c);
  if(c.finisher || c.shape==='disc'||c.shape==='leap'||c.rage)
    g.fx.shake(c.finisher?3.6:c.shape==='disc'||c.shape==='leap'?2.3:1.2);
  for(const z of c.zones) {
    const color=c.color;
    if(z.type==='disc') {
      g.combatVfx.emit('ring',z.x,z.y,{color,radius:z.radius,life:.45});
      if(z.inner)g.combatVfx.emit('ring',z.x,z.y,{color:'#9de8cd',radius:z.inner,life:.38});
      else g.combatVfx.emit('rise',z.x,z.y,{color,radius:z.radius,life:.52});
      if(c.finisher)g.combatVfx.emit('ring',z.x,z.y,{color:'#fff1c8',radius:z.radius*.65,life:.34});
    } else if(z.type==='lane') {
      g.combatVfx.emit('wake',z.x,z.y,{color,radius:z.length,angle:z.angle,life:.38});
    } else {
      g.combatVfx.emit(c.shape==='sector'?'slash':'cone',z.x,z.y,
        {color,radius:z.radius,angle:z.angle,arc:z.arc*.5,life:.46});
    }
  }
}
