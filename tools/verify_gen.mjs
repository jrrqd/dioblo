// DIOBLO — Loka Kadhaton · dungeon generator verifier.
//
//   node tools/verify_gen.mjs [count]
//
// Generates hundreds of floors across the whole depth range and asserts that
// every one of them is structurally sound: every room reachable, no spawn
// inside a wall, the boss room reachable, and the generator always
// terminates.

import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { generateFloor, validateFloor, isFloorAt, bfsDistances } from '../src/dungeon.js';
import { biomeFor, floorKind } from '../src/data/biomes.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.join(__dirname, '..');

const COUNT = Number(process.argv[2] || 500);
const problems = [];

console.log(`DIOBLO dungeon verifier — ${COUNT} floors`);

let t0 = Date.now();
let rooms = 0, monsters = 0, items = 0;

for (let i = 0; i < COUNT; i++) {
  const depth = 1 + (i % 60);
  const seed = (i * 2654435761) >>> 0;

  let floor;
  try {
    floor = generateFloor(depth, seed);
  } catch (e) {
    problems.push(`depth ${depth} seed ${seed}: generator threw ${e.message}`);
    continue;
  }

  const found = validateFloor(floor);
  for (const p of found) problems.push(`depth ${depth} seed ${seed}: ${p}`);

  // The boss room must be reachable from the entrance.
  const d = bfsDistances(floor.tiles, floor.w, floor.h, floor.entrance.x, floor.entrance.y);
  const bossRoom = floor.rooms.find((r) => r.role === 'boss');
  if (bossRoom && d[bossRoom.cy * floor.w + bossRoom.cx] < 0) {
    problems.push(`depth ${depth} seed ${seed}: boss room unreachable`);
  }

  // Floors must not be trivially empty.
  if (floor.monsters.length === 0) problems.push(`depth ${depth} seed ${seed}: no monsters`);
  if (floor.rooms.length < 3) problems.push(`depth ${depth} seed ${seed}: only ${floor.rooms.length} rooms`);

  // Depth must map to a biome, and every tenth depth must be a lord floor.
  if (!biomeFor(depth)) problems.push(`depth ${depth}: no biome`);
  if (depth % 10 === 0 && floorKind(depth) !== 'lord') {
    problems.push(`depth ${depth}: expected a lord floor, got ${floorKind(depth)}`);
  }

  rooms += floor.rooms.length;
  monsters += floor.monsters.length;
  items += floor.items.length;
}

const ms = Date.now() - t0;
console.log(`  generated ${COUNT} floors in ${ms}ms (${(COUNT / (ms / 1000)).toFixed(0)}/s)`);
console.log(`  avg rooms ${(rooms / COUNT).toFixed(1)}, monsters ${(monsters / COUNT).toFixed(1)}, items ${(items / COUNT).toFixed(1)}`);

if (problems.length) {
  console.error(`\nFAILED: ${problems.length} problem(s)`);
  for (const p of problems.slice(0, 30)) console.error('  ' + p);
  if (problems.length > 30) console.error(`  ... and ${problems.length - 30} more`);
  process.exit(1);
}
console.log('\nALL FLOORS VALID');
