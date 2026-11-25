// DIOBLO — Loka Kadhaton · performance profiler.
//
//   ?perf=1&scene=game&frames=300&variant=noMap
//
// Drives the real game on a synthetic clock and reports how long each frame
// costs and how many canvas operations it spends. "It feels slow" is not a
// measurement; this is.
//
// The canvas context is wrapped with counters, so the report says not just
// "a frame takes 12 ms" but "a frame spends 900 drawImage calls and creates
// 14 gradients", which is what actually points at the hot spot.
//
// VARIANTS switch one subsystem off at a time, so the cost of each part can
// be attributed instead of guessed at.
//
// The report lands in #perf-report for tools/perf.mjs to read back.

import { makeCharacter } from './classes.js';
import { Lighting } from './lighting.js';

const SCENES = ['title', 'classSelect', 'hub', 'game', 'credits'];

// Every 2D context operation worth counting.
const COUNTED = [
  'drawImage', 'fillRect', 'strokeRect', 'clearRect', 'fill', 'stroke',
  'arc', 'ellipse', 'fillText', 'strokeText', 'createRadialGradient',
  'createLinearGradient', 'createPattern', 'getImageData', 'putImageData',
  'save', 'restore', 'translate', 'scale', 'rotate', 'setTransform',
  'beginPath', 'closePath', 'clip',
];

function instrument(ctx) {
  if (!ctx || ctx.__diobloInstrumented) return null;
  const counts = Object.create(null);
  for (const name of COUNTED) {
    const orig = ctx[name];
    if (typeof orig !== 'function') continue;
    counts[name] = 0;
    ctx[name] = function (...args) {
      counts[name]++;
      return orig.apply(this, args);
    };
  }
  ctx.__diobloInstrumented = true;
  return counts;
}

function reset(counts) {
  for (const k in counts) counts[k] = 0;
}

// ── variants ───────────────────────────────────────────────────────────────
//
// Each variant turns exactly one subsystem off so its cost can be measured
// against the baseline. They are restored between runs.

const ORIGINALS = new Map();
function stash(obj, key) {
  if (!ORIGINALS.has(obj)) ORIGINALS.set(obj, new Map());
  const m = ORIGINALS.get(obj);
  if (!m.has(key)) m.set(key, obj[key]);
}
function restoreAll() {
  for (const [obj, m] of ORIGINALS) {
    for (const [k, v] of m) obj[k] = v;
  }
  ORIGINALS.clear();
}

const VARIANTS = {
  baseline: () => {},

  // The floor plan repaint: one fillRect per tile, every frame.
  noMap: (scene) => {
    stash(scene, 'drawMinimap');
    stash(scene, 'drawBigMap');
    scene.drawMinimap = () => {};
    scene.drawBigMap = () => {};
  },

  // The light map: a gradient created and an arc filled per light, then a
  // full-screen multiply composite.
  noLight: () => {
    stash(Lighting.prototype, 'add');
    stash(Lighting.prototype, 'apply');
    Lighting.prototype.add = () => {};
    Lighting.prototype.apply = () => {};
  },

  // Only the light POOLS are skipped; the full-screen multiply still happens.
  noLightAdd: () => {
    stash(Lighting.prototype, 'add');
    Lighting.prototype.add = () => {};
  },

  // Only the full-screen multiply is skipped; the pools are still built.
  noLightApply: () => {
    stash(Lighting.prototype, 'apply');
    Lighting.prototype.apply = () => {};
  },

  // The HUD: panels, bars, text.
  noHud: (scene) => {
    stash(scene, 'drawHud');
    scene.drawHud = () => {};
  },

  // Particles and blood decals.
  noFx: (scene) => {
    if (!scene.fx) return;
    stash(scene.fx, 'drawParticles');
    stash(scene.fx, 'drawDecals');
    scene.fx.drawParticles = () => {};
    scene.fx.drawDecals = () => {};
  },

  // Draw NOTHING at all. If the slow frames survive this, they are not the
  // game's drawing — they are the browser or the harness.
  nothing: (scene) => {
    stash(scene, 'draw');
    scene.draw = () => {};
  },

  // The per-frame vignette gradient.
  noStep: () => {},

  noVignette: (scene, ctx) => {
    stash(ctx, 'createRadialGradient');
    ctx.createRadialGradient = () => ({ addColorStop() {}, fillStyle: '#000' });
  },
};

export async function runPerf(app, frames = 300) {
  const params = new URLSearchParams(location.search);
  const want = params.get('scene');
  const variantName = params.get('variant') || 'baseline';
  const variant = VARIANTS[variantName] || VARIANTS.baseline;
  const report = { ok: false, variant: variantName, scenes: [], errors: [] };

  const counts = instrument(app.ctx);
  let t = 0;

  const drive = (n, label) => {
    // Warm-up frames are excluded: the first frames pay for lazy baking.
    for (let i = 0; i < 30; i++) {
      t += 1000 / 60;
      app.advance(t);
    }
    const scene = app.scene;
    variant(scene, app.ctx);
    const noStep = variantName === 'noStep';
    if (noStep) { stash(app, 'step'); app.step = () => {}; }
    // Instrument the light map's own context too; it is a separate canvas
    // and its gradient churn does not show up on the main context.
    const lightCounts = scene && scene.lighting ? instrument(scene.lighting.ctx) : null;

    reset(counts);
    const ops = Object.create(null);
    const lightOps = Object.create(null);
    let total = 0, upd = 0, drw = 0;
    const samples = [];
    let heapMin = Infinity, heapMax = 0, heapSum = 0, heapN = 0;
    const slowIdx = [];
    let alloc = 0;
    let lastUsed = null;
    const perf = window.performance;
    for (let i = 0; i < n; i++) {
      t += 1000 / 60;
      const a = performance.now();
      if (!noStep) app.step();
      const b = performance.now();
      app.draw();
      const c = performance.now();
      if (perf.memory) {
        const used = perf.memory.usedJSHeapSize;
        if (used < heapMin) heapMin = used;
        if (used > heapMax) heapMax = used;
        heapSum += used;
        heapN++;
        // Sum only the POSITIVE deltas: that is the allocation churn between
        // frames, with the collector's drops ignored.
        if (lastUsed !== null && used > lastUsed) alloc += used - lastUsed;
        lastUsed = used;
      }
      upd += b - a;
      drw += c - b;
      total += c - a;
      samples.push(c - a);
      if (c - a > 4) slowIdx.push(i);
      for (const k in counts) ops[k] = (ops[k] || 0) + counts[k];
      reset(counts);
      if (lightCounts) {
        for (const k in lightCounts) lightOps[k] = (lightOps[k] || 0) + lightCounts[k];
        reset(lightCounts);
      }
    }
    restoreAll();
    samples.sort((x, y) => x - y);
    const per = {};
    for (const k in ops) per[k] = +(ops[k] / n).toFixed(1);
    const lper = {};
    for (const k in lightOps) lper[k] = +(lightOps[k] / n).toFixed(1);
    report.scenes.push({
      label,
      frames: n,
      msPerFrame: +(total / n).toFixed(3),
      msUpdate: +(upd / n).toFixed(3),
      msDraw: +(drw / n).toFixed(3),
      p50: +samples[Math.floor(n * 0.5)].toFixed(3),
      p95: +samples[Math.floor(n * 0.95)].toFixed(3),
      max: +samples[n - 1].toFixed(3),
      over4ms: +(samples.filter((s) => s > 4).length / n * 100).toFixed(1),
      heapMinMB: heapN ? +(heapMin / 1048576).toFixed(2) : null,
      heapMaxMB: heapN ? +(heapMax / 1048576).toFixed(2) : null,
      heapAvgMB: heapN ? +(heapSum / heapN / 1048576).toFixed(2) : null,
      allocKBPerFrame: heapN ? +(alloc / n / 1024).toFixed(2) : null,
      slowIdx: slowIdx.slice(0, 60),
      opsPerFrame: per,
      lightOpsPerFrame: lper,
    });
  };

  try {
    const list = want ? [want] : SCENES;
    for (const name of list) {
      if (name === 'hub' || name === 'game') {
        app.character = makeCharacter('satria', 'Perf');
        app.data.character = app.character;
      }
      // A fixed seed, or every run lays out a different dungeon and the
      // numbers cannot be compared.
      const payload = name === 'game'
        ? { depth: Number(params.get('depth') || 1), seed: Number(params.get('seed') || 12345) }
        : undefined;
      app.goNow(name, payload);
      drive(Number(params.get('frames')) || 300, name);
    }
    report.ok = report.errors.length === 0 && report.scenes.length > 0;
  } catch (e) {
    report.errors.push('perf: ' + ((e && e.stack) || e));
  }

  window.__perf = report;
  const el = document.createElement('pre');
  el.id = 'perf-report';
  el.textContent = JSON.stringify(report, null, 2);
  document.body.appendChild(el);
  return report;
}
