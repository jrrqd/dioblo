import assert from 'node:assert/strict';
import {roomWorld,createPlayer,applyInput,step,packRoom,restoreRoom,GRACE_MS} from './world.mjs';
import {FLOOR} from '../src/dungeon.js';
const r=roomWorld('quiet-test',203),start=100000;
const a=createPlayer(r,{name:'Laras',cls:'satria'},start);
const b=createPlayer(r,{name:'Sari',cls:'pemburu'},start);
const enemy=r.enemies[0];
r.floor={w:32,h:16,tiles:new Uint8Array(512).fill(FLOOR),entrance:{x:3,y:6},stairs:{x:29,y:12}};
r.solid=()=>false;r.loot=[];r.enemies=[enemy];r.scenery=[];r.spring=null;
Object.assign(a,{x:3.5,y:6.5,mana:5});
Object.assign(b,{x:4.5,y:6.5});
Object.assign(enemy,{x:15.5,y:6.5});
const advance=t=>step(r,start+t*50);
advance(1);assert.ok(r.quiet);
for(let t=2;t<=80;t++)advance(t);
assert.equal(r.tick,80);assert.equal(a.mana,5);assert.ok(a.warded);
applyInput(a,{seq:1,dx:0,dy:0,aimX:1,aimY:0,attack:true},start+4050);
advance(81);assert.equal(a.warded,false);assert.equal(a.anim,'attack');
let expected=a.mana;
for(let t=82;t<=100;t++){advance(t);expected+=.85/20;}
assert.equal(a.mana,expected);assert.equal(a.anim,'idle');assert.ok(r.quiet);
const gold=a.sheet.gold;r.loot.push({id:'coin',kind:'gold',value:5,x:a.x,y:a.y});
advance(101);assert.equal(a.sheet.gold,gold+5);
advance(102);assert.ok(r.quiet);
applyInput(a,{seq:2,dx:1,dy:0,aimX:1,aimY:0,dash:true},start+5150);
advance(103);assert.ok(a.x>4.9);assert.equal(a.dashUntil,107);
for(let t=104;t<112;t++){
  applyInput(a,{seq:t,dx:1,dy:0,aimX:1,aimY:0},start+t*50);advance(t);
}
assert.equal(r.quiet,null);assert.ok(enemy.x<15.5);
a.lastSeen=start+5600-GRACE_MS-1;const old=a.hp;b.lastSeen=start+5600;
advance(112);assert.ok(a.away);assert.equal(a.hp,old);
assert.ok(r.quiet);assert.ok(!('quiet' in packRoom(r)));
const restored=restoreRoom(packRoom(r));
assert.ok(!restored.quiet);assert.equal(restored.tick,r.tick);
const finalTick=r.tick;b.lastSeen=start-GRACE_MS;
advance(113);assert.equal(r.tick,finalTick);
// The last hero in turn order kills a monster beside the first hero. The
// first hero must collect its new coin next tick while standing still.
const lastDrop=roomWorld('last-drop',9);
const collector=createPlayer(lastDrop,{name:'Bayu',cls:'satria'},start);
const shooter=createPlayer(lastDrop,{name:'Ratih',cls:'pemburu'},start);
const victim=lastDrop.enemies[0];
lastDrop.floor=r.floor;lastDrop.solid=r.solid;lastDrop.scenery=[];lastDrop.spring=null;
lastDrop.enemies=[victim];lastDrop.loot=[];
Object.assign(collector,{x:8.5,y:6.5,warded:false});
Object.assign(shooter,{x:5.5,y:6.5,warded:false});
Object.assign(victim,{x:8.7,y:6.5,hp:1});
const before=collector.sheet.gold;
applyInput(shooter,{seq:1,dx:0,dy:0,aimX:1,aimY:0,attack:true},start);
step(lastDrop,start+50);assert.ok(victim.dead);assert.equal(collector.sheet.gold,before);
step(lastDrop,start+100);assert.ok(collector.sheet.gold>before);
console.log('Quiet rooms preserve wards, exact regeneration, animation expiry, fresh loot, first input, enemy activation, disconnect grace and save/restart timing.');
