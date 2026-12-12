import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {Audio} from '../src/audio.js';
import {heroParts} from '../src/audio/hero-voices.js';
import {renderInstrument,RATE} from '../src/audio/ensemble.js';

const bank=new Audio(),hashes=new Set(),played=[];
bank.manualTime=0;
bank.ctx={};
bank.random=()=>.3;
bank.sample=(name,rate,volume)=>{assert.ok(rate>0 && volume>0);played.push(name);};
let bytes=0;
for(const name of heroParts){
  const data=renderInstrument(name);
  bytes+=data.byteLength;
  hashes.add(createHash('sha256').update(data).digest('hex'));
  assert.ok(data.every(v=>Number.isFinite(v)&&Math.abs(v)<.86));
  assert.ok(data.some(v=>Math.abs(v)>.7));
  assert.ok(data[0]===0 && data.at(-1)===0);
  bank.samples.set(name,{duration:data.length/RATE});
}
assert.equal(hashes.size,112);
assert.ok(bytes<4*1024*1024);
for(const cls of ['satria','dukun','pemburu','pesilat'])for(const gender of ['male','female']){
  for(const cue of ['attack','cast','dash','hurt','level']){
    const before=played.length;
    for(let i=0;i<2;i++){
      bank.manualTime+=10;
      for(let j=0;j<15;j++)bank.hero({cls,gender},cue);
      assert.ok(played.at(-1).startsWith('hero:'+cls+':'+gender+':'+cue+':'));
    }
    assert.equal(played.length,before+2);
    assert.notEqual(played.at(-1),played.at(-2));
  }
}
const before=played.length;
for(const state of [{muted:true},{muted:false,paused:true},{paused:false,mix:{effects:0}}]){
  Object.assign(bank,state);
  bank.manualTime+=10;
  bank.hero({cls:'satria'},'attack');
}
assert.equal(played.length,before);
console.log(hashes.size,'distinct hero takes,',bytes,'bytes, variation, cooldowns, mute and pause passed');
