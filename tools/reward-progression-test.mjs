import assert from 'node:assert/strict';
import { installDom } from './dom-stub.mjs';
installDom();
const {app}=await import('../src/main.js');
const {makeCharacter}=await import('../src/classes.js');
const {Pickup}=await import('../src/entities/pickup.js');
const {BASE_ITEMS,rollItem,charStats,generateDrop,generateChestDrop,canEquip}=await import('../src/items.js');
const {mulberry32}=await import('../src/dungeon.js');
const {drawDropLight,rewardIcon}=await import('../src/reward-art.js');
const {setLanguage}=await import('../src/i18n.js');

const rng=mulberry32(1234);
const classes=['satria','pemburu','dukun','pesilat'];
let sampleCount=0;
const seen=new Set();
for(const cls of classes){
  for(const depth of [1,2,3,11,12,20,40,60]){
    for(let i=0;i<160;i++){
      const item=generateDrop(depth,rng,cls);
      assert.ok(BASE_ITEMS[item.base].levelReq<=depth);
      assert.ok(item.affixes.every(a=>Number.isFinite(a.value)));
      assert.ok(rewardIcon(item),item.base);
      seen.add(item.base);
      sampleCount++;
    }
  }
}
assert.equal(seen.size,Object.keys(BASE_ITEMS).length);
// Floor population and proximity collection use the same reward as the chest table.
for(const cls of classes) {
  const ch=makeCharacter(cls,'Nara');
  app.character=ch;
  app.goNow('game',{depth:12,seed:20});
  const scene=app.scene;
  const chest=scene.floor.items.find(o=>o.chest);
  assert.ok(chest);
  const pickup=scene.pickups.find(p=>p.kind==='item' && p.x===chest.x+.5 && p.y===chest.y+.5);
  assert.ok(pickup);
  assert.notEqual(pickup.item.rarity,'putih');
  assert.ok(canEquip(ch,pickup.item));
  assert.ok(!ch.equipped[pickup.item.slot]);
  scene.player.x=pickup.x;scene.player.y=pickup.y;
  pickup.update(1/60);
  assert.ok(ch.inv.includes(pickup.item));
}
const chestRarities=new Set();
let treasureCount=0;
for(const cls of classes){
  const ch=makeCharacter(cls,'Ayu');
  for(const floor of [1,3,12,25,40]){
    for(let i=0;i<64;i++){
      const gift=generateChestDrop(floor,ch,rng);
      assert.ok(canEquip(ch,gift));
      assert.ok(!ch.equipped[gift.slot]);
      assert.ok(BASE_ITEMS[gift.base].levelReq<=floor);
      chestRarities.add(gift.rarity);
      treasureCount++;
    }
  }
}
assert.deepEqual([...chestRarities].sort(),['biru','kuning','merah']);
// A fully dressed hero can also claim chest rewards.
const dressed=makeCharacter('satria','Jati');
for(const base of ['keris','tameng','baju','celana','topi','kalung','cincin']) {const item=rollItem(base,12,rng,'putih');dressed.equipped[item.slot]=item;}
assert.ok(canEquip(dressed,generateChestDrop(12,dressed,rng)));
function pickSequence(seed) {
  const next=mulberry32(seed);
  return Array.from({length:512},()=>{
    const {uid,...roll}=generateDrop(12,next,'satria');
    return roll;
  });
}
assert.deepEqual(pickSequence(98765),pickSequence(98765));

const plain=base=>rollItem(base,12,()=>.99,'putih');
function emptyHero(cls) {
  const ch=makeCharacter(cls,'Jati');
  for(const slot in ch.equipped)ch.equipped[slot]=null;
  return ch;
}
function wear(ch,...bases){
  for(const base of bases){
    const gear=plain(base);
    ch.equipped[gear.slot]=gear;
  }
}
const warrior=emptyHero('satria');
const bare=charStats(warrior);
wear(warrior,'baju','keris');
warrior.equipped.weapon.affixes.push({kind:'prefix',name:'Tajam',stat:'dmgFlat',value:6});
const equipped=charStats(warrior);
assert.equal(equipped.armor-bare.armor,BASE_ITEMS.baju.armor);
assert.equal(equipped.dmgMin,BASE_ITEMS.keris.dmg[0]+6);
assert.equal(equipped.dmgMax,BASE_ITEMS.keris.dmg[1]+6);

wear(warrior,'keris_gelap','kalung_gelap');assert.equal(charStats(warrior).dmgPct,20);
wear(warrior,'baju_gelap');assert.equal(charStats(warrior).dmgPct,35);
assert.equal(charStats(warrior).atkSpeed,1.15);
wear(warrior,'baju');assert.equal(charStats(warrior).dmgPct,20);
const hunter=emptyHero('pemburu');wear(hunter,'sumpit');
assert.equal(charStats(hunter).atkSpeed,1.6);
wear(hunter,'panah_rimba','baju_rimba','sandal_rimba');
app.character=hunter;app.goNow('game',{depth:12,seed:3601});
let g=app.scene;
g.projectiles=[];
g.playerAttack(g.player,{x:1,y:0});
assert.equal(g.projectiles.length,3);
assert.equal(g.player.stats.setBonuses.length,1);
assert.equal(g.player.stats.setBonuses[0].count,3);
assert.equal(g.player.stats.atkSpeed,BASE_ITEMS.panah_rimba.atkSpeed*1.3);

const mystic=emptyHero('dukun');
const baseMana=charStats(mystic).maxMana;
wear(mystic,'tongkat_ro','kalung_ro','cincin_ro');
mystic.skills.teluk=1;
app.character=mystic;app.goNow('game',{depth:12,seed:73});
g=app.scene;
assert.equal(g.player.stats.maxMana,Math.round(baseMana*1.5));
assert.equal(g.player.stats.resAll,30);
g.player.useSkill(1);
assert.equal(g.player.skillCds.teluk,4);
g.player.mana=g.player.stats.maxMana-3;
assert.ok(g.drink('bai'));assert.equal(g.player.mana,g.player.stats.maxMana);
mystic.equipped.ring=null;g.player.refreshStats();
assert.equal(g.player.mana,g.player.stats.maxMana);
assert.equal(g.player.stats.maxMana,Math.round(baseMana*1.25));
assert.equal(g.player.stats.resAll,15);
assert.equal(g.player.stats.cdr,0);
// Equipping HP expands the maximum without healing; taking it off clamps.
const hpCap=g.player.stats.maxHp;
wear(mystic,'cincin');
mystic.equipped.ring.affixes=[{stat:'hpFlat',value:36}];
g.player.refreshStats();assert.equal(g.player.stats.maxHp,hpCap+36);
assert.equal(g.player.hp,hpCap);assert.ok(g.drink('obat'));
assert.equal(g.player.hp,hpCap+36);
mystic.equipped.ring=null;g.player.refreshStats();
assert.equal(g.player.stats.maxHp,hpCap);assert.equal(g.player.hp,hpCap);
g.char.inv=Array.from({length:20},()=>plain('baju'));
const loot=new Pickup(g,{x:g.player.x,y:g.player.y,kind:'item',item:plain('cincin_ro')});
const coin=new Pickup(g,{x:g.player.x,y:g.player.y,kind:'gold',value:17});
g.pickups=[loot,coin];g.enemies=[];
const gold=g.char.gold;
const collect=g.collect.bind(g);
let gearAttempts=0;
g.collect=pickup=>{if(pickup.kind==='item')gearAttempts++;return collect(pickup);};
for(let i=0;i<600;i++){
  loot.update(1/60);coin.update(1/60);
}
assert.equal(gearAttempts,1);
assert.equal(loot.dead,false);
assert.equal(coin.dead,true);
assert.equal(g.char.gold,gold+17);
const ctx=document.createElement('canvas').getContext('2d');
const inscriptions=[];
ctx.fillText=value=>inscriptions.push(value);
setLanguage('en');drawDropLight(ctx,g);
assert.ok(inscriptions.includes('Bag full'));
setLanguage('id');drawDropLight(ctx,g);assert.ok(inscriptions.includes('Tas penuh'));
const warned=inscriptions.length;
g.enemies=[{state:'wind',x:g.player.x+1,y:g.player.y}];drawDropLight(ctx,g);
assert.equal(inscriptions.length,warned);
g.char.inv.pop();loot.update(1/60);assert.equal(loot.dead,true);
assert.equal(g.char.inv.at(-1),loot.item);
assert.equal(gearAttempts,2);
console.log(sampleCount+' loot rolls, '+treasureCount+' class-fit chest rolls, seeded reproducibility, all base icons, armour, weapon speed and damage, three set tiers, combat projectiles and cooldowns, one full-bag notification, exact pickup accounting, and bilingual proximity labels passed.');
