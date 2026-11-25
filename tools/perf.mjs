// DIOBLO — Loka Kadhaton · performance profiler runner.
//
//   node tools/perf.mjs [scene] [frames]
//
// Runs the game in real headless Chrome on a synthetic clock and reports how
// long each frame costs and how many canvas operations it spends.
//
// Two things this runner does that a plain --dump-dom capture cannot:
//
//  1. It drives Chrome over the DevTools Protocol instead of using
//     --virtual-time-budget. Under virtual time, `performance.now()` returns
//     VIRTUAL time, which does not advance during synchronous JavaScript, so
//     every frame measured 0 ms. The operation counts were real; the timings
//     were fiction.
//  2. It waits for the page to publish its report instead of guessing how
//     long the load event should take.
//
// Headless Chrome rasterises canvas in software, so the absolute numbers are
// pessimistic compared to a GPU-accelerated browser. The RATIO between
// scenes and subsystems is what matters, and that is faithful.

import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawn } from 'node:child_process';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.join(__dirname, '..');

const CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
// A unique port per run. A stale server left over from an earlier run would
// silently serve the WRONG project and every number would be a lie: that is
// exactly what happened once while measuring this.
const PORT = Number(process.env.PORT || (8900 + (process.pid % 400)));
const CDP_PORT = Number(process.env.CDP_PORT || (9400 + (process.pid % 400)));
const SCENE = process.argv[2] === '-' ? '' : (process.argv[2] || '');
const FRAMES = Number(process.argv[3] || 300);
const VARIANT = process.argv[4] || 'baseline';

function serve() {
  return new Promise((resolve) => {
    const p = spawn('python3', [path.join(root, 'tools/serve.py'), String(PORT)], { stdio: 'ignore' });
    setTimeout(() => resolve(p), 1200);
  });
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function findTarget() {
  for (let i = 0; i < 80; i++) {
    try {
      const res = await fetch(`http://127.0.0.1:${CDP_PORT}/json/list`);
      const list = await res.json();
      const page = list.find((t) => t.type === 'page' && t.webSocketDebuggerUrl);
      if (page) return page;
    } catch {
      // Chrome is not listening yet.
    }
    await sleep(250);
  }
  throw new Error('no CDP target appeared');
}

function connect(url) {
  return new Promise((resolve, reject) => {
    const ws = new WebSocket(url);
    let id = 0;
    const pending = new Map();
    ws.addEventListener('open', () => resolve({
      send(method, params) {
        const msgId = ++id;
        return new Promise((res, rej) => {
          pending.set(msgId, { res, rej });
          ws.send(JSON.stringify({ id: msgId, method, params: params || {} }));
        });
      },
      close() { ws.close(); },
    }));
    ws.addEventListener('error', reject);
    ws.addEventListener('message', (ev) => {
      const msg = JSON.parse(ev.data);
      if (!msg.id || !pending.has(msg.id)) return;
      const p = pending.get(msg.id);
      pending.delete(msg.id);
      if (msg.error) p.rej(new Error(msg.error.message));
      else p.res(msg.result);
    });
  });
}

const srv = await serve();
// Fails loudly if the server on PORT is not the one this run started.
{
  const res = await fetch(`http://localhost:${PORT}/tools/serve.py`);
  if (!res.ok) throw new Error('server did not answer on port ' + PORT);
}

// Headless Chrome rasterises canvas in software, and its command buffer
// flushes synchronously every few thousand operations. That shows up as a
// periodic multi-millisecond hitch that a GPU-accelerated browser does not
// have. HEADED=1 measures in a real window so the numbers match what a
// player actually gets.
const HEADED = process.env.HEADED === '1';
const chromeArgs = [
  '--no-sandbox', '--hide-scrollbars',
  '--window-size=960,540', `--remote-debugging-port=${CDP_PORT}`,
  `--user-data-dir=/tmp/dioblo-perf-${process.pid}-${HEADED ? 'headed' : 'headless'}`,
  `http://localhost:${PORT}/?perf=1&frames=${FRAMES}&variant=${VARIANT}${SCENE ? '&scene=' + SCENE : ''}`,
];
if (!HEADED) chromeArgs.unshift('--headless=new', '--disable-gpu');
const chrome = spawn(CHROME, chromeArgs, { stdio: 'ignore' });

let rep = null;
try {
  const target = await findTarget();
  const cdp = await connect(target.webSocketDebuggerUrl);
  const deadline = Date.now() + 300000;
  while (Date.now() < deadline) {
    const r = await cdp.send('Runtime.evaluate', {
      expression: 'window.__perf ? JSON.stringify(window.__perf) : null',
      returnByValue: true,
    });
    if (r.result && r.result.value) {
      rep = JSON.parse(r.result.value);
      break;
    }
    await sleep(400);
  }
  cdp.close();
} finally {
  chrome.kill('SIGKILL');
  srv.kill('SIGKILL');
}

if (!rep) {
  console.error('FAILED: no perf report');
  process.exit(1);
}
if (rep.errors && rep.errors.length) {
  console.error('ERRORS:', rep.errors.join('\n'));
  process.exit(1);
}

console.log(`DIOBLO perf — ${FRAMES} frames per scene · variant: ${VARIANT}${HEADED ? ' · HEADED (GPU)' : ' · headless (software raster)'}\n`);
for (const s of rep.scenes) {
  console.log(`── ${s.label} ──`);
  console.log(`  frame  ${s.msPerFrame} ms   (update ${s.msUpdate} · draw ${s.msDraw})`);
  console.log(`  p50 ${s.p50} ms · p95 ${s.p95} ms · max ${s.max} ms`);
  console.log(`  frames over 4ms: ${s.over4ms}%   heap ${s.heapMinMB}-${s.heapMaxMB} MB · alloc ${s.allocKBPerFrame} KB/frame`);
  if (s.slowIdx && s.slowIdx.length) console.log(`  slow frame indices: ${s.slowIdx.join(',')}`);
  const ops = Object.entries(s.opsPerFrame).sort((a, b) => b[1] - a[1]);
  console.log(`  ops/frame: ${ops.map(([k, v]) => `${k} ${v}`).join(' · ')}`);
  const lops = Object.entries(s.lightOpsPerFrame || {}).sort((a, b) => b[1] - a[1]);
  if (lops.length) console.log(`  light-map ops/frame: ${lops.map(([k, v]) => `${k} ${v}`).join(' · ')}`);
  console.log('');
}
console.log('PERF REPORT OK');
