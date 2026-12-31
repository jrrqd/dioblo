import assert from 'node:assert/strict';
import {installDom} from './dom-stub.mjs';
installDom();
const {app}=await import('../src/main.js');
const {makeCharacter,CLASSES}=await import('../src/classes.js');
const {newTrial,resumeTrial,choose,draft,eventFor,trialDamage}=await import('../src/trial.js');
const {validateFloor}=await import('../src/dungeon.js');
const {load}=await import('../src/save.js');
app.character=makeCharacter('dukun','Keep');
app.data.settings.unlockMaxStats=true;
app.persist();
const old=load();
function start(trial){
  app.goNow('game',{trial});
  return app.scene;
}
const events=new Set();
for(let seed=0;seed<20;seed++){
  const cls=Object.keys(CLASSES)[seed%4];
  for(const route of ['safe','wild']){
    let g=start(newTrial({cls,name:'Trial'},seed));
    assert.equal(g.char.level,1);
    assert.deepEqual(validateFloor(g.floor),[]);
    const pick=(index)=>{
      const ids=draft(g.trial);
      assert.equal(new Set(ids).size,3);
      assert.ok(!ids.some(id=>g.char.runUpgrades.includes(id)));
      assert.ok(choose(g,'draft',ids[index]));
      assert.ok(!choose(g,'draft',ids[index]));
    };
    pick(seed%3);
    const gold=g.char.gold;
    g.char.gold+=300;app.persist();
    g=start(resumeTrial());
    assert.equal(g.char.gold,gold);
    assert.equal(g.char.runUpgrades.length,1);
    g.nextFloor();
    assert.equal(g.trial.phase,null);
    g.hunt.target.damage(100000);
    g.player.hp=10;
    g.nextFloor();
    g=start(resumeTrial());
    assert.ok(choose(g,'route',route));
    assert.ok(!choose(g,'route',route));
    assert.equal(g.depth,route==='safe'?2:4);
    assert.equal(g.player.hp>10,route==='safe');
    assert.deepEqual(validateFloor(g.floor),[]);
    assert.equal(g.char.skills[CLASSES[cls].skills[1]],1);
    pick(0);
    const event=eventFor(g.trial);
    events.add(event);
    for(const enemy of g.enemies.filter(e=>e!==g.hunt.target).slice(0,10))enemy.damage(100000);
    assert.equal(g.sealKills,10);
    g.char.gold=80;g.nextFloor();
    g=start(resumeTrial());
    assert.ok(choose(g,'event',event));
    assert.equal(g.depth,5);
    assert.deepEqual(validateFloor(g.floor),[]);
    pick(2);
    assert.equal(g.char.runUpgrades.length,3);
    assert.ok(trialDamage(g,g.enemies[0])>=(route==='wild'?1.35:1));
    const boss=g.enemies.find(e=>e.type==='buto_ijo');
    assert.ok(boss);
    g.nextFloor();
    assert.equal(g.trial.phase,null);
    if(route==='safe'){
      g.char.time=80+seed;
      if(cls==='satria'){
        const p=g.player;
        p.hp=p.stats.maxHp;p.mana=p.stats.maxMana;
        assert.ok(p.useSkill(2));
        const hp=p.hp;
        assert.equal(p.hurt(50,1,1),false);
        assert.equal(p.hp,hp);
        assert.equal(g.guardUntil,0);
      }
      boss.damage(100000);
      g.update(app.input);
      assert.equal(g.trial.won,true);
      assert.equal(g.trial.bestTime,81+seed%4);
      assert.equal(g.trial.record,seed<4);
    }else {
      g.player.dead=true;g.die();
      assert.equal(g.trial.won,false);
    }
    assert.equal(resumeTrial(),null);
    assert.deepEqual(load().character,old.character);
    assert.deepEqual(load().stash,old.stash);
    assert.deepEqual(load().cakra,old.cakra);
    assert.equal(newTrial(g.char).hero.runUpgrades.length,0);
  }
}
assert.equal(events.size,3);
console.log('40 trials, 20 seeds, both routes, 4 classes, 3 events, victory, defeat, resume and campaign isolation passed.');
for(const cls of Object.keys(CLASSES)){
  const g=start(newTrial({cls,name:'Chain'},77));
  choose(g,'draft',draft(g.trial)[0]);
  const p=g.player;
  p.dashCd=30;
  p.skillCds.test=10;
  for(let i=0;i<10;i++){
    g.floorT+=2;
    g.enemies[i].damage(10000);
    if(i===2){assert.equal(p.dashCd,0);assert.equal(p.skillCds.test,7);}
    if(i===4)assert.equal(g.char.skills[CLASSES[cls].skills[3]],1);
  }
  assert.equal(g.char.skills[CLASSES[cls].skills[4]],1);
  assert.equal(g.trial.bestChain,10);
  g.floorT+=7;g.enemies[10].damage(10000);
  assert.equal(g.chain,1);
}
console.log('Timed chains, dash resets and class unlocks passed.');
