// Randomized but reproducible real-dungeon navigation. Pick a pair of floor
// tiles separated by stone and a route of 4–11 steps. A caster starts alert,
// approaches the bend and must acquire a real, unobstructed line of fire.
import assert from 'node:assert/strict';
import {installDom} from './dom-stub.mjs';
installDom();
const {app}=await import('../src/main.js');
const {makeCharacter}=await import('../src/classes.js');
const {Enemy}=await import('../src/entities/enemy.js');
const {mulberry32,generateFloor,bfsDistances,FLOOR}=await import('../src/dungeon.js');
const {clearLane}=await import('../src/creature-tactics.js');
const types=['mamat','hantu_jeruk_purut','leak','banaspati','palasik','ahool'];
const count=Number(process.argv.find(v=>v.startsWith('--seeds='))?.slice(8)||8);
const rng=mulberry32(20106);
Math.random=rng;
app.character=makeCharacter('pemburu','Trial');
app.goNow('game',{depth:1,seed:202});
const g=app.scene,p=g.player;
const dt=1/60;
g.audio.play=g.audio.creature=()=>{};
const results=[];
let routed=0,missed=0,maxTicks=0,late=0;
for(const depth of [1,2,4,5,8,9,10,15,21,34,40,52])for(let seed=0;seed<count;seed++) {
  const f=g.floor=generateFloor(depth,seed);
  g.pursuit=null;
  const cells=[];
  for(let i=0;i<f.tiles.length;i++)if(f.tiles[i]===FLOOR)cells.push(i);
  for(const type of types) {
    let candidate;
    for(let attempt=0;attempt<100&&!candidate;attempt++) {
      const src=cells[Math.floor(rng()*cells.length)];
      const x=src%f.w,y=Math.floor(src/f.w);
      const dist=bfsDistances(f.tiles,f.w,f.h,x,y);
      const options=[];
      for(const goal of cells) {
        if(dist[goal]<4||dist[goal]>11)continue;
        const tx=goal%f.w,ty=Math.floor(goal/f.w);
        if((tx-x)**2+(ty-y)**2>8**2)continue;
        if(!clearLane(f,x+.5,y+.5,tx+.5,ty+.5))options.push(goal);
      }
      if(!options.length)continue;
      const goal=options[Math.floor(rng()*options.length)];
      candidate={x,y,px:goal%f.w+.5,py:Math.floor(goal/f.w)+.5,steps:dist[goal]};
    }
    assert.ok(candidate);
    const {x,y,px,py,steps}=candidate;
    p.x=px;p.y=py;p.hp=p.stats.maxHp;p.dead=false;p.iframes=0;
    g.floorT=0;
    g.projectiles=[];
    const e=new Enemy(g,{type,x,y});
    g.enemies=[e];e.state='chase';e.cd=0;
    const limit=Math.ceil((steps*1.7/e.speed+1.4)*60);
    let ticks=0;
    while(e.state!=='wind'&&ticks<limit) {
      ticks++;
      g.floorT+=dt;
      e.update(dt);
      assert.equal(f.tiles[Math.floor(e.y)*f.w+Math.floor(e.x)],FLOOR,type+' left floor');
    }
    if(ticks===limit) {
      late++;
      results.push({type,depth,seed,x,y,px,py,steps,ex:+e.x.toFixed(2),ey:+e.y.toFixed(2),issue:'route'});
      continue;
    }
    maxTicks=Math.max(maxTicks,ticks);
    routed++;
    assert.ok(clearLane(f,e.x,e.y,p.x,p.y),type+' committed behind a wall');
    if(!['mamat','leak','hantu_jeruk_purut'].includes(type))continue;
    while(e.state==='wind'){g.floorT+=dt;e.update(dt);}
    for(let n=0;n<120;n++)for(const shot of g.projectiles)if(!shot.dead)shot.update(dt);
    if(p.hp===p.stats.maxHp) {
      missed++;
      results.push({type,depth,seed,x,y,px,py,steps,ex:+e.x.toFixed(2),ey:+e.y.toFixed(2),issue:'miss'});
    }
  }
}
console.log({routed,late,missed,maxTicks});
if(results.length)console.table(results.slice(0,12));
if(!process.argv.includes('--report')) {
  assert.equal(late,0,'corner deadlock');
  assert.equal(missed,0,'no firing lane against a stationary hero');
}
