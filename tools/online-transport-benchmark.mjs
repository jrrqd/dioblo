// Local real HTTP room. Inject a 40 ms round trip on both protocols and count
// JSON bodies (no HTTP headers, TLS overhead or reverse-proxy compression).
import {setTimeout as sleep} from 'node:timers/promises';
import {performance} from 'node:perf_hooks';
const rtt=Number(process.env.RTT_MS||40),occupancy=Number(process.env.ROOM_PLAYERS||2);
import {createService} from '../server/main.mjs';
import {createPlayer,roomWorld} from '../server/world.mjs';
const {OnlineConnection}=await import(process.env.CLIENT_MODULE||'../src/online/client.js');
const service=createService({});
await new Promise(done=>service.server.listen(0,'127.0.0.1',done));
const base='http://127.0.0.1:'+service.server.address().port;
const network=globalThis.fetch;
const room=roomWorld('nusantara',1884);service.rooms.set(room.id,room);
for(let i=1;i<occupancy;i++)createPlayer(room,{name:'Ally '+i,cls:['pesilat','dukun','satria'][i%3],gender:i%2?'male':'female'});
const session=await (await network(base+'/api/multi/join',{method:'POST',headers:{'content-type':'application/json'},
  body:JSON.stringify({room:room.id,cls:'pemburu',name:'Bayu',gender:'male'})})).json();
const samples={};
let phase='idle',intentAt=0,firstMoveMs;
globalThis.fetch=async(url,opts)=>{
  const {pathname,search}=new URL(url);
  const name=pathname.split('/').at(-1);
  const sample=samples[phase]||=( {requests:0,post:0,bytes:0,states:0,uniqueTicks:0} );
  sample.requests++;if(name==='input')sample.post++;
  sample.bytes+=Buffer.byteLength(opts.body||'');
  await sleep(rtt/2,undefined,{signal:opts.signal});
  const res=await network(base+'/api/multi/'+name+search,opts);
  const raw=await res.text();sample.bytes+=Buffer.byteLength(raw);
  if(name==='input' && firstMoveMs===undefined && JSON.parse(opts.body).dx===1)firstMoveMs=performance.now()-intentAt;
  await sleep(rtt/2,undefined,{signal:opts.signal});
  return new Response(raw,{status:res.status});
};
let previousTick=-1,lastFrame=session.snapshot;
const connection=new OnlineConnection(session,s=>{
  lastFrame=s; samples[phase].states++;if(previousTick!==s.tick)samples[phase].uniqueTicks++;previousTick=s.tick;
},()=>{});
try{
  if(process.argv.includes('--feedback')){
    const until=async(test,message)=>{
      const deadline=performance.now()+2200;
      while(!test() && performance.now()<deadline)await sleep(4);
      if(!test())throw Error(message);
    };
    await sleep(1100);samples.idle={requests:0,post:0,bytes:0,states:0,uniqueTicks:0};
    await sleep(3000);
    const quiet=samples.idle;phase='discovery';
    samples.discovery={requests:0,post:0,bytes:0,states:0,uniqueTicks:0};
    const start=performance.now();
    const res=await network(base+'/api/multi/join',{method:'POST',headers:{'content-type':'application/json'},
      body:JSON.stringify({name:'New arrival',cls:'satria',gender:'female',room:room.id})});
    const peer=await res.json();if(!res.ok)throw Error(JSON.stringify(peer));
    await until(()=>lastFrame.players.some(p=>p.id===peer.id),'Observer missed new peer');
    const discoveryMs=Math.round(performance.now()-start),latencies=[];
    // Actual attack intentions and actual server combat events. Interleave
    // trials across different offsets from the 50 ms simulation clock.
    for(let i=0;i<9;i++){
      await sleep(380+i*7);
      const cursor=lastFrame.events.at(-1)?.id||0;
      const at=performance.now();connection.command({attack:true});
      await until(()=>lastFrame.events.some(e=>e.id>cursor&&e.actor===session.id&&e.kind==='attack'),'Attack event missing');
      latencies.push(Math.round(performance.now()-at));
    }
    latencies.sort((a,b)=>a-b);
    const result={rtt,occupancy,quietMs:3000,quiet,discoveryMs,attackMs:latencies,medianAttackMs:latencies[4]};
    console.log(JSON.stringify(result));
  }else{
  await sleep(2500);
  phase='move';intentAt=performance.now();
  connection.setMotion({...connection.motion,dx:1,aimX:1,aimY:0});
  await sleep(2500);
  phase='fight';connection.setMotion({...connection.motion,dx:0,attack:true});
  connection.command({skill:0});await sleep(2500);
  console.log(JSON.stringify({roundTripMs:rtt,occupancy,phaseMs:2500,firstMoveAckMs:Math.round(firstMoveMs),samples}));
  }
}finally{connection.stop();await service.close();}
