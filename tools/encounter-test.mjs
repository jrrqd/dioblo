// Exercise the live Enemy.update -> Game.enemyAttack path in a controlled arena.
import assert from 'node:assert/strict';
import { installDom } from './dom-stub.mjs';
installDom();
const {app}=await import('../src/main.js');
const {makeCharacter}=await import('../src/classes.js');
const {Enemy}=await import('../src/entities/enemy.js');
const {FLOOR,WALL}=await import('../src/dungeon.js');

app.character=makeCharacter('satria','Uji');
app.goNow('game',{depth:1,seed:100});
const g=app.scene,p=g.player,dt=1/60;
const ctx=document.createElement('canvas').getContext('2d');
app.data.encounters=[];
let saves=0;
app.persist=()=>saves++;
g.floor={w:20,h:20,tiles:new Uint8Array(400).fill(FLOOR)};
const arena=(type,distance=2,turn=0,rage=false)=>{
  g.floor.tiles.fill(FLOOR);
  g.projectiles.length=0;
  g.combatVfx.reset();
  p.x=7.5+distance;p.y=7.5;p.hp=p.stats.maxHp;p.mana=p.stats.maxMana;p.iframes=0;
  const e=new Enemy(g,{type,x:7,y:7});
  e.cd=0;e.castCount=turn;
  if(rage)e.hp=Math.floor(e.maxHp*.45);
  g.enemies=[e];
  e.update(dt);e.update(dt);
  assert.equal(e.state,'wind',type);
  assert.ok(e.cast,type);
  g.drawTelegraphs(ctx);
  return e;
};
function finish(e) {
  for(let i=0;i<150 && (e.state==='wind'||e.state==='charge');i++)e.update(dt);
  assert.equal(e.state,'attack',e.type);
}
const hit=()=>assert.ok(p.hp<p.stats.maxHp);
const safe=()=>assert.equal(p.hp,p.stats.maxHp);

for(const type of ['babi_ngepet','orang_bati','cindaku','kuntilanak','banaspati','ahool','kuyang','palasik','buto_ijo','rangda']) {
  const e=arena(type);
  if(type==='kuyang')e.hp-=20;
  const startHp=e.hp;
  finish(e);hit();
  if(type==='kuyang')assert.ok(e.hp>startHp);
  if(type==='palasik')assert.ok(p.mana<p.stats.maxMana);
  if(type==='banaspati')assert.ok(g.combatVfx.events.some(v=>v.kind==='cone'));
  if(type==='kuntilanak')assert.ok(e.x>9.5);
  const next=arena(type);
  p.y+=6;
  finish(next);safe();
}
for(const [type,count] of [['hantu_jeruk_purut',2],['leak',3],['rangda',5]]) {
  const e=arena(type,3,1);p.y+=4;finish(e);
  assert.equal(g.projectiles.length,count);
  assert.ok(g.projectiles.every(shot=>shot.owner==='enemy'&&shot.sourceName===e.def.name));
  assert.ok(Math.abs(g.projectiles.reduce((sum,shot)=>sum+shot.dy,0))<.001,'committed fan is symmetric');
  for(let i=0;i<60;i++)for(const shot of g.projectiles)if(!shot.dead)shot.update(dt);
  safe();
}
assert.equal(saves,12);assert.equal(new Set(app.data.encounters).size,12);
finish(arena('ahool',.7));safe();
let e=arena('rangda',3,0,true);assert.equal(e.cast.marks.length,5);finish(e);hit();
e=arena('rangda',3,1,true);finish(e);assert.equal(g.projectiles.length,7);assert.ok(e.cd<e.def.attack.cd);
e=arena('buto_ijo',2,0,true);assert.equal(e.cast.kind,'stomp');assert.ok(e.cast.radius>3);
e=arena('buto_ijo',4,1,true);assert.equal(e.cast.kind,'trample');finish(e);hit();
e=arena('palasik');p.iframes=3;finish(e);safe();assert.equal(p.mana,p.stats.maxMana);
e=arena('banaspati');e.damage(1,{knockback:.3,kx:1,ky:0});assert.equal(e.cast,null);safe();
e=arena('babi_ngepet');g.floor.tiles[7*20+10]=WALL;e.state='chase';e.cd=0;e.update(dt);
finish(e);assert.ok(e.x<10,'charge stops before a wall');
e=arena('banaspati');g.floor.tiles[7*20+8]=WALL;finish(e);safe();
e=arena('cindaku');e.rootT=2;finish(e);safe();assert.equal(e.x,7.5);
console.log('Twelve encounters passed: aggro persistence, dodge windows, phase changes, swept charges, walls, roots, knockback, drain and locked aim.');
