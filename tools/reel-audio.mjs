// Browser-only production tool. Record one call per game audio event, then
// render all voices through the game's actual compressor, echoes and mixer.
// No microphone, screen sharing or realtime AudioContext is required.
//
//   const reel = await import('/tools/reel-audio.mjs');
//   await reel.beginReelAudio(app.audio,{seed:123});
//   app.goNow('game',{practice:true,id:'rangda',cls:'satria'});
//   for each 30 fps frame: repeat {app.step(); reel.tickReelAudio()} twice
//   const wavBase64 = await reel.finishReelAudio();
//   In Node: writeFileSync('duel.wav',Buffer.from(wavBase64,'base64'));
//
// The browser's own mute and mix remain untouched. The export has independent
// music/effects gains (0..1), set in beginReelAudio. finishReelAudio takes
// {format:'bytes'} for a Uint8Array when working entirely inside the browser.
import { Audio as GameAudio } from '../src/audio.js';
import { parts, RATE, renderInstrument } from '../src/audio/ensemble.js';

const HZ=48000, FPS=60, SAMPLES_PER_TICK=HZ/FPS;
const METHODS=['setMusic','setPaused','boss','creature','play'];
let active=null, lastStats=null;
const fallbackBank=new Map();

function randomStream(seed) {
  let x=seed>>>0;
  return ()=>{
    x=(Math.imul(x,1664525)+1013904223)>>>0;
    return x/4294967296;
  };
}

export async function beginReelAudio(audio,{seed=123,music=1,effects=1}={}) {
  if (active) throw Error('A reel is already recording. Finish or cancel it first.');
  if (!globalThis.OfflineAudioContext) throw Error('OfflineAudioContext is required');
  if (!audio || METHODS.some(key=>typeof audio[key]!=='function')) throw TypeError('Expected app.audio');
  if (![music,effects].every(v=>Number.isFinite(v)&&v>=0&&v<=1)) throw RangeError('Gain must be in [0,1]');
  lastStats=null;
  const state=active={
    audio,seed,music,effects,ticks:0,events:[],restore:[],
    initial:{track:audio.track,intensity:audio.intensity,region:audio.region,
      guardian:audio.guardian,phase:audio.phase,paused:audio.paused}
  };
  let paused=audio.paused;
  try {
    for (const method of METHODS) {
      const original=audio[method], own=Object.getOwnPropertyDescriptor(audio,method);
      audio[method]=function(...args) {
        if (method!=='setPaused' || !!args[0]!==paused) state.events.push([state.ticks,method,args]);
        if (method==='setPaused') paused=!!args[0];
        if (method==='setMusic') paused=false;
        return original.apply(this,args);
      };
      state.restore.push(()=>{if(own) Object.defineProperty(audio,method,own); else delete audio[method];});
    }
  } catch(error) {
    cancelReelAudio();
    throw error;
  }
}

export function tickReelAudio(count=1) {
  if (!active) throw Error('Call beginReelAudio before ticking');
  if (!Number.isSafeInteger(count) || count<=0) throw RangeError('Expected a positive tick count');
  active.ticks+=count;
  return active.ticks;
}

export function cancelReelAudio() {
  if (!active) return;
  for (const restore of active.restore) restore();
  active=null;
}

export function reelAudioStats() {
  return active ? {ticks:active.ticks,events:active.events.length} : lastStats;
}

function installBank(audio,offline) {
  for (const name of parts) {
    // AudioBuffers can be read by several contexts without decoding or copying.
    const buffer=audio.samples.get(name);
    if (buffer) {
      offline.samples.set(name,buffer);
      continue;
    }
    let data=audio.prints.get(name) || fallbackBank.get(name);
    if (!data) {
      data=renderInstrument(name);
      fallbackBank.set(name,data);
    }
    const copy=offline.ctx.createBuffer(1,data.length,RATE);
    copy.copyToChannel(data,0);
    offline.samples.set(name,copy);
  }
}

async function render(state) {
  const {audio,events,ticks,initial,seed,music,effects}=state;
  // The Web Audio dynamics compressor has a fixed six-millisecond lookahead.
  // Trim it from the beginning so an impact falls on its original video tick.
  const offset=Math.round(.006*HZ);
  const samples=ticks*SAMPLES_PER_TICK;
  const ctx=new OfflineAudioContext(2,samples+offset,HZ);
  const offline=new GameAudio();
  offline.manualTime=0;
  offline.random=randomStream(seed);
  offline.mix={music,effects};
  offline.connectGraph(ctx);
  installBank(audio,offline);

  // Captures started during a fight also have a score. Avoid a one-frame
  // fragment of the previous menu when entering a new scene at tick zero.
  if (initial.track && !events.some(([t,k])=>t===0 && k==='setMusic')) {
    offline.setMusic(initial.track,initial.intensity,initial.region);
    if (initial.guardian) offline.boss(initial.guardian,initial.phase);
    if (initial.paused) offline.setPaused(true);
  }
  let index=0, peakVoices=0;
  const calls={};
  for (let tick=0;tick<ticks;tick++) {
    offline.manualTime=tick/FPS;
    for (const voice of offline.voices) {
      if (voice.endsAt<=offline.manualTime) offline.voices.delete(voice);
    }
    while(index<events.length && events[index][0]===tick) {
      const [,method,args]=events[index++];
      const label=method==='play' ? args[0] : method;
      calls[label]=(calls[label]||0)+1;
      offline[method](...args);
    }
    offline.schedule();
    peakVoices=Math.max(peakVoices,offline.voices.size);
  }
  const output=await ctx.startRendering();
  const left=output.getChannelData(0).subarray(offset);
  const right=output.getChannelData(1).subarray(offset);
  const {bytes,peak,rms,gain}=encodeWav(left,right);
  lastStats={seed,ticks,samples,sampleRate:HZ,seconds:ticks/FPS,events:index,calls,
    peakVoices,peak,rms,gain};
  return bytes;
}

function encodeWav(l,r) {
  const length=l.length;
  const bytes=new Uint8Array(44+length*4);
  const view=new DataView(bytes.buffer);
  const text=(at,value)=>{for(let i=0;i<value.length;i++) bytes[at+i]=value.charCodeAt(i);};
  text(0,'RIFF');
  view.setUint32(4,bytes.length-8,true);
  text(8,'WAVEfmt ');
  view.setUint32(16,16,true);
  view.setUint16(20,1,true);
  view.setUint16(22,2,true);
  view.setUint32(24,HZ,true);
  view.setUint32(28,HZ*4,true);
  view.setUint16(32,4,true);
  view.setUint16(34,16,true);
  text(36,'data');
  view.setUint32(40,length*4,true);
  let peak=0,squares=0;
  for(let i=0;i<length;i++) {
    const fade=Math.min(1,i/(HZ*.002),(length-i-1)/(HZ*.024));
    l[i]*=fade;
    r[i]*=fade;
    peak=Math.max(peak,Math.abs(l[i]),Math.abs(r[i]));
    squares+=l[i]*l[i]+r[i]*r[i];
  }
  if (!Number.isFinite(squares)) throw Error('Non-finite output from reel mixer');
  const rms=Math.sqrt(squares/(length*2));
  // Apply a bounded mastering trim once per cut. Leave headroom for AAC and
  // avoid lifting quiet passages or fade-outs to the level of combat.
  const gain=Math.min(2.5,.105/Math.max(.001,rms),.875/Math.max(.001,peak));
  for(let i=0;i<length;i++) {
    view.setInt16(44+i*4,Math.round(l[i]*gain*32767),true);
    view.setInt16(46+i*4,Math.round(r[i]*gain*32767),true);
  }
  return {bytes,peak:peak*gain,rms:rms*gain,gain};
}

export async function finishReelAudio({format='base64'}={}) {
  const state=active;
  if (!state) throw Error('No reel in progress');
  cancelReelAudio();
  if (!state.ticks) throw Error('No ticks captured');
  if (!['bytes','base64'].includes(format)) throw Error('Unknown audio format');
  const bytes=await render(state);
  if (format==='bytes') return bytes;
  // Chunks divisible by three avoid padding in the middle of the payload.
  const chunks=[];
  for(let i=0;i<bytes.length;i+=24576) {
    chunks.push(btoa(String.fromCharCode(...bytes.subarray(i,i+24576))));
  }
  return chunks.join('');
}
