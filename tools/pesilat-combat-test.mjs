// Exercise the gameplay path with a real Player, Enemy, skill UI and floor.
// No mock damage functions. Large HP targets isolate each stage of the chain.
import assert from 'node:assert/strict';
import { installDom } from './dom-stub.mjs';
installDom();
const {app}=await import('../src/main.js');
const {CLASSES,makeCharacter,randomName}=await import('../src/classes.js');
const {rhythmValue}=await import('../src/pesilat-hud.js');
const {SKILLS,skillsForClass}=await import('../src/skills.js');
const {SKILL_TEXT}=await import('../src/data/skills_text.js');
const {CLASS_LORE}=await import('../src/data/lore.js');
const {FLOOR,WALL,mulberry32}=await import('../src/dungeon.js');
const {Enemy}=await import('../src/entities/enemy.js');
const {Player}=await import('../src/entities/player.js');
const {generateDrop,canEquip,rollItem,charStats,BASE_ITEMS}=await import('../src/items.js');
const {offers,grantUpgrade}=await import('../src/run-upgrades.js');
const {setLanguage,t}=await import('../src/i18n.js');
await import('../src/locales/en.js');
const cls=CLASSES.pesilat;
const samples=[];
Math.random=mulberry32(84);
for(const id of Object.keys(CLASSES)) {
  assert.equal(makeCharacter(id,'Test').gender,'male');
  assert.equal(makeCharacter(id,'Test','female').gender,'female');
  assert.equal(makeCharacter(id,'Test','other').gender,'male');
  assert.ok(randomName(id,'female'));
}
const hero=makeCharacter('pesilat','Laras','female');
assert.equal(hero.equipped.weapon,null);
assert.equal(hero.equipped.offhand,null);
assert.equal(hero.equipped.chest.base,'baju');
assert.equal(hero.equipped.legs.base,'celana');
assert.notEqual(hero.equipped.chest.uid,hero.equipped.legs.uid);
assert.deepEqual(hero.skills,{rentak_empat:1,gema_telapak:1});
assert.deepEqual(cls.skills.map(id=>SKILLS[id].unlockAt),[1,4,9,14,20]);
assert.equal(skillsForClass('pesilat').length,7);
assert.ok(charStats({...hero,level:12}).dmgMin>charStats(hero).dmgMin);
const weapon=rollItem('gada',1,Math.random,'putih');
assert.ok(weapon);assert.equal(canEquip(hero,weapon),false);
assert.deepEqual(charStats({...hero,equipped:{...hero.equipped,weapon}}),charStats(hero));
for(let depth=1;depth<=60;depth++)for(let i=0;i<12;i++) {
  const drop=generateDrop(depth,Math.random,hero.cls);
  assert.ok(canEquip(hero,drop),drop.base);
  assert.ok(BASE_ITEMS[drop.base].levelReq<=depth,drop.base);
  assert.ok(!['weapon','offhand'].includes(drop.slot));
}
setLanguage('en');
for(const s of skillsForClass('pesilat')) {
  assert.equal(SKILL_TEXT[s.id].name,s.name);
  assert.notEqual(t(s.name),s.name);
  assert.notEqual(t(SKILL_TEXT[s.id].desc),SKILL_TEXT[s.id].desc);
}
for(const v of Object.values(CLASS_LORE.pesilat))assert.notEqual(t(v),v);
for(const up of offers(hero))assert.notEqual(t(up.desc),up.desc);
setLanguage('id');
app.character=hero;
app.goNow('game',{depth:1,seed:552});
const g=app.scene,input=app.input;
const sounds=[];
g.audio.play=(name)=>sounds.push(name);
let p;
const dt=1/60;
function reset() {
  input.reset();input.mouse.inside=false;
  g.floor={w:32,h:32,tiles:new Uint8Array(32*32).fill(FLOOR),stairs:{x:1,y:1},kind:'normal'};
  g.enemies=[];g.pickups=[];g.projectiles=[];g.combatVfx.reset();
  g.char.runUpgrades=[];g.char.pendingUpgrade=false;
  for(const id of cls.skills)g.char.skills[id]=1;
  p=g.player=new Player(g,g.char);
  p.x=12.5;p.y=12.5;p.stats.dmgMin=p.stats.dmgMax=10;p.stats.critChance=0;
  sounds.length=0;
}
function spawn(x,y=12.5,type='pocong') {
  const e=new Enemy(g,{type,x:12,y:12});
  e.x=x;e.y=y;e.hp=e.maxHp=500;e.armor=0;g.enemies.push(e);return e;
}
function tick(n=1) {
  for(let i=0;i<n;i++){p.update(input,dt);input.endFrame();}
}
function events(move) {return g.combatVfx.events.filter(e=>e.move===move);}
function cast(i) {
  assert.ok(p.useSkill(i));
  const mana=p.mana;
  assert.equal(p.useSkill(i),false);
  assert.equal(p.mana,mana);
}
reset();
const back=spawn(11.5),front=spawn(13.5);
p.mana=0;input.down.add('attack');
for(let i=1;i<=64;i++) {
  tick();
  if(samples.length<events('strike').length)samples.push(i);
}
assert.deepEqual(events('strike').map(e=>e.stage),[1,2,3,4]);
assert.deepEqual(sounds.filter(s=>s.startsWith('silat')),['silat1','silat2','silat3','silat4']);
assert.ok(front.hp<back.hp && back.hp===485);
assert.equal(p.combo,0);assert.equal(rhythmValue(p),4);assert.ok(p.mana>=5 && p.mana<6);
assert.ok(samples[3]-samples[2]>samples[2]-samples[1]);
reset();
input.down.add('attack');tick(70);
assert.ok(events('strike').every(e=>e.stage===1 && !e.hit));
assert.equal(p.combo,0);
spawn(13.5);tick(13);
input.reset();tick(80);assert.equal(p.combo,0);
reset();
g.floor.tiles[12*32+13]=WALL;
const hidden=spawn(13.7),clear=spawn(12.5,13.9);
input.down.add('attack');tick(6);
assert.equal(hidden.hp,500);assert.ok(clear.hp<500,'nearest hidden enemy stole aim');
reset();
let e=spawn(15.5);
cast(0);
p.x=10.5;tick(19);assert.equal(e.hp,500);
tick();assert.equal(e.hp,483);
assert.deepEqual(events('gema_telapak').map(v=>[v.stage,v.x]),[[1,15.5],[2,15.5]]);
reset();
e=spawn(15.5);cast(0);e.y+=2;tick(20);assert.equal(e.hp,500);
reset();
const first=spawn(13),second=spawn(14.25),third=spawn(16.5);
g.floor.tiles[12*32+15]=WALL;
cast(1);
assert.ok(p.x>first.x && p.x<second.x && g.canStand(p.x,p.y,p),
  'mist reforms between enemies when the wall leaves no room behind the second');
assert.equal(first.hp,488);assert.equal(second.hp,488);assert.equal(third.hp,500);
assert.equal(p.hurt(100,0,0),false);
assert.ok(Math.abs(events('langkah_kabut')[0].radius-(p.x-12.5))<1e-6);
reset();
e=spawn(13.5);cast(2);
const prior=p.mana;
assert.equal(p.hurt(120,13,12),false);assert.equal(p.hp,p.stats.maxHp);
assert.equal(p.mana,prior+4);assert.equal(p.combo,3);assert.equal(rhythmValue(p),3);
assert.equal(e.hp,500);
tick();assert.ok(e.hp<500);assert.equal(p.silatGuard,0);
assert.deepEqual(events('cermin_batin').map(e=>e.stage),[1,2]);
input.down.add('attack');tick(10);assert.equal(events('strike')[0].stage,4);
input.reset();tick(12);assert.ok(p.hurt(5,13,12)>0);
reset();cast(2);tick(41);assert.ok(p.hurt(5,13,12)>0);
reset();
e=spawn(15.6);
const boss=spawn(12.5,15.5,'buto_ijo'),winding=spawn(9.5),rooted=spawn(12.5,9.5);
winding.state='wind';rooted.rootT=2;
cast(3);assert.ok(e.x<14.65);
assert.equal(boss.y,15.5);assert.equal(winding.x,9.5);assert.equal(rooted.y,9.5);assert.equal(e.hp,500);
tick(23);assert.equal(e.hp,479);
reset();
const inner=spawn(13.5),middle=spawn(15.4),outer=spawn(16.35),far=spawn(16.6);
cast(4);p.x=19.5;
tick(22);assert.equal(inner.hp,500);tick();assert.equal(inner.hp,487);
assert.equal(middle.hp,500);tick(23);assert.equal(middle.hp,483);
assert.equal(outer.hp,500);tick(23);assert.equal(outer.hp,480);
assert.equal(far.hp,500);assert.equal(p.silatQueue.length,0);
assert.deepEqual(events('gong_langit').map(e=>e.stage),[0,1,2,3]);
assert.equal(sounds.filter(s=>s==='silatPulse').length,3);
reset();
g.floor.tiles[12*32+13]=WALL;e=spawn(14.5);cast(4);tick(90);assert.equal(e.hp,500);
reset();
p.mana=0;assert.equal(p.useSkill(0),false);assert.equal(p.skillCds.gema_telapak,undefined);
p.mana=30;p.char.skills.gema_telapak=5;cast(0);
assert.ok(p.skillCds.gema_telapak<SKILLS.gema_telapak.cd);
p.char.pendingUpgrade=true;assert.ok(grantUpgrade(g,'wide'));
input.down.add('attack');spawn(14.2);tick(7);assert.ok(events('strike')[0].hit);
// Isolate 30 seconds of Spirit income with no kills, leveling, potions or
// defensive gear. Sustain the first skill at its normal cadence, then compare
// to whiffing at the same cadence with exactly the same starting reserves.
const budgets=[];
for(const connect of [false,true]) {
  reset();p.mana=7;
  const foe=spawn(connect?13.5:19.5);foe.hp=foe.maxHp=10000;
  input.down.add('attack');
  let casts=0;
  for(let frame=0;frame<1800;frame++) {
    if(!p.skillCds.gema_telapak && p.mana>=7) {
      assert.ok(p.useSkill(0));casts++;
    }
    tick();
  }
  budgets.push({connect,casts,reserve:Math.round(p.mana)});
}
assert.ok(budgets[1].casts>=12 && budgets[0].casts<=5);
console.log('30-second Spirit budget:',budgets);
reset();
cast(2);cast(4);assert.ok(p.silatQueue.length);
g.nextFloor();assert.equal(p.silatQueue.length,0);assert.equal(p.silatGuard,0);
assert.equal(p.pendingAttack,null);assert.equal(p.combo,0);
assert.equal(g.char.gender,'female');
let record;
g.app.recordRun=run=>{record=run;};
g.finishDeath();assert.equal(record.gender,'female');
console.log('Pesilat passed: four beats on frames',samples,'five skills, counter timing, cover, 720 wearable drops, upgrades, bilingual lore, floor reset and run summary.');
