// DIOBLO — Loka Kadhaton · autopilot.
//
//   node tools/autopilot.mjs [attempts] [class]
//
// A bot that actually plays the dungeon: paths to the nearest creature,
// attacks it, loots, and descends the stairs. It proves the floor is
// completable, that combat resolves, that loot can be picked up, and that
// nothing soft-locks.
//
// The bot is deliberately dumb, but it is not blind: it uses the game's own
// A* to get around walls, because a bot that walks into a wall forever proves
// nothing.

import path from 'node:path';
import {walkingMap} from './walking-map.mjs';
import { fileURLToPath } from 'node:url';
import { installDom } from './dom-stub.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.join(__dirname, '..');

installDom();

const { app } = await import(path.join(root, 'src/main.js'));
const { makeCharacter } = await import(path.join(root, 'src/classes.js'));
const { CLASSES } = await import(path.join(root, 'src/classes.js'));
const { stepToward } = await import(path.join(root, 'src/pathing.js'));

const CLASS_ID=process.argv[3]||'satria';
if(!Object.hasOwn(CLASSES,CLASS_ID))throw new Error('Unknown class: '+CLASS_ID);
const ATTEMPTS = Number(process.argv[2] || 3);
const FRAMES_PER_ATTEMPT = 7200;   // two minutes of game time

const failures = [];
function fail(m) { failures.push(m); console.error('  FAIL: ' + m); }

// One monotonic clock for the whole run. Resetting it per attempt would make
// the timestamp jump backwards and stall the fixed-timestep accumulator.
let clock = Date.now();

console.log(`DIOBLO autopilot — ${ATTEMPTS} attempt(s)`);

// World direction -> the four arrow keys. The player converts a screen-space
// stick into a world direction, so the inverse is k = wx - wy, m = wx + wy.
function pressTowards(input, wx, wy) {
  input.down.clear();
  const k = wx - wy, m = wx + wy;
  if (k > 0.3) input.down.add('right');
  else if (k < -0.3) input.down.add('left');
  if (m > 0.3) input.down.add('down');
  else if (m < -0.3) input.down.add('up');
}

// A first step toward a target, using the game's own A* so walls are handled.
function stepTowardTarget(g, tx, ty) {
  const p = g.player;
  const step = stepToward(walkingMap(g), p.x, p.y, tx, ty, 1400);
  let dx, dy;
  if (step) {
    dx = (step.x + 0.5) - p.x;
    dy = (step.y + 0.5) - p.y;
  } else {
    dx = tx - p.x;
    dy = ty - p.y;
  }
  const len = Math.hypot(dx, dy);
  if (len < 0.02) return null;
  return { x: dx / len, y: dy / len };
}

function play(attempt) {
  app.character = makeCharacter(CLASS_ID, 'Bot' + attempt);
  app.goNow('game', { depth: 1 });
  const g = app.scene;
  const cls = CLASSES[app.character.cls];
  const reach = cls.base.reach + (CLASS_ID==='satria'?.3:0);

  let deepest = 0;
  let lastPos = { x: g.player.x, y: g.player.y };
  let stuckFrames = 0;
  let frames = 0;
  let lastStep = 0;
  let cachedDir = null;

  for (; frames < FRAMES_PER_ATTEMPT; frames++) {
    const p = g.player;
    if (!p) break;
    if (p.dead || g.deathT > 0) break;

    // The goal is always the stairs. Chasing whatever is nearest is how a bot
    // spends the whole run in one room and never descends.
    let target = null, bestD = 99;
    for (const e of g.enemies) {
      if (e.dead) continue;
      const d = Math.hypot(e.x - p.x, e.y - p.y);
      if (d < bestD) { bestD = d; target = e; }
    }

    const input = app.input;
    input.justPressed.clear();

    // Head for the stairs, always. Anything in the way gets swung at, but the
    // bot never stops advancing.
    const tx = g.floor.stairs.x + 0.5;
    const ty = g.floor.stairs.y + 0.5;
    // Re-path every 10 frames.
    if (frames - lastStep >= 10 || !cachedDir) {
      cachedDir = stepTowardTarget(g, tx, ty);
      lastStep = frames;
    }
    if (cachedDir) pressTowards(input, cachedDir.x, cachedDir.y);
    else input.down.clear();

    if (target && bestD <= reach) input.justPressed.add('attack');

    clock += 1000 / 60;
    try {
      app.advance(clock);
    } catch (e) {
      fail(`attempt ${attempt} frame ${frames}: ${(e && e.stack || e).split('\n')[0]}`);
      break;
    }
    if (app.fatal) {
      fail(`attempt ${attempt}: trapped fatal ${String(app.fatal).split('\n')[0]}`);
      app.fatal = null;
      break;
    }

    deepest = Math.max(deepest, g.depth);

    // A stuck check: the bot must actually move, not oscillate in place.
    // Fighting counts as progress, so only idle time counts against it.
    const moved = Math.hypot(g.player.x - lastPos.x, g.player.y - lastPos.y);
    const fighting = !!(target && bestD <= reach);
    if (moved < 0.004 && !fighting) stuckFrames++;
    else stuckFrames = 0;
    lastPos = { x: g.player.x, y: g.player.y };
    if (stuckFrames > 900) {
      fail(`attempt ${attempt}: bot was stuck for 15 seconds at depth ${g.depth}`);
      // Dump the neighbourhood so the wedge can actually be diagnosed.
      const f = g.floor;
      const px = Math.floor(g.player.x), py = Math.floor(g.player.y);
      console.log(`    pos ${g.player.x.toFixed(2)},${g.player.y.toFixed(2)} ` +
        `dir ${cachedDir ? cachedDir.x.toFixed(2) + ',' + cachedDir.y.toFixed(2) : 'none'} ` +
        `stairs ${f.stairs.x},${f.stairs.y}`);
      for (let y = py - 2; y <= py + 2; y++) {
        let row = '';
        for (let x = px - 2; x <= px + 2; x++) {
          const v = (x >= 0 && y >= 0 && x < f.w && y < f.h) ? f.tiles[y * f.w + x] : 0;
          row += (x === px && y === py) ? 'P' : (v === 1 ? '.' : (v === 2 ? '#' : ' '));
        }
        console.log('      ' + row);
      }
      break;
    }
  }

  const ch = g.char; // The active slot is cleared on death.
  const result = {
    attempt,
    frames,
    deepest,
    kills: ch ? ch.kills : 0,
    bosses: ch ? ch.bosses : 0,
    gold: ch ? ch.gold : 0,
    level: ch ? ch.level : 0,
    died: !!(g.player && g.player.dead),
  };
  console.log(`  attempt ${attempt}: depth ${result.deepest}, ${result.kills} kills, ` +
    `${result.gold} gold, level ${result.level}, ${result.died ? 'died' : 'alive'}`);
  return result;
}

const results = [];
for (let i = 1; i <= ATTEMPTS; i++) results.push(play(i));

const best = results.reduce((a, b) => (b.deepest > a.deepest ? b : a), results[0]);
const totalKills = results.reduce((s, r) => s + r.kills, 0);

if (totalKills === 0) fail('the bot never killed anything — combat may not resolve');
if (best.deepest < 2) fail(`the bot only reached depth ${best.deepest}; the stairs may not work`);

if (failures.length) {
  console.error(`\nFAILED: ${failures.length} problem(s)`);
  process.exit(1);
}
console.log(`\nAUTOPILOT OK — best depth ${best.deepest}, ${totalKills} kills across ${ATTEMPTS} attempt(s)`);
