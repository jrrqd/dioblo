// DIOBLO · shared acoustic space for the score, combat and menu.
import { playEnvironment } from './audio/environment.js';
import { playHero } from './audio/hero-voices.js';
import { RATE, instruments, parts, renderInstrument } from './audio/ensemble.js';
import { habitats, creatures } from './audio/wilds.js';
import { lords, warnings, encounters } from './audio/lords.js';
import { playSilat, silatCues } from './audio/pesilat.js';
import { arrange } from './audio/score.js';

const COMBAT = new Set([...silatCues,'swing','bow','magic','dash','hit','crit','hurt','fire','shock','spirit','poison','perfect']);
const COOLDOWN = {hit:.044, die:.09, coin:.052, pickup:.065, hover:.045, swing:.055, magic:.065};

export class Audio {
  constructor() {
    this.ctx = null;
    this.random = Math.random;
    this.paused = false;
    // A manual clock is used only by the offline gameplay reel renderer.
    this.manualTime = null;
    this.muted = false;
    this.mix = {music:1,effects:1};
    try {
      const saved=JSON.parse(localStorage.getItem('dioblo.mix.v1'));
      for (const key of Object.keys(this.mix)) {
        if (Number.isFinite(saved?.[key])) this.mix[key]=Math.max(0,Math.min(1,saved[key]));
      }
    } catch { /* Storage disabled or a malformed older preference. */ }
    this.prints = new Map();
    this.guardian = null;
    this.phase = 1;
    this.track = null;
    this.intensity = 0;
    this.musicTimer = null;
    this.samples = new Map();
    this.voices = new Set();
    this.lastSound = new Map();
    this.lastCombat = -Infinity;
    this.step = 0;
  }

  get now() {
    return this.manualTime ?? this.ctx.currentTime;
  }

  get audible() {
    return this.ctx && !this.orientationPaused && !this.muted && (this.manualTime!==null ||
      (!document.hidden && this.ctx.state==='running'));
  }

  unlock() {
    if (this.ctx) {
      if (['suspended','interrupted'].includes(this.ctx.state)) this.ctx.resume().catch(()=>{});
      return;
    }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    const ctx = new AC();
    this.connectGraph(ctx);
    ctx.onstatechange = () => this.syncPlayback();
    document.addEventListener('visibilitychange',()=>this.syncPlayback());
    for (const [name,samples] of this.prints) this.install(name,samples);
    this.prints.clear();
    this.prewarm();
    this.syncPlayback();
  }

  // Live playback and offline capture deliberately share the entire graph,
  // including the two early reflections, limiter and sampled noise source.
  connectGraph(ctx) {
    this.ctx=ctx;
    const bus = volume => {
      const node = ctx.createGain();
      node.gain.value = volume;
      return node;
    };
    this.master = bus(this.muted ? 0 : .72);
    const limiter = ctx.createDynamicsCompressor();
    limiter.threshold.value = -15;
    limiter.knee.value = 10;
    limiter.ratio.value = 5;
    limiter.attack.value = .003;
    limiter.release.value = .19;
    this.master.connect(limiter);
    limiter.connect(ctx.destination);
    this.musicGain = bus(.56*this.mix.music);
    this.sfxGain = bus(.84*this.mix.effects);
    this.musicGain.connect(this.master);
    this.sfxGain.connect(this.master);

    // Two early reflections and a filtered tail, shared by the entire ensemble.
    const hall = bus(.17);
    const fxSend = bus(.43);
    this.musicGain.connect(hall);
    this.sfxGain.connect(fxSend);
    fxSend.connect(hall);
    for (const [seconds,pan] of [[.083,-.62],[.141,.62]]) {
      const echo = ctx.createDelay(.2);
      echo.delayTime.value = seconds;
      const stone = ctx.createBiquadFilter();
      stone.frequency.value = 2300;
      stone.Q.value = .3;
      const returnGain = bus(.29);
      hall.connect(echo);
      echo.connect(stone);
      stone.connect(returnGain);
      returnGain.connect(echo);
      this.route(stone,this.master,pan);
    }
    // Reuse one random excitation per session, with a new read offset per hit.
    this.noise = ctx.createBuffer(1,ctx.sampleRate,ctx.sampleRate);
    const channel = this.noise.getChannelData(0);
    for (let i=0;i<channel.length;i++) channel[i]=this.random()*2-1;

  }

  setMix(key,value) {
    if (!Object.hasOwn(this.mix,key) || !Number.isFinite(value)) return;
    const v=this.mix[key]=Math.max(0,Math.min(1,value));
    const bus=key==='music' ? this.musicGain : this.sfxGain;
    if (bus) bus.gain.setTargetAtTime(v*(key==='music'?.56:.84),this.now,.018);
    try { localStorage.setItem('dioblo.mix.v1',JSON.stringify(this.mix)); } catch {}
  }

  install(name,samples) {
    if (!this.ctx) {
      this.prints.set(name,samples);
      return;
    }
    const buffer=this.ctx.createBuffer(1,samples.length,RATE);
    buffer.copyToChannel(samples,0);
    this.samples.set(name,buffer);
    if (instruments.includes(name) && instruments.every(id=>this.samples.has(id))) this.syncPlayback();
  }

  // Only render PCM until an actual user gesture unlocks Web Audio. Module
  // workers bypass the page import map, so version their complete dependency
  // chain. The watchdog covers an old cached worker returning a partial bank.
  prewarm() {
    if (this.warming || this.manualTime!==null || typeof window==='undefined') return;
    this.warming=true;
    const missing=new Set(parts);
    let worker, timer, recovering=false;
    const accept=({name,samples})=>{
      if (!missing.has(name) || !(samples instanceof Float32Array) || !samples.length) return;
      missing.delete(name);
      this.install(name,samples);
      if (!missing.size) {
        clearTimeout(timer);
        worker?.terminate();
      }
    };
    const fallback=()=>{
      if (recovering || !missing.size) return;
      recovering=true;
      clearTimeout(timer);
      worker?.terminate();
      // Render only missing parts and yield between them on restricted browsers.
      function next() {
        const name=missing.values().next().value;
        if (!name) return;
        accept({name,samples:renderInstrument(name)});
        if (missing.size) setTimeout(next,20);
      }
      setTimeout(next,0);
    };
    try {
      worker=new Worker(new URL('./audio/print.js?v=heroes1',import.meta.url),{type:'module'});
      worker.onmessage=event=>accept(event.data);
      worker.onerror=event=>{ event.preventDefault(); fallback(); };
      worker.onmessageerror=fallback;
      timer=setTimeout(fallback,8000);
    } catch { fallback(); }
  }

  route(source,output,pan) {
    if (!pan || !this.ctx.createStereoPanner) {
      source.connect(output);
      return;
    }
    const stereo = this.ctx.createStereoPanner();
    stereo.pan.value = pan;
    source.connect(stereo);
    stereo.connect(output);
  }

  setMuted(muted) {
    if (this.muted===!!muted) return;
    this.muted = !!muted;
    this.syncPlayback();
  }

  setPaused(paused) {
    if (this.paused===!!paused) return;
    this.paused=!!paused;
    // Keep transport and menu feedback alive. Retire pending windup notes
    // instead of playing a stale strike when the player closes a long menu.
    if (this.scoreBus) this.scoreBus.gain.setTargetAtTime(this.paused?.29:1,this.now,.068);
    if (this.paused) {
      this.releaseBus('cueBus');
      this.releaseBus('silatBus');
    }
  }

  releaseBus(key) {
    const old=this[key];
    if (!old) return;
    const now=this.now;
    old.gain.cancelScheduledValues(now);
    old.gain.setTargetAtTime(0,now,.042);
    for (const voice of this.voices) {
      if (voice.bus!==old) continue;
      voice.endsAt=Math.min(voice.endsAt ?? Infinity,now+.22);
      voice.stop(voice.endsAt);
    }
    this[key]=null;
  }

  busFor(key,output) {
    if (!this[key]) {
      this[key]=this.ctx.createGain();
      this[key].connect(output);
    }
    return this[key];
  }

  setMusic(track,intensity=0,region='') {
    if (track) this.prewarm();
    if (this.track===track && this.intensity===intensity && this.region===region && !this.guardian) return;
    const lost=this.track==='dungeon' && !track && this.audible &&
      this.now-(this.lastSound.get('die')??-Infinity)<.2;
    this.releaseBus('cueBus');
    this.releaseBus('silatBus');
    this.releaseBus('endingBus');
    this.lastCall=-Infinity;
    this.lastSound.clear();
    this.paused=false;
    this.guardian=null;
    this.phase=1;
    this.region = region;
    this.track = track;
    this.intensity = intensity;
    this.lastCombat = -Infinity;
    this.step = 0;
    this.stopScore();
    this.syncPlayback();
    if (lost) {
      const bus=this.busFor('endingBus',this.musicGain);
      this.sample('rebab',.69,.21,-.2,this.now+.045,bus);
      this.sample('kecapi',.5,.2,.2,this.now+.29,bus);
    }
  }

  stopScore() {
    if (this.musicTimer!==null) clearInterval(this.musicTimer);
    this.musicTimer = null;
    this.releaseBus('scoreBus');
  }

  syncPlayback() {
    if (!this.ctx) return;
    const now = this.now;
    const enabled = this.audible;
    this.master.gain.setTargetAtTime(enabled ? .72 : 0,now,.009);
    if (!enabled) {
      this.stopScore();
      for (const voice of this.voices) voice.stop(now+.045);
      return;
    }
    if (!this.track || this.scoreBus || !instruments.every(name=>this.samples.has(name))) return;
    this.scoreBus = this.ctx.createGain();
    this.scoreBus.gain.value = 0;
    this.scoreBus.gain.setTargetAtTime(this.paused?.29:1,now,.062);
    this.scoreBus.connect(this.musicGain);
    this.nextNoteAt = now+.045;
    this.nextGust = now+.06;
    this.nextAccent = now+1.5+this.random()*2;
    this.schedule();
    if (this.manualTime===null) this.musicTimer = setInterval(()=>this.schedule(),90);
  }

  schedule() {
    if (!this.scoreBus) return;
    const now = this.now;
    const habitat = this.track==='dungeon' && habitats[this.region];
    if (habitat && this.voices.size<32) {
      if (this.nextGust<=now+.15) {
        this.ambient(habitat,now+.16,false);
        this.nextGust=now+4+this.random()*2;
      }
      if (this.nextAccent<=now+.15 && now-this.lastCombat>3) {
        this.ambient(habitat,now+.16,true);
        this.nextAccent=now+5+this.random()*7;
      }
    }
    // Never replay the backlog after a suspended tab or a stalled renderer.
    if (this.nextNoteAt<now) this.nextNoteAt = now+.015;
    while (this.nextNoteAt<now+.23) {
      const at = this.nextNoteAt;
      const heat = Math.max(0,Math.min(1,(this.lastCombat+7-at)/3));
      const track = this.intensity>=2 ? 'lord' : this.track;
      this.nextNoteAt += arrange(track,this.step++,heat,(name,rate,volume,pan,delay)=>{
        this.sample(name,rate,volume,pan,at+delay,this.scoreBus);
      },this.region,this.guardian,this.phase);
    }
  }

  ambient([center,q,volume,detail],at,accent) {
    const ctx=this.ctx, bus=this.scoreBus;
    const pan=(this.random()-.5)*1.4;
    const drift=.84+this.random()*.32;
    const breeze=(freq,resonance,duration,level,delay)=>{
      const when=at+delay;
      const air=ctx.createBufferSource();
      air.buffer=this.noise;
      air.loop=true;
      air.playbackRate.value=drift;
      const band=ctx.createBiquadFilter();
      band.type='bandpass';
      band.Q.value=resonance;
      band.frequency.setValueAtTime(freq*drift,when);
      band.frequency.exponentialRampToValueAtTime(freq*1.38,when+duration*.47);
      band.frequency.exponentialRampToValueAtTime(freq*.72,when+duration);
      const gain=ctx.createGain();
      gain.gain.setValueAtTime(0,when);
      gain.gain.linearRampToValueAtTime(level,when+duration*.34);
      gain.gain.linearRampToValueAtTime(0,when+duration);
      air.connect(band);
      band.connect(gain);
      this.route(gain,bus,pan);
      this.start(air,bus,when,when+duration,this.random());
    };
    if (!accent) return breeze(center,q,6.8,volume,0);
    switch(detail) {
      case 'wail': this.sample('suling',.69*drift,.046,pan,at,bus); break;
      case 'stone': this.sample('bamboo',.51*drift,.068,pan,at,bus); break;
      case 'bell': this.sample('kettle',2*drift,.041,pan,at,bus); break;
      case 'drop':
        this.sample('key',1.82*drift,.04,pan,at,bus);
        this.sample('key',1.79*drift,.019,-pan,at+.31,bus);
        break;
      case 'insect':
        for(let i=0;i<3;i++) breeze(3700,32,.105,.072,i*.14);
        break;
      case 'embers':
        for(let i=0;i<3;i++) breeze(1300+this.random()*1800,1,.064,.086,i*.17+this.random()*.09);
        break;
    }
  }

  boss(id,phase=1) {
    if (id && !Object.hasOwn(encounters,id)) return;
    phase=id ? Math.min(3,Math.max(1,Math.floor(phase)||1)) : 1;
    if (this.guardian===id && this.phase===phase) return;
    const previous=this.guardian, entering=id!==previous;
    this.guardian=id;
    this.phase=phase;
    if (!id) this.intensity=1;
    // Enter on a downbeat, then keep the pulse through later phase changes.
    if (entering) {
      this.releaseBus('cueBus');
      this.releaseBus('endingBus');
      this.step=0;
      this.stopScore();
      this.syncPlayback();
    }
    const ctx=this.ctx;
    if (!this.audible) return;
    const now=this.now;
    if (!id) {
      if (previous) {
        const bus=this.busFor('endingBus',this.musicGain);
        this.sample('gong',1,.34,0,now,bus);
        [1,1.334,1.754,2].forEach((rate,i)=>this.sample('kecapi',rate,.24,(i-1.5)*.18,now+i*.15,bus));
      }
      return;
    }
    const part=encounters[id];
    const bus=this.busFor('cueBus',this.sfxGain);
    this.sample('bedug',.72,.52,0,now,bus);
    this.sample(part.signal,part.bend,.225,-.28,now+.091,bus);
    if (phase>1) {
      this.sample(id==='kumbookarno'?'choir':id,.78,.17,.11,now+.035,bus);
      this.sample(part.signal,part.bend*1.51,.14,.32,now+.25,bus);
      if (phase===3) this.sample('gong',.66,.32,0,now+.17,bus);
    }
  }

  creature(id,pan=0,windup=.7,attack='') {
    const ctx=this.ctx;
    if (!this.audible || this.paused ||
        !creatures.includes(id) || !this.samples.has(id)) return;
    const now=this.now, boss=lords[id];
    if (this.voices.size>=(boss?52:42)) return;
    if (now-(this.lastSound.get(id)??-Infinity)<(boss?.46:1.4) ||
        (!boss && now-(this.lastCall??-Infinity)<.43)) return;
    this.lastCall=this.lastCombat=now;
    this.lastSound.set(id,now);
    pan=Math.max(-.8,Math.min(.8,pan));
    const bus=this.busFor('cueBus',this.sfxGain);
    this.sample(id,.947+this.random()*.106,boss?.235:.154,pan,now,bus);
    if (boss) {
      const move=warnings.get(attack);
      this.sample(boss.signal,boss.bend,.12,pan,now+.043,bus);
      if (!move?.cue) return;
      const [voice,from,middle,to]=move.cue;
      const span=Math.max(.14,Math.min(2,windup || move.windup)-.155);
      const spread=move.action==='step' ? .43 : move.action==='weave' ? .26 : 0;
      const level=voice==='key' ? .105 : .18;
      this.sample(voice,from,.75*level,pan*.52-spread,now+span*.39,bus);
      if (move.finisher) this.sample(voice,middle,level,pan,now+span*.7,bus);
      this.sample(voice,to,level,pan*.52+spread,now+span,bus);
    }
  }

  start(source,bus,at,stop,offset) {
    if (this.voices.size>=56) return;
    source.bus = bus;
    if (this.manualTime!==null) {
      // Offline contexts defer onended until rendering. Track lifetimes to
      // apply the same voice limits while constructing a full timeline.
      source.endsAt=stop ?? at+source.buffer.duration/source.playbackRate.value;
    }
    this.voices.add(source);
    source.onended = () => {
      this.voices.delete(source);
      source.disconnect();
    };
    if (offset===undefined) source.start(at);
    else source.start(at,offset);
    if (stop) source.stop(stop);
  }

  sample(name,rate,volume,pan,at,bus=this.sfxGain) {
    const buffer = this.samples.get(name);
    if (!buffer) return;
    const source = this.ctx.createBufferSource();
    source.buffer = buffer;
    source.playbackRate.value = rate;
    const gain = this.ctx.createGain();
    gain.gain.value = volume;
    source.connect(gain);
    this.route(gain,bus,pan);
    this.start(source,bus,at);
  }

  envelope(at,duration,volume,attack,bus=this.sfxGain,pan=0) {
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0,at);
    gain.gain.linearRampToValueAtTime(volume,at+attack);
    gain.gain.exponentialRampToValueAtTime(.0001,at+duration);
    this.route(gain,bus,pan);
    return gain;
  }

  hero(char,cue) {
    playHero(this,char,cue);
  }

  play(name,options) {
    const ctx = this.ctx;
    if (!this.audible) return;
    const now = this.now;
    if (name==='ventWarning' || name==='ventImpact' || name==='break')
      return playEnvironment(this,name,options);
    if (COMBAT.has(name)) this.lastCombat=now;
    if (now-(this.lastSound.get(name)??-Infinity)<(COOLDOWN[name]??.024)) return;
    if (this.voices.size>=48 && name!=='levelup' && name!=='perfect') return;
    this.lastSound.set(name,now);

    const silat=silatCues.includes(name);
    if (silat && this.paused) return;
    const bus=silat ? this.busFor('silatBus',this.sfxGain) : this.sfxGain;
    const pan=silat ? Math.max(-.45,Math.min(.45,options?.pan || 0)) : 0;
    const variation = .961+this.random()*.078;
    const tone = (from,to,duration,volume,delay=0,wave='sine',attack=.004)=>{
      const at = now+delay;
      const source = ctx.createOscillator();
      source.type = wave;
      source.frequency.setValueAtTime(from,at);
      source.frequency.exponentialRampToValueAtTime(to,at+duration*.8);
      source.connect(this.envelope(at,duration,volume,attack,bus,pan));
      this.start(source,bus,at,at+duration+.01);
    };
    const air = (from,to,duration,volume,delay=0,attack=.007)=>{
      const at = now+delay;
      const source = ctx.createBufferSource();
      source.buffer = this.noise;
      const filter = ctx.createBiquadFilter();
      filter.type='bandpass';
      filter.Q.value=.79;
      filter.frequency.setValueAtTime(from*variation,at);
      filter.frequency.exponentialRampToValueAtTime(to,at+duration*.7);
      source.connect(filter);
      filter.connect(this.envelope(at,duration,volume,attack,bus,pan));
      this.start(source,bus,at,at+duration,this.random()*(1-duration));
    };
    if (silat) {
      const sample=(id,rate,volume,delay=0,offset=0)=>{
        this.sample(id,rate,volume,pan+offset,now+delay,bus);
      };
      playSilat(name,options,variation,air,tone,sample);
      return;
    }
    const chime = (rate,volume,delay=0,pan=0)=>{
      if (this.samples.has('key')) this.sample('key',rate,volume,pan,now+delay);
      else tone(656*rate,656*rate,.23,volume*.5,delay);
    };

    switch(name) {
      case 'giantRoar':
        this.sample('choir',.48,.22,0,now);
        tone(105,39,.94,.24,0,'triangle',.06);
        tone(161,63,.87,.14,.07,'triangle',.08);
        air(330,1210,.78,.63,.02,.14);
        air(950,170,.61,.54,.28);
        break;
      case 'giantWind':
        for(let i=0;i<3;i++)this.sample('bamboo',.61+i*.27,.24,0,now+i*.18);
        air(300,2800,.72,.46,0,.26);
        break;
      case 'giantLift':
        tone(68,208,.86,.17,0,'triangle',.15);
        this.sample('gong',1.38,.18,0,now);
        break;
      case 'giantRoll':
        air(2600,170,.43,.7);
        for(let i=0;i<4;i++)tone(122,41,.13,.21,i*.073,'triangle');
        break;
      case 'giantImpact':
        this.sample('bedug',.68,.48,0,now);
        tone(136,34,.55,.32);
        air(3900,320,.29,.58);
        air(750,160,.53,.47,.04);
        break;
      case 'hit':
      case 'crit': {
        const heavy = name==='crit';
        air(heavy?3900:2400,510,.14,.36);
        tone(188*variation,heavy?41:69,.18,.31);
        if (heavy) chime(.87,.20,.011);
        break;
      }
      case 'hurt':
        tone(198,48,.32,.24,0,'triangle');
        air(1240,270,.25,.44);
        break;
      case 'die':
        tone(144*variation,44,.68,.23);
        air(620,180,.69,.34,.02,.055);
        break;
      case 'swing':
        air(1080,6200,.18,.42,0,.048);
        air(1900,420,.16,.22,.043);
        break;
      case 'dash':
        air(540,3800,.27,.37,0,.061);
        tone(231,75,.23,.12,.02);
        break;
      case 'perfect':
        chime(1,.21,0,-.28);
        chime(1.51,.15,.067,.28);
        air(4100,780,.43,.14,.04,.05);
        break;
      case 'bow':
        air(3100,700,.13,.22);
        tone(530*variation,188,.17,.16,0,'triangle');
        break;
      case 'magic':
        tone(345*variation,826,.26,.14);
        chime(1.33,.105,.027);
        break;
      case 'fire':
        air(490,1800,.59,.58,0,.064);
        air(2100,350,.54,.31,.115,.045);
        tone(120,44,.42,.23);
        for(let i=0;i<3;i++) air(4600,1800,.058,.14,.075+i*.093);
        break;
      case 'ice':
        chime(1.78,.15);
        chime(2,.1,.04);
        break;
      case 'shock':
        for(let i=0;i<3;i++) air(5900,550,.113,.42,i*.051);
        tone(1520,94,.13,.14,0,'triangle');
        break;
      case 'pickup':
        tone(750,1090,.15,.09);
        break;
      case 'coin':
        chime(2.13*variation,.125);
        tone(1960*variation,1970*variation,.096,.053,.027);
        break;
      case 'treasure':
        [1,1.51,2].forEach((rate,i)=>chime(rate,.17,i*.071,(i-1)*.24));
        break;
      case 'poison':
        air(1900,700,.43,.21);
        tone(177,338,.15,.14,.065);
        tone(146,263,.16,.12,.16);
        break;
      case 'spirit':
        tone(246,330,.65,.13);
        tone(370,493,.58,.095,.065);
        air(2150,750,.48,.112,0,.13);
        break;
      case 'levelup':
        [1,1.334,1.513,2,2.67].forEach((rate,i)=>chime(rate,.22,i*.096,(i-2)*.18));
        this.sample('gong',1.0,.31,0,now+.28);
        break;
      case 'click':
        tone(709,416,.068,.095,0,'triangle');
        break;
      case 'hover':
        tone(820,742,.052,.053);
        break;
      case 'equip':
        air(3100,1350,.13,.18);
        chime(.61,.115,.028);
        break;
      case 'tirta':
        // A low bronze bowl ringing beneath two descending water drops.
        chime(.78,.15);
        tone(1230,580,.14,.085,.04,'sine');
        tone(970,430,.23,.07,.18,'sine');
        air(2100,850,.42,.06,.03,.06);
        break;
      case 'potion':
        tone(310,737,.25,.11);
        tone(514,977,.22,.087,.067);
        break;
      case 'door':
      case 'descend':
      case 'boss':
        this.sample('gong',name==='boss'?.75:1,.46,0,now);
        air(470,120,.81,.33,.02,.13);
        tone(90,40,.75,.19);
        break;
      case 'error':
        tone(209,146,.19,.127,0,'triangle');
        break;
    }
  }
}

export const audio = new Audio();
