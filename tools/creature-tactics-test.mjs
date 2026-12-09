// Exercise actual Enemy.update -> Game.enemyAttack -> Player.hurt, including
// ability interruption, player-created decoys and grounded collision checks.
import assert from 'node:assert/strict';
import {installDom} from './dom-stub.mjs';
installDom();
const {app}=await import('../src/main.js');
const {Enemy}=await import('../src/entities/enemy.js');
const {makeCharacter}=await import('../src/classes.js');
const {MONSTERS}=await import('../src/data/monsters.js');
const {FLOOR,WALL,mulberry32}=await import('../src/dungeon.js');
const {TACTICS,clearLane}=await import('../src/creature-tactics.js');
const {SAVE_KEY}=await import('../src/config.js');
const ctx=document.createElement('canvas').getContext('2d');
Math.random=mulberry32(0x2087);
app.character=makeCharacter('pemburu','Uji');
app.goNow('game',{depth:1,seed:2});
const g=app.scene,p=g.player,dt=1/60;
const regulars=Object.keys(MONSTERS).filter(id=>!MONSTERS[id].boss);
assert.deepEqual(Object.keys(TACTICS).sort(),regulars.sort());
g.app.data.encounters=[...regulars];
g.app.persist();
const saved=localStorage.getItem(SAVE_KEY);
function arena(type,dist=1) {
  g.floor={w:32,h:32,tiles:new Uint8Array(1024).fill(FLOOR),stairs:{x:1,y:1}};
  g.floorT=0;
  g.pursuit=null;
  g.projectiles.length=g.decoys.length=g.pickups.length=0;
  g.combatVfx.reset();
  p.x=12.5+dist;p.y=12.5;p.hp=p.stats.maxHp;p.mana=p.stats.maxMana;
  p.dead=false;p.iframes=p.attackCd=p.dashT=0;
  const e=new Enemy(g,{type,x:12,y:12});
  g.enemies=[e];e.cd=0;
  return e;
}
function step(e,n=1) {
  for(let i=0;i<n;i++) {g.floorT+=dt;e.update(dt);}
}
function enter(type,dist=1) {
  const e=arena(type,dist);
  step(e,2);assert.equal(e.state,'wind',type);
  g.drawTelegraphs(ctx);
  return e;
}
function finish(e) {
  for(let i=0;i<160&&(e.state==='wind'||e.state==='charge');i++)step(e);
  assert.equal(e.state,'attack',e.type);
}
function safe() {assert.equal(p.hp,p.stats.maxHp);}
function hurt() {assert.ok(p.hp<p.stats.maxHp);}

// Every regular creature banks reaction time while off-screen. A rooted
// monster can finish a spell but cannot walk out of a snare.
for(const id of regulars) {
  const e=arena(id,10);
  e.cd=.53;
  step(e,360);assert.equal(e.cd,.53,id);
  p.x=13.2;step(e,13);
  assert.equal(e.state,'chase',id);
  e.rootT=2;e.cd=.94;
  const pos=[e.x,e.y,e.stride];
  step(e,35);assert.deepEqual([e.x,e.y,e.stride],pos,id);
  e.rootT=0;e.cd=0;step(e);
  assert.equal(e.state,'wind',id);
  assert.ok(e.wind>=.35,id+' insufficient warning');
  p.iframes=999;
  finish(e);
  for(let n=0;n<120;n++)for(const shot of g.projectiles)if(!shot.dead)shot.update(dt);
  safe();
}

// Existing melee identities and newly active traits.
let e=enter('tuyul',.9),start=e.x;finish(e);hurt();step(e,36);
assert.ok(e.x<start,'Tuyul must peel away after contact');
e=enter('jenglot',.8);e.hp-=8;const old=e.hp;finish(e);hurt();assert.ok(e.hp>old);
e=enter('jenglot',.8);e.hp-=8;p.iframes=99;finish(e);safe();assert.equal(e.hp,e.maxHp-8);
e=arena('pocong',5);e.cd=99;step(e);let min=1,max=0;
for(let t=0;t<80;t++){const x=e.x;step(e);min=Math.min(min,e.x-x);max=Math.max(max,e.x-x);}
assert.ok(max>min*4&&min>0,'hop needs a visible pause and a push');
e=enter('genderuwo',4.5);assert.equal(e.cast.kind,'stone');
p.y+=2;finish(e);safe();assert.ok(g.combatVfx.events.some(v=>v.kind==='wake'));
step(e,18);e.cd=0;step(e);assert.equal(e.state,'chase','no consecutive ranged throws');
e=enter('genderuwo',1.4);assert.equal(e.cast,null);finish(e);hurt();
e=enter('sintren',2);assert.equal(e.cast.marks.length,2);
const shadow=e.cast.marks[1];p.x=shadow.x;p.y=shadow.y;finish(e);hurt();
e=enter('wewe_gombel',1.26);const d=p.x-e.x;finish(e);hurt();
assert.ok(p.x-e.x<d && p.x-e.x>=.6);
e=enter('wewe_gombel',1.26);p.iframes=30;const before=p.x;finish(e);safe();assert.equal(p.x,before);
e=enter('keong_emas',3.4);assert.equal(e.cast.kind,'roll');
p.y+=1.4;finish(e);safe();assert.ok(e.x>15.5);
e=enter('keong_emas',3.4);e.rootT=2;finish(e);safe();assert.equal(e.x,12.5);
e=enter('hantu_jeruk_purut',3.4);finish(e);
const [first,second]=g.projectiles;
for(let i=0;i<6;i++){first.update(dt);second.update(dt);}
assert.ok(first.x>e.x);assert.equal(second.x,e.x);
for(let i=0;i<9;i++)second.update(dt);
assert.ok(second.x>e.x);

// Adjacent wall corners and line crossings between ordinary ray samples.
e=arena('mamat',1);g.floor.tiles[12*32+13]=g.floor.tiles[13*32+12]=WALL;
assert.equal(clearLane(g.floor,12.5,12.5,13.5,13.5),false);
assert.equal(clearLane(g.floor,13.5,13.5,12.5,12.5),false);
assert.equal(clearLane(g.floor,12.5,12.5,12.5,12.5),true);
assert.equal(clearLane(g.floor,12.5,12.5,NaN,12.5),false);
assert.equal(clearLane(g.floor,12.5,12.5,33,12.5),false);
for(const type of ['mamat','genderuwo','pocong']) {
  e=enter(type,type==='pocong'?1:3);
  e.damage(1,{knockback:.4,kx:-1,ky:0});
  assert.equal(e.state,'chase');assert.equal(e.cast,null);
  step(e,12);assert.equal(g.projectiles.length,0);safe();
  p.x=30;step(e);assert.equal(e.state,'idle');assert.ok(e.cd>=.25);
  p.x=13;step(e,5);assert.equal(e.state,'chase');
}
e=enter('susuk',1);
g.floor.tiles[12*32+13]=WALL;p.y=13.5;finish(e);safe();
e=arena('mamat',3);g.floor.tiles[12*32+14]=WALL;
step(e,6);assert.equal(e.state,'idle','undetected behind a wall');
p.attackCd=.25;
step(e);assert.equal(e.state,'chase','sound wakes a nearby caster');
e=arena('leak',9);
step(e);assert.equal(e.state,'idle');
e.damage(2);step(e);assert.equal(e.state,'chase','a ranged hit alerts its victim');

// Use the actual hunter skill, rather than inserting an artificial decoy.
// It draws both marked bursts and projectiles but cannot redirect a locked cast.
for(const id of ['banaspati','mamat']) {
  e=arena(id,1);
  p.x=e.x+1.1;p.y=e.y+.75;
  p.char.skills.lompat_pohon=1;p.skillCds.lompat_pohon=0;
  step(e);
  assert.ok(p.useSkill(1));
  const lure=g.decoys[0];
  assert.ok(lure && lure.t>0);
  // Move sideways, making the shooter distinguish lure and hero directions.
  p.y+=1.8;
  step(e);
  assert.equal(e.state,'wind');
  if(id==='banaspati') {
    assert.equal(e.cast.marks[0].x,lure.x);
    assert.equal(e.cast.marks[0].y,lure.y);
  } else {
    assert.ok(Math.abs(e.aimX*(lure.y-e.y)-e.aimY*(lure.x-e.x))<1e-6);
  }
  g.decoys.length=0;
  finish(e);
  for(let t=0;t<100;t++)for(const shot of g.projectiles)if(!shot.dead)shot.update(dt);
  safe();
}
assert.equal(localStorage.getItem(SAVE_KEY),saved,'tactics wrote to the player save');
console.log('20 ordinary profiles: reactions, cover, flanking, movement, draining, grabs, volleys, interrupts and live decoy targeting passed.');
