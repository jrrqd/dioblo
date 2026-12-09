import { Audio as GameAudio } from '../src/audio.js';
import { Input } from '../src/input.js';
import { Practice } from '../src/practice.js';
import { lords } from '../src/audio/lords.js';
import { beginReelAudio,tickReelAudio,finishReelAudio,cancelReelAudio,reelAudioStats } from './reel-audio.mjs';

function check(value,reason) {
  if (!value) throw Error(reason);
}

function verify(bytes,ticks) {
  const view=new DataView(bytes.buffer);
  check(String.fromCharCode(...bytes.slice(0,4))==='RIFF','Missing RIFF container');
  check(view.getUint32(24,true)===48000 && view.getUint16(22,true)===2,'Not 48 kHz stereo');
  check(bytes.length===ticks*800*4+44 && view.getUint32(40,true)===bytes.length-44,'A/V length drift');
  check(view.getInt16(bytes.length-2,true)===0 && view.getInt16(bytes.length-4,true)===0,'End click');
  return new Int16Array(bytes.buffer,44);
}

export async function test() {
  const audio=new GameAudio();
  const input=new Input(document.querySelector('canvas'));
  const host={data:{settings:{}},input,audio,leavePractice(){}};
  const saved=audio.play;
  audio.setMuted(true);
  const report={};
  const timed=async seed=>{
    await beginReelAudio(audio,{seed});
    audio.setMusic(null);
    tickReelAudio(30);
    audio.play('hit');
    tickReelAudio(30);
    const base64=await finishReelAudio();
    check(audio.play===saved && audio.muted && !audio.ctx,'Live playback state was modified');
    const pcm=verify(Uint8Array.from(atob(base64),c=>c.charCodeAt(0)),60);
    const first=Math.floor(pcm.findIndex(value=>Math.abs(value)>2)/2);
    check(first>=23996 && first<24030,'Impact offset '+(first-24000));
    report.impactOffsetSamples=first-24000;
    return base64;
  };
  const a=await timed(42);
  check(a===await timed(42),'Same seed was not byte-identical');
  check(a!==await timed(43),'Different seeds produced the same noise');
  report.deterministic=true;
  const records=[];
  for (const id of Object.keys(lords)) {
    input.reset();
    await beginReelAudio(audio,{seed:111});
    const g=new Practice(host,{id,cls:'pemburu'});
    for (let i=0;i<360;i++) {
      if (i===90) input.down.add('attack');
      if (i===180) input.down.delete('attack');
      if (i===200) audio.setPaused(true);
      if (i===222) audio.setPaused(false);
      if (i===260) g.damageEnemy(g.opponent,1e6);
      if (!audio.paused) g.update(input);
      input.endFrame();
      tickReelAudio();
    }
    const pcm=verify(await finishReelAudio({format:'bytes'}),360);
    const stats=reelAudioStats();
    check(stats.calls.boss>=2 && stats.calls.creature>0 && stats.calls.bow>0,id+' missing live cues '+JSON.stringify(stats));
    check(stats.peak<.89 && stats.rms>.014 && stats.peakVoices<=56,'Bad mix '+id);
    check(pcm.some((v,k)=>k%2 && v!==pcm[k-1]),'Mono collapse');
    records.push({id,events:stats.events,peak:+stats.peak.toFixed(3),rms:+stats.rms.toFixed(3),voices:stats.peakVoices});
  }
  report.records=records;
  // A deterministic scene transition sequence including a paused windup,
  // a death release and a rematch on the same arena. Record it twice to
  // verify that scheduling is independent of clock jitter and bank warmup.
  async function rematch() {
    await beginReelAudio(audio,{seed:123});
    audio.setMusic('dungeon',2,'kadhaton_murni');
    audio.boss('batara_kala',2);
    audio.creature('batara_kala',.5,1.84,'eclipse');
    tickReelAudio(16);
    audio.setPaused(true);
    tickReelAudio(72);
    audio.setPaused(false);
    tickReelAudio(44);
    audio.play('die');
    audio.setMusic(null);
    tickReelAudio(35);
    audio.setMusic('dungeon',2,'kadhaton_murni');
    audio.boss('batara_kala',1);
    tickReelAudio(63);
    audio.boss('batara_kala',2);
    tickReelAudio(30);
    audio.boss('batara_kala',3);
    tickReelAudio(86);
    audio.boss(null,3);
    tickReelAudio(74);
    const bytes=await finishReelAudio({format:'bytes'});
    verify(bytes,420);
    return bytes;
  }
  const old=await rematch(), retry=await rematch();
  const pcmA=new Int16Array(old.buffer,44), pcmB=new Int16Array(retry.buffer,44);
  let diff=0, maxStep=0, first=-1, sum=0;
  for(let k=0;k<pcmA.length;k++) {
    const delta=Math.abs(pcmA[k]-pcmB[k]);
    if(delta>0) { if(first<0) first=k; diff++; maxStep=Math.max(maxStep,delta); sum+=delta*delta; }
  }
  report.rematchDelta={diff,first,maxStep,rms:Math.sqrt(sum/pcmA.length)};
  // Browser graph summation of simultaneous nodes can round at a different
  // final bit. Require exact timing and no delta above a single PCM16 step.
  check(maxStep<=1 && diff<pcmA.length*.005,'Rematch diverged '+JSON.stringify(report.rematchDelta));
  report.retry=true;

  async function volume(gain) {
    await beginReelAudio(audio,{music:0,effects:gain,seed:9941});
    audio.setMusic(null);
    audio.play('click');
    tickReelAudio(30);
    await finishReelAudio({format:'bytes'});
    return reelAudioStats().rms;
  }
  const ratio=await volume(.25)/await volume(1);
  check(Math.abs(ratio-.25)<.005,'Quiet mix was normalized away');
  report.gainRatio=ratio;

  await beginReelAudio(audio,{seed:1});
  audio.setMusic('dungeon',2,'kawah_bara');
  audio.boss('buto_ijo',1);
  for(let frame=0;frame<240;frame++) {
    for(const effect of ['fire','shock','crit','hit','dash','perfect','levelup']) audio.play(effect);
    tickReelAudio();
  }
  verify(await finishReelAudio({format:'bytes'}),240);
  const stress=reelAudioStats();
  check(stress.peakVoices===56 && stress.peak<=.876 && stress.rms>.02,'Stress mix exceeded its limit');
  report.stress={events:stress.events,voices:stress.peakVoices,peak:stress.peak,rms:stress.rms};
  // A silent export should leave the active session and player preferences intact.
  await beginReelAudio(audio,{music:0,effects:0});
  audio.setMusic('dungeon',2,'pura_senja');
  audio.boss('rangda');
  audio.play('fire');
  tickReelAudio(90);
  audio.play('die');
  audio.setMusic(null);
  tickReelAudio(30);
  const silent=verify(await finishReelAudio({format:'bytes'}),120);
  check(silent.every(v=>!v),'Export mute leaked');
  await beginReelAudio(audio);
  cancelReelAudio();
  check(audio.play===saved && audio.muted && !audio.ctx,'Cancel did not restore session');
  report.cleanup=true;
  return report;
}
