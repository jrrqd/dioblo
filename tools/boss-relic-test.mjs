import assert from 'node:assert/strict';
import {installDom} from './dom-stub.mjs';
installDom();
const {app}=await import('../src/main.js');
const {makeCharacter}=await import('../src/classes.js');
const {Enemy}=await import('../src/entities/enemy.js');
const {MONSTERS}=await import('../src/data/monsters.js');
const {load}=await import('../src/save.js');
const {itemName,canEquip,charStats,rollItem}=await import('../src/items.js');
const {drawRelicNotice}=await import('../src/boss-relics.js');
const {setLanguage}=await import('../src/i18n.js');

// Capture the actual inventory's Equip button using the headless DOM.
const create=document.createElement.bind(document);
document.createElement=tag=>{
  const el=create(tag);
  el.dataset={};
  el.addEventListener=(name,fn)=>{if(name==='click')el.click=fn;};
  return el;
};
const ui=app.interface;
const ctx=create('canvas').getContext('2d');
const bosses=Object.values(MONSTERS).filter(def=>def.boss);
const seen=new Set();
for(const boss of bosses) {
  app.character=makeCharacter('satria','Uji');
  app.goNow('game',{depth:boss.id==='rangda'?15:5,seed:123});
  const g=app.scene;
  const e=new Enemy(g,{type:boss.id,lord:true,...g.floor.entrance});
  e.damage(1e6);e.damage(1e6);
  const saved=load();
  assert.equal(saved.character.bosses,1);
  assert.equal(saved.character.inv.length,1);
  const item=saved.character.inv[0];
  assert.equal(item.relicOf,boss.id);
  assert.equal(item.rarity,'merah');
  assert.ok(itemName(item).includes(boss.name));
  assert.equal(g.relicNotice.name,itemName(item));
  assert.ok(!g.relicNotice.stashed);
  assert.ok(g.pickups.some(pk=>pk.item && !pk.item.relicOf),'ordinary floor loot retained');
  seen.add(itemName(item));
  for(const cls of ['satria','dukun','pemburu'])assert.ok(canEquip(makeCharacter(cls,'Uji'),item));
  for(const language of ['en','id']) {
    setLanguage(language);
    const lines=[];ctx.fillText=line=>lines.push(line);
    drawRelicNotice(ctx,g.relicNotice);
    assert.equal(lines[1],itemName(item));assert.ok(lines[0].includes(language==='en'?'BAG':'TAS'));
  }
  app.data=saved;
  app.goNow('game',{depth:g.depth,seed:123});
  const before=charStats(app.character);
  ui.panel=document.createElement('div');
  ui.inventory(app.scene);
  const row=ui.panel.children.find(el=>el.className==='inventory-list').children[0];
  row.children.find(el=>el.className==='item-actions').children.find(el=>el.dataset.i18n==='Pasang').click();
  const reloaded=load().character;
  assert.equal(reloaded.inv.length,0);
  assert.deepEqual(reloaded.equipped[item.slot],item);
  const after=charStats(reloaded);
  for(const a of item.affixes) {
    const key=({hpFlat:'maxHp',manaFlat:'maxMana'})[a.stat]||a.stat;
    assert.ok(after[key]>before[key],boss.name+' '+key);
  }
}
assert.equal(seen.size,bosses.length);
const g=app.scene;
g.char.inv=Array.from({length:20},()=>rollItem('baju',2));
const ids=g.char.inv.map(item=>item.uid);
app.data.stash=[rollItem('jimat',2)];
const old=app.data.stash[0].uid;
const enemy=new Enemy(g,{type:'buto_ijo',lord:true,...g.floor.entrance});
enemy.damage(1e6);
const saved=load();
assert.deepEqual(saved.character.inv.map(item=>item.uid),ids);
assert.equal(saved.stash[0].relicOf,'buto_ijo');
assert.equal(saved.stash[1].uid,old);
assert.ok(g.relicNotice.stashed);
const previous=g.depth;
g.nextFloor();
assert.equal(g.depth,previous+1);
assert.equal(load().stash[0].uid,saved.stash[0].uid);
console.log('All '+bosses.length+' boss relics passed: ordinary loot, bilingual notices, save/load, inventory equip, stat changes and full-bag stash fallback.');
