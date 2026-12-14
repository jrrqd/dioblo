import assert from 'node:assert/strict';
import { MONSTERS } from '../src/data/monsters.js';
import { CODEX } from '../src/data/lore.js';
import { cast, frames, spiritFrame } from '../src/nusantara-art.js';
import { fieldSite,archiveRoster } from '../src/field-guide.js';
import { generateFloor } from '../src/dungeon.js';
import { creatures } from '../src/audio/wilds.js';
import { ACTORS } from '../src/painted.js';
const ids=Object.keys(MONSTERS);
assert.equal(ids.length,26);
assert.deepEqual(new Set(Object.keys(archiveRoster)),new Set(Object.keys(CODEX)));
assert.equal(Object.keys(archiveRoster).length,27);
assert.ok(fieldSite('kumbookarno').ambush && !MONSTERS.kumbookarno);
assert.ok(CODEX.kumbookarno.gameEn.includes('+75%') && CODEX.kumbookarno.game.includes('+75%'));
// Voices cover the complete bestiary. The expansion atlas contains the
// twelve new spirits alongside the original fourteen painted creatures.
assert.deepEqual(new Set(creatures),new Set(ids));
assert.equal(new Set(cast.flat()).size,12);
assert.ok(cast.flat().every(id=>ids.includes(id)));
for(const id of ids) {
  assert(ACTORS[id],id);
  const site=fieldSite(id);
  assert(site,id);
  for(const key of ['region','lore','english','game','gameEn'])assert(CODEX[id][key]?.trim(),id+' '+key);
  if(site.fixed)for(let seed=1;seed<=10;seed++){
    const f=generateFloor(site.floor,seed);
    assert(f.monsters.some(m=>m.type===id),id);
  }
}
for(const [i,id] of cast.flat().entries()) {
  const a=ACTORS[id];
  assert.equal(a.spirit,i);
  for(const [col,state,face] of [[0,'idle'],[1,'walk'],[2,'idle',{x:-1,y:-1}],[3,'attack']]){
    const p=spiritFrame(a,{},id,state,4,false,face,195);
    assert.deepEqual([p.sourceX,p.sourceY,p.sw,p.sh],frames[i][col]);
    assert(p.dw<=195.001 && p.dh<=195.001);
  }
}
console.log('27 bilingual records, all scheduled habitats, 48 expansion frames and 26 voices checked.');

// Migrate a pre-expansion save and score a kill before the enemy aggro check.
const {installDom}=await import('./dom-stub.mjs');
installDom();
const {SAVE_KEY}=await import('../src/config.js');
const {load,recordRun}=await import('../src/save.js');
const {makeCharacter}=await import('../src/classes.js');
const old={v:1,character:makeCharacter('satria','Aruna'),stash:[],cakra:[],settings:{}};
localStorage.setItem(SAVE_KEY,JSON.stringify(old));
const {app}=await import('../src/main.js');
app.data=load();
assert.deepEqual(app.data.defeated,[]);
app.goNow('game',{depth:2,seed:314});
const ghost=app.scene.enemies.find(e=>e.type==='kuntilanak');
assert(ghost);
ghost.damage(1e6);
assert.deepEqual(load().defeated,['kuntilanak']);
assert.deepEqual(load().encounters,['kuntilanak']);
recordRun({cls:'satria',name:'Aruna',deepest:2});
assert.equal(load().character,null);
assert.deepEqual(load().defeated,['kuntilanak']);
console.log('Legacy migration, ranged discovery, first victory and post-death seal verified.');
