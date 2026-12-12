import assert from 'node:assert/strict';
import {generateFloor,isFloorAt} from '../src/dungeon.js';
import {HAZARDS,PERIOD,RADIUS,WARNING,insideHazard,placeHazards} from '../src/hazards.js';
import {roomWorld,createPlayer,step,snapshot,restoreRoom,packRoom} from '../server/world.mjs';
import {fallenReport} from '../src/online/afterlife.js';
import {installDom} from './dom-stub.mjs';

const types=new Set();
for(let depth=1;depth<=32;depth++)for(let seed=0;seed<12;seed++){
  const f=generateFloor(depth,seed),sites=placeHazards(f);
  assert.deepEqual(sites,placeHazards(generateFloor(depth,seed)));
  if(f.kind==='lord')assert.equal(sites.length,0);
  for(const h of sites){
    types.add(h.type);
    assert.ok(f.rooms.some(r=>r.role==='normal' && h.x>=r.x+2 && h.x<r.x+r.w-2 &&
      h.y>=r.y+2 && h.y<r.y+r.h-2));
    for(const [dx,dy] of [[0,0],[2,0],[-2,0],[0,2],[0,-2]])
      assert.ok(isFloorAt(f,Math.floor(h.x)+dx,Math.floor(h.y)+dy));
    assert.ok(!insideHazard(h,{x:h.x+RADIUS+.001,y:h.y}));
  }
}
assert.equal(types.size,3);
const now=100000;
const r=roomWorld('vents',303);
const a=createPlayer(r,{name:'Ayu',cls:'dukun'},now);
const b=createPlayer(r,{name:'Bayu',cls:'satria'},now);
const h=r.hazards[0],strike=PERIOD-h.offset;
r.enemies=[];r.loot=[];
Object.assign(a,{x:h.x,y:h.y,warded:false});
Object.assign(b,{x:h.x+.8,y:h.y});
for(let i=1;i<strike;i++)step(r,now);
assert.ok(r.quiet);assert.equal(a.hp,a.maxHp);
step(r,now);
assert.ok(a.hp<a.maxHp);assert.equal(b.hp,b.maxHp);
const hp=a.hp;
for(let i=1;i<PERIOD;i++)step(r,now);
assert.equal(a.hp,hp);
a.dashUntil=r.tick+2;
step(r,now);assert.equal(a.hp,hp);
a.hp=1;
const restored=restoreRoom(JSON.parse(JSON.stringify(packRoom(r))));
for(let i=0;i<PERIOD;i++)step(restored,now);
const frame=snapshot(restored,now),victim=frame.players.find(p=>p.id===a.id);
assert.ok(victim.dead);assert.equal(fallenReport(frame,victim).cause,HAZARDS[h.type].name);

installDom();
const {app}=await import('../src/main.js');
const {makeCharacter}=await import('../src/classes.js');
app.character=makeCharacter('pemburu','Rimba');
app.goNow('game',{depth:1,seed:303});
const g=app.scene,p=g.player;
assert.deepEqual(g.hazards,r.hazards);
g.enemies=[];g.pickups=[];p.x=h.x;p.y=h.y;p.iframes=0;
const before=p.hp;
g.floorT=(strike-WARNING)/20;
for(let i=1;i<WARNING*3;i++)g.update(app.input);
assert.equal(p.hp,before);
g.update(app.input);
assert.ok(p.hp<before);assert.equal(g.lastDamageSource,HAZARDS[h.type].name);
const after=p.hp;
p.iframes=0;
for(let i=0;i<30;i++)g.update(app.input);
assert.equal(p.hp,after);
g.floorT=strike/20-1/60;p.iframes=10;
g.update(app.input);assert.equal(p.hp,after);
console.log('384 seeded floors, solo warning, damage, evasion, quiet room, ward, restore and hardcore death passed');
