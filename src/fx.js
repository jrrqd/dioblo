// DIOBLO — Loka Kadhaton · particles, decals, screen shake, floating numbers.
//
// Gore is a pillar of the Diablo look. Blood that lands on the floor stays
// there for the rest of the floor's life, so the dungeon accumulates a record
// of the fight instead of resetting to clean stone.

import { rand, randInt, clamp, W, H, TILE_W, TILE_H } from './config.js';
import { makeCanvas } from './art.js';

// Blood decals are baked into small sprites (4 variants per radius). Drawing
// them as path fills each frame would cost hundreds of fills once a fight has
// stained the floor, whereas cached blits stay O(1) per stain.
const decalSprites = new Map();

function decalSprite(r, variant = 0) {
  const v = variant & 3;
  const key = (Math.max(1, Math.round(r)) << 2) | v;
  const hit = decalSprites.get(key);
  if (hit) return hit;
  const rad = Math.max(1, Math.round(r));
  const w = Math.max(6, rad * 2 + 8);
  const h = Math.max(5, Math.round(rad * 0.9) + 6);
  const c = makeCanvas(w, h);
  const g = c.getContext('2d');
  g.imageSmoothingEnabled = false;
  const cx = w / 2, cy = h / 2;
  // Darkened coagulated outer edge
  g.fillStyle = '#470c0a';
  g.beginPath();
  g.ellipse(cx, cy + 0.3, rad * 1.08, Math.max(1, rad * 0.49), 0, 0, Math.PI * 2);
  g.fill();
  // Main pool
  g.fillStyle = '#6f1410';
  g.beginPath();
  g.ellipse(cx, cy, rad, Math.max(1, rad * 0.45), 0, 0, Math.PI * 2);
  g.fill();
  // Rich crimson inner body
  g.fillStyle = '#992118';
  g.beginPath();
  g.ellipse(cx - 0.5, cy - 0.4, rad * 0.58, Math.max(1, rad * 0.26), 0, 0, Math.PI * 2);
  g.fill();
  // Subtle wet catchlight
  if (rad >= 3) {
    g.fillStyle = 'rgba(235, 118, 86, 0.34)';
    g.fillRect(Math.round(cx - rad * 0.3), Math.round(cy - rad * 0.22), Math.max(1, Math.round(rad * 0.28)), 1);
  }
  // Deterministic satellite splatter droplets based on variant
  const drops = 2 + (v % 3);
  for (let i = 0; i < drops; i++) {
    const a = v * 1.57 + i * 2.15 + 0.4;
    const dist = rad * (1.05 + (i % 2) * 0.32);
    const dx = Math.round(cx + Math.cos(a) * dist);
    const dy = Math.round(cy + Math.sin(a) * dist * 0.48);
    g.fillStyle = i === 0 ? '#851b14' : '#58100d';
    g.fillRect(dx, dy, i === 0 && rad >= 4 ? 2 : 1, 1);
  }
  decalSprites.set(key, c);
  return c;
}

export class Fx {
  constructor() {
    this.parts = [];
    this.decals = [];
    this.numbers = [];
    this.shakeAmt = 0;
    this.shakeT = 0;
    this.flashColor = null;
    this.flashAmt = 0;
    this._p = { x: 0, y: 0 };
  }

  reset() {
    this.parts.length = 0;
    this.decals.length = 0;
    this.numbers.length = 0;
    this.shakeAmt = 0;
    this.flashAmt = 0;
  }

  // ── emitters ─────────────────────────────────────────────────────────────

  blood(sx, sy, count = 8, dirX = 0, dirY = 0) {
    const hasDir = Math.hypot(dirX, dirY) > 0.05;
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const fast = i < Math.ceil(count * 0.4);
      const sp = fast ? rand(1.4, 3.4) : rand(0.5, 2.0);
      const cone = hasDir && fast ? 2.1 : 1.35;
      const roll = Math.random();
      this.parts.push({
        x: sx + rand(-1.5, 1.5), y: sy + rand(-1.5, 1.5),
        vx: Math.cos(a) * sp + dirX * cone,
        vy: Math.sin(a) * sp * 0.55 + dirY * (cone * 0.72) - (fast ? rand(0.4, 1.1) : 0.2),
        life: fast ? rand(14, 28) : rand(20, 42), t: 0,
        color: roll < 0.22 ? '#ff6142' : roll < 0.52 ? '#d63a26' : roll < 0.82 ? '#a52218' : '#6e1410',
        size: fast ? 1.5 : randInt(1, 2),
        gravity: fast ? 0.13 : 0.095,
        drag: fast ? 0.965 : 0.982,
        kind: 'blood',
      });
    }
  }

  sparks(sx, sy, count = 6, color = '#f0d070') {
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const fast = i < Math.ceil(count * 0.5);
      const sp = fast ? rand(1.5, 3.3) : rand(0.6, 1.8);
      this.parts.push({
        x: sx + rand(-1, 1), y: sy + rand(-1, 1),
        vx: Math.cos(a) * sp,
        vy: Math.sin(a) * sp * 0.65 - rand(0.15, 0.75),
        life: fast ? rand(9, 18) : rand(14, 26), t: 0,
        color,
        size: fast ? 1.1 : 0.85,
        gravity: fast ? 0.025 : -0.022,
        drag: 0.945,
        kind: 'spark',
      });
    }
  }

  dust(sx, sy, count = 4, color = '#6b6152') {
    for (let i = 0; i < count; i++) {
      this.parts.push({
        x: sx + rand(-4, 4), y: sy + rand(-2.5, 2.5),
        vx: rand(-0.45, 0.45), vy: rand(-0.55, -0.08),
        life: rand(18, 34), t: 0,
        color, size: i % 2 === 0 ? 1.8 : 1.1, gravity: -0.008, drag: 0.96, kind: 'dust',
      });
    }
  }

  // A blood splatter that stays on the floor. Stored in world tile coords so
  // it scrolls with the camera instead of staying pinned to the screen.
  decal(wx, wy, size = 3) {
    if (this.decals.length >= 320) this.decals.shift();
    this.decals.push({ x: wx, y: wy, r: size, seed: randInt(0, 9999) });
  }

  number(sx, sy, value, color = '#e8dfc0', big = false) {
    this.numbers.push({
      x: sx + rand(-3.5, 3.5),
      y: sy,
      vx: rand(-0.22, 0.22),
      value, color, big,
      t: 0, life: big ? 54 : 38,
    });
  }

  shake(amount) {
    this.shakeAmt = Math.max(this.shakeAmt, amount);
  }

  flash(color, amount) {
    this.flashColor = color;
    this.flashAmt = Math.max(this.flashAmt, amount);
  }

  // ── update ───────────────────────────────────────────────────────────────

  update(scrollX = 0, scrollY = 0) {
    // Integrate in screen pixels while keeping the launch point attached
    // to the world as the camera follows a dash.
    let count = 0;
    for (const p of this.parts) {
      p.t++;
      if (p.t >= p.life) continue;
      p.x += p.vx + scrollX;
      p.y += p.vy + scrollY;
      p.vy += p.gravity;
      p.vx *= p.drag || 0.98;
      if (p.kind === 'dust') p.vy *= 0.96;
      this.parts[count++] = p;
    }
    this.parts.length = count;
    count = 0;
    for (const n of this.numbers) {
      n.t++;
      if (n.t >= n.life) continue;
      n.x += scrollX + (n.vx || 0);
      if (n.vx) n.vx *= 0.92;
      const lift = n.t < 5 ? (n.big ? 1.55 : 1.25) : n.t < 14 ? 0.55 : 0.24;
      n.y += scrollY - lift;
      this.numbers[count++] = n;
    }
    this.numbers.length = count;
    if (this.shakeAmt > 0) {
      this.shakeT += 1;
      this.shakeAmt *= 0.85;
      if (this.shakeAmt < 0.05) this.shakeAmt = 0;
    }
    if (this.flashAmt > 0) {
      this.flashAmt *= 0.81;
      if (this.flashAmt < 0.01) this.flashAmt = 0;
    }
  }

  // ── draw ─────────────────────────────────────────────────────────────────

  drawDecals(ctx, cam) {
    for (const d of this.decals) {
      const p = cam.project(d.x, d.y, this._p);
      // Most of the stains are behind the camera by now. A decal the player
      // cannot see costs a blit and a projection for nothing.
      if (p.x < -TILE_W || p.x > W + TILE_W) continue;
      if (p.y < -TILE_H * 2 || p.y > H + TILE_H) continue;
      const sprite = decalSprite(d.r, d.seed);
      ctx.drawImage(sprite, Math.round(p.x - sprite.width / 2), Math.round(p.y - sprite.height / 2));
    }
  }

  drawParticles(ctx) {
    if (!this.parts.length) return;
    ctx.save();
    ctx.lineCap = 'round';
    for (const p of this.parts) {
      const a = clamp(1 - p.t / p.life, 0, 1);
      if (p.kind === 'spark') {
        const tailX = p.x - p.vx * 2.1;
        const tailY = p.y - p.vy * 2.1;
        // Soft colored outer bloom trail
        ctx.globalAlpha = a * 0.34;
        ctx.strokeStyle = p.color;
        ctx.lineWidth = p.size * 2.4;
        ctx.beginPath();
        ctx.moveTo(tailX, tailY);
        ctx.lineTo(p.x, p.y);
        ctx.stroke();
        // Crisp hot core streak
        ctx.globalAlpha = a;
        ctx.strokeStyle = a > 0.65 ? '#fffbe6' : p.color;
        ctx.lineWidth = Math.max(0.65, p.size * 0.85);
        ctx.beginPath();
        ctx.moveTo(p.x - p.vx * 1.25, p.y - p.vy * 1.25);
        ctx.lineTo(p.x, p.y);
        ctx.stroke();
      } else if (p.kind === 'blood') {
        const speedSq = p.vx * p.vx + p.vy * p.vy;
        ctx.globalAlpha = a;
        if (speedSq > 2.2) {
          ctx.strokeStyle = p.color;
          ctx.lineWidth = Math.max(1, p.size * 0.85);
          ctx.beginPath();
          ctx.moveTo(p.x - p.vx * 1.15, p.y - p.vy * 1.15);
          ctx.lineTo(p.x, p.y);
          ctx.stroke();
        } else {
          ctx.fillStyle = p.color;
          ctx.fillRect(p.x, p.y, p.size, p.size);
        }
      } else {
        // Dust puffs soften and slightly expand as they dissipate
        ctx.globalAlpha = a * 0.58;
        ctx.fillStyle = p.color;
        const sz = p.size * (1 + (1 - a) * 0.65);
        ctx.fillRect(p.x - sz * 0.5, p.y - sz * 0.5, sz, sz);
      }
    }
    ctx.restore();
  }

  drawNumbers(ctx, drawText) {
    for (const n of this.numbers) {
      const a = n.t > n.life - 11 ? (n.life - n.t) / 11 : 1;
      ctx.globalAlpha = clamp(a, 0, 1);
      const pop = n.big
        ? (n.t < 5 ? 14 + (5 - n.t) * 0.85 : 14)
        : (n.t < 3 ? 10 + (3 - n.t) * 0.45 : 10);
      const col = n.big && n.t < 3 ? '#fffdf0' : n.color;
      drawText(ctx, n.value, n.x, n.y, col, { size: pop, align: 'center', weight: 'bold' });
      ctx.globalAlpha = 1;
    }
  }
}
