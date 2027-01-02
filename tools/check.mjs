// DIOBLO — Loka Kadhaton · static checks.
//
//   node tools/check.mjs
//
// Three passes:
//   1. Every source file must parse. (A harness that "passes" while checking
//      zero files is worse than no harness at all.)
//   2. No stray characters from other writing systems. Text written through
//      large single-shot writes in this environment has repeatedly arrived
//      corrupted with Korean, Chinese or Cyrillic fragments spliced into
//      Indonesian sentences, so the lint is not optional.
//   3. The data modules must export the names the engine reads.

import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.join(__dirname, '..');

const problems = [];
const note = (m) => problems.push(m);

// Characters we allow on purpose: ASCII plus the typography the game uses.
const ALLOWED = new Set();
for (let c = 0x20; c < 0x7f; c++) ALLOWED.add(String.fromCharCode(c));
for (const c of '—–…‘’“”·©®°±×÷‹›−→←↑↓─│├└┌┐┘┬┴┼≈≤≥∞µ') ALLOWED.add(c);
for (let c = 0x00a0; c < 0x0250; c++) ALLOWED.add(String.fromCharCode(c));

function walk(dir, out = []) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    if ((dir === root && e.name === 'output') || e.name === 'node_modules' || e.name.startsWith('.')) continue;
    const p = path.join(dir, e.name);
    if (e.isDirectory()) walk(p, out);
    else out.push(p);
  }
  return out;
}

const files = walk(root).filter((f) => /\.(js|mjs)$/.test(f));
console.log(`DIOBLO check — ${files.length} source files`);

// ── 1. syntax ──────────────────────────────────────────────────────────────
let parsed = 0;
for (const f of files) {
  try {
    execFileSync(process.execPath, ['--check', f], { stdio: 'pipe' });
    parsed++;
  } catch (e) {
    note(`PARSE ${path.relative(root, f)}: ${String(e.stderr || e.message).split('\n').slice(0, 3).join(' ')}`);
  }
}
console.log(`  parse: ${parsed}/${files.length} ok`);
if (parsed === 0) {
  console.error('\nFAILED: nothing parsed');
  process.exit(1);
}

// ── 2. stray characters ────────────────────────────────────────────────────
let stray = 0;
for (const f of files) {
  const rel = path.relative(root, f);
  if (rel.startsWith('tools/')) continue;
  const lines = fs.readFileSync(f, 'utf8').split('\n');
  lines.forEach((line, i) => {
    for (const ch of line) {
      if (!ALLOWED.has(ch)) {
        note(`STRAY ${rel}:${i + 1} ${JSON.stringify(ch)} in: ${line.trim().slice(0, 80)}`);
        stray++;
        break;
      }
    }
  });
}
console.log(`  stray characters: ${stray}`);

// ── 3. data module contract ────────────────────────────────────────────────
const EXPECTED = {
  'src/data/items.js': ['SLOTS', 'BASE_ITEMS', 'AFFIXES', 'PAMOR', 'SET_ITEMS', 'RARITY', 'CONSUMABLES'],
  'src/data/monsters.js': ['MONSTERS', 'CHAMPION_MODS'],
  'src/data/biomes.js': ['BIOMES', 'biomeFor', 'floorKind'],
  'src/data/blessings.js': ['BLESSINGS', 'BLESSING_IDS'],
  'src/data/lore.js': ['CODEX', 'CLASS_LORE', 'NPC_LORE', 'ZONE_LORE', 'AMBIENT', 'BOSS_INTRO'],
  'src/data/flavor.js': ['AFFIX_FLAVOR', 'BLESSING_FLAVOR', 'DEATH_LINES'],
  'src/data/skills_text.js': ['SKILL_TEXT'],
  'src/classes.js': ['CLASSES', 'makeCharacter'],
  'src/skills.js': ['SKILLS'],
  'src/items.js': ['rollItem', 'generateDrop', 'charStats', 'itemName', 'xpForLevel'],
};

for (const [rel, names] of Object.entries(EXPECTED)) {
  const p = path.join(root, rel);
  if (!fs.existsSync(p)) { note(`MISSING ${rel}`); continue; }
  try {
    const m = await import('file://' + p);
    for (const n of names) {
      if (!(n in m)) note(`EXPORT ${rel} is missing "${n}"`);
    }
  } catch (e) {
    note(`IMPORT ${rel}: ${String(e.message).split('\n')[0]}`);
  }
}
console.log('  data contract: checked ' + Object.keys(EXPECTED).length + ' modules');

// ── 4. sprite registry ─────────────────────────────────────────────────────
try {
  const { default: fsx } = await import('node:fs');
  const artSrc = fsx.readFileSync(path.join(root, 'src/art.js'), 'utf8');
  const defs = new Set([...artSrc.matchAll(/^function (\w+)\(/gm)].map((m) => m[1]));
  const block = artSrc.match(/const RECIPES = Object\.assign\(\{([\s\S]*?)\}, npcRecipes\);/);
  if (block) {
    for (const raw of block[1].split(',')) {
      const k = raw.trim();
      if (!k) continue;
      const name = k.includes(':') ? k.split(':')[1].trim() : k;
      if (!/^\w+$/.test(name)) continue;
      if (!defs.has(name)) note(`SPRITE recipe "${name}" has no function`);
    }
  }
} catch (e) {
  note('SPRITE registry: ' + e.message);
}
console.log('  sprite registry: checked');

if (problems.length) {
  console.error(`\nFAILED: ${problems.length} problem(s)`);
  for (const p of problems.slice(0, 40)) console.error('  ' + p);
  if (problems.length > 40) console.error(`  ... and ${problems.length - 40} more`);
  process.exit(1);
}
console.log('\nALL CHECKS PASSED');
