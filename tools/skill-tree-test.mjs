import assert from 'node:assert/strict';
import {installDom} from './dom-stub.mjs';
import {TREE,POINT_LEVELS,earnedPoints,availablePoints,mastery,learnNode,mayLearn,pathRank} from '../src/skill-tree.js';
import {castMastery,dashMastery} from '../src/skill-tree-combat.js';
import {makeCharacter,CLASSES} from '../src/classes.js';
import {FLOOR,WALL} from '../src/dungeon.js';
import {applyInput,createPlayer,roomWorld,step,snapshot,packRoom,restoreRoom} from '../server/world.mjs';
import {load,destroyCharacter} from '../src/save.js';

installDom();
const {app}=await import('../src/main.js');
const ctx=document.createElement('canvas').getContext('2d');
assert.deepEqual(Object.keys(TREE),Object.keys(CLASSES));
const at=(x,y)=>({x,y,dead:false});
const room={w:20,h:18,tiles:new Uint8Array(360).fill(FLOOR),props:[],breakables:new Map()};

for(const cls of Object.keys(CLASSES)){
  const hero=makeCharacter(cls,'Laras');
  assert.equal(mastery(hero),0,'legacy sheet');
  for(const id of [-1,0,1,8,9,9.5,'1',null,Infinity,NaN])assert.equal(learnNode(hero,id),false);
  for(const [index,level] of POINT_LEVELS.entries()){
    hero.level=level;
    assert.equal(earnedPoints(level-1),index);
    assert.equal(availablePoints(hero),1);
    assert.equal(learnNode(hero,8),false);
    assert.ok(learnNode(hero,index));
    assert.equal(learnNode(hero,index),false);
    assert.equal(availablePoints(hero),0);
  }
  hero.level=60;
  assert.equal(mastery(hero),15);
  for(let i=0;i<9;i++)assert.equal(mayLearn(hero,i),false);
  for(const invalid of [63,64,-1,NaN,'15',{}])assert.equal(mastery({...hero,mastery:invalid}),0);
  for(let tier=1;tier<=3;tier++){
    const build=tier+(tier<<2);
    hero.mastery=build;
    const p={...at(7,7),faceX:1,faceY:0,hp:50,stats:{maxHp:100,dmgPct:0,dmgMin:12,dmgMax:28}};
    const enemies=Array.from({length:6},(_,i)=>at(8+i*.28,7));
    const victims=[];
    const echo=castMastery(hero,p,room,enemies,(e,amount,element)=>{
      assert.equal(element,TREE[cls].element);
      assert.equal(amount,20*TREE[cls].power[tier]/100);
      victims.push(e);
    });
    assert.equal(echo.targets.length,TREE[cls].count[tier]);
    assert.equal(new Set(victims).size,victims.length);
    assert.equal(echo.healed,[0,2,4,7][tier]);
    assert.equal(p.hp,50+echo.healed);
    p.hp=99;
    castMastery(hero,p,room,enemies,()=>{});
    assert.equal(p.hp,100);
    room.tiles[7*room.w+8]=WALL;
    const missed=castMastery(hero,p,room,[at(9,7)],()=>assert.fail('hit through a wall'));
    assert.equal(missed.vow,0);
    room.tiles[7*room.w+8]=FLOOR;
    room.props=[{x:8,y:7}];
    room.breakables.set(7*room.w+8,{x:8.5,y:7.5,radius:.55});
    castMastery(hero,p,room,[at(9.5,7.5)],()=>assert.fail('hit through a pillar'));
    room.breakables.clear();room.props=[];
    if(cls==='pemburu')castMastery(hero,p,room,[at(5,7)],()=>assert.fail('thorns fired backwards'));
    const seal={x:8,y:4,w:8,h:8};
    const blocked=castMastery(hero,p,room,[at(9,7)],()=>assert.fail('cast crossed sealed arena'),seal);
    assert.equal(blocked.vow,0);
    p.dead=true;
    assert.equal(castMastery(hero,p,room,enemies,()=>assert.fail('posthumous strike')),null);
    hero.mastery=tier<<4;
    const solo={live:4,almost:.1,expired:0},online={live:110,almost:31,expired:26};
    assert.equal(dashMastery(hero,solo),tier);
    assert.equal(dashMastery(hero,online,30,20),tier);
    assert.equal(solo.live,4-[0,.25,.55,1][tier]);
    assert.equal(solo.almost,0);assert.equal(online.almost,30);
    assert.equal(online.live,30+20*solo.live);
    assert.equal(online.expired,26);
  }

  hero.mastery=15;
  app.character=hero;
  assert.equal(mastery(load().character),15);
  app.goNow('game',{depth:1,seed:1234});
  const g=app.scene;
  g.enemies=[];
  assert.ok(g.player.useSkill(0));
  const strikes=()=>g.combatVfx.events.filter(e=>e.kind==='mastery');
  assert.equal(strikes().length,1);
  assert.equal(strikes()[0].mastery.rank,3);
  assert.ok(!g.player.useSkill(0));
  assert.equal(strikes().length,1,'a rejected cast creates no echo');
  for(const options of [{},{lowQuality:true},{reducedMotion:true}])g.combatVfx.draw(ctx,g.cam,options);
  g.combatVfx.update(1);assert.equal(strikes().length,0);
  destroyCharacter();assert.equal(load().character,null);

  const r=roomWorld('nusantara',8912),now=Date.now();
  const peer=createPlayer(r,{name:'Laras',cls,gender:'female'},now);
  const input={dx:0,dy:0,aimX:1,aimY:0,learn:0,seq:0};
  applyInput(peer,{...input,level:60,mastery:63},now);
  assert.equal(mastery(peer.sheet),0);
  peer.sheet.level=5;
  applyInput(peer,{...input,learn:2,seq:1},now);
  assert.equal(mastery(peer.sheet),0);
  for(const [i,learn] of [0,0,1,2,3].entries())applyInput(peer,{...input,learn,seq:i+2},now);
  assert.equal(pathRank(mastery(peer.sheet),0),3);
  assert.equal(availablePoints(peer.sheet),0);
  assert.ok(peer.warded,'spending alone does not drop the entrance ward');
  const saved=restoreRoom(JSON.parse(JSON.stringify(packRoom(r))));
  assert.equal(snapshot(saved,now).players[0].mastery,3);
  const restored=saved.players[0];
  applyInput(restored,{...input,seq:7,skill:0},now);
  step(saved,now+50);
  assert.ok(saved.events.some(e=>e.kind==='mastery' && e.cls===cls && e.strike===3));
  restored.dead=true;restored.sheet.level=60;
  applyInput(restored,{...input,seq:8,learn:3},now+50);
  assert.equal(mastery(restored.sheet),3);
}
console.log('All four trees passed. Checked progression, cast echoes, sight lines, dodge cooldowns, saves, permadeath and realm authority.');
