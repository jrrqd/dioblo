// Run live Projectile.update against a walkable room, walls and moving casts.
// Worlds use deliberately long frames so contacts cannot pass by coincidence.
import assert from 'node:assert/strict';
import { Projectile } from '../src/entities/projectile.js';
import { EchoShot } from '../src/creature-attacks.js';
import { firstWallFraction } from '../src/collision.js';
import { FLOOR, WALL } from '../src/dungeon.js';
import { missile } from '../src/dungeon-effects.js';

function room() {
  const floor={w:16,h:12,tiles:new Uint8Array(16*12).fill(FLOOR)};
  const hits=[],sparks=[];
  const g={floor,enemies:[],player:{x:14,y:10},
    sx:x=>x,sy:y=>y,fx:{sparks:(x,y)=>sparks.push([x,y])},
    playerHitEnemy(e){hits.push(e.id);},enemyHitPlayer(){hits.push('hero');},
    nearestEnemy(x,y){return g.enemies.find(e=>!e.dead)||null;},
  };
  return {g,hits,sparks,add(id,x,y){g.enemies.push({id,x,y});},wall(x,y){floor.tiles[y*floor.w+x]=WALL;}};
}
const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-8,a+' ≠ '+b);
const opts={x:2.5,y:4.5,dx:1,dy:0,speed:20,radius:.12,life:3,owner:'player'};
const shot=(g,changes)=>new Projectile(g,{...opts,...changes});

// A terminal partial frame is still playable distance. Include starting
// overlaps, grazing shots and a clean miss just outside the radius.
for(const [offset,hit] of [[0,true],[.56,true],[.57,true],[.58,false]]){
  const a=room();
  a.add('target',4.5,4.5+offset);
  const s=shot(a.g,{life:.11});s.update(1);
  assert.equal(s.dead,true);assert.equal(a.hits.length,Number(hit));near(s.t,.11);
}
{
  const a=room(),s=shot(a.g);a.add('spawn overlap',2.5,4.5);
  s.update(.01);s.update(.1);
  assert.deepEqual(a.hits,['spawn overlap']);near(s.x,2.5);
}
for(const dt of [1,1/15,1/60,1/120]){
  const a=room();a.add('far',8.5,4.5);a.add('near',4.5,4.5);a.add('middle',6.5,4.5);
  const s=shot(a.g,{pierceCount:1});
  for(let t=0;t<1&&!s.dead;t+=dt)s.update(dt);
  assert.deepEqual(a.hits,['near','middle']);near(s.x,6.5-.57);
}
{
  const a=room();a.wall(6,4);a.add('behind',7.3,4.5);a.add('in front',4.2,4.5);
  const s=shot(a.g,{pierce:true});s.update(.6);
  assert.deepEqual(a.hits,['in front']);assert.deepEqual(a.sparks,[[6,4.5]]);
  near(firstWallFraction(a.g.floor,8.5,4.5,3.5,4.5),.3);
}
{
  const a=room();a.wall(3,4);
  const s=shot(a.g,{dx:Math.SQRT1_2,dy:Math.SQRT1_2});
  a.g.player.x=5.5;a.g.player.y=7.5;s.owner='enemy';s.update(.4);
  near(s.x,3);near(s.y,5);assert.deepEqual(a.hits,[]);
}
{
  // The circle around a body behind a wall can reach into the near tile.
  const a=room();a.wall(5,4);a.g.player.x=5.22;a.g.player.y=4.5;
  const s=shot(a.g,{owner:'enemy'});s.update(.5);
  assert.deepEqual(a.hits,[]);near(s.x,5);assert.equal(s.dead,true);
}
{
  const a=room();a.g.player.x=4.5;a.g.player.y=4.5;
  const s=shot(a.g,{owner:'enemy',life:.11});s.update(.4);
  assert.deepEqual(a.hits,['hero']);near(s.x,4.5-.47);
}
{
  const a=room();a.wall(7,4);
  a.add('occluded',7.7,4.5);a.add('ricochet',6.3,7.7);a.add('first',6.4,4.5);
  const s=shot(a.g,{bounces:1});s.update(.65);
  assert.deepEqual(a.hits,['first','ricochet']);
  assert.equal(s.bounces,0);assert.equal(s.hitSet.size,2);assert.equal(s.dead,true);
}
{
  const a=room(),s=new EchoShot(a.g,{...opts,owner:'enemy'});
  s.update(.1);near(s.x,2.5);s.update(.1);near(s.x,2.7);
}
// Project the real runtime forms through both detail budgets. Lower settings
// retain the dart head and the distinction between fire and spirit.
for(const low of [false,true]){
  const samples=[];
  for(const changes of [{kind:'poison'},{kind:'spirit',owner:'enemy'},{kind:'fire',owner:'enemy'}]){
    const {g}=room(),s=shot(g,changes);
    for(let i=0;i<5;i++)s.update(1/60);
    const data=[];
    missile({tri(a,b,c,color,glow){for(const v of [...a,...b,...c,color,glow])assert.ok(Number.isFinite(v));data.push([a,b,c,color]);}},s,low);
    assert.ok(data.length>=5 && data.length<=10);samples.push(JSON.stringify(data));
  }
  assert.equal(new Set(samples).size,3);
}
console.log('Projectile paths passed: near-to-far hits at four tick rates, grazing, final-frame travel, cover, ricochets, delayed volleys, and three rendered projectile forms.');
