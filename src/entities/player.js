import {kumAim} from '../kum-art.js';
import {castMastery,dashMastery} from '../skill-tree-combat.js';
import {showMastery,showStep} from '../skill-tree-vfx.js';
import { advanceHeroPose, advanceHeroCast, beginHeroCast, releaseHeroCast } from '../hero-motion.js';
import { startBeat, updateSilat, guardHit, resetSilat, visibleSilatTarget } from '../pesilat.js';
import { upgradeValue } from '../run-upgrades.js';
import {
  blessingAttackSpeed, blessingDashCdMult, blessingTakenMult, onBlessingDash,
  onBlessingPerfectDodge, onBlessingHurt, onBlessingSkillCast,
} from '../blessings-engine.js';
import { onLegendarySkillCast } from '../legendaries.js';
import { COMBAT_FEEL, weaponRhythm } from '../combat-feel.js';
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
    this.radius = .30;
    this._p = { x: 0, y: 0 };
    this.x = 0;
    this.y = 0;
    this.vx = 0;
    this.vy = 0;
    this.faceX = 1;
    this.faceY = 0;
    this.anim = 'idle';
    this.frame = 0;
    this.heroCast = null;
    this.stride=0;
    this.animT = 0;

    this.attackCd = 0;
    this.attackBuffer = 0;
    this.bufferedAim = null;
    this.dashBuffer = 0;
    this.skillBuffer = -1;
    this.skillBufferT = 0;
    this.perfectWindow = 0;
    this.combo = 0;
    this.comboT = 0;
    this.iframes = 0;
    this.dashCd = 0;
    this.dashT = 0;
    this.hurtT = 0;
    this.dead = false;

    this.skillCds = {};
    this.skillDurations = {};
    this.effects = [];
    this.regenT = 0;

    this.isPesilat=char.cls==='pesilat';
    if(this.isPesilat)resetSilat(this);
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
    if(input.manualAim)return input.manualAim;
    const now = performance.now();
    if (!input.gamepadActive && input.mouse.inside && now - this.game.lastMouseMove < 1500) {
      const giant=kumAim(this.game,input.mouse.x,input.mouse.y);
      const wp = giant ? {tx:giant.x,ty:giant.y} : this.game.cam.unproject(input.mouse.x, input.mouse.y);
      const dx = wp.tx - this.x, dy = wp.ty - this.y;
      const len = Math.hypot(dx, dy);
      if (len > 0.3) return { x: dx / len, y: dy / len };
    }
    const e = this.isPesilat ? visibleSilatTarget(this,4.5) : this.game.nearestEnemy(this.x, this.y, 4.5);
    if (e) {
      const dx = e.x - this.x, dy = e.y - this.y;
      const len = Math.hypot(dx, dy) || 1;
      return { x: dx / len, y: dy / len };
    }
    return { x: this.faceX, y: this.faceY };
  }

  update(input, dt) {
    if (this.dead) { this.anim = 'dead'; return; }

    if(this.heroCast)advanceHeroCast(this,dt);
    this.attackCd = Math.max(0, this.attackCd - dt);
    // A tap just before recovery still counts. Holding retains the usual repeat cadence.
    if (input.pressed('attack')) {
      this.attackBuffer = COMBAT_FEEL.attackBufferSec;
      // Keep a quick flick through recovery. A live drag can still steer
      // the next shot or cancel it before the windup starts.
      this.bufferedAim = input.aimStick?.trigger || (input.manualAim ? {vector:input.manualAim} : null);
    } else {
      this.attackBuffer = this.bufferedAim?.cancelled ? 0 : Math.max(0, this.attackBuffer - dt);
      if (!this.attackBuffer) this.bufferedAim = null;
    }
    this.dashBuffer = input.pressed('dash') ? COMBAT_FEEL.dashBufferSec : Math.max(0, this.dashBuffer - dt);
    this.skillBufferT = Math.max(0, this.skillBufferT - dt);
    if (!this.skillBufferT) this.skillBuffer = -1;
    this.perfectWindow = Math.max(0, this.perfectWindow - dt);
    this.comboT = Math.max(0, this.comboT - dt);
    if (this.comboT === 0) this.combo = 0;
    this.iframes = Math.max(0, this.iframes - dt * 60);
    this.dashCd = Math.max(0, this.dashCd - dt * 60);
    this.hurtT = Math.max(0, this.hurtT - dt * 60);
    this.dashT = Math.max(0, this.dashT - dt * 60);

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

    if(this.isPesilat)updateSilat(this,dt);
    const mv = input.moveVector();
    this.char.tutorial ||= {};
    if (mv.x || mv.y) this.char.tutorial.move = true;
    let wx = 0, wy = 0;
    if (mv.x || mv.y) {
      const k = mv.x, m = mv.y;
      wx = (k + m) / 2;
      wy = (m - k) / 2;
      const len = Math.hypot(wx, wy) || 1;
      wx /= len; wy /= len;
      if (!this.pendingAttack && !this.dashT) {
        this.faceX = wx; this.faceY = wy;
      }
    }

    if (this.dashBuffer > 0 && this.dashCd === 0) {
      this.dashBuffer = 0;
      this.perfectWindow = this.iframes === 0 ? COMBAT_FEEL.perfectDodgeWindowSec : 0;
      this.game.audio.play('dash');
      this.game.audio.hero?.(this.char,'dash');
      if (wx || wy) {
        this.faceX = wx; this.faceY = wy;
      }
      this.char.tutorial.dash = true;
      this.dashCd = MOVE.dashCooldown * blessingDashCdMult(this.game);
      if(this.game.trial && this.char.runUpgrades.includes('storm'))this.game.stormUntil=this.game.floorT+2;
      onBlessingDash(this.game, this);
      this.dashT = MOVE.dashFrames;
      this.game.combatVfx?.emit('wake',this.x,this.y,{angle:Math.atan2(this.faceY,this.faceX),radius:this.stats.moveSpeed * MOVE.dashSpeed * MOVE.dashFrames / 60,color:'#8bddd6',life:.36});
      const step=dashMastery(this.char,this.skillCds);
      if(step)showStep(this.game,this,this.char.cls,step);
      this.dashX = this.faceX;
      this.dashY = this.faceY;
      this.iframes = Math.max(this.iframes, MOVE.dashFrames * 0.6);
      this.game.fx.dust(this.game.sx(this.x), this.game.sy(this.y), 6);
    }

    let speed = this.stats.moveSpeed * MOVE.speed * (mv.strength ?? 1);
    if (this.dashT > 0) {
      wx = this.dashX;
      wy = this.dashY;
      speed = this.stats.moveSpeed * MOVE.dashSpeed;
    }
    const oldX=this.x,oldY=this.y;
    this.game.moveEntity(this, wx * speed * dt, wy * speed * dt);
    const distance=Math.hypot(this.x-oldX,this.y-oldY);
    if(!this.dashT)this.stride=(this.stride+distance*2.85)%4;

    if ((input.isDown('attack') || this.attackBuffer > 0) && this.attackCd === 0 && !this.pendingAttack) {
      this.attackBuffer = 0;
      this.char.tutorial.attack = true;
      this.attackCd = this.primary.cd / Math.max(0.3, this.stats.atkSpeed * blessingAttackSpeed(this));
      this.anim = 'attack';
      this.animT = 0;
      const aim = input.manualAim || this.bufferedAim?.vector || this.aimDir(input);
      this.bufferedAim = null;
      this.faceX = aim.x; this.faceY = aim.y;
      this.swingFace=aim;
      this.game.audio.hero?.(this.char,'attack');
      if(this.isPesilat)startBeat(this,aim);
      else {
        this.pendingAttack = { aim, t: weaponRhythm(this.char).windup };
        if(this.primary.type==='spell')beginHeroCast(this,'panggil',this.pendingAttack.t,aim);
        this.combo = (this.combo + 1) % (this.primary.combo || 1);
        this.comboT = 0.9;
      }
    }

    if (this.pendingAttack) {
      this.pendingAttack.t -= dt;
      if (this.pendingAttack.t <= 0) {
        this.game.playerAttack(this,this.pendingAttack.aim);
        if(this.primary.type==='spell')releaseHeroCast(this,'panggil');
        this.pendingAttack=null;
      }
    }

    for (let i = 0; i < 5; i++) {
      if (input.pressed('skill' + (i + 1))) {
        const id=CLASSES[this.char.cls].skills[i];
        this.skillBuffer=-1;
        if (!this.useSkill(i) && this.char.skills[id]>0 && this.skillCds[id]>0 &&
            this.skillCds[id]<=COMBAT_FEEL.skillBufferSec && this.mana>=this.skillCost(SKILLS[id])) {
          this.skillBuffer = i;
          this.skillBufferT = COMBAT_FEEL.skillBufferSec;
        }
      }
    }
    if (this.skillBuffer >= 0 && !this.pendingAttack &&
        !(this.skillCds[CLASSES[this.char.cls].skills[this.skillBuffer]]>0)) {
      this.useSkill(this.skillBuffer);
      this.skillBuffer = -1;
      this.skillBufferT = 0;
    }

    const moving = distance>.0001 && this.dashT <= 0;
    if (this.anim === 'attack' || this.anim === 'cast') {
      if (this.animT > COMBAT.attackAnimFrames) this.anim = moving ? 'walk' : 'idle';
    } else {
      this.anim = moving ? 'walk' : 'idle';
    }
    advanceHeroPose(this,dt,this.game.app?.data?.settings?.reducedMotion);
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

    const {cd,cost} = this.skillTerms(def,rank);
    if (this.mana < cost) {
      this.game.audio.play('error');
      this.game.say('Rohmu tidak cukup.', '#e04a30');
      return false;
    }
    (this.char.tutorial ||= {}).skill = true;
    this.mana -= cost;
    this.skillCds[skillId] = cd;
    this.skillDurations[skillId] = cd;
    this.anim='cast'; this.animT=0;
    const manual=this.game.app?.input?.manualAim;
    if(manual){this.faceX=manual.x;this.faceY=manual.y;}
    this.game.useSkill(this, def, rank,manual);
    onBlessingSkillCast(this.game, this, def);
    onLegendarySkillCast(this.game, this, manual);
    if(this.char.mastery){
      const echo=castMastery(this.char,this,this.game.floor,this.game.enemies,
        (e,power,kind)=>this.game.damageEnemy(e,power,{kind,silat:true}),this.game.kumRoom);
      if(echo)showMastery(this.game,echo,true);
    }
    this.game.audio.hero?.(this.char,'cast');
    // Immediate skills have already emitted their effect. Marked Pesilat
    // skills expose their first pending pulse with its real remaining time.
    const release=this.isPesilat && this.silatQueue.find(effect=>effect.move===skillId);
    beginHeroCast(this,skillId,release?.t||0);
    return true;
  }

  skillCost(def) {
    const thrift=this.char.cls==='dukun' ? Math.min(.6,upgradeValue(this.char,'thrift')) : 0;
    return (def.mana || 0)*(1-this.stats.manaCost/100)*(1-thrift);
  }

  skillTerms(def,rank) {
    const cd = def.cd * (1 - this.stats.cdr / 100) * (1 - (rank - 1) * 0.08);
    const cost = this.skillCost(def);
    return {cd,cost};
  }

  hurt(amount, srcX, srcY, sourceName = 'Makhluk Kadhaton') {
    if (this.dead) return false;
    if (this.iframes > 0) {
      if (this.perfectWindow > 0) {
        this.perfectWindow = 0;
        this.game.perfectDodgeT = .62;
        this.char.perfectDodges=(this.char.perfectDodges||0)+1;
        onBlessingPerfectDodge(this.game, this);
        this.game.combatVfx.emit('ring', this.x, this.y, {radius: 1.45, color: '#96faf3', life: .42});
        this.game.audio.play('perfect');
      }
      return false;
    }
    if(this.game.trial && this.game.guardUntil>this.game.floorT && this.char.equipped.offhand?.trialRelic==='garuda'){
      this.game.guardUntil=0;
      this.iframes=12;
      this.mana=Math.min(this.stats.maxMana,this.mana+10);
      this.game.combatVfx.emit('ring',this.x,this.y,{radius:2,color:'#ffcf62',life:.4});
      this.game.audio.play('perfect');
      this.game.say('Garuda  +10', '#ffcf62');
      return false;
    }
    if(this.isPesilat && this.silatGuard>0) {
      guardHit(this);
      return false;
    }
    if(this.game.trial || (this.char.runUpgrades && this.char.runUpgrades.length)){
      amount *= blessingTakenMult(this.game);
    }
    const mitigation = 100 / (100 + this.stats.armor);
    const taken = Math.max(1, Math.round(amount * mitigation * (1 - this.stats.resAll / 100)));
    this.game.lastDamageSource = sourceName;
    this.game.lastHit=taken;
    this.hp -= taken;
    this.iframes = COMBAT.invulnAfterHit;
    this.hurtT = 18;
    this.game.fx.number(this.game.sx(this.x), this.game.sy(this.y) - 20, taken, '#ff6a5a');
    this.game.fx.blood(this.game.sx(this.x), this.game.sy(this.y) - 10, 10);
    this.game.fx.shake(3.2);
    this.game.combatVfx?.emit('impact',this.x,this.y,{radius:.65,color:'#ef8067',life:.3});
    this.game.audio.play('hurt');
    this.game.audio.hero?.(this.char,'hurt');

    if (srcX !== undefined) {
      const dx = this.x - srcX, dy = this.y - srcY;
      const len = Math.hypot(dx, dy) || 1;
      this.game.moveEntity(this, (dx / len) * 0.35, (dy / len) * 0.35);
    }
    if (this.hp <= 0) { this.hp = 0; this.dead = true; }
    else onBlessingHurt(this.game, this, taken);
    return taken;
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
    drawCell(ctx, cls.art, this.dead?'dead':this.hurtT>0?'hurt':this.dashT>0?'dash':this.anim, this.frame, p.x, p.y, flip, {x:this.faceX,y:this.faceY},this);
    ctx.globalAlpha = 1;
  }
}
