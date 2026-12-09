import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { installDom } from './dom-stub.mjs';
import { poses, rituals } from '../src/motion-frames.js';
import { BOSS_MOVES } from '../src/boss-moves.js';
import { MONSTERS } from '../src/data/monsters.js';
import { loadMotion, loadRitual, motionFrame, motionIndex, ritualIndex } from '../src/monster-motion.js';

installDom();
const { app }=await import('../src/main.js');
const { Practice }=await import('../src/practice.js');
assert.deepEqual(Object.keys(poses).sort(),Object.keys(MONSTERS).sort());
assert.deepEqual(Object.keys(rituals).sort(),Object.keys(BOSS_MOVES).sort());
let measured=0;
for(const [folder,table] of [['motion',poses],['rituals',rituals]]) {
  for(const [id,rects] of Object.entries(table)) {
    const bytes=readFileSync(new URL('../assets/painted/'+folder+'/'+id+'.webp',import.meta.url));
    assert.equal(bytes.toString('ascii',8,16),'WEBPVP8X');
    assert.ok(bytes[20]&16,id+' needs transparency');
    const w=1+bytes.readUIntLE(24,3),h=1+bytes.readUIntLE(27,3);
    assert.equal(rects.length,16);
    assert.equal(new Set(rects.map(r=>r.join(','))).size,16);
    for(const [i,[x,y,width,height,pivot]] of rects.entries()) {
      assert.ok(x>=0 && y>=0 && x+width<=w && y+height<=h);
      assert.ok(pivot>width*.34 && pivot<width*.66);
      assert.equal(Math.floor((x+.5*width)*4/w),i%4);
      assert.equal(Math.floor((y+.5*height)*4/h),i>>2);
      measured++;
    }
  }
}
// Headless image completion for pose-selection tests. Browser smoke tests
// separately require successful image decoding and count nonempty pixels.
globalThis.Image=class {set src(v){queueMicrotask(()=>this.onload?.());}decode(){return Promise.resolve();}};
for(const id of Object.keys(poses)){
  assert.ok(await loadMotion(id).loaded);
  for(let i=0;i<8;i++){
    const face=i<4?{x:1,y:0}:{x:0,y:-1};
    const frame=motionFrame(id,'walk',0,false,face,null,{stride:i});
    assert.equal(frame.index,i);
    assert.ok(frame.dw>0 && frame.dh>0 && Number.isFinite(frame.bob));
  }
  assert.equal(motionIndex(id,'dead',0,null,{deadT:1}),14);
  assert.equal(motionIndex(id,'dead',2,null,{deadT:9}),15);
  assert.equal(motionIndex(id,'hurt',0),14);
  assert.equal(motionIndex(id,'idle',0),12);
}
let tested=0;
const data=JSON.stringify(app.data);
for(const [id,moves] of Object.entries(BOSS_MOVES)){
  assert.ok(await loadRitual(id).loaded);
  assert.ok(await loadMotion(id).loaded);
  for(const [row,move] of moves.entries()){
    const actor={cast:{...move,boss:true},state:'wind',wind:move.windup};
    for(let i=0;i<4;i++){
      if(i===1)actor.wind=.1;
      if(i===2)Object.assign(actor,{state:move.shape==='rush'?'charge':'attack',animT:1,recovery:move.recovery});
      if(i===3)Object.assign(actor,{state:'attack',animT:13});
      assert.equal(ritualIndex(id,actor),row*4+i);
      const f=motionFrame(id,'attack',0,false,null,null,actor);
      assert.ok(f.special && f.index===row*4+i);
    }
    actor.cast.cancelled=true;actor.animT=0;
    assert.equal(ritualIndex(id,actor),row*4+3);
    const g=new Practice(app,{id,cls:'satria',drill:move.kind});
    const e=g.opponent;
    const shown=new Set();
    for(let tick=0;tick<1300 && g.drill.attempts<3;tick++) {
      g.update(app.input);app.input.endFrame();
      if(e.cast)shown.add(e.cast.kind);
      assert.equal(e.phase,move.minPhase);
      assert.ok(g.drill.hits<=g.drill.attempts);
    }
    assert.deepEqual([...shown],[move.kind]);
    assert.equal(g.drill.attempts,3,id+' '+move.kind);
    assert.equal(JSON.stringify(app.data),data);
    tested++;
  }
}
assert.equal(new Practice(app,{id:'buto_ijo',drill:'eclipse'}).drill,undefined);
console.log(measured+' source rectangles, 26 walk cycles and '+tested+' move drills with three live releases each passed.');
