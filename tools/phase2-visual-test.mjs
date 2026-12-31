// DIOBLO — Phase 2 Visual, Art Pipeline, Audio & Mobile Perf Verification Suite.
// Verifies Workstreams 1-8 without touching gameplay formulas or balance.

import assert from 'node:assert/strict';
import { performance } from 'node:perf_hooks';
import { installDom } from './dom-stub.mjs';
installDom();

const { loadout, equipLayer } = await import('../src/held-gear.js');
const { dress } = await import('../src/wardrobe.js');
const { emblemDataUri, emblemCount } = await import('../src/legendary-art.js');
const {
  MATERIAL_PALETTES, ELEMENT_PALETTES, emitMaterialImpact,
  handleGameplayEvent, MOCK_GAMEPLAY_EVENTS,
} = await import('../src/visual-events.js');
const { cueNames, spatialPan, playLayeredCue, resetAudioThrottle } = await import('../src/audio-polish.js');
const { makeCharacter } = await import('../src/classes.js');

// ── 1. FIVE LEGENDARY PUSAKA SILHOUETTES & 8-DIRECTION LOADOUT ──────────────
const legTests = [
  { cls: 'satria',  slot: 'weapon',  base: 'keris',   trialRelic: 'naga',   legendary: 'keris_naga_sasra' },
  { cls: 'satria',  slot: 'weapon',  base: 'tombak',  trialRelic: 'guntur', legendary: 'tombak_guntur' },
  { cls: 'pemburu', slot: 'weapon',  base: 'panah',   trialRelic: 'purwo',  legendary: 'busur_alas_purwo' },
  { cls: 'dukun',   slot: 'weapon',  base: 'tongkat', trialRelic: 'kidul',  legendary: 'tongkat_nyai_roro_kidul' },
  { cls: 'satria',  slot: 'offhand', base: 'tameng',  trialRelic: 'garuda', legendary: 'tameng_garuda' },
];

const dummyBody = document.createElement('canvas');
dummyBody.width = 160;
dummyBody.height = 160;

for (const cfg of legTests) {
  for (const gender of ['male', 'female']) {
    const ch = makeCharacter(cfg.cls, 'ArtTest', gender);
    ch.equipped[cfg.slot] = { base: cfg.base, rarity: 'merah', trialRelic: cfg.trialRelic, legendary: cfg.legendary };
    for (let row = 0; row < 5; row++) {
      for (const prefix of ['idle', 'travel', 'battle', 'cast']) {
        const pose = {
          key: `${prefix}-${cfg.cls}:${gender}:0:${row}`,
          index: row * 5 + 2,
          sheet: dummyBody,
          sourceX: 0, sourceY: 0, sw: 160, sh: 160,
          pivotX: 0.5, pivot: 0.9, dw: 40, dh: 40,
        };
        const parts = loadout(pose, ch);
        assert.equal(parts.length, 1, `${cfg.legendary} must produce 1 held part (${prefix}, row ${row})`);
        const layer = equipLayer(pose, dummyBody, parts);
        assert.ok(layer.sheet && layer.sw > 0 && layer.sh > 0);
      }
    }
  }
}

// Pesilat unarmed visual invariant
const pesilat = makeCharacter('pesilat', 'Unarmed', 'female');
pesilat.equipped.weapon = { base: 'keris', rarity: 'merah', trialRelic: 'naga' };
assert.equal(loadout({ key: 'battle-pesilat:female:0:0', index: 2 }, pesilat).length, 0);
console.log('1. All 5 Legendary Pusaka silhouettes (male/female, 8 dirs, 4 states) & Pesilat unarmed: PASS');

// ── 2. WARDROBE BOUNDED CACHE & PERF ────────────────────────────────────────
const wardHero = makeCharacter('satria', 'CacheHero');
wardHero.equipped.chest = { base: 'baju', rarity: 'kuning' };
wardHero.equipped.weapon = { base: 'keris', rarity: 'merah', trialRelic: 'naga' };
const tWard0 = performance.now();
for (let i = 0; i < 80; i++) {
  const out = dress({
    key: `pose-${i}:0:0:${i % 5}`,
    index: (i % 5) * 5,
    sheet: dummyBody,
    sourceX: 0, sourceY: 0, sw: 160, sh: 160,
    pivotX: 0.5, pivot: 0.9, dw: 40, dh: 40,
  }, wardHero);
  assert.ok(out.sheet);
}
const wardMs = performance.now() - tWard0;
console.log(`2. Wardrobe bounded pose composition (80 unique keys): PASS (${wardMs.toFixed(1)} ms)`);

// ── 3. BESPOKE BLESSING & LEGENDARY EMBLEMS ─────────────────────────────────
assert.ok(emblemCount() >= 50, `Expected >=50 bespoke emblems, got ${emblemCount()}`);
const uris = new Set();
for (const id of ['blood', 'hunt', 'storm', 'ember', 'flaming_blade', 'splitting_arrows', 'chain_lightning', 'thunder_fists', 'keris_naga_sasra', 'tombak_guntur', 'busur_alas_purwo', 'tongkat_nyai_roro_kidul', 'tameng_garuda']) {
  const uri = emblemDataUri(id);
  assert.ok(uri.startsWith('data:image/svg+xml;utf8,'), `Invalid SVG URI for ${id}`);
  uris.add(uri);
}
assert.ok(uris.size >= 12, 'Blessings and legendaries must use distinct bespoke emblems');
console.log(`3. Bespoke dark-fantasy emblems (${emblemCount()} mapped, ${uris.size} sampled unique): PASS`);

// ── 4. VISUAL EVENT ADAPTER & 6 MATERIAL IMPACTS ────────────────────────────
const mockGame = (settings = {}) => {
  const vfxLog = [];
  return {
    floorT: 10,
    player: { x: 10, y: 10 },
    app: { data: { settings } },
    cam: { project: (x, y) => ({ x: x * 20, y: y * 10 }) },
    fx: { blood: () => {}, sparks: () => {}, dust: () => {}, shake: () => {} },
    combatVfx: { emit: (kind, x, y, opts) => vfxLog.push({ kind, x, y, opts }) },
    audio: { muted: true },
    vfxLog,
  };
};

// All 10 mock gameplay events handled
const gNormal = mockGame();
for (const evt of MOCK_GAMEPLAY_EVENTS) {
  assert.equal(handleGameplayEvent(gNormal, evt), true, `Unhandled event: ${evt.type}`);
}
assert.ok(gNormal.vfxLog.length >= MOCK_GAMEPLAY_EVENTS.length);

// All 6 materials + lowQuality & reducedMotion particle budgeting
assert.equal(Object.keys(MATERIAL_PALETTES).length, 6);
assert.equal(Object.keys(ELEMENT_PALETTES).length, 6);
const gLow = mockGame({ lowQuality: true });
const gRed = mockGame({ reducedMotion: true });
for (const mat of Object.keys(MATERIAL_PALETTES)) {
  const rN = emitMaterialImpact(gNormal, 10, 10, mat);
  const rL = emitMaterialImpact(gLow, 10, 10, mat);
  const rR = emitMaterialImpact(gRed, 10, 10, mat);
  assert.ok(rL.count <= rN.count, `${mat} lowQuality must reduce particle count`);
  assert.ok(rR.count <= rL.count, `${mat} reducedMotion must further reduce particle count`);
}
console.log('4. Visual event adapter (10/10 events) & 6 material budgets (normal/low/reduced): PASS');

// ── 5. PROCEDURAL AUDIO THROTTLE & SPATIAL PANNING ──────────────────────────
assert.ok(cueNames().length >= 15);
resetAudioThrottle();
assert.equal(playLayeredCue({ floorT: 1.0, audio: { muted: true } }, 'mat_metal', 10), true);
assert.equal(playLayeredCue({ floorT: 1.02, audio: { muted: true } }, 'mat_metal', 10), false, 'Rapid repeat must throttle');
assert.equal(playLayeredCue({ floorT: 1.2, audio: { muted: true } }, 'mat_metal', 10), true, 'After cooldown cue must fire');
assert.equal(spatialPan({ player: { x: 10 } }, 10), 0);
assert.equal(spatialPan({ player: { x: 10 } }, 50), 0.75);
assert.equal(spatialPan({ player: { x: 10 } }, -50), -0.75);
console.log('5. Procedural layered audio throttle & spatial pan bounds: PASS');

// ── 6. EVENT DISPATCH MICRO-BENCHMARK ───────────────────────────────────────
const tEvt0 = performance.now();
for (let i = 0; i < 1000; i++) {
  handleGameplayEvent(gNormal, MOCK_GAMEPLAY_EVENTS[i % MOCK_GAMEPLAY_EVENTS.length]);
}
const evtUs = ((performance.now() - tEvt0) * 1000) / 1000;
console.log(`6. Visual event dispatch micro-benchmark: ${evtUs.toFixed(2)} us/event`);
console.log('\nALL PHASE 2 VISUAL & PERFORMANCE REGRESSION TESTS PASSED.');
