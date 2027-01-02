import assert from 'node:assert/strict';
import { installDom } from './dom-stub.mjs';
installDom();
const { app } = await import('../src/main.js');
const { makeCharacter } = await import('../src/classes.js');
const { charStats, rollItem } = await import('../src/items.js');
const { BLESSING_FLAVOR } = await import('../src/data/flavor.js');
const { setFontScale } = await import('../src/ui.js');
app.character = makeCharacter('satria', 'Regression');
app.goNow('hub');
const hub = app.scene;
hub.char.hp = 1; hub.char.mana = 0;
hub.openPanel('meditasi'); hub.layoutPanel();
assert.equal(hub.char.hp, charStats(hub.char).maxHp);
assert.equal(hub.char.mana, charStats(hub.char).maxMana);
assert.ok(hub.buttons.some(b => b.label === 'Selesai'));
hub.buttons.find(b => b.label === 'Selesai').action();
assert.equal(hub.panel, null);
for (const scale of [1, 1.3, 1.6]) {
 setFontScale(scale);
 hub.openPanel('kiai'); hub.blessingOptions = ['darah_flow','pelars','kulit_keras']; hub.layoutPanel();
 for (const offer of hub._lay.offers) assert.equal(offer.lines.join(' '), BLESSING_FLAVOR[offer.bid]);
 hub.handlePanelInput({pressed:()=>false,mouse:{x:0,y:0},wheel:10000});
 assert.equal(hub.blessingScroll,hub.blessingMaxScroll);
 hub.layoutPanel();
 assert.equal(hub._lay.offers.length,3);
 for(const {action,lines} of hub._lay.offers){
   assert.ok(action.y>=74 && action.y+action.h<=254);
   assert.ok(lines.length<=3 && action.h>=38);
 }
 hub.openPanel('gema');
 hub.handlePanelInput({pressed:()=>false,mouse:{x:0,y:0},wheel:10000});
 assert.equal(hub.codexScroll,hub.codexMaxScroll());
 hub.handlePanelInput({pressed:()=>false,mouse:{x:0,y:0},wheel:-10000});
 assert.equal(hub.codexScroll,0);
}
setFontScale(1);
app.goNow('game',{seed:42,depth:2});const g=app.scene;
const item=rollItem('baju',1);g.char.inv.push(item);g.dropInventory(item);const pick=g.pickups.at(-1);
const start={x:pick.x,y:pick.y};
for(let i=0;i<600;i++){ pick.magnet=true;pick.update(1/60); }
assert.equal(pick.dead,false);assert.ok(!g.char.inv.includes(item));
g.player.x+=0.4;pick.update(10);assert.equal(pick.x,start.x);assert.equal(pick.y,start.y);
g.char.inv=Array.from({length:20},()=>rollItem('baju',1));g.recoverDroppedItem();assert.equal(pick.dead,false);
g.char.inv.pop();g.recoverDroppedItem();assert.equal(pick.dead,true);assert.ok(g.char.inv.includes(item));
console.log('Bugfix regression passed: meditation, full blessing descriptions, scroll bounds at 3 font sizes, discarded loot stationary/manual recovery/full bag.');
