import {placeHazards} from '../src/hazards.js';
// Regression contract for the hidden lair. Use real campaign actions, room
// ticks, collision and the same sparse snapshots consumed by browsers.
import assert from 'node:assert/strict';
import {installDom} from './dom-stub.mjs';
import {generateFloor,mulberry32,isFloorAt} from '../src/dungeon.js';
import {KUM,reviveKum,kumStrike,kumPlan,insideKum,kumDanger,kumSpawn} from '../src/kumbookarno.js';
import {roomWorld,installFloor,createPlayer,applyInput,step,packRoom,restoreRoom,resume,GRACE_MS} from '../server/world.mjs';
import {wireSnapshot,sparseFrame} from '../server/wire.mjs';
import {mergeOnlineFrame} from '../src/online/client.js';

installDom();
const {app}=await import('../src/main.js');
const {makeCharacter}=await import('../src/classes.js');
const {load}=await import('../src/save.js');
const {SKILLS}=await import('../src/skills.js');
Math.random=mulberry32(117);
{
  const e={hp:26,maxHp:100};
  assert.equal(reviveKum(e),false);
  for(let n=1;n<=3;n++){
    e.hp=n===1?25:-500;
    assert.ok(reviveKum(e));
    assert.equal(e.hp,75);
    assert.equal(e.healsUsed,n);
    for(const kind of ['roll','quake'])
      assert.equal(kumStrike(4,120,{kind},n),kumStrike(4,120,{kind})*(1+.25*n));
  }
  e.hp=0;
  assert.equal(reviveKum(e),false);
}
let eligible=0,lairs=0;
for(let depth=1;depth<=25;depth++)for(let seed=1;seed<=40;seed++){
  const f=generateFloor(depth,seed),room=kumPlan(f);
  assert.equal(kumPlan(f),room);
  if(depth<3 || f.kind!=='normal'){assert.equal(room,null);continue;}
  eligible++;
  if(!room)continue;
  lairs++;
  assert.ok(placeHazards(f).every(h=>!insideKum(room,h)));
  assert.ok(!insideKum(room,f.stairs) && !insideKum(room,f.entrance));
  const hero={x:room.cx+.5,y:room.cy+.5,radius:.3};
  const body=kumSpawn(f,room,[hero],[hero,...f.props.map(p=>({x:p.x+.5,y:p.y+.5,radius:.32}))]);
  assert.ok(body && insideKum(room,body,.6) && isFloorAt(f,Math.floor(body.x),Math.floor(body.y)));
  assert.ok(Math.hypot(body.x-hero.x,body.y-hero.y)>1.6);
}
assert.ok(lairs/eligible>.16 && lairs/eligible<.32);
console.log('Seeded lairs:',lairs,'of',eligible,'ordinary floors checked.');

function solo(cls='satria'){
  app.character=makeCharacter(cls,'Uji');
  app.goNow('game',{depth:4,seed:2});
  const g=app.scene,p=g.player;
  assert.ok(g.kumPlan && !g.kumRoom);
  assert.ok(!g.enemies.some(e=>insideKum(g.kumPlan,e)));
  g.hazards=[];g.pickups=[];
  p.x=g.cam.x=20.5;p.y=g.cam.y=34.5;
  g.update(app.input);
  assert.ok(g.kumRoom && !g.kumPlan && load().character.kumLock);
  assert.ok(load().encounters.includes(KUM));
  const e=g.enemies.find(e=>e.type===KUM);
  assert.ok(e && e.isBoss);
  return {g,p,e};
}
function wait(e,state,n=300){
  while(e.state!==state && n-->0)e.update(1/60);
  assert.equal(e.state,state);
}
{
  const {g,p,e}=solo();
  wait(e,'wind');
  assert.equal(e.cast.kind,'roll');
  assert.ok(e.wind>=1 && kumDanger(e.cast,p.x,p.y));
  const aim=structuredClone(e.cast);
  e.damage(11,{knockback:3,kx:1,ky:1});
  assert.deepEqual(e.cast,aim);
  g.moveEntity(p,1.7,1.7);
  assert.ok(!kumDanger(e.cast,p.x,p.y));
  wait(e,'charge');
  assert.equal(e.cast.dx,aim.dx);
  wait(e,'attack');
  assert.equal(p.hp,p.stats.maxHp,'sidestepping is safe');
  const exposed=e.effectiveDmg(100,'physical');
  wait(e,'chase');
  assert.ok(exposed>e.effectiveDmg(100,'physical'));
  assert.ok(insideKum(g.kumRoom,e,e.radius));
}
{
  const {g,p,e}=solo();
  wait(e,'wind');
  e.hp=Math.floor(e.maxHp*.45);
  wait(e,'charge');
  assert.equal(e.phase,1,'no retargeting on phase change');
  wait(e,'attack');
  assert.ok(p.hp>0 && p.hp<p.stats.maxHp*.7);
  const hp=p.hp;
  wait(e,'chase');
  assert.equal(hp,p.hp,'one contact per roll');
  wait(e,'wind');
  assert.equal(e.phase,2);
  assert.equal(e.cast.kind,'quake');
  assert.ok(kumDanger(e.cast,p.x,p.y));
  p.iframes=3;
  wait(e,'attack');
  assert.equal(p.hp,hp,'dodge protection blocks quake');
  wait(e,'wind');
  assert.equal(e.cast.kind,'roll');
  assert.ok(e.cast.speed>17 && e.cast.windup>=.8);
  e.damage(1e6);
  assert.equal(e.healsUsed,1);
  assert.equal(load().character.kumLock.healsUsed,1);
  e.damage(5);
  app.checkpointCampaign();
  const saved=load();
  assert.equal(saved.character.kumLock.hp,e.hp);
  app.data=saved;
  app.goNow('title');
  app.scene.activate({id:'mulai'});
  assert.equal(app.pendingName,'game');
  for(let i=0;i<7;i++)app.step();
  const resumed=app.scene;
  assert.ok(resumed.kumRoom);
  assert.equal(resumed.seed,g.seed);
  assert.equal(resumed.enemies.find(a=>a.type===KUM).hp,e.hp);
  const returned=resumed.enemies.find(a=>a.type===KUM);
  assert.equal(returned.healsUsed,1);
  assert.equal(returned.phase,2);
  assert.equal(resumed.player.hp,p.hp);
}
for(const [cls,id,dx] of [['pesilat','langkah_kabut',-1],['satria','lunging_kaki',-1],['pemburu','lompat_pohon',1],['dukun',null,-1]]){
  const {g,p,e}=solo(cls);
  const room=g.kumRoom;
  p.x=17.5;p.y=33.5;p.faceX=dx;p.faceY=0;
  if(id)g.useSkill(p,SKILLS[id],1,{x:dx,y:0});
  g.moveEntity(p,-12,0);
  assert.ok(insideKum(room,p,p.radius) && p.x<16.31,cls+' sealed doorway');
  assert.ok(!g.canStand(15.5,33.5,p));
  app.input.justPressed.add('menu');g.update(app.input);app.input.endFrame();
  assert.ok(!app.pending && g.message.includes('Kumbookarno'));
  g.nextFloor();
  assert.equal(g.depth,4);
  for(let i=1;i<=3;i++){
    e.damage(1e6);
    assert.equal(e.healsUsed,i);
    assert.equal(e.hp,Math.round(e.maxHp*.75));
    assert.ok(g.kumRoom && !e.dead);
    assert.equal(g.char.inv.filter(a=>a.relicOf===KUM).length,0);
  }
  e.damage(1e6);
  assert.ok(!g.kumRoom && !load().character.kumLock);
  assert.equal(g.char.inv.filter(i=>i.relicOf===KUM).length,1);
  g.moveEntity(p,-2,0);
  assert.ok(!insideKum(room,p));
  g.moveEntity(p,3,0);
  g.update(app.input);
  assert.ok(!g.kumRoom,'cleared rooms cannot reseal');
  g.nextFloor();
  assert.equal(g.depth,5);
}
console.log('Solo lock, four classes, moving casts, dodge, recovery, rage, checkpoint, trophy and descent passed.');

let now=1_800_000_000_000;
function send(p,extra){
  applyInput(p,{seq:p.lastSeq+1,dx:0,dy:0,aimX:1,aimY:0,...extra},now);
}
function run(r,n=1){
  for(let i=0;i<n;i++)step(r,now+=50);
}
{
  const r=roomWorld('upgrade',2);
  r.depth=4;installFloor(r,true);
  const packed=JSON.parse(JSON.stringify(packRoom(r)));
  assert.deepEqual(restoreRoom(packed).kumPlan,r.kumPlan);
  delete packed.ambushPending;
  assert.equal(restoreRoom(packed).kumPlan,null,'never ambush an existing pack on deployment');
}
function online(){
  const r=roomWorld('lair',2);r.depth=4;installFloor(r,true);
  assert.ok(!r.enemies.some(e=>insideKum(r.kumPlan,e)));
  r.hazards=[];r.enemies=[];r.loot=[];
  const p=createPlayer(r,{name:'Uji',cls:'satria'},now);
  const q=createPlayer(r,{name:'Teman',cls:'pemburu'},now);
  p.warded=q.warded=false;
  p.x=20.5;p.y=34.5;
  q.x=r.floor.stairs.x+.5;q.y=r.floor.stairs.y+.5;
  send(q,{interact:true});
  run(r);
  assert.equal(r.depth,4,'seal beats a simultaneous party descent');
  assert.ok(r.kumRoom && !r.kumPlan);
  assert.equal(r.enemies.length,1);
  const e=r.enemies[0];
  assert.equal(e.type,KUM);
  return {r,p,q,e};
}
{
  const {r,p,e}=online();
  let frame=wireSnapshot(r,now,p);
  const sync=()=>{
    const delta=sparseFrame(wireSnapshot(r,now,p,{sinceCursor:frame.cursor,sinceDepth:r.depth,sinceTick:frame.tick}));
    assert.ok(delta.delta);
    frame=mergeOnlineFrame(frame,delta);
    assert.equal(frame.enemies[0].state,e.state);
    assert.deepEqual(frame.enemies[0].cast,e.cast);
  };
  run(r,32);sync();
  assert.equal(e.state,'wind');
  const before=structuredClone(frame.enemies[0]);
  run(r,20);
  assert.deepEqual(frame.enemies[0],before);
  sync();
  assert.equal(e.state,'charge');
  const paused=frame.enemies[0],progress=paused.cast.at;
  const restored=restoreRoom(JSON.parse(JSON.stringify(packRoom(r))));
  assert.deepEqual(restored.kumRoom,r.kumRoom);
  assert.deepEqual(restored.enemies[0].cast,e.cast);
  run(r,8);sync();
  assert.equal(paused.cast.at,progress,'charge must not mutate the wire baseline');
  assert.equal(e.state,'attack');
  assert.equal(r.events.filter(a=>a.kind==='hurt' && a.actor===KUM).length,1);
  assert.ok(p.hp>0 && p.hp<p.maxHp*.7);
  run(r,28);sync();
  assert.equal(frame.enemies[0].cast,null,'clear stale warnings in sparse deltas');
}
{
  const {r,p,q,e}=online();
  const room=r.kumRoom;
  q.x=15.5;q.y=33.5;
  const mx=e.x-q.x,my=e.y-q.y;
  send(q,{attack:true,aimX:mx,aimY:my});run(r);
  assert.equal(e.hp,e.maxHp,'outside fire cannot cheese the guardian');
  send(q,{dx:1,dash:true});run(r);
  assert.ok(insideKum(room,q,q.radius),'reinforcements can enter');
  send(q,{dx:-1});run(r,6);
  assert.ok(insideKum(room,q,q.radius),'reinforcements become sealed too');
  q.x=16.3;q.y=33.5;
  send(q,{dx:-1,skill:1,aimX:1});run(r);
  assert.ok(insideKum(room,q,q.radius));
  p.away=true;
  resume(r,p,now+GRACE_MS+10);
  assert.ok(insideKum(room,p,p.radius),'disconnect does not move the hero out');
  p.x=e.x+1.05;p.y=e.y;
  for(let i=1;i<=3;i++){
    e.hp=1;p.cd=0;
    send(p,{attack:true,aimX:-1});run(r);
    assert.ok(r.kumRoom && !e.dead && !r.loot.length);
    assert.equal(e.healsUsed,i);
    assert.equal(e.hp,Math.round(e.maxHp*.75));
    assert.equal(wireSnapshot(r,now,p).enemies[0].healsUsed,i);
    const restored=restoreRoom(JSON.parse(JSON.stringify(packRoom(r))));
    assert.equal(restored.enemies[0].healsUsed,i);
  }
  e.hp=1;p.cd=0;
  send(p,{attack:true,aimX:-1});run(r);
  assert.ok(e.dead && !r.kumRoom);
  assert.equal(p.sheet.bosses,1);
  assert.ok(r.loot.some(l=>l.kind==='gold'));
  const cleared=restoreRoom(JSON.parse(JSON.stringify(packRoom(r))));
  assert.ok(!cleared.kumRoom && !cleared.kumPlan);
  q.x=r.floor.stairs.x+.5;q.y=r.floor.stairs.y+.5;
  send(q,{interact:true});run(r);
  assert.equal(r.depth,5);
}
console.log('Online party entry, server lock, same-tick descent, sparse deltas, persistence, rewards and release passed.');
