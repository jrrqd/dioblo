// DIOBLO — Loka Kadhaton · projectiles.

import { firstWallFraction } from '../collision.js';

// Shared with the forecast drawn on the floor before a volley.
export const PROJECTILE_RADIUS=.32, HERO_CONTACT=.35;

// First contact with a circular hitbox, including shots that start inside.
export function circleContact(x, y, dx, dy, target, radius) {
  const ox = x - target.x, oy = y - target.y;
  const nextX = ox + dx, nextY = oy + dy;
  const bound = radius + 1e-9;
  if (Math.min(ox,nextX) > bound || Math.max(ox,nextX) < -bound ||
      Math.min(oy,nextY) > bound || Math.max(oy,nextY) < -bound) return Infinity;
  const outside = ox*ox + oy*oy - radius*radius;
  if (outside <= 0) return 0;
  const lengthSq = dx*dx + dy*dy;
  const toward = -(ox*dx + oy*dy);
  const discriminant = toward*toward - lengthSq*outside;
  if (!lengthSq || toward <= 0 || discriminant < -lengthSq*1e-9) return Infinity;
  const contact = outside / (toward + Math.sqrt(Math.max(0,discriminant)));
  return contact <= 1+1e-9 ? Math.min(1,contact) : Infinity;
}

export class Projectile {
  constructor(game, o) {
    this.game = game;
    this.castArt = o.castArt || null;
    this.x = o.x; this.y = o.y;
    this._p = { x: 0, y: 0 };
    this.dx = o.dx; this.dy = o.dy;
    this.speed = o.speed || 8;
    this.dmg = o.dmg || 5;
    this.owner = o.owner || 'player';
    this.kind = o.kind || 'physical';
    this.color = o.color || '#f0d070';
    this.form = this.owner==='player' && !o.homing && (this.kind==='physical' || this.kind==='poison')
      ? 'dart' : this.kind==='fire' ? 'ember' : 'spirit';
    this.life = o.life || 2.2;
    this.t = 0;
    this.pierce = !!o.pierce;
    this.homing = !!o.homing;
    this.knockback = o.knockback || 0;
    this.radius = o.radius || PROJECTILE_RADIUS;
    this.hitSet = new Set();
    this.poison=o.poison||0; this.sourceName=o.sourceName;
    this.pierceCount=o.pierceCount||0; this.bounces=o.bounces||0;
    this.dead = false;
    this.trail = [];
  }

  update(dt) {
    if (this.dead || dt <= 0) return;
    let remaining = Math.min(dt, this.life - this.t);
    this.t += remaining;

    if (this.homing && this.owner === 'player') {
      const e = this.game.nearestEnemy(this.x, this.y, 6);
      if (e) {
        const dx = e.x - this.x, dy = e.y - this.y;
        const len = Math.hypot(dx, dy) || 1;
        const turn = 1 - .78 ** (remaining * 60);
        this.dx += (dx / len - this.dx) * turn;
        this.dy += (dy / len - this.dy) * turn;
        const direction = Math.hypot(this.dx, this.dy) || 1;
        this.dx /= direction; this.dy /= direction;
      }
    }

    // A bounce or pierce consumes only the elapsed part of this tick.
    // hitSet guarantees progress even when several foes share a position.
    while (remaining > 0 && !this.dead) {
      const dx = this.dx * this.speed * remaining;
      const dy = this.dy * this.speed * remaining;
      const wall = firstWallFraction(this.game.floor, this.x, this.y, this.x+dx, this.y+dy);
      let first = wall, target = null;
      if (this.owner === 'player') {
        for (const e of this.game.enemies) {
          if (e.dead || this.hitSet.has(e)) continue;
          const hit = circleContact(this.x,this.y,dx,dy,e,this.radius+.45);
          if (hit < first && this.exposed(e,dx,dy,hit)) {
            first = hit;
            target = e;
          }
        }
      } else {
        const p = this.game.player;
        if (p && !p.dead) {
          const hit = circleContact(this.x,this.y,dx,dy,p,this.radius+HERO_CONTACT);
          if (hit < first && this.exposed(p,dx,dy,hit)) {
            first = hit;
            target = p;
          }
        }
      }
      const travel = Math.min(1,first);
      this.x += dx * travel;
      this.y += dy * travel;
      if (!target) {
        if (wall !== Infinity) {
          this.dead = true;
          this.game.fx.sparks(this.game.sx(this.x),this.game.sy(this.y),4,this.color);
        }
        break;
      }
      if (this.owner !== 'player') {
        this.game.enemyHitPlayer(this);
        this.dead = true;
        break;
      }
      this.hitSet.add(target);
      this.game.playerHitEnemy(target,this);
      if (!this.redirectBounce() && !this.pierce) {
        if (this.pierceCount > 0) this.pierceCount--;
        else this.dead = true;
      }
      remaining *= 1 - travel;
    }
    if (this.t >= this.life) this.dead = true;
    this.trail.push({x:this.x,y:this.y});
    if (this.trail.length > 5) this.trail.shift();
  }

  // A wide hit circle on the far side of a corner can overlap open floor.
  // Check the short segment from the contact point to the body's center.
  exposed(target,dx,dy,hit) {
    return firstWallFraction(this.game.floor,this.x+dx*hit,this.y+dy*hit,target.x,target.y) === Infinity;
  }

  redirectBounce() {
    if (!this.bounces) return false;
    let nearest = null, bestSq = 25;
    for (const e of this.game.enemies) {
      if (e.dead || this.hitSet.has(e)) continue;
      const dx = e.x-this.x, dy = e.y-this.y;
      const distanceSq = dx*dx + dy*dy;
      if (distanceSq < bestSq && firstWallFraction(this.game.floor,this.x,this.y,e.x,e.y) === Infinity) {
        bestSq = distanceSq;
        nearest = e;
      }
    }
    if (!nearest) return false;
    const distance = Math.sqrt(bestSq) || 1;
    this.dx = (nearest.x-this.x) / distance;
    this.dy = (nearest.y-this.y) / distance;
    this.bounces--;
    this.homing = false;
    return true;
  }

  draw(ctx, cam) {
    if (this.delay>0) return;
    ctx.save();
    const zoom=cam.zoom, height=9*zoom, point=this._p;
    ctx.strokeStyle=this.color;
    ctx.lineWidth=(this.form==='dart'?1:2)*zoom;
    ctx.lineCap='round';
    ctx.beginPath();
    for(let i=0;i<this.trail.length;i++) {
      const t=this.trail[i];
      cam.project(t.x,t.y,point);
      if(!i)ctx.moveTo(point.x,point.y-height);
      else ctx.lineTo(point.x,point.y-height);
    }
    ctx.globalAlpha=.42;
    ctx.stroke();
    cam.project(this.x,this.y,point);
    ctx.translate(point.x,point.y-height);
    ctx.rotate(Math.atan2((this.dx+this.dy)*.5,this.dx-this.dy));
    ctx.scale(zoom,zoom);
    ctx.globalAlpha=1;
    if(this.form==='dart') {
      // Bamboo shaft, split fletching and a broad leaf-shaped arrowhead.
      ctx.strokeStyle='#523725';ctx.lineWidth=2;
      ctx.beginPath();ctx.moveTo(-7,0);ctx.lineTo(2,0);ctx.stroke();
      ctx.strokeStyle='#e5be7f';ctx.lineWidth=.8;ctx.stroke();
      ctx.fillStyle=this.color;
      ctx.beginPath();ctx.moveTo(4.5,0);ctx.lineTo(.5,-1.8);ctx.lineTo(1.1,0);ctx.lineTo(.5,1.8);ctx.closePath();ctx.fill();
      ctx.beginPath();ctx.moveTo(-4,0);ctx.lineTo(-8,-1.7);ctx.lineTo(-7,0);ctx.lineTo(-8,1.7);ctx.closePath();ctx.fill();
    } else {
      const fire=this.form==='ember';
      ctx.fillStyle=this.color;
      ctx.beginPath();ctx.moveTo(3.5,0);
      ctx.quadraticCurveTo(2,-3.6,-1.8,-2.3);
      ctx.lineTo(fire?-7:-4.8,fire?-1.7:0);ctx.lineTo(-2.4,.3);
      ctx.lineTo(fire?-5:-3.8,2.3);ctx.quadraticCurveTo(1.8,3.9,3.5,0);ctx.fill();
      ctx.fillStyle=fire?'#ffe4a3':'#fbf0ff';
      ctx.beginPath();ctx.moveTo(2.3,0);ctx.lineTo(-.1,-1.25);ctx.lineTo(-2,0);ctx.lineTo(-.1,1.25);ctx.closePath();ctx.fill();
    }
    ctx.restore();
  }
}
