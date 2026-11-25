// DIOBLO — Loka Kadhaton · headless smoke test.
//
// Boots the REAL game code against a minimal DOM/Canvas stub and drives it
// through every scene on a synthetic clock. Runtime errors surface here
// instead of in a browser console.
//
//   node tools/headless.mjs

import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.join(__dirname, '..');

import { installDom } from './dom-stub.mjs';

const { screen } = installDom();

// ── run ────────────────────────────────────────────────────────────────────
const failures = [];
function fail(msg) { failures.push(msg); console.error('  FAIL: ' + msg); }

const { app } = await import(path.join(root, 'src/main.js'));

console.log('DIOBLO headless smoke test');

// One monotonic clock for the whole run, for the same reason as the autopilot.
let clock = Date.now();
function drive(frames, label) {
  for (let i = 0; i < frames; i++) {
    clock += 1000 / 60;
    try {
      app.advance(clock);
    } catch (e) {
      fail(`${label}: threw at frame ${i}: ${e && e.stack ? e.stack.split('\n')[0] : e}`);
      return;
    }
    if (app.fatal) {
      fail(`${label}: fatal error trapped: ${String(app.fatal).split('\n')[0]}`);
      app.fatal = null;
      return;
    }
    // A NaN in a position or a health value is not a crash, but it is worse
    // than a crash: the game keeps running while being unplayable.
    const nan = findNaN(app.scene);
    if (nan) {
      fail(`${label}: NaN in ${nan} at frame ${i}`);
      return;
    }
  }
  console.log(`  ${label}: ${frames} frames ok`);
}

function findNaN(scene) {
  if (!scene) return null;
  const bad = [];
  const check = (label, v) => { if (typeof v === 'number' && !Number.isFinite(v)) bad.push(label); };
  const p = scene.player;
  if (p) {
    check('player.x', p.x); check('player.y', p.y);
    check('player.hp', p.hp); check('player.mana', p.mana);
    check('player.stats.dmgMin', p.stats && p.stats.dmgMin);
    check('player.stats.dmgMax', p.stats && p.stats.dmgMax);
  }
  if (scene.cam) { check('cam.x', scene.cam.x); check('cam.y', scene.cam.y); }
  for (const e of scene.enemies || []) { check('enemy.x', e.x); check('enemy.y', e.y); check('enemy.hp', e.hp); }
  for (const pr of scene.projectiles || []) { check('proj.x', pr.x); check('proj.y', pr.y); }
  return bad.length ? bad.join(', ') : null;
}

// Every scene gets driven, then a dungeon run is simulated.
drive(120, 'title');
app.goNow('classSelect');
drive(60, 'classSelect');
app.goNow('credits');
drive(60, 'credits');

// The hub and the dungeon need a character.
const { makeCharacter } = await import(path.join(root, 'src/classes.js'));
app.character = makeCharacter('satria', 'Uji');
drive(60, 'hub');

app.goNow('game', { depth: 1 });
drive(600, 'game depth 1');

// Descend a few floors and make sure generation keeps working.
for (let d = 2; d <= 5; d++) {
  app.goNow('game', { depth: d });
  drive(240, `game depth ${d}`);
}

// Exercise each class.
for (const cls of ['pemburu', 'dukun', 'satria']) {
  app.character = makeCharacter(cls, 'Uji');
  app.goNow('game', { depth: 3 });
  drive(300, `game ${cls}`);
}

// NaN guard: every entity position must stay finite.
function scanNaN() {
  const g = app.scene;
  if (!g || !g.player) return;
  const bad = [];
  const check = (label, v) => { if (typeof v === 'number' && !Number.isFinite(v)) bad.push(label); };
  check('player.x', g.player.x);
  check('player.y', g.player.y);
  check('player.hp', g.player.hp);
  check('cam.x', g.cam.x);
  check('cam.y', g.cam.y);
  for (const e of g.enemies || []) { check('enemy.x', e.x); check('enemy.y', e.y); check('enemy.hp', e.hp); }
  for (const p of g.projectiles || []) { check('proj.x', p.x); check('proj.y', p.y); }
  if (bad.length) fail('NaN in ' + bad.join(', '));
}
scanNaN();

if (failures.length) {
  console.error(`\nFAILED: ${failures.length} problem(s)`);
  process.exit(1);
}
console.log('\nALL CHECKS PASSED');
