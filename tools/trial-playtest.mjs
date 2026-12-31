// A smoke test with only movement, attacks, skills, potions and menu choices.
// This has no human timing or decision data. Do not use it to estimate retention.
import {installDom} from './dom-stub.mjs';
import {walkingMap} from './walking-map.mjs';
import assert from 'node:assert/strict';
installDom();
const {app}=await import('../src/main.js');
const {mulberry32}=await import('../src/dungeon.js');
const {stepToward}=await import('../src/pathing.js');
const {newTrial,choose,draft}=await import('../src/trial.js');
function play(cls,seed){
  Math.random=mulberry32(seed);
  app.goNow('game',{trial:newTrial({cls,name:'QA'},seed)});
  const g=app.scene,p=g.player,i=app.input;
  for(let frame=0;frame<60*240;frame++){
    const phase=g.trial.phase;
    if(phase==='result')break;
    if(phase){
      const ids=draft(g.trial);
      const best=['blood','hunt','ward','wide','pierce','bounce'].find(id=>ids.includes(id));
      assert.ok(choose(g,phase,phase==='draft'?best||ids[0]:phase==='route'?'safe':'rest'));
      continue;
    }
    if(frame%6===0){
      i.down.clear();
      const enemy=g.nearestEnemy(p.x,p.y,4);
      if(enemy){
        i.down.add('attack');
        if(frame%30===0)for(const slot of [5,4,3,1])i.justPressed.add('skill'+slot);
      }
      if(p.hp<p.stats.maxHp*.55)i.justPressed.add('potion');
      if(p.mana<p.stats.maxMana*.25)i.justPressed.add('belt2');
      const boss=g.enemies.find(e=>e.isBoss && !e.dead);
      const goal=boss||(g.sealKills<10 && g.hunt?.target)||g.floor.stairs;
      const tx=goal.x+(goal===g.floor.stairs?.5:0),ty=goal.y+(goal===g.floor.stairs?.5:0);
      const step=stepToward(walkingMap(g),p.x,p.y,tx,ty,1400);
      const dx=(step?step.x+.5:tx)-p.x,dy=(step?step.y+.5:ty)-p.y;
      if(Math.abs(dx-dy)>.14)i.down.add(dx>dy?'right':'left');
      if(Math.abs(dx+dy)>.14)i.down.add(dx+dy>0?'down':'up');
    }
    g.update(i);i.endFrame();
  }
  console.log(cls,seed,g.depth,g.char.kills,Math.round(g.char.time)+'s',g.trial.won?'victory':p.dead?'defeat':'timeout');
  return g;
}
const runs=['satria','pemburu','dukun','pesilat'].map(cls=>play(cls,17));
assert.ok(runs.every(g=>g.char.kills>0));
assert.ok(runs.some(g=>g.depth===5));
