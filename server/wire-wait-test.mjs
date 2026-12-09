// An HTTP client that holds a quiet frame must see the first public room
// change without waiting for the keepalive deadline. No browser timers here.
import assert from 'node:assert/strict';
import {setTimeout as sleep} from 'node:timers/promises';
import {createService} from './main.mjs';
import {mergeOnlineFrame} from '../src/online/client.js';

const service=createService({});
await new Promise(done=>service.server.listen(0,'127.0.0.1',done));
const base='http://127.0.0.1:'+service.server.address().port+'/api/multi/';
async function json(route,body,token){
  const response=await fetch(base+route,{method:body?'POST':'GET',
    headers:{'Content-Type':'application/json',...(token?{Authorization:'Bearer '+token}:{})},
    body:body?JSON.stringify(body):undefined});
  assert.equal(response.status,200);return response.json();
}
const join=name=>json('join',{name,cls:'pemburu',gender:'female',room:'nusantara'});
const ack=f=>({sinceDepth:f.depth,sinceTick:f.tick,sinceCursor:f.cursor,sinceEvent:f.events?.at(-1)?.id||0});
try{
  const hero=await join('Observer');
  const start=await json('state?room=nusantara&wire=1',null,hero.token);
  const query='state?room=nusantara&wire=1&lean=1&wait=1&'+new URLSearchParams(ack(start));
  let finished=false;
  const pending=json(query,null,hero.token).then(frame=>{finished=true;return frame;});
  await sleep(140);assert.equal(finished,false,'An unchanged warded room should hold the read');
  const arrival=await join('Visitor');
  const observed=await Promise.race([pending,sleep(450,null,{ref:false})]);
  assert.ok(observed,'Roster change must wake a held read before its 750ms deadline');
  const merged=mergeOnlineFrame(start,observed);
  assert.ok(merged.players.some(p=>p.id===arrival.id));
  assert.equal(merged.room,'nusantara');
  const attack=await json('input',{seq:1,room:'nusantara',dx:0,dy:0,aimX:1,aimY:0,
    attack:true,sync:true,wire:1,lean:1,afterStep:1,...ack(merged)},hero.token);
  assert.ok(attack.snapshot.events.some(e=>e.kind==='attack' && e.actor===hero.id),
    'The initiating POST includes its resolved action');
  assert.equal(attack.snapshot.removedEnemies,undefined);
  const legacy=await json('state?room=nusantara&wire=1&'+new URLSearchParams(ack(mergeOnlineFrame(merged,attack.snapshot))),null,hero.token);
  assert.ok(Array.isArray(legacy.removedEnemies),'Existing wire clients still get unchanged list fields');
  console.log('Quiet hold, immediate join discovery, initiating attack resolution, sparse reconstruction and legacy wire passed.');
}finally{await service.close();}
