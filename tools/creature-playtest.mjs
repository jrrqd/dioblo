// Run all real duels followed by mixed packs. Only the input vector and
// button presses are scripted. No combat values are injected during a run.
import assert from 'node:assert/strict';
import {installDom} from './dom-stub.mjs';
installDom();
const {app}=await import('../src/main.js');
const {Practice}=await import('../src/practice.js');
const {makeCharacter,CLASSES}=await import('../src/classes.js');
const {MONSTERS}=await import('../src/data/monsters.js');
const {Enemy}=await import('../src/entities/enemy.js');
const {mulberry32,FLOOR}=await import('../src/dungeon.js');
const {SAVE_KEY}=await import('../src/config.js');
const ids=Object.keys(MONSTERS).filter(id=>!MONSTERS[id].boss);
const input=app.input;
const vector={x:0,y:0};
const original=Math.random;
input.moveVector=()=>vector;
function steer(g,cls) {
  const p=g.player;
  const e=g.nearestEnemy(p.x,p.y,24);
  if(!e)return;
  const dx=e.x-p.x,dy=e.y-p.y,d=Math.hypot(dx,dy);
  const melee=CLASSES[cls].primary.type==='melee';
  const distance=melee?1.04:3.25;
  // Follow the opponent, occasionally sidestepping a marked incoming hit.
  const warning=g.enemies.find(o=>o.state==='wind' && o.wind<.32 && !o.dead);
  let side=0;
  if(warning && !p.dashCd && Math.hypot(warning.x-p.x,warning.y-p.y)<5) {
    side=1;
    input.justPressed.add('dash');
  }
  const forward=side?0:d>distance?1:0;
  const length=Math.SQRT2*(d||1);
  vector.x=(forward*(dx-dy)-side*(dx+dy))/length;
  vector.y=(forward*(dy+dx)+side*(dx-dy))/length;
  if(p.hp<p.stats.maxHp*.46 && g.char.potions.obat)input.justPressed.add('potion');
  if(e.state==='attack'&&(!melee||d<1.4)&&!p.skillCds[CLASSES[cls].skills[0]]&&p.mana>=12)
    input.justPressed.add('skill1');
}
function fight(g,cls) {
  input.reset();input.down.add('attack');
  let casts=0,hurt=0,frames=0;
  for(;frames<60*70 && !g.player.dead && g.enemies.some(e=>!e.dead);frames++) {
    const before=g.player.hp;
    steer(g,cls);g.update(input);input.endFrame();
    if(g.player.hp<before)hurt++;
    for(const enemy of g.enemies) {
      assert.ok(Number.isFinite(enemy.x+enemy.y+enemy.hp+enemy.stride),enemy.type);
      assert.ok(g.floorSolid(Math.floor(enemy.x),Math.floor(enemy.y)),enemy.type+' walked through a wall');
      if(!enemy.dead && enemy.state==='wind' && enemy.wind===(enemy.cast?.windup??enemy.def.attack.windup))casts++;
    }
  }
  input.reset();
  return {seconds:+(frames/60).toFixed(2),casts,hurt,win:!g.player.dead&&g.enemies.every(e=>e.dead)};
}
const saved=localStorage.getItem(SAVE_KEY);
let seed=7474;
for(const cls of Object.keys(CLASSES)) {
  let wins=0,max=0,warnings=0;
  for(const id of ids) {
    Math.random=mulberry32(seed++);
    const g=new Practice(app,{id,cls,returnTo:'title'});
    assert.equal(g.char.cls,cls);
    const result=fight(g,cls);
    if(result.win)wins++;
    if(!result.win || process.argv.includes('--trace'))console.log(cls,id,result);
    max=Math.max(max,result.seconds);warnings+=result.casts;
  }
  assert.equal(wins,ids.length);
  console.log(cls+' duels: '+wins+'/'+ids.length+' won, '+warnings+' windups, longest '+max+' s');
}
assert.equal(localStorage.getItem(SAVE_KEY),saved);
for(const cls of Object.keys(CLASSES))for(const pack of [
  ['tuyul','pocong','jenglot','babi_ngepet','hantu_jeruk_purut','kuntilanak'],
  ['genderuwo','penanggalan','keong_emas','mamat','sintren','susuk','wewe_gombel'],
  ['cindaku','ahool','orang_bati','banaspati','leak','kuyang','palasik'],
]) {
  Math.random=mulberry32(seed++);
  const ch=makeCharacter(cls,'Trial');
  ch.level=6;
  app.character=ch;
  app.goNow('game',{depth:1,seed});
  const g=app.scene;
  g.floor={w:32,h:32,tiles:new Uint8Array(32**2).fill(FLOOR),stairs:{x:1,y:1},kind:'normal'};
  g.player.x=g.cam.x=16.5;g.player.y=g.cam.y=16.5;
  g.enemies=pack.map((type,i)=>new Enemy(g,{type,x:11+i%3,y:14+Math.floor(i/3)*2}));
  g.pickups=[];
  const result=fight(g,cls);
  console.log(cls+' '+pack[0]+' pack',result);
  assert.ok(result.win,cls+' / '+pack[0]);
  assert.equal(g.char.kills,pack.length,'phantom rewards');
}
delete input.moveVector;
Math.random=original;
console.log(ids.length*Object.keys(CLASSES).length+' practice duels and '+3*Object.keys(CLASSES).length+' mixed formations cleared via player controls.');
