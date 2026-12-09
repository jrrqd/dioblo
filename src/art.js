import { drawPainted, ACTORS, assets } from './painted.js';
// DIOBLO — Loka Kadhaton · pixel art.
//
// Characters and props are drawn parametrically with canvas primitives rather
// than loaded from image files. Two reasons:
//   1. Every character is guaranteed to share one palette and one light
//      direction, which hand-authored sheets rarely manage.
//   2. A sprite can be regenerated for any animation frame at runtime, so a
//      rig never runs out of poses.
//
// Every sprite is baked once into an offscreen canvas and cached. The outline
// pass is what makes it read as pixel art rather than as rectangles.

import { PAL } from './config.js';

const OUTLINE = PAL.K;

// ── primitives ─────────────────────────────────────────────────────────────

export function px(g, x, y, w, h, c) {
  if (!c || w <= 0 || h <= 0) return;
  g.fillStyle = c;
  g.fillRect(x | 0, y | 0, w | 0, h | 0);
}

// A rectangle with a lit top/left edge and a shaded bottom/right edge.
// Light comes from the upper-left, matching the torch placement in the game.
export function S(g, x, y, w, h, base, light, dark) {
  px(g, x, y, w, h, base);
  if (light) {
    px(g, x, y, 1, h, light);
    px(g, x, y, w, 1, light);
  }
  if (dark) {
    px(g, x + w - 1, y, 1, h, dark);
    px(g, x, y + h - 1, w, 1, dark);
  }
}

export function makeCanvas(w, h) {
  const c = document.createElement('canvas');
  c.width = Math.max(1, w | 0);
  c.height = Math.max(1, h | 0);
  const g = c.getContext('2d');
  g.imageSmoothingEnabled = false;
  return c;
}

// Adds a 1px dark outline around every opaque cluster. This is the single
// biggest readability win for pixel art: it separates a character from a
// busy floor tile.
export function addOutline(canvas, color = OUTLINE) {
  const g = canvas.getContext('2d');
  const w = canvas.width, h = canvas.height;
  const src = g.getImageData(0, 0, w, h);
  const d = src.data;
  const out = g.createImageData(w, h);
  const od = out.data;
  const alphaAt = (x, y) => (x < 0 || y < 0 || x >= w || y >= h ? 0 : d[(y * w + x) * 4 + 3]);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const i = (y * w + x) * 4;
      if (d[i + 3] > 0) {
        od[i] = d[i]; od[i + 1] = d[i + 1]; od[i + 2] = d[i + 2]; od[i + 3] = d[i + 3];
      } else if (
        alphaAt(x - 1, y) > 0 || alphaAt(x + 1, y) > 0 ||
        alphaAt(x, y - 1) > 0 || alphaAt(x, y + 1) > 0
      ) {
        od[i] = 1; od[i + 1] = 2; od[i + 2] = 5; od[i + 3] = 255;
      }
    }
  }
  g.putImageData(out, 0, 0);
  return canvas;
}

// ── pose helpers ───────────────────────────────────────────────────────────

// Animation states, in sheet-row order.
export const STATES = ['idle', 'walk', 'attack', 'cast', 'hurt', 'dead'];

// Frames per state. Eight steps is what makes a stride read as a stride: at
// four, the legs teleported.
export const FRAMES = 8;

// How long one frame of each state lasts, in 60Hz ticks. An attack has to
// snap; an idle can breathe.
export const ANIM_TICKS = {
  idle: 13,
  walk: 6,
  attack: 3,
  cast: 7,
  hurt: 4,
  dead: 5,
};

// Returns the per-frame body offsets for an animation state. Everything is an
// integer so the sprite never lands on a half pixel.
//
// Channels:
//   bob      vertical offset of the whole body
//   leg      which leg is forward (-1 / 0 / 1)
//   lean     horizontal shift of the arms and the weapon
//   arm      weapon reach, 0 tucked .. 4 fully extended
//   stretch  extra thrust on the strike frames
//   armLift  how high the arms are raised (casting)
//   alpha    0 .. 1 opacity
export function poseOf(state, f) {
  const i = ((f % FRAMES) + FRAMES) % FRAMES;
  const p = {
    bob: 0, leg: 0, lean: 0, arm: 0,
    stretch: 0, armLift: 0, alpha: 1,
    // stride: how far the leading foot reaches forward (pixels)
    stride: 0,
    // lunge: how far the whole body reaches forward (pixels)
    lunge: 0,
    // recoil: how far the whole body rocks back (pixels)
    recoil: 0,
  };

  if (state === 'walk') {
    // Two strides per cycle, so the legs swap four times over eight frames.
    // The step has to be big enough to read: at one pixel the legs looked
    // like they were sliding rather than walking.
    const ph = (i / FRAMES) * Math.PI * 4;
    p.bob = Math.round(Math.abs(Math.sin(ph)) * -2);
    p.leg = Math.sin(ph) > 0 ? 1 : -1;
    p.stride = Math.sin(ph) > 0 ? 2 : 0;
    p.lean = 1;
    p.arm = Math.round(Math.sin(ph) * 1.5);
  } else if (state === 'idle') {
    // Breathing, plus the weapon hand drifting with it.
    const ph = (i / FRAMES) * Math.PI * 2;
    p.bob = Math.round(Math.sin(ph) * 0.9);
    p.arm = Math.round(Math.sin(ph) * 0.6);
  } else if (state === 'attack') {
    // Wind up on 0-1, strike on 2-4, recover on 5-7.
    if (i <= 1) {
      // Wind up: the weapon draws back and the body coils.
      p.arm = -2 + i;
      p.lean = -2;
      p.bob = 1;
      p.recoil = 1;
    } else if (i <= 4) {
      // Strike: the body lunges forward and the arm reaches out.
      p.arm = 1 + (i - 2) * 1.4;
      p.stretch = i - 2;
      p.lean = 3;
      p.lunge = i - 1;
      p.bob = -1;
    } else {
      // Recover back to guard.
      p.arm = Math.max(0, 4 - (i - 4));
      p.lean = 1;
      p.lunge = 1;
    }
  } else if (state === 'cast') {
    if (i < 3) {
      p.armLift = i;
      p.bob = -1;
    } else if (i < 6) {
      p.armLift = 3;
      p.bob = -1;
      p.arm = 2;
      p.lunge = 1;
    } else {
      p.armLift = 3 - (i - 6);
      p.arm = 1;
    }
  } else if (state === 'hurt') {
    // A real recoil: the whole body rocks back and down, then recovers.
    p.lean = -3 + i;
    p.recoil = i < 3 ? 2 - i : 0;
    p.bob = i < 3 ? 1 : 0;
    p.arm = i < 3 ? -1 : 0;
  } else if (state === 'dead') {
    // The body sinks and slumps. It is never rotated: an arbitrary rotation
    // of a pixel sprite turns it to mush.
    const k = i / (FRAMES - 1);
    p.bob = Math.round(k * 5);
    p.lean = -Math.round(k * 3);
    p.alpha = Math.max(0, 1 - k * 1.15);
  }

  return p;
}

// ── shared body parts ──────────────────────────────────────────────────────

function drawHead(g, cx, top, o) {
  const w = o.hw, h = o.hh;
  S(g, cx - (w >> 1), top, w, h, o.skin, o.skinLight, o.skinDark);
  // Eyes. Two pixels, one bright and one dark, sells a face at this size.
  if (o.eyes !== false) {
    const ey = top + Math.max(1, (h >> 1) - 1);
    const ex = cx - (w >> 1) + (o.eyeInset ?? 1);
    px(g, ex, ey, 1, 1, o.eyeColor || PAL.K);
    if (w >= 5) px(g, ex + (w >> 1), ey, 1, 1, o.eyeColor || PAL.K);
  }
}

function drawLegs(g, cx, top, o) {
  const lw = o.legW ?? 3;
  const lh = o.legH ?? 7;
  const gap = o.legGap ?? 1;
  // The leading leg reaches forward by `stride` pixels. One pixel was not
  // enough to read as a step.
  const off = o.stride ?? (o.leg ? 1 : 0);
  // Back leg first so it reads as behind.
  px(g, cx - (lw + gap) + off, top, lw, lh, o.legDark);
  px(g, cx + off, top, lw, lh, o.leg);
  // Feet
  px(g, cx - (lw + gap) + off, top + lh - 1, lw, 1, o.foot || o.legDark);
  px(g, cx + off, top + lh - 1, lw, 1, o.foot || o.leg);
}

function drawArm(g, x, y, len, c, angle, lift) {
  // Arms are drawn as short vertical blocks; angle shifts them sideways and
  // lift raises them, which is what makes the casting pose read.
  const a = angle || 0;
  const l = lift || 0;
  px(g, x + a, y - l, 2, len, c);
}

// ── heroes ─────────────────────────────────────────────────────────────────

function satria(g, f, p) {
  const cx = 10 + (p.lunge || 0) - (p.recoil || 0);
  const H = 28;
  const y0 = H - 1 + p.bob;
  // Sarong / dodot, with a lit fold down one side.
  S(g, cx - 5, y0 - 12, 10, 9, PAL.z, PAL.Z, PAL.k);
  px(g, cx - 5, y0 - 12, 10, 1, PAL.P);
  px(g, cx + 1, y0 - 11, 1, 8, PAL.k);
  // Torso
  S(g, cx - 4, y0 - 20, 8, 9, PAL.Z, PAL.z, PAL.k);
  // Gold sash and the shoulder strap that carries the keris.
  px(g, cx - 4, y0 - 14, 8, 2, PAL.P);
  px(g, cx - 4, y0 - 14, 8, 1, PAL.L);
  px(g, cx + 1, y0 - 20, 1, 5, PAL.s);
  px(g, cx + 1, y0 - 19, 1, 4, PAL.S);
  // Arms
  drawArm(g, cx - 6, y0 - 19, 8, PAL.Z, p.lean, p.armLift);
  drawArm(g, cx + 4, y0 - 19, 8, PAL.Z, -p.lean, p.armLift);
  // Head + blangkon
  drawHead(g, cx, y0 - 26, { hw: 6, hh: 6, skin: PAL.e, skinLight: PAL.h, skinDark: PAL.E2 });
  // Blangkon headwrap
  S(g, cx - 4, y0 - 28, 8, 4, PAL.z, PAL.Z, PAL.k);
  px(g, cx + 3, y0 - 26, 2, 3, PAL.Z);
  // Keris. The blade carries pamor: the wavy pattern that a pandai
  // blacksmith folds into the steel, and the signature of this class.
  const reach = p.arm >= 2 ? 4 : (p.arm < 0 ? -2 : 0);
  const ky = y0 - 16 + (p.arm >= 3 ? -2 : 0);
  const bx = cx + 5 + reach;
  px(g, bx, ky, 1, 6, PAL.m);
  px(g, bx + 1, ky + 1, 1, 4, PAL.M);
  px(g, bx + 1, ky - 1, 1, 1, PAL.m);
  px(g, bx + 1, ky + 2, 1, 1, PAL.m);
  // The pamor line: a pale wave running down the blade.
  px(g, bx, ky + 1, 1, 1, PAL.L);
  px(g, bx + 1, ky + 3, 1, 1, PAL.L);
  // Hilt and the folded ganja (sheath) at the waist.
  px(g, bx - 1, ky + 4, 2, 2, PAL.s);
  px(g, cx - 6, y0 - 13, 2, 5, PAL.s);
  px(g, cx - 6, y0 - 13, 1, 5, PAL.S);
  // Feet
  drawLegs(g, cx, y0 - 4, { legW: 3, legH: 4, leg: p.leg ? PAL.s : PAL.S, legDark: PAL.S, foot: PAL.N, stride: p.stride });
}

// Palette-matched low-bandwidth fallback while the painted atlas loads.
function pesilat(g,f,p){
  const cx=10+(p.lunge||0)-(p.recoil||0),y=27+p.bob;
  const cloth='#20282b',edge='#525853',gold='#c79d4a',teal='#319b94',skin='#ad714b';
  const stride=(f%4===1?1:f%4===3?-1:0);
  px(g,cx-4-stride,y-7,3,7,cloth);px(g,cx+1+stride,y-6,3,6,edge);
  S(g,cx-4,y-17,8,11,cloth,edge,'#121b20');
  px(g,cx-4,y-10,8,2,teal);px(g,cx+2,y-9,2,5,teal);
  px(g,cx-1,y-16,1,5,gold);
  drawHead(g,cx,y-23,{hw:6,hh:6,skin,skinLight:'#cf9268',skinDark:'#785039'});
  px(g,cx-3,y-24,6,3,cloth);px(g,cx-3,y-22,6,1,teal);
  const reach=Math.max(0,p.arm||0);
  px(g,cx-6,y-16,3,5,cloth);px(g,cx-6,y-16,2,2,skin);
  px(g,cx+3,y-16,3+reach,3,edge);px(g,cx+5+reach,y-18-(p.armLift||0),2,4,skin);
}

function pemburu(g, f, p) {
  const cx = 10 + (p.lunge || 0) - (p.recoil || 0);
  const H = 28;
  const y0 = H - 1 + p.bob;
  // Cloak, with the torn hem catching the light.
  S(g, cx - 5, y0 - 19, 10, 15, PAL.G, PAL.U, PAL.k);
  px(g, cx - 5, y0 - 5, 1, 1, PAL.U);
  px(g, cx + 3, y0 - 6, 1, 1, PAL.U);
  // Tunic
  S(g, cx - 3, y0 - 17, 6, 7, PAL.U, PAL.g, PAL.k);
  px(g, cx - 5, y0 - 19, 1, 15, PAL.g);
  // Rattan belt and the knot at the side.
  px(g, cx - 4, y0 - 12, 8, 1, PAL.s);
  px(g, cx + 3, y0 - 12, 2, 2, PAL.s);
  // Arms
  drawArm(g, cx - 6, y0 - 17, 6, PAL.G, p.lean, p.armLift);
  drawArm(g, cx + 4, y0 - 17, 6, PAL.G, -p.lean, p.armLift);
  // Hood
  S(g, cx - 5, y0 - 27, 10, 8, PAL.G, PAL.U, PAL.k);
  px(g, cx - 5, y0 - 27, 10, 1, PAL.U);
  // Face in shadow, two glinting eyes
  px(g, cx - 3, y0 - 23, 6, 4, PAL.N);
  px(g, cx - 2, y0 - 22, 1, 1, PAL.y);
  px(g, cx + 1, y0 - 22, 1, 1, PAL.y);
  // Sumpit held level. It is a blowpipe, not a wand: long, thin, and it
  // spits a dart rather than a bolt.
  const reach = p.arm >= 2 ? 3 : (p.arm < 0 ? -2 : 0);
  const sx = cx + 4 + reach;
  px(g, sx, y0 - 15, 8, 1, PAL.s);
  px(g, sx + 7, y0 - 15, 1, 1, PAL.m);
  if (p.arm >= 2) px(g, sx + 8, y0 - 15, 1, 1, PAL.y);
  // Darts in a quiver
  px(g, cx - 7, y0 - 14, 2, 5, PAL.s);
  px(g, cx - 7, y0 - 16, 1, 2, PAL.b);
  px(g, cx - 7, y0 - 17, 1, 1, PAL.P);
  // Kera companion on the shoulder
  if (f % 4 !== 3) {
    px(g, cx + 3, y0 - 28, 3, 3, PAL.s);
    px(g, cx + 5, y0 - 27, 1, 1, PAL.P);
    px(g, cx + 2, y0 - 30, 1, 2, PAL.s);
    px(g, cx + 3, y0 - 31, 1, 1, PAL.s);
  }
  // Feet
  drawLegs(g, cx, y0 - 4, { legW: 3, legH: 4, leg: p.leg ? PAL.S : PAL.s, legDark: PAL.s, foot: PAL.N, stride: p.stride });
}

function dukun(g, f, p) {
  const cx = 10 + (p.lunge || 0) - (p.recoil || 0);
  const H = 28;
  const y0 = H - 1 + p.bob;
  // Long robe
  S(g, cx - 6, y0 - 20, 12, 16, '#3a4038', '#55604a', PAL.k);
  px(g, cx - 6, y0 - 20, 12, 1, PAL.U);
  // Robe fold
  px(g, cx - 1, y0 - 19, 1, 15, PAL.k);
  px(g, cx + 3, y0 - 18, 1, 13, PAL.k);
  // Bell ring at the waist
  px(g, cx - 6, y0 - 9, 12, 1, PAL.P);
  for (let i = -5; i <= 5; i += 2) px(g, cx + i, y0 - 8, 1, 2, PAL.L);
  // Arms
  drawArm(g, cx - 7, y0 - 18, 7, '#3a4038', p.lean, p.armLift);
  drawArm(g, cx + 5, y0 - 18, 7, '#3a4038', -p.lean, p.armLift);
  // Head + udeng
  drawHead(g, cx, y0 - 25, { hw: 5, hh: 5, skin: PAL.e, skinLight: PAL.h, skinDark: PAL.E2 });
  S(g, cx - 4, y0 - 27, 8, 3, PAL.P, PAL.L, PAL.p);
  // A second, older head above the shoulder: the dukun carries the spirit
  // that answers the prayer.
  px(g, cx - 4, y0 - 29, 2, 2, PAL.s);
  px(g, cx - 4, y0 - 29, 1, 1, PAL.P);
  // Floating jimat talisman
  const jx = cx + 5 + (f % 2);
  const jy = y0 - 18 + (f % 4 === 1 ? -1 : 0);
  px(g, jx, jy, 3, 4, PAL.P);
  px(g, jx, jy, 3, 1, PAL.L);
  px(g, jx + 1, jy + 1, 1, 2, PAL.R);
  // The small handbell, held up on the casting frames.
  if (p.armLift > 0) {
    px(g, cx + 7, y0 - 18 - p.armLift - 2, 2, 3, PAL.L);
    px(g, cx + 7, y0 - 18 - p.armLift - 2, 1, 1, PAL.P);
  }
  // Feet
  drawLegs(g, cx, y0 - 4, { legW: 3, legH: 4, leg: p.leg ? '#3a4038' : '#2a3028', legDark: '#2a3028', foot: PAL.N, stride: p.stride });
}

// ── monsters ───────────────────────────────────────────────────────────────

function tuyul(g, f, p) {
  const cx = 7 + (p.lunge || 0) - (p.recoil || 0), H = 16;
  const y0 = H - 1 + p.bob;
  // A small pale ghost, translucent, trailing a wisp.
  px(g, cx - 4, y0 - 9, 8, 9, '#c9c4d8');
  px(g, cx - 4, y0 - 9, 8, 1, '#e8e4f0');
  px(g, cx - 3, y0 - 3, 6, 3, '#b0aac4');
  px(g, cx - 2, y0 - 1, 1, 2, '#b0aac4');
  px(g, cx + 1, y0 - 1, 1, 2, '#b0aac4');
  // Big head, small body
  S(g, cx - 4, y0 - 14, 8, 6, '#d8d2e4', '#f0ecf8', '#a8a2bc');
  px(g, cx - 2, y0 - 11, 2, 2, PAL.K);
  px(g, cx + 1, y0 - 11, 2, 2, PAL.K);
  px(g, cx - 1, y0 - 8, 3, 1, PAL.r);
}

function pocong(g, f, p) {
  const cx = 9 + (p.lunge || 0) - (p.recoil || 0), H = 24;
  const y0 = H - 1 + p.bob;
  // Shroud: a tapered cone, wider at the hem.
  for (let i = 0; i < 16; i++) {
    const w = 4 + Math.floor(i * 0.7);
    S(g, cx - (w >> 1), y0 - 1 - i, w, 1, '#d6cfb4', '#efe9d4', '#9c957e');
  }
  // Hem dragging on the floor
  px(g, cx - 7, y0 - 1, 14, 1, '#8a846e');
  // Tied shroud over the head
  S(g, cx - 3, y0 - 20, 6, 5, '#e2dbc2', '#f6f1e0', '#a8a18a');
  px(g, cx - 3, y0 - 18, 6, 1, '#6b6552');
  // Hollow eyes
  px(g, cx - 2, y0 - 18, 1, 2, PAL.K);
  px(g, cx + 1, y0 - 18, 1, 2, PAL.K);
  // Bound feet poke out below the hem
  px(g, cx - 2, y0, 4, 1, '#6b6552');
}

function jenglot(g, f, p) {
  const cx = 7 + (p.lunge || 0) - (p.recoil || 0), H = 16;
  const y0 = H - 1 + p.bob;
  S(g, cx - 4, y0 - 10, 8, 10, '#2a2028', '#3d3040', PAL.K);
  px(g, cx - 5, y0 - 14, 10, 5, '#2a2028');
  // Big glowing eyes — the whole read of this creature.
  px(g, cx - 3, y0 - 12, 2, 2, PAL.y);
  px(g, cx + 1, y0 - 12, 2, 2, PAL.y);
  px(g, cx - 3, y0 - 12, 1, 1, PAL.Y);
  px(g, cx + 2, y0 - 12, 1, 1, PAL.Y);
  // Grabbing hands
  px(g, cx - 5, y0 - 6, 1, 3, '#3d3040');
  px(g, cx + 4, y0 - 6, 1, 3, '#3d3040');
  px(g, cx - 2, y0, 2, 1, PAL.N);
  px(g, cx + 1, y0, 2, 1, PAL.N);
}

function genderuwo(g, f, p) {
  const cx = 12 + (p.lunge || 0) - (p.recoil || 0), H = 30;
  const y0 = H - 1 + p.bob;
  // Hunched bulk
  S(g, cx - 8, y0 - 19, 16, 13, '#3a2a20', '#4e3a2c', PAL.K);
  // Fur fringe
  for (let i = 0; i < 16; i += 2) {
    px(g, cx - 8 + i, y0 - 20, 1, 3, '#4e3a2c');
    px(g, cx - 8 + i, y0 - 6, 1, 2, '#2c1f18');
  }
  // Massive shoulders
  S(g, cx - 10, y0 - 21, 20, 5, '#4e3a2c', '#63492f', PAL.K);
  // Long arms
  px(g, cx - 10, y0 - 17, 3, 14, '#3a2a20');
  px(g, cx + 7, y0 - 17, 3, 14, '#3a2a20');
  px(g, cx - 10, y0 - 3, 3, 2, '#63492f');
  px(g, cx + 7, y0 - 3, 3, 2, '#63492f');
  // Head, low between the shoulders
  S(g, cx - 4, y0 - 26, 8, 6, '#2a2028', '#3d3040', PAL.K);
  px(g, cx - 3, y0 - 24, 2, 2, PAL.r2);
  px(g, cx + 1, y0 - 24, 2, 2, PAL.r2);
  // Fangs
  px(g, cx - 2, y0 - 21, 1, 2, PAL.w);
  px(g, cx + 1, y0 - 21, 1, 2, PAL.w);
  // Squat legs
  px(g, cx - 6, y0 - 7, 5, 7, '#2c1f18');
  px(g, cx + 1, y0 - 7, 5, 7, '#2c1f18');
}

function penanggalan(g, f, p) {
  const cx = 8 + (p.lunge || 0) - (p.recoil || 0), H = 22;
  const y0 = H - 1 + p.bob;
  // Entrails trailing below the head
  const sway = f % 2 ? 1 : -1;
  px(g, cx - 1, y0 - 12, 2, 12, '#8e3a3a');
  px(g, cx - 2 + sway, y0 - 8, 2, 9, '#a84545');
  px(g, cx + 1 - sway, y0 - 5, 2, 8, '#a84545');
  px(g, cx - 1, y0, 1, 2, '#6b2020');
  // Head
  S(g, cx - 5, y0 - 20, 10, 9, '#c9b8a8', '#e8dcd0', '#8a7a6c');
  // Face
  px(g, cx - 4, y0 - 17, 3, 3, PAL.K);
  px(g, cx + 1, y0 - 17, 3, 3, PAL.K);
  px(g, cx - 3, y0 - 16, 1, 1, PAL.r2);
  px(g, cx + 2, y0 - 16, 1, 1, PAL.r2);
  // Open mouth
  px(g, cx - 2, y0 - 13, 5, 3, PAL.K);
  px(g, cx - 1, y0 - 13, 1, 2, PAL.w);
  px(g, cx + 1, y0 - 13, 1, 2, PAL.w);
  // Hair
  px(g, cx - 5, y0 - 22, 10, 2, PAL.n);
}

function mamat(g, f, p) {
  const cx = 9 + (p.lunge || 0) - (p.recoil || 0), H = 26;
  const y0 = H - 1 + p.bob;
  // Robe
  S(g, cx - 6, y0 - 18, 12, 14, '#2e2438', '#3f3350', PAL.K);
  // Wild hair
  for (let i = -6; i <= 5; i += 2) {
    px(g, cx + i, y0 - 24, 2, 7, PAL.n);
    px(g, cx + i + (f % 2 ? 1 : 0), y0 - 25, 1, 3, PAL.N);
  }
  // Head
  S(g, cx - 3, y0 - 21, 6, 5, PAL.e, PAL.h, PAL.E2);
  px(g, cx - 2, y0 - 19, 1, 1, PAL.r2);
  px(g, cx + 1, y0 - 19, 1, 1, PAL.r2);
  // Arms reaching
  const reach = p.arm >= 2 ? 2 : 0;
  px(g, cx - 8, y0 - 16, 3, 6, '#2e2438');
  px(g, cx + 5 + reach, y0 - 16, 3, 6, '#2e2438');
  px(g, cx + 7 + reach, y0 - 11, 2, 2, PAL.e);
}

function sintren(g, f, p) {
  const cx = 9 + (p.lunge || 0) - (p.recoil || 0), H = 28;
  const y0 = H - 1 + p.bob;
  // Flowing cloth, two tails that flare with the dance
  const flare = (f % 2) ? 2 : 0;
  S(g, cx - 5, y0 - 18, 10, 10, '#4a2440', '#6b3358', PAL.K);
  px(g, cx - 7 - flare, y0 - 12, 3, 8, '#6b3358');
  px(g, cx + 4 + flare, y0 - 12, 3, 8, '#6b3358');
  px(g, cx - 6 - flare, y0 - 6, 2, 3, '#3a1c33');
  px(g, cx + 4 + flare, y0 - 6, 2, 3, '#3a1c33');
  // Head + crown
  S(g, cx - 3, y0 - 23, 6, 5, PAL.e, PAL.h, PAL.E2);
  px(g, cx - 4, y0 - 25, 8, 2, PAL.P);
  px(g, cx - 3, y0 - 23, 1, 1, PAL.y);
  px(g, cx + 2, y0 - 23, 1, 1, PAL.y);
  // Arms flung wide
  px(g, cx - 9, y0 - 17 - flare, 5, 2, PAL.e);
  px(g, cx + 4, y0 - 17 - flare, 5, 2, PAL.e);
  // Legs
  px(g, cx - 3, y0 - 8, 2, 8, PAL.e);
  px(g, cx + 1, y0 - 8, 2, 8, PAL.e);
}

function susuk(g, f, p) {
  const cx = 9 + (p.lunge || 0) - (p.recoil || 0), H = 26;
  const y0 = H - 1 + p.bob;
  // Robe
  S(g, cx - 6, y0 - 19, 12, 15, '#232a24', '#333c33', PAL.K);
  // Hair covering the face
  for (let i = -6; i <= 5; i += 2) px(g, cx + i, y0 - 25, 2, 9, PAL.n);
  px(g, cx - 6, y0 - 26, 12, 2, PAL.N);
  // Two faint eyes behind the hair
  px(g, cx - 2, y0 - 21, 1, 1, PAL.u);
  px(g, cx + 1, y0 - 21, 1, 1, PAL.u);
  // Claws
  const reach = p.arm >= 2 ? 2 : 0;
  px(g, cx - 8, y0 - 15, 3, 6, '#333c33');
  px(g, cx + 5 + reach, y0 - 15, 3, 6, '#333c33');
  px(g, cx + 7 + reach, y0 - 10, 1, 2, PAL.w);
}

function weweGombel(g, f, p) {
  const cx = 10 + (p.lunge || 0) - (p.recoil || 0), H = 28;
  const y0 = H - 1 + p.bob;
  // Hunched form
  S(g, cx - 7, y0 - 20, 14, 16, '#4a3a42', '#5e4c56', PAL.K);
  // The sagging mass across the chest
  S(g, cx - 6, y0 - 15, 12, 8, '#c9a8b0', '#e0c4cc', '#8e7078');
  px(g, cx - 3, y0 - 12, 2, 2, PAL.r);
  px(g, cx + 1, y0 - 12, 2, 2, PAL.r);
  // Head, sunken
  S(g, cx - 4, y0 - 25, 8, 6, PAL.e, PAL.h, PAL.E2);
  px(g, cx - 3, y0 - 23, 2, 2, PAL.K);
  px(g, cx + 1, y0 - 23, 2, 2, PAL.K);
  // Long hair
  for (let i = -4; i <= 3; i += 2) px(g, cx + i, y0 - 24, 2, 6, PAL.n);
  // Arms
  px(g, cx - 9, y0 - 14, 3, 9, '#4a3a42');
  px(g, cx + 6, y0 - 14, 3, 9, '#4a3a42');
}

function keongEmas(g, f, p) {
  const cx = 10 + (p.lunge || 0) - (p.recoil || 0), H = 18;
  const y0 = H - 1 + p.bob;
  // Gold shell
  S(g, cx - 8, y0 - 11, 16, 10, PAL.P, PAL.L, PAL.p);
  px(g, cx, y0 - 11, 1, 10, PAL.p);
  px(g, cx - 5, y0 - 11, 10, 2, PAL.L);
  // Head
  S(g, cx - 3, y0 - 14, 6, 4, PAL.P, PAL.L, PAL.p);
  px(g, cx - 2, y0 - 13, 1, 1, PAL.K);
  px(g, cx + 1, y0 - 13, 1, 1, PAL.K);
  // Legs
  px(g, cx - 6, y0 - 1, 2, 2, PAL.p);
  px(g, cx + 4, y0 - 1, 2, 2, PAL.p);
}

function sundelBolong(g, f, p) {
  const cx = 10 + (p.lunge || 0) - (p.recoil || 0), H = 30;
  const y0 = H - 1 + p.bob;
  // White dress
  S(g, cx - 7, y0 - 22, 14, 18, '#d8d2c4', '#efeade', '#9a948a');
  // The hole in the back, with entrails showing
  px(g, cx + 3, y0 - 20, 4, 5, PAL.K);
  px(g, cx + 4, y0 - 19, 2, 3, PAL.r);
  // Long black hair covering the face
  for (let i = -6; i <= 5; i += 2) px(g, cx + i, y0 - 29, 2, 12, PAL.n);
  px(g, cx - 6, y0 - 30, 12, 2, PAL.N);
  // Hands
  const reach = p.arm >= 2 ? 2 : 0;
  px(g, cx - 9, y0 - 18, 3, 8, '#d8d2c4');
  px(g, cx + 6 + reach, y0 - 18, 3, 8, '#d8d2c4');
  px(g, cx - 9, y0 - 11, 3, 2, PAL.e);
}

function bujangGanong(g, f, p) {
  const cx = 12 + (p.lunge || 0) - (p.recoil || 0), H = 30;
  const y0 = H - 1 + p.bob;
  // Bulky body
  S(g, cx - 9, y0 - 20, 18, 14, '#4a2c22', '#5e3a2c', PAL.K);
  // Rope belt
  px(g, cx - 9, y0 - 9, 18, 1, PAL.s);
  // Big head with a heavy brow
  S(g, cx - 6, y0 - 28, 12, 9, '#c08a60', '#dba878', '#8a5f42');
  // The long nose of the shadow-puppet figure
  px(g, cx + 4, y0 - 23, 6, 3, '#c08a60');
  px(g, cx + 9, y0 - 22, 1, 1, '#8a5f42');
  // Eyes
  px(g, cx - 4, y0 - 25, 2, 2, PAL.K);
  px(g, cx + 1, y0 - 25, 2, 2, PAL.K);
  px(g, cx - 4, y0 - 25, 1, 1, PAL.y);
  px(g, cx + 1, y0 - 25, 1, 1, PAL.y);
  // Fangs
  px(g, cx - 3, y0 - 21, 2, 3, PAL.w);
  px(g, cx + 2, y0 - 21, 2, 3, PAL.w);
  // Arms
  const reach = p.arm >= 2 ? 2 : 0;
  px(g, cx - 11, y0 - 17, 3, 13, '#4a2c22');
  px(g, cx + 8 + reach, y0 - 17, 3, 13, '#4a2c22');
}

function nyaiRoroKidul(g, f, p) {
  const cx = 11 + (p.lunge || 0) - (p.recoil || 0), H = 30;
  const y0 = H - 1 + p.bob;
  // Serpent tail
  const sway = f % 2 ? 1 : 0;
  for (let i = 0; i < 12; i++) {
    const w = 6 - Math.floor(i * 0.4);
    const off = Math.round(Math.sin((i + (f % 4)) * 0.7) * 2);
    S(g, cx - (w >> 1) + off, y0 - 1 - i, w, 1, '#1f6b5a', '#2f8a72', '#12463c');
  }
  // Human upper body
  S(g, cx - 5, y0 - 23, 10, 12, '#1f6b5a', '#2f8a72', PAL.K);
  // Sea-green cloth over the shoulders
  px(g, cx - 5, y0 - 23, 10, 2, '#2f8a72');
  // Arms
  px(g, cx - 7, y0 - 21, 2, 8, '#1f6b5a');
  px(g, cx + 5, y0 - 21, 2, 8, '#1f6b5a');
  // Head, hair flowing as if underwater
  S(g, cx - 3, y0 - 28, 6, 5, PAL.h, '#ffffff', PAL.e);
  for (let i = -4; i <= 4; i += 2) px(g, cx + i + sway, y0 - 29, 2, 6, '#12463c');
  px(g, cx - 2, y0 - 26, 1, 1, PAL.K);
  px(g, cx + 1, y0 - 26, 1, 1, PAL.K);
}

function bataraKala(g, f, p) {
  const cx = 13 + (p.lunge || 0) - (p.recoil || 0), H = 32;
  const y0 = H - 1 + p.bob;
  // A dark mass with a devouring maw
  S(g, cx - 11, y0 - 24, 22, 20, '#141018', '#241c2c', PAL.K);
  // Maw
  const gape = p.arm >= 2 ? 3 : 0;
  px(g, cx - 7, y0 - 16 - gape, 14, 8 + gape, PAL.K);
  px(g, cx - 5, y0 - 14 - gape, 3, 3, PAL.w);
  px(g, cx + 2, y0 - 14 - gape, 3, 3, PAL.w);
  px(g, cx - 2, y0 - 12, 5, 4, PAL.r);
  // Eyes
  px(g, cx - 8, y0 - 21, 3, 3, PAL.r2);
  px(g, cx + 5, y0 - 21, 3, 3, PAL.r2);
  px(g, cx - 7, y0 - 20, 1, 1, PAL.Y);
  px(g, cx + 6, y0 - 20, 1, 1, PAL.Y);
  // Grasping arms
  const reach = p.arm >= 2 ? 3 : 0;
  px(g, cx - 14, y0 - 18, 3, 14, '#141018');
  px(g, cx + 11 + reach, y0 - 18, 3, 14, '#141018');
  px(g, cx - 14, y0 - 4, 3, 2, '#241c2c');
}


// ── hub figures ────────────────────────────────────────────────────────────
// The Kraton attendants. Each is the same robed silhouette with a different
// palette and headwear, which keeps the cast consistent while still reading
// as six distinct people.

function figure(g, f, p, o) {
  const cx = 10 + (p.lunge || 0) - (p.recoil || 0);
  const H = 28;
  const y0 = H - 1 + p.bob;
  // Robe
  S(g, cx - 6, y0 - 19, 12, 15, o.robe, o.robeLight, PAL.k);
  px(g, cx - 6, y0 - 19, 12, 1, o.trim);
  // Sash
  px(g, cx - 6, y0 - 10, 12, 1, o.trim);
  // Arms
  px(g, cx - 7, y0 - 17, 2, 7, o.robe);
  px(g, cx + 5, y0 - 17, 2, 7, o.robe);
  // Head
  drawHead(g, cx, y0 - 24, { hw: 5, hh: 5, skin: PAL.e, skinLight: PAL.h, skinDark: PAL.E2 });
  // Headwear
  S(g, cx - 4, y0 - 26, 8, 3, o.hat, o.hatLight, o.trim);
  // Held object
  if (o.held) {
    const hx = cx + 5, hy = y0 - 16;
    if (o.held === 'staff') {
      px(g, hx, hy - 8, 2, 14, PAL.s);
      px(g, hx - 1, hy - 11, 4, 4, o.hat);
    } else if (o.held === 'book') {
      px(g, hx - 1, hy - 3, 5, 4, PAL.W);
      px(g, hx - 1, hy - 3, 5, 1, o.trim);
    } else if (o.held === 'key') {
      px(g, hx, hy - 4, 2, 7, PAL.P);
      px(g, hx + 2, hy - 4, 2, 2, PAL.P);
    } else if (o.held === 'bell') {
      px(g, hx, hy - 4, 3, 4, PAL.L);
      px(g, hx + 1, hy, 1, 2, PAL.P);
    } else if (o.held === 'lamp') {
      px(g, hx, hy - 2, 3, 4, PAL.o);
      px(g, hx - 1, hy - 4, 5, 2, PAL.y);
    } else if (o.held === 'crown') {
      px(g, hx - 2, hy - 3, 5, 3, PAL.P);
    }
  }
  // Feet
  drawLegs(g, cx, y0 - 4, { legW: 3, legH: 4, leg: p.leg ? o.robe : PAL.k, legDark: PAL.k, foot: PAL.N, stride: p.stride });
}

const NPC_FIGURES = {
  empu: { robe: '#4a3a2a', robeLight: '#63492f', trim: PAL.P, hat: PAL.s, hatLight: PAL.b, held: 'staff' },
  kiai: { robe: '#2e4a3a', robeLight: '#3f6350', trim: '#cfc4a0', hat: '#e8dfc0', hatLight: '#fff8e0', held: 'bell' },
  lumbung: { robe: '#3a3a2a', robeLight: '#54543c', trim: PAL.s, hat: PAL.s, hatLight: PAL.b, held: 'lamp' },
  kitab: { robe: '#2a2a44', robeLight: '#3c3c60', trim: PAL.P, hat: PAL.z, hatLight: PAL.Z, held: 'book' },
  pintujelajah: { robe: '#3a2a3a', robeLight: '#543c54', trim: PAL.u, hat: PAL.N, hatLight: PAL.n, held: 'key' },
  gema: { robe: '#2e2e2e', robeLight: '#484848', trim: '#8a8070', hat: PAL.N, hatLight: PAL.n, held: 'crown' },
};

const npcRecipes = {}
for (const id of Object.keys(NPC_FIGURES)) {
  npcRecipes[id] = (g, f, p) => figure(g, f, p, NPC_FIGURES[id]);
}

// ── registry ───────────────────────────────────────────────────────────────

const RECIPES = Object.assign({
  satria, pemburu, dukun, pesilat,
  tuyul, pocong, jenglot, genderuwo, penanggalan, mamat,
  sintren, susuk, wewe_gombel: weweGombel, keong_emas: keongEmas,
  sundel_bolong: sundelBolong, bujang_ganong: bujangGanong, nyai_roro_kidul: nyaiRoroKidul, batara_kala: bataraKala,
}, npcRecipes);

// Intrinsic facing per asset. The renderer mirrors when a character must face
// a direction its art does not natively show. Hard-coding the flip at the call
// site is how a cast ends up with half of them walking backwards.
export const FACES = {
  satria: 'right', pemburu: 'right', dukun: 'right', pesilat: 'right',
  tuyul: 'front', pocong: 'front', jenglot: 'front', genderuwo: 'front',
  penanggalan: 'front', mamat: 'front', sintren: 'front', susuk: 'front',
  wewe_gombel: 'front', keong_emas: 'front',
  sundel_bolong: 'front', bujang_ganong: 'right',
  nyai_roro_kidul: 'front', batara_kala: 'front',
  empu: 'right', kiai: 'right', lumbung: 'right', kitab: 'right',
  pintujelajah: 'right', gema: 'right',
};

export const SPRITE_SIZE = {
  satria: [20, 28], pemburu: [20, 28], dukun: [20, 28], pesilat: [20, 28],
  tuyul: [14, 16], pocong: [18, 24], jenglot: [14, 16], genderuwo: [24, 30],
  penanggalan: [16, 22], mamat: [18, 26], sintren: [18, 28], susuk: [18, 26],
  wewe_gombel: [20, 28], keong_emas: [20, 18],
  sundel_bolong: [20, 30], bujang_ganong: [24, 30], nyai_roro_kidul: [22, 30],
  batara_kala: [26, 32],
  empu: [20, 28], kiai: [20, 28], lumbung: [20, 28], kitab: [20, 28],
  pintujelajah: [20, 28], gema: [20, 28],
};

// ── sheet atlases ──────────────────────────────────────────────────────────
//
// One canvas per character holds the whole animation: columns are frames,
// rows are states. This is the layout diablo-js uses for its monster atlases
// (a `map.png` per monster sliced into steps x angles), and it buys three
// things: one canvas per character instead of one per frame, a single place
// to drive every animation from, and a bake step the loading screen can
// actually show progress for.

const sheetCache = new Map();
const cellCache = new Map();
const shadowCache = new Map();

export function stateIndex(state) {
  const i = STATES.indexOf(state);
  return i < 0 ? 0 : i;
}

// Bakes the whole animation for one character into a single canvas.
export function getSheet(id) {
  const hit = sheetCache.get(id);
  if (hit) return hit;

  const recipe = RECIPES[id];
  const [w, h] = SPRITE_SIZE[id] || [20, 28];
  const sheet = makeCanvas(w * FRAMES, h * STATES.length);
  const g = sheet.getContext('2d');
  g.imageSmoothingEnabled = false;

  if (recipe) {
    for (let s = 0; s < STATES.length; s++) {
      for (let f = 0; f < FRAMES; f++) {
        const cell = makeCanvas(w, h);
        const cg = cell.getContext('2d');
        cg.imageSmoothingEnabled = false;
        recipe(cg, f, poseOf(STATES[s], f));
        addOutline(cell);
        g.drawImage(cell, f * w, s * h);
      }
    }
  }

  const rec = { canvas: sheet, w, h, cols: FRAMES, rows: STATES.length, id };
  sheetCache.set(id, rec);
  return rec;
}

// Slices one cell out of a sheet. Kept for callers that need a standalone
// canvas (the class-select card scales a sprite up).
export function getCell(id, state = 'idle', frame = 0) {
  const key = `${id}|${state}|${frame}`;
  const hit = cellCache.get(key);
  if (hit) return hit;

  const sheet = getSheet(id);
  const col = ((frame % FRAMES) + FRAMES) % FRAMES;
  const row = stateIndex(state);
  const cell = makeCanvas(sheet.w, sheet.h);
  const g = cell.getContext('2d');
  g.imageSmoothingEnabled = false;
  g.drawImage(sheet.canvas, col * sheet.w, row * sheet.h, sheet.w, sheet.h, 0, 0, sheet.w, sheet.h);
  cellCache.set(key, cell);
  return cell;
}

// Draws one animation cell with its bottom-centre on the given screen point.
export function drawCell(ctx, id, state, frame, sx, sy, flip = false, face = null, actor = null) {
  if (drawPainted(ctx, id, state, frame, sx, sy, flip, face, null, actor)) return;
  const sheet = getSheet(id);
  const col = ((frame % FRAMES) + FRAMES) % FRAMES;
  const row = stateIndex(state);
  const w = sheet.w, h = sheet.h;
  if (flip) {
    ctx.save();
    ctx.translate(Math.round(sx), Math.round(sy));
    ctx.scale(-1, 1);
    ctx.drawImage(sheet.canvas, col * w, row * h, w, h, -Math.round(w / 2), -h, w, h);
    ctx.restore();
  } else {
    ctx.drawImage(sheet.canvas, col * w, row * h, w, h, Math.round(sx - w / 2), Math.round(sy - h), w, h);
  }
}

// ── silhouette shadow ──────────────────────────────────────────────────────
//
// diablo-js derives a primitive shadow from the extracted monster tiles with
// its own `shadowmaker` tool. We do the same thing at bake time: read the
// alpha of the character's own feet and turn that footprint into the shadow.
// A flat ellipse under every character reads as a sticker; a footprint taken
// from the sprite reads as contact.

const SHADOW_ROWS = 6;

export function getShadow(id) {
  const hit = shadowCache.get(id);
  if (hit) return hit;

  const sheet = getSheet(id);
  const { w, h } = sheet;
  const cell = getCell(id, 'idle', 0);
  let data = null;
  try {
    data = cell.getContext('2d').getImageData(0, 0, w, h).data;
  } catch {
    data = null;
  }

  const shadow = makeCanvas(w, SHADOW_ROWS);
  const g = shadow.getContext('2d');

  if (data) {
    // Find the lowest row that has any ink, then read the footprint from the
    // few rows above it.
    let bottom = -1;
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        if (data[(y * w + x) * 4 + 3] > 40) { bottom = y; break; }
      }
      if (bottom >= 0) break;
    }
    if (bottom < 0) {
      shadowCache.set(id, shadow);
      return shadow;
    }
    const top = Math.max(0, bottom - SHADOW_ROWS + 1);
    for (let x = 0; x < w; x++) {
      let ink = 0;
      for (let y = top; y <= bottom; y++) {
        if (data[(y * w + x) * 4 + 3] > 40) { ink = 1; break; }
      }
      if (!ink) continue;
      // Taper the ends so the shadow is a soft blob, not a rectangle.
      const edge = Math.min(x, w - 1 - x);
      const taper = edge >= 2 ? 1 : 0.5;
      g.fillStyle = `rgba(0,0,0,${0.42 * taper})`;
      g.fillRect(x, 0, 1, SHADOW_ROWS);
    }
  } else {
    // No pixel access (headless stub): fall back to a plain blob.
    g.fillStyle = 'rgba(0,0,0,0.34)';
    g.beginPath();
    g.ellipse(w / 2, SHADOW_ROWS / 2, w * 0.3, SHADOW_ROWS * 0.5, 0, 0, Math.PI * 2);
    g.fill();
  }

  shadowCache.set(id, shadow);
  return shadow;
}

// Draws the character's own footprint shadow on the floor.
export function drawFootShadow(ctx, id, sx, sy) {
  if (ACTORS[id] && assets.image) {
    ctx.save();ctx.fillStyle='rgba(0,0,0,0.4)';ctx.beginPath();ctx.ellipse(sx,sy,6,2.4,0,0,Math.PI*2);ctx.fill();ctx.restore();return;
  }
  const sh = getShadow(id);
  ctx.drawImage(sh, Math.round(sx - sh.width / 2), Math.round(sy - sh.height / 2 + 1));
}

// ── compatibility ──────────────────────────────────────────────────────────

// Kept so callers that still want a standalone sprite canvas keep working.
export function getSprite(id, state = 'idle', frame = 0) {
  return getCell(id, state, frame);
}

export function hasSprite(id) {
  return !!RECIPES[id];
}

// Lists every character that can be baked, so the loading screen can walk
// them and show honest progress.
export function spriteIds() {
  return Object.keys(RECIPES);
}

export function clearSpriteCache() {
  sheetCache.clear();
  cellCache.clear();
  shadowCache.clear();
}
