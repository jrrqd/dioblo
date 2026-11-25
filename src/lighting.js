// DIOBLO — Loka Kadhaton · dynamic lighting.
//
// Diablo 2 style: a half-resolution light map that starts as dim ambient
// colour and has coloured light pools added into it, then multiplied over the
// scene. Torches are warm, cold magic is blue, poison is green.

import { W, H } from './config.js';
import { makeCanvas } from './art.js';

const SCALE = 2;

export class Lighting {
  constructor() {
    this.canvas = makeCanvas(Math.ceil(W / SCALE), Math.ceil(H / SCALE));
    this.ctx = this.canvas.getContext('2d');
    this.ctx.imageSmoothingEnabled = true;
  }

  // Resets the map to the biome's ambient light.
  begin(ambient = '#2a2620') {
    const g = this.ctx;
    g.globalCompositeOperation = 'source-over';
    g.globalAlpha = 1;
    g.fillStyle = ambient;
    g.fillRect(0, 0, this.canvas.width, this.canvas.height);
    g.globalCompositeOperation = 'lighter';
  }

  // Adds a coloured light pool. `intensity` scales the peak brightness.
  add(sx, sy, radius, color, intensity = 1) {
    if (radius <= 0) return;
    const g = this.ctx;
    const x = sx / SCALE, y = sy / SCALE, r = radius / SCALE;
    const grad = g.createRadialGradient(x, y, 0, x, y, r);
    grad.addColorStop(0, color);
    grad.addColorStop(0.55, color);
    grad.addColorStop(1, 'rgba(0,0,0,0)');
    g.globalAlpha = intensity;
    g.fillStyle = grad;
    g.beginPath();
    g.arc(x, y, r, 0, Math.PI * 2);
    g.fill();
    g.globalAlpha = 1;
  }

  // Multiplies the light map over the scene.
  apply(ctx) {
    ctx.save();
    ctx.globalCompositeOperation = 'multiply';
    ctx.imageSmoothingEnabled = true;
    ctx.drawImage(this.canvas, 0, 0, W, H);
    ctx.restore();
  }
}

// Torch light colour, with a slow flicker driven by a phase.
export function torchColor(phase, warm = true) {
  const f = 0.86 + Math.sin(phase) * 0.08 + Math.sin(phase * 2.7) * 0.05;
  const r = Math.round(255 * f);
  const g = Math.round((warm ? 165 : 120) * f);
  const b = Math.round((warm ? 78 : 190) * f);
  return `rgba(${r},${g},${b},`;
}
