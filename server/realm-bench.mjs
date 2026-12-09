// Simulation-only, deterministic replay. The fingerprint covers final world
// positions, vitals, cooldowns, balances and combat outcomes across all modes.
import {createHash} from 'node:crypto';
import {performance} from 'node:perf_hooks';
import * as current from './world.mjs';
import {execFileSync} from 'node:child_process';
import {mulberry32} from '../src/dungeon.js';
const ref=process.argv.find(arg=>arg.startsWith('--compare='))?.slice(10);
const versions={current};
if(ref){
  if(!/^[a-f0-9]{7,40}$/.test(ref))throw Error('Use a git commit hash for --compare');
  const source=execFileSync('git',['show',ref+':server/world.mjs'],{encoding:'utf8'});
  const js=source.replace(/from '([.][.][/]src[/][^']+)'/g,(_,path)=>"from '"+new URL(path,import.meta.url).href+"'");
  versions.baseline=await import('data:text/javascript;base64,'+Buffer.from(js).toString('base64'));
}
const {roomWorld,installFloor,createPlayer,packRoom}=current;
const modes=['parked','warded','quiet','combat'];
for(const mode of modes){
  Math.random=mulberry32(54123);
  const template=roomWorld('benchmark',13);template.depth=24;installFloor(template,true);
  for(let i=0;i<8;i++){
    const p=createPlayer(template,{name:'Hero'+i,cls:['satria','pemburu','dukun','pesilat'][i%4]},100000);
    p.id='hero'+i;p.sheet.level=24;p.hp=400;p.mana=20;p.warded=mode==='warded';
    if(mode==='combat'){
      const room=template.floor.rooms[1+Math.floor(i/2)];
      p.x=room.cx+.2+i%2*.6;p.y=room.cy+.5;
    }
  }
  if(mode==='parked'){template.parked=template.players;template.players=[];}
  const saved=packRoom(template),samples={current:[],baseline:[]},hashes={};
  for(let trial=0;trial<7;trial++){
    const names=Object.keys(versions);
    for(const version of trial%2?names:names.reverse()){
      const {restoreRoom,applyInput,step}=versions[version];
      Math.random=mulberry32(8516);
      let elapsed=0;const hash=createHash('sha256');
      for(let batch=0;batch<8;batch++){
        const r=restoreRoom(structuredClone(saved));
        for(let t=1;t<=180;t++){
          const now=100000+t*50;
          for(const [i,p] of r.players.entries()){
            if(t%20===0)p.lastSeen=now;
            if(mode==='combat'){
              const angle=i*Math.PI/4+t*.012;
              applyInput(p,{seq:t,dx:Math.cos(angle)*.65,dy:Math.sin(angle)*.65,aimX:Math.cos(angle),aimY:Math.sin(angle),attack:t%6===0,skill:t%40===0?0:null},now);
            }
          }
          const start=performance.now();step(r,now);elapsed+=performance.now()-start;
        }
        hash.update(JSON.stringify([r.tick,r.serial,r.enemies.map(e=>[e.x,e.y,e.hp,e.wind,e.cd,e.dead]),
          r.players.map(p=>[p.x,p.y,p.hp,p.mana,p.cd,p.sheet.xp,p.sheet.gold,p.sheet.kills]),r.loot.map(l=>[l.x,l.y,l.value,l.kind])]));
      }
      samples[version].push(elapsed*1000/(8*180));hashes[version]=hash.digest('hex').slice(0,12);
    }
  }
  const median=values=>+values.sort((a,b)=>a-b)[3].toFixed(3);
  if(ref && hashes.current!==hashes.baseline)throw Error(mode+' state mismatch: '+JSON.stringify(hashes));
  console.log(JSON.stringify({mode,heroes:8,monsters:template.enemies.length,medianTickUs:median(samples.current),
    baselineTickUs:ref?median(samples.baseline):undefined,fingerprint:hashes.current}));
}
