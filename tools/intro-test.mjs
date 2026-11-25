import assert from 'node:assert/strict';
import { installDom } from './dom-stub.mjs';
installDom();
const { app }=await import('../src/main.js');
const { makeCharacter }=await import('../src/classes.js');
const { INTRO_DURATION, INTRO_SHOTS, INTRO_VERSION, needsIntro }=await import('../src/intro-manifest.js');
const { load }=await import('../src/save.js');
const { getLanguage, setLanguage }=await import('../src/i18n.js');
assert.equal(INTRO_DURATION,35);assert.equal(INTRO_SHOTS.length,5);
assert.ok(needsIntro({}));assert.equal(needsIntro({introSeenVersion:INTRO_VERSION}),false);
app.character=makeCharacter('satria','Untouched');app.data.stash=[{uid:'kept'}];app.persist();
const original=JSON.stringify({character:app.character,stash:app.data.stash});
let clock=0;performance.now=()=>clock;
const input={pressed:()=>false};
function voice(){return {currentTime:0,plays:0,pauses:0,pause(){this.pauses++;},play(){this.plays++;return Promise.resolve();},removeAttribute(){},load(){}};}
function ready(){app.goNow('intro');const scene=app.scene;scene.phase='ready';scene.voiceReady=true;scene.voices=INTRO_SHOTS.map(voice);return scene;}
let scene=ready();scene.start();assert.equal(scene.phase,'playing');assert.equal(scene.shot,0);
clock=7100;scene.update(input);assert.equal(scene.shot,1);assert.equal(scene.playback,scene.voices[0]);assert.ok(scene.playback.plays>1);assert.equal(scene.playbackShot,1);
const elapsed=scene.elapsed;document.hidden=true;scene.onVisibility();clock=20000;scene.update(input);assert.equal(scene.elapsed,elapsed);
document.hidden=false;scene.onVisibility();scene.update(input);clock+=100;scene.update(input);assert.ok(scene.elapsed<8);
clock+=35000;scene.update(input);assert.equal(app.pendingName,'title');assert.equal(load().settings.introSeenVersion,INTRO_VERSION);
assert.equal(JSON.stringify({character:app.character,stash:app.data.stash}),original);
const old=scene;app.goNow('title');assert.equal(old.disposed,true);assert.equal(old.voices.length,0);
app.scene.activate(app.scene.buttons.find(b=>b.id==='intro'));assert.equal(app.pendingName,'intro');
app.data.settings.introSeenVersion=0;scene=ready();scene.finish(false);assert.equal(load().settings.introSeenVersion,INTRO_VERSION);
app.data.settings.introSeenVersion=0;scene=ready();scene.phase='error';scene.finish(false);assert.equal(app.data.settings.introSeenVersion,0);
scene=ready();scene.voiceReady=false;scene.start();clock+=36000;scene.update(input);assert.equal(app.data.settings.introSeenVersion,0);
scene=ready();app.data.settings.muted=true;scene.start();assert.equal(scene.voices[0].plays,0);app.data.settings.muted=false;scene.update(input);assert.ok(scene.playback.plays>0);
const plays=scene.playback.plays;app.data.settings.muted=true;scene.update(input);assert.ok(scene.playback.pauses>0);app.data.settings.muted=false;scene.update(input);assert.ok(scene.playback.plays>plays);
scene.voiceDurations[scene.shot]=1;scene.elapsed=2;const endedPlays=scene.playback.plays;scene.playVoice();assert.equal(scene.playback.plays,endedPlays);
setLanguage('en');scene.draw(app.ctx);assert.equal(getLanguage(),'en');setLanguage('id');scene.draw(app.ctx);
scene.dispose();scene.dispose();assert.equal(scene.liveNodes.length,0);
// A cancelled play promise must not poison a later shot or a muted session.
scene=ready();let rejectPlay;scene.voices[0].play=()=>new Promise((_,reject)=>{rejectPlay=reject;});scene.start();scene.pauseVoice();rejectPlay(new Error('cancelled after pause'));await Promise.resolve();assert.equal(scene.hadAudioFailure,false);
scene.voices[0].play=()=>Promise.reject(Object.assign(new Error('interrupted'),{name:'AbortError'}));scene.playVoice();await Promise.resolve();assert.equal(scene.hadAudioFailure,false);
scene.voices[0].play=()=>Promise.reject(new Error('playback unavailable'));scene.playVoice();await Promise.resolve();assert.equal(scene.hadAudioFailure,true);
// Reject overlong narration before it can be cut off by the seven-second shot.
const originalAudio=globalThis.Audio;
for(const duration of [6.4,7.1]){
  globalThis.Audio=class{constructor(){this.duration=duration;}removeAttribute(){}load(){queueMicrotask(()=>this.onloadeddata?.());}};
  const clip=await scene.loadVoice('test.mp3');assert.equal(!!clip,duration<=7);
}
if(originalAudio===undefined)delete globalThis.Audio;else globalThis.Audio=originalAudio;
const released=scene.voices;await scene.load();assert.equal(scene.voices.length,0);assert.ok(released.every(a=>a.pauses>0));scene.dispose();
console.log('Intro passed: 35-second timeline, first-launch version, completion/skip/failure, preview honesty, replay, hidden pause, mute, localization, cleanup and unchanged save.');
