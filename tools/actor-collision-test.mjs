// Exercise collision using the same actors, skill entry and movement as the game.
import assert from 'node:assert/strict';
import {installDom} from './dom-stub.mjs';
installDom();
const {app}=await import('../src/main.js');
const {makeCharacter}=await import('../src/classes.js');
const {Enemy}=await import('../src/entities/enemy.js');
const {FLOOR,WALL}=await import('../src/dungeon.js');
const {blockedAt,moveWithSlide}=await import('../src/collision.js');
const {advanceCharge}=await import('../src/encounter.js');
const {SKILLS}=await import('../src/skills.js');
app.character=makeCharacter('satria','Uji');
app.goNow('game',{depth:1,seed:132});
const g=app.scene,p=g.player;
const close=(actual,want)=>assert.ok(Math.abs(actual-want)<1e-5,`${actual} expected ${want}`);
function arena(props=[],torches=[]){
  g.floor={w:18,h:12,tiles:new Uint8Array(216).fill(FLOOR),props,torches};
  g.enemies=[];g.pickups=[];g.allies=[];p.x=3.5;p.y=5.5;p.hp=p.stats.maxHp;p.iframes=0;
}
function spawn(x,type='pocong'){
  const e=new Enemy(g,{x:x-.5,y:5,type});
  g.enemies.push(e);return e;
}
for(const [kind,radius] of Object.entries({pillar:.32,chest:.30,urn:.23,banner:.13,rubble:.19})){
  arena([{x:6,y:5,kind}]);
  g.moveEntity(p,9,0);
  close(p.x,6.5-radius-p.radius);
}
arena([{x:5,y:5,kind:'bones'}],[{x:7,y:5}]);
g.pickups.push({x:4.5,y:5.5,kind:'gold'});
g.moveEntity(p,10,0);
close(p.x,7.5-.15-p.radius);

arena();
const boss=spawn(5,'buto_ijo');
p.dashT=10;p.dashX=1;p.dashY=0;
for(let i=0;i<8;i++)p.update(app.input,1/60);
close(p.x,boss.x-boss.radius-p.radius);
g.moveEntity(boss,-6,0);close(boss.x,5);
boss.dead=true;
g.moveEntity(p,3,0);assert.ok(p.x>5);

arena();
const victim=spawn(5),blocker=spawn(7);
victim.damage(1,{kx:1,ky:0,knockback:12});
close(victim.x,blocker.x-blocker.radius-victim.radius);
g.floor.tiles[5*g.floor.w+8]=WALL;
blocker.damage(1,{kx:1,ky:0,knockback:12});
close(blocker.x,8-blocker.radius);

arena();
const charger=spawn(5,'babi_ngepet');
const guard=spawn(7);
p.x=10;
charger.cast={x:5,y:5.5,dx:1,dy:0,at:0,length:8,width:.75,speed:40};
charger.state='charge';
advanceCharge(charger,.2);
close(charger.x,guard.x-charger.radius-guard.radius);
assert.equal(charger.state,'attack');
assert.equal(p.hp,p.stats.maxHp);

arena();const target=spawn(5);target.hp=target.maxHp=1000;
g.floor.tiles[5*g.floor.w+6]=WALL;
const hits=[];
const damage=g.damageEnemy.bind(g);
g.damageEnemy=(enemy,...args)=>{hits.push(enemy);return damage(enemy,...args);};
g.useSkill(p,SKILLS.lunging_kaki,1);
assert.deepEqual(hits,[target]);close(target.x,6-target.radius);
assert.ok(p.x<=target.x-target.radius-p.radius+1e-5);
g.damageEnemy=damage;

arena();
g.useSkill(p,SKILLS.kawanan_kera,1);
assert.equal(g.allies.length,2);
const macaque=g.allies[0];p.x=macaque.x-2;p.y=macaque.y;
g.moveEntity(p,4,0);
close(p.x,macaque.x-macaque.radius-p.radius);

arena();const overlap=spawn(3.5);
g.settleEntity(overlap);
assert.ok(Math.hypot(p.x-overlap.x,p.y-overlap.y)>=p.radius+overlap.radius);
const wall=(x,y)=>x===4&&y===4;
const walker={x:2.5,y:4.2};
moveWithSlide(wall,walker,3,-.1,.3);
assert.equal(blockedAt(wall,walker.x,walker.y,.3),false);
close(walker.x,3.7);close(walker.y,4.1);
console.log('Passed swept dungeon collision for walking, dash, charges, knockback, five props, torches, pickups, overlap recovery, guardian contact and one-hit lunges.');
