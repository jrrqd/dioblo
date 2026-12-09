// Exercise the startup path independently of the high-resolution hero sheets.
import assert from 'node:assert/strict';
import {assets,loadAllAssets,paintedFrame} from '../src/painted.js';
import {warmHeroTravel} from '../src/hero-motion.js';

const files=[],idleQueue=[],travelQueue=new Map();
class TestImage {
  set src(url) {
    this.path=new URL(url).pathname;
    files.push(this.path);
    const idle=this.path.endsWith('/cinematic-idle.webp');
    this.width=idle?1024:1536;
    this.height=idle?480:1024;
    queueMicrotask(()=>this.onload?.());
  }
  decode() {
    if(this.path.endsWith('/cinematic-idle.webp'))return new Promise((ok,fail)=>idleQueue.push({ok,fail}));
    if(this.path.includes('/heroes-cinematic/'))return new Promise((ok,fail)=>travelQueue.set(this.path.split('/').pop(),{ok,fail}));
    return Promise.resolve();
  }
}
globalThis.Image=TestImage;
const female={char:{gender:'female'}};
const east={x:1,y:0},west={x:0,y:1};
const tick=()=>new Promise(ok=>setImmediate(ok));

let load=loadAllAssets();
await tick();
assert.equal(paintedFrame('pemburu','walk',0,false,east,null,female),false);
idleQueue.shift().fail(new Error('compact sheet failed to decode'));
await load;
assert.equal(assets.error,true);
assert.equal(paintedFrame('pemburu','walk',0,false,east,null,female),false);
assert.ok(paintedFrame('pocong','idle',0),'nonhero fallback still available');
load=loadAllAssets();await tick();idleQueue.shift().ok();await load;
assert.equal(assets.ready,true);assert.equal(assets.error,false);assert.equal(assets.completed,assets.total);
assert.ok(!files.some(file=>file.endsWith('-directions.webp')));
const ids=['satria','pemburu','dukun','pesilat'];
for(const [i,id] of ids.entries())for(const gender of ['male','female']){
  const actor={game:{char:{gender}}};
  const right=paintedFrame(id,'walk',0,false,east,null,actor);
  const left=paintedFrame(id,'walk',0,false,west,null,actor);
  assert.ok(right.sheet.path.endsWith('/cinematic-idle.webp'));
  assert.equal(right.sourceX,(i*2+Number(gender==='female'))*128);
  assert.equal(right.sourceY,left.sourceY);assert.equal(right.mirror,false);assert.equal(left.mirror,true);
  assert.equal(right.pivotX,.5);assert.equal(right.pivot,92/96);assert.ok(Math.abs(right.dh-38.4)<1e-8);
  const dead=paintedFrame(id,'dead',0,true,west,null,actor);assert.equal(dead.motion,false);
}
await tick();
const travel='travel-pesilat-female.webp';
travelQueue.get(travel).fail(new Error('detailed sheet failed to decode'));await tick();
const cast=paintedFrame('pesilat','attack',2,false,east,null,{...female,swingFace:west});
assert.equal(cast.sourceX,7*128);assert.equal(cast.mirror,true);
const retry=warmHeroTravel('pesilat','female');
await tick();travelQueue.get(travel).ok();assert.equal(await retry,true);
const animated=paintedFrame('pesilat','walk',0,false,east,null,female);
assert.ok(animated.sheet.path.endsWith('/heroes-cinematic/'+travel));
console.log('Startup hero fallback passed for eight appearances, mirrored facing, foot anchors, decode delays, errors, recovery, and legacy preload removal.');
