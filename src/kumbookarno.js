// The ambush is separate from scheduled guardians, their practice roster,
// and the dungeon random stream. Both simulations advance this same fight.
import { DEBUTS } from './data/biomes.js';
import { mulberry32, isFloorAt } from './dungeon.js';
import { blockedAt, bodyBlocked, circleContact, moveWithSlide } from './collision.js';

export const KUM='kumbookarno';
export const KUM_HEALS=3;
export const KUM_DEF={
  id:KUM,name:'Kumbookarno',tier:5,boss:true,phases:2,ai:'ambush',
  hp:312,dmg:[30,50],armor:17,speed:1.55,xp:245,gold:[142,282],
  attack:{type:'roll',windup:1.1,range:12,cd:1.6},
};
const BODY=.60;

export function kumPlan(f){
  if(f.depth<3 || f.kind!=='normal' || f.layout==='practice' || !f.rooms)return null;
  const roll=mulberry32(f.seed^Math.imul(f.depth,0x9e3779b1)^0x6b756d);
  if(roll()>=.25)return null;
  // Leave the introductory creature in its authored chamber. Reserve the
  // chosen lair instead of stacking a lethal pack under the giant's sprite.
  const debut=DEBUTS[f.depth] && f.monsters?.[0];
  const rooms=f.rooms.filter(t=>t.role!=='entrance' && t.role!=='boss' &&
    !insideKum(t,f.stairs) && !insideKum(t,f.entrance) && t.w>=8 && t.h>=7);
  const i=Math.floor(roll()*rooms.length),room=rooms[i];
  if(debut && room && !kumWall(room,debut.x,debut.y))return rooms.length>1?rooms[(i+1)%rooms.length]:null;
  return room || null;
}

export function insideKum(room,body,pad=0){
  return !!room && body.x>=room.x+pad-1e-6 && body.y>=room.y+pad-1e-6 &&
    body.x<=room.x+room.w-pad+1e-6 && body.y<=room.y+room.h-pad+1e-6;
}

// The rim is a temporary collision boundary, never a breakable dungeon
// tile. Late arrivals may enter a sealed room to rescue their party.
export function kumWall(room,x,y){
  return x<room.x || y<room.y || x>=room.x+room.w || y>=room.y+room.h;
}

export function kumSpawn(f,room,heroes,bodies){
  const solid=(x,y)=>!isFloorAt(f,x,y) || kumWall(room,x,y);
  let best=null,score=-Infinity;
  for(let y=room.y+1.5;y<room.y+room.h-1;y++)
    for(let x=room.x+1.5;x<room.x+room.w-1;x++){
      if(blockedAt(solid,x,y,BODY) || bodyBlocked(bodies,null,x,y,BODY))continue;
      let near=Infinity,offset=0;
      for(const p of heroes){
        const d=Math.hypot(x-p.x,y-p.y);
        if(d<near){near=d;offset=Math.abs(x+y-p.x-p.y);}
      }
      // Leave room to read the opening roll. Prefer a lateral
      // approach that keeps the head clear of the top HUD.
      const weight=Math.min(near,5.5)-.14*Math.abs(near-5.5)-.22*offset;
      if(weight>score){score=weight;best={x,y};}
    }
  return best;
}

export function wakeKum(e,depth,partySize=1){
  e.healsUsed=0;
  e.radius=BODY;
  e.maxHp=e.hp=Math.round((KUM_DEF.hp+52*(depth-3))*(1+.42*(partySize-1)));
  e.faceX=0;e.faceY=1;e.state='chase';e.anim='idle';e.phase=1;
  e.recovery=0;e.cd=1.55;e.cast=null;e.wind=0;e.castCount=0;
}

// The advertised capsule includes the hero's own collision radius. Test
// centers consistently in the HUD, solo simulation and authoritative room.
export function kumDanger(c,x,y){
  if(!c)return false;
  const dx=x-c.x,dy=y-c.y;
  if(c.kind==='quake')return dx*dx+dy*dy<=c.radius*c.radius;
  const u=Math.min(c.travel,Math.max(0,dx*c.dx+dy*c.dy));
  return (dx-u*c.dx)**2+(dy-u*c.dy)**2<=c.radius*c.radius;
}

function begin(e,f,room,bodies,distance){
  const x=e.x,y=e.y,dx=e.faceX,dy=e.faceY,rage=e.phase===2;
  const probe={x,y};
  // Trace the route once. Static breakables are crushed along it. Bodies
  // stepping into a committed roll can stop it, never deflect it sideways.
  const fixed=bodies.filter(b=>!f.breakables?.has(Math.floor(b.y)*f.w+Math.floor(b.x)));
  moveWithSlide((u,v)=>kumWall(room,u,v)||!isFloorAt(f,u,v),probe,dx*16,dy*16,e.radius,fixed,false);
  const travel=Math.hypot(probe.x-x,probe.y-y);
  const quake=distance<2.45 && (e.castCount%2===1 || travel<.45);
  e.castCount++;
  e.cast=quake ? {
    x,y,dx,dy,kind:'quake',shape:'disc',radius:rage?2.65:2.35,
    windup:rage?1.05:1.18,recovery:rage ? .82 : 1.1,at:0,length:0,travel:0,
    color:'#ffb34f',name:'Hentak Raksasa',nameEn:'Giant Quake',
    hint:'Keluar dari lingkaran',hintEn:'Leave the circle',
  } : {
    x,y,dx,dy,kind:'roll',shape:'rush',radius:rage?1.2:1.08,
    windup:rage ? .88 : 1.1,recovery:rage ? .95 : 1.24,at:0,length:travel,travel,speed:rage?22:17,
    color:'#ff7042',name:'Gelinding Murka',nameEn:'Rage Roll',
    hint:'Hindari ke samping',hintEn:'Dodge sideways',
  };
  e.state='wind';e.wind=e.cast.windup;e.anim='attack';e.animT=0;
}

function recover(e){
  e.state='attack';e.recovery=e.cast.recovery;e.anim='attack';e.animT=0;e.wind=0;
}

// Resolve each hit before the death/loot path, including lethal overkill.
// The same committed roll continues, so a heal never cancels a dodge tell.
export function reviveKum(e){
  if(e.dead || e.hp>e.maxHp*.25 || e.healsUsed>=KUM_HEALS)return false;
  e.healsUsed=(e.healsUsed||0)+1;
  e.hp=Math.round(e.maxHp*.75);
  e.phase=2;
  return true;
}

export function kumBonus(healsUsed=0){
  return Math.min(KUM_HEALS,Math.max(0,healsUsed))*25;
}

export function kumStrike(depth,maximum,c,healsUsed=0){
  // Cap the base roll before stacking rage. Late rolls can be lethal
  // even at full health, depending on armor and guard.
  const raw=Math.min(maximum*.73,Math.max(maximum*.35,41+4*depth));
  return (c.kind==='roll'?raw:raw*.62)*(1+kumBonus(healsUsed)/100);
}

export function tickKum(e,dt,f,room,heroes,scenery,move,impact,smash){
  let p=null,distance=Infinity;
  for(const h of heroes){
    if(h.dead || !insideKum(room,h,h.radius))continue;
    const d=Math.hypot(h.x-e.x,h.y-e.y);
    if(d<distance){p=h;distance=d;}
  }
  if(!p){
    // Keep the lock and HP if the party falls. A rescue party must see
    // a fresh tell rather than walking into an abandoned mid-roll.
    e.state='chase';e.anim='idle';e.cast=null;e.cd=1.2;e.wind=e.recovery=0;
    return;
  }
  if(e.state==='attack'){
    e.recovery=Math.max(0,e.recovery-dt);
    if(e.recovery<=1e-7){
      e.state='chase';e.anim='idle';e.cast=null;e.cd=e.phase===2 ? .43 : .71;
    }
    return;
  }
  if(e.state==='chase'){
    if(e.phase===1 && e.hp<=e.maxHp/2){e.phase=2;e.cd=Math.max(e.cd,.95);}
    if(distance>.001){e.faceX=(p.x-e.x)/distance;e.faceY=(p.y-e.y)/distance;}
    e.cd-=dt;
    if(e.cd<=1e-7){begin(e,f,room,scenery,distance);return;}
    // After a point-blank quake, clear a runway before the next roll.
    // The backstep uses the same swept collision as ordinary movement.
    const retreat=e.castCount>0 && e.castCount%2===0 && distance<3.3;
    const stride=dt*(retreat ? -3.55 : KUM_DEF.speed)*(e.phase===2?1.35:1);
    if(retreat || distance>1.6 && (e.castCount || e.cd<.6)){
      const x=e.x,y=e.y;
      move(e.faceX*stride,e.faceY*stride,true);
      e.anim=Math.hypot(e.x-x,e.y-y)>.001?'walk':'idle';
    }else e.anim='idle';
    return;
  }
  const c=e.cast;
  if(e.state==='wind'){
    e.wind=Math.max(0,e.wind-dt);
    if(e.wind>1e-7)return;
    e.wind=0;
    if(c.kind==='quake'){
      smash(e.x,e.y,c.radius);
      for(const h of heroes)if(!h.dead && insideKum(room,h,h.radius) && kumDanger(c,h.x,h.y))impact(h,c);
      recover(e);
      return;
    }
    e.state='charge';e.animT=0;
  }
  if(e.state==='charge'){
    const x=e.x,y=e.y,step=Math.min(c.speed*dt,c.travel-c.at);
    smash(x+c.dx*step,y+c.dy*step,1.05);
    move(c.dx*step,c.dy*step,false);
    const dx=e.x-x,dy=e.y-y,advanced=Math.hypot(dx,dy);
    c.at+=advanced;
    for(const h of heroes){
      if(h.dead || !insideKum(room,h,h.radius))continue;
      if(circleContact(x,y,dx,dy,h,c.radius)!==Infinity){
        impact(h,c);
        c.hit=true;
      }
    }
    if(c.hit || c.at>=c.travel-1e-6 || advanced<step-1e-6)recover(e);
  }
}
