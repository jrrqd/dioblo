// Offline two-channel audition of the same event stream, instruments and
// calls as the game. Node needs no audio device. Reverb and the live output
// compressor are intentionally bypassed to expose clipping and loop defects.
// Usage: node tools/render-score.mjs /tmp/dioblo-suite.wav
import {writeFileSync} from 'node:fs';
import assert from 'node:assert/strict';
import {arrange} from '../src/audio/score.js';
import {lords} from '../src/audio/lords.js';
import {RATE,parts,renderInstrument} from '../src/audio/ensemble.js';
import {MONSTERS} from '../src/data/monsters.js';

const bank=new Map(parts.map(name=>[name,renderInstrument(name)]));
const seconds=14, duration=seconds*Object.keys(lords).length;
const channels=[new Float32Array(duration*RATE),new Float32Array(duration*RATE)];
const streams=new Set();
for(const [i,[id,part]] of Object.entries(lords).entries()) {
  let at=0, step=0, previous=0, notes=0;
  const events=[];
  function mix(name,rate,level,pan,delay,bus=.56) {
    const samples=bank.get(name);
    assert(samples && rate>0 && rate<6 && Math.abs(pan)<=1 && level>0 && delay>=0);
    const start=Math.round((at+delay)*RATE);
    const volume=.72*level*bus;
    const l=Math.cos((1+pan)*Math.PI/4)*volume, r=Math.sin((1+pan)*Math.PI/4)*volume;
    for(let j=0;j*rate<samples.length-1 && start+j<seconds*RATE;j++) {
      const t=j*rate, ix=Math.floor(t), rem=t-ix;
      const x=(samples[ix]*(1-rem)+samples[ix+1]*rem)*Math.min(1,(seconds-(start+j)/RATE)*1.3);
      const pos=i*seconds*RATE+start+j;
      channels[0][pos]+=x*l;
      channels[1][pos]+=x*r;
    }
    events.push([name,rate,start]);
    notes++;
  }
  while(at<seconds-.7) {
    const phase=Math.min(MONSTERS[id].phases,1+Math.floor(at/4.55));
    if (phase!==previous) {
      mix('bedug',.72,.52,0,0,.84);
      mix(part.signal,part.bend,.225,-.28,.091,.84);
      if(phase>1) {
        mix(id,.78,.17,.11,.035,.84);
        mix(part.signal,part.bend*1.51,.14,.32,.25,.84);
        if(phase===3) mix('gong',.66,.32,0,.17,.84);
      }
      previous=phase;
    }
    if (step===8) mix(id,1,.235,-.35,0,.84);
    const dt=arrange('lord',step++,1,mix,'',id,phase);
    assert(dt>.19 && dt<.36);
    at+=dt;
  }
  streams.add(JSON.stringify(events));
  console.log(`${i*seconds}s  ${id}  ${notes} strikes`);
}
assert.equal(streams.size,6);
const n=channels[0].length, wav=Buffer.alloc(44+n*4);
wav.write('RIFF'); wav.writeUInt32LE(wav.length-8,4); wav.write('WAVEfmt ',8);
wav.writeUInt32LE(16,16); wav.writeUInt16LE(1,20); wav.writeUInt16LE(2,22);
wav.writeUInt32LE(RATE,24); wav.writeUInt32LE(RATE*4,28);
wav.writeUInt16LE(4,32); wav.writeUInt16LE(16,34); wav.write('data',36);
wav.writeUInt32LE(4*n,40);
let peak=0, energy=0;
for(let i=0;i<n;i++) for(let j=0;j<2;j++) {
  const x=channels[j][i];
  assert(Number.isFinite(x));
  peak=Math.max(peak,Math.abs(x));
  energy+=x*x;
  wav.writeInt16LE(Math.round(32767*x),44+4*i+2*j);
}
assert(peak<1 && peak>.09);
const rms=Math.sqrt(energy/(n*2));
assert(rms>.008);
console.log(`Stereo ${duration}s, peak ${peak.toFixed(3)}, RMS ${rms.toFixed(3)}`);
if (process.argv[2]) writeFileSync(process.argv[2],wav);
