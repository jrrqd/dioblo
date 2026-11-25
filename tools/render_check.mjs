// DIOBLO — Loka Kadhaton · render content check.
//
//   node tools/render_check.mjs
//
// The other harnesses prove the game does not crash. This one proves the game
// actually draws something: it boots every scene in real headless Chrome,
// renders it after a fixed number of simulation frames, and measures how much
// ink landed on the canvas.
//
// It exists because a scene can run perfectly and still be visually empty.
// The credit roll did exactly that: the code ran, no error was raised, and the
// screen was black, because the column started below the bottom edge.

import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawn } from 'node:child_process';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.join(__dirname, '..');

const CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const PORT = Number(process.env.PORT || 8813);
const FRAMES = Number(process.env.FRAMES || 180);

// A scene has to put a meaningful amount of ink on the canvas, and that ink
// has to be spread over more than one band of the frame.
const SCENES = [
  { scene: 'loading', minLit: 4000, minSpread: 5, frames: 40 },
  { scene: 'title', minLit: 12000, minSpread: 6 },
  { scene: 'classSelect', minLit: 9000, minSpread: 6 },
  { scene: 'hub', minLit: 8000, minSpread: 5, query: 'class=satria' },
  { scene: 'game', minLit: 8000, minSpread: 5, query: 'depth=1&class=satria' },
  { scene: 'credits', minLit: 4000, minSpread: 6 },
];

function serve() {
  return new Promise((resolve, reject) => {
    const p = spawn('python3', [path.join(root, 'tools/serve.py'), String(PORT)], { stdio: 'ignore' });
    setTimeout(() => resolve(p), 1200);
    p.on('error', reject);
  });
}

function dumpDom(url) {
  return new Promise((resolve, reject) => {
    const args = [
      '--headless=new', '--disable-gpu', '--no-sandbox', '--hide-scrollbars',
      '--window-size=960,540', '--virtual-time-budget=20000', '--dump-dom', url,
    ];
    const p = spawn(CHROME, args);
    let out = '';
    p.stdout.on('data', (d) => { out += d; });
    p.on('error', reject);
    p.on('close', () => resolve(out));
    setTimeout(() => { p.kill('SIGKILL'); resolve(out); }, 45000);
  });
}

function parseReport(html) {
  const m = html.match(/<pre id="shot-report">([\s\S]*?)<\/pre>/);
  if (!m) return null;
  const raw = m[1].replace(/&quot;/g, '"').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>');
  try {
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

const srv = await serve();
let failed = 0;

console.log('DIOBLO render content check');
console.log(`  ${FRAMES} simulation frames per scene, real headless Chrome\n`);

for (const spec of SCENES) {
  const q = spec.query ? `&${spec.query}` : '';
  const fr = spec.frames || FRAMES;
  const url = `http://localhost:${PORT}/?shot=1&scene=${spec.scene}&frames=${fr}${q}`;
  const html = await dumpDom(url);
  const rep = parseReport(html);

  if (!rep) {
    console.error(`  FAIL ${spec.scene}: no render report (the page did not finish)`);
    failed++;
    continue;
  }
  if (rep.fatal) {
    console.error(`  FAIL ${spec.scene}: fatal error: ${rep.fatal}`);
    failed++;
    continue;
  }
  const litOk = rep.lit >= spec.minLit;
  const spreadOk = rep.spread >= spec.minSpread;
  if (!litOk || !spreadOk) {
    console.error(
      `  FAIL ${spec.scene}: lit=${rep.lit} (need ${spec.minLit}), ` +
      `spread=${rep.spread}/8 (need ${spec.minSpread}), colours=${rep.colours}`,
    );
    failed++;
    continue;
  }
  console.log(`  ok ${spec.scene}: lit=${rep.lit}, spread=${rep.spread}/8, colours=${rep.colours}`);
}

srv.kill('SIGKILL');

if (failed) {
  console.error(`\nFAILED: ${failed} scene(s) did not render`);
  process.exit(1);
}
console.log('\nALL SCENES RENDER CONTENT');
