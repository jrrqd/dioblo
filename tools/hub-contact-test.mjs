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
