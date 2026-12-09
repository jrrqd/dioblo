import { W, H } from './config.js';
// DIOBLO — Loka Kadhaton · deterministic capture mode.
//
//   ?shot=1&scene=credits&frames=180
//
// Headless Chrome throttles requestAnimationFrame to roughly one frame per
// second, so a screenshot taken straight off the live loop shows a game that
// has barely started: the credit roll had scrolled three pixels, and every
// dungeon shot was of a single simulation frame.
//
// This mode drives the real game on a synthetic clock for a fixed number of
// frames, renders once, and stops. The capture is reproducible, and it shows
// a game that has actually been played for a while.
//
// It also reports how much ink landed on the canvas, which is how
// tools/render_check.mjs tells "rendered a scene" apart from "rendered a
// black frame and called it a scene".

export function runShot(app, frames, clickSpec, hoverSpec) {
  const t0 = Date.now();
  app.last = t0;

  // An optional real mouse click, in canvas coordinates: "?click=182,197" or
  // "?click=182,197@30" to pick the frame it lands on.
  //
  // This dispatches a genuine PointerEvent at the canvas, through the same
  // listener the player's mouse goes through, so a capture can prove that a
  // button is really clickable in a real browser and not only in the harness.
  const click = parseClick(clickSpec);
  // An optional mouse position with no press, so a capture can photograph a
  // hover state. "?hover=196,236" parks the pointer over a HUD slot.
  const hover = parseClick(hoverSpec);

  let t = t0;
  for (let i = 0; i < frames; i++) {
    if (hover && i === hover.frame) dispatchHover(app.canvas, hover.x, hover.y);
    if (click && i === click.frame) dispatchClick(app.canvas, click.x, click.y);
    t += 1000 / 60;
    // Keep full input-driven frames for hit tests. Static captures only need
    // the final image after the same fixed simulation steps.
    app.advance(t,!!click || !!hover);
    if (app.fatal) break;
  }
  app.draw();

  const report = measure(app);
  report.frames = frames;
  report.fatal = app.fatal ? String(app.fatal).split('\n')[0] : null;
  if (click) report.click = { x: click.x, y: click.y, frame: click.frame };
  if (hover) report.hover = { x: hover.x, y: hover.y, frame: hover.frame };
  window.__shot = report;

  const el = document.createElement('pre');
  el.id = 'shot-report';
  el.textContent = JSON.stringify(report);
  document.body.appendChild(el);
  return report;
}

// Parses "x,y" or "x,y@frame". Canvas coordinates, not screen coordinates.
function parseClick(spec) {
  if (!spec) return null;
  const m = /^\s*(-?[\d.]+)\s*,\s*(-?[\d.]+)\s*(?:@\s*(\d+))?\s*$/.exec(String(spec));
  if (!m) return null;
  return {
    x: Number(m[1]),
    y: Number(m[2]),
    frame: m[3] !== undefined ? Number(m[3]) : 20,
  };
}

// Parks the pointer at a canvas coordinate without pressing anything.
function dispatchHover(canvas, cx, cy) {
  const r = canvas.getBoundingClientRect();
  const clientX = r.left + (cx / W) * r.width;
  const clientY = r.top + (cy / H) * r.height;
  try {
    canvas.dispatchEvent(new PointerEvent('pointermove', {
      bubbles: true,
      cancelable: true,
      clientX,
      clientY,
      pointerId: 1,
      pointerType: 'mouse',
      isPrimary: true,
    }));
  } catch {
    // A browser without PointerEvent cannot be tested this way.
  }
}

// Dispatches a real pointerdown/up at a canvas coordinate. The canvas is
// scaled by CSS, so the client position has to be mapped through its box.
function dispatchClick(canvas, cx, cy) {
  const r = canvas.getBoundingClientRect();
  const clientX = r.left + (cx / W) * r.width;
  const clientY = r.top + (cy / H) * r.height;
  const opts = {
    bubbles: true,
    cancelable: true,
    clientX,
    clientY,
    button: 0,
    buttons: 1,
    pointerId: 1,
    pointerType: 'mouse',
    isPrimary: true,
  };
  try {
    canvas.dispatchEvent(new PointerEvent('pointerdown', opts));
    canvas.dispatchEvent(new PointerEvent('pointerup', opts));
  } catch {
    // A browser without PointerEvent cannot be tested this way; the report
    // simply will not carry a click line.
  }
}

// Counts lit pixels, distinct colours, and how the ink is spread over the
// frame. A scene that draws a title bar and nothing else scores high on
// "lit" but low on "spread", which is how the blank credit roll was caught.
function measure(app) {
  const c = app.canvas;
  const g = c.getContext('2d');
  let data = null;
  try {
    data = g.getImageData(0, 0, c.width, c.height).data;
  } catch {
    data = null;
  }

  const bands = new Array(8).fill(0);
  const colours = new Set();
  let lit = 0;
  let maxv = 0;

  if (data) {
    const perBand = Math.max(1, Math.ceil(c.height / bands.length));
    for (let i = 0, k = 0; i < data.length; i += 4, k++) {
      const r = data[i], gg = data[i + 1], b = data[i + 2];
      const v = Math.max(r, gg, b);
      if (v > maxv) maxv = v;
      if (v > 48) {
        lit++;
        bands[Math.min(bands.length - 1, Math.floor((k / c.width) / perBand))]++;
      }
      colours.add((r >> 4) * 256 + (gg >> 4) * 16 + (b >> 4));
    }
  }

  const rect = c.getBoundingClientRect();
  // The exact canvas pixels. Screenshotting the PAGE resamples the canvas
  // (the browser stretches the layout viewport to the capture size), which
  // is how a clean 1-bit font ends up looking like vertical streaks.
  let png = null;
  try {
    png = c.toDataURL('image/png');
  } catch {
    png = null;
  }
  // Player state, when there is a player. It is what makes a click test
  // observable from outside the page: a skill costs mana, so a cast shows up
  // as a mana figure that differs from the no-click control.
  const pl = app.scene && app.scene.player;
  return {
    png,
    scene: app.sceneName,
    renderer: app.scene?.rendererName,
    hp: pl ? Math.round(pl.hp) : null,
    mana: pl ? Math.round(pl.mana * 100) / 100 : null,
    depth: app.scene && app.scene.depth ? app.scene.depth : null,
    w: c.width,
    h: c.height,
    // Geometry: how the canvas is actually laid out on the page. If the CSS
    // size is not an integer multiple of the backing store, the browser is
    // resampling it and the capture is not pixel exact.
    cssW: Math.round(rect.width),
    cssH: Math.round(rect.height),
    scale: app.scale,
    innerW: typeof window !== 'undefined' ? window.innerWidth : 0,
    innerH: typeof window !== 'undefined' ? window.innerHeight : 0,
    lit,
    total: c.width * c.height,
    colours: colours.size,
    maxv,
    bands,
    // How many vertical bands contain any ink at all.
    spread: bands.filter((n) => n > 0).length,
  };
}
