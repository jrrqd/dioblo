// DIOBLO — Phase 2 Automated 100-Seed Gameplay Balancing Simulator.
// NOTE: Measures deterministic simulation metrics only (win/loss, scaling,
// blessing/drop distributions, resource economy). Does NOT measure human
// retention or human session duration.

import assert from 'node:assert/strict';
import { installDom } from './dom-stub.mjs';
installDom();

const { app } = await import('../src/main.js');
const { mulberry32, validateFloor } = await import('../src/dungeon.js');
const { CLASSES } = await import('../src/classes.js');
const { generateDrop } = await import('../src/items.js');
const { BUILD_ARCHETYPES, getBlessingDef } = await import('../src/data/blessings-v2.js');
const { activeSynergies } = await import('../src/blessings-engine.js');
const { newTrial, choose, draft, eventFor } = await import('../src/trial.js');
const { stageObjectiveFor } = await import('../src/trial-encounters.js');
const { stepToward } = await import('../src/pathing.js');
const { walkingMap } = await import('./walking-map.mjs');

const SEEDS = 100;
const CLASSES_LIST = Object.keys(CLASSES);
const ROUTES = ['safe', 'wild', 'gauntlet'];

// ── PART A: 100-SEED DUNGEON, DRAFT, OBJECTIVE & DROP DISTRIBUTION ──────────
const blessingCounts = new Map();
const categoryCounts = new Map();
const objectiveCounts = new Map();
const rarityCounts = { putih: 0, biru: 0, kuning: 0, merah: 0 };
let validFloors = 0;

for (let seed = 1; seed <= SEEDS; seed++) {
  const cls = CLASSES_LIST[seed % 4];
  const trial = newTrial({ cls, name: 'Bal' }, seed);
  const picks = draft(trial);
  assert.equal(new Set(picks).size, 3);
  for (const id of picks) {
    blessingCounts.set(id, (blessingCounts.get(id) || 0) + 1);
    const def = getBlessingDef(cls, id);
    categoryCounts.set(def.cat, (categoryCounts.get(def.cat) || 0) + 1);
  }
  const obj = stageObjectiveFor(trial, 1);
  objectiveCounts.set(obj.id, (objectiveCounts.get(obj.id) || 0) + 1);

  const rng = mulberry32(seed * 7919);
  for (let d = 0; d < 5; d++) {
    const item = generateDrop(1 + (seed % 5), rng, cls);
    if (item) rarityCounts[item.rarity]++;
  }

  app.goNow('game', { trial });
  assert.deepEqual(validateFloor(app.scene.floor), []);
  validFloors++;
}

// ── PART B: LIVE BOT RUNS ACROSS 4 CLASSES × 3 ARCHETYPES (12 BUILDS) ───────
function runBot(cls, archetype, seed, routeChoice) {
  Math.random = mulberry32(seed * 104729);
  const trial = newTrial({ cls, name: archetype.id }, seed);
  app.goNow('game', { trial });
  const g = app.scene, p = g.player, i = app.input;
  let picksMade = 0;
  let maxDepth = 1;
  let peakSynergies = 0;

  for (let frame = 0; frame < 60 * 210; frame++) {
    const phase = g.trial.phase;
    if (phase === 'result') break;
    if (phase) {
      if (phase === 'draft') {
        const ids = draft(g.trial);
        const pref = archetype.picks.find(id => ids.includes(id)) || ids[0];
        choose(g, 'draft', pref);
        picksMade++;
        peakSynergies = Math.max(peakSynergies, activeSynergies(g.char).length);
      } else if (phase === 'route') {
        choose(g, 'route', routeChoice);
      } else if (phase === 'event') {
        const ev = eventFor(g.trial);
        const canAfford = ev !== 'merchant' || g.char.gold >= 40;
        choose(g, 'event', canAfford ? ev : 'rest');
      }
      maxDepth = Math.max(maxDepth, g.depth);
      continue;
    }
    if (frame % 6 === 0) {
      i.down.clear();
      const enemy = g.nearestEnemy(p.x, p.y, 4.5);
      if (enemy) {
        i.down.add('attack');
        if (frame % 24 === 0) for (const slot of [5, 4, 3, 2, 1]) i.justPressed.add('skill' + slot);
      }
      if (p.hp < p.stats.maxHp * 0.55) i.justPressed.add('potion');
      if (p.mana < p.stats.maxMana * 0.25) i.justPressed.add('belt2');
      const boss = g.enemies.find(e => e.isBoss && !e.dead);
      const goal = boss || (g.sealKills < 10 && g.hunt?.target) || g.floor.stairs;
      const tx = goal.x + (goal === g.floor.stairs ? 0.5 : 0);
      const ty = goal.y + (goal === g.floor.stairs ? 0.5 : 0);
      const step = stepToward(walkingMap(g), p.x, p.y, tx, ty, 1200);
      const dx = (step ? step.x + 0.5 : tx) - p.x;
      const dy = (step ? step.y + 0.5 : ty) - p.y;
      if (Math.abs(dx - dy) > 0.14) i.down.add(dx > dy ? 'right' : 'left');
      if (Math.abs(dx + dy) > 0.14) i.down.add(dx + dy > 0 ? 'down' : 'up');
    }
    g.update(i);
    i.endFrame();
  }
  return {
    cls,
    archetype: archetype.id,
    route: routeChoice,
    seed,
    won: !!g.trial.won,
    dead: p.dead,
    depth: maxDepth,
    kills: g.char.kills,
    gold: g.char.gold,
    timeSec: Math.round(g.char.time),
    picksMade,
    synergies: peakSynergies,
  };
}

const results = [];
let idx = 0;
for (const cls of CLASSES_LIST) {
  for (const arch of BUILD_ARCHETYPES[cls]) {
    const route = ROUTES[idx % ROUTES.length];
    const seed = 17 + idx * 7;
    results.push(runBot(cls, arch, seed, route));
    idx++;
  }
}

const wins = results.filter(r => r.won).length;
const avgKills = (results.reduce((s, r) => s + r.kills, 0) / results.length).toFixed(1);
const avgGold = (results.reduce((s, r) => s + r.gold, 0) / results.length).toFixed(1);
const avgTime = (results.reduce((s, r) => s + r.timeSec, 0) / results.length).toFixed(1);

console.log('=== PHASE 2 BALANCING SIMULATION (100 SEEDS + 12 ARCHETYPE RUNS) ===');
console.log(`100-seed valid floors: ${validFloors}/${SEEDS}`);
console.log(`Distinct blessings offered across 100 seeds: ${blessingCounts.size}`);
console.log('Blessing category distribution:', Object.fromEntries(categoryCounts));
console.log('Stage 1 objective distribution:', Object.fromEntries(objectiveCounts));
console.log('500-drop rarity distribution:', rarityCounts);
console.log('\n12 Archetype Bot Runs (4 classes x 3 builds):');
for (const r of results) {
  console.log(`  ${r.cls.padEnd(8)} ${r.archetype.padEnd(18)} route=${r.route.padEnd(8)} depth=${r.depth} kills=${String(r.kills).padStart(2)} gold=${String(r.gold).padStart(3)} syn=${r.synergies} ${String(r.timeSec).padStart(3)}s ${r.won ? 'VICTORY' : r.dead ? 'DEFEAT' : 'TIMEOUT'}`);
}
console.log(`\nSummary: ${wins}/${results.length} bot victories | avgKills=${avgKills} | avgGold=${avgGold} | avgSimTime=${avgTime}s`);
assert.equal(validFloors, SEEDS);
assert.ok(blessingCounts.size >= 20, 'Blessing draft must offer broad variety');
assert.ok(wins >= 4, 'Multiple classes/archetypes must be able to clear Buto Ijo');
