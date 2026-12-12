import assert from 'node:assert/strict';
import { installDom } from './dom-stub.mjs';
import { generateFloor, FLOOR } from '../src/dungeon.js';
import { Camera } from '../src/iso.js';
import { placeTirta } from '../src/tirta.js';
import { drawBiomeDetails, batchBiomeDetails } from '../src/biome-details.js';
import { floorJourney, traceJourney, recentStep, drawJourney, DUST, WET, LEAF, RED } from '../src/floor-journey.js';
import { brazierFire } from '../src/environment.js';

installDom();
const camera=new Camera(),ctx=document.createElement('canvas').getContext('2d');
const marks=[];
ctx.drawImage=(atlas,x,y,w,h,...dst)=>marks.push({atlas,x,y,w,h,dst,alpha:ctx.globalAlpha});
function canvas(f,p,t,settings={}){
  marks.length=0;
  drawBiomeDetails(ctx,f,camera,t,settings,p);
  return marks.slice();
}
function batch(f,p,t,settings={}){
  const batches=new Map();
  batchBiomeDetails(batches,f,camera,t,settings,p);
  assert.ok(batches.size<=1,'one atlas for the entire terrain pass');
  return [...batches.values()][0]||[];
}

const biomes=new Set();
let rooms=0,reflections=0;
for(let depth=1;depth<=60;depth++){
  const f=generateFloor(depth,depth*251);
  const snapshot=structuredClone(f);
  const p={x:f.entrance.x+.5,y:f.entrance.y+.5,game:{tirta:placeTirta(f)}};
  biomes.add(f.biome.id);
  camera.x=p.x;camera.y=p.y;
  const data=canvas(f,p,2);
  const verts=batch(f,p,2);
  assert.equal(verts.length,data.length*60,'one quad per visible stamp');
  assert.ok(verts.every(Number.isFinite));
  assert.ok(data.some(m=>m.y===480 && m.x===0),'gate stone');
  reflections+=data.filter(m=>m.y===480 && m.x>=4*144).length;
  assert.equal(floorJourney(f).visited,1);
  if(p.game.tirta){
    const s=p.game.tirta;
    camera.x=s.x;camera.y=s.y;
    const lotus=()=>canvas(f,p,2).find(m=>m.y===480 && m.x===144);
    const fresh=lotus();
    assert.ok(fresh,'spring has a floor relief');
    p.game.tirtaSpent=true;
    assert.ok(lotus().alpha<fresh.alpha,'the cached relief immediately fades on use');
  }
  for(const r of f.rooms){
    camera.x=p.x=r.cx+.5;
    camera.y=p.y=r.cy+.5;
    assert.deepEqual(batch(f,p,2,{reducedMotion:true}),batch(f,p,5,{reducedMotion:true}));
    if(r.court){
      p.x+=.95;
      batch(f,p,7);
      assert.equal(recentStep(floorJourney(f),0).strength,0,'never leave scuffs on a ritual seal');
    }
  }
  const j=floorJourney(f);
  assert.equal(j.total,f.rooms.length);
  assert.equal(j.visited,j.total,'all rooms can be discovered');
  rooms+=j.total;
  drawJourney(ctx,f,{zoom:3,x:240,y:135});
  assert.equal(j.washed,j.total);
  const ink=j.ink;
  drawJourney(ctx,f,{zoom:3,x:240,y:135});
  assert.equal(j.ink,ink,'reused chart wash');
  assert.deepEqual(f,snapshot,'rendering must not change the generated floor');
}
assert.equal(biomes.size,9);
assert.ok(reflections>0);

const terrain=new Uint8Array(64*12);
const open=()=>({w:64,h:12,seed:19,tiles:new Uint8Array(64*12).fill(FLOOR),
  biome:{id:'reruntuhan_kuil'},rooms:[],props:[],torches:[],entrance:{x:1,y:5},stairs:{x:59,y:5}});
const player={x:1.5,y:5.5,anim:'walk',game:{fx:{decals:[]}}};
const floor=open();
const trace=(x,t=0)=>{player.x=x;return traceJourney(floor,player,t,terrain,true);};
const j=trace(1.5);
assert.equal(trace(1.5).count,0);
terrain[5*64+2]=WET;
trace(2.25);
assert.equal(recentStep(j,0).material,WET);
trace(3.05);
trace(3.8);
assert.equal(recentStep(j,0).material,WET);
assert.ok(recentStep(j,0).strength<recentStep(j,1).strength);
assert.ok((recentStep(j,0).y-5.5)*(recentStep(j,1).y-5.5)<0,'alternate feet');
terrain[5*64+4]=LEAF;
trace(4.55);
assert.equal(recentStep(j,0).material,LEAF);
player.game.fx.decals.push({x:5,y:5.5,r:6});
trace(5.3);
assert.equal(recentStep(j,0).material,RED);
trace(6,5);
assert.equal(recentStep(j,0).material,DUST);
for(let i=7;i<58;i++)trace(i,5+i*.1);
assert.equal(j.count,48);
trace(3);
assert.equal(j.count,0,'a discontinuity cannot leave a path through walls');
assert.equal(floorJourney(open()).count,0,'a new floor gets its own history');

const f=open();
camera.x=player.x=2.5;camera.y=player.y=5.5;
canvas(f,player,0);
player.x+=1;
const normal=canvas(f,player,.3);
const steps=normal.filter(m=>m.w===72);
assert.equal(steps.length,1);
assert.equal(batch(f,player,.3).length,normal.length*60);
assert.equal(floorJourney(f).count,1,'drawing both renderers cannot add a second footfall');
for(const settings of [{lowQuality:true},{reducedMotion:true}]){
  assert.ok(!canvas(f,player,.4,settings).some(m=>m.w===72));
}
assert.ok(!canvas(f,player,9).some(m=>m.w===72),'marks dry in floor time');
camera.x=56;
assert.equal(canvas(f,player,.3).filter(m=>m.w===72).length,0,'offscreen culling');
marks.length=0;
for(const t of [0,.2])brazierFire(ctx,1,2,t,4,{reducedMotion:true});
assert.equal(marks.length,2);
assert.equal(marks[0].atlas,marks[1].atlas);
assert.equal(marks[0].x,marks[1].x,'static reduced-motion flame');
console.log('Verified',biomes.size,'biomes,',rooms,'rooms,',reflections,'entry-view reflections, chart cache, travel limits, four surfaces and motion settings.');

// The Kraton uses the same ground atlas, but only an authored subset is
// appropriate in the safe courtyard. Atmospheric passes never change it.
const { buildHub }=await import('../src/scenes/hub.js');
const { drawKratonYard, kratonAir }=await import('../src/kraton-light.js');
const hub=buildHub(),snapshot=structuredClone(hub);
const scene={cam:camera,hub,t:1,app:{worldScale:2,data:{settings:{}},interface:{touchLayout:true}}};
const hero={x:12.5,y:12.5,game:scene};
camera.x=hero.x;camera.y=hero.y;
const paving=canvas(hub,hero,1);
assert.equal(batch(hub,hero,1).length,paving.length*60);
assert.equal(paving.filter(m=>m.y===480 && m.x<144*4).length,4);
assert.ok(paving.every(m=>m.y!==160 && m.y!==240),'no blood or skeletons in the courtyard');
const yard=()=>{
  marks.length=0;
  drawKratonYard(ctx,scene);
  return marks.at(-1);
};
const first=yard();
camera.x+=2;
const moved=yard();
assert.equal(moved.atlas,first.atlas);
assert.equal(moved.x-first.x,-20);
assert.equal(moved.y-first.y,-10);
const air=(t,settings,near)=>{
  marks.length=0;
  scene.app.data.settings=settings;
  scene.t=t;
  kratonAir(ctx,scene,near);
  return marks.slice();
};
assert.deepEqual(air(1,{reducedMotion:true}),air(7,{reducedMotion:true}));
assert.equal(air(1,{lowQuality:true}).length,1,'only the gate light is essential');
scene.app.worldScale=1;
assert.equal(air(1,{},hub.stations[2]).length,2,'retain the nearest attendant light on low-resolution displays');
const archLight=air(1,{},hub.arch);
assert.equal(archLight.length,1,'no double bloom on the same threshold');
assert.ok(archLight[0].alpha>air(1,{})[0].alpha,'the reachable gate brightens');
scene.panel='kitab';
assert.equal(air(1,{},hub.stations[2]).length,1,'no attendant light behind a modal');
scene.panel=null;scene.app.worldScale=2;
assert.ok(air(2,{}).length<=3+hub.torches.length+1+12,'touch scenery stays bounded');
assert.deepEqual(hub,snapshot);
console.log('Kraton paving, fallback cache, gate light, attendant feedback and mobile limits passed.');
