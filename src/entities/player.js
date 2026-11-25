import { upgradeValue } from '../run-upgrades.js';
// DIOBLO — Loka Kadhaton · the player.

import { MOVE, COMBAT, clamp, rand, randInt } from '../config.js';
import { CLASSES } from '../classes.js';
import { SKILLS } from '../skills.js';
import { charStats, applyPassives } from '../items.js';
import { drawCell, drawFootShadow, FACES, ANIM_TICKS, FRAMES } from '../art.js';

export class Player {
  constructor(game, char) {
    this.game = game;
    this.char = char;
    this._p = { x: 0, y: 0 };
    this.x = 0;
    this.y = 0;
    this.vx = 0;
    this.vy = 0;
    this.faceX = 1;
    this.faceY = 0;
    this.anim = 'idle';
    this.frame = 0;
    this.animT = 0;

    this.attackCd = 0;
    this.combo = 0;
    this.comboT = 0;
    this.iframes = 0;
    this.dashCd = 0;
    this.dashT = 0;
    this.hurtT = 0;
    this.dead = false;

    this.skillCds = {};
    this.effects = [];
    this.regenT = 0;

    this.refreshStats(true);
  }

  refreshStats(full = false) {
    const s = charStats(this.char);
    applyPassives(this.char.cls, s, this.char);
    this.stats = s;
    const cls = CLASSES[this.char.cls];
    this.primary = cls.primary;
    this.reach = cls.base.reach;
    if (full) {
      this.hp = s.maxHp;
      this.mana = s.maxMana;
    } else {
      this.hp = Math.min(this.hp, s.maxHp);
      this.mana = Math.min(this.mana, s.maxMana);
    }
  }

  get alive() { return !this.dead; }

  // Where the player is aiming: the mouse if it moved recently, otherwise the
  // nearest enemy. The fallback is what makes the game playable on a keyboard
  // alone.
  aimDir(input) {
    const now = performance.now();
    if (input.mouse.inside && now - (this.game.lastMouseMove || 0) < 1500) {
      const wp = this.game.cam.unproject(input.mouse.x, input.mouse.y);
      const dx = wp.tx - this.x, dy = wp.ty - this.y;
      const len = Math.hypot(dx, dy);
      if (len > 0.3) return { x: dx / len, y: dy / len };
    }
    const e = this.game.nearestEnemy(this.x, this.y, 4.5);
    if (e) {
      const dx = e.x - this.x, dy = e.y - this.y;
      const len = Math.hypot(dx, dy) || 1;
      return { x: dx / len, y: dy / len };
    }
    return { x: this.faceX, y: this.faceY };
  }

  update(input, dt) {
    if (this.dead) { this.anim = 'dead'; return; }

    this.attackCd = Math.max(0, this.attackCd - dt);
    this.comboT = Math.max(0, this.comboT - dt);
    if (this.comboT === 0) this.combo = 0;
    this.iframes = Math.max(0, this.iframes - dt * 60);
    this.dashCd = Math.max(0, this.dashCd - dt * 60);
    this.hurtT = Math.max(0, this.hurtT - dt * 60);
    if (this.dashT > 0) this.dashT -= dt * 60;

    for (const k in this.skillCds) this.skillCds[k] = Math.max(0, this.skillCds[k] - dt);
    for (let i = this.effects.length - 1; i >= 0; i--) {
      this.effects[i].t -= dt;
      if (this.effects[i].t <= 0) this.effects.splice(i, 1);
    }

    this.regenT += dt;
    if (this.regenT > 1) {
      this.regenT -= 1;
      this.mana = Math.min(this.stats.maxMana, this.mana + Math.max(0.6, this.stats.maxMana * 0.012));
    }

    const mv = input.moveVector();
    this.char.tutorial ||= {};
    if (mv.x || mv.y) this.char.tutorial.move = true;
    const speed = this.stats.moveSpeed * MOVE.speed * (this.dashT > 0 ? 2.6 : 1);
    let wx = 0, wy = 0;
    if (mv.x || mv.y) {
      const k = mv.x, m = mv.y;
      wx = (k + m) / 2;
      wy = (m - k) / 2;
      const len = Math.hypot(wx, wy) || 1;
      wx /= len; wy /= len;
      this.faceX = wx; this.faceY = wy;
    }

    this.game.moveEntity(this, wx * speed * dt, wy * speed * dt);

    if (input.pressed('dash') && this.dashCd === 0) {
      this.char.tutorial.dash = true;
      this.dashCd = MOVE.dashCooldown;
      this.dashT = MOVE.dashFrames;
      this.iframes = Math.max(this.iframes, MOVE.dashFrames * 0.6);
      this.game.fx.dust(this.game.sx(this.x), this.game.sy(this.y), 6);
    }

    if ((input.isDown('attack') || input.pressed('attack')) && this.attackCd === 0) {
      this.char.tutorial.attack = true;
      this.attackCd = this.primary.cd / Math.max(0.3, this.stats.atkSpeed);
      this.anim = 'attack';
      this.animT = 0;
      const aim = this.aimDir(input);
      this.faceX = aim.x; this.faceY = aim.y;
      this.pendingAttack = { aim, t: 0.10 };
      this.combo = (this.combo + 1) % (this.primary.combo || 1);
      this.comboT = 0.9;
    }

    if (this.pendingAttack) {
      this.pendingAttack.t -= dt;
      if (this.pendingAttack.t <= 0) { this.game.playerAttack(this, this.pendingAttack.aim); this.pendingAttack = null; }
    }

    for (let i = 0; i < 5; i++) {
      if (input.pressed('skill' + (i + 1))) this.useSkill(i);
    }

    const moving = (wx || wy) && this.dashT <= 0;
    if (this.anim === 'attack' || this.anim === 'cast') {
      if (this.animT > COMBAT.attackAnimFrames) this.anim = moving ? 'walk' : 'idle';
    } else {
      this.anim = moving ? 'walk' : 'idle';
    }
    this.animT += dt * 60;
    // Each state has its own pace: a strike snaps, a walk rolls, an idle
    // breathes. One global frame rate made every action feel the same.
    const ticks = ANIM_TICKS[this.anim] || 10;
    this.frame = Math.floor(this.animT / ticks) % FRAMES;
  }

  // Casts a skill. Returns true when it actually fired.
  //
  // A click on a HUD slot and a hotkey both come through here, so a mouse
  // player and a keyboard player get the same skill. The refusals are spoken
  // out loud, because a slot that does nothing when clicked reads as a broken
  // button rather than as a skill the character has not learned yet.
  useSkill(index) {
    const cls = CLASSES[this.char.cls];
    const skillId = cls.skills[index];
    if (!skillId) return false;
    const rank = this.char.skills[skillId] || 0;
    const def = SKILLS[skillId];
    if (!def) return false;
    if (rank <= 0) {
      this.game.audio.play('error');
      this.game.say('Belum dipelajari: ' + (def.name || skillId), '#e0b93c');
      return false;
    }
    if (this.skillCds[skillId] > 0) return false;

    const cd = def.cd * (1 - this.stats.cdr / 100) * (1 - (rank - 1) * 0.08);
    const cost = (def.mana || 0) * (1 - this.stats.manaCost / 100) * Math.max(0.4, 1-upgradeValue(this.char,'thrift'));
    if (this.mana < cost) {
      this.game.audio.play('error');
      this.game.say('Rohmu tidak cukup.', '#e04a30');
      return false;
    }
    (this.char.tutorial ||= {}).skill = true;
    this.mana -= cost;
    this.skillCds[skillId] = cd;
    this.anim='cast'; this.animT=0;
    this.game.useSkill(this, def, rank);
    return true;
  }

  hurt(amount, srcX, srcY, sourceName = 'Makhluk Kadhaton') {
    if (this.dead || this.iframes > 0) return false;
    const mitigation = 100 / (100 + this.stats.armor);
    const taken = Math.max(1, Math.round(amount * mitigation * (1 - this.stats.resAll / 100)));
    this.game.lastDamageSource = sourceName;
    this.hp -= taken;
    this.iframes = COMBAT.invulnAfterHit;
    this.hurtT = 18;
    this.game.fx.number(this.game.sx(this.x), this.game.sy(this.y) - 20, taken, '#ff6a5a');
    this.game.fx.blood(this.game.sx(this.x), this.game.sy(this.y) - 10, 10);
    this.game.fx.shake(3.2);
    this.game.combatVfx?.emit('impact',this.x,this.y,{radius:.65,color:'#ef8067',life:.3});
    this.game.audio.play('hurt');

    if (srcX !== undefined) {
      const dx = this.x - srcX, dy = this.y - srcY;
      const len = Math.hypot(dx, dy) || 1;
      this.game.moveEntity(this, (dx / len) * 0.35, (dy / len) * 0.35);
    }
    if (this.hp <= 0) { this.hp = 0; this.dead = true; }
    return true;
  }

  heal(n) { this.hp = Math.min(this.stats.maxHp, this.hp + n); }

  draw(ctx, cam) {
    // Reuses this entity's own projection slot. project() allocates unless
    // it is given somewhere to write, and a fight has dozens of entities
    // drawing every frame.
    const p = cam.project(this.x, this.y, this._p);
    const cls = CLASSES[this.char.cls];

    // The shadow comes from the character's own footprint, not from a flat
    // ellipse, so it changes with the pose.
    drawFootShadow(ctx, cls.art, p.x, p.y);

    if (this.iframes > 0 && Math.floor(this.iframes / 4) % 2 === 0) ctx.globalAlpha = 0.45;

    const artFaces = FACES[cls.art] || 'right';
    const wantLeft = this.faceX < -0.05;
    const flip = artFaces === 'right' ? wantLeft : !wantLeft;
    drawCell(ctx, cls.art, this.dead?'dead':this.hurtT>0?'hurt':this.dashT>0?'dash':this.anim, this.frame, p.x, p.y, flip, {x:this.faceX,y:this.faceY});
    ctx.globalAlpha = 1;
  }
}
