// DIOBLO — Loka Kadhaton · projectiles.

import { drawSprite } from '../gfx.js';
import { makeCanvas, px } from '../art.js';
import { PAL } from '../config.js';

const spriteCache = new Map();

function boltSprite(color) {
  if (spriteCache.has(color)) return spriteCache.get(color);
  const c = makeCanvas(6, 6);
  const g = c.getContext('2d');
  px(g, 1, 2, 4, 2, color);
  px(g, 2, 1, 2, 4, color);
  px(g, 2, 2, 2, 2, PAL.Y);
  spriteCache.set(color, c);
  return c;
}

export class Projectile {
  constructor(game, o) {
    this.game = game;
    this.x = o.x; this.y = o.y;
    this._p = { x: 0, y: 0 };
    this.dx = o.dx; this.dy = o.dy;
    this.speed = o.speed || 8;
    this.dmg = o.dmg || 5;
    this.owner = o.owner || 'player';
    this.kind = o.kind || 'physical';
    this.color = o.color || '#f0d070';
    this.life = o.life || 2.2;
    this.t = 0;
    this.pierce = !!o.pierce;
    this.homing = !!o.homing;
    this.knockback = o.knockback || 0;
    this.radius = o.radius || 0.32;
    this.hitSet = new Set();
    this.poison=o.poison||0; this.sourceName=o.sourceName;
    this.pierceCount=o.pierceCount||0; this.bounces=o.bounces||0;
    this.dead = false;
    this.trail = [];
  }

  update(dt) {
    this.t += dt;
    if (this.t >= this.life) { this.dead = true; return; }

    if (this.homing && this.owner === 'player') {
      const e = this.game.nearestEnemy(this.x, this.y, 6);
      if (e) {
        const dx = e.x - this.x, dy = e.y - this.y;
        const len = Math.hypot(dx, dy) || 1;
        this.dx += (dx / len - this.dx) * 0.22;
        this.dy += (dy / len - this.dy) * 0.22;
        const l2 = Math.hypot(this.dx, this.dy) || 1;
        this.dx /= l2; this.dy /= l2;
      }
    }

    this.x += this.dx * this.speed * dt;
    this.y += this.dy * this.speed * dt;

    this.trail.push({ x: this.x, y: this.y });
    if (this.trail.length > 5) this.trail.shift();

    const fx = Math.floor(this.x), fy = Math.floor(this.y);
    if (!this.game.floorSolid(fx, fy)) {
      this.dead = true;
      this.game.fx.sparks(this.game.sx(this.x), this.game.sy(this.y), 4, this.color);
      return;
    }

    if (this.owner === 'player') {
      for (const e of this.game.enemies) {
        if (e.dead || this.hitSet.has(e)) continue;
        const dx = e.x - this.x, dy = e.y - this.y;
        if (dx * dx + dy * dy <= (this.radius + 0.45) * (this.radius + 0.45)) {
          this.hitSet.add(e);
          this.game.playerHitEnemy(e, this);
          if (this.bounces>0) {
            const next=this.game.enemies.filter(n=>!n.dead&&!this.hitSet.has(n)&&Math.hypot(n.x-this.x,n.y-this.y)<5).sort((a,b)=>Math.hypot(a.x-this.x,a.y-this.y)-Math.hypot(b.x-this.x,b.y-this.y))[0];
            if(next){ const len=Math.hypot(next.x-this.x,next.y-this.y)||1;this.dx=(next.x-this.x)/len;this.dy=(next.y-this.y)/len;this.bounces--;this.homing=false;return; }
          }
          if (!this.pierce && this.pierceCount-- <= 0) { this.dead = true; return; }
        }
      }
    } else {
      const p = this.game.player;
      if (p && !p.dead) {
        const dx = p.x - this.x, dy = p.y - this.y;
        if (dx * dx + dy * dy <= (this.radius + 0.35) * (this.radius + 0.35)) {
          this.game.enemyHitPlayer(this);
          this.dead = true;
          return;
        }
      }
    }
  }

  draw(ctx, cam) {
    // Reuses this entity's own projection slot. project() allocates unless
    // it is given somewhere to write, and a fight has dozens of entities
    // drawing every frame.
    const p = cam.project(this.x, this.y, this._p);
    for (let i = 0; i < this.trail.length; i++) {
      const t = this.trail[i];
      const tp = cam.project(t.x, t.y);
      ctx.globalAlpha = (i / this.trail.length) * 0.45;
      ctx.fillStyle = this.color;
      ctx.fillRect(Math.round(tp.x) - 1, Math.round(tp.y) - 3, 2, 2);
    }
    ctx.globalAlpha = 1;
    drawSprite(ctx, boltSprite(this.color), p.x, p.y, false);
  }
}
