// DIOBLO — Loka Kadhaton · enemies.
//
// One class handles every creature; behaviour comes from the AI profile in
// data/monsters.js. Champions are the same creature with modifiers layered
// on top, which is how Diablo 1 made its uniques memorable.

import { KUM, KUM_DEF, tickKum, kumStrike, reviveKum } from '../kumbookarno.js';
import { clamp, rand, randInt } from '../config.js';
import { MONSTERS, CHAMPION_MODS, CHAMPION_TITLES, CHAMPION_POOL } from '../data/monsters.js';
import { prepareCast, advanceCharge, advancePounce } from '../encounter.js';
import { creatureSpecial, stoneFlight } from '../creature-attacks.js';
import { packFor, reserveAttack } from '../creature-pack.js';
import { clearLane, creatureTarget, heardHero, moveCreature } from '../creature-tactics.js';
import { bossPhase, bossCue, updateBossPhase, repositionBoss } from '../boss-fight.js';
import { RECOVERY_BONUS } from '../boss-moves.js';
import { leap } from '../boss-patterns.js';
import { steerToward } from '../pathing.js';
import { PursuitField } from '../pursuit.js';
import { hasLineOfSight } from '../dungeon.js';
import { drawCell, drawFootShadow, FACES, ANIM_TICKS, FRAMES } from '../art.js';


const AGGRO = 7.5;

export class Enemy {
  constructor(game, spawn) {
    this.game = game;
    this.type = spawn.type;
    this._p = { x: 0, y: 0 };
    this.def = spawn.type===KUM ? KUM_DEF : MONSTERS[spawn.type];
    this.radius = this.isBoss ? .38 : .27;
    this.x = spawn.x + 0.5;
    this.y = spawn.y + 0.5;
    this.isLord = !!spawn.lord;
    this.isChampion = !!spawn.champion;
    this.mods = {};
    this.title = '';

    const depth = game.depth;
    // Lords already have stats authored for their debut floor. Applying the
    // regular mob multiplier a second time made the last one a 16k HP wall.
    const tierScale = this.isBoss ? 1 + Math.max(0,depth-40)*.012 : 1 + (depth - 1) * .16;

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
    this.cd = this.isBoss ? 1.1 : rand(.25, .8);
    this.wind = 0;
    this.anim = 'idle';
    this.frame = 0;
    this.animT = rand(0, 10);
    this.sway = this.animT * .628;
    this.stride = this.animT * .4;
    this.faceX = 0;
    this.faceY = 1;
    this.hurtT = 0;
    this.dead = false;
    this.deadT = 0;
    this.slowT = 0;
    this.slowAmt = 0;
    this.rootT = 0;
    this.staggerT = 0;
    this.burnT = 0;
    this.burnDps = 0;
    this.burnTick = 0;
    this.doomed = false;
    this.cast = null;
    this.castCount = 0;
    this.phase = 1;
    this.recovery = 0;
    this.leapHeight = 0;
    this.orbit = (spawn.x + spawn.y) % 2 ? 1 : -1;
  }

  get isBoss() { return !!this.def.boss; }

  effectiveDmg(raw, kind) {
    const mitig = 100 / (100 + this.armor);
    let d = raw * mitig;
    if (this.isBoss && this.state==='attack' && this.recovery>0) d*=1+RECOVERY_BONUS;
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
    if(this.type===KUM){
      const healed=reviveKum(this),lock=this.game.char.kumLock;
      if(lock){
        lock.hp=this.hp;
        lock.healsUsed=this.healsUsed;
        if(healed)this.game.app.persist();
      }
    }
    if (opts.knockback && this.state !== 'charge' && this.type!==KUM) {
      // Displacing a caster breaks its commitment to the old origin.
      if (this.state === 'wind' && (this.cast || !this.isBoss)) {
        this.state = 'chase';
        this.cast = null;
        this.leapHeight = 0;
        this.cd = .38;
      }
      const len = Math.hypot(opts.kx || 0, opts.ky || 0) || 1;
      this.game.moveEntity(this, (opts.kx / len) * opts.knockback, (opts.ky / len) * opts.knockback);
    }
    if (this.hp <= 0) { this.hp = 0; this.die(); }
    return dealt;
  }

  die() {
    this.dead = true;
    this.deadT = 0;
    this.leapHeight = 0;
    if(this.type===KUM){
      this.cast=null;
      this.game.kumRoom=null;
      delete this.game.char.kumLock;
    }else if (this.isBoss) bossCue(this,'victory');
    this.game.onEnemyDeath(this);
  }

  update(dt) {
    if (this.dead) { this.deadT += dt * 60; return; }
    this.hurtT = Math.max(0, this.hurtT - dt * 60);
    this.slowT = Math.max(0, this.slowT - dt);
    this.rootT = Math.max(0, this.rootT - dt);
    if (this.burnT > 0) {
      this.burnT = Math.max(0, this.burnT - dt);
      this.burnTick = (this.burnTick || 0) + dt;
      if (this.burnTick >= 0.5) {
        this.burnTick -= 0.5;
        this.damage(Math.max(1, (this.burnDps || 3) * 0.5), { kind: 'fire' });
        if (this.dead) return;
      }
    }
    if (this.staggerT > 0) {
      this.staggerT = Math.max(0, this.staggerT - dt);
      this.anim = 'hurt';
      return;
    }

    const hero = this.game.player;
    if (!hero || hero.dead) { this.anim = 'idle'; return; }
    if(this.type===KUM){
      const g=this.game;
      tickKum(this,dt,g.floor,g.kumRoom,[hero],g.sceneryBodies(),
        (dx,dy,slide)=>g.moveEntity(this,dx,dy,slide),
        (h,c)=>h.hurt(kumStrike(g.depth,h.stats.maxHp,c,this.healsUsed),this.x,this.y,this.def.name),
        (x,y,r)=>g.breakArea({x,y},r));
      this.animT+=dt*60;
      return;
    }
    const p = this.isBoss ? hero : creatureTarget(this);

    const dx = p.x - this.x, dy = p.y - this.y;
    const distanceSquared = dx * dx + dy * dy;
    const alertRange = !this.isBoss && this.hurtT>0 ? AGGRO*1.6 : AGGRO;
    if (this.state === 'idle' && distanceSquared >= alertRange * alertRange) {
      // Bank the reaction window until contact, even on a long floor.
      return;
    }
    const dist = Math.sqrt(distanceSquared);
    const los = (this.state === 'idle' || this.state === 'chase') &&
      (this.isBoss ? hasLineOfSight : clearLane)(this.game.floor, this.x, this.y, p.x, p.y);

    if (dist > 0.2 && this.state !== 'charge' && !(this.state === 'wind' && (this.cast || this.def.attack.type === 'ranged'))) { this.faceX = dx / dist; this.faceY = dy / dist; }

    const atk = this.def.attack;
    const speed = this.speed * (this.slowT > 0 ? (1 - this.slowAmt) : 1);

    const beforeX=this.x,beforeY=this.y;
    switch (this.state) {
      case 'idle':
        if (dist < alertRange && (los || this.def.ai === 'chase' || (!this.isBoss && heardHero(this,dist)))) {
          this.state = 'chase';
          if (this.isBoss) {
            this.phase = Math.max(this.phase,bossPhase(this));
            bossCue(this,'intro');
          }
          const seen = this.game.app?.data?.encounters;
          if (seen && !seen.includes(this.type)) {
            seen.push(this.type);
            this.game.discovery={name:this.def.name,until:this.game.floorT+2.6};
            this.game.app.persist();
          }
        }
        break;

      case 'chase': {
        if (dist > AGGRO * 1.6) {
          this.state = 'idle';
          if (this.isBoss) { this.cd=1.1; this.game.audio.boss?.(null); }
          else this.cd=Math.max(.25,this.cd);
          break;
        }
        if (this.isBoss) updateBossPhase(this);
        const pack = this.isBoss ? null : packFor(this.game);
        const special = !this.isBoss && los && this.cd<=0 ? creatureSpecial(this,dist) : null;
        // A patient melee attacker can start its tell at the edge of a
        // crowded ring. Actual reach stays exactly as marked on the floor.
        const reach = !this.isBoss && pack && atk.type==='melee' && !special?.range && this.cd< -1
          ? atk.range+Math.min(.27,(-this.cd-1)*.08) : atk.range;
        if (this.cd <= 0 && dist <= (this.castRange ?? special?.range ?? reach) &&
            (los || (this.isBoss && atk.type === 'melee')) &&
            reserveAttack(pack,this,special?.windup ?? atk.windup)) {
          this.state = 'wind';
          this.cast = prepareCast(this,dist,p,special);
          this.wind = this.cast?.windup ?? atk.windup;
          if (atk.type === 'ranged') {
            const length = dist || 1;
            this.aimX = dist ? dx / length : this.faceX;
            this.aimY = dist ? dy / length : this.faceY;
            this.aimDistance = Math.max(1, dist);
          }
          break;
        }
        if (this.isBoss && this.cd > 0 && dist <= atk.range && los) {
          repositionBoss(this,dt,speed,dist);
          break;
        }
        if (!this.isBoss) {
          moveCreature(this,dt,speed,dist,los,pack);
          break;
        }
        this.stepTowardPlayer(dt, speed, los);
        break;
      }

      case 'wind':
        this.wind -= dt;
        if (this.cast?.kind === 'pounce') advancePounce(this);
        if (this.cast?.kind === 'stone') stoneFlight(this);
        if (this.cast?.boss) leap(this);
        if (this.wind <= 0) {
          this.state = 'attack';
          this.anim = 'attack';
          this.animT = 0;
          // A hero who makes it behind a wall during a windup escapes
          // the contact hit. Already-aimed projectiles still hit the wall.
          if (this.isBoss || this.cast || atk.type==='ranged' ||
              clearLane(this.game.floor,this.x,this.y,hero.x,hero.y)) this.game.enemyAttack(this);
          this.cd = this.isBoss ? (this.phase === 1 ? .58 : .43) : atk.cd;
        }
        break;

      case 'charge':
        advanceCharge(this, dt);
        break;

      case 'attack':
        if (this.isBoss) {
          this.recovery = Math.max(0,this.recovery-dt);
          if (this.recovery > 0) break;
        } else if (this.animT <= 16) break;
        this.state = 'chase';
        this.anim = 'walk';
        this.cast = null;
        break;

      default:
        this.state = 'idle';
    }

    if (this.state === 'chase') this.cd -= dt;

    if(this.anim==='walk' && this.state==='chase'){
      // Distance drives the feet. Slowing or rooting an enemy slows the
      // gait without changing its actual pursuit or collision geometry.
      const distance=Math.hypot(this.x-beforeX,this.y-beforeY);
      if(distance<.0001)this.anim='idle';
      else {
        const stride=this.isBoss?1.17:this.type==='pocong'?.64:this.def.tier===1?.53:.85;
        this.stride=(this.stride+4*distance/stride)%4;
      }
    }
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
      const field = this.game.pursuit ||= new PursuitField(this.game.floor,this.game.sceneryBodies());
      const step = field.next(this.x, this.y, p);
      if (step >= 0) {
        const w = this.game.floor.w;
        dir = steerToward(this.x, this.y, step % w + .5, Math.floor(step / w) + .5);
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

    if (!this.dead && !this.cast && this.state === 'wind') {
      const progress = clamp(1 - this.wind / (this.cast?.windup ?? this.def.attack.windup), 0, 1);
      ctx.save();
      ctx.strokeStyle = progress > 0.75 ? '#fff0b0' : '#ff935e';
      ctx.lineWidth = 1 + progress;
      ctx.beginPath();
      ctx.ellipse(p.x, p.y, 10, 5, 0, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * progress);
      ctx.stroke();
      ctx.restore();
    }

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
      drawCell(ctx, this.type, 'dead', Math.min(7, Math.floor(this.deadT / 5)), p.x, p.y + sink, flip, null, this);
    } else {
      drawCell(ctx, this.type, this.state==='wind'?'attack':this.anim, this.state==='wind'?0:this.anim==='attack'?7:this.frame, p.x, p.y, flip, {x:this.faceX,y:this.faceY}, this);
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

    if (!this.dead && this.isChampion && !this.isBoss) {
      const w = this.isBoss ? 40 : 22;
      const pct = clamp(this.hp / this.maxHp, 0, 1);
      ctx.fillStyle = '#1a1512';
      ctx.fillRect(p.x - w / 2 - 1, p.y - (this.isBoss ? 42 : 30), w + 2, 4);
      ctx.fillStyle = this.isBoss ? '#c8402f' : '#b03a2a';
      ctx.fillRect(p.x - w / 2, p.y - (this.isBoss ? 41 : 29), Math.round(w * pct), 2);
    }
  }
}
