import { drawReward } from '../reward-art.js';
// DIOBLO — Loka Kadhaton · dropped loot, gold and experience shards.

import { RARITY_COLOR, PAL } from '../config.js';
import { itemName } from '../items.js';
import { drawSprite } from '../gfx.js';
import { makeCanvas, px } from '../art.js';

const goldSprites = new Map();
const orbSprites = new Map();

function goldSprite(color) {
  if (goldSprites.has(color)) return goldSprites.get(color);
  const c = makeCanvas(6, 6);
  const g = c.getContext('2d');
  px(g, 1, 2, 4, 3, color);
  px(g, 2, 1, 2, 4, color);
  px(g, 2, 2, 2, 1, PAL.L);
  goldSprites.set(color, c);
  return c;
}

function orbSprite(color) {
  if (orbSprites.has(color)) return orbSprites.get(color);
  const c = makeCanvas(5, 5);
  const g = c.getContext('2d');
  px(g, 1, 1, 3, 3, color);
  px(g, 2, 1, 1, 1, PAL.Y);
  orbSprites.set(color, c);
  return c;
}

export class Pickup {
  constructor(game, o) {
    this.game = game;
    this.x = o.x; this.y = o.y;
    this._p = { x: 0, y: 0 };
    this.fresh=!!o.fresh;
    this.kind = o.kind || 'gold';
    this.value = o.value || 0;
    this.item = o.item || null;
    this.t = 0;
    this.dead = false;
    this.magnet = false;
    this.manualPickup = !!o.manualPickup;
    this.blockedBagSize = null;
    const color = this.kind === 'item' && this.item
      ? (RARITY_COLOR[this.item.rarity] || '#d8d4c8')
      : this.kind === 'xp' ? '#7fe8f2' : this.kind === 'potion' ? '#e04a30' : '#e0b93c';
    this.color = color;
  }

  get label() {
    if (this.kind === 'item' && this.item) return itemName(this.item);
    if (this.kind === 'gold') return this.value + ' Koin';
    if (this.kind === 'xp') return this.value + ' XP';
    return 'Obat';
  }

  update(dt) {
    this.t += dt;
    const p = this.game.player;
    if (!p || p.dead || this.manualPickup || this.dead) return;
    // A full bag is a state change, not a timer. Leave the item on the
    // ground until capacity is available, then resume normal proximity pickup.
    if (this.blockedBagSize !== null) {
      this.magnet = false;
      if (this.game.char.inv.length >= this.blockedBagSize) return;
      this.blockedBagSize = null;
    }
    const dx = p.x - this.x, dy = p.y - this.y;
    const dist = Math.hypot(dx, dy);

    const magnetRange = this.kind === 'item' ? 0.55 : 2.4;
    if (dist < magnetRange) this.magnet = true;
    if (this.magnet) {
      const pull = this.kind === 'item' ? 4.5 : 7.5;
      const step = Math.min(dist, pull * dt);
      if (dist > 0.001) {
        this.x += (dx / dist) * step;
        this.y += (dy / dist) * step;
      }
      if (dist - step < 0.35) {
        this.dead = this.game.collect(this) !== false;
        if (!this.dead) {
          this.magnet = false;
          this.blockedBagSize = this.game.char.inv.length;
        }
      }
    }
  }

  draw(ctx, cam) {
    // Reuses this entity's own projection slot. project() allocates unless
    // it is given somewhere to write, and a fight has dozens of entities
    // drawing every frame.
    const p = cam.project(this.x, this.y, this._p);
    if(drawReward(ctx,this,p,this.game.app.data.settings.reducedMotion))return;
    const steady = this.game.app.data.settings.reducedMotion;
    const bob = steady ? 0 : Math.round(Math.sin(this.t * 4) * 1.5);
    if (this.kind === 'item') {
      ctx.globalAlpha = steady ? 0.35 : 0.35 + Math.sin(this.t * 3) * 0.12;
      ctx.fillStyle = this.color;
      ctx.beginPath();
      ctx.ellipse(p.x, p.y, 7, 3, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 1;
      ctx.fillStyle = this.color;
      ctx.fillRect(Math.round(p.x) - 2, Math.round(p.y) - 6 + bob, 4, 4);
      ctx.fillStyle = PAL.L;
      ctx.fillRect(Math.round(p.x) - 1, Math.round(p.y) - 5 + bob, 2, 1);
    } else if (this.kind === 'gold') {
      drawSprite(ctx, goldSprite(this.color), p.x, p.y - 2 + bob, false);
    } else if (this.kind === 'xp') {
      drawSprite(ctx, orbSprite(this.color), p.x, p.y - 2 + bob, false);
    } else {
      ctx.fillStyle = this.color;
      ctx.fillRect(Math.round(p.x) - 2, Math.round(p.y) - 6 + bob, 4, 5);
      ctx.fillStyle = PAL.L;
      ctx.fillRect(Math.round(p.x) - 1, Math.round(p.y) - 6 + bob, 2, 1);
    }
  }
}
