import assert from 'node:assert/strict';
import {setTimeout as sleep} from 'node:timers/promises';
import {OnlineConnection} from '../src/online/client.js';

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
