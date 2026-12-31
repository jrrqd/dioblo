import { warmFloor } from './monster-motion.js';
import { Practice } from './practice.js';
import { Intro } from './scenes/intro.js';
import { maximizeCharacter } from './character-boost.js';
import { setLanguage } from './i18n.js';
import './locales/en.js';
import { Interface } from './interface.js';
import { loadAllAssets } from './painted.js';
// DIOBLO — Loka Kadhaton · boot, loop, scene machine.
//
// The scene machine is deliberately thin: a scene exposes update(input) and
// draw(ctx), and everything else (fades, errors, persistence) lives here.

import { W, H, STEP_MS } from './config.js';
import { setFontScale } from './ui.js';
import { Input } from './input.js';
import { audio } from './audio.js';
import * as Save from './save.js';
import { OnlineLobby } from './game-mode.js';
import { Title } from './scenes/title.js';
import { ClassSelect } from './scenes/classSelect.js';
import { Hub } from './scenes/hub.js';
import { Game } from './scenes/game.js';
import { Credits } from './scenes/credits.js';
import { Loading } from './scenes/loading.js';

const MAX_STEPS = 4;

class App {
  constructor() {
    this.canvas = document.getElementById('screen');
    this.ctx = this.canvas.getContext('2d', { alpha: false });
    this.ctx.imageSmoothingEnabled = true;

    this.input = new Input(this.canvas);
    this.audio = audio;
    this.scene = null;
    this.sceneName = '';
    this.acc = 0;
    this.last = 0;
    this.fade = 0;       // 0 clear, 1 black
    this.fadeDir = 0;   // 1 fading out, -1 fading in
    this.pending = null;
    this.audioUnlocked = false;
    this.frameCount = 0;
    this.nextFrame = t => this.frame(t);
    this.fatal = null;

    this.data = Save.load();
    setLanguage(this.data.settings.language);
    this.audio.setMuted(!!this.data.settings.muted);
    this.interface = new Interface(this);
    this.worldArt=null;
    if(typeof window!=='undefined' && typeof Worker!=='undefined')this.audio.prewarm?.();
    // The text-size preference has to be applied before anything is drawn.
    setFontScale(this.data.settings.textScale || 1);
  }

  // Explicit callers (including deterministic captures) can await the same load.
  get assetsLoaded() {
    return this.worldArt ||= loadAllAssets();
  }

  // ── persistence helpers ───────────────────────────────────────────────────

  get character() { return this.data.character; }
  set character(c) {
    if (c && this.data.settings.unlockMaxStats) maximizeCharacter(c);
    this.data.character = c;
    this.persist();
  }

  persist() {
    const g=this.scene;
    if(this.sceneName==='game' && !g?.practice && g?.player && !g.player.dead && g.char===this.character){
      g.char.hp=g.player.hp;
      g.char.mana=g.player.mana;
      g.char.hasSavedVitals=true;
    }
    Save.save(this.data);
  }

  checkpointCampaign() {
    if(this.sceneName!=='game' || this.scene?.practice || this.scene?.char!==this.character)return;
    if(this.scene.player.dead)this.scene.finishDeath();
    else this.persist();
  }

  // Hard permadeath: the run is written to the Cakra ledger and the character
  // is erased. This is the only path out of a dead run.
  recordRun(run) {
    this.data = Save.recordRun(run);
    return this.data;
  }

  // ── scene plumbing ────────────────────────────────────────────────────────

  go(name, payload) {
    if(!OnlineLobby && (name==='online' || name==='onlineLobby'))return;
    this.checkpointCampaign();
    this.fadeDir = 1;
    this.pendingName = name;
    this.pending = () => this.makeScene(name, payload);
  }

  // Immediate switch, no fade. Used by the diag harness.
  goNow(name, payload) {
    if(!OnlineLobby && (name==='online' || name==='onlineLobby'))return;
    this.scene?.dispose?.();
    this.input.reset();
    this.scene = this.makeScene(name, payload);
    this.sceneName = name;
    this.pendingName = name;
    this.pending = null;
    this.fade = 0;
    this.fadeDir = 0;
  }

  leavePractice(returnTo,id,result) {
    if(!this.scene?.practice || this.pending)return;
    this.interface.bestiaryId=id;
    this.interface.practiceResult={id,result};
    if(this.scene.drill)this.interface.practiceResult.drill={...this.scene.drill};
    this.go(returnTo,{reopenArchive:true});
  }

  startOnline(session,OnlineGame) {
    if(!OnlineLobby)return;
    this.onlineScene=OnlineGame;
    this.goNow('online',{session});
  }

  makeScene(name, payload) {
    if(name==='hub' || name==='game' || payload?.reopenArchive)void this.assetsLoaded;
    if(payload?.reopenArchive) {
      const scene=name==='hub'?new Hub(this):new Title(this);
      if(name==='hub')scene.openPanel('gema');
      else scene.panel='gema';
      return scene;
    }
    switch (name) {
      case 'loading': return new Loading(this);
      case 'intro': return new Intro(this);
      case 'title': return new Title(this);
      case 'classSelect': return new ClassSelect(this,payload?.trial || OnlineLobby ? payload : undefined);
      case 'onlineLobby': return new OnlineLobby(this,payload);
      case 'online': return new this.onlineScene(this,payload);
      case 'hub': return new Hub(this);
      case 'game': return payload?.practice ? new Practice(this,payload) : new Game(this, payload || {});
      case 'credits': return new Credits(this);
      default: return new Title(this);
    }
  }

  // ── scaling ──────────────────────────────────────────────────────────────

  syncOrientation() {
    const blocked=!!this.portrait?.matches;
    if(blocked===!!this.orientationPaused)return;
    this.orientationPaused=blocked;
    this.input.reset();
    this.input.endFrame();
    this.acc=0;
    this.last=performance.now();
    this.audio.orientationPaused=blocked;
    this.audio.syncPlayback();
    this.scene?.onVisibility?.();
    const gate=this.interface.rotate;
    if(blocked){
      if(gate.showModal)gate.showModal();
      else gate.setAttribute('open','');
    }else{
      if(gate.close)gate.close();
      else gate.removeAttribute('open');
    }
  }

  resize() {
    this.syncOrientation();
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const scale = Math.max(0.25, Math.min(vw / W, vh / H));
    this.scale = scale;
    // Keep layout and hit tests in logical pixels while rasterising up to Full HD.
    const displayScale = scale * Math.min(2,window.devicePixelRatio || 1);
    const backing = this.data.settings.lowQuality ? 1 : Math.min(4,Math.max(2,Math.round(displayScale)));
    this.worldScale = this.maxWorldScale = Math.min(backing,Math.max(2,Math.round(scale*2)/2));
    this.slowFrames = 0;
    this.fastFrames = 0;
    this.canvas.width = W * backing;
    this.canvas.height = H * backing;
    this.canvas.style.width = W * scale + 'px';
    this.canvas.style.height = H * scale + 'px';
    this.ctx.imageSmoothingEnabled = true;
    this.ctx.setTransform(backing, 0, 0, backing, 0, 0);
    // Setting the canvas size clears it. Repaint straight away so a window
    // resize never shows a black frame, and so a capture taken after the
    // layout settles still has the scene on it.
    if (this.scene) this.draw();
  }

  // ── audio unlock ──────────────────────────────────────────────────────────

  installAudioUnlock() {
    const unlock = () => {
      if (this.audioUnlocked || this.orientationPaused) return;
      this.audioUnlocked = true;
      audio.unlock();
      audio.setMuted(!!this.data.settings.muted);
    };
    window.addEventListener('keydown', unlock);
    window.addEventListener('pointerdown', unlock);
  }

  // A throw inside step() or draw() would kill the rAF chain and freeze the
  // game on its last frame with no explanation. Catch it, show it, keep going.
  installErrorTrap() {
    window.addEventListener('error', (e) => this.reportFatal(e.error || e.message));
    window.addEventListener('unhandledrejection', (e) => this.reportFatal(e.reason));
  }

  reportFatal(err) {
    const msg = err && err.stack ? err.stack : String(err);
    this.fatal = msg;
    window.__diag = window.__diag || {};
    window.__diag.fatal = msg;
    if (this.fatalShown) return;
    this.fatalShown = true;
    try {
      const el = document.createElement('div');
      el.id = 'fatal';
      el.style.cssText = 'position:fixed;inset:0;z-index:99;background:#140608;color:#ffb0a0;' +
        'font:12px/1.4 ui-monospace,monospace;padding:16px;white-space:pre-wrap;overflow:auto';
      el.textContent = 'DIOBLO hit an error:\n\n' + msg;
      document.body.appendChild(el);
    } catch {
      // No DOM available; the diag report still carries the stack.
    }
  }

  // ── loop ──────────────────────────────────────────────────────────────────

  // Sets up the canvas, audio and error trap without starting the loop.
  prepare() {
    if(this.interface.rotate){
      // A tablet can report a fine primary pointer while a trackpad is attached.
      const mobile=!!navigator.userAgentData?.mobile || /iPad|iPhone|Android|iPod/i.test(navigator.userAgent) ||
        (navigator.platform==='MacIntel' && navigator.maxTouchPoints>1);
      this.portrait=window.matchMedia(mobile?'(orientation: portrait)':'(pointer: coarse) and (orientation: portrait)');
      const sync=()=>this.syncOrientation();
      if(this.portrait.addEventListener)this.portrait.addEventListener('change',sync);
      else this.portrait.addListener(sync);
      // Some mobile browsers grant this only in fullscreen. The portrait
      // gate remains authoritative if the API is absent or denied.
      const lock=()=>{
        if(!mobile && !this.interface.coarse.matches)return;
        try{window.screen?.orientation?.lock?.('landscape')?.catch(()=>{});}catch{}
      };
      document.addEventListener('fullscreenchange',()=>{if(document.fullscreenElement)lock();});
      window.addEventListener('pointerdown',lock,{once:true});
      lock();
      sync();
    }
    this.resize();
    window.addEventListener('resize', () => this.resize());
    this.installAudioUnlock();
    this.installErrorTrap();
    document.addEventListener('visibilitychange',()=>{
      this.pacing?.reset();
      this.acc=0;
      this.last=performance.now();
      if(document.hidden)this.checkpointCampaign();
    });
    window.addEventListener('pagehide',()=>this.checkpointCampaign());
    this.last = performance.now();
  }

  start() {
    this.prepare();
    // The opening warms the artwork needed by the next scene.
    this.goNow('loading');
    requestAnimationFrame(this.nextFrame);
  }

  frame(now) {
    // Only adjust world detail on the live clock. HUD and type stay native.
    const dt=now-this.last;
    if(this.pacing) this.pacing.begin(this,dt);
    else if((this.sceneName==='game' || this.sceneName==='online' || this.sceneName==='hub') && !document.hidden && dt>0 && dt<100 && !this.data.settings.lowQuality) {
      this.slowFrames=dt>22 ? this.slowFrames+1 : Math.max(0,this.slowFrames-1);
      this.fastFrames=dt<18 ? this.fastFrames+1 : 0;
      if(this.slowFrames>=20 && this.worldScale>1) {
        this.worldScale=Math.max(1,this.worldScale-.5);
        this.slowFrames=0;
      } else if(this.fastFrames>=240 && this.worldScale<this.maxWorldScale) {
        this.worldScale=Math.min(this.maxWorldScale,this.worldScale+.5);
        this.fastFrames=0;
      }
    }
    this.advance(now);
    requestAnimationFrame(this.nextFrame);
  }

  // One simulation + render step, split out from frame() so the diagnostic
  // runner can drive the game on a synthetic clock.
  advance(now, render=true) {
    this.syncOrientation();
    if(this.orientationPaused || document.hidden){this.last=now;this.acc=0;return;}
    // Clamp both ends. A negative delta (a clock that jumped backwards, a
    // restored tab) poisons the fixed-timestep accumulator and silently
    // freezes the simulation until it climbs back out of the hole.
    const dt = Math.max(0, Math.min(100, now - this.last));
    this.last = now;
    this.acc += dt;

    let steps = 0;
    // WebView rounds callback timestamps. Carry a sub-millisecond debt
    // instead of alternating skipped frames and double simulation ticks.
    const due = this.pacing ? STEP_MS - .25 : STEP_MS;
    while (this.acc >= due && steps < MAX_STEPS) {
      try {
        this.pacing?.capture(this);
        this.step();
      } catch (e) {
        this.reportFatal(e);
        break;
      }
      this.acc -= STEP_MS;
      steps++;
    }
    if (steps === MAX_STEPS) this.acc = 0;
    if (!render) return;
    const smooth = this.pacing?.canBlend(this);
    if (!steps && this.frameCount>0 && !smooth) return;

    try {
      if (smooth) this.pacing.draw(this, Math.max(0,this.acc / STEP_MS), steps);
      else this.draw();
    } catch (e) {
      this.reportFatal(e);
    }
  }

  step() {
    if(this.orientationPaused)return;
    this.input.update?.(this);
    this.frameCount++;

    if (this.pending && this.fadeDir === 1) {
      this.fade = Math.min(1, this.fade + 0.18);
      if (this.fade >= 1) {
        const make = this.pending;
        this.pending = null;
        this.scene?.dispose?.();
        this.input.reset();
        this.scene = make();
        // The scene name has to follow the scene. It used to be set only by
        // goNow(), so after a faded transition the app still called itself
        // whatever it was before -- which is how a run that descended into the
        // dungeon was still reported as being in the hub.
        this.sceneName = this.pendingName || this.sceneName;
        this.fadeDir = -1;
      }
    } else if (this.fadeDir === -1) {
      this.fade = Math.max(0, this.fade - 0.13);
      if (this.fade <= 0) this.fadeDir = 0;
    }

    this.input.hubWalk = this.sceneName==='hub' && !this.scene.panel && !this.interface.blocking;
    this.input.fullWorldInput = this.sceneName==='online' && !this.scene.showMap;
    this.input.gameplay = this.sceneName==='online' && !this.scene.showMap && !this.scene.player?.dead || this.sceneName === 'game' && !this.scene.showInv && !this.scene.showMap && !this.scene.trial?.phase && !this.scene.char.pendingUpgrade && !this.scene.player.dead && !this.interface.blocking;
    this.audio.setPaused?.(this.sceneName==='game' && !!(this.interface.blocking || this.scene.showInv || this.scene.showMap || this.scene.trial?.phase || this.scene.char.pendingUpgrade));
    if (this.scene && !this.interface.blocking) this.scene.update(this.input);
    this.input.endFrame();
  }

  draw(syncUI=true) {
    const ctx = this.ctx;
    ctx.fillStyle = '#08080c';
    ctx.fillRect(0, 0, W, H);
    if (this.scene) this.scene.draw(ctx);
    if(syncUI)this.interface.update();
    if (this.fade > 0) {
      ctx.fillStyle = `rgba(6,6,9,${this.fade})`;
      ctx.fillRect(0, 0, W, H);
    }
  }
}

export const app = new App();

// ── boot modes ───────────────────────────────────────────────────────────────

const params = new URLSearchParams(typeof location !== 'undefined' ? location.search : '');

// Boots straight into a scene. `?scene=hub|game|classSelect|credits|intro`.
// The hub and the dungeon need a character, so one is always supplied.
async function bootScene(want) {
  // Cinematic replay must never create or replace a saved character.
  if (!['classSelect','hub','game'].includes(want)) {
    app.goNow(['intro','title','credits','loading','onlineLobby'].includes(want)?want:'title');
    return;
  }
  const { makeCharacter, CLASSES } = await import('./classes.js');
  const cls = Object.hasOwn(CLASSES,params.get('class')) ? params.get('class') : 'satria';
  const gender=params.get('gender')==='female'?'female':'male';
  // Opening the hero gallery must not create or replace a saved run.
  if(want==='classSelect'){
    if(params.has('shot')){
      app.data=structuredClone(app.data);
      app.persist=()=>{};
      app.recordRun=()=>{};
    }
    app.goNow('classSelect');
    if(params.has('class') || params.has('gender'))app.scene.setSelection?.(cls,gender);
    return;
  }
  // Synthetic captures must never replace or erase the player's campaign.
  const scenario=['class','gender','seed','skills','name','depth','panel'].some(key=>params.has(key));
  if(params.has('shot') || scenario) {
    app.data=structuredClone(app.data);
    app.persist=()=>{};
    app.recordRun=()=>{};
    app.data.character=makeCharacter(cls,params.get('name') || 'Wijaya',gender);
    if(app.data.settings.unlockMaxStats)maximizeCharacter(app.data.character);
  } else if(!app.character)app.character=makeCharacter(cls,'Wijaya',gender);
  // "?skills=2" grants the class skills at that rank. Without it every slot
  // in the HUD skill row is dark and unlearned, which is not what a run looks
  // like by the second floor.
  const skillsParam = params.get('skills');
  if (skillsParam !== null && skillsParam !== '') {
    const rank = Math.max(1, Math.min(5, Math.round(Number(skillsParam) || 1)));
    for (const sid of CLASSES[cls].skills) app.character.skills[sid] = rank;
  }
  const depth = Math.max(1,Math.floor(Number(params.get('depth') || app.character.floor)) || 1);
  // A seed makes the capture reproducible. Without one the dungeon is
  // generated from the clock, so two runs of the same scene show different
  // dungeons and cannot be compared pixel for pixel.
  const seedParam = params.get('seed');
  const seed = seedParam !== null && seedParam !== '' ? Number(seedParam) : undefined;
  app.goNow(want, want === 'game' ? { depth, seed } : undefined);
  // A hub panel can be opened straight from the URL, so the capture harness can
  // photograph every station panel without walking there first.
  const panel = params.get('panel');
  if (panel && app.scene && typeof app.scene.openPanel === 'function') {
    // With a seed, the blessing offer is rolled from that seed, so the Kiai
    // panel captures the same three offers every time.
    let rng;
    if (seed !== undefined) {
      const { mulberry32 } = await import('./dungeon.js');
      rng = mulberry32(seed >>> 0);
    }
    app.scene.openPanel(panel, rng);
  }
}

// `?diag=1` drives the game on a synthetic clock and writes a health report
// into the DOM instead of animating. tools/diagnose.sh reads that report back
// out of real headless Chrome, which is the only check that exercises Web
// Audio, a real canvas and a real DOM.
if (params.has('diag')) {
  import('./diag.js').then((m) => m.runDiag(app, Number(params.get('frames')) || 3000));
} else if (params.has('perf')) {
  // Performance profiler. See src/perf.js.
  import('./perf.js').then(async (m) => {
    app.prepare();
    await m.runPerf(app, Number(params.get('frames')) || 300);
  });
} else if (params.has('shot')) {
  // Deterministic capture. See src/shot.js for why the live loop cannot be
  // screenshotted in headless Chrome.
  import('./shot.js').then(async (m) => {
    app.prepare();
    const want = params.get('scene') || 'title';
    await bootScene(want);
    // The synthetic clock never yields to image decoders during a capture.
    app.draw();
    const { waitForPaintings } = await import('./scenes/menu-art.js');
    const world = want==='game' || want==='hub'
      ? (await import('./temple-renderer.js')).templeRenderer() : null;
    await Promise.all([app.assetsLoaded,app.scene?.rewardReady,app.scene?.heroReady,waitForPaintings(),world?.ready,world?.courtLight?.ready,warmFloor(app.scene?.enemies||[])]);
    m.runShot(app, Number(params.get('frames')) || 180, params.get('click'), params.get('hover'));
  });
} else {
  app.start();
  const want = params.get('scene');
  if(OnlineLobby && params.get('mode')==='online') {
    app.goNow('onlineLobby');
  } else if (params.has('primbon') || params.get('rush')==='1') {
    // Opening a field guide must leave the active character and save intact.
    app.goNow('title');
    app.interface.bestiaryId=params.get('primbon')||'buto_ijo';
    app.interface.openRun=params.get('rush')==='1';
    void app.assetsLoaded;
    app.scene.panel='gema';
  } else if (want) bootScene(want);
}
