// Fresh characters in full generated campaigns. The policy reads positions to
// find a route, but never changes health, spawns, loot, cooldowns or location.
import assert from 'node:assert/strict';
import {walkingMap} from './walking-map.mjs';
import {installDom} from './dom-stub.mjs';
installDom();
const {app}=await import('../src/main.js');
const {makeCharacter}=await import('../src/classes.js');
const {mulberry32}=await import('../src/dungeon.js');
const {stepToward}=await import('../src/pathing.js');
const {clearLane}=await import('../src/creature-tactics.js');
const {grantUpgrade}=await import('../src/run-upgrades.js');
const {canEquip}=await import('../src/items.js');
const {load}=await import('../src/save.js');
const input=app.input;
const vec={x:0,y:0,strength:0};
input.moveVector=()=>vec;
function role(seed,style,gender) {
  localStorage.clear();
  app.data=load();assert.equal(app.data.settings.unlockMaxStats,false);
  Math.random=mulberry32(seed);
  app.character=makeCharacter('pesilat','Uji',gender);
  app.goNow('game',{depth:1,seed});
  const g=app.scene,p=g.player,ch=g.char;
  assert.equal(ch.level,1);assert.deepEqual(ch.skills,{rentak_empat:1,gema_telapak:1});
  assert.deepEqual(ch.stats,{daya:0,vitalitas:0,fokus:0});
  assert.equal(p.hp,99);assert.equal(p.mana,58);
  input.reset();input.down.add('attack');
  let rows=[],hits=0,casts=0,spent=0,potions=0,next=null,prev=null,age=0,loss=0;
  let currentDepth=0,startKills=0,startGold=0,startItems=0,tickStart=0,lowest=Infinity;
  for(let tick=0;tick<60*500;tick++){
    if(p.dead)break;
    if(g.depth!==currentDepth){
      if(currentDepth)rows.push({floor:currentDepth,time:+((tick-tickStart)/60).toFixed(1),kills:ch.kills-startKills,level:ch.level,
        gold:ch.gold-startGold,items:ch.inv.length-startItems,hits,casts,healthPotions:potions,spiritPotions:spent,lowestHp:lowest});
      if(g.depth===4)break;
      currentDepth=g.depth;startKills=ch.kills;startGold=ch.gold;startItems=ch.inv.length;
      tickStart=tick;hits=casts=spent=potions=0;lowest=p.hp;next=prev=null;
      if(ch.pendingUpgrade)assert.ok(grantUpgrade(g,'wide'));
    }
    // Travel fights what lies on the path. Hunt seeks at most eight opponents
    // per floor, taking nearby visible drops after each skirmish.
    const stair=g.floor.stairs;
    const closest=g.nearestEnemy(p.x,p.y,120);
    const range=closest?Math.hypot(closest.x-p.x,closest.y-p.y):Infinity;
    const hunting=style==='hunt'&&ch.kills-startKills<8;
    const foe=closest&&(hunting||range<3.1)?closest:null;
    const loot=!foe&&g.pickups.find(item=>!item.dead && item.kind==='item' &&
      Math.hypot(item.x-p.x,item.y-p.y)<2.1 && ch.inv.length<20);
    const goal=foe||loot||stair;
    const gx=goal.x+(goal===stair?.5:0),gy=goal.y+(goal===stair?.5:0);
    const direct=clearLane(g.floor,p.x,p.y,gx,gy);
    const stationary=foe&&direct&&range<1.05;
    if(goal!==prev||++age>=12||!next||Math.hypot(next.x-p.x,next.y-p.y)<.1){
      prev=goal;age=0;
      const d=Math.hypot(gx-p.x,gy-p.y);
      const map=walkingMap(g);
      if(d<3.4&&direct&&clearLane(map,p.x,p.y,gx,gy))next={x:gx,y:gy};
      else {
        const step=stepToward(map,p.x,p.y,gx,gy,4500);
        next=step?{x:step.x+.5,y:step.y+.5}:{x:gx,y:gy};
      }
    }
    let wx=next.x-p.x,wy=next.y-p.y;
    const length=Math.hypot(wx,wy)||1;
    vec.x=(wx-wy)/(Math.SQRT2*length);vec.y=(wx+wy)/(Math.SQRT2*length);
    vec.strength=stationary?0:Math.min(1,length*8);
    if(stationary)vec.x=vec.y=0;
    if(foe&&direct&&range<4.55&&!p.skillCds.gema_telapak&&p.mana>=7)input.justPressed.add('skill1');
    if(p.hp<p.stats.maxHp*.48 && ch.potions.obat)input.justPressed.add('potion');
    if(p.mana<7 && ch.potions.bai && foe && range<2.5)input.justPressed.add('belt2');
    const before=p.hp,oldCd=p.skillCds.gema_telapak||0,oldHp=ch.potions.obat,oldMana=ch.potions.bai;
    g.update(input);input.endFrame();
    if(p.hp<before){hits++;loss+=before-p.hp;}
    if(p.skillCds.gema_telapak>oldCd)casts++;
    if(ch.potions.obat<oldHp)potions++;
    if(ch.potions.bai<oldMana)spent++;
    lowest=Math.min(lowest,p.hp);
  }
  const result={seed,style,gender,depth:g.depth,level:ch.level,kills:ch.kills,hp:p.hp,mana:+p.mana.toFixed(1),
    gold:ch.gold,items:ch.inv.length,damage:loss,rows};
  for(const it of ch.inv)assert.ok(canEquip(ch,it),it.base);
  if(g.depth>=4){
    const save=load().character;
    assert.equal(save.floor,g.depth);assert.equal(save.kills,ch.kills);assert.equal(save.gender,gender);
    assert.deepEqual(save.runUpgrades,['wide']);assert.equal(save.equipped.weapon,null);
  }
  return result;
}
const seeds=process.argv.slice(2).map(Number);
const runs=[];
for(const seed of seeds.length?seeds:[707,184,1594,14])for(const style of ['travel','hunt']){
  const result=role(seed,style,style==='hunt'?'female':'male');
  runs.push(result);
  console.log(JSON.stringify(result));
}
for(const r of runs)assert.equal(r.depth,4,r.style+' seed '+r.seed+' depth '+r.depth);
console.log(runs.length+' fresh campaigns crossed three generated floors with normal stats, loot and save persistence.');
