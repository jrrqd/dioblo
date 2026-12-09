import assert from 'node:assert/strict';
import {setTimeout as sleep} from 'node:timers/promises';
import {OnlineConnection,mergeOnlineFrame} from '../src/online/client.js';

const inputs=[],statuses=[];
let accepted=-1,holdSkill=false;
const response=data=>new Response(JSON.stringify(data),{status:200});
const stall=signal=>new Promise((_,reject)=>{
  signal.addEventListener('abort',()=>reject(signal.reason),{once:true});
});
globalThis.fetch=async(url,opts)=>{
  assert.equal(opts.priority,'high');
  if(url.pathname.endsWith('/state'))return response({players:[{id:'p',lastSeq:accepted}]});
  const input=JSON.parse(opts.body);
  inputs.push(input);
  if(input.seq===0)return stall(opts.signal); // Initial idle is stuck behind cold art.
  if(input.skill===0){
    if(!holdSkill){holdSkill=true;throw new TypeError('Lost before send');}
    accepted=input.seq;
    return stall(opts.signal); // Committed, but HTTP reply lost.
  }
  accepted=input.seq;
  return response({seq:input.seq});
};
async function until(test,message) {
  const start=performance.now();
  while(!test() && performance.now()-start<1000)await sleep(10);
  assert.ok(test(),message);
}

const conn=new OnlineConnection({id:'p',token:'stub',room:'test',snapshot:{depth:1,players:[{id:'p',lastSeq:-1}]}},
  ()=>{},s=>statuses.push(s));
try {
  await until(()=>inputs.length===1,'Initial idle request');
  conn.setMotion({...conn.motion,dx:1});
  await until(()=>inputs.some(i=>i.dx===1),'New movement must supersede an outstanding idle packet');
  conn.command({skill:0});
  await until(()=>inputs.filter(i=>i.skill===0).length===2,'Action should retry after a failure');
  const skills=inputs.filter(i=>i.skill===0);
  assert.equal(skills[0].seq,skills[1].seq);
  await until(()=>inputs.some(i=>i.seq>skills[1].seq),'A snapshot ACK must release sender despite a hung HTTP reply');
  assert.equal(inputs.filter(i=>i.skill===0).length,2);
  assert.equal(conn.queue.length,0);
  assert.ok(statuses.includes('connected'));
  console.log('Transport passed delayed idle supersession, retry-safe actions and snapshot acknowledgement of lost responses.');
}finally{conn.stop();}

// A late combined response is reconstructed against the immutable frame it
// requested rather than the current scene, which may already be newer.
const initial={room:'a',depth:1,seed:50,tick:8,cursor:801,
  players:[{id:'p',name:'Laras',mana:30}],enemies:[{id:'e',hp:10},{id:'f',hp:2}],loot:[{id:'g'}],events:[]};
const patch={room:'a',depth:1,seed:50,tick:9,cursor:802,baseTick:8,baseCursor:801,delta:true,
  players:[{id:'p',mana:23}],enemies:[{id:'e',hp:4},{id:'new',hp:9}],
  removedEnemies:['f'],removedLoot:['g'],events:[{id:9,kind:'cast'}]};
const result=mergeOnlineFrame(initial,patch);
assert.deepEqual(result.players,[{id:'p',name:'Laras',mana:23}]);
assert.deepEqual(result.enemies,[{id:'e',hp:4},{id:'new',hp:9}]);
assert.deepEqual(result.loot,[]);
assert.equal(initial.players[0].mana,30);
assert.equal(mergeOnlineFrame({...initial,cursor:800},patch),null);
assert.equal(mergeOnlineFrame({...initial,depth:2},patch),null);
assert.equal(mergeOnlineFrame(null,initial),initial);
const untouched=mergeOnlineFrame(initial,{...patch,players:[],removedPlayers:[]});
assert.equal(untouched.players,initial.players);
console.log('Delta reconstruction passed changed and unchanged entities, removals, and mismatched cursor/floor recovery.');

// Idle still observes the party, but sends no input until actual intent.
const aimed=[];
globalThis.fetch=async(url,opts)=>{
  if(url.pathname.endsWith('/state'))return response({players:[{id:'p',lastSeq:-1}]});
  const body=JSON.parse(opts.body);aimed.push(body);return response({seq:body.seq});
};
const still=new OnlineConnection({id:'p',token:'stub',room:'test',snapshot:{depth:1,players:[]}},()=>{},()=>{});
try {
  await until(()=>aimed.length===1,'Initial input');
  await sleep(300);assert.equal(aimed.length,1,'Idle heartbeat should not POST');
  for(let i=1;i<=20;i++){
    const a=i*.01;still.setMotion({...still.motion,aimX:Math.cos(a),aimY:Math.sin(a)});
    await sleep(3);
  }
  await until(()=>Math.abs(aimed.at(-1).aimY-Math.sin(.2))<.035,'Cumulative tiny turns must reach peers');
  assert.ok(aimed.length<=3,'Stationary aim should be coalesced');
  const seq=aimed.at(-1).seq;still.command({skill:2});
  await until(()=>aimed.some(p=>p.seq>seq&&p.skill===2),'Fresh action should wake idle sender');
  assert.equal(aimed.find(p=>p.skill===2).aimY,Math.sin(.2),'Cast preserves exact aim');
  console.log('Idle suppression, bounded stationary aim updates and wake-on-action passed.');
}finally{still.stop();}
