import { W, H, clamp } from '../config.js';
import { text, vignette } from '../ui.js';
import { getLanguage, setLanguage } from '../i18n.js';
import { INTRO_SHOTS, INTRO_VERSION, INTRO_DURATION, INTRO_SHOT_SECONDS } from '../intro-manifest.js';

const words = {
  title:['Pusaka yang Ternoda','The Corrupted Pusaka'],
  begin:['Mulai kisah','Begin story'], skip:['Lewati','Skip'], retry:['Coba lagi','Retry'],
  loading:['Menyiapkan kisah…','Preparing the story…'],
  error:['Ilustrasi belum dapat dimuat. Coba lagi atau lanjut ke judul.','The illustrations could not load. Retry or continue to the title.'],
  preview:['Preview visual — narasi Indonesia belum tersedia.','Visual preview — Indonesian narration is not available yet.'],
  sound:['Narasi tidak dapat diputar. Kisah berlanjut dengan teks.','Narration could not play. The story continues with captions.'],
};
const localized = key => words[key][getLanguage()==='en'?1:0];
const assetURL = name => new URL('../../assets/cinematic/'+name,import.meta.url).href;

export class Intro {
  constructor(app) {
    this.app=app;this.phase='loading';this.elapsed=0;this.lastNow=null;this.shot=-1;
    this.images=[];this.voices=[];this.voiceReady=false;this.disposed=false;this.leaving=false;this.loadToken=0;
    this.liveNodes=[];this.musicStep=-1;this.hadAudioFailure=false;this.timers=new Set();this.cancellers=new Set();
    this.playback=null;this.playbackShot=-1;this.playAttempt=0;this.voiceSources=[];this.voiceDurations=[];this.wasMuted=!!app.data.settings.muted;
    this.dom=typeof document.querySelector==='function';
    app.audio.setMusic(null);
    // The existing score owns a drone outside its scheduling timer.
    if(app.audio.drone){for(const n of [app.audio.drone.o,app.audio.drone.o2]){try{n.stop();}catch{}}app.audio.drone=null;}
    if(this.dom)this.mount();
    this.onVisibility=()=>{
      this.lastNow=null;
      if(document.hidden||this.app.orientationPaused){this.pauseVoice();this.stopScore();}
      else if(this.phase==='playing'){this.playVoice();}
    };
    document.addEventListener('visibilitychange',this.onVisibility);
    this.load();
  }

  mount() {
    if(!document.getElementById('intro-styles')){const link=document.createElement('link');link.id='intro-styles';link.rel='stylesheet';link.href=new URL('../../intro.css?v=kraton-kayon-1',import.meta.url).href;document.head.appendChild(link);}
    this.root=document.createElement('section');this.root.className='cinematic-overlay';this.root.setAttribute('aria-label','DIOBLO cinematic');
    this.skipButton=this.button(()=>this.finish(false));this.skipButton.className='cinematic-skip';
    this.gate=document.createElement('div');this.gate.className='cinematic-gate';
    this.heading=document.createElement('h1');this.heading.textContent='DIOBLO';this.gate.appendChild(this.heading);
    this.subtitle=document.createElement('p');this.gate.appendChild(this.subtitle);
    this.status=document.createElement('p');this.status.className='cinematic-status';this.status.setAttribute('role','status');this.gate.appendChild(this.status);
    this.languages=document.createElement('div');this.languages.className='cinematic-languages';
    for(const [id,label] of [['id','Bahasa Indonesia'],['en','English']]){const b=this.button(()=>{setLanguage(id);this.app.data.settings.language=id;this.app.persist();this.refreshDOM();});b.textContent=label;b.dataset.language=id;this.languages.appendChild(b);}
    this.gate.appendChild(this.languages);
    this.beginButton=this.button(()=>this.start());this.retryButton=this.button(()=>this.load());
    this.gate.append(this.beginButton,this.retryButton);
    this.captions=document.createElement('p');this.captions.className='cinematic-caption';this.captions.setAttribute('aria-live','off');
    this.notice=document.createElement('p');this.notice.className='cinematic-preview';
    this.root.append(this.skipButton,this.gate,this.captions,this.notice);document.body.appendChild(this.root);this.refreshDOM();
  }
  button(action){const b=document.createElement('button');b.type='button';b.addEventListener('click',e=>{e.stopPropagation();action();});return b;}

  loadImage(name) {
    return new Promise(resolve=>{
      const image=new Image();let done=false;
      const finish=result=>{if(done)return;done=true;clearTimeout(timer);this.timers.delete(timer);this.cancellers.delete(cancel);image.onload=image.onerror=null;resolve(result);};
      const cancel=()=>finish(null);const timer=setTimeout(cancel,8000);this.timers.add(timer);this.cancellers.add(cancel);
      image.onload=()=>finish(image);image.onerror=cancel;image.src=assetURL(name);
    });
  }
  loadVoice(name) {
    return new Promise(resolve=>{
      const audio=new Audio();audio.preload='auto';let done=false;
      const finish=result=>{if(done)return;done=true;clearTimeout(timer);this.timers.delete(timer);this.cancellers.delete(cancel);audio.oncanplaythrough=audio.onloadeddata=audio.onerror=null;if(!result){audio.removeAttribute('src');audio.load();}resolve(result);};
      const cancel=()=>finish(null);const timer=setTimeout(cancel,8000);this.timers.add(timer);this.cancellers.add(cancel);
      const ready=()=>{if(Number.isFinite(audio.duration)&&audio.duration>0&&audio.duration<=INTRO_SHOT_SECONDS)finish(audio);else if(Number.isFinite(audio.duration))cancel();};
      audio.oncanplaythrough=ready;audio.onloadeddata=ready;audio.onerror=cancel;audio.src=assetURL('narration/'+name);audio.load();
    });
  }
  async load() {
    const token=++this.loadToken;this.phase='loading';this.refreshDOM();
    for(const cancel of [...this.cancellers])cancel();
    this.releaseVoices();this.hadAudioFailure=false;this.voiceReady=false;
    if(typeof Image==='undefined'){this.phase='ready';this.refreshDOM();return;}
    const imageJobs=INTRO_SHOTS.map(s=>this.loadImage(s.image));
    const voiceJobs=typeof Audio==='function'?INTRO_SHOTS.map(s=>this.loadVoice(s.voice)):INTRO_SHOTS.map(()=>Promise.resolve(null));
    const [images,voices]=await Promise.all([Promise.all(imageJobs),Promise.all(voiceJobs)]);
    if(this.disposed||token!==this.loadToken){for(const a of voices)if(a){a.pause();a.removeAttribute('src');a.load();}return;}
    this.images=images;this.voices=voices;this.voiceSources=voices.map(a=>a?.src);this.voiceDurations=voices.map(a=>a?.duration);this.voiceReady=voices.every(Boolean);
    this.phase=images.every(Boolean)?'ready':'error';this.refreshDOM();
  }
  refreshDOM() {
    if(!this.dom||this.disposed)return;
    this.skipButton.textContent=localized('skip')+' · Esc';this.subtitle.textContent=localized('title');
    this.status.textContent=this.phase==='error'?localized('error'):this.phase==='loading'?localized('loading'):!this.voiceReady?localized('preview'):'';
    this.beginButton.textContent=localized('begin');this.beginButton.disabled=this.phase!=='ready';
    this.retryButton.textContent=localized('retry');this.retryButton.hidden=this.phase!=='error';
    this.gate.hidden=this.phase==='playing';
    this.notice.textContent=this.hadAudioFailure?localized('sound'):!this.voiceReady?localized('preview'):'';
    this.notice.hidden=this.phase!=='playing'||!this.notice.textContent;
    for(const b of this.languages.children)b.setAttribute('aria-pressed',String(b.dataset.language===getLanguage()));
    this.captions.hidden=this.phase!=='playing';
    const current=INTRO_SHOTS[Math.max(0,this.shot)];
    this.captions.textContent=this.phase==='playing'?current[getLanguage()==='en'?'en':'id']:'';
  }
  start() {
    if(this.phase!=='ready'||this.leaving)return;
    this.app.audio.unlock();this.wasMuted=!!this.app.data.settings.muted;this.phase='playing';this.elapsed=0;this.lastNow=performance.now();this.shot=-1;this.app.input.reset();this.syncShot();this.refreshDOM();
  }
  pauseVoice(){
    ++this.playAttempt;
    for(const a of this.voices)if(a)a.pause();
  }
  releaseVoices(){
    this.pauseVoice();
    for(const a of this.voices)if(a){a.onloadedmetadata=null;a.pause();a.removeAttribute('src');a.load();}
    this.voices=[];this.voiceSources=[];this.voiceDurations=[];this.playback=null;this.playbackShot=-1;
  }
  playVoice() {
    if(this.disposed||this.phase!=='playing'||document.hidden||this.app.orientationPaused||this.app.data.settings.muted)return;
    if(!this.voices[this.shot])return;
    // Reuse the first user-gesture-started media element. Safari grants
    // playback to an element, not to every separately preloaded clip.
    const a=this.playback ||= this.voices.find(Boolean);
    const shot=this.shot,attempt=++this.playAttempt;
    const offset=Math.max(0,this.elapsed-shot*INTRO_SHOT_SECONDS);
    const knownDuration=this.voiceDurations[shot];
    if(Number.isFinite(knownDuration)&&offset>=knownDuration){a.pause();return;}
    const fail=error=>{
      if(error?.name==='AbortError'||this.disposed||attempt!==this.playAttempt||document.hidden||this.app.data.settings.muted)return;
      this.hadAudioFailure=true;this.refreshDOM();
    };
    try {
      a.volume=.9;
      if(this.playbackShot!==shot){
        a.pause();this.playbackShot=shot;
        a.src=this.voiceSources[shot]||assetURL('narration/'+INTRO_SHOTS[shot].voice);a.load();
      }
      const seek=()=>{
        if(this.disposed||this.playbackShot!==shot||attempt!==this.playAttempt)return;
        try {a.currentTime=offset;} catch(error){fail(error);}
      };
      if(a.readyState===undefined||a.readyState>=1)seek();else a.onloadedmetadata=seek;
      // Call play now, while the Begin click/Enter gesture is still active;
      // its promise waits for the media to become playable.
      const promise=a.play();if(promise?.catch)promise.catch(fail);
    } catch(error){fail(error);}
  }
  syncShot() {
    const next=Math.min(INTRO_SHOTS.length-1,Math.floor(this.elapsed/INTRO_SHOT_SECONDS));
    if(next!==this.shot){this.pauseVoice();this.shot=next;this.playVoice();this.refreshDOM();this.score(true);}
  }
  score(gong=false) {
    const audio=this.app.audio,ctx=audio.ctx;if(!ctx||audio.muted||document.hidden)return;
    const tick=Math.floor(this.elapsed/1.75);if(!gong&&tick===this.musicStep)return;this.musicStep=tick;
    const freq=gong?82.4:110*[1,1.19,1.5,1.78,2.13][(tick*3)%5];
    for(const partial of [1,2.76]){
      const osc=ctx.createOscillator(),gain=ctx.createGain();osc.type='sine';osc.frequency.value=freq*partial;
      gain.gain.setValueAtTime(0,ctx.currentTime);gain.gain.linearRampToValueAtTime((gong?.09:.025)/(partial===1?1:3),ctx.currentTime+.025);gain.gain.exponentialRampToValueAtTime(.0001,ctx.currentTime+(gong?3:1.6));
      osc.connect(gain);gain.connect(audio.master);osc.start();osc.stop(ctx.currentTime+3.1);this.liveNodes.push(osc);osc.onended=()=>{this.liveNodes=this.liveNodes.filter(n=>n!==osc);osc.disconnect();gain.disconnect();};
    }
  }
  stopScore(){for(const n of this.liveNodes){try{n.stop();}catch{}}this.liveNodes=[];}
  update(input) {
    if(this.leaving)return;
    if(input.pressed('menu')){this.finish(false);return;}
    if(this.phase==='ready'&&input.pressed('confirm')){this.start();return;}
    if(this.phase!=='playing'||document.hidden){this.lastNow=null;return;}
    const now=performance.now();const dt=this.lastNow===null?0:Math.max(0,(now-this.lastNow)/1000);this.lastNow=now;
    this.elapsed=Math.min(INTRO_DURATION,this.elapsed+dt);
    if(this.elapsed>=INTRO_DURATION){this.finish(true);return;}
    this.syncShot();this.score();
    const muted=!!this.app.data.settings.muted;
    if(muted&&!this.wasMuted)this.pauseVoice();
    if(!muted&&this.wasMuted)this.playVoice();
    this.wasMuted=muted;
  }
  finish(completed) {
    if(this.leaving)return;this.leaving=true;
    // An incomplete production preview/failure must not suppress the final intro.
    if((this.phase==='ready'||this.phase==='playing')&&this.voiceReady&&!this.hadAudioFailure){this.app.data.settings.introSeenVersion=INTRO_VERSION;this.app.persist();}
    this.pauseVoice();this.stopScore();this.app.input.reset();if(this.root)this.root.hidden=true;this.app.go('title');
  }
  draw(ctx) {
    const shot=Math.max(0,this.shot),image=this.images[shot],reduced=this.app.data.settings.reducedMotion;
    const local=this.phase==='playing'?this.elapsed%INTRO_SHOT_SECONDS:0,u=local/INTRO_SHOT_SECONDS;
    ctx.save();ctx.fillStyle='#09090b';ctx.fillRect(0,0,W,H);
    if(image){
      const zoom=reduced?1.04:1.04+u*.06,scale=Math.max(W/image.width,H/image.height)*zoom;
      const [dx,dy]=INTRO_SHOTS[shot].pan;
      ctx.drawImage(image,(W-image.width*scale)/2+(reduced?0:(u-.5)*W*dx),(H-image.height*scale)/2+(reduced?0:(u-.5)*H*dy),image.width*scale,image.height*scale);
    }
    if(!reduced&&this.phase==='playing'){
      for(let i=0;i<10;i++){const drift=(this.elapsed*(3+i%3)+i*67)%(W+120)-60;ctx.fillStyle=`rgba(155,151,139,${.025+(i%3)*.012})`;ctx.beginPath();ctx.ellipse(drift,H*.73+(i%4)*8,70+(i%3)*25,6,0,0,Math.PI*2);ctx.fill();}
      for(let i=0;i<18;i++){const x=(i*79+Math.sin(this.elapsed+i)*4)%W,y=H-((this.elapsed*(4+i%5)+i*19)%H);ctx.fillStyle=i%3?'#b3864c':'#d7b87e';ctx.globalAlpha=.2;ctx.fillRect(x,y,.6,1);}
      ctx.globalAlpha=1;
    }
    vignette(ctx,.5);
    const fade=this.phase==='playing'?Math.min(1,local/.6,(INTRO_SHOT_SECONDS-local)/.6):1;
    if(fade<1){ctx.fillStyle=`rgba(0,0,0,${1-fade})`;ctx.fillRect(0,0,W,H);}
    if(shot===4&&local>3){ctx.globalAlpha=clamp((local-3)/1.2,0,1);text(ctx,'DIOBLO',W/2,H*.35,'#d4b585',{size:34,align:'center'});text(ctx,'LOKA KADHATON',W/2,H*.53,'#a89574',{size:10,align:'center'});ctx.globalAlpha=1;}
    if(!this.dom){text(ctx,localized('title'),W/2,70,'#d4b585',{size:16,align:'center'});text(ctx,this.phase==='playing'?INTRO_SHOTS[shot][getLanguage()==='en'?'en':'id']:localized(this.phase==='error'?'error':'begin'),W/2,H-35,'#eee0c8',{size:8,align:'center'});}
    ctx.restore();
  }
  dispose() {
    if(this.disposed)return;this.disposed=true;++this.loadToken;
    document.removeEventListener('visibilitychange',this.onVisibility);
    for(const cancel of [...this.cancellers])cancel();for(const timer of this.timers)clearTimeout(timer);this.timers.clear();
    this.releaseVoices();this.stopScore();
    this.root?.remove();this.images=[];this.app.input.reset();
  }
}
