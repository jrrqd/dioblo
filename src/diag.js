// DIOBLO — Loka Kadhaton · in-browser diagnostic runner.
//
// `?diag=1` drives the real game on a synthetic clock and writes a JSON
// health report into the DOM. tools/diagnose.sh runs this in real headless
// Chrome and reads the report back, which is the only check that exercises
// Web Audio, a real canvas and a real DOM.

import { CLASSES, makeCharacter } from './classes.js';

export function runDiag(app, frames) {
  const report = {
    ok: false,
    frames: 0,
    scenes: [],
    errors: [],
    checks: {},
  };

  const scenes = ['title', 'classSelect', 'credits', 'hub', 'game'];
  let t = Date.now();
  let ran = 0;

  const drive = (n, label) => {
    for (let i = 0; i < n; i++) {
      t += 1000 / 60;
      try {
        app.advance(t);
        ran++;
      } catch (e) {
        report.errors.push(`${label} frame ${i}: ${(e && e.stack) || e}`);
        return false;
      }
      if (app.fatal) {
        report.errors.push(`${label}: trapped fatal: ${String(app.fatal).split('\n')[0]}`);
        app.fatal = null;
        return false;
      }
    }
    report.scenes.push(label);
    return true;
  };

  try {
    for (const name of scenes) {
      if (name === 'hub' || name === 'game') {
        app.character = makeCharacter('satria', 'Diag');
      }
      app.goNow(name, name === 'game' ? { depth: 1 } : undefined);
      if (!drive(180, name)) break;
    }

    // Every class must be able to build a character and a floor.
    for (const cls of Object.keys(CLASSES)) {
      app.character = makeCharacter(cls, 'Diag');
      app.goNow('game', { depth: 2 });
      if (!drive(120, 'game:' + cls)) break;
    }

    report.checks.canvas = !!app.canvas && app.canvas.width > 0;
    report.checks.scenes = report.scenes.length;
    report.checks.frames = ran;
    report.ok = report.errors.length === 0 && report.scenes.length >= scenes.length;
  } catch (e) {
    report.errors.push('diag: ' + ((e && e.stack) || e));
  }

  report.frames = ran;
  window.__diag = report;

  const el = document.createElement('pre');
  el.id = 'diag-report';
  el.textContent = JSON.stringify(report, null, 2);
  document.body.appendChild(el);
  return report;
}
