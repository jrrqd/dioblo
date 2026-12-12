import assert from 'node:assert/strict';
import {installDom} from './dom-stub.mjs';
installDom();
const {Hub,buildHub}=await import('../src/scenes/hub.js');

const scene=Object.create(Hub.prototype);
scene.hub=buildHub();
const names=['kiai','lumbung','kitab','pintujelajah','gema','meditasi'];
for(const [i,body] of scene.hub.bodies.entries()){
  // Start on the courtyard side of each obstacle and walk straight into it.
  const approach=[[0,1],[0,-1],[1,0],[-1,0]].find(([dx,dy])=>{
    const x=body.x+dx*1.1, y=body.y+dy*1.1;
    return !scene.solidAt(Math.floor(x),Math.floor(y)) &&
      scene.hub.bodies.every(other=>other===body || Math.hypot(x-other.x,y-other.y)>.3+other.radius);
  });
  assert.ok(approach);
  const [dx,dy]=approach;
  scene.px=body.x+dx*1.1;scene.py=body.y+dy*1.1;
  for(let frame=0;frame<75;frame++){
    scene.move(-dx*3.2/60,-dy*3.2/60);
    assert.ok(Math.hypot(scene.px-body.x,scene.py-body.y)>=body.radius+.3-1e-6,'penetrated '+(names[i]||'scenery'));
  }
  if(i<names.length)assert.equal(scene.nearestStation()?.id,names[i]);
}
// Walk through the gate opening between its jambs.
const gate=scene.hub.stairs;
scene.px=gate.x-.1;scene.py=gate.y-.1;
for(let frame=0;frame<24;frame++)scene.move(.035,.035);
assert.ok(scene.px>gate.x+.6 && scene.py>gate.y+.6);
console.log('All six Kraton stations remain usable at contact. Torch stands and gateposts block walking and the archway remains open.');

// The physical arch shares the guard's floor picker without adding an
// attendant, a blocking body or a nameplate at the doorway.
const {Camera}=await import('../src/iso.js');
const arch=scene.hub.arch;
assert.equal(scene.nearestStation(),arch);
assert.equal(arch.id,'pintujelajah');
assert.equal(scene.hub.stations.length,6);
scene.cam=new Camera();
for(const [x,y] of [[12.5,12.5],[arch.x,arch.y]]){
  scene.cam.x=x;
  scene.cam.y=y;
  const p=scene.cam.project(arch.x,arch.y);
  const pick=(dx,dy,inside=true)=>scene.stationAt({x:p.x+dx,y:p.y-dy,inside});
  assert.equal(pick(0,12),arch);
  assert.equal(pick(-15,22),arch);
  assert.equal(pick(15,22),arch);
  assert.equal(pick(24,22),null,'outside the stone piers');
  assert.equal(pick(0,12,false),null);
}
scene.px=arch.x-2;scene.py=arch.y;
assert.equal(scene.nearestStation(),null);
const guard=scene.hub.stations.find(s=>s.id===arch.id);
scene.px=guard.x-.75;scene.py=guard.y;
assert.equal(scene.nearestStation(),guard);
const p=scene.cam.project(guard.x,guard.y);
assert.equal(scene.stationAt({x:p.x,y:p.y-10,inside:true}),guard);
console.log('The arch and the guard select the same gate from distinct positions.');
