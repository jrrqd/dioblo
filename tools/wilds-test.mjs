import {parts,renderInstrument} from '../src/audio/ensemble.js';
import {MONSTERS} from '../src/data/monsters.js';
import {lords,warnings} from '../src/audio/lords.js';
import {audio} from '../src/audio.js';
import {habitats,creatures} from '../src/audio/wilds.js';
import assert from 'node:assert/strict';
let bytes=0;
for(const id of parts){
  const pcm=renderInstrument(id);
  bytes+=pcm.byteLength;
  let sum=0;
  for(const y of pcm){assert(Number.isFinite(y)&&Math.abs(y)<1.1);sum+=y*y}
  assert(sum>0);
  audio.samples.set(id,pcm);
}
console.log(parts.length,'sounds rendered in',bytes,'bytes');
const fake=()=>({connect(){},disconnect(){},start(){},stop(){},setTargetAtTime(){},cancelScheduledValues(){},setValueAtTime(){},linearRampToValueAtTime(){},exponentialRampToValueAtTime(){}});
const node=()=>({...fake(),gain:fake(),frequency:fake(),Q:fake(),pan:fake(),playbackRate:fake()});
globalThis.document={hidden:false};
audio.ctx={state:'running',currentTime:0,createBufferSource:node,createBiquadFilter:node,createGain:node,createStereoPanner:node};
audio.scoreBus=node();
audio.sfxGain=node();
assert.deepEqual([...creatures].sort(),Object.keys(MONSTERS).sort());
assert.deepEqual(Object.keys(lords).sort(),Object.keys(MONSTERS).filter(id=>MONSTERS[id].boss).sort());
for (const id of creatures) {
  audio.ctx.currentTime+=2;
  const n=audio.voices.size;
  for(let i=0;i<30;i++) audio.creature(id,-.6);
  assert.equal(audio.voices.size,n+(lords[id]?2:1));
}
audio.voices.clear();
for (const v of Object.values(habitats)) {
  audio.ambient(v,2,true);
  audio.ambient(v,2,false);
}
audio.muted=true;
const count=audio.voices.size;
audio.ctx.currentTime+=5;
audio.creature('rangda');
assert.equal(audio.voices.size,count);
audio.muted=false;
for(let i=0;i<100;i++)audio.sample('gong',1,.3,.09,0);
assert.equal(audio.voices.size,56);
console.log('26 call throttles, mute, 9 habitats, voice cap valid');

assert.equal(warnings.size,24);
for(const {kind,cue,action} of warnings.values()) {
  assert(cue && action,kind);
  assert(audio.samples.has(cue[0]));
}
audio.voices.clear();
audio.master=node();
audio.musicGain=node();
audio.setMix('music',-.5);
audio.setMix('effects',.62);
audio.setMix('effects',NaN);
assert.deepEqual(audio.mix,{music:0,effects:.62});
audio.setMix('music',1);
audio.setMusic('dungeon',2,'hutan_larangan');
for(const id of Object.keys(lords)){
  audio.voices.clear();
  audio.boss(id);
  const n=audio.voices.size;
  assert.equal(audio.guardian,id);
  audio.boss(id);
  assert.equal(audio.voices.size,n);
  audio.step=23;
  audio.boss(id,2);
  assert.equal(audio.step,23);
  assert.equal(audio.phase,2);
  assert(audio.voices.size>n);
  audio.boss(null,2);
  assert.equal(audio.guardian,null);
  assert.equal(audio.phase,1);
  assert.equal(audio.intensity,1);
}
audio.setMusic(null);
assert.equal(audio.musicTimer,null);
console.log('24 anticipation cues, 6 transitions, score teardown and mix settings valid');
