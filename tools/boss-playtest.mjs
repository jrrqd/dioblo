// Reproducible combat balance check. Drive the same movement, attack, potion,
// AI, projectile and collision paths as a player at 60 Hz. This is a fairly
// capable player: reacts after 200 ms and can read marked ground, but never
// has perfect invulnerability, damage injection or teleported positioning.
import assert from 'node:assert/strict';
import {installDom} from './dom-stub.mjs';
installDom();
const {app}=await import('../src/main.js');
const {Practice}=await import('../src/practice.js');
const {mulberry32}=await import('../src/dungeon.js');
const {BOSS_MOVES}=await import('../src/boss-moves.js');
const {dangerAt}=await import('../src/boss-patterns.js');
const {CLASSES,makeCharacter}=await import('../src/classes.js');

function dodge(g,c) {
  const p=g.player;
  if(!dangerAt(c,p.x,p.y))return {x:p.x,y:p.y};
  // Try the closest visible gap, preferring one with room to spare.
  for(let radius=.4;radius<5.1;radius+=.18)for(let i=0;i<32;i++) {
    const a=i*Math.PI/16;
    const x=p.x+Math.cos(a)*radius,y=p.y+Math.sin(a)*radius;
    if(!g.canStand(x,y))continue;
    if(dangerAt(c,x,y)||dangerAt(c,x+.15,y)||dangerAt(c,x-.15,y)||
      dangerAt(c,x,y+.15)||dangerAt(c,x,y-.15))continue;
    return {x,y};
  }
  return null;
}

const depths={buto_ijo:5,sundel_bolong:10,rangda:15,bujang_ganong:20,nyai_roro_kidul:30,batara_kala:40};
function campaignRoom(cls,id,seed) {
  // Isolate a lord after clearing the room. Modest starter kit: no relics,
  // blessings or upgrades. Stairs, survivability and rewards stay live.
  const hero=makeCharacter(cls,'Trial');
  hero.floor=depths[id];
  hero.level=3+Math.floor(hero.floor*.45);
  app.character=hero;
  app.goNow('game',{seed,depth:hero.floor});
  const g=app.scene;
  const b=g.enemies.find(enemy=>enemy.type===id);
  assert.ok(b?.isBoss,id);
  g.enemies=[b];
  g.pickups.length=0;
  g.player.x=g.cam.x=b.x-2.75;
  g.player.y=g.cam.y=b.y;
  assert.ok(g.canStand(g.player.x,g.player.y));
  return g;
}

function trial(cls,id,seed,campaign=false,stage=null) {
  Math.random=mulberry32(seed);
  const input=app.input;
  input.reset();
  const g=stage || (campaign?campaignRoom(cls,id,seed):new Practice(app,{id,cls,returnTo:'title'}));
  const p=g.player,b=g.enemies[0];
  assert.equal(g.char.cls,cls);
  const range=CLASSES[cls].primary.type==='melee'?1.02:3.45;
  let cast=null,spot=null,wait=0,hits=0,damage=0,attacks=0;
  let frames=0;
  input.down.add('attack');
  const vector={x:0,y:0};
  input.moveVector=()=>vector;
  for(;frames<60*145&&!b.dead&&!p.dead&&!g.practiceResult;frames++) {
    if(b.state==='wind' && b.cast!==cast) {
      cast=b.cast;spot=null;attacks++;
    }
    if(b.state==='wind' && cast.windup-b.wind>=.2 && !spot) {
      spot=dodge(g,cast);
      wait=cast.shape==='fan' ? 33 : 0;
    }
    if(b.state!=='wind' && b.state!=='charge' && wait--<=0)spot=null;
    const x=(spot||b).x-p.x,y=(spot||b).y-p.y;
    const d=Math.hypot(x,y);
    const length=d>(spot ? .06 : range)?d*Math.SQRT2:Infinity;
    vector.x=(x-y)/length;vector.y=(x+y)/length;
    if(p.hp<p.stats.maxHp*.4&&g.char.potions.obat>0)input.justPressed.add('potion');
    if(p.mana>=18 && b.state==='attack' && !p.skillCds[CLASSES[cls].skills[0]] &&
       (cls!=='satria' || Math.hypot(b.x-p.x,b.y-p.y)<1.4))input.justPressed.add('skill1');
    const hp=p.hp;
    g.update(input);input.endFrame();
    if(campaign && !b.dead)assert.equal(g.depth,depths[id],id+' accidentally entered the stairs');
    if(p.hp<hp){damage+=hp-p.hp;hits++;}
  }
  if(campaign && b.dead)assert.ok(g.char.inv.some(item=>item.relicOf===id));
  const result=campaign?(b.dead?'won':p.dead?'lost':'timeout'):g.practiceResult||'timeout';
  return {id,cls,mode:campaign?'campaign':'practice',result,duration:+(frames/60).toFixed(1),attacks,hits,damage};
}

const actualRandom=Math.random;
const results=[];
try {
  let seed=0xC0DEC;
  // Positive controls matter too: an idle hero cannot clear a duel by
  // waiting out a harmless animation, and is given time to react.
  for(const id of Object.keys(BOSS_MOVES)) {
    Math.random=mulberry32(768);
    app.input.reset();
    const g=new Practice(app,{id,cls:'satria',returnTo:'title'});
    for(let i=0;i<60*80 && !g.practiceResult;i++)g.update(app.input);
    assert.equal(g.practiceResult,'lost',id+' did not punish inactivity');
    assert.ok(g.floorT>8,id+' burst down the test character too quickly');
  }
  for(const campaign of [false,true])for(const id of Object.keys(BOSS_MOVES))for(const cls of Object.keys(CLASSES))results.push(trial(cls,id,seed++,campaign));
} finally {
  Math.random=actualRandom;
  delete app.input.moveVector;
}
console.table(results);
for(const r of results) {
  assert.equal(r.result,'won',r.id+' / '+r.cls);
  assert.ok(r.duration>3 && r.duration<135,r.id+' / '+r.cls+' duration');
  assert.ok(r.attacks>=2,r.id+' / '+r.cls+' no counterplay');
}
console.log(results.length+' live combat victories and 6 idle defeats. Timings model skilled input and are not a human difficulty rating.');

// Exercise the linked challenge with the same input policy. Every round must
// reset resources, and the closing scene must leave the campaign untouched.
const {startRun,order,runTime}=await import('../src/guardian-run.js');
const {SAVE_KEY}=await import('../src/config.js');
app.goNow('title');
const before=JSON.stringify(app.data),disk=localStorage.getItem(SAVE_KEY);
function enter(){
  for(let i=0;app.pending && i<12;i++)app.step();
  assert.ok(!app.pending);
}
try {
  for(const cls of Object.keys(CLASSES)){
    startRun(app,cls,'title');
    let sum=0;
    for(const id of order){
      enter();
      const g=app.scene;
      assert.equal(g.id,id);
      assert.equal(g.player.hp,g.player.stats.maxHp);
      assert.equal(g.player.mana,g.player.stats.maxMana);
      const value=trial(cls,id,0xC0DEC+Object.keys(BOSS_MOVES).indexOf(id)*Object.keys(CLASSES).length+Object.keys(CLASSES).indexOf(cls),false,g);
      assert.equal(value.result,'won',cls+' '+id);
      sum+=g.roundTicks;
      for(let i=0;i<72;i++)g.update(app.input);
    }
    enter();
    assert.equal(app.sceneName,'title');
    const result=app.interface.runResult;
    assert.equal(result.splits.length,6);
    assert.equal(result.total,sum);
    assert.equal(app.interface.runBest[cls],sum);
    console.log('Six Guardians',cls,runTime(sum));
  }
  delete app.input.moveVector;
  startRun(app,'dukun','title');enter();
  app.input.justPressed.add('menu');app.step();enter();
  assert.equal(app.interface.runResult.result,'exit');
  assert.equal(app.interface.runResult.splits.length,0);
  startRun(app,'satria','title');enter();
  for(let i=0;i<6000 && app.sceneName==='game';i++)app.step();
  assert.equal(app.interface.runResult.result,'lost');
  assert.equal(app.interface.runResult.splits.length,0);
  assert.equal(JSON.stringify(app.data),before);
  assert.equal(localStorage.getItem(SAVE_KEY),disk);
  assert.equal(runTime(3600),'1:00.0');
}finally{Math.random=actualRandom;delete app.input.moveVector;}
