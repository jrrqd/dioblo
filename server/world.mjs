import {KUM,KUM_DEF,kumPlan,kumSpawn,insideKum,kumWall,wakeKum,tickKum,kumStrike,reviveKum} from '../src/kumbookarno.js';
import {RECOVERY_BONUS} from '../src/boss-moves.js';
import {learnNode,mastery} from '../src/skill-tree.js';
import {castMastery,dashMastery} from '../src/skill-tree-combat.js';
// The browser sends input. Position, cooldowns, damage, drops and descent are
// resolved by this fixed-step simulation, using the same seeded dungeon as solo.
import {randomBytes,randomInt} from 'node:crypto';
import {CLASSES,makeCharacter} from '../src/classes.js';
import {SKILLS} from '../src/skills.js';
import {MONSTERS} from '../src/data/monsters.js';
import {charStats,generateDrop,itemName,baseById,canEquip,sellValue,xpForLevel} from '../src/items.js';
import {generateFloor,isFloorAt} from '../src/dungeon.js';
import {moveWithSlide,pushOut,firstWallFraction} from '../src/collision.js';
import {circleContact} from '../src/entities/projectile.js';
import {PursuitField} from '../src/pursuit.js';
import {prepareScenery,fracture,sceneryHit,sweepScenery} from '../src/fractures.js';
import {placeHazards,insideHazard,hazardDamage,PERIOD} from '../src/hazards.js';
import {placeTirta} from '../src/tirta.js';

export const HZ=20, ONLINE_MS=5500, GRACE_MS=30000, CAPACITY=8;
const PROP={rubble:.19,pillar:.32,chest:.30,urn:.23,banner:.13};
const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const roll=(low,high)=>low+Math.random()*(high-low);
const freshId=()=>randomBytes(8).toString('hex');
const freshSeed=()=>randomInt(0,0x100000000);
const unlock=[1,4,9,14,20];

export function roomWorld(id, seed=freshSeed()){
  const room={id,seed,depth:1,tick:0,serial:0,events:[],players:[],parked:[],lastActive:Date.now()};
  installFloor(room,true);
  return room;
}
export function installFloor(r,populate){
  r.floor=generateFloor(r.depth,r.seed);
  const giant=!populate && r.enemies.find(e=>e.type===KUM);
  r.kumPlan=giant ? null : kumPlan(r.floor);
  r.kumRoom=giant && !giant.dead ? kumPlan(r.floor) : null;
  r.hazards=placeHazards(r.floor);
  prepareScenery(r.floor);
  r.broken=[];
  r.solid=(x,y)=>!isFloorAt(r.floor,x,y);
  r.scenery=r.floor.props.filter(p=>PROP[p.kind]).map(p=>({x:p.x+.5,y:p.y+.5,radius:PROP[p.kind]}));
  const spring=r.spring=placeTirta(r.floor);
  if(spring)r.scenery.push({...spring,radius:.32});
  for(const t of r.floor.torches)if(isFloorAt(r.floor,t.x,t.y))r.scenery.push({x:t.x+.5,y:t.y+.5,radius:.15});
  r.fields=new Map();
  if(!populate)return;
  r.enemies=r.floor.monsters.map((m,i)=>{
    const def=MONSTERS[m.type],hp=Math.ceil(def.hp*(1+(r.depth-1)*(def.boss?.012:.13))*(m.champion?1.45:1));
    return {id:'e'+i,type:m.type,x:m.x+.5,y:m.y+.5,radius:def.boss?.38:.27,
      hp,maxHp:hp,faceX:0,faceY:1,dead:false,anim:'idle',cd:0,wind:0,root:0,slow:0,
      boss:!!def.boss,champion:!!m.champion};
  });
  // Keep the original eN indices for home positions after a party wipe.
  if(r.kumPlan)r.enemies=r.enemies.filter(e=>!insideKum(r.kumPlan,e));
  r.loot=r.floor.items.map(i=>({id:freshId(),kind:'item',x:i.x+.5,y:i.y+.5,value:r.depth,name:'Pusaka',item:generateDrop(r.depth)})).filter(l=>l.item);
}
function shatter(r,id){
  const part=fracture(r.floor,id);
  if(!part)return;
  r.broken.push(id);
  if(part.kind!=='wall'){
    r.scenery=r.scenery.filter(b=>b.x!==part.x || b.y!==part.y);
    if(r.contactIndex)contactBins(r);
  }
  r.fields.clear();
}
function sweep(r,p,range,cos=-1){
  const aim={x:p.faceX,y:p.faceY};
  for(const id of sweepScenery(r.floor,p,range,aim,cos))shatter(r,id);
}
function refreshed(p){
  const stats=charStats(p.sheet);
  p.stats=stats;p.maxHp=stats.maxHp;p.maxMana=stats.maxMana;
}
function spawnAtEntrance(r,p){
  p.warded=true;p.dx=p.dy=0;p.actions={};p.anim='idle';p.summon=0;
  p.x=r.floor.entrance.x+.5;p.y=r.floor.entrance.y+.5;
  pushOut(r.solid,p,p.radius,[...r.scenery,...r.players.filter(q=>!q.dead && !q.away)]);
}
export function createPlayer(r,{cls,gender,name},now=Date.now()){
  const sheet=makeCharacter(cls,name,gender);
  sheet.floor=r.depth;sheet.deepest=r.depth;
  const p={id:freshId(),name:sheet.name,gender:sheet.gender,cls,sheet,radius:.30,
    hp:0,mana:0,dead:false,away:false,faceX:1,faceY:0,anim:'idle',lastSeen:now,
    lastInput:0,lastSeq:-1,cd:0,dashCd:0,dashUntil:0,guard:0,empower:0,
    skillsAt:{},actions:{},dx:0,dy:0,summon:0};
  refreshed(p);p.hp=p.maxHp;p.mana=p.maxMana;
  // If the previous party fell at the gate, clear its abandoned pursuers
  // before sending the new character's very first snapshot.
  const fighters=r.players.filter(q=>!q.dead && !q.warded && now-q.lastSeen<=GRACE_MS);
  for(const enemy of r.enemies)disperseCamper(r,enemy,fighters);
  spawnAtEntrance(r,p);r.players.push(p);r.lastActive=now;
  event(r,'join',p,{actor:p.id});
  return p;
}
export function resume(r,p,now){
  if((p.away || now-p.lastSeen>GRACE_MS) && !p.dead){
    if(p.sheet.floor!==r.depth){spawnAtEntrance(r,p);p.sheet.floor=r.depth;p.sheet.deepest=Math.max(p.sheet.deepest,r.depth);}
    else pushOut(solidFor(r,p),p,p.radius,[...r.scenery,...r.players.filter(q=>!q.away),...r.enemies]);
  }
  p.lastSeen=now;p.away=false;r.lastActive=now;
}
export function applyInput(p,m,now){
  if(m.seq<=p.lastSeq)return;
  p.lastSeq=m.seq;p.lastInput=now;
  if(p.dead)return;
  const norm=Math.max(1,Math.hypot(m.dx,m.dy));
  p.dx=m.dx/norm;p.dy=m.dy/norm;
  if(p.dx || p.dy)p.warded=false;
  const aim=Math.hypot(m.aimX,m.aimY);
  if(aim>.01){p.faceX=m.aimX/aim;p.faceY=m.aimY/aim;}
  if(m.learn!==undefined)learnNode(p.sheet,m.learn);
  if(m.attack)p.actions.attack={x:p.faceX,y:p.faceY};
  if(m.dash)p.actions.dash=true;
  if(m.interact)p.actions.interact=true;
  if(Number.isInteger(m.skill)){
    p.actions.skill=m.skill;p.actions.castAim={x:p.faceX,y:p.faceY};
  }
  if(m.potion)p.actions.potion=m.potion;
}
function event(r,kind,at,details={}){
  r.events.push({id:++r.serial,tick:r.tick,kind,x:at.x,y:at.y,...details});
  if(r.events.length>100)r.events.shift();
}
// Three-tile bins keep each collision query local. Rebuild live positions
// once per simulation step and relocate bodies as soon as they cross a bin,
// so a later actor sees knockback, dashes and moving teammates immediately.
const CELL=3;
function contactBins(r){
  const cols=Math.ceil(r.floor.w/CELL),rows=Math.ceil(r.floor.h/CELL);
  let index=r.contactIndex;
  if(!index || index.floor!==r.floor || index.scenery!==r.scenery){
    index=r.contactIndex={floor:r.floor,scenery:r.scenery,cols,rows,
      fixed:new Array(cols*rows),live:new Array(cols*rows),occupied:[],nearby:[]};
    for(const body of r.scenery){
      const key=Math.floor(body.y/CELL)*cols+Math.floor(body.x/CELL);
      (index.fixed[key]||=[]).push(body);
    }
  }
  for(const bucket of index.occupied)bucket.length=0;
  index.occupied.length=0;
  function add(body){
    if(body.dead || body.away)return;
    const key=Math.floor(body.y/CELL)*cols+Math.floor(body.x/CELL);
    const bucket=index.live[key]||=[];
    if(!bucket.length)index.occupied.push(bucket);
    bucket.push(body);
  }
  r.players.forEach(add);r.enemies.forEach(add);
  return index;
}
function solidFor(r,a){
  const room=r.kumRoom;
  if(!room || !(a.type===KUM || a.sheet && insideKum(room,a,a.radius)))return r.solid;
  return (x,y)=>r.solid(x,y)||kumWall(room,x,y);
}
function move(r,a,dx,dy,slide=true){
  const index=r.contactIndex,margin=Math.hypot(dx,dy)+(r.kumRoom?1.2:1);
  const startX=Math.floor(a.x/CELL),startY=Math.floor(a.y/CELL);
  const minX=Math.max(0,Math.floor((a.x-margin)/CELL));
  const maxX=Math.min(index.cols-1,Math.floor((a.x+margin)/CELL));
  const minY=Math.max(0,Math.floor((a.y-margin)/CELL));
  const maxY=Math.min(index.rows-1,Math.floor((a.y+margin)/CELL));
  const nearby=index.nearby;nearby.length=0;
  for(let y=minY;y<=maxY;y++)for(let x=minX;x<=maxX;x++){
    const key=y*index.cols+x;
    for(let type=0;type<2;type++){
      const bucket=type?index.live[key]:index.fixed[key];
      if(!bucket)continue;
      for(const body of bucket)if(body!==a && !body.dead && !body.warded && Math.abs(body.x-a.x)<margin &&
        Math.abs(body.y-a.y)<margin)nearby.push(body);
    }
  }
  moveWithSlide(solidFor(r,a),a,dx,dy,a.radius,nearby,slide);
  relocate(index,a,startY*index.cols+startX);
}
function relocate(index,body,old){
  const key=Math.floor(body.y/CELL)*index.cols+Math.floor(body.x/CELL);
  if(old===key)return;
  const from=index.live[old],at=from?.indexOf(body)??-1;
  if(at>=0)from.splice(at,1);
  const to=index.live[key]||=[];
  if(!to.length)index.occupied.push(to);
  to.push(body);
}
function clear(r,a,b){
  if(b.type===KUM && !insideKum(r.kumRoom,a,a.radius))return false;
  if(r.kumRoom && a.type && b.sheet && insideKum(r.kumRoom,a)!==insideKum(r.kumRoom,b))return false;
  return firstWallFraction(r.floor,a.x,a.y,b.x,b.y)===Infinity;
}
function gain(r,p,xp){
  p.sheet.xp+=xp;
  while(p.sheet.xp>=xpForLevel(p.sheet.level)){
    p.sheet.xp-=xpForLevel(p.sheet.level++);
    p.sheet.stats.daya++;
    const hp=p.maxHp,mp=p.maxMana;refreshed(p);
    p.hp+=p.maxHp-hp;p.mana+=p.maxMana-mp;
    event(r,'level',p,{actor:p.id,value:p.sheet.level});
  }
}
function hurtEnemy(r,e,p,amount){
  if(e.dead)return;
  const giant=e.type===KUM;
  if(giant && !insideKum(r.kumRoom,p,p.radius))return;
  const def=giant ? KUM_DEF : MONSTERS[e.type];
  if(giant && e.recovery>0)amount*=1+RECOVERY_BONUS;
  const dmg=Math.max(1,Math.round(amount*100/(100+def.armor)));
  e.hp=Math.max(0,e.hp-dmg);
  if(giant)reviveKum(e);
  event(r,'hit',e,{actor:p.id,target:e.id,value:dmg});
  if(e.hp>0)return;
  e.dead=true;e.anim='dead';
  if(giant){r.kumRoom=null;e.state='dead';e.cast=null;e.wind=e.recovery=0;}
  event(r,'kill',e,{actor:p.id,target:e.id});
  p.sheet.kills++;if(e.boss)p.sheet.bosses++;
  for(const peer of r.players)if(!peer.dead && !peer.away && !peer.warded && distance(peer,e)<13)
    gain(r,peer,Math.ceil(def.xp*(1+.1*(r.depth-1))));
  r.loot.push({id:freshId(),kind:'gold',x:e.x,y:e.y,value:Math.round(roll(...def.gold))});
  if(e.boss || Math.random()<.28){
    const item=generateDrop(r.depth,Math.random,p.cls);
    if(item)r.loot.push({id:freshId(),kind:'item',x:e.x,y:e.y,value:r.depth,name:itemName(item),item});
  }
}
function collect(r,p){
  // Keep the shared loot list when nobody collected anything. Most ticks
  // contain zero claims, even when several heroes share a room.
  let kept;
  for(let i=0;i<r.loot.length;i++){
    const drop=r.loot[i],dx=drop.x-p.x,dy=drop.y-p.y;
    if(dx*dx+dy*dy>.85*.85 || !clear(r,p,drop)){
      if(kept)kept.push(drop);
      continue;
    }
    if(!kept)kept=r.loot.slice(0,i);
    if(drop.kind==='gold')p.sheet.gold+=drop.value;
    else {
      const item=drop.item,slot=baseById(item.base)?.slot,old=p.sheet.equipped[slot];
      if(canEquip(p.sheet,item) && (!old || sellValue(item)>sellValue(old))){
        p.sheet.equipped[slot]=item;refreshed(p);
        p.hp=Math.min(p.hp,p.maxHp);p.mana=Math.min(p.mana,p.maxMana);
        if(old)p.sheet.gold+=sellValue(old);
      }else p.sheet.gold+=sellValue(item);
    }
    event(r,'pickup',drop,{actor:p.id,value:drop.value,kindOfLoot:drop.kind,name:drop.item?itemName(drop.item):undefined});
  }
  if(kept)r.loot=kept;
}
function targets(r,p,range,arc=-1){
  return r.enemies.filter(e=>{
    if(e.dead || distance(p,e)>range || !clear(r,p,e))return false;
    const d=distance(p,e)||1;
    return ((e.x-p.x)*p.faceX+(e.y-p.y)*p.faceY)/d>=arc;
  }).sort((a,b)=>distance(a,p)-distance(b,p));
}
function damage(p){return roll(p.stats.dmgMin,p.stats.dmgMax)*(1+p.stats.dmgPct/100)*(p.empowered?1.6:1);}
function cast(r,p,slot){
  const id=CLASSES[p.cls].skills[slot],s=SKILLS[id];
  if(!s||p.sheet.level<(s.unlockAt??unlock[slot])||p.mana<s.mana||(p.skillsAt[id]||0)>r.tick)return;
  p.skillsAt[id]=r.tick+Math.ceil(s.cd*HZ);p.mana-=s.mana;p.actionUntil=r.tick+6;p.anim='cast';
  event(r,'cast',p,{actor:p.id,skill:id,faceX:p.faceX,faceY:p.faceY});
  releaseSpell(r,p,id,s);
  const echo=castMastery(p.sheet,p,r.floor,r.enemies,(e,power)=>hurtEnemy(r,e,p,power),r.kumRoom);
  if(echo)event(r,'mastery',p,{actor:p.id,...echo});
}
function releaseSpell(r,p,id,s){
  const foe=targets(r,p,8,.05)[0];
  switch(id){
    case 'tahan_diri':case 'cermin_batin':p.guard=r.tick+Math.ceil(s.dur*HZ);return;
    case 'kris_sembah':p.empower=r.tick+s.dur*HZ;p.hp=Math.max(1,p.hp-Math.ceil(p.maxHp*.12));return;
    case 'lompat_pohon':move(r,p,-p.faceX*2.4,-p.faceY*2.4);p.dashUntil=r.tick+5;return;
    case 'kawanan_kera':case 'panggil_penanggalan':p.summon=r.tick+s.dur*HZ;return;
    case 'lunging_kaki':case 'langkah_kabut':move(r,p,p.faceX*2.6,p.faceY*2.6);p.dashUntil=r.tick+4;break;
  }
  const area=['sabet_ganda','sabuk_angin','pusar_bayu','gong_langit','kembang_api','lunging_kaki','langkah_kabut'].includes(id);
  if(id==='biji_ular' || id==='panah_angin'){
    const dx=foe?foe.x-p.x:p.faceX*8,dy=foe?foe.y-p.y:p.faceY*8;
    const hit=sceneryHit(r.floor,p.x,p.y,dx,dy,firstWallFraction(r.floor,p.x,p.y,p.x+dx,p.y+dy));
    if(hit && (!foe || hit.at<circleContact(p.x,p.y,dx,dy,foe,foe.radius+.32))){
      shatter(r,hit.id);
      return;
    }
  }
  const victims=area?targets(r,p,id==='gong_langit'?4:2.65):foe?
    targets(r,p,8).filter(e=>distance(e,foe)<(id==='rantai_roh'?3.8:2.1)):[];
  if(area)sweep(r,p,id==='gong_langit'?4:2.65,id==='kembang_api'?.55:-1);
  if(id==='gema_telapak')sweep(r,foe||p,1.45);
  for(const e of victims.slice(0,id==='biji_ular'||id==='gema_telapak'?1:8)){
    if(s.snare||s.root)e.root=r.tick+HZ*(s.snare||s.root);
    if(s.slow)e.slow=r.tick+HZ*3;
    if(s.pull && e.type!==KUM){const d=distance(e,p)||1;move(r,e,(p.x-e.x)/d*.8,(p.y-e.y)/d*.8);}
    hurtEnemy(r,e,p,damage(p)*(id==='gong_langit'?3:1.65));
    if(!e.dead && e.type!==KUM && s.knockback)move(r,e,p.faceX*1.5,p.faceY*1.5);
  }
}
function heroTurn(r,p,now){
  const actions=p.actions;p.actions={};
  const cls=CLASSES[p.cls],fresh=now-p.lastInput<400;
  if(p.warded){
    if(!actions.attack && !actions.dash && actions.skill===undefined && !actions.interact && !actions.potion)return false;
    // Aim updates, an unavailable skill and an empty interaction are harmless
    // while art or touch controls are loading. Only a playable action commits.
    const id=cls.skills[actions.skill],skill=SKILLS[id];
    const canCast=skill && p.sheet.level>=(skill.unlockAt??unlock[actions.skill]) &&
      p.mana>=skill.mana && (p.skillsAt[id]||0)<=r.tick;
    const canDrink=actions.potion && p.sheet.potions[actions.potion]>0 &&
      (p.potionAt||0)<=r.tick && (actions.potion==='obat'?p.hp<p.maxHp:p.mana<p.maxMana);
    const st=r.floor.stairs;
    const useSpring=r.spring && distance(r.spring,p)<1.6 && p.springDepth!==r.depth &&
      (p.hp<p.maxHp || p.mana<p.maxMana);
    const useStairs=Math.hypot(p.x-st.x-.5,p.y-st.y-.5)<1.25 && !r.enemies.some(e=>e.boss&&!e.dead);
    if(!(actions.attack || actions.dash || canCast || canDrink || (actions.interact && (useSpring||useStairs))))return false;
    p.warded=false;
  }
  p.empowered=p.empower>r.tick;
  if((p.actionUntil||0)<=r.tick)p.anim='idle';
  if(actions.dash && p.dashCd<=r.tick){
    p.dashCd=r.tick+20;p.dashUntil=r.tick+4;
    const moving=fresh && (p.dx || p.dy);
    move(r,p,(moving?p.dx:p.faceX)*1.35,(moving?p.dy:p.faceY)*1.35);event(r,'dash',p,{actor:p.id,step:dashMastery(p.sheet,p.skillsAt,r.tick,HZ)});
  }
  if(fresh && (p.dx||p.dy)){
    move(r,p,p.dx*p.stats.moveSpeed*3.4/HZ,p.dy*p.stats.moveSpeed*3.4/HZ);
    if(p.anim==='idle')p.anim='walk';
  }
  if(actions.potion && p.sheet.potions[actions.potion]>0 && (p.potionAt||0)<=r.tick){
    const heal=actions.potion==='obat',key=heal?'hp':'mana',max=heal?p.maxHp:p.maxMana;
    if(p[key]<max){p.sheet.potions[actions.potion]--;p[key]=Math.min(max,p[key]+Math.ceil(max*.5));p.potionAt=r.tick+HZ;event(r,'potion',p,{actor:p.id});}
  }
  const releaseAim=actions.castAim||actions.attack;
  if(releaseAim){p.faceX=releaseAim.x;p.faceY=releaseAim.y;}
  if(actions.skill!==undefined)cast(r,p,actions.skill);
  else if(actions.attack && p.cd<=r.tick){
    p.cd=r.tick+Math.ceil(cls.primary.cd*HZ);p.anim='attack';p.actionUntil=r.tick+4;
    const range=cls.base.reach+.18;
    if(cls.primary.type==='ranged'){
      const dx=p.faceX*range,dy=p.faceY*range;
      let first=firstWallFraction(r.floor,p.x,p.y,p.x+dx,p.y+dy),victim=null;
      const part=sceneryHit(r.floor,p.x,p.y,dx,dy,first);
      if(part)first=part.at;
      for(const enemy of r.enemies){
        if(enemy.dead)continue;
        const hit=circleContact(p.x,p.y,dx,dy,enemy,enemy.radius+.32);
        if(hit<first && clear(r,p,enemy)){first=hit;victim=enemy;}
      }
      event(r,'attack',p,{actor:p.id,faceX:p.faceX,faceY:p.faceY,travel:Math.min(1,first)*range});
      if(victim)hurtEnemy(r,victim,p,damage(p));
      else if(part)shatter(r,part.id);
    }else{
      let travel;
      const melee=cls.primary.type==='melee';
      const victims=targets(r,p,range,melee?-.15:.72).slice(0,melee?2:1);
      if(melee)sweep(r,p,range,Math.cos(cls.primary.arc));
      else{
        const dx=p.faceX*range,dy=p.faceY*range;
        const part=sceneryHit(r.floor,p.x,p.y,dx,dy,firstWallFraction(r.floor,p.x,p.y,p.x+dx,p.y+dy));
        if(part && (!victims.length || part.at*range<distance(p,victims[0]))){
          travel=part.at*range;shatter(r,part.id);victims.length=0;
        }
      }
      event(r,'attack',p,{actor:p.id,faceX:p.faceX,faceY:p.faceY,travel});
      for(const e of victims)hurtEnemy(r,e,p,damage(p));
    }
  }
  if(p.summon>r.tick && r.tick%HZ===0){
    const e=targets(r,p,5)[0];
    if(e){event(r,'summon',e,{actor:p.id,skill:cls.skills[4]});hurtEnemy(r,e,p,damage(p)*.8);}
  }
  p.mana=Math.min(p.maxMana,p.mana+.85/HZ);collect(r,p);
  if(actions.interact && r.spring && p.springDepth!==r.depth && distance(r.spring,p)<1.6 &&
      (p.hp<p.maxHp || p.mana<p.maxMana)){
    p.hp=Math.min(p.maxHp,p.hp+Math.ceil(p.maxHp*.3));p.mana=Math.min(p.maxMana,p.mana+Math.ceil(p.maxMana*.3));
    p.springDepth=r.depth;event(r,'spring',r.spring,{actor:p.id});return false;
  }
  const st=r.floor.stairs;
  return actions.interact && Math.hypot(p.x-st.x-.5,p.y-st.y-.5)<1.25 &&
    !r.enemies.some(e=>e.boss&&!e.dead);
}
function disperseCamper(r,e,heroes){
  if(e.dead || e.type===KUM || (e.x-r.floor.entrance.x-.5)**2+(e.y-r.floor.entrance.y-.5)**2>16)return;
  const home=r.floor.monsters?.[Number(e.id.slice(1))];
  if(!home)return;
  const dest={x:home.x+.5,y:home.y+.5};
  if(heroes.some(p=>!p.dead && (distance(p,e)<10 || distance(p,dest)<10)))return;
  const bins=r.contactIndex?.floor===r.floor?r.contactIndex:null;
  const old=bins?Math.floor(e.y/CELL)*bins.cols+Math.floor(e.x/CELL):0;
  e.x=dest.x;e.y=dest.y;e.wind=0;e.target=null;e.anim='idle';
  pushOut(r.solid,e,e.radius,[...r.scenery,...r.enemies]);
  if(bins)relocate(bins,e,old);
}
function hurtHero(r,p,actor,dmg){
  if(p.guard>r.tick)dmg=Math.max(1,Math.round(dmg*.32));
  p.hp=Math.max(0,p.hp-dmg);
  event(r,'hurt',p,{actor,target:p.id,value:dmg});
  if(!p.hp){p.dead=true;p.anim='dead';p.actions={};event(r,'death',p,{actor:p.id});}
}
function strikeVents(r,active){
  for(const h of r.hazards){
    if((r.tick+h.offset)%PERIOD)continue;
    for(const p of active){
      if(p.dead || p.warded || p.dashUntil>r.tick || !insideHazard(h,p))continue;
      const raw=hazardDamage(p.maxHp)*100/(100+p.stats.armor)*(1-p.stats.resAll/100);
      hurtHero(r,p,h.type,Math.max(1,Math.round(raw)));
    }
  }
}

function awakenGiant(r,active){
  const room=r.kumPlan;
  if(!room || !active.some(p=>!p.warded && insideKum(room,p,1)))return;
  const party=active.filter(p=>!p.warded && insideKum(room,p,p.radius));
  const spawn=kumSpawn(r.floor,room,party,[...r.scenery,...r.enemies,...active]);
  if(!spawn)return;
  const e={id:KUM,type:KUM,...spawn,boss:true,champion:false,dead:false};
  wakeKum(e,r.depth,party.length);
  r.enemies.push(e);
  r.kumRoom=room;r.kumPlan=null;
  contactBins(r);
}
function giantTurn(r,e,heroes){
  const previous=e.state;
  tickKum(e,1/HZ,r.floor,r.kumRoom,heroes,r.scenery,
    (dx,dy,slide)=>move(r,e,dx,dy,slide),
    (h,c)=>{
      if(h.dashUntil>r.tick)return;
      const raw=kumStrike(r.depth,h.maxHp,c,e.healsUsed)*100/(100+h.stats.armor)*(1-h.stats.resAll/100);
      hurtHero(r,h,e.id,Math.max(1,Math.round(raw)));
    },
    (x,y,radius)=>{
      for(const id of sweepScenery(r.floor,{x,y},radius))shatter(r,id);
    });
  if(previous!=='wind' && e.state==='wind'){
    for(const h of heroes)if(!h.dead && insideKum(r.kumRoom,h,h.radius))
      event(r,'giantTell',e,{actor:e.id,target:h.id});
  }
}
function enemyTurn(r,e,heroes){
  if(e.type===KUM)return giantTurn(r,e,heroes);
  const def=MONSTERS[e.type];
  let p,nearestSq=100;
  for(const h of heroes){
    if(r.kumRoom && insideKum(r.kumRoom,e)!==insideKum(r.kumRoom,h))continue;
    const d=(e.x-h.x)**2+(e.y-h.y)**2;
    if(!h.dead && d<nearestSq){p=h;nearestSq=d;}
  }
  if(!p){e.anim='idle';e.wind=0;disperseCamper(r,e,heroes);return;}
  if(e.wind){
    if(r.tick<e.wind)return;
    e.wind=0;const target=heroes.find(h=>h.id===e.target);
    if(!target||target.dead||distance(e,target)>def.attack.range+.45||!clear(r,e,target)||target.dashUntil>r.tick)return;
    if(def.attack.type==='ranged'){
      const hit=sceneryHit(r.floor,e.x,e.y,target.x-e.x,target.y-e.y,Infinity);
      if(hit){shatter(r,hit.id);return;}
    }
    const dmg=Math.max(1,Math.round(roll(...def.dmg)*(1+(r.depth-1)*.10)*100/(100+target.stats.armor)));
    hurtHero(r,target,e.id,dmg);
    return;
  }
  const sight=clear(r,e,p);
  if(nearestSq<=(def.attack.range+.12)**2 && sight){
    e.anim='idle';
    if(e.cd<=r.tick){
      e.anim='attack';e.wind=r.tick+Math.max(3,Math.ceil((def.attack.windup||.35)*HZ));
      e.cd=e.wind+Math.ceil(def.attack.cd*HZ);e.target=p.id;
      event(r,'windup',e,{actor:e.id,target:p.id});
    }
    return;
  }
  if(e.root>r.tick){e.anim='idle';return;}
  let x=p.x,y=p.y;
  if(!sight){
    let field=r.fields.get(p.id);
    if(!field){field=new PursuitField(r.floor,r.scenery);r.fields.set(p.id,field);}
    const next=field.next(e.x,e.y,p);
    if(next<0){e.anim='idle';return;}
    x=next%r.floor.w+.5;y=Math.floor(next/r.floor.w)+.5;
  }
  const d=Math.hypot(x-e.x,y-e.y)||1;
  e.faceX=(x-e.x)/d;e.faceY=(y-e.y)/d;e.anim='walk';
  const speed=def.speed/HZ*(e.slow>r.tick?.55:1);
  move(r,e,e.faceX*speed,e.faceY*speed);
}
// Once every creature is out of aggro range, unchanged hero positions and
// an unchanged floor cannot start an encounter. Keep ticking mana, buffs
// and grace on schedule. Fresh input and party changes always wake the room.
function stillQuiet(r,active,now){
  const q=r.quiet;
  if(!q || q.floor!==r.floor || q.enemies!==r.enemies || q.enemyCount!==r.enemies.length ||
    q.loot!==r.loot || q.lootCount!==r.loot.length || q.heroes.length!==active.length)return false;
  for(let i=0;i<active.length;i++){
    const p=active[i],last=q.heroes[i],a=p.actions;
    if(last.hero!==p || last.x!==p.x || last.y!==p.y || last.warded!==p.warded ||
      ((p.dx||p.dy) && now-p.lastInput<400) || a.attack || a.dash || a.interact ||
      a.skill!==undefined || a.potion)return false;
  }
  return true;
}
function quietUpkeep(r,active){
  for(const p of active)if(!p.warded){
    p.empowered=p.empower>r.tick;
    if((p.actionUntil||0)<=r.tick)p.anim='idle';
    p.mana=Math.min(p.maxMana,p.mana+.85/HZ);
  }
}
export function step(r,now=Date.now()){
  const active=r.players.filter(p=>!p.dead && now-p.lastSeen<=GRACE_MS);
  for(const p of r.players)p.away=now-p.lastSeen>GRACE_MS;
  if(!active.length){r.quiet=null;return;}
  r.tick++;
  if(stillQuiet(r,active,now)){quietUpkeep(r,active);strikeVents(r,active);return;}
  r.quiet=null;
  contactBins(r);
  let descend=false;
  const startingLoot=r.loot,startingLootCount=r.loot.length;
  for(const p of active)if(heroTurn(r,p,now))descend=true;
  // Resolve simultaneous entry and descent as one transaction. A runner
  // already waiting at the stairs cannot pull a sealed party to safety.
  if(r.kumPlan)awakenGiant(r,active);
  if(descend && !r.kumRoom){
    r.depth++;r.seed=freshSeed();installFloor(r,true);
    for(const p of r.players)if(!p.dead){spawnAtEntrance(r,p);p.sheet.floor=r.depth;p.sheet.deepest=r.depth;p.dx=p.dy=0;}
    event(r,'floor',active[0],{value:r.depth});return;
  }
  strikeVents(r,active);
  const fighters=active.filter(p=>!p.warded && !p.dead);
  for(const e of r.enemies)if(!e.dead)enemyTurn(r,e,fighters);
  // A drop from a later hero may still be waiting for the first hero's
  // pickup check next tick. Moving parties and ongoing fights stay active.
  if(startingLoot!==r.loot || startingLootCount!==r.loot.length)return;
  if(active.some(p=>(p.dx||p.dy) && now-p.lastInput<400))return;
  const danger=r.enemies.some(e=>!e.dead && (e.wind || e.anim!=='idle' ||
    fighters.some(p=>!p.dead && (e.x-p.x)**2+(e.y-p.y)**2<100)));
  if(!danger && !(r.kumRoom && fighters.some(p=>insideKum(r.kumRoom,p,p.radius))))r.quiet={
    floor:r.floor,enemies:r.enemies,enemyCount:r.enemies.length,loot:r.loot,lootCount:r.loot.length,
    heroes:active.map(hero=>({hero,x:hero.x,y:hero.y,warded:hero.warded})),
  };
}
function enemyRow(e){
  const {id,type,x,y,hp,maxHp,dead,anim,faceX,faceY,boss,champion}=e;
  const row={id,type,x,y,hp,maxHp,dead,anim,faceX,faceY,boss,champion};
  // A transport baseline must not retain a reference to the mutable cast.
  if(type===KUM){
    row.healsUsed=e.healsUsed||0;
    row.phase=e.phase;row.state=e.state;row.recovery=e.recovery;row.wind=e.wind;
    row.cast=e.cast ? {...e.cast} : null;
  }
  return row;
}
export function snapshot(r,now=Date.now(),viewer){
  const visible=r.players.filter(p=>!p.away && !p.dead);
  const fallen=r.players.filter(p=>p.dead && now-p.lastSeen<ONLINE_MS).slice(-CAPACITY);
  visible.push(...fallen);
  if(viewer && !visible.includes(viewer))visible.push(viewer);
  return {room:r.id,depth:r.depth,seed:r.seed,tick:r.tick,stairs:r.floor.stairs,events:r.events,broken:r.broken.slice(),
    players:visible.map(p=>({id:p.id,name:p.name,cls:p.cls,gender:p.gender,x:p.x,y:p.y,faceX:p.faceX,faceY:p.faceY,
      hp:p.hp,maxHp:p.maxHp,mana:Math.floor(p.mana),maxMana:p.maxMana,level:p.sheet.level,xp:p.sheet.xp,mastery:mastery(p.sheet),
      xpNext:xpForLevel(p.sheet.level),gold:p.sheet.gold,dead:p.dead,warded:!!p.warded,online:!p.left && now-p.lastSeen<ONLINE_MS,away:p.away,springUsed:p.springDepth===r.depth,
      anim:p.anim,kills:p.sheet.kills,lastSeq:p.lastSeq,potions:p.sheet.potions,
      equipped:Object.fromEntries(Object.entries(p.sheet.equipped).filter(([,v])=>v).map(([s,v])=>[s,itemName(v)])),
      skills:CLASSES[p.cls].skills.map((id,i)=>({id,unlockAt:SKILLS[id].unlockAt??unlock[i],readyAt:p.skillsAt[id]||0,mana:SKILLS[id].mana}))})),
    enemies:r.enemies.map(enemyRow),
    loot:r.loot.map(({id,kind,x,y,value,name,item})=>({id,kind,x,y,value,name:item?itemName(item):name,base:item?.base,rarity:item?.rarity}))};
}
export function packRoom(r){
  const {id,seed,depth,tick,serial,events,enemies,loot,lastActive}=r;
  const persistent=({stats,actions,...p})=>p;
  return {id,seed,depth,tick,serial,events,enemies,loot,lastActive,ambushPending:!!r.kumPlan,broken:r.broken.slice(),players:r.players.map(persistent),parked:r.parked.map(persistent)};
}
export function restoreRoom(data){
  const r={...data,parked:data.parked||[]};
  installFloor(r,false);
  // Earlier saves populated every chamber. Do not spring a new boss on a
  // returning hero in the middle of an existing pack. The next floor rolls
  // normally. An already active boss restores its lock from the enemy row.
  if(!data.ambushPending)r.kumPlan=null;
  for(const id of data.broken||[])shatter(r,id);
  for(const p of [...r.players,...r.parked]){refreshed(p);p.actions={};p.dx=p.dy=0;}
  return r;
}
