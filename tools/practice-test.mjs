import assert from 'node:assert/strict';
import {installDom} from './dom-stub.mjs';
installDom();
const {app}=await import('../src/main.js');
const {Practice}=await import('../src/practice.js');
const {makeCharacter,CLASSES}=await import('../src/classes.js');
const {MONSTERS}=await import('../src/data/monsters.js');
const {canEquip,rollItem}=await import('../src/items.js');
const {load}=await import('../src/save.js');
const {SAVE_KEY}=await import('../src/config.js');

const ctx=document.createElement('canvas').getContext('2d');
const input=app.input;
function tick(g,n=1) {
  for(let i=0;i<n;i++) {
    g.update(input);
    input.endFrame();
  }
}
const ids=Object.keys(MONSTERS);
assert.equal(ids.length,26);
const leaves=[];
const host={
  get data(){return app.data;},
  get character(){return app.character;},
  input,audio:app.audio,interface:app.interface,
  leavePractice(...args){leaves.push(args);},
  persist(){assert.fail('persisted practice');},
  recordRun(){assert.fail('practice death entered the ledger');},
};
const originalSet=localStorage.setItem;
function prohibitWrites() {localStorage.setItem=()=>assert.fail('practice wrote to storage');}
prohibitWrites();
// A title-screen trial must also work before the first character exists.
assert.equal(app.character,null);
const first=new Practice(host,{id:'tuyul',returnTo:'title'});
input.justPressed.add('menu');tick(first,2);
assert.deepEqual(leaves.pop(),['title','tuyul','exit']);
assert.equal(app.character,null);
localStorage.setItem=originalSet;

// Keep a real in-progress save, including a pending level reward.
app.character=makeCharacter('pemburu','Campaign');
app.character.floor=17;
app.character.pendingUpgrade=true;
app.character.inv=[rollItem('jimat',13)];
app.character.runUpgrades=['vigor'];
app.data.stash=[rollItem('baju',7)];
app.data.encounters=['pocong'];
app.data.cakra=[{name:'Previous'}];
app.persist();
const saved=localStorage.getItem(SAVE_KEY),snapshot=JSON.stringify(app.data);
prohibitWrites();
for(const id of ids)for(const cls of Object.keys(CLASSES)) {
  input.reset();
  const g=new Practice(host,{id,returnTo:'hub',cls,gender:'female'});
  assert.ok(g.practice);assert.notEqual(g.app.data,app.data);assert.notEqual(g.char,app.character);
  assert.equal(g.char.cls,cls);
  assert.equal(g.char.gender,'female');
  if(cls==='pesilat')assert.equal(g.char.equipped.weapon,null);
  else assert.ok(canEquip(g.char,g.char.equipped.weapon));
  assert.ok(CLASSES[cls].skills.every(skill=>g.char.skills[skill]===2));
  assert.equal(g.enemies.length,1);
  assert.equal(g.opponent.type,id);
  assert.ok(g.canStand(g.player.x,g.player.y));
  assert.ok(g.canStand(g.opponent.x,g.opponent.y));
  assert.equal(g.pickups.length,0);
  assert.equal(g.char.pendingUpgrade,false);
  assert.equal(g.floor.kind,MONSTERS[id].boss?'lord':'normal');
  const original=g.floor;
  g.nextFloor();assert.equal(g.floor,original);
  input.justPressed.add('inventory');input.justPressed.add('map');tick(g);
  assert.ok(!g.showInv&&!g.showMap);
  g.player.hp-=25;
  input.justPressed.add('potion');tick(g);assert.equal(g.char.potions.obat,1);
  // Real AI must acquire the target and reach its windup without fixtures.
  for(let i=0;i<500 && g.opponent.state!=='wind';i++)tick(g);
  assert.equal(g.opponent.state,'wind',id);
  if(cls==='satria')g.draw(ctx);
  for(let i=0;i<90 && g.opponent.state==='wind';i++)tick(g);
  assert.notEqual(g.opponent.state,'wind',id);
  assert.equal(g.player.useSkill(0),true);
  g.damageEnemy(g.opponent,1e6);
  assert.equal(g.practiceResult,'won');
  assert.equal(g.char.gold,0);assert.equal(g.char.xp,0);assert.equal(g.char.kills,0);
  assert.equal(g.char.bosses,0);assert.equal(g.char.inv.length,0);
  assert.equal(g.pickups.length,0);assert.equal(g.app.data.stash.length,0);
  assert.ok(!g.relicNotice);
  tick(g,71);assert.equal(leaves.length,0);
  tick(g,5);assert.deepEqual(leaves.splice(0),[['hub',id,'won']]);
  assert.equal(JSON.stringify(app.data),snapshot);
}
// A complete fight in each direction without injecting damage or awards.
const ranged=new Practice(host,{id:'tuyul',returnTo:'title',cls:'pemburu'});
input.down.add('attack');
for(let i=0;i<600 && !ranged.practiceResult;i++)tick(ranged);
input.reset();
assert.equal(ranged.practiceResult,'won');
tick(ranged,72);assert.deepEqual(leaves.splice(0),[['title','tuyul','won']]);
const lost=new Practice(host,{id:'rangda',returnTo:'title',cls:'dukun'});
for(let i=0;i<2400 && !lost.practiceResult;i++)tick(lost);
lost.draw(ctx);
assert.equal(lost.practiceResult,'lost');assert.ok(!lost.deathSummary);
tick(lost,72);assert.deepEqual(leaves.splice(0),[['title','rangda','lost']]);
// Exercise the actual scene dispatch and archive return callback.
app.goNow('game',{practice:true,id:'buto_ijo',cls:'satria',returnTo:'hub'});
assert.ok(app.scene instanceof Practice);
input.justPressed.add('menu');tick(app.scene);
assert.equal(app.pendingName,'hub');
assert.deepEqual(app.interface.practiceResult,{id:'buto_ijo',result:'exit'});
assert.equal(JSON.stringify(app.data),snapshot);
assert.equal(localStorage.getItem(SAVE_KEY),saved);
assert.deepEqual(load(),JSON.parse(saved));
console.log('Practice passed: all '+ids.length*Object.keys(CLASSES).length+' class/monster matchups, real windups, combat, win, loss, exit, no campaign mutation or save writes.');
