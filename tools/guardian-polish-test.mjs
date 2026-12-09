import assert from 'node:assert/strict';
import {installDom} from './dom-stub.mjs';
import {flameResponse} from '../src/fire.js';
import {drawFarewell} from '../src/guardian-farewell.js';
import {rewardIcon} from '../src/reward-art.js';
import {BOSS_MOVES} from '../src/boss-moves.js';
installDom();
const {app}=await import('../src/main.js');
const {makeCharacter}=await import('../src/classes.js');
const ctx=document.createElement('canvas').getContext('2d');
const out={};
for(const [id,moves] of Object.entries(BOSS_MOVES)){
  const g={floorT:1,player:{x:0,y:0}};
  for(const move of moves){
    const e={state:'wind',wind:.01,cast:{...move,boss:true,x:0,y:0}};
    const a=flameResponse(g,e,3,-3,false,out).lean;
    assert.ok(a<0);
    assert.equal(flameResponse(g,e,-3,3,false,out).lean,-a);
    e.state='attack';e.animT=18;
    flameResponse(g,e,3,-3,false,out);
    assert.ok(out.power>1 && out.lean>0);
    assert.deepEqual(flameResponse(g,e,3,-3,true,out),{power:1,lean:0});
    e.cast.cancelled=true;
    assert.deepEqual(flameResponse(g,e,3,-3,false,out),{power:1,lean:0});
  }
}
const icons=new Set();
for(const depth of [5,10,15,20,30,40]){
  app.character=makeCharacter('satria','Test');
  app.goNow('game',{depth,seed:331});
  const g=app.scene,e=g.enemies.find(e=>e.isBoss);
  g.player.x=e.x-2.4;g.player.y=e.y+2.4;
  e.damage(1e6);
  const drops=g.pickups.filter(p=>p.fresh);
  assert.equal(drops.length,3);
  assert.ok(drops.every(p=>g.canStand(p.x,p.y)));
  assert.equal(new Set(drops.map(p=>p.x-p.y)).size,3);
  const icon=rewardIcon(g.char.inv[0]);assert.equal(icon.file,'relics');icons.add(icon.index);
  const total=g.char.gold,coin=drops.find(p=>p.kind==='gold');
  g.collect(coin);g.collect({...coin,value:7});
  assert.equal(g.goldGain.value,coin.value+7);
  assert.equal(g.char.gold,total+coin.value+7);
  for(const t of [0,.27,.53,.92,1.2]){
    g.floorT=t;drawFarewell(ctx,g);
    if(t===.53)g.draw(ctx);
  }
  g.nextFloor();assert.equal(g.bossCue,null);assert.equal(g.goldGain,null);
}
assert.equal(icons.size,6);
console.log('24 reactive fire envelopes, six campaign victories, walkable drops, gold totals, relic icons and floor resets passed.');
