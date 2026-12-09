import assert from 'node:assert/strict';
import {installDom} from './dom-stub.mjs';
import {CombatVfx} from '../src/combat-vfx.js';
import {Camera} from '../src/iso.js';
import {silatCues} from '../src/audio/pesilat.js';
import {cases,testEvent} from './pesilat-sound-cases.mjs';
import {Audio as GameAudio} from '../src/audio.js';
installDom();
const ctx=document.createElement('canvas').getContext('2d');
const cam=new Camera(), audio=new GameAudio();
const calls=[],vfx=new CombatVfx({play:(...args)=>calls.push(args)});
let paths=0, depth=0, lights=0;
const commands=[];
for (const key of ['save','restore','beginPath','moveTo','lineTo','stroke','fill','fillRect',
  'ellipse','quadraticCurveTo','bezierCurveTo','translate','scale','closePath']) {
  ctx[key]=(...args)=>{
    if(key==='save')depth++;
    if(key==='restore')depth--;
    if(key==='stroke'||key==='fill')paths++;
    assert(depth>=0 && args.every(x=>Number.isFinite(x)||typeof x==='boolean'),key+' '+args);
    assert(ctx.globalAlpha>=0 && ctx.globalAlpha<=1);
    commands.push([key,...args]);
  };
}
const light={add(x,y,r,color,a){assert([x,y,r,a].every(Number.isFinite));lights++;}};
const seen=new Set();
for(let index=0;index<cases.length;index++) {
  const [move,stage,,,sound]=cases[index];
  const e=testEvent(vfx,index);
  assert.equal(calls.length,index+1);
  const [cue,opt]=calls.at(-1);
  assert.equal(cue,sound);
  assert.equal(opt.stage,stage);
  assert(opt.pan<=.45 && opt.pan>=-.45);
  seen.add(cue);
  for(const zoom of [1,1.65]) {
    cam.zoom=zoom;
    for(const settings of [{},{lowQuality:true},{reducedMotion:true}]) {
      let held;
      for(const t of [0,.15,.5,.85,.99]) {
        commands.length=0;
        paths=0; lights=0;
        e.t=e.life*t;
        vfx.draw(ctx,cam,settings);
        vfx.addLights(light,cam,settings);
        assert(paths>0 && paths<50,move+' '+stage+' paths '+paths);
        assert.equal(depth,0);
        assert.equal(lights,settings.reducedMotion?0:1);
        if(settings.reducedMotion) {
          held??=JSON.stringify(commands);
          assert.equal(JSON.stringify(commands),held,'reduced-motion geometry changed');
        }
      }
    }
  }
  vfx.update(e.life);
  assert.equal(vfx.events.length,0);
}
assert.equal(calls.length,cases.length);
assert.deepEqual(seen,new Set(silatCues));
const owner={x:2,y:3,silatGuard:.5};
testEvent(vfx,7,{follow:owner});
vfx.update();
assert.equal(vfx.events[0].x,2);
owner.y=4.1;vfx.update();
assert.equal(vfx.events[0].y,4.1);
owner.silatGuard=0;vfx.update();
assert.equal(vfx.events.length,0);
for(let i=0;i<100;i++)testEvent(vfx,i%cases.length);
assert.equal(vfx.events.length,40);
vfx.reset();
assert.equal(vfx.events.length,0);
audio.ctx={currentTime:1,state:'running'};
audio.orientationPaused=true;
for(const name of silatCues)audio.play(name);
assert.equal(audio.voices.size,0);
console.log('15 Pesilat VFX states, 450 draw passes, 11 mapped cues, shield tracking, static reduced motion and orientation pause passed.');
