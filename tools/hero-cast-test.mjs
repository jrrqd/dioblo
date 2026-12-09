// Time the painted poses against real ability events. Graphics assets are
// verified separately so timing failures do not depend on image decoding.
import assert from 'node:assert/strict';
import {installDom} from './dom-stub.mjs';
installDom();
const {app}=await import('../src/main.js');
const {CLASSES,makeCharacter}=await import('../src/classes.js');
const {FLOOR,mulberry32}=await import('../src/dungeon.js');
const {Enemy}=await import('../src/entities/enemy.js');
const {heroStage}=await import('../src/hero-motion.js');
Math.random=mulberry32(1155);
const input=app.input,dt=1/60;
const delayed={gema_telapak:20,pusar_bayu:23,gong_langit:23};
function enter(cls,gender) {
  input.reset();
  const hero=makeCharacter(cls,'Cast test',gender);
  for(const skill of CLASSES[cls].skills)hero.skills[skill]=1;
  app.character=hero;
  app.goNow('game',{depth:1,seed:10});
  const g=app.scene,p=g.player;
  g.floor={w:32,h:32,tiles:new Uint8Array(1024).fill(FLOOR),stairs:{x:1,y:1},kind:'normal'};
  g.enemies=[];
  p.x=p.y=14.5;p.faceX=0;p.faceY=-1;
  return {g,p};
}
function target(g,p) {
  const e=new Enemy(g,{type:'pocong',x:15,y:14});
  e.x=p.x+1;e.y=p.y;e.maxHp=e.hp=10000;g.enemies=[e];
  return e;
}
function tick(p) {p.update(input,dt);input.endFrame();}
function col(p) {return heroStage(p.anim,p.frame,p)[1];}
let trials=0;
for(const cls of Object.keys(CLASSES))for(const gender of ['male','female']){
  for(const [index,id] of CLASSES[cls].skills.entries()){
    const {p,g}=enter(cls,gender);target(g,p);
    const hp=p.hp,mana=p.mana;
    const calls=[];
    const use=g.useSkill.bind(g);
    g.useSkill=(source,definition,rank)=>{calls.push(definition.id);use(source,definition,rank);};
    assert.equal(p.useSkill(index),true);
    assert.deepEqual(calls,[id],'cast input must still execute immediately');
    assert.ok(p.mana<mana && p.hp<=hp);
    assert.equal(p.heroCast.id,id);
    const locked={...p.heroCast.face};
    assert.ok(Number.isFinite(locked.x+locked.y));
    assert.deepEqual(locked,{x:p.faceX,y:p.faceY},id+' facing after effect');
    const phases=new Set();
    let releasedAt=p.heroCast.released?0:null,frame=0;
    // Held movement deliberately faces away during the gesture.
    input.down.add('left');
    while(p.heroCast && frame<100){
      assert.deepEqual(p.heroCast.face,locked);
      phases.add(col(p));
      if(p.heroCast.released && releasedAt===null)releasedAt=frame;
      tick(p);frame++;
    }
    assert.equal(p.heroCast,null,id+' did not settle');
    assert.deepEqual([...phases],delayed[id]?[0,1,2,3,4]:[2,3,4],id);
    assert.equal(releasedAt,delayed[id]||0,id+' actual release tick');
    assert.equal(p.anim,'walk',id+' movement returns after release');
    if(delayed[id]){
      assert.ok(g.combatVfx.events.some(e=>e.move===id && e.stage===(id==='gong_langit'?1:2)));
    }
    trials++;
  }
}
// The Shaman's primary already charges before its live projectile leaves.
// Release pose and projectile creation must occur on the exact same tick.
{
  const {p,g}=enter('dukun','female');target(g,p);
  input.down.add('attack');
  let shotFrame=-1,releaseFrame=-1;const phases=new Set();
  for(let frame=1;frame<=28;frame++){
    tick(p);
    if(p.heroCast?.id==='panggil') {
      phases.add(col(p));
      if(p.heroCast.released && releaseFrame<0)releaseFrame=frame;
    }
    if(g.projectiles.length && shotFrame<0)shotFrame=frame;
  }
  assert.ok(shotFrame>=6 && shotFrame<=7);
  assert.equal(releaseFrame,shotFrame);
  assert.deepEqual([...phases],[0,1,2,3,4]);
}
// The ward protects immediately. If the player guards a hit late in its
// window, the deferred counter receives its own release pose and facing.
{
  const {p,g}=enter('pesilat','male');target(g,p);
  p.useSkill(2);
  for(let i=0;i<25;i++)tick(p);
  assert.ok(p.silatGuard>0);assert.equal(p.heroCast,null);
  assert.equal(p.hurt(50,16,14),false);
  assert.equal(p.heroCast,null);
  tick(p);assert.equal(p.heroCast.id,'cermin_batin');assert.equal(col(p),2);
  assert.ok(g.combatVfx.events.some(e=>e.move==='cermin_batin' && e.stage===2));
}
// Overlapping attacks keep their original execution times. The newest skill
// owns the acting pose. A distant delayed effect cannot steal it back.
{
  const {p,g}=enter('pesilat','female');target(g,p);
  p.useSkill(4);tick(p);
  p.useSkill(0);
  input.down.add('attack');
  for(let i=0;i<23;i++)tick(p);
  assert.equal(p.heroCast.id,'gema_telapak');
  assert.ok(g.combatVfx.events.some(e=>e.move==='gong_langit' && e.stage===1));
  assert.ok(g.combatVfx.events.some(e=>e.move==='strike'));
  assert.equal(p.useSkill(0),false);
  assert.equal(p.heroCast.id,'gema_telapak');
  assert.equal(heroStage('hurt',1,p)[0],'evade');
  p.dashT=9;assert.equal(heroStage('walk',1,p)[0],'evade');
  assert.equal(heroStage('dead',1,p),null);
  p.dashT=0;
  g.nextFloor();assert.equal(p.heroCast,null);
}
console.log(trials+' live skills across eight appearances, immediate/marked spell releases, projectile synchronization, simultaneous actions and floor reset passed.');
