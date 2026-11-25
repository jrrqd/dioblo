// DIOBLO — Loka Kadhaton · enemies.
//
// One class handles every creature; behaviour comes from the AI profile in
// data/monsters.js. Champions are the same creature with modifiers layered
// on top, which is how Diablo 1 made its uniques memorable.

import { clamp, rand, randInt } from '../config.js';
import { MONSTERS, CHAMPION_MODS, CHAMPION_TITLES, CHAMPION_POOL } from '../data/monsters.js';
import { stepToward, steerToward } from '../pathing.js';
import { hasLineOfSight } from '../dungeon.js';
import { drawCell, drawFootShadow, FACES, ANIM_TICKS, FRAMES } from '../art.js';


const AGGRO = 7.5;

export class Enemy {
  constructor(game, spawn) {
    this.game = game;
    this.type = spawn.type;
    this._p = { x: 0, y: 0 };
    this.def = MONSTERS[spawn.type];
    this.x = spawn.x + 0.5;
    this.y = spawn.y + 0.5;
    this.isLord = !!spawn.lord;
    this.isChampion = !!spawn.champion;
    this.mods = {};
    this.title = '';

    const depth = game.depth;
    const tierScale = 1 + (depth - 1) * 0.16;

    this.maxHp = Math.round(this.def.hp * tierScale);
    this.hp = this.maxHp;
    this.dmgMin = Math.round(this.def.dmg[0] * tierScale);
    this.dmgMax = Math.round(this.def.dmg[1] * tierScale);
    this.armor = this.def.armor;
    this.speed = this.def.speed;
    this.xpValue = Math.round(this.def.xp * (1 + (depth - 1) * 0.22));

    if (this.isChampion) {
      const pool = CHAMPION_POOL[this.def.tier] || ['cepat'];
      const modId = pool[randInt(0, pool.length - 1)];
      this.mods = CHAMPION_MODS[modId] || {};
      this.title = CHAMPION_TITLES[randInt(0, CHAMPION_TITLES.length - 1)];
      if (this.mods.hp) { this.maxHp = Math.round(this.maxHp * this.mods.hp); this.hp = this.maxHp; }
      if (this.mods.armor) this.armor = Math.round(this.armor * this.mods.armor);
      if (this.mods.speed) this.speed *= this.mods.speed;
    }

    this.state = 'idle';
    this.cd = rand(0, 0.8);
    this.wind = 0;
    this.anim = 'idle';
    this.frame = 0;
    this.animT = rand(0, 10);
    this.faceX = 0;
    this.faceY = 1;
    this.hurtT = 0;
    this.dead = false;
    this.deadT = 0;
    this.slowT = 0;
    this.slowAmt = 0;
    this.rootT = 0;
    this.path = null;
    this.pathIdx = 0;
    this.repathT = 0;
    this.doomed = false;
  }

  get isBoss() { return !!this.def.boss; }

  effectiveDmg(raw, kind) {
    const mitig = 100 / (100 + this.armor);
    let d = raw * mitig;
    if (kind === 'poison') d *= (1 - (this.def.resist?.poison || 0));
    if (kind === 'fire') d *= (1 - (this.def.resist?.fire || 0));
    if (kind === 'shock') d *= (1 - (this.def.resist?.shock || 0));
    if (this.mods.magicRes && kind && kind !== 'physical') d *= (1 - this.mods.magicRes);
    return Math.max(1, Math.round(d));
  }

  damage(amount, opts = {}) {
    if (this.dead) return 0;
    const dealt = this.effectiveDmg(amount, opts.kind);
    this.hp -= dealt;
    this.hurtT = 10;
    if (opts.knockback) {
      const len = Math.hypot(opts.kx || 0, opts.ky || 0) || 1;
      this.game.moveEntity(this, (opts.kx / len) * opts.knockback, (opts.ky / len) * opts.knockback);
    }
    if (this.hp <= 0) { this.hp = 0; this.die(); }
    return dealt;
  }

  die() {
    this.dead = true;
    this.deadT = 0;
    this.game.onEnemyDeath(this);
  }

  update(dt) {
    if (this.dead) { this.deadT += dt * 60; return; }
    this.hurtT = Math.max(0, this.hurtT - dt * 60);
    this.slowT = Math.max(0, this.slowT - dt);
    this.rootT = Math.max(0, this.rootT - dt);
    this.repathT -= dt;

    const p = this.game.player;
    if (!p || p.dead) { this.anim = 'idle'; return; }

    const dx = p.x - this.x, dy = p.y - this.y;
    const dist = Math.hypot(dx, dy);
    const los = hasLineOfSight(this.game.floor, this.x, this.y, p.x, p.y);

    if (dist > 0.2) { this.faceX = dx / dist; this.faceY = dy / dist; }

    const atk = this.def.attack;
    const speed = this.speed * (this.slowT > 0 ? (1 - this.slowAmt) : 1);

    switch (this.state) {
      case 'idle':
        if (dist < AGGRO && (los || this.def.ai === 'chase')) this.state = 'chase';
        break;

      case 'chase': {
        if (dist > AGGRO * 1.6) { this.state = 'idle'; break; }
        if (dist <= atk.range && (los || atk.type === 'melee')) {
          this.state = 'wind';
          this.wind = atk.windup;
          break;
        }
        const wantsDistance = this.def.ai === 'ranged' || this.def.ai === 'caster';
        if (wantsDistance && dist < atk.range * 0.55 && los) {
          this.game.moveEntity(this, -this.faceX * speed * dt, -this.faceY * speed * dt);
          this.anim = 'walk';
          break;
        }
        this.stepTowardPlayer(dt, speed, los);
        break;
      }

      case 'wind':
        this.wind -= dt;
        if (this.wind <= 0) {
          this.state = 'attack';
          this.anim = 'attack';
          this.animT = 0;
          this.game.enemyAttack(this);
          this.cd = atk.cd;
        }
        break;

      case 'attack':
        if (this.animT > 16) { this.state = 'chase'; this.anim = 'walk'; }
        break;

      default:
        this.state = 'idle';
    }

    if (this.state !== 'wind' && this.state !== 'attack') this.cd -= dt;

    this.animT += dt * 60;
    // Per-state pacing, and the attack plays through once instead of
    // looping.
    if (this.anim === 'attack') {
      this.frame = Math.min(FRAMES - 1, Math.floor(this.animT / (ANIM_TICKS.attack || 3)));
    } else {
      const ticks = ANIM_TICKS[this.anim] || 10;
      this.frame = Math.floor(this.animT / ticks) % FRAMES;
    }
  }

  stepTowardPlayer(dt, speed, los) {
    if (this.rootT > 0) { this.anim = 'idle'; return; }
    const p = this.game.player;
    let dir = null;

    if (los) {
      dir = steerToward(this.x, this.y, p.x, p.y);
    } else {
      if (this.repathT <= 0 || !this.path) {
        this.path = stepToward(this.game.floor, this.x, this.y, p.x, p.y, 700);
        this.pathIdx = 0;
        this.repathT = 0.45;
      }
      if (this.path && this.pathIdx < this.path.length) {
        const step = this.path[this.pathIdx];
        const sx = step.x + 0.5, sy = step.y + 0.5;
        const ddx = sx - this.x, ddy = sy - this.y;
        const len = Math.hypot(ddx, ddy);
        if (len < 0.25) this.pathIdx++;
        else dir = { x: ddx / len, y: ddy / len };
      }
    }

    if (dir) {
      const wobble = this.mods.erratic && Math.random() < 0.08
        ? { x: dir.x + rand(-0.6, 0.6), y: dir.y + rand(-0.6, 0.6) }
        : dir;
      this.game.moveEntity(this, wobble.x * speed * dt, wobble.y * speed * dt);
      this.anim = 'walk';
    } else {
      this.anim = 'idle';
    }
  }

  draw(ctx, cam) {
    // Reuses this entity's own projection slot. project() allocates unless
    // it is given somewhere to write, and a fight has dozens of entities
    // drawing every frame.
    const p = cam.project(this.x, this.y, this._p);
    if (this.dead && this.deadT > 40) return;

    const dying = this.dead ? Math.max(0, 1 - this.deadT / 40) : 1;

    if (!this.dead) drawFootShadow(ctx, this.type, p.x, p.y);

    ctx.globalAlpha = dying;
    if (this.hurtT > 0) ctx.globalAlpha = dying * 0.7;

    const artFaces = FACES[this.type] || 'front';
    const wantLeft = this.faceX < -0.05;
    const flip = artFaces === 'right' ? wantLeft : (artFaces === 'left' ? !wantLeft : false);

    if (this.dead) {
      // The corpse sinks into the floor instead of being squashed: scaling a
      // pixel sprite vertically resamples it into mush.
      const sink = Math.min(6, Math.floor(this.deadT / 7));
      ctx.globalAlpha = dying * 0.8;
      drawCell(ctx, this.type, 'dead', Math.min(7, Math.floor(this.deadT / 5)), p.x, p.y + sink, flip);
    } else {
      drawCell(ctx, this.type, this.state==='wind'?'attack':this.anim, this.state==='wind'?0:this.anim==='attack'?7:this.frame, p.x, p.y, flip, {x:this.faceX,y:this.faceY});
    }
    ctx.globalAlpha = 1;

    if (this.isChampion && !this.dead && this.mods.color) {
      ctx.globalAlpha = 0.28;
      ctx.globalCompositeOperation = 'source-atop';
      ctx.fillStyle = this.mods.color;
      ctx.fillRect(p.x - 14, p.y - 34, 28, 34);
      ctx.globalCompositeOperation = 'source-over';
      ctx.globalAlpha = 1;
    }

    if (!this.dead && (this.isChampion || this.isBoss)) {
      const w = this.isBoss ? 40 : 22;
      const pct = clamp(this.hp / this.maxHp, 0, 1);
      ctx.fillStyle = '#1a1512';
      ctx.fillRect(p.x - w / 2 - 1, p.y - (this.isBoss ? 42 : 30), w + 2, 4);
      ctx.fillStyle = this.isBoss ? '#c8402f' : '#b03a2a';
      ctx.fillRect(p.x - w / 2, p.y - (this.isBoss ? 41 : 29), Math.round(w * pct), 2);
    }
  }
}
