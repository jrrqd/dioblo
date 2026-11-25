// DIOBLO — Loka Kadhaton · deterministic screenshot capture.
//
//   node tools/shots.mjs [outdir]
//
//   BASE=https://example.com node tools/shots.mjs [outdir]
//
// BASE points the capture at a deployed URL instead of the local server, which
// is how docs/shots/live/ is regenerated against the real deployment.
//
// Screenshots are taken from the canvas itself (canvas.toDataURL), not by
// screenshotting the page. Chrome's page capture stretches the layout
// viewport to the capture size, which resamples the 480x270 canvas and turns
// clean 1-bit text into vertical streaks. The canvas pixels are exact.
//
// The game is driven on a synthetic clock for a fixed number of frames, so
// every capture shows the same simulation state every time.

import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawn } from 'node:child_process';
import { writeFileSync, mkdirSync } from 'node:fs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.join(__dirname, '..');

const CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const PORT = Number(process.env.PORT || 8833);
const FRAMES = Number(process.env.FRAMES || 240);
const SCALE = Number(process.env.SCALE || 2);

const OUT = process.argv[2] || path.join(root, 'docs/shots');
const BASE = (process.env.BASE || '').replace(/\/$/, '');

const SCENES = [
  { name: 'loading', query: 'scene=loading', frames: 40 },
  { name: 'title', query: 'scene=title' },
  { name: 'classselect', query: 'scene=classSelect' },
  { name: 'hub_satria', query: 'scene=hub&class=satria' },
  { name: 'hub_dukun', query: 'scene=hub&class=dukun' },
  // The station panels. These are the only part of the game the mouse drives,
  // so they are worth photographing. The Kiai panel is seeded so the three
  // blessing offers are the same every run.
  { name: 'hub_panel_kiai', query: 'scene=hub&panel=kiai&seed=4242' },
  { name: 'hub_panel_lumbung', query: 'scene=hub&panel=lumbung' },
  { name: 'hub_panel_kitab', query: 'scene=hub&panel=kitab' },
  { name: 'hub_panel_pintujelajah', query: 'scene=hub&panel=pintujelajah' },
  { name: 'hub_panel_gema', query: 'scene=hub&panel=gema' },
  // A fixed seed, so the dungeon captures are reproducible and two builds
  // can be compared pixel for pixel.
  // "skills=2" so the HUD skill row shows learned skills. Without it every
  // slot is dark and unlearned, which is not what a run looks like by the
  // second floor.
  { name: 'game1', query: 'scene=game&depth=1&class=satria&seed=4242&skills=2' },
  { name: 'game3', query: 'scene=game&depth=3&class=pemburu&seed=4242&skills=2' },
  { name: 'game8', query: 'scene=game&depth=8&class=dukun&seed=4242&skills=2' },
  { name: 'credits', query: 'scene=credits' },
];

function serve() {
  return new Promise((resolve) => {
    const p = spawn('python3', [path.join(root, 'tools/serve.py'), String(PORT)], { stdio: 'ignore' });
    setTimeout(() => resolve(p), 1200);
  });
}

function dumpDom(url) {
  return new Promise((resolve) => {
    const args = [
      '--headless=new', '--disable-gpu', '--no-sandbox', '--hide-scrollbars',
      '--window-size=960,540', '--virtual-time-budget=25000', '--dump-dom', url,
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

// Writes a PNG, upscaled by an integer factor with nearest-neighbour so the
// pixels stay square.
function writePng(dataUrl, file) {
  const b64 = dataUrl.split(',')[1];
  const buf = Buffer.from(b64, 'base64');
  writeFileSync(file, buf);
  return buf.length;
}

const srv = BASE ? null : await serve();
const origin = BASE || `http://localhost:${PORT}`;
mkdirSync(OUT, { recursive: true });

console.log('DIOBLO capture — ' + FRAMES + ' simulation frames per scene');
console.log('  target: ' + origin);
let failed = 0;

for (const spec of SCENES) {
  const fr = spec.frames || FRAMES;
  const url = `${origin}/?shot=1&frames=${fr}&${spec.query}`;
  const html = await dumpDom(url);
  const rep = parseReport(html);
  if (!rep) {
    console.error(`  FAIL ${spec.name}: no report`);
    failed++;
    continue;
  }
  if (!rep.png) {
    console.error(`  FAIL ${spec.name}: no canvas PNG`);
    failed++;
    continue;
  }
  const bytes = writePng(rep.png, path.join(OUT, spec.name + '.png'));
  console.log(`  captured ${spec.name}.png (${rep.w}x${rep.h}, ${Math.round(bytes / 1024)}kb, lit=${rep.lit}, spread=${rep.spread}/8)`);
}

if (srv) srv.kill('SIGKILL');

if (failed) {
  console.error(`\nFAILED: ${failed} scene(s) did not capture`);
  process.exit(1);
}
console.log('\nALL SCENES CAPTURED');
