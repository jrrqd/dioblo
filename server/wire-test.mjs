// Reconstruct an authoritative room from partial rows exactly as an
// intermittently connected client does. Compare with a fresh full wire frame.
import assert from 'node:assert/strict';
import {wireSnapshot} from './wire.mjs';
import {roomWorld,createPlayer,step,applyInput} from './world.mjs';

const now=1000000,r=roomWorld('sync',541);
const p=createPlayer(r,{name:'Rimba',cls:'pemburu'},now);
const rows=['players','enemies','loot'];
const ack=f=>({sinceCursor:f.cursor,sinceTick:f.tick,sinceDepth:f.depth,sinceEvent:r.serial});
const groups=f=>Object.fromEntries(rows.map(k=>[k,new Map(f[k].map(v=>[v.id,v]))]));
const previous=wireSnapshot(r,now,p);
const client=groups(previous);let received=previous;
const slow=previous;
for(let i=1;i<=40;i++){
  p.lastSeen=now+i*50;
  applyInput(p,{seq:i,dx:.7,dy:.1,aimX:1,aimY:0,attack:i%10===0},p.lastSeen);
  step(r,p.lastSeen);
  if(i===1){
    const added=createPlayer(r,{name:'Ratih',cls:'satria'},p.lastSeen);
    added.sheet.potions.obat=1;
  }
  if(i===2){
    r.players[1].sheet.potions.obat=0;
    assert.equal(received.players.find(a=>a.id===r.players[1].id)?.potions.obat,1);
    r.loot.pop();
  }
  if(i%7===0){p.sheet.gold+=3;p.skillsAt.biji_ular=r.tick+20;}
  const patch=wireSnapshot(r,p.lastSeen,p,ack(received));
  assert.ok(patch.delta);assert.equal(patch.baseCursor,received.cursor);
  let full=wireSnapshot(r,p.lastSeen,p);
  for(const k of rows){
    const removed=patch['removed'+k[0].toUpperCase()+k.slice(1)];
    for(const id of removed)client[k].delete(id);
    for(const row of patch[k])client[k].set(row.id,{...client[k].get(row.id),...row});
    assert.deepEqual([...client[k].values()],full[k],k+' drifted at tick '+i);
  }
  received=full;
}
const old=wireSnapshot(r,p.lastSeen,p,ack(slow));
assert.ok(!old.delta && old.enemies.length>0);
const wrongFloor=wireSnapshot(r,p.lastSeen,p,{...ack(received),sinceDepth:r.depth+1});
assert.ok(!wrongFloor.delta && wrongFloor.players.length===2);
console.log('40 incremental frames matched every full player, creature and loot row, including same-world joins, nested cooldowns, potions, drop removal and expired cursors.');
