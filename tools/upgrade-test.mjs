import assert from 'node:assert/strict';
import { installDom } from './dom-stub.mjs';
installDom();
const { app }=await import('../src/main.js');
const { makeCharacter }=await import('../src/classes.js');
const { rollItem }=await import('../src/items.js');
const { Pickup }=await import('../src/entities/pickup.js');
const { grantUpgrade, upgradeValue }=await import('../src/run-upgrades.js');
const { load }=await import('../src/save.js');
const { Input }=await import('../src/input.js');
app.character=makeCharacter('satria','Uji');app.goNow('game',{seed:42,depth:2});
const g=app.scene;
g.char.inv=Array.from({length:20},()=>rollItem('baju',1));
const loot=new Pickup(g,{x:g.player.x,y:g.player.y,kind:'item',item:rollItem('keris',1)});
loot.update(1/60);assert.equal(loot.dead,false);assert.equal(g.char.inv.length,20);
g.char.inv.pop();loot.update(1.1);assert.equal(loot.dead,true);assert.equal(g.char.inv.length,20);
const item=g.char.inv[19];g.dropInventory(item);assert.equal(g.char.inv.length,19);assert.equal(g.pickups.at(-1).item,item);
g.nextFloor();assert.equal(g.char.pendingUpgrade,true);assert.equal(g.depth,3);
assert.equal(grantUpgrade(g,'wide'),true);assert.equal(grantUpgrade(g,'wide'),false);assert.equal(upgradeValue(g.char,'wide'),0.25);
assert.deepEqual(load().character.runUpgrades,['wide']);
g.char.pendingUpgrade=true;grantUpgrade(g,'finisher');g.char.pendingUpgrade=true;grantUpgrade(g,'vigor');g.char.pendingUpgrade=true;assert.equal(grantUpgrade(g,'wide'),false);
// Potions consume only when they restore a resource.
g.player.hp=10;const potions=g.char.potions.obat;assert.equal(g.drink('obat'),true);assert.equal(g.player.hp,55);assert.equal(g.char.potions.obat,potions-1);g.player.hp=g.player.stats.maxHp;assert.equal(g.drink('obat'),false);
// Holding attack produces repeated strikes, releasing stops them.
let attacks=0;g.player.game.playerAttack=()=>attacks++;
app.input.down.add('attack');for(let i=0;i<120;i++)g.player.update(app.input,1/60);
assert.ok(attacks>=3);app.input.reset();for(let i=0;i<20;i++)g.player.update(app.input,1/60);const stopped=attacks;for(let i=0;i<60;i++)g.player.update(app.input,1/60);assert.equal(attacks,stopped);
// Each touch owns its action; cancelling one cannot release another.
const input=new Input(document.getElementById('screen'));input.pressPointer(10,'attack');input.pressPointer(11,'dash');input.releasePointer(11);assert.equal(input.isDown('attack'),true);assert.equal(input.isDown('dash'),false);input.reset();assert.equal(input.isDown('attack'),false);
// Death records history and erases the live character, preserving stash.
app.data.stash=[item];app.persist();g.lastDamageSource='Pocong';g.die();assert.equal(app.character,null);assert.equal(load().character,null);assert.equal(load().stash.length,1);assert.equal(load().cakra[0].cause,'Pocong');
console.log('Upgrade regression tests passed: full inventory, recovery, drop, choices, save, hold attack, pointer ownership, death.');
const {offers,upgradePreview}=await import('../src/run-upgrades.js');
for(const cls of ['pesilat','satria','pemburu','dukun']){
  const ch=makeCharacter(cls,'Solo');
  for(const offer of offers(ch)){
    ch.runUpgrades=[];
    for(let i=0;i<3;i++){
      const {after,before}=upgradePreview(ch,offer,true);
      assert.notEqual(after,before);
      ch.runUpgrades.push(offer.id);
      assert.equal(upgradePreview(ch,offer,true).before,after);
    }
  }
}
