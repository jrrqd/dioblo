// DIOBLO — Loka Kadhaton · particles, decals, screen shake, floating numbers.
//
// Gore is a pillar of the Diablo look. Blood that lands on the floor stays
// there for the rest of the floor's life, so the dungeon accumulates a record
// of the fight instead of resetting to clean stone.

import { rand, randInt, clamp, W, H, TILE_W, TILE_H } from './config.js';
import { makeCanvas } from './art.js';

// Blood decals are baked into small sprites. Drawing them as two path fills
// each meant up to 640 ellipse fills a frame once a fight had stained the
// floor, and a path fill is far more expensive than a blit.
const decalSprites = new Map();

function decalSprite(r) {
  const key = Math.max(1, Math.round(r));
  const hit = decalSprites.get(key);
  if (hit) return hit;
  const w = Math.max(4, key * 2 + 4);
  const h = Math.max(3, Math.round(key * 0.9) + 3);
  const c = makeCanvas(w, h);
  const g = c.getContext('2d');
  g.imageSmoothingEnabled = false;
  g.fillStyle = '#6b1410';
  g.beginPath();
  g.ellipse(w / 2, h / 2, key, Math.max(1, key * 0.45), 0, 0, Math.PI * 2);
  g.fill();
  g.fillStyle = '#8e1f18';
  g.beginPath();
  g.ellipse(w / 2 - 0.5, h / 2 - 0.5, key * 0.55, Math.max(1, key * 0.25), 0, 0, Math.PI * 2);
  g.fill();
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
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const sp = rand(0.6, 2.6);
      this.parts.push({
        x: sx, y: sy,
        vx: Math.cos(a) * sp + dirX * 1.6,
        vy: Math.sin(a) * sp * 0.5 + dirY * 1.2,
        life: rand(18, 40), t: 0,
        color: Math.random() < 0.35 ? '#e04a30' : (Math.random() < 0.6 ? '#bf3324' : '#8e1f18'),
        size: randInt(1, 2),
        gravity: 0.10,
        kind: 'blood',
      });
    }
  }

  sparks(sx, sy, count = 6, color = '#f0d070') {
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const sp = rand(0.8, 2.4);
      this.parts.push({
        x: sx, y: sy,
        vx: Math.cos(a) * sp, vy: Math.sin(a) * sp * 0.6,
        life: rand(10, 22), t: 0,
        color, size: 1, gravity: -0.02, kind: 'spark',
      });
    }
  }

  dust(sx, sy, count = 4, color = '#6b6152') {
    for (let i = 0; i < count; i++) {
      this.parts.push({
        x: sx + rand(-3, 3), y: sy + rand(-2, 2),
        vx: rand(-0.3, 0.3), vy: rand(-0.4, -0.05),
        life: rand(16, 30), t: 0,
        color, size: 1, gravity: -0.005, kind: 'dust',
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
    this.numbers.push({ x: sx, y: sy, value, color, big, t: 0, life: big ? 52 : 36 });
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
      p.vx *= 0.98;
      this.parts[count++] = p;
    }
    this.parts.length = count;
    count = 0;
    for (const n of this.numbers) {
      n.t++;
      if (n.t >= n.life) continue;
      n.x += scrollX;
      n.y += scrollY - (n.t < 6 ? 1.1 : .35);
      this.numbers[count++] = n;
    }
    this.numbers.length = count;
    if (this.shakeAmt > 0) {
      this.shakeT += 1;
      this.shakeAmt *= 0.86;
      if (this.shakeAmt < 0.05) this.shakeAmt = 0;
    }
    if (this.flashAmt > 0) {
      this.flashAmt *= 0.82;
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
      const sprite = decalSprite(d.r);
      ctx.drawImage(sprite, Math.round(p.x - sprite.width / 2), Math.round(p.y - sprite.height / 2));
    }
  }

  drawParticles(ctx) {
    if (!this.parts.length) return;
    ctx.save();
    for (const p of this.parts) {
      const a = 1 - p.t / p.life;
      ctx.globalAlpha = clamp(a, 0, 1);
      ctx.fillStyle = p.color;
      if (p.kind === 'spark') {
        ctx.beginPath();
        ctx.moveTo(p.x - p.vx * 1.5, p.y - p.vy * 1.5);
        ctx.lineTo(p.x, p.y);
        ctx.strokeStyle = p.color;
        ctx.lineWidth = .8;
        ctx.stroke();
      } else ctx.fillRect(p.x, p.y, p.size, p.size);
    }
    ctx.restore();
  }

  drawNumbers(ctx, drawText) {
    for (const n of this.numbers) {
      const a = n.t > n.life - 10 ? (n.life - n.t) / 10 : 1;
      ctx.globalAlpha = clamp(a, 0, 1);
      drawText(ctx, n.value, n.x, n.y, n.color, { size: n.big ? 14 : 10, align: 'center', weight: 'bold' });
      ctx.globalAlpha = 1;
    }
  }
}
