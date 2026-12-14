// Compare every ordered candidate list against the original full scan,
// then measure the actual queries made while pursuing a hero on a deep floor.
// Run with node tools/mobile-collision-perf.mjs. Timing is diagnostic only.
import assert from 'node:assert/strict';
import {installDom} from './dom-stub.mjs';
import {mulberry32} from '../src/dungeon.js';
installDom();
const {app}=await import('../src/main.js');
const {makeCharacter}=await import('../src/classes.js');

function scan(ent,x=ent.x,y=ent.y){
  const result=this._reference ||= [];
  result.length=0;
  const m=(ent.radius??.3)+(this.kumRoom ? .6 : .4)+Math.hypot(x-ent.x,y-ent.y);
  const l=Math.min(ent.x,x)-m,r=Math.max(ent.x,x)+m;
  const t=Math.min(ent.y,y)-m,b=Math.max(ent.y,y)+m;
  const add=o=>{
    if(o!==ent && !o.dead && o.x>=l && o.x<=r && o.y>=t && o.y<=b)result.push(o);
  };
  this.sceneryBodies().forEach(add);
  this.enemies.forEach(add);
  for(const a of this.allies)if(a.radius)add(a);
  add(this.player);
  return result;
}
Math.random=mulberry32(71);
app.character=makeCharacter('satria','Bench');
app.goNow('game',{depth:24,seed:5});
const g=app.scene,query=g.collisionBodies,p=g.player;
let calls=0;
g.collisionBodies=function(...args){
  const actual=query.apply(this,args),expected=scan.apply(this,args);
  assert.equal(actual.length,expected.length);
  for(let i=0;i<actual.length;i++)assert.equal(actual[i],expected[i]);
  calls++;
  return actual;
};
for(let i=0;i<1200;i++){
  if(i%60===0){
    const target=g.enemies[Math.floor(Math.random()*g.enemies.length)];
    p.x=target.x;p.y=target.y;
  }
  p.hp=p.stats.maxHp;
  g.update(app.input);
}
assert.ok(calls>1000);
console.log(calls,'ordered collision checks passed.');
// Repeat the same chase queries at a fixed game snapshot. Exclude drawing
// and actor updates so this isolates candidate lookup, not whole-game FPS.
const {packFor}=await import('../src/creature-pack.js');
p.x=g.enemies[0].x;p.y=g.enemies[0].y;
g.floorT++;
g._enemyStep=true;
const pack=packFor(g);
// Distant checks and long sweeps must fall back to all enemies. Check a
// new spawn and a dead creature during the same tick as the broad phase.
const far=g.enemies.find(e=>!e.dead && !pack.bodies.includes(e));
assert.ok(far);
g.collisionBodies(p,far.x,far.y);
const spawn={x:p.x+.1,y:p.y,radius:.25};
g.enemies.push(spawn);
assert.ok(g.collisionBodies(p).includes(spawn));
g.enemies.pop();
const close=pack.bodies[0];
close.dead=true;
g.collisionBodies(p);
close.dead=false;
function measure(fn){
  let sum=0;
  const start=process.hrtime.bigint();
  for(let i=0;i<300;i++){
    for(const e of pack.bodies)sum+=fn.call(g,e,e.x+.05,e.y-.03).length;
  }
  return [Number(process.hrtime.bigint()-start)/1e6,sum];
}
const baseline=[],current=[];
for(let i=0;i<9;i++){
  const [before,a]=measure(scan),[after,b]=measure(query);
  assert.equal(a,b);
  if(i>=2){baseline.push(before);current.push(after);}
}
const median=xs=>xs.sort((a,b)=>a-b)[3].toFixed(2);
console.log('Collision lookup median (ms)',{actors:g.enemies.length,nearby:pack.bodies.length,
  fullScan:median(baseline),activeWindow:median(current)});
