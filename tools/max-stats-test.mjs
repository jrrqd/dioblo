import assert from 'node:assert/strict';
import { installDom } from './dom-stub.mjs';installDom();
const { app }=await import('../src/main.js');
const { makeCharacter, CLASSES }=await import('../src/classes.js');
const { charStats }=await import('../src/items.js');
const { load }=await import('../src/save.js');
app.character=makeCharacter('satria','Existing');app.character.gold=321;
app.goNow('title');const title=app.scene;title.settingsOpen=true;
function clickToggle(){const b=title.maxStatsButton;title.update({mouse:{inside:true,x:b.x+b.w/2,y:b.y+b.h/2},clicked:true,pressed:()=>false});}
clickToggle();assert.equal(app.character.level,60);assert.equal(app.character.gold,321);assert.equal(load().settings.unlockMaxStats,true);
assert.ok(title.maxStatsButton.y+title.maxStatsButton.h<title.setRect.y+title.setRect.h);
for(const id of Object.keys(CLASSES)){
 app.character=makeCharacter(id,'Max');const ch=app.character,cls=CLASSES[id];
 assert.equal(ch.level,60);assert.deepEqual(ch.stats,{daya:60,vitalitas:60,fokus:60});
 for(const skill of [...cls.startSkills,...cls.skills,cls.passive])assert.equal(ch.skills[skill],5);
 assert.equal(ch.hp,charStats(ch).maxHp);assert.equal(ch.mana,charStats(ch).maxMana);
 assert.equal(load().character.level,60);
}
clickToggle();assert.equal(load().settings.unlockMaxStats,false);assert.equal(app.character.level,60);
app.character=makeCharacter('satria','Normal');assert.equal(app.character.level,1);assert.equal(app.character.stats.daya,0);
app.character=null;clickToggle();assert.equal(app.character,null);
console.log('Max stats passed: title hit target, all classes/skills/attributes, full resources, save persistence, existing inventory/gold preservation and disabling.');
