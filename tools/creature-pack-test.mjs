// Reproducible side-by-side scenarios. The hero is invulnerable only for
// density sampling, so kills and knockback cannot end a comparison early.
import assert from 'node:assert/strict';
import {installDom} from './dom-stub.mjs';
installDom();
const {app}=await import('../src/main.js');
const {Enemy}=await import('../src/entities/enemy.js');
const {makeCharacter}=await import('../src/classes.js');
const {FLOOR,WALL,mulberry32,generateFloor}=await import('../src/dungeon.js');
const {MONSTERS}=await import('../src/data/monsters.js');
const {performance:clock}=await import('node:perf_hooks');
const report=process.argv.includes('--report');
const extended=process.argv.includes('--extended');
const melee=['tuyul','jenglot','pocong','penanggalan','sintren','susuk','wewe_gombel','genderuwo'];
const casters=['mamat','hantu_jeruk_purut','ahool','banaspati','leak','palasik'];
const all=Object.keys(MONSTERS).filter(id=>!MONSTERS[id].boss);
const dt=1/60;
Math.random=mulberry32(772);
app.character=makeCharacter('satria','Arena');
app.goNow('game',{depth:1,seed:1});
const g=app.scene,p=g.player;
g.audio.play=()=>{};
g.audio.creature=()=>{};
g.app.data.encounters=all;
function arena(open=true) {
  g.floor={w:32,h:32,tiles:new Uint8Array(1024).fill(open?FLOOR:WALL),stairs:{x:1,y:1}};
  g.floorT=0;
  g.pursuit=null;
  g.projectiles.length=0;
  g.pickups.length=0;
  g.enemies=[];
  p.x=16.5;p.y=16.5;
  p.iframes=1e6;
  p.hp=p.stats.maxHp;
  return g;
}
function spawn(type,x,y) {
  const e=new Enemy(g,{type,x,y});
  g.enemies.push(e);
  e.cd=0;
  return e;
}
function sample(label) {
  let pairs=0,frames=0,peak=0,casts=0,stack=0,minimum=1,burst=0;
  const engaged=new Set();
  const stamps=new Map();
  const begin=clock.now();
  for(let t=0;t<(extended?1800:900);t++) {
    g.floorT+=dt;
    let winding=0,onsets=0;
    for(const e of g.enemies) {
      const state=e.state;
      e.update(dt);
      if(e.state==='wind') {
        winding++;
        if(state!=='wind'){casts++;onsets++;engaged.add(e);stamps.set(e,t);}
      }
      if(!g.floorSolid(Math.floor(e.x),Math.floor(e.y)))throw Error(e.type+' crossed into a wall');
    }
    burst=Math.max(burst,onsets);
    peak=Math.max(peak,winding);
    if(t<240 || t%6)continue;
    frames++;
    let close=0;
    for(let i=0;i<g.enemies.length;i++)for(let j=0;j<i;j++) {
      const a=g.enemies[i],b=g.enemies[j],d=Math.hypot(a.x-b.x,a.y-b.y);
      minimum=Math.min(minimum,d);
      if(d<.47)close++;
    }
    pairs+=close;
    stack=Math.max(stack,close);
  }
  const result={label,n:g.enemies.length,casts,attackers:engaged.size,peak,burst,overlaps:+(pairs/frames).toFixed(2),
    worst:stack,closest:+minimum.toFixed(2),ms:+(clock.now()-begin).toFixed(1)};
  console.log(JSON.stringify(result));
  if(process.argv.includes('--trace'))console.table(g.enemies.map(e=>({
    type:e.type,x:+e.x.toFixed(2),y:+e.y.toFixed(2),state:e.state,cd:+e.cd.toFixed(2),
    last:stamps.get(e)??'-',sepX:+(e.spaceX||0).toFixed(2),sepY:+(e.spaceY||0).toFixed(2),
  })));
  return result;
}
const results=[];
for(const [name,roster] of [['melee',melee],['mixed',all],['casters',casters]]) {
  arena();
  for(let i=0;i<12;i++)spawn(roster[i%roster.length],10+i%3,14+Math.floor(i/3));
  results.push(sample(name));
}
arena();
for(let i=0;i<14;i++) {
  const a=i*2*Math.PI/14;
  spawn(melee[i%melee.length],16+Math.round(Math.cos(a)*5),16+Math.round(Math.sin(a)*5));
}
results.push(sample('encircled'));
arena(false);
for(let y=11;y<=20;y++)for(let x=7;x<=20;x++)
  if(x<12||x>14||y===16)g.floor.tiles[y*32+x]=FLOOR;
p.x=18.5;
for(let i=0;i<8;i++) {
  const e=spawn(melee[i],10+i%2,14+Math.floor(i/2));
  e.state='chase';
}
results.push(sample('doorway'));

// Six ranged threats must round a one-tile elbow before committing.
// Repeat in four orientations so directional collision bias cannot hide.
let routed=0,attempts=0;
for(const type of casters)for(let turn=0;turn<4;turn++) {
  arena(false);
  function rotate(x,y) {
    for(let i=0;i<turn;i++)[x,y]=[31-y,x];
    return [x,y];
  }
  for(let i=0;i<6;i++)for(const [x,y] of [rotate(10+i,10),rotate(15,10+i)])g.floor.tiles[y*32+x]=FLOOR;
  const [px,py]=rotate(15,15);
  p.x=px+.5;p.y=py+.5;
  const e=spawn(type,...rotate(10,10));
  e.state='chase';attempts++;
  for(let t=0;t<820;t++) {
    g.floorT+=dt;
    e.update(dt);
    if(e.state==='wind'){routed++;break;}
  }
}
console.log('Corner paths:',routed+'/'+attempts);
let maxActors=0,maxRoom=0;
for(const depth of [1,2,5,8,13,21,32,40,55])for(let seed=1;seed<=40;seed++) {
  const f=generateFloor(depth,seed);
  maxActors=Math.max(maxActors,f.monsters.length);
  for(const r of f.rooms)maxRoom=Math.max(maxRoom,f.monsters.filter(e=>e.x>=r.x&&e.x<r.x+r.w&&e.y>=r.y&&e.y<r.y+r.h).length);
}
console.log('360 generated floors: peak population '+maxActors+', peak chamber '+maxRoom+'.');
if(!report) {
  assert.equal(routed,attempts);
  for(const row of results) {
    assert.ok(row.peak<=3,row.label+' too many warnings');
    assert.equal(row.burst,1,row.label+' synchronized onsets');
    assert.ok(row.overlaps<1.6,row.label+' excessive crowd stacking');
    assert.ok(row.attackers>=row.n-(extended?0:1),row.label+' attack starvation');
  }
}

// Adds must yield to a finisher without moving or otherwise changing its owner.
arena();
const lord=spawn('buto_ijo',13,16);
lord.state='wind';lord.wind=1.4;lord.cast={finisher:true};
const add=spawn('mamat',14,16);
add.state='chase';
const origin=[lord.x,lord.y,lord.state,lord.wind];
for(let tick=0;tick<20;tick++) {
  g.floorT+=dt;
  add.update(dt);
  assert.equal(add.state,'chase');
}
assert.deepEqual([lord.x,lord.y,lord.state,lord.wind],origin);
lord.state='attack';
g.floorT+=dt;add.update(dt);
assert.equal(add.state,'wind');
