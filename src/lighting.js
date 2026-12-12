// DIOBLO — Loka Kadhaton · dynamic lighting.
//
// Diablo 2 style: a half-resolution light map that starts as dim ambient
// colour and has coloured light pools added into it, then multiplied over the
// scene. Torches are warm, cold magic is blue, poison is green.

import { W, H } from './config.js';
import { makeCanvas } from './art.js';

const SCALE = 2;
const COLOR_CACHE = new Map();

function parseColor(color) {
  let cached = COLOR_CACHE.get(color);
  if (cached) return cached;
  let r = 255, g = 210, b = 150, a = 1;
  if (typeof color === 'string') {
    if (color[0] === '#') {
      const hex = color.slice(1);
      if (hex.length === 3) {
        r = parseInt(hex[0] + hex[0], 16);
        g = parseInt(hex[1] + hex[1], 16);
        b = parseInt(hex[2] + hex[2], 16);
      } else if (hex.length >= 6) {
        r = parseInt(hex.slice(0, 2), 16);
        g = parseInt(hex.slice(2, 4), 16);
        b = parseInt(hex.slice(4, 6), 16);
      }
    } else if (color.startsWith('rgb')) {
      const m = color.match(/[\d.]+/g);
      if (m && m.length >= 3) {
        r = Number(m[0]);
        g = Number(m[1]);
        b = Number(m[2]);
        if (m.length >= 4) a = Number(m[3]);
      }
    }
  }
  cached = [r | 0, g | 0, b | 0, Number.isFinite(a) ? a : 1];
  if (COLOR_CACHE.size < 256) COLOR_CACHE.set(color, cached);
  return cached;
}

// Cache the two falloff profiles. Quantise only the colour of the stamp,
// leaving its position, radius and intensity free to change every frame.
const stamps = new Map();
function lightStamp(red,green,blue,bloom) {
  const r=red|7,g=green|7,b=blue|7;
  const key=(bloom?1<<24:0)|(r<<16)|(g<<8)|b;
  let stamp=stamps.get(key);
  if(stamp)return stamp;
  stamp=makeCanvas(96,96);
  const ctx=stamp.getContext('2d');
  const gradient=ctx.createRadialGradient(48,48,0,48,48,48);
  const stops=bloom?[[0,1],[.5,.32],[1,0]]:[[0,1],[.28,.88],[.62,.42],[.86,.11],[1,0]];
  for(const [position,alpha] of stops)gradient.addColorStop(position,`rgba(${r},${g},${b},${alpha})`);
  ctx.fillStyle=gradient;
  ctx.fillRect(0,0,96,96);
  if(stamps.size>=64)stamps.delete(stamps.keys().next().value);
  stamps.set(key,stamp);
  return stamp;
}

export class Lighting {
  constructor() {
    this.canvas = makeCanvas(Math.ceil(W / SCALE), Math.ceil(H / SCALE));
    this.ctx = this.canvas.getContext('2d');
    this.ctx.imageSmoothingEnabled = true;
    this._blooms = [];
  }

  // Resets the map to the biome's ambient light.
  begin(ambient = '#2a2620') {
    const g = this.ctx;
    this._blooms.length = 0;
    g.globalCompositeOperation = 'source-over';
    g.globalAlpha = 1;
    g.fillStyle = ambient;
    g.fillRect(0, 0, this.canvas.width, this.canvas.height);
    g.globalCompositeOperation = 'lighter';
  }

  // Adds a coloured light pool. `intensity` scales the peak brightness.
  add(sx, sy, radius, color, intensity = 1) {
    if (radius <= 0 || intensity <= 0) return;
    const g = this.ctx;
    const x = sx / SCALE, y = sy / SCALE, r = radius / SCALE;
    const [cr, cg, cb, ca] = parseColor(color);
    const peak = Math.min(1, ca);
    if(x+r<0 || y+r<0 || x-r>this.canvas.width || y-r>this.canvas.height)return;
    g.globalAlpha = Math.min(1,intensity*peak);
    g.drawImage(lightStamp(cr,cg,cb,false),x-r,y-r,r*2,r*2);
    g.globalAlpha = 1;
    if (intensity * peak >= 0.42 && radius >= 48 && this._blooms.length < 10) {
      this._blooms.push({ sx, sy, r: radius * 0.56, cr, cg, cb, a: Math.min(0.11, intensity * peak * 0.1) });
    }
  }

  // Multiplies the light map over the scene, then adds subtle warm/elemental bloom.
  apply(ctx) {
    ctx.save();
    ctx.globalCompositeOperation = 'multiply';
    ctx.imageSmoothingEnabled = true;
    ctx.drawImage(this.canvas, 0, 0, W, H);
    if (this._blooms.length) {
      ctx.globalCompositeOperation = 'lighter';
      for (let i = 0; i < this._blooms.length; i++) {
        const b = this._blooms[i];
        ctx.globalAlpha=b.a;
        ctx.drawImage(lightStamp(b.cr,b.cg,b.cb,true),b.sx-b.r,b.sy-b.r,b.r*2,b.r*2);
      }
    }
    ctx.restore();
  }
}

// Torch light colour, with an organic multi-harmonic flicker and warm shift.
export function torchColor(phase, warm = true) {
  const wave = Math.sin(phase) * 0.075 + Math.sin(phase * 2.67 + 1.1) * 0.048 + Math.sin(phase * 5.31) * 0.022;
  const f = Math.min(1.04, Math.max(0.72, 0.88 + wave));
  const heat = Math.max(0, wave * 1.4);
  const r = Math.min(255, Math.round(255 * f));
  const g = Math.min(255, Math.round((warm ? 162 + heat * 32 : 122 + heat * 20) * f));
  const b = Math.min(255, Math.round((warm ? 74 + heat * 24 : 196 + heat * 18) * f));
  return `rgba(${r},${g},${b},`;
}
