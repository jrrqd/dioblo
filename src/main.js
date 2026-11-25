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
    this.fatal = null;

    this.data = Save.load();
    setLanguage(this.data.settings.language);
    this.audio.setMuted(!!this.data.settings.muted);
    this.interface = new Interface(this);
    loadAllAssets();
    // The text-size preference has to be applied before anything is drawn.
    setFontScale(this.data.settings.textScale || 1);
  }

  // ── persistence helpers ───────────────────────────────────────────────────

  get character() { return this.data.character; }
  set character(c) {
    if (c && this.data.settings.unlockMaxStats) maximizeCharacter(c);
    this.data.character = c;
    Save.save(this.data);
  }

  persist() { Save.save(this.data); }

  // Hard permadeath: the run is written to the Cakra ledger and the character
  // is erased. This is the only path out of a dead run.
  recordRun(run) {
    this.data = Save.recordRun(run);
    return this.data;
  }

  // ── scene plumbing ────────────────────────────────────────────────────────

  go(name, payload) {
    this.fadeDir = 1;
    this.pendingName = name;
    this.pending = () => this.makeScene(name, payload);
  }

  // Immediate switch, no fade. Used by the diag harness.
  goNow(name, payload) {
    this.scene?.dispose?.();
    this.input.reset();
    this.scene = this.makeScene(name, payload);
    this.sceneName = name;
    this.pendingName = name;
    this.pending = null;
    this.fade = 0;
    this.fadeDir = 0;
  }

  makeScene(name, payload) {
    switch (name) {
      case 'loading': return new Loading(this);
      case 'intro': return new Intro(this);
      case 'title': return new Title(this);
      case 'classSelect': return new ClassSelect(this);
      case 'hub': return new Hub(this);
      case 'game': return new Game(this, payload || {});
      case 'credits': return new Credits(this);
      default: return new Title(this);
    }
  }

  // ── scaling ──────────────────────────────────────────────────────────────

  resize() {
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const scale = Math.max(0.25, Math.min(vw / W, vh / H));
    this.scale = scale;
    const backing = this.data.settings.lowQuality ? 1 : 2;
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
      if (this.audioUnlocked) return;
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
    this.resize();
    window.addEventListener('resize', () => this.resize());
    this.installAudioUnlock();
    this.installErrorTrap();
    this.last = performance.now();
  }

  start() {
    this.prepare();
    // The loading screen runs first: it bakes every sprite sheet and ground
    // tile so the first playable frame is not a stutter.
    this.goNow('loading');
    requestAnimationFrame((t) => this.frame(t));
  }

  frame(now) {
    this.advance(now);
    requestAnimationFrame((t) => this.frame(t));
  }

  // One simulation + render step, split out from frame() so the diagnostic
  // runner can drive the game on a synthetic clock.
  advance(now) {
    // Clamp both ends. A negative delta (a clock that jumped backwards, a
    // restored tab) poisons the fixed-timestep accumulator and silently
    // freezes the simulation until it climbs back out of the hole.
    const dt = Math.max(0, Math.min(100, now - this.last));
    this.last = now;
    this.acc += dt;

    let steps = 0;
    while (this.acc >= STEP_MS && steps < MAX_STEPS) {
      try {
        this.step();
      } catch (e) {
        this.reportFatal(e);
        break;
      }
      this.acc -= STEP_MS;
      steps++;
    }
    if (steps === MAX_STEPS) this.acc = 0;

    try {
      this.draw();
    } catch (e) {
      this.reportFatal(e);
    }
  }

  step() {
    this.input.update ? this.input.update() : null;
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

    this.input.gameplay = this.sceneName === 'game' && !this.scene.showInv && !this.scene.showMap && !this.scene.char.pendingUpgrade && !this.scene.player.dead && !this.interface.blocking;
    if (this.scene && !this.interface.blocking) this.scene.update(this.input);
    this.input.endFrame();
  }

  draw() {
    const ctx = this.ctx;
    ctx.fillStyle = '#08080c';
    ctx.fillRect(0, 0, W, H);
    if (this.scene) this.scene.draw(ctx);
    this.interface.update();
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
  if (want === 'intro') { app.goNow('intro'); return; }
  const { makeCharacter, CLASSES } = await import('./classes.js');
  const cls = params.get('class') || 'satria';
  app.character = makeCharacter(cls, params.get('name') || 'Wijaya');
  app.data.character = app.character;
  // "?skills=2" grants the class skills at that rank. Without it every slot
  // in the HUD skill row is dark and unlearned, which is not what a run looks
  // like by the second floor.
  const skillsParam = params.get('skills');
  if (skillsParam !== null && skillsParam !== '') {
    const rank = Math.max(1, Math.min(5, Math.round(Number(skillsParam) || 1)));
    for (const sid of CLASSES[cls].skills) app.character.skills[sid] = rank;
  }
  const depth = Number(params.get('depth') || 1);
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
    m.runShot(app, Number(params.get('frames')) || 180, params.get('click'), params.get('hover'));
  });
} else {
  app.start();
  const want = params.get('scene');
  if (want) bootScene(want);
}
