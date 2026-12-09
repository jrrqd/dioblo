import assert from 'node:assert/strict';
import {mkdtempSync,readFileSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {randomUUID} from 'node:crypto';
import {createService} from './main.mjs';
import {createPlayer,roomWorld,applyInput,step,snapshot,packRoom,restoreRoom,GRACE_MS} from './world.mjs';
import {FLOOR,WALL} from '../src/dungeon.js';
import {xpForLevel} from '../src/items.js';

let now=1700000000000;
const dataDir=mkdtempSync(join(tmpdir(),'dioblo-multi-test-'));
let service,base;
async function start(){
  service=createService({dataDir,now:()=>now,autoTick:false});
  await new Promise((resolve,reject)=>{service.server.once('error',reject);service.server.listen(0,'127.0.0.1',resolve);});
  base='http://127.0.0.1:'+service.server.address().port+'/api/multi/';
}
async function api(endpoint,body,token){
  const options={method:body?'POST':'GET',headers:{}};
  if(body){options.headers['content-type']='application/json';options.body=JSON.stringify(body);}
  if(token)options.headers.authorization='Bearer '+token;
  const res=await fetch(base+endpoint,options);
  return {status:res.status,data:await res.json()};
}
try{
  await start();
  let res=await api('presence');
  assert.equal(res.data.online,0);
  assert.equal((await api('join',{room:'arbitrary',name:'Uji',cls:'satria'})).status,404);
  assert.equal((await api('join',{room:'nusantara-64',name:'Uji',cls:'satria'})).status,404);
  const joinKey=randomUUID(),hero={name:'Rimba',cls:'pemburu',gender:'female',joinKey};
  const a=(await api('join',hero)).data,b=(await api('join',{...hero,name:'Laras',cls:'dukun',joinKey:randomUUID()})).data;
  assert.ok(a.token.length===64 && a.token!==b.token && a.id!==b.id);
  const repeat=(await api('join',hero)).data;
  assert.equal(repeat.id,a.id);assert.equal(repeat.token,a.token);
  assert.equal((await api('presence')).data.online,2);
  assert.equal((await api('state?room=nusantara')).status,401);
  assert.equal((await api('state?room=other',null,a.token)).status,401);
  assert.equal((await api('join',{name:'spoof',cls:'__proto__'})).status,400);
  assert.equal((await api('join',{...hero,token:'invalid'})).status,401);
  const command={room:'nusantara',seq:10,dx:1,dy:0,aimX:1,aimY:0};
  assert.equal((await api('input',{...command,dx:99},a.token)).status,400);
  assert.equal((await api('input',{...command,skill:42},a.token)).status,400);
  assert.equal((await api('input',{...command,x:900,hp:100000},a.token)).data.seq,10);
  assert.equal((await api('input',{...command,seq:8,dx:-1},a.token)).data.seq,10);
  const r=service.rooms.get('nusantara'),p=r.players[0];
  const ox=p.x,oy=p.y;
  now+=50;service.advance();
  const peerSnapshot=(await api('state?room=nusantara',null,b.token)).data;
  const observed=peerSnapshot.players.find(h=>h.id===a.id);
  assert.equal(observed.x,p.x);assert.ok(Math.hypot(p.x-ox,p.y-oy)<.25);assert.ok(p.hp<=p.maxHp);
  assert.equal('token' in observed,false);assert.equal('sheet' in observed,false);
  p.hp=7;const resumed=(await api('join',{...hero,token:a.token,cls:'satria',hp:900})).data;
  assert.equal(resumed.snapshot.players[0].hp,7);assert.equal(resumed.snapshot.players[0].cls,'pemburu');
  await api('leave',{room:'nusantara'},a.token);
  assert.equal((await api('presence')).data.online,1);
  assert.equal((await api('input',command,a.token)).status,409);
  assert.equal(p.away,false);
  await api('join',{room:'nusantara',token:a.token});
  assert.equal(p.hp,7);
  let throttled=false;
  for(let i=0;i<62;i++)if((await api('state?room=nusantara',null,a.token)).status===429){throttled=true;break;}
  assert.ok(throttled);
  service.save();await service.close();
  assert.ok(!readFileSync(join(dataDir,'world-v1.json'),'utf8').includes(a.token));
  await start();
  const reload=(await api('join',{token:a.token,room:'nusantara'})).data;
  assert.equal(reload.id,a.id);assert.equal(reload.snapshot.players[0].hp,7);
  assert.equal(reload.snapshot.players[0].lastSeq,10);
  assert.equal((await api('join',hero)).data.id,a.id);
  for(let i=0;i<6;i++)assert.equal((await api('join',{name:'Peer'+i,cls:'dukun'})).status,200);
  const overflowKey=randomUUID();
  const overflow=(await api('join',{name:'Overflow',cls:'satria',joinKey:overflowKey})).data;
  assert.equal(overflow.room,'nusantara-2');
  assert.equal((await api('join',{name:'Overflow',cls:'satria',joinKey:overflowKey})).data.id,overflow.id);
  assert.equal((await api('join',{token:overflow.token})).data.room,overflow.room);
  const oldGold=reload.snapshot.players[0].gold;
  now+=90*24*3600*1000;
  for(let i=0;i<20;i++)service.advance();
  assert.equal(service.rooms.get('nusantara').players.length,0);
  const home=(await api('join',{token:a.token})).data;
  assert.equal(home.snapshot.players.length,1);assert.equal(home.snapshot.players[0].hp,7);
  assert.equal(home.snapshot.players[0].gold,oldGold);
  const retained=service.rooms.get('nusantara'),returnee=retained.players[0],attacker=retained.enemies[0];
  attacker.x=returnee.x+.65;attacker.y=returnee.y;attacker.target=returnee.id;
  attacker.wind=retained.tick+1;returnee.hp=1;
  await api('leave',{room:'nusantara'},a.token);
  now+=50;service.advance();
  assert.ok(returnee.dead);
  const savedAfterHit=JSON.parse(readFileSync(join(dataDir,'world-v1.json'),'utf8'));
  assert.ok(savedAfterHit.rooms.find(r=>r.id==='nusantara').players.find(p=>p.id===a.id).dead);
  await service.close();await start();
  const fallen=(await api('join',{token:a.token})).data.snapshot.players.find(p=>p.id===a.id);
  assert.equal(fallen.dead,true);assert.equal(fallen.hp,0);
  console.log('Passed durable death during explicit disconnect and a fresh HTTP process.');
  console.log('Passed automatic public overflow, bounded active roster and 90-day hero return.');
  console.log('Passed HTTP identity, authority, duplicate/out-of-order inputs, presence, throttling and process restart.');

  // Use actual player and monster definitions. A compact open arena makes
  // wall sweeps, shared credit and death deterministic across dungeon seeds.
  const arena=roomWorld('training',735);
  const archer=createPlayer(arena,{name:'Uji',cls:'pemburu'},now);
  const witch=createPlayer(arena,{name:'Sri',cls:'dukun'},now);
  const foe=arena.enemies.find(e=>e.type==='tuyul')||arena.enemies[0];
  arena.floor={w:18,h:14,tiles:new Uint8Array(18*14).fill(FLOOR),entrance:{x:3,y:6},stairs:{x:12,y:10}};
  arena.solid=(x,y)=>x<0||y<0||x>=18||y>=14||arena.floor.tiles[y*18+x]!==FLOOR;
  arena.scenery=[];arena.enemies=[foe];arena.loot=[];arena.spring={x:6,y:6};
  Object.assign(archer,{x:4.5,y:6.5});Object.assign(witch,{x:4.5,y:7.5});
  Object.assign(foe,{x:6.5,y:6.5,hp:1});
  archer.sheet.xp=xpForLevel(1)-1;
  let seq=0;
  function press(player,action){
    applyInput(player,{seq:++seq,dx:0,dy:0,aimX:1,aimY:0,...action},now);
    step(arena,now+=50);
  }
  press(archer,{skill:4});assert.equal(archer.mana,archer.maxMana);assert.equal(foe.dead,false);
  arena.floor.tiles[6*18+5]=WALL;
  press(archer,{attack:true});assert.equal(foe.dead,false);
  arena.floor.tiles[6*18+5]=FLOOR;
  press(archer,{skill:0});
  assert.equal(foe.dead,true);assert.equal(archer.sheet.level,2);assert.ok(witch.sheet.xp>0);
  assert.ok(archer.skillsAt.biji_ular>arena.tick);assert.ok(arena.loot.some(l=>l.kind==='gold'));
  const gold=witch.sheet.gold;
  witch.x=foe.x;witch.y=foe.y;
  press(witch,{});assert.ok(witch.sheet.gold>gold);
  const claimed=witch.sheet.gold;press(witch,{});assert.equal(witch.sheet.gold,claimed);
  witch.hp=5;press(witch,{interact:true});const recovered=witch.hp;
  assert.ok(recovered>5 && snapshot(arena,now).players[1].springUsed);
  press(witch,{interact:true});assert.equal(witch.hp,recovered);
  const mana=archer.mana;press(archer,{skill:0});assert.ok(archer.mana>=mana);
  archer.x=12.5;archer.y=10.5;press(archer,{interact:true});
  assert.equal(arena.depth,2);assert.ok(Math.hypot(archer.x-witch.x,archer.y-witch.y)<2);
  const killer=arena.enemies[0];arena.enemies=[killer];
  killer.x=archer.x+.8;killer.y=archer.y;killer.wind=arena.tick+1;killer.target=archer.id;
  archer.hp=1;archer.lastSeen=now-10000;witch.away=true;witch.lastSeen=now-GRACE_MS-1;
  step(arena,now+=50);
  assert.ok(archer.dead);assert.equal(archer.hp,0);
  const restored=restoreRoom(packRoom(arena));assert.ok(restored.players[0].dead);
  const at=restored.players[0].x;press(archer,{dash:true});assert.equal(archer.x,at);
  console.log('Passed shared attacks, wall cover, skill unlocks and cooldowns, XP, loot ownership, spring, party descent, offline combat grace and persistent permadeath.');
}finally{
  if(service)await service.close();
  rmSync(dataDir,{recursive:true,force:true});
}
