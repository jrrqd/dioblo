// DIOBLO — Loka Kadhaton · live click test.
//
//   node tools/liveclick.mjs [baseUrl]
//
// The harness in tools/clicks.mjs drives the game code in Node against a DOM
// stub. This one drives the DEPLOYED page in a real browser, through the real
// event path: a genuine PointerEvent on the canvas, the browser's own
// getBoundingClientRect(), and the game's hit test.
//
// It runs three cases and compares them:
//   1. a click on a button    -> the scene must change
//   2. no click at all        -> the scene must NOT change
//   3. a click on empty space -> the scene must NOT change
//
// The third case is the one that matters. A test that only checks "something
// changed" passes just as well if the page changes on its own. The button has
// to be the reason.
//
// The default target is the live deployment.

import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawn } from 'node:child_process';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.join(__dirname, '..');

const CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';

const BASE = (process.argv[2] || 'https://dioblo-loka-kadhaton.vercel.app').replace(/\/$/, '');

// Where the button is, in canvas coordinates. The TURUN button on the
// Pintu Jelajah panel sits at 102,188 and is 160x18.
const CLICK = '182,197';
const EMPTY = '20,20';
// The first skill slot in the dungeon HUD: centre of 186,226 sized 20x20.
const SKILL = '196,236';

function dumpDom(url) {
  return new Promise((resolve) => {
    const args = [
      '--headless=new', '--disable-gpu', '--no-sandbox', '--hide-scrollbars',
      '--window-size=960,540', '--virtual-time-budget=30000', '--dump-dom', url,
    ];
    const p = spawn(CHROME, args);
    let out = '';
    p.stdout.on('data', (d) => { out += d; });
    p.on('close', () => resolve(out));
    setTimeout(() => { p.kill('SIGKILL'); resolve(out); }, 60000);
  });
}

function parseReport(html) {
  const m = html.match(/<pre id="shot-report">([\s\S]*?)<\/pre>/);
  if (!m) return null;
  const raw = m[1]
    .replace(/&quot;/g, '"').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&');
  try {
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

async function run(label, query, scene = 'hub') {
  const panel = scene === 'hub' ? '&panel=pintujelajah' : '';
  const url = `${BASE}/?shot=1&scene=${scene}${panel}&frames=240${query}`;
  const html = await dumpDom(url);
  const rep = parseReport(html);
  if (!rep) {
    console.error(`  FAIL ${label}: no shot report from ${url}`);
    return null;
  }
  if (rep.fatal) {
    console.error(`  FAIL ${label}: fatal error in the page: ${rep.fatal}`);
    return null;
  }
  console.log(`  ${label}: scene=${rep.scene} lit=${rep.lit}` +
    (rep.mana !== null && rep.mana !== undefined ? ` mana=${rep.mana}` : ''));
  return rep;
}

console.log('DIOBLO live click test');
console.log('  target: ' + BASE);

const hit = await run('click on TURUN   ', `&click=${CLICK}`);
const none = await run('no click          ', '');
const empty = await run('click on empty    ', `&click=${EMPTY}`);

const failures = [];
function assert(cond, msg) { if (!cond) { failures.push(msg); console.error('  FAIL: ' + msg); } }

if (hit && none && empty) {
  assert(hit.scene === 'game',
    'the click on TURUN started the dungeon (got scene "' + hit.scene + '")');
  assert(none.scene === 'hub',
    'the control without a click stayed in the hub (got scene "' + none.scene + '")');
  assert(empty.scene === 'hub',
    'the control clicking empty space stayed in the hub (got scene "' + empty.scene + '")');
  assert(hit.lit !== none.lit,
    'the canvas actually changed after the click');
}

// The dungeon HUD skill row. Slot 0 sits at 186,226 and is 20x20, so its
// centre is 196,236. The skill costs mana, so a cast is visible in the
// report as a mana figure below the no-click control.
const GAME = '&class=satria&depth=1&seed=4242&skills=2';
const skillHit = await run('click skill slot  ', `&click=${SKILL}${GAME}`, 'game');
const skillNone = await run('no click in dungeon', `${GAME}`, 'game');

if (skillHit && skillNone) {
  assert(skillHit.mana < skillNone.mana,
    'clicking the skill slot cast the skill (mana ' + skillHit.mana +
    ' with the click vs ' + skillNone.mana + ' without)');
}

if (failures.length) {
  console.error(`\nFAILED: ${failures.length} problem(s)`);
  process.exit(1);
}
console.log('\nLIVE CLICK LANDED');
