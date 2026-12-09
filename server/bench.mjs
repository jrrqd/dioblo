// Eight heroes fight and walk on one seeded floor. Compare measured wall-clock
// simulation and wire encoding time; transport throughput is uncompressed JSON.
import {performance} from 'node:perf_hooks';
import {roomWorld,installFloor,createPlayer,packRoom,restoreRoom,applyInput,step,snapshot} from './world.mjs';
import {mulberry32} from '../src/dungeon.js';
const compact=process.argv.includes('--wire');
const sync=compact?(await import('./wire.mjs')).wireSnapshot:null;
const heroes=['satria','pemburu','dukun','pesilat'];
function fixture(){
  Math.random=mulberry32(84012);
  const r=roomWorld('bench',717);r.depth=24;installFloor(r,true);
  for(let i=0;i<8;i++){
    const p=createPlayer(r,{cls:heroes[i%4],name:'Pahlawan'+i},100000);
    const room=r.floor.rooms[1+Math.floor(i/2)%4];
    p.x=room.cx+.2+i%2*.6;p.y=room.cy+.5;p.sheet.level=24;
    p.warded=false;p.hp=400;p.mana=100;p.id='hero00000000000'+i;
  }
  return packRoom(r);
}
const source=fixture(),scores=[];
for(let trial=0;trial<5;trial++){
  let sim=0,encode=0,bytes=0,requests=0;
  Math.random=mulberry32(98123);
  for(let round=0;round<6;round++){
    const r=restoreRoom(structuredClone(source)),cursors=[];
    for(let tick=1;tick<=120;tick++){
      const now=100000+tick*50;
      for(const [i,p] of r.players.entries()){
        const angle=i*Math.PI/4+tick*.012;p.lastSeen=now;
        applyInput(p,{seq:tick,dx:Math.cos(angle)*.65,dy:Math.sin(angle)*.65,
          aimX:Math.cos(angle),aimY:Math.sin(angle),attack:tick%6===0,skill:tick%40===0?0:null},now);
      }
      const t=performance.now();step(r,now);sim+=performance.now()-t;
      if(tick%2)continue;
      const s=performance.now();
      for(const [i,p] of r.players.entries()){
        const msg=compact?sync(r,now,p,cursors[i]||{}):snapshot(r,now,p);
        bytes+=Buffer.byteLength(JSON.stringify(msg));requests++;
        cursors[i]={sinceCursor:msg.cursor,sinceTick:msg.tick,sinceDepth:msg.depth,sinceEvent:r.serial};
      }
      encode+=performance.now()-s;
    }
  }
  scores.push({tickUs:sim*1000/720,snapshotUs:encode*1000/requests,bytesPerPoll:bytes/requests});
}
const median=k=>+scores.map(s=>s[k]).sort((a,b)=>a-b)[2].toFixed(2);
console.log(JSON.stringify({mode:compact?'wire':'legacy',seed:717,heroes:8,enemies:source.enemies.length,
  ticksPerTrial:720,pollsPerTrial:2880,trials:5,tickUs:median('tickUs'),snapshotUs:median('snapshotUs'),bytesPerPoll:median('bytesPerPoll')}));
