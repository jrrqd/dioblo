import { t } from './i18n.js';
// DIOBLO — Loka Kadhaton · UI primitives.
//
// Text is rendered by rasterising a serif face at 4x, downscaling, then
// thresholding to 1 bit. That turns any font into a crisp pixel font, which
// is what the Diablo look needs and what a browser's own small text cannot do.
//
// Three rules keep the result readable, and each one is a bug that was fixed:
//   * the raster box comes from the FONT metrics, not from the ink of this
//     particular string, so every label of a given size shares one baseline;
//   * no sideways "fix-up" pass. An earlier horizontal dilation meant to
//     rescue thin strokes actually merged neighbouring letters at 9px and
//     turned "Mulai" into a solid bar;
//   * the drop shadow goes UNDER the glyphs. Painted on top it ate the
//     bottom of every small label.

import { PAL, W, H } from './config.js';

const FONT_STACK = '"Palatino Linotype", "Book Antiqua", Palatino, Georgia, "Times New Roman", serif';
const REF_GLYPHS = 'HXdhblkAgjpqy';   // tallest ascenders + deepest descenders
const SCALE = 4;                      // supersample factor
const INK_THRESHOLD = 45;             // 0-255 alpha cutoff for "this pixel is lit"

const textCache = new Map();
const faceCache = new Map();
const MAX_CACHE = 900;

// Nothing in the game is ever drawn smaller than this.
//
// Seven pixels was the old floor and it was one pixel too low. Dumping the
// rasterised glyphs as ASCII shows why: at seven pixels the bottom row of
// every capital letter falls under the ink threshold, so B renders as
// `###/####/##.#/##.#` with no baseline bar and Z loses its foot entirely.
// Eight is the smallest size where the capitals keep their feet.
export const MIN_FONT_SIZE = 8;

// The player's text-size preference. 1 is normal, larger scales everything.
let fontScale = 1;

export function setFontScale(scale) {
  const v = Number(scale);
  fontScale = Number.isFinite(v) && v > 0 ? Math.min(1.6, Math.max(0.85, v)) : 1;
  // The cache is keyed by the requested size, so it has to be dropped when
  // the scale changes.
  textCache.clear();
  faceCache.clear();
}

export function getFontScale() {
  return fontScale;
}

// Applies the scale and the floor to a requested size.
export function effectiveSize(size) {
  const base = Math.max(MIN_FONT_SIZE, Math.round((size || 10) * fontScale));
  return base;
}

// Small text is drawn in the bold cut.
//
// A one-bit serif at eight or nine pixels has single-pixel stems. Thresholded
// to 1 bit those stems break up and the text turns to mush. The bold cut has
// thicker stems, so it survives the threshold and stays readable.
//
// Drawing and measuring MUST agree on the weight, or every label overflows
// its box, so both go through this one function.
export function resolveWeight(size, weight) {
  if (weight) return weight;
  return effectiveSize(size) <= 9 ? 'bold' : 'normal';
}

function makeCanvas(w, h) {
  const c = document.createElement('canvas');
  c.width = Math.max(1, w | 0);
  c.height = Math.max(1, h | 0);
  return c;
}

// Per (size, weight) metrics, measured once from a reference string.
function faceFor(size, weight) {
  const key = `${size}|${weight}`;
  const hit = faceCache.get(key);
  if (hit) return hit;

  const hi = size * SCALE;
  const probe = makeCanvas(8, 8).getContext('2d');
  probe.font = `${weight} ${hi}px ${FONT_STACK}`;
  const rm = probe.measureText(REF_GLYPHS);

  // Font metrics are constant for the face, so every string of this size
  // lands on the same baseline. Ink metrics of the actual string would not:
  // "HP" has no descenders and "Kiai" has a tall one.
  const fmA = Math.ceil(rm.fontBoundingBoxAscent || hi * 0.8);
  const fmD = Math.ceil(rm.fontBoundingBoxDescent || hi * 0.25);
  const inkA = Math.ceil(rm.actualBoundingBoxAscent || hi * 0.72);
  const pad = Math.ceil(hi * 0.18);
  // Rows of empty leading to trim so the bitmap starts at the ink.
  const lead = Math.max(0, Math.floor((pad + fmA - inkA) / SCALE));

  const face = { hi, fmA, fmD, pad, lead, probe };
  faceCache.set(key, face);
  return face;
}

// Rasterises a string into a 1-bit pixel bitmap and caches it.
function renderTextBitmap(str, size, weight) {
  const key = `${str}|${size}|${weight}`;
  const hit = textCache.get(key);
  if (hit) return hit;

  const face = faceFor(size, weight);
  const { hi, fmA, fmD, pad, lead } = face;
  const probe = face.probe;

  const m = probe.measureText(str);
  const wide = Math.max(1, Math.ceil(m.width));
  const cw = wide + pad * 2;
  const chh = fmA + fmD + pad * 2;
  const base = pad + fmA;

  const hiC = makeCanvas(cw, chh);
  const hg = hiC.getContext('2d');
  hg.font = `${weight} ${hi}px ${FONT_STACK}`;
  hg.textBaseline = 'alphabetic';
  hg.fillStyle = '#ffffff';
  hg.fillText(str, pad, base);

  // Trim the empty leading rows, then downscale the whole raster.
  const srcTop = lead * SCALE;
  const srcH = Math.max(SCALE, chh - srcTop);
  const w = Math.max(1, Math.ceil(cw / SCALE));
  const h = Math.max(1, Math.ceil(srcH / SCALE));

  const out = makeCanvas(w, h);
  const og = out.getContext('2d');
  og.imageSmoothingEnabled = true;
  og.drawImage(hiC, 0, srcTop, cw, srcH, 0, 0, w, h);

  const img = og.getImageData(0, 0, w, h);
  const d = img.data;
  // A 1px stem in the 4x raster covers only a quarter of a pixel once
  // downscaled, so its alpha lands near 64. Threshold high and every thin
  // stroke disappears, leaving 8px labels unreadable.
  const on = new Uint8Array(w * h);
  for (let i = 0, k = 0; i < d.length; i += 4, k++) {
    const lit = d[i + 3] > INK_THRESHOLD;
    on[k] = lit ? 1 : 0;
    d[i] = 255; d[i + 1] = 255; d[i + 2] = 255;
    d[i + 3] = lit ? 255 : 0;
  }
  // Close single-row gaps INSIDE a stroke (a stem broken by one blank row)
  // without widening the glyph sideways. Widening sideways is what merged
  // neighbouring letters before.
  for (let y = 1; y < h - 1; y++) {
    for (let x = 0; x < w; x++) {
      const k = y * w + x;
      if (!on[k] && on[k - w] && on[k + w]) {
        on[k] = 1;
        d[k * 4 + 3] = 255;
      }
    }
  }
  og.putImageData(img, 0, 0);

  const rec = { canvas: out, w, h };
  if (textCache.size > MAX_CACHE) textCache.clear();
  textCache.set(key, rec);
  return rec;
}

const measureCanvas = document.createElement('canvas');
measureCanvas.width=1; measureCanvas.height=1;
const measureCtx = measureCanvas.getContext('2d');
function readableFont(size, weight) { return `${weight || 500} ${size}px ${size >= 16 ? 'Georgia, serif' : 'system-ui, sans-serif'}`; }
export function textWidth(str, size = 10, weight) {
  measureCtx.font=readableFont(effectiveSize(size),weight);
  return measureCtx.measureText(t(str)).width;
}
export function textHeight(size = 10) { return effectiveSize(size)*1.2; }
export function text(ctx, str, x, y, color='#cfc4a0', opts={}) {
  const size=effectiveSize(opts.size||10), value=t(str);
  ctx.save();ctx.font=readableFont(size,opts.weight);
  ctx.textAlign=opts.align||'left';ctx.textBaseline=opts.baseline==='middle'?'middle':'top';
  if(opts.shadow!==false){ctx.fillStyle=opts.shadowColor||'#000';ctx.fillText(value,x+0.5,y+0.5);}
  ctx.fillStyle=color;ctx.fillText(value,x,y);ctx.restore();
  return textWidth(value,opts.size||10,opts.weight);
}

const tintCache = new Map();
function tint(src, color) {
  const key = `${src.width}x${src.height}|${src.__tintId || (src.__tintId = Math.random())}|${color}`;
  const hit = tintCache.get(key);
  if (hit) return hit;
  const c = makeCanvas(src.width, src.height);
  const g = c.getContext('2d');
  g.drawImage(src, 0, 0);
  g.globalCompositeOperation = 'source-in';
  g.fillStyle = color;
  g.fillRect(0, 0, c.width, c.height);
  tintCache.set(key, c);
  return c;
}

// Wraps a string to a pixel width, measured with the real pixel font.
// The character-count heuristic used elsewhere overflowed every card.
export function wrapText(str, size = 9, maxWidth = 120, weight) {
  size = effectiveSize(size);
  weight = resolveWeight(size, weight);
  const words = t(str || '').split(/\s+/).filter(Boolean);
  const lines = [];
  let line = '';
  for (const w of words) {
    const test = line ? line + ' ' + w : w;
    if (line && textWidth(test, size, weight) > maxWidth) {
      lines.push(line);
      line = w;
    } else {
      line = test;
    }
  }
  if (line) lines.push(line);
  return lines;
}

export function textLines(ctx, lines, x, y, color, opts = {}) {
  const lh = opts.lineHeight || effectiveSize(opts.size || 10) + 4;
  for (let i = 0; i < lines.length; i++) {
    text(ctx, lines[i], x, y + i * lh, color, opts);
  }
  return lines.length * lh;
}

// ── panels ─────────────────────────────────────────────────────────────────

// A Diablo-style framed panel: recessed stone, a dark gold border, corner
// studs, and an optional title bar.
export function panel(ctx, x, y, w, h, opts = {}) {
  const fill = opts.fill || 'rgba(10,9,8,0.94)';
  const edge = opts.edge || '#6b5a2c';
  const edgeDark = opts.edgeDark || '#2a2214';

  ctx.fillStyle = fill;
  ctx.fillRect(x, y, w, h);

  // Inner shading so the panel looks recessed.
  const g = ctx.createLinearGradient(0, y, 0, y + h);
  g.addColorStop(0, 'rgba(0,0,0,0.55)');
  g.addColorStop(0.35, 'rgba(0,0,0,0.0)');
  g.addColorStop(1, 'rgba(0,0,0,0.30)');
  ctx.fillStyle = g;
  ctx.fillRect(x, y, w, h);

  // Border
  ctx.fillStyle = edge;
  ctx.fillRect(x, y, w, 1);
  ctx.fillRect(x, y + h - 1, w, 1);
  ctx.fillRect(x, y, 1, h);
  ctx.fillRect(x + w - 1, y, 1, h);
  ctx.fillStyle = edgeDark;
  ctx.fillRect(x + 1, y + 1, w - 2, 1);
  ctx.fillRect(x + 1, y + h - 2, w - 2, 1);

  // Corner studs
  ctx.fillStyle = opts.stud || '#8a7038';
  for (const [sx, sy] of [[x, y], [x + w - 3, y], [x, y + h - 3], [x + w - 3, y + h - 3]]) {
    ctx.fillRect(sx, sy, 3, 3);
  }

  if (opts.title) {
    const th = 13;
    ctx.fillStyle = 'rgba(0,0,0,0.5)';
    ctx.fillRect(x + 1, y + 1, w - 2, th);
    ctx.fillStyle = edge;
    ctx.fillRect(x + 1, y + th + 1, w - 2, 1);
    text(ctx, opts.title, x + 6, y + 2, opts.titleColor || '#c8a03c', { size: 9, weight: 'bold' });
  }
}

// A bordered box used for item tooltips.
export function tooltipBox(ctx, x, y, w, h, opts = {}) {
  ctx.fillStyle = opts.fill || 'rgba(6,5,4,0.96)';
  ctx.fillRect(x, y, w, h);
  ctx.fillStyle = opts.edge || '#4a3a1c';
  ctx.fillRect(x, y, w, 1);
  ctx.fillRect(x, y + h - 1, w, 1);
  ctx.fillRect(x, y, 1, h);
  ctx.fillRect(x + w - 1, y, 1, h);
  ctx.fillStyle = '#2a2214';
  ctx.fillRect(x + 1, y + 1, w - 2, 1);
  ctx.fillRect(x + 1, y + h - 2, w - 2, 1);
}

// ── bars ───────────────────────────────────────────────────────────────────

export function bar(ctx, x, y, w, h, pct, color, back = '#1a1512') {
  pct = Math.max(0, Math.min(1, pct));
  ctx.fillStyle = '#8a704b';
  ctx.fillRect(x - 2, y - 2, w + 4, h + 4);
  ctx.fillStyle = back;
  ctx.fillRect(x, y, w, h);
  const fw = Math.round(w * pct);
  if (fw > 0) {
    const liquid = ctx.createLinearGradient(x, y, x, y + h);
    liquid.addColorStop(0, '#e5cfb0'); liquid.addColorStop(.22, color); liquid.addColorStop(.65, color); liquid.addColorStop(1, '#170d18');
    ctx.fillStyle = liquid;
    ctx.fillRect(x, y, fw, h);
    ctx.fillStyle = 'rgba(255,255,255,0.22)';
    ctx.fillRect(x, y, fw, 1);
  }
  ctx.fillStyle = '#0a0806';
  ctx.fillRect(x - 1, y - 1, w + 2, 1);
  ctx.fillRect(x - 1, y + h, w + 2, 1);
  ctx.fillRect(x - 1, y - 1, 1, h + 2);
  ctx.fillRect(x + w, y - 1, 1, h + 2);
}

// ── buttons ────────────────────────────────────────────────────────────────

export function button(ctx, b, opts = {}) {
  const hot = opts.hot;
  const dis = opts.disabled;
  // A selected button is one step brighter than a plain one but dimmer than
  // the hovered one, so "chosen" and "under the cursor" stay distinguishable.
  const sel = opts.selected && !dis;
  ctx.fillStyle = dis ? 'rgba(20,18,16,0.8)' : hot ? 'rgba(46,36,16,0.95)' : sel ? 'rgba(38,30,14,0.95)' : 'rgba(16,14,12,0.92)';
  ctx.fillRect(b.x, b.y, b.w, b.h);
  ctx.fillStyle = dis ? '#3a342c' : hot ? '#f0d070' : sel ? '#e0b93c' : '#8a7038';
  ctx.fillRect(b.x, b.y, b.w, 1);
  ctx.fillRect(b.x, b.y + b.h - 1, b.w, 1);
  ctx.fillRect(b.x, b.y, 1, b.h);
  ctx.fillRect(b.x + b.w - 1, b.y, 1, b.h);
  if (hot && !dis) {
    ctx.fillStyle = 'rgba(240,208,112,0.10)';
    ctx.fillRect(b.x + 1, b.y + 1, b.w - 2, b.h - 2);
  }
  text(ctx, b.label, b.x + b.w / 2, b.y + (b.h - 9) / 2, dis ? '#948d7c' : hot ? '#f7e6b0' : sel ? '#f0d070' : '#c8a03c', {
    align: 'center', size: 9, weight: 'bold',
  });
}

// ── screen helpers ─────────────────────────────────────────────────────────

// The vignette is a full-screen radial gradient. Building one every frame
// meant re-evaluating the gradient across 129,600 pixels sixty times a
// second for a picture that never changes. It is baked once into a sprite
// and blitted with globalAlpha instead; the result is identical, because the
// sprite's own alpha ramp multiplied by globalAlpha is the same blend the
// gradient produced.
let vignetteSprite = null;

function getVignetteSprite() {
  if (vignetteSprite) return vignetteSprite;
  const c = makeCanvas(W, H);
  const g = c.getContext('2d');
  const grad = g.createRadialGradient(W / 2, H / 2, H * 0.30, W / 2, H / 2, H * 0.95);
  grad.addColorStop(0, 'rgba(0,0,0,0)');
  grad.addColorStop(1, 'rgba(0,0,0,1)');
  g.fillStyle = grad;
  g.fillRect(0, 0, W, H);
  vignetteSprite = c;
  return c;
}

export function vignette(ctx, strength = 0.55) {
  const sprite = getVignetteSprite();
  ctx.save();
  ctx.globalAlpha = strength;
  ctx.drawImage(sprite, 0, 0);
  ctx.restore();
}

export function flash(ctx, color, alpha) {
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.fillStyle = color;
  ctx.fillRect(0, 0, W, H);
  ctx.restore();
}

export function drawTouchStick(ctx,input) {
  const stick=input.touch;
  if(!input.isTouch || !stick?.active)return;
  const dx=stick.mx-stick.originX,dy=stick.my-stick.originY;
  const scale=Math.min(1,15/(Math.hypot(dx,dy)||1));
  ctx.save();ctx.strokeStyle='#d4b67b';ctx.fillStyle='rgba(30,35,32,0.55)';ctx.lineWidth=1;
  ctx.beginPath();ctx.arc(stick.originX,stick.originY,18,0,Math.PI*2);ctx.fill();ctx.stroke();
  ctx.beginPath();ctx.arc(stick.originX+dx*scale,stick.originY+dy*scale,7,0,Math.PI*2);ctx.fill();ctx.stroke();ctx.restore();
}
