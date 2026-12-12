// Forecast geometry and clock against actual projectile and realm simulation.
import assert from 'node:assert/strict';
import {installDom} from './dom-stub.mjs';
import {roomWorld,createPlayer,step,HZ} from '../server/world.mjs';
import {FLOOR,WALL} from '../src/dungeon.js';
import {MONSTERS} from '../src/data/monsters.js';
import {warningRay} from '../src/creature-warning.js';
import {advanceMonsterWarning} from '../src/online/monster-warnings.js';
import {showMark} from '../src/floor-marks.js';

installDom();
const {app}=await import('../src/main.js');
const {makeCharacter}=await import('../src/classes.js');
const {Enemy}=await import('../src/entities/enemy.js');
const {OnlineGame}=await import('../src/online/game.js');
app.character=makeCharacter('satria','Arena');
app.goNow('game',{depth:1,seed:7});
const game=app.scene,hero=game.player,dt=1/60;
const ctx=document.createElement('canvas').getContext('2d');
const floor=game.floor={w:32,h:32,tiles:new Uint8Array(1024).fill(FLOOR),stairs:{x:1,y:1}};
const centre=12.5;
function monster(type){
  const enemy=new Enemy(game,{x:12,y:12,type});
  enemy.cd=0;game.enemies=[enemy];game.projectiles.length=0;
  return enemy;
}
function prepare(type,range){
  const enemy=monster(type);
  hero.x=centre+range;hero.y=centre;hero.hp=hero.stats.maxHp;hero.iframes=0;
  enemy.update(dt);enemy.update(dt);
  assert.equal(enemy.state,'wind');
  game.drawTelegraphs(ctx);
  return enemy;
}
for(const [type,count,kind] of [['mamat',1,'poison'],['leak',3,'fire'],['hantu_jeruk_purut',2,'spirit']]){
  for(const side of [-.01,.01]){
    const e=prepare(type,4),c=e.cast;
    assert.equal(c.rays.length,count);
    hero.y+=3;
    while(e.state==='wind')e.update(dt);
    assert.equal(game.projectiles.length,count);
    for(let i=0;i<count;i++){
      const ray=c.rays[i],shot=game.projectiles[i];
      assert.equal(shot.kind,kind);
      assert.equal(shot.dx,ray.dx);
      assert.equal(shot.dy,ray.dy);
      assert.equal(shot.life*shot.speed,ray.reach);
      // Test a point on either side of each advertised lane, including
      // the delayed twin, with the actual swept collision resolver.
      hero.x=c.x+ray.dx*3-ray.dy*(ray.width+side);
      hero.y=c.y+ray.dy*3+ray.dx*(ray.width+side);
      hero.hp=hero.stats.maxHp;hero.iframes=0;
      for(let t=0;t<180 && !shot.dead;t++)shot.update(dt);
      assert.equal(hero.hp<hero.stats.maxHp,side<0,type);
    }
  }
}
floor.tiles[12*32+13]=WALL;
assert.ok(Math.abs(warningRay(floor,centre,centre,Math.PI/4,7).reach-Math.SQRT1_2)<1e-8);
floor.tiles.fill(FLOOR);
floor.tiles[12*32+18]=WALL;
const shooter=prepare('mamat',3);
assert.equal(shooter.cast.rays[0].reach,5.5);
floor.tiles.fill(FLOOR);
for(const id of ['babi_ngepet','orang_bati','keong_emas']){
  const e=prepare(id,2);
  assert.ok(e.cast.width>=e.radius+hero.radius);
  hero.y+=3;
  while(e.state==='wind')e.update(dt);
  e.update(dt);
  assert.equal(e.state,'charge');
  assert.ok(showMark(e));
  const arcs=[],probe=Object.create(ctx);
  probe.arc=(x,y,r)=>arcs.push([x,y,r]);
  game.drawTelegraphs(probe);
  assert.deepEqual(arcs,[[0,0,e.cast.width],[e.cast.length-e.cast.at,0,e.cast.width]]);
  e.cast.hit=true;
  assert.ok(!showMark(e),'spent charge should no longer advertise danger');
}

// Feed real windup events into the client, including the delayed case.
// Enemy IDs and actor rows here match roomWorld and the wire snapshot.
const room=roomWorld('arena',1),now=Date.now();
const p=createPlayer(room,{name:'Arena',cls:'satria',gender:'male'},now);
room.floor=floor;room.loot=[];room.scenery=[];room.spring=null;
const source=room.enemies[0];
room.enemies=[source];
Object.assign(game,{own:p,session:{id:p.id},mobs:new Map(),peers:new Map()});
function begin(type){
  const enemy=monster(type);
  Object.assign(source,{type,x:centre,y:centre,dead:false,wind:0,cd:0});
  Object.assign(p,{x:centre+.86,y:centre,hp:1000,dead:false,warded:false});
  step(room,now);
  const event=room.events.at(-1);
  assert.equal(event.kind,'windup');
  enemy.anim=source.anim;
  game.mobs.set(source.id,enemy);
  game.lastTick=room.tick;
  OnlineGame.prototype.effect.call(game,{...event,target:'someone-else'});
  assert.equal(enemy.cast,null,'other players see only a source cue');
  OnlineGame.prototype.effect.call(game,event);
  assert.ok(showMark(enemy));
  assert.equal(enemy.cast.endTick,source.wind,type);
  assert.equal(enemy.cast.windup,(source.wind-room.tick)/HZ);
  assert.ok(enemy.cast.exposed);
  game.drawTelegraphs(ctx);
  return {enemy,event};
}
for(const type of Object.keys(MONSTERS)){
  for(const side of [-.01,.01]){
    const {enemy,event}=begin(type);
    const deadline=source.wind;
    p.x=source.x+enemy.cast.radius+side;
    while(room.tick<deadline){
      step(room,now);
      game.lastTick=room.tick;
      advanceMonsterWarning(game,enemy,0);
      if(room.tick<deadline){
        assert.equal(p.hp,1000,'no damage before release');
        assert.equal(enemy.cast.exposed,side<0);
        assert.equal(enemy.wind,(deadline-room.tick)/HZ);
        game.drawTelegraphs(ctx);
      }
    }
    assert.equal(p.hp<1000,side<0,type+' realm reaches exactly to rim');
    assert.ok(!showMark(enemy));
    OnlineGame.prototype.effect.call(game,event);
    assert.equal(enemy.cast,null,'an expired event cannot replay its windup');
  }
}
{
  const {enemy,event}=begin('mamat');
  p.x=centre+3;floor.tiles[12*32+14]=WALL;
  game.lastTick+=4;
  advanceMonsterWarning(game,enemy,dt);
  assert.equal(enemy.cast.exposed,false,'cover breaks the target tether');
  assert.equal(enemy.wind,(source.wind-game.lastTick)/HZ);
  enemy.dead=true;
  advanceMonsterWarning(game,enemy,dt);
  assert.equal(enemy.cast,null);
  enemy.dead=false;
  OnlineGame.prototype.effect.call(game,event);
  assert.equal(enemy.wind,(source.wind-game.lastTick)/HZ,'late windup accounts for latency');
  game.drawTelegraphs(ctx);
  for(let i=0;i<90&&enemy.cast;i++)advanceMonsterWarning(game,enemy,dt);
  assert.equal(enemy.cast,null,'a frozen stream cannot leave a permanent threat');
}
console.log('Shot lanes, charge contact, wall clipping and all 26 realm attack clocks, reach, cover, expiry and targeting passed.');
