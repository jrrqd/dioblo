import assert from 'node:assert/strict';
import {roomWorld,createPlayer,step,applyInput,restoreRoom,packRoom,installFloor} from '../server/world.mjs';
import {wireSnapshot,sparseFrame,quietFrame} from '../server/wire.mjs';
import {mergeOnlineFrame} from '../src/online/client.js';
import {FLOOR,WALL,generateFloor} from '../src/dungeon.js';
import {firstWallFraction} from '../src/collision.js';
import {prepareScenery,fracture,sceneryHit} from '../src/fractures.js';
import {Projectile} from '../src/entities/projectile.js';
import {installDom} from './dom-stub.mjs';

for(let n=0;n<300;n++){
  const f=generateFloor(1+n%30,n);
  prepareScenery(f);
  if(f.kind==='lord')assert.equal(f.breakables.size,0);
  for(const [id,part] of f.breakables){
    assert.ok(!f.torches.some(t=>t.y*f.w+t.x===id));
    if(part.kind!=='wall'){assert.notEqual(part.kind,'chest');continue;}
    assert.equal(f.tiles[id],WALL);
    const sides=[id+1,id-1,id+f.w,id-f.w].map(k=>f.tiles[k]);
    assert.ok(!sides.includes(0) && sides.filter(k=>k===FLOOR).length>=2);
  }
}
const now=5000;
for(const cls of ['pemburu','dukun','pesilat','satria']){
  const r=roomWorld('qa',303),p=createPlayer(r,{name:'Ayu',cls},now);
  r.enemies=[];r.loot=[];
  for(const id of [582,832]){
    const part=r.floor.breakables.get(id);
    const x=part.x-1,y=part.y;
    Object.assign(p,{x,y,cd:0});
    const before=wireSnapshot(r,now,p);
    applyInput(p,{seq:r.tick+1,dx:0,dy:0,aimX:1,aimY:0,attack:true},now);
    step(r,now);
    const after=sparseFrame(wireSnapshot(r,now,p,{sinceDepth:r.depth,sinceTick:before.tick,sinceCursor:before.cursor}));
    assert.ok(after.delta && !quietFrame(after));
    assert.deepEqual(mergeOnlineFrame(before,after).broken,r.broken);
    assert.ok(r.broken.includes(id),cls+' '+id);
    assert.ok(!r.scenery.some(b=>b.x===part.x && b.y===part.y));
    assert.equal(firstWallFraction(r.floor,x,y,part.x,part.y),Infinity);
    assert.equal(fracture(r.floor,id),undefined);
  }
  const saved=restoreRoom(JSON.parse(JSON.stringify(packRoom(r))));
  assert.deepEqual(saved.broken,r.broken);
  assert.equal(saved.floor.tiles[582],FLOOR);
  assert.ok(!saved.floor.breakables.has(832));
  installFloor(saved,true);
  assert.deepEqual(saved.broken,[]);
  assert.equal(saved.floor.tiles[582],WALL);
}

// An intervening urn absorbs a hunter skill. Breaking cover must not also
// hurt a target behind it on this release.
{
  const r=roomWorld('cover',303),p=createPlayer(r,{name:'Ayu',cls:'pemburu'},now);
  const e=r.enemies[0],hp=e.hp;
  r.enemies=[e];r.loot=[];
  Object.assign(p,{x:32.5,y:21.5});
  Object.assign(e,{x:35.5,y:21.5});
  applyInput(p,{seq:1,dx:0,dy:0,aimX:1,aimY:0,skill:0},now);
  step(r,now);
  assert.deepEqual(r.broken,[832]);assert.equal(e.hp,hp);
}
installDom();
const {app}=await import('../src/main.js');
const {makeCharacter}=await import('../src/classes.js');
app.character=makeCharacter('pemburu','Rimba');
app.goNow('game',{depth:1,seed:303});
const g=app.scene,f=g.floor;
g.enemies=[];g.pickups=[];
const sounds=[];
g.audio.play=(name,options)=>sounds.push([name,options]);
for(const id of [582,832,755,623]){
  const part=f.breakables.get(id),x=part.x-2,y=part.y;
  Object.assign(g.player,{x,y});
  assert.ok(!g.canStand(part.x,y,g.player));
  const shot=new Projectile(g,{x,y,dx:1,dy:0,speed:3});
  shot.update(1);
  assert.ok(shot.dead && g.canStand(part.x,y,g.player));
  assert.ok(!sceneryHit(f,x,y,2,0,Infinity));
  assert.equal(g.fractures.at(-1).kind,part.kind);
}
assert.deepEqual(sounds.filter(([key])=>key==='break').map(([,o])=>o.type),['stone','ceramic','stone','wood']);
const shield=f.breakables.get(725);
Object.assign(g.player,{x:shield.x-1,y:shield.y});
const hp=g.player.hp;
const hostile=new Projectile(g,{x:shield.x+2,y:shield.y,dx:-1,dy:0,speed:4,owner:'enemy'});
hostile.update(1);
assert.ok(hostile.dead && !f.breakables.has(725));assert.equal(g.player.hp,hp);
const h=g.hazards[0];
Object.assign(g.player,{x:h.x,y:h.y});
g.floorT=(79-h.offset)/20;
for(let i=0;i<150;i++)g.update(app.input);
assert.deepEqual(sounds.map(([k])=>k).filter(k=>k.startsWith('vent')),['ventWarning','ventImpact']);
console.log('300 floors, four classes, projectile and melee contact, collision updates, audio timing, sparse sync, room restore and floor reset passed.');
