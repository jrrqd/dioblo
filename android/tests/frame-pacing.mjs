import assert from 'node:assert/strict';
import {installDom} from '../../tools/dom-stub.mjs';
import {FramePacing} from '../frame-pacing.js';
installDom();
const {app}=await import('../../src/main.js');
const tick=1000/60;
const signals=[];
const pacing=app.pacing=new FramePacing({active:b=>signals.push(b)});
let ui=0, draws=0, lastX=0;
const actor={x:0,y:1};
const g=app.scene={cam:{x:0,y:0},floor:{},floorT:0,player:actor,char:{},
  enemies:[{x:1,y:0}],allies:[],projectiles:[{x:2,y:0}]};
app.sceneName='game';
app.step=()=>{
  app.frameCount++;
  actor.x+=.05;
  g.cam.x+=.04;
  g.floorT+=1/60;
  g.projectiles[0].x+=.1;
};
app.interface.update=()=>ui++;
app.draw=sync=>{
  if(sync!==false)ui++;
  draws++;
  if(draws>15 && pacing.smooth) {
    assert(actor.x>lastX,'must generate distinct poses');
    assert(Math.abs(actor.x*2+2-g.projectiles[0].x)<1e-9);
    assert(Math.abs(actor.x*.8-g.cam.x)<1e-9);
  }
  lastX=actor.x;
};
for(const hz of [60,90,120]) {
  pacing.reset();
  app.last=app.acc=app.frameCount=draws=ui=lastX=0;
  actor.x=g.cam.x=g.floorT=0;
  g.projectiles[0].x=2;
  app.maxWorldScale=app.worldScale=2;
  for(let i=1;i<=hz*5;i++){
    const now=Math.round(i*10000/hz)/10;
    pacing.begin(app,now-app.last);
    app.advance(now);
    assert(Math.abs(actor.x-app.frameCount*.05)<1e-9);
    assert(!app.fatal);
    if(i===hz)draws=ui=0;
  }
  console.log(hz,'Hz over four seconds', {draws,ui,ticks:app.frameCount});
  assert.equal(draws,hz*4);
  assert.equal(ui,240);
  assert.equal(app.frameCount,300);
}
assert.deepEqual(signals,[true]);
pacing.capture(app);
actor.x+=8;
const exact=actor.x;
app.draw=()=>{assert.equal(actor.x,exact);throw Error('draw failure');};
assert.throws(()=>pacing.draw(app,.3,0),/draw failure/);
assert.equal(actor.x,exact);
assert(Math.abs(g.floorT-5)<1e-8);
g.floor={};
assert(!pacing.canBlend(app));
g.showMap=true;
pacing.begin(app,8);
assert.deepEqual(signals,[true,false]);
app.sceneName='hub';
app.scene={cam:{x:0,y:0},px:1,py:1,t:0};
for(let i=0;i<8;i++)pacing.begin(app,tick/2);
pacing.capture(app);
app.scene.px+=.25;
app.draw=()=>assert.equal(app.scene.px,1.125);
pacing.draw(app,.5,0);
assert.equal(app.scene.px,1.25);
for(let i=0;i<9;i++)pacing.begin(app,tick);
assert.equal(app.worldScale,1.5);
for(let i=0;i<30;i++)pacing.begin(app,tick);
assert(!pacing.smooth);
document.hidden=true;
pacing.begin(app,8);
assert.equal(signals.at(-1),false);
console.log('Hub, teleports, rollback, floor change, load shedding and pause passed');
