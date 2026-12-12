import assert from 'node:assert/strict';
import {installDom} from './dom-stub.mjs';

// Capture the real input handlers, including window-level releases.
const {screen}=installDom();
const listeners=new Map();
screen.addEventListener=window.addEventListener=(type,fn)=>{
  if(!listeners.has(type))listeners.set(type,[]);
  listeners.get(type).push(fn);
};
const {app}=await import('../src/main.js');
const {makeCharacter}=await import('../src/classes.js');
const input=app.input;
app.character=makeCharacter('pemburu','Rimba');
app.goNow('game',{depth:3,seed:303});
const g=app.scene;
const pad={mapping:'standard',connected:true,index:0,axes:[0,0,0,0],buttons:[]};
Object.defineProperty(navigator,'getGamepads',{value:()=>[pad],configurable:true});
const frame=(button,frames=1)=>{
  pad.buttons=[];
  if(button!=null)pad.buttons[button]={pressed:true};
  while(frames-->0){input.update(app);g.update(input);input.endFrame();}
};
frame(15,35);
assert.ok(g.showMap);
assert.ok(!g.routeStop && !g.hunt.accepted,'held map button must not select a route');
frame(null);
frame(15);
assert.ok(g.showMap);
assert.equal(g.routeStop.kind,'spring');
frame(null);
frame(14);
assert.ok(g.showMap && !g.routeStop);
frame(1);
assert.equal(g.showMap,false);
frame(null);
pad.axes[0]=-1;
frame(15,32);
assert.ok(g.showMap && !g.hunt.accepted,'left stick held on opening selected a hunt');
pad.axes[0]=0;
frame(null);
frame(0);
assert.equal(g.showMap,false);
pad.connected=false;
input.update(app);

g.enemies=[];
const p=g.player;
function prepare() {
  input.reset();
  input.gameplay=true;
  p.faceX=-1;p.faceY=0;
  p.attackCd=.05;p.attackBuffer=0;
  p.pendingAttack=null;p.swingFace=null;
}
function tick(frames=1){
  while(frames-->0){p.update(input,1/60);input.endFrame();}
}
function touch(type,x=300,y=120){
  const rect=screen.getBoundingClientRect();
  const event={type,pointerId:9,pointerType:'touch',clientX:x*rect.width/480,clientY:y*rect.height/270,preventDefault(){}};
  for(const fn of listeners.get(type))fn(event);
}
function aim(){
  touch('pointerdown');
  touch('pointermove',345);
}
prepare();
aim();
touch('pointerup');
touch('lostpointercapture');
assert.ok(input.manualAim && input.pressed('attack'),'missing flick before simulation tick');
tick(4);
assert.ok(p.pendingAttack.aim.x>.7 && p.pendingAttack.aim.y<-.7,'flick fired backwards during recovery');
prepare();
aim();
tick();
touch('pointermove',300,75);
touch('pointerup');
tick(3);
assert.ok(p.pendingAttack.aim.x<-.7 && p.pendingAttack.aim.y<-.7,'drag retained stale aim');
for(const event of ['pointercancel','lostpointercapture','pointermove']){
  for(const elapsed of [0,1]){
    prepare();
    aim();
    tick(elapsed);
    touch(event);
    assert.ok(!input.manualAim && !input.isDown('attack') && !input.pressed('attack'));
    tick(5);
    assert.equal(p.pendingAttack,null,event+' fired a cancelled attack');
  }
}
prepare();
aim();
input.pressPointer(20,'attack');
touch('pointercancel');
assert.ok(input.pressed('attack') && input.isDown('attack'));
tick(4);
assert.ok(p.pendingAttack,'cancelling a stick swallowed another pointer');
prepare();
p.attackCd=.2;
aim();
touch('pointerup');
tick(13);
assert.equal(p.pendingAttack,null);
assert.equal(p.bufferedAim,null);
console.log('D-pad map navigation, held movement, buffered aim, flick expiry, cancellation and independent attack controls passed.');
