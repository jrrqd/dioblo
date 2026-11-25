import { torchAtmosphere, stairBeacon } from '../environment.js';
import { CombatVfx, ELEMENT_COLORS } from '../combat-vfx.js';
import { VitalOrbs } from '../vital-orbs.js';
import { drawSkillIcon } from '../painted.js';
import { CONSUMABLES } from '../data/items.js';
import { upgradeValue } from '../run-upgrades.js';
// DIOBLO — Loka Kadhaton · the dungeon scene.
//
// Owns the floor, the entities on it, the combat resolution and the HUD.
// Everything else (item rolling, dungeon generation, art) lives elsewhere.

import { W, H, TILE_W, TILE_H, WALL_H, COMBAT, RARITY_COLOR, clamp, rand, randInt, choice, DIFFICULTIES } from '../config.js';
import { generateFloor, isFloorAt, VOID, FLOOR, WALL } from '../dungeon.js';
import { Camera } from '../iso.js';
import { Fx } from '../fx.js';
import { Lighting, torchColor } from '../lighting.js';
import { Player } from '../entities/player.js';
import { Enemy } from '../entities/enemy.js';
import { Projectile } from '../entities/projectile.js';
import { Pickup } from '../entities/pickup.js';
import { drawFloor, drawWall, drawPropAt, drawSprite, drawShadow, tileHash } from '../gfx.js';
import { moveWithSlide, pushOut, blockedAt } from '../collision.js';
import { drawCell, drawFootShadow, makeCanvas, FRAMES } from '../art.js';
import { CLASSES } from '../classes.js';
import { SKILLS } from '../skills.js';
import { BLESSINGS } from '../data/blessings.js';
import { generateDrop, rollItem, itemName, xpForLevel } from '../items.js';
import { ZONE_LORE, AMBIENT } from '../data/lore.js';
import { text, textLines, textWidth, panel, bar, vignette } from '../ui.js';

const MOVE_R = 0.30;
// How far from the player a creature is still simulated and drawn.
const ACTIVE_RANGE = 17;

// The five skill hotkeys, matching src/input.js exactly.
const SKILL_KEYS = ['Z', 'X', 'C', 'V', 'B'];

// The skill row in the HUD.
//
// The painter and the hit test MUST read these numbers and not their own
// copies. The slots used to be drawn as boxes and nothing else: the dungeon
// scene had no mouse input at all, so a slot that looked exactly like a
// button did nothing at all when it was clicked.
const SLOT_W = 20;
const SLOT_H = 20;
const SLOT_STEP = 22;
const SLOT_X0 = W / 2 - 54;
const SLOT_Y = H - 44;

export class Game {
  constructor(app, payload) {
    this.app = app;
    this.char = app.character;
    this.char.runUpgrades ||= [];
    this.audio = app.audio;
    this.depth = payload.depth || this.char.floor || 1;
    this.seed = (payload.seed !== undefined ? payload.seed : (Date.now() >>> 0)) >>> 0;

    this.floor = generateFloor(this.depth, this.seed);
    this.cam = new Camera();
    this.fx = new Fx();
    this.combatVfx = new CombatVfx();
    this.lighting = new Lighting();
    this.enemies = [];
    this.projectiles = [];
    this.pickups = [];
    this.zones = [];
    this.allies = [];
    this.decoys = [];

    // Reusable draw-list storage. See the comment in draw(): allocating the
    // list fresh every frame cost a garbage-collection hitch every fifth
    // frame.
    this._list = [];
    this._pool = [];
    this._range = { minX: 0, maxX: 0, minY: 0, maxY: 0 };
    this._scratch = { x: 0, y: 0 };
    this._scratch2 = { x: 0, y: 0 };

    this.player = new Player(this, this.char);
    this.player.x = this.floor.entrance.x + 0.5;
    this.player.y = this.floor.entrance.y + 0.5;
    this.cam.x = this.player.x;
    this.cam.y = this.player.y;

    this.showMap = false;
    this.showInv = false;
    this.message = null;
    this.messageT = 0;
    this.deathT = 0;
    this.floorT = 0;
    this.lastMouseMove = 0;
    // Which skill slot the mouse is on, or -1. The slots are buttons.
    this.hoverSlot = -1;
    this._slotRect = { x: 0, y: 0, w: 0, h: 0 };
    this.paused = false;
    this.pendingFloor = false;

    this.difficulty = DIFFICULTIES[this.app.data.settings.difficulty] || DIFFICULTIES.biasa;
    this.spawnFloor();

    this.audio.setMusic('dungeon', this.floor.kind === 'lord' ? 2 : 1);
  }

  // ── setup ────────────────────────────────────────────────────────────────

  spawnFloor() {
    const f = this.floor;
    this.enemies = [];
    this.projectiles = [];
    this.pickups = [];
    this.zones = [];
    this.allies = [];
    this.decoys = [];
    this.fx.reset();
    this.combatVfx.reset();

    for (const m of f.monsters) {
      if (!isFloorAt(f, m.x, m.y)) continue;
      this.enemies.push(new Enemy(this, m));
    }
    for (const it of f.items) {
      if (!isFloorAt(f, it.x, it.y)) continue;
      if (it.chest) {
        const box = rollItem('baju', it.ilvl, Math.random, 'biru');
        this.pickups.push(new Pickup(this, { x: it.x + 0.5, y: it.y + 0.5, kind: 'item', item: box }));
        this.pickups.push(new Pickup(this, { x: it.x + 0.5, y: it.y + 0.9, kind: 'gold', value: randInt(40, 140) * it.ilvl }));
      } else {
        const drop = generateDrop(it.ilvl, Math.random, this.char.cls);
        if (drop) this.pickups.push(new Pickup(this, { x: it.x + 0.5, y: it.y + 0.5, kind: 'item', item: drop }));
      }
    }
    this.floorT = 0;
  }

  // ── helpers ──────────────────────────────────────────────────────────────

  sx(wx) { return this.cam.project(wx, this.player.y).x; }
  sy(wy) { return this.cam.project(this.player.x, wy).y; }

  floorSolid(x, y) { return isFloorAt(this.floor, x, y); }

  canStand(x, y) {
    return this.floorSolid(Math.floor(x - MOVE_R), Math.floor(y - MOVE_R)) &&
      this.floorSolid(Math.floor(x + MOVE_R), Math.floor(y - MOVE_R)) &&
      this.floorSolid(Math.floor(x - MOVE_R), Math.floor(y + MOVE_R)) &&
      this.floorSolid(Math.floor(x + MOVE_R), Math.floor(y + MOVE_R));
  }

  // The walkable test used by collision: a tile is solid when it is not floor.
  solidTile(tx, ty) {
    if (tx < 0 || ty < 0 || tx >= this.floor.w || ty >= this.floor.h) return true;
    return this.floor.tiles[ty * this.floor.w + tx] !== FLOOR;
  }

  moveEntity(ent, dx, dy) {
    moveWithSlide((tx, ty) => this.solidTile(tx, ty), ent, dx, dy, MOVE_R);
    // An entity knocked into a wall must be able to get out again.
    pushOut((tx, ty) => this.solidTile(tx, ty), ent, MOVE_R);
  }

  // The rect of a skill slot, in canvas coordinates.
  skillSlotRect(i, out) {
    out.x = SLOT_X0 + i * SLOT_STEP;
    out.y = SLOT_Y;
    out.w = SLOT_W;
    out.h = SLOT_H;
    return out;
  }

  // The skill slot under the mouse, or -1.
  //
  // The row is a row of buttons: hovering one lights it up and clicking it
  // casts that skill. A slot for a skill the character has not learned is
  // dead, and says so.
  skillSlotAt(x, y) {
    if (x < SLOT_X0 || x > SLOT_X0 + 4 * SLOT_STEP + SLOT_W) return -1;
    for (let i = 0; i < 5; i++) {
      const r = this.skillSlotRect(i, this._slotRect);
      if (x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h) return i;
    }
    return -1;
  }

  nearestEnemy(x, y, maxDist) {
    let best = null, bestD = maxDist;
    for (const e of this.enemies) {
      if (e.dead) continue;
      const d = Math.hypot(e.x - x, e.y - y);
      if (d < bestD) { bestD = d; best = e; }
    }
    return best;
  }

  say(msg, color = '#cfc4a0') {
    this.message = msg;
    this.messageColor = color;
    this.messageT = 150;
  }

  // ── combat: the player ───────────────────────────────────────────────────

  playerAttack(p, aim) {
    const cls = CLASSES[p.char.cls];
    const st = p.stats;
    const base = rand(st.dmgMin, st.dmgMax) * (1 + st.dmgPct / 100);

    if (cls.primary.type === 'melee') {
      this.audio.play('swing');
      const reach = (cls.base.reach + 0.45 + st.radius * 0.1) * (1+upgradeValue(this.char,'wide'));
      const arc = cls.primary.arc;
      const dot = aim.x * p.faceX + aim.y * p.faceY;
      const wide = p.combo === 0 ? arc * 1.25 : arc;
      for (const e of this.enemies) {
        if (e.dead) continue;
        const dx = e.x - p.x, dy = e.y - p.y;
        const d = Math.hypot(dx, dy);
        if (d > reach) continue;
        if (d > 0.01) {
          const c = (dx / d) * p.faceX + (dy / d) * p.faceY;
          if (c < Math.cos(wide)) continue;
        }
        this.damageEnemy(e, base * (p.combo===0?1+upgradeValue(this.char,'finisher'):1), { kind: 'physical' });
      }
      this.combatVfx.emit('slash',p.x,p.y,{radius:reach,angle:Math.atan2(p.faceY,p.faceX),arc:wide,life:.26});
      // Swing arc visual.
      const pp = this.cam.project(p.x, p.y);
      this.fx.sparks(pp.x + p.faceX * 10, pp.y - 8, 3, '#d8d2c4');
    } else {
      this.audio.play(cls.primary.type === 'spell' ? 'magic' : 'bow');
      const count = 1 + (st.projAdd || 0);
      const spread = cls.primary.type === 'spell' ? 0.10 : 0.16;
      for (let i = 0; i < count; i++) {
        const off = count === 1 ? 0 : (i - (count - 1) / 2) * spread;
        const cos = Math.cos(off), sin = Math.sin(off);
        const dx = aim.x * cos - aim.y * sin;
        const dy = aim.x * sin + aim.y * cos;
        const color = cls.primary.type === 'spell' ? '#c9a0ff' : '#d8d2a0';
        this.projectiles.push(new Projectile(this, {
          x: p.x + dx * 0.5, y: p.y + dy * 0.5,
          dx, dy, speed: cls.primary.speed, dmg: base,
          owner: 'player', color, homing: cls.primary.homing,
          poison: st.poisonFlat + (this.char.cls==='pemburu'?2:0),
          pierceCount: upgradeValue(this.char,'pierce'), bounces: upgradeValue(this.char,'bounce'),
        }));
      }
    }
  }

  damageEnemy(e, amount, opts = {}) {
    const p = this.player;
    const st = p.stats;
    let dmg = amount;
    let crit = false;
    if (Math.random() * 100 < st.critChance) {
      crit = true;
      dmg *= (1 + st.critDamage / 100);
    }
    const dealt = e.damage(dmg, opts);
    if(dealt>0)this.combatVfx.emit('impact',e.x,e.y,{radius:crit?.7:.4,color:ELEMENT_COLORS[opts.kind]||ELEMENT_COLORS.physical,life:crit?.35:.22});
    const pp = this.cam.project(e.x, e.y);
    this.fx.number(pp.x, pp.y - 24, Math.round(dealt), crit ? '#ffd86a' : '#efe7cf', crit);
    this.fx.blood(pp.x, pp.y - 10, crit ? 12 : 6);
    this.audio.play(crit ? 'crit' : 'hit');
    if (crit) this.fx.shake(2.2);

    if (st.lifeOnHit > 0) p.heal(st.lifeOnHit);
    if (opts.poison && e.slowT <= 0) { /* poison DoT handled below */ }
    return dealt;
  }

  playerHitEnemy(e, proj) {
    const st = this.player.stats;
    const p = this.player;
    const opts = { kind: proj.kind, kx: proj.dx, ky: proj.dy, knockback: proj.knockback };
    this.damageEnemy(e, proj.dmg, opts);

    if (proj.poison > 0) {
      e.slowT = 2.5;
      e.slowAmt = Math.max(e.slowAmt, 0.25);
      e.poisonT = 2.5 + upgradeValue(this.char,'venom');
      e.poisonDps = proj.poison;
      e.poisonTick = 0;
    }
    if (st.burnFlat > 0) e.damage(st.burnFlat, { kind: 'fire' });
    if (st.shockFlat > 0) e.damage(st.shockFlat, { kind: 'shock' });

    // The Kera companion picks loot up for you.
    for (const a of this.allies) {
      if (a.kind === 'kera') {
        const d = Math.hypot(a.x - e.x, a.y - e.y);
        if (d < 1.2) { e.damage(2, { kind: 'physical' }); break; }
      }
    }
  }

  enemyAttack(e) {
    const atk = e.def.attack;
    const p = this.player;

    const dx = p.x - e.x, dy = p.y - e.y;
    const d = Math.hypot(dx, dy) || 1;
    const nx = dx / d, ny = dy / d;

    if (atk.type === 'melee') {
      if (d <= atk.range + 0.5) {
        p.hurt(rand(e.dmgMin, e.dmgMax), e.x, e.y, e.def.name);
      }
      this.audio.play('swing');
    } else if (atk.type === 'ranged') {
      this.audio.play('magic');
      this.projectiles.push(new Projectile(this, {
        x: e.x, y: e.y, dx: nx, dy: ny, speed: 5.2,
        dmg: rand(e.dmgMin, e.dmgMax), owner: 'enemy', color: '#b07bd6',
        kind: 'poison', sourceName: e.def.name,
      }));
    } else if (atk.type === 'drain') {
      if (d <= atk.range + 0.6) {
        const dealt = p.hurt(rand(e.dmgMin, e.dmgMax), e.x, e.y, e.def.name);
        if (dealt) { e.hp = Math.min(e.maxHp, e.hp + Math.round(dealt * 0.6)); e.drainT = 2; }
      }
    } else if (atk.type === 'immobilise') {
      if (d <= atk.range + 0.6) {
        p.hurt(rand(e.dmgMin, e.dmgMax), e.x, e.y, e.def.name);
        p.slowT = 1.6;
      }
    }
  }

  enemyHitPlayer(proj) {
    const p = this.player;
    p.hurt(proj.dmg, proj.x, proj.y, proj.sourceName || 'Kutukan');
  }

  // ── skills ───────────────────────────────────────────────────────────────

  useSkill(p, def, rank) {
    const st = p.stats;
    const scale = 1 + (rank - 1) * 0.22;
    const aim = { x: p.faceX, y: p.faceY };
    const target = this.nearestEnemy(p.x, p.y, 12);
    if (target) {
      const dx = target.x - p.x, dy = target.y - p.y;
      const len = Math.hypot(dx, dy) || 1;
      aim.x = dx / len; aim.y = dy / len;
      p.faceX = aim.x; p.faceY = aim.y;
    }
    const pp = this.cam.project(p.x, p.y);

    switch (def.id) {
      case 'sabet_ganda': {
        this.audio.play('swing');
        const reach = CLASSES[p.char.cls].base.reach + 0.8;
        this.combatVfx.emit('ring',p.x,p.y,{radius:reach,color:'#eee0c0',life:.38});
        for (const e of this.enemies) {
          if (e.dead) continue;
          const dx = e.x - p.x, dy = e.y - p.y;
          if (Math.hypot(dx, dy) > reach) continue;
          this.damageEnemy(e, rand(st.dmgMin, st.dmgMax) * 0.9 * scale, { kind: 'physical' });
        }
        break;
      }
      case 'lunging_kaki': {
        this.audio.play('swing');
        const len = 4.2 * scale;
        const steps = 14;
        for (let i = 0; i < steps; i++) {
          this.moveEntity(p, aim.x * (len / steps), aim.y * (len / steps));
          for (const e of this.enemies) {
            if (e.dead) continue;
            if (Math.hypot(e.x - p.x, e.y - p.y) < 1.0) {
              this.damageEnemy(e, rand(st.dmgMin, st.dmgMax) * 1.3 * scale, { kind: 'physical', kx: aim.x, ky: aim.y, knockback: 1.2 });
            }
          }
        }
        p.iframes = Math.max(p.iframes, 12);
        this.fx.dust(pp.x, pp.y, 8);
        break;
      }
      case 'tahan_diri': {
        this.combatVfx.emit('ring',p.x,p.y,{radius:1.2,color:'#d8b671',life:.7});
        this.audio.play('equip');
        p.effects.push({ id: 'tahan_diri', t: def.dur, dur: def.dur, mods: def.mods, reflect: def.reflect });
        this.fx.sparks(pp.x, pp.y - 12, 10, '#c8a03c');
        break;
      }
      case 'sabuk_angin': {
        this.combatVfx.emit('ring',p.x,p.y,{radius:3.2*scale,color:'#dfebe4',life:.6});
        this.audio.play('swing');
        for (const e of this.enemies) {
          if (e.dead) continue;
          const d = Math.hypot(e.x - p.x, e.y - p.y);
          if (d > 3.2 * scale) continue;
          this.damageEnemy(e, rand(st.dmgMin, st.dmgMax) * 1.1 * scale, {
            kind: 'physical', kx: p.x - e.x, ky: p.y - e.y, knockback: def.pull,
          });
        }
        this.fx.sparks(pp.x, pp.y - 10, 16, '#cfc4a0');
        break;
      }
      case 'kris_sembah': {
        const cost = Math.round(p.hp * (def.costHpPct / 100));
        p.hp = Math.max(1, p.hp - cost);
        p.effects.push({ id: 'kris_sembah', t: def.dur, dur: def.dur, mods: def.mods });
        this.fx.blood(pp.x, pp.y - 12, 18);
        this.combatVfx.emit('ring',p.x,p.y,{radius:1.6,color:'#dc6150',life:.65});
        this.audio.play('magic');
        break;
      }
      case 'biji_ular': {
        this.audio.play('bow');
        this.projectiles.push(new Projectile(this, {
          x: p.x + aim.x * 0.5, y: p.y + aim.y * 0.5, dx: aim.x, dy: aim.y,
          speed: 14, dmg: rand(st.dmgMin, st.dmgMax) * 1.4 * scale, owner: 'player',
          color: '#8fd060', kind: 'poison', poison: (def.poison || 8) * scale, radius: 0.4,
        }));
        break;
      }
      case 'lompat_pohon': {
        this.audio.play('swing');
        const len = 4.5;
        this.moveEntity(p, -aim.x * len, -aim.y * len);
        this.decoys.push({ x: p.x + aim.x * 2, y: p.y + aim.y * 2, t: def.decoy, art: CLASSES[p.char.cls].art });
        this.fx.dust(pp.x, pp.y, 8);
        break;
      }
      case 'jaring_laba_laba': {
        this.combatVfx.emit('ring',p.x+aim.x*2.4,p.y+aim.y*2.4,{radius:2.2,color:'#d9d5b6',life:.65});
        this.audio.play('magic');
        this.zones.push({
          x: p.x + aim.x * 2.4, y: p.y + aim.y * 2.4, r: 2.2, t: def.dur, dur: def.dur,
          kind: 'snare', slow: def.snare, dmg: 0, color: '#cfc4a0',
        });
        break;
      }
      case 'panah_angin': {
        this.audio.play('bow');
        this.projectiles.push(new Projectile(this, {
          x: p.x + aim.x * 0.5, y: p.y + aim.y * 0.5, dx: aim.x, dy: aim.y,
          speed: 16, dmg: rand(st.dmgMin, st.dmgMax) * 1.8 * scale, owner: 'player',
          color: '#d8d2a0', pierce: true, knockback: def.knockback, radius: 0.36,
        }));
        break;
      }
      case 'kawanan_kera': {
        this.audio.play('magic');
        for (let i = 0; i < 2; i++) {
          this.allies.push({
            kind: 'kera', x: p.x + (i - 0.5) * 1.2, y: p.y + 1,
            t: def.dur, dur: def.dur, cd: 0, frame: 0, animT: 0,
          });
        }
        break;
      }
      case 'kembang_api': {
        this.audio.play('fire');
        const range = def.cone * scale;
        this.combatVfx.emit('cone',p.x,p.y,{radius:range,angle:Math.atan2(aim.y,aim.x),arc:Math.acos(.55),color:ELEMENT_COLORS.fire,life:.6});
        for (const e of this.enemies) {
          if (e.dead) continue;
          const dx = e.x - p.x, dy = e.y - p.y;
          const d = Math.hypot(dx, dy);
          if (d > range) continue;
          const c = d > 0.01 ? (dx / d) * aim.x + (dy / d) * aim.y : 1;
          if (c < 0.55) continue;
          this.damageEnemy(e, rand(st.dmgMin, st.dmgMax) * 1.2 * scale, { kind: 'fire' });
          e.damage(def.burn * scale, { kind: 'fire' });
        }
        this.fx.sparks(pp.x + aim.x * 12, pp.y - 10, 14, '#ff9a3c');
        break;
      }
      case 'teluk': {
        this.combatVfx.emit('ring',p.x+aim.x*2.6,p.y+aim.y*2.6,{radius:def.pool*scale,color:ELEMENT_COLORS.poison,life:.8});
        this.audio.play('magic');
        this.zones.push({
          x: p.x + aim.x * 2.6, y: p.y + aim.y * 2.6, r: def.pool * scale, t: def.dur, dur: def.dur,
          kind: 'mud', slow: def.slow, dmg: 2 * scale, color: '#6a9a3c',
        });
        break;
      }
      case 'rantai_roh': {
        this.audio.play('shock');
        let from = { x: p.x, y: p.y };
        const hit = new Set();
        let dmg = rand(st.dmgMin, st.dmgMax) * 1.25 * scale;
        for (let i = 0; i < def.chain; i++) {
          let best = null, bestD = 5.5;
          for (const e of this.enemies) {
            if (e.dead || hit.has(e)) continue;
            const d = Math.hypot(e.x - from.x, e.y - from.y);
            if (d < bestD) { bestD = d; best = e; }
          }
          if (!best) break;
          this.combatVfx.emit('bolt',from.x,from.y,{to:best,color:ELEMENT_COLORS.shock,life:.38});
          hit.add(best);
          this.damageEnemy(best, dmg, { kind: 'shock' });
          this.fx.sparks(this.cam.project(best.x, best.y).x, this.cam.project(best.x, best.y).y - 10, 6, '#c9d4e0');
          from = { x: best.x, y: best.y };
          dmg *= 0.85;
        }
        break;
      }
      case 'jangkar': {
        this.audio.play('magic');
        for (const e of this.enemies) {
          if (e.dead) continue;
          const d = Math.hypot(e.x - p.x, e.y - p.y);
          if (d > 7) continue;
          this.combatVfx.emit('bolt',p.x,p.y,{to:e,color:ELEMENT_COLORS.spirit,life:.5});
          e.rootT = def.root;
          this.moveEntity(e, (p.x - e.x) * 0.18, (p.y - e.y) * 0.18);
          this.damageEnemy(e, rand(st.dmgMin, st.dmgMax) * 0.7 * scale, { kind: 'physical' });
        }
        break;
      }
      case 'panggil_penanggalan': {
        this.audio.play('magic');
        this.allies.push({
          kind: 'penanggalan', x: p.x, y: p.y, t: def.dur, dur: def.dur,
          cd: 0, frame: 0, animT: 0, orbit: Math.random() * Math.PI * 2,
        });
        break;
      }
      default:
        break;
    }
  }

  // ── death and progression ────────────────────────────────────────────────

  onEnemyDeath(e) {
    const p = this.player;
    this.char.kills = (this.char.kills || 0) + 1;
    if (e.isBoss) this.char.bosses = (this.char.bosses || 0) + 1;

    const px = this.cam.project(e.x, e.y).x;
    const py = this.cam.project(e.x, e.y).y;
    this.fx.blood(px, py - 10, 18);
    this.fx.decal(e.x, e.y, randInt(4, 8));
    this.fx.shake(e.isBoss ? 6 : 2);
    this.audio.play('die');

    if (p.stats.lifeOnKill > 0) p.heal(p.stats.lifeOnKill);

    // Experience shard.
    this.pickups.push(new Pickup(this, { x: e.x, y: e.y, kind: 'xp', value: e.xpValue }));

    // Gold.
    const g = Math.round(rand(e.def.gold[0], e.def.gold[1]) * (1 + p.stats.goldBonus / 100));
    if (g > 0) this.pickups.push(new Pickup(this, { x: e.x, y: e.y + 0.3, kind: 'gold', value: g }));

    // Item drop.
    const luck = p.stats.luck || 0;
    const chance = 0.14 + luck / 400 + (e.isChampion ? 0.5 : 0) + (e.isBoss ? 1 : 0);
    if (Math.random() < chance) {
      const drop = generateDrop(this.depth, Math.random, this.char.cls);
      if (drop) this.pickups.push(new Pickup(this, { x: e.x, y: e.y - 0.3, kind: 'item', item: drop }));
    }
  }

  collect(pick) {
    const ch = this.char;
    if (pick.kind === 'gold') {
      ch.gold = (ch.gold || 0) + pick.value;
      this.audio.play('coin');
    } else if (pick.kind === 'xp') {
      this.gainXp(pick.value);
      this.audio.play('pickup');
    } else if (pick.kind === 'item') {
      if (ch.inv.length < 20) {
        ch.inv.push(pick.item);
        this.audio.play('pickup');
        this.say('Didapat: ' + itemName(pick.item), RARITY_COLOR[pick.item.rarity] || '#cfc4a0');
      } else {
        this.say('Lumbung penuh (20/20).');
        return false;
      }
    }
    this.app.persist();
    return true;
  }

  gainXp(amount) {
    const ch = this.char;
    const gained = Math.round(amount * (1 + (this.player.stats.xpBonus || 0) / 100));
    ch.xp += gained;
    while (ch.xp >= xpForLevel(ch.level) && ch.level < COMBAT.levelCap) {
      ch.xp -= xpForLevel(ch.level);
      ch.level++;
      ch.skillPoints += 1;
      const p = this.player;
      p.refreshStats();
      p.hp = p.stats.maxHp;
      p.mana = p.stats.maxMana;
      this.audio.play('levelup');
      this.say('Naik ke level ' + ch.level + '!', '#f0d070');
      this.fx.flash('#f0d070', 0.28);
    }
  }

  die() {
    if (this.deathT > 0) return;
    this.deathT = 0.001;
    this.audio.play('die');
    this.audio.setMusic(null);
    this.finishDeath();
  }

  finishDeath() {
    if (this.deathSummary) return;
    const ch = this.char;
    const run = {
      cls: ch.cls, name: ch.name, deepest: ch.deepest || this.depth,
      kills: ch.kills || 0, bosses: ch.bosses || 0, gold: ch.gold || 0,
      time: ch.time || 0, clean: !ch.died,
    };
    this.deathSummary = {...run, cause:this.lastDamageSource || 'Makhluk Kadhaton', upgrades:[...ch.runUpgrades]};
    this.app.recordRun(this.deathSummary);
    if (!this.app.interface?.available) this.app.go('title');
  }

  nextFloor() {
    if (this.pendingFloor) return;
    this.pendingFloor = true;
    const completed = this.depth;
    if (completed >= 2 && (completed-2)%3 === 0 && this.char.runUpgrades.length < 3 && !(this.char.upgradeFloors||[]).includes(completed)) {
      this.char.pendingUpgrade = true; (this.char.upgradeFloors ||= []).push(completed);
    }
    this.player.heal(this.player.stats.maxHp * upgradeValue(this.char,'vigor'));
    this.depth += 1;
    this.char.floor = this.depth;
    this.char.deepest = Math.max(this.char.deepest || 0, this.depth);
    this.seed = (this.seed * 1103515245 + 12345) >>> 0;
    this.floor = generateFloor(this.depth, this.seed);
    this.player.x = this.floor.entrance.x + 0.5;
    this.player.y = this.floor.entrance.y + 0.5;
    this.cam.x = this.player.x;
    this.cam.y = this.player.y;
    this.spawnFloor();
    this.app.persist();
    this.audio.play('descend');
    this.audio.setMusic('dungeon', this.floor.kind === 'lord' ? 2 : 1);
    this.say('Lantai ' + this.depth + ' — ' + (ZONE_LORE[this.floor.biome.id]?.name || this.floor.biome.name));
    this.pendingFloor = false;
  }

  // ── update ───────────────────────────────────────────────────────────────

  update(input) {
    const dt = 1 / 60;
    this.combatVfx.update(dt);

    if (input.mouse.inside) this.lastMouseMove = performance.now();

    if (this.deathT > 0) {
      this.deathT += dt * 60;
      this.fx.update();
      if (this.deathT > 110) this.finishDeath();
      return;
    }

    if (this.pendingFloor || this.char.pendingUpgrade && this.app.interface?.available) return;

    // Panels toggle.
    if (input.pressed('map')) { if (this.showInv) this.showInv=false; else this.showMap = !this.showMap; }
    if (input.pressed('inventory')) this.showInv = !this.showInv;
    if (input.pressed('menu')) {
      this.app.go('hub');
      return;
    }

    if (this.showMap || this.showInv) {
      this.fx.update();
      this.hoverSlot = -1;
      return;
    }

    // The skill row is a row of buttons. Hovering lights one up, clicking it
    // casts that skill. This is the same path the hotkeys take, so a mouse
    // player and a keyboard player get exactly the same skill.
    this.hoverSlot = -1;
    if (input.mouse.inside) {
      this.hoverSlot = this.skillSlotAt(input.mouse.x, input.mouse.y);
    }
    if (input.clicked && this.hoverSlot >= 0) {
      this.player.useSkill(this.hoverSlot);
    }

    this.floorT += dt;
    this.char.time = (this.char.time || 0) + dt;

    if (input.pressed('potion') || input.pressed('belt1')) this.drink('obat');
    if (input.pressed('interact')) this.recoverDroppedItem();
    if (input.pressed('belt2')) this.drink('bai');
    this.player.update(input, dt);
    this.player.slowT = Math.max(0, (this.player.slowT || 0) - dt);

    // Only simulate what the player can plausibly see or hear. A deep floor
    // holds well over a hundred creatures and updating every one of them each
    // frame is the single easiest way to lose the 60fps budget.
    const p = this.player;
    for (const e of this.enemies) {
      if (!e.dead && e.poisonT>0) { e.poisonT-=dt; e.poisonTick=(e.poisonTick||0)+dt; if(e.poisonTick>=0.5){ e.poisonTick-=0.5; e.damage(e.poisonDps*0.5,{kind:'poison'}); } }
      if (Math.abs(e.x - p.x) > ACTIVE_RANGE || Math.abs(e.y - p.y) > ACTIVE_RANGE) continue;
      e.update(dt);
    }
    for (const pr of this.projectiles) pr.update(dt);
    for (const pk of this.pickups) pk.update(dt);

    // Zones.
    for (let i = this.zones.length - 1; i >= 0; i--) {
      const z = this.zones[i];
      z.t -= dt;
      if (z.t <= 0) { this.zones.splice(i, 1); continue; }
      for (const e of this.enemies) {
        if (e.dead) continue;
        if (Math.hypot(e.x - z.x, e.y - z.y) > z.r) continue;
        if (z.kind === 'snare') {
          e.rootT = 0.3;
        } else if (z.kind === 'mud') {
          e.slowT = 0.5;
          e.slowAmt = z.slow;
          e.damage(z.dmg, { kind: 'poison' });
        }
      }
    }

    // Decoys expire.
    for (let i = this.decoys.length - 1; i >= 0; i--) {
      this.decoys[i].t -= dt;
      if (this.decoys[i].t <= 0) this.decoys.splice(i, 1);
    }

    // Allies act.
    for (let i = this.allies.length - 1; i >= 0; i--) {
      const a = this.allies[i];
      a.t -= dt;
      a.animT = (a.animT || 0) + dt * 60;
      a.frame = Math.floor(a.animT / 9) % 4;
      if (a.t <= 0) { this.allies.splice(i, 1); continue; }
      a.cd -= dt;
      if (a.kind === 'penanggalan') {
        a.orbit += dt * 1.6;
        a.x = this.player.x + Math.cos(a.orbit) * 1.6;
        a.y = this.player.y + Math.sin(a.orbit) * 1.6;
      } else {
        const e = this.nearestEnemy(a.x, a.y, 8);
        if (e) {
          const dx = e.x - a.x, dy = e.y - a.y;
          const len = Math.hypot(dx, dy) || 1;
          a.x += (dx / len) * 2.2 * dt;
          a.y += (dy / len) * 2.2 * dt;
          if (a.cd <= 0 && len < 5) {
            a.cd = 0.9;
            e.damage(3 + this.depth * 0.6, { kind: 'physical' });
          }
        }
      }
      // The Kera picks up loot.
      if (a.kind === 'kera') {
        for (const pk of this.pickups) {
          if (pk.dead || pk.manualPickup) continue;
          if (Math.hypot(pk.x - a.x, pk.y - a.y) < 0.6) {
            pk.x = a.x; pk.y = a.y;
            pk.magnet = true;
          }
        }
      }
    }

    // Cull dead.
    // Compact in place. filter() allocated three fresh arrays every frame.
    let w = 0;
    for (const e of this.enemies) {
      if (!e.dead || e.deadT < 40) this.enemies[w++] = e;
    }
    this.enemies.length = w;
    w = 0;
    for (const p of this.projectiles) {
      if (!p.dead) this.projectiles[w++] = p;
    }
    this.projectiles.length = w;
    w = 0;
    for (const p of this.pickups) {
      if (!p.dead) this.pickups[w++] = p;
    }
    this.pickups.length = w;

    // Camera follows.
    this.cam.x += (this.player.x - this.cam.x) * 0.14;
    this.cam.y += (this.player.y - this.cam.y) * 0.14;
    this.cam.bounds = {
      minX: 0, maxX: this.floor.w - 1,
      minY: 0, maxY: this.floor.h - 1,
    };
    this.cam.clampTo(this.floor.w, this.floor.h);

    // Screen shake.
    if (this.fx.shakeAmt > 0 && !this.app.data.settings.reducedMotion) {
      this.cam.shakeX = rand(-1, 1) * this.fx.shakeAmt;
      this.cam.shakeY = rand(-1, 1) * this.fx.shakeAmt * 0.6;
    } else {
      this.cam.shakeX = 0; this.cam.shakeY = 0;
    }

    if (this.app.data.settings.reducedMotion) this.fx.flashAmt=0;
    if (this.app.data.settings.lowQuality) this.fx.parts.splice(80);
    this.fx.update();

    // Stairs.
    const st = this.floor.stairs;
    if (Math.hypot(this.player.x - (st.x + 0.5), this.player.y - (st.y + 0.5)) < 0.8) {
      this.nextFloor();
    }

    if (this.player.dead) this.die();
  }

  // ── draw ─────────────────────────────────────────────────────────────────

  draw(ctx) {
    const f = this.floor;
    const r = this.cam.visibleRange(f.w, f.h, this._range);
    const biome = f.biome.tile;

    // The draw list is POOLED. Building it with fresh objects allocated
    // roughly fourteen hundred short-lived objects per frame, and the
    // scavenger that collected them showed up as a ~9ms hitch every fifth
    // frame: nineteen percent of frames were over 4ms. The items are reused
    // instead, so a steady state allocates nothing at all.
    const list = this._list;
    const pool = this._pool;
    list.length = 0;
    let n = 0;
    const take = () => {
      let it = pool[n];
      if (!it) {
        it = {
          d: 0, kind: '', x: 0, y: 0, t: 0, p: { x: 0, y: 0 },
          e: null, a: null, dc: null, pr: null, pk: null, prop: null,
        };
        pool[n] = it;
      }
      n++;
      return it;
    };

    // Tiles.
    for (let y = r.minY; y <= r.maxY; y++) {
      for (let x = r.minX; x <= r.maxX; x++) {
        const t = f.tiles[y * f.w + x];
        if (t === VOID) continue;
        // Cull what cannot be on screen. The visible range is a generous
        // SQUARE in tile space, but the viewport is a diamond, so most of the
        // tiles in the range were being drawn entirely off-screen. Those
        // wasted drawImage calls are what filled Chrome's canvas command
        // buffer, and the buffer flush is what produced a multi-millisecond
        // hitch every sixth frame.
        const p = this.cam.project(x + 0.5, y + 0.5, this._scratch);
        // The EXACT footprint of the tile, not a generous box. A floor is a
        // diamond 32 wide and 16 tall centred on p; a wall adds a 26 pixel
        // face above it. Anything outside that cannot touch the screen.
        if (p.x < -TILE_W / 2 || p.x > W + TILE_W / 2) continue;
        if (p.y < -TILE_H / 2) continue;
        if (p.y > (t === WALL ? H + TILE_H / 2 + WALL_H : H + TILE_H / 2)) continue;
        const it = take();
        it.d = x + y; it.kind = 'tile'; it.x = x; it.y = y; it.t = t;
        it.p.x = p.x; it.p.y = p.y;
        list.push(it);
      }
    }
    // Props.
    for (const pr of f.props) {
      if (!isFloorAt(f, pr.x, pr.y)) continue;
      if (pr.x < r.minX || pr.x > r.maxX || pr.y < r.minY || pr.y > r.maxY) continue;
      const p = this.cam.project(pr.x + 0.5, pr.y + 0.5, this._scratch);
      if (p.x < -TILE_W / 2 || p.x > W + TILE_W / 2) continue;
      if (p.y < -TILE_H * 2 || p.y > H + TILE_H / 2) continue;
      const it = take();
      it.d = pr.x + pr.y + 0.01; it.kind = 'prop'; it.prop = pr;
      it.p.x = p.x; it.p.y = p.y;
      list.push(it);
    }
    // Torches.
    for (const t of f.torches) {
      if (!isFloorAt(f, t.x, t.y)) continue;
      if (t.x < r.minX || t.x > r.maxX || t.y < r.minY || t.y > r.maxY) continue;
      const p = this.cam.project(t.x + 0.5, t.y + 0.5, this._scratch);
      if (p.x < -TILE_W / 2 || p.x > W + TILE_W / 2) continue;
      if (p.y < -TILE_H * 3 || p.y > H + TILE_H / 2) continue;
      const it = take();
      it.d = t.x + t.y + 0.02; it.kind = 'torch';
      it.p.x = p.x; it.p.y = p.y;
      list.push(it);
    }
    // Stairs marker.
    {
      const st = f.stairs;
      const it = take();
      it.d = st.x + st.y + 0.03; it.kind = 'stairs';
      this.cam.project(st.x + 0.5, st.y + 0.5, it.p);
      list.push(it);
    }
    // Entities.
    for (const e of this.enemies) {
      if (e.dead && e.deadT > 40) continue;
      if (!e.dead && (Math.abs(e.x - this.player.x) > ACTIVE_RANGE || Math.abs(e.y - this.player.y) > ACTIVE_RANGE)) continue;
      const it = take();
      it.d = e.x + e.y + 0.05; it.kind = 'enemy'; it.e = e;
      list.push(it);
    }
    for (const a of this.allies) {
      const it = take();
      it.d = a.x + a.y + 0.05; it.kind = 'ally'; it.a = a;
      list.push(it);
    }
    for (const dc of this.decoys) {
      const it = take();
      it.d = dc.x + dc.y + 0.04; it.kind = 'decoy'; it.dc = dc;
      list.push(it);
    }
    for (const pr of this.projectiles) {
      const it = take();
      it.d = pr.x + pr.y + 0.06; it.kind = 'proj'; it.pr = pr;
      list.push(it);
    }
    for (const pk of this.pickups) {
      const it = take();
      it.d = pk.x + pk.y + 0.02; it.kind = 'pickup'; it.pk = pk;
      list.push(it);
    }

    list.sort((a, b) => a.d - b.d);

    // Floor pass first: every tile, so the ground is never missing under a
    // wall that sorts later.
    for (const it of list) {
      if (it.kind === 'tile') {
        if (it.t === FLOOR) drawFloor(ctx, biome, it.x, it.y, it.p.x, it.p.y);
      }
    }
    this.fx.drawDecals(ctx, this.cam);
    for (const it of list) {
      switch (it.kind) {
        case 'tile':
          if (it.t === WALL) {
            const pp=this.cam.project(this.player.x,this.player.y);
            const hides= Math.abs(it.p.x-pp.x)<30 && it.p.y>pp.y-5 && it.p.y<pp.y+WALL_H;
            ctx.globalAlpha=hides?0.22:1;
            drawWall(ctx, biome, it.x, it.y, it.p.x, it.p.y); ctx.globalAlpha=1;
          }
          break;
        case 'prop':
          drawPropAt(ctx, it.prop.kind, it.p.x, it.p.y);
          break;
        case 'torch': {
          drawPropAt(ctx, 'torch', it.p.x, it.p.y);
          torchAtmosphere(ctx,it.p.x,it.p.y-23,this.floorT,it.p.x*.03,this.app.data.settings);
          const ph = this.floorT * 7 + it.p.x * 0.3;
          const c = torchColor(ph);
          ctx.fillStyle = c + '1)';
          ctx.fillRect(Math.round(it.p.x) - 1, Math.round(it.p.y) - 22, 3, 3);
          ctx.fillStyle = c + '0.55)';
          ctx.fillRect(Math.round(it.p.x) - 2, Math.round(it.p.y) - 24, 5, 5);
          break;
        }
        case 'stairs': {
          const p = it.p;
          stairBeacon(ctx,p.x,p.y,this.floorT,this.app.data.settings);
          ctx.fillStyle = '#2a2620';
          ctx.beginPath();
          ctx.ellipse(p.x, p.y, 9, 4, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = '#8a7038';
          ctx.lineWidth = 1;
          ctx.stroke();
          ctx.fillStyle = '#0d0c14';
          ctx.beginPath();
          ctx.ellipse(p.x, p.y, 6, 2.6, 0, 0, Math.PI * 2);
          ctx.fill();
          break;
        }
        case 'enemy':
          it.e.draw(ctx, this.cam);
          break;
        case 'ally': {
          const a = it.a;
          const p = this.cam.project(a.x, a.y, this._scratch);
          drawFootShadow(ctx, 'penanggalan', p.x, p.y);
          const art = a.kind === 'kera' ? 'kera' : 'penanggalan';
          if (art === 'kera') {
            ctx.fillStyle = PAL_KERA;
            ctx.fillRect(Math.round(p.x) - 3, Math.round(p.y) - 8, 6, 5);
            ctx.fillStyle = '#cfc4a0';
            ctx.fillRect(Math.round(p.x) - 2, Math.round(p.y) - 10, 4, 3);
          } else {
            drawCell(ctx, 'penanggalan', 'idle', a.frame % FRAMES, p.x, p.y, false);
          }
          break;
        }
        case 'decoy': {
          const p = this.cam.project(it.dc.x, it.dc.y, this._scratch2);
          ctx.globalAlpha = 0.45;
          drawCell(ctx, it.dc.art, 'idle', 0, p.x, p.y, false);
          ctx.globalAlpha = 1;
          break;
        }
        case 'proj':
          it.pr.draw(ctx, this.cam);
          break;
        case 'pickup':
          it.pk.draw(ctx, this.cam);
          break;
        default:
          break;
      }
    }

    // Zones render above the floor.
    for (const z of this.zones) {
      const p = this.cam.project(z.x, z.y, this._scratch);
      ctx.globalAlpha = 0.35 * Math.min(1, z.t);
      ctx.fillStyle = z.color;
      ctx.beginPath();
      ctx.ellipse(p.x, p.y, z.r * 10, z.r * 5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 1;
    }

    this.fx.drawParticles(ctx);
    this.player.draw(ctx, this.cam);

    // ── lighting ───────────────────────────────────────────────────────────
    // The ambient map is a MULTIPLY over the scene, so its value is the
    // darkest the dungeon can ever be. At #3a3328 the floor was 23% lit and
    // most of the screen read as solid black.
    this.lighting.begin(this.ambientColour());
    const pp = this.cam.project(this.player.x, this.player.y, this._scratch);
    this.lighting.add(pp.x, pp.y - 10, 126, 'rgba(255,196,132,0.62)', 1);
    for (const t of f.torches) {
      if (t.x < r.minX - 2 || t.x > r.maxX + 2 || t.y < r.minY - 2 || t.y > r.maxY + 2) continue;
      const tp = this.cam.project(t.x + 0.5, t.y + 0.5, this._scratch2);
      const ph = this.floorT * 7 + t.x * 0.3;
      const c = torchColor(ph);
      this.lighting.add(tp.x, tp.y - 20, 90, c + '0.9)', 1);
    }
    for (const e of this.enemies) {
      if (e.isChampion || e.isBoss) {
        const ep = this.cam.project(e.x, e.y);
        this.lighting.add(ep.x, ep.y - 10, e.isBoss ? 110 : 60, 'rgba(200,80,60,0.35)', 1);
      }
    }
    const stairLight=this.cam.project(f.stairs.x+.5,f.stairs.y+.5);
    this.lighting.add(stairLight.x,stairLight.y-5,55,'rgba(160,186,145,0.35)',1);
    this.combatVfx.addLights(this.lighting,this.cam,this.app.data.settings);
    if(!this.app.data.settings.reducedMotion)for(const z of this.zones.slice(-6)){const q=this.cam.project(z.x,z.y);this.lighting.add(q.x,q.y,z.r*18,z.color,.16*Math.min(1,z.t));}
    this.lighting.apply(ctx);
    this.combatVfx.draw(ctx,this.cam,this.app.data.settings);
    this.drawTelegraphs(ctx);
    vignette(ctx, 0.40);

    this.fx.drawNumbers(ctx, (c, v, x, y, col, o) => text(c, v, x, y, col, o));

    // ── HUD ─────────────────────────────────────────────────────────────────
    this.drawHud(ctx);

    if (this.deathT > 0) {
      ctx.fillStyle = `rgba(30,4,4,${Math.min(0.78, this.deathT / 110)})`;
      ctx.fillRect(0, 0, W, H);
      if (this.deathT > 40) {
        text(ctx, 'KAU GUGUR', W / 2, H / 2 - 26, '#c8402f', { size: 20, align: 'center', weight: 'bold' });
        text(ctx, 'Cakra dicatat di Kraton.', W / 2, H / 2 - 4, '#cfc4a0', { size: 10, align: 'center' });
      }
    }
  }

  // Ambient light colour for this depth. Bright enough to read the floor at
  // depth 1, darker the deeper you go, but never black.
  ambientColour() {
    const d = Math.min(40, Math.max(1, this.depth || 1));
    const k = 1 - Math.min(0.30, (d - 1) * 0.011);
    const r = Math.round(82 * k);
    const g = Math.round(75 * k);
    const b = Math.round(59 * k);
    return `rgb(${r},${g},${b})`;
  }

  drawHud(ctx) {
    const p = this.player;
    const ch = this.char;

    // Floor name, then the XP bar under it. The bar used to sit directly
    // above the title and read as a blue slab across the top of the screen.
    const need = xpForLevel(ch.level);
    const pct = clamp(ch.xp / need, 0, 1);
    text(ctx, 'Lantai ' + this.depth + '  ·  ' + (ZONE_LORE[this.floor.biome.id]?.name || this.floor.biome.name), W / 2, 5, '#cfc4a0', { size: 9, align: 'center' });
    const bx = W / 2 - 88;
    bar(ctx, bx, 21, 176, 4, pct, '#7fe8f2', '#101a1e');
    // The readouts are digits, and digits need nine pixels: at eight the
    // round bowls of 0, 3, 4 and 5 close up and "0/43" reads as one blob.
    text(ctx, 'Lv ' + ch.level, bx - 6, 19, '#cfc4a0', { size: 9, align: 'right' });
    text(ctx, Math.floor(ch.xp) + '/' + need, bx + 182, 19, '#8fb0b8', { size: 9 });

    // Reactive glass vessels, framed with Indonesian ceremonial ornaments.
    this.vitalOrbs ||= new VitalOrbs();
    const vessel = {time:this.floorT,px:p.x,py:p.y,reducedMotion:!!this.app.data.settings.reducedMotion};
    this.vitalOrbs.draw(ctx,{...vessel,key:'hp',x:33,y:H-29,value:p.hp,max:p.stats.maxHp});
    this.vitalOrbs.draw(ctx,{...vessel,key:'mp',x:W-33,y:H-29,value:p.mana,max:p.stats.maxMana});

    // Gold.
    text(ctx, (ch.gold || 0) + ' Koin', 8, H - 75, '#e0b93c', { size: 9 });

    // Belt.
    const beltY = H - 20;
    for (let i = 0; i < 4; i++) {
      const bx = W / 2 - 44 + i * 22;
      const kind = ch.belt[i] || ['obat','bai'][i];
      const count = kind ? (ch.potions[kind] || 0) : 0;
      ctx.fillStyle = 'rgba(10,9,8,0.85)';
      ctx.fillRect(bx, beltY, 18, 18);
      ctx.fillStyle = '#6b5a2c';
      ctx.fillRect(bx, beltY, 18, 1);
      ctx.fillRect(bx, beltY + 17, 18, 1);
      if (kind) {
        const col = kind === 'obat' ? '#e04a30' : kind === 'bai' ? '#4a9ad8' : '#c9a0ff';
        ctx.fillStyle = col;
        ctx.fillRect(bx + 6, beltY + 4, 6, 9);
        ctx.fillStyle = '#f0d070';
        ctx.fillRect(bx + 7, beltY + 3, 4, 2);
        text(ctx, String(count), bx + 14, beltY + 12, '#cfc4a0', { size: 8, align: 'right' });
      } else {
        text(ctx, String(i + 1), bx + 9, beltY + 5, '#a39c8b', { size: 9, align: 'center' });
      }
    }

    // Skills row.
    //
    // These are buttons. Clicking one casts that skill, so the slot has to
    // LOOK like a button under the cursor: the border brightens and the face
    // warms up. A slot for a skill the character has not learned stays dark,
    // because clicking it cannot do anything.
    const cls = CLASSES[ch.cls];
    for (let i = 0; i < 5; i++) {
      const sid = cls.skills[i];
      const rank = ch.skills[sid] || 0;
      const r = this.skillSlotRect(i, this._slotRect);
      const sx = r.x, sy = r.y;
      const hot = this.hoverSlot === i && rank > 0;
      const known = rank > 0;
      ctx.fillStyle = hot ? 'rgba(46,36,16,0.95)' : 'rgba(10,9,8,0.8)';
      ctx.fillRect(sx, sy, SLOT_W, SLOT_H);
      ctx.fillStyle = hot ? '#f0d070' : known ? '#6b5a2c' : '#2a2214';
      ctx.fillRect(sx, sy, SLOT_W, 1);
      ctx.fillRect(sx, sy + SLOT_H - 1, SLOT_W, 1);
      ctx.fillRect(sx, sy, 1, SLOT_H);
      ctx.fillRect(sx + SLOT_W - 1, sy, 1, SLOT_H);
      // The real bindings are Z X C V B. fromCharCode(90 + i) produced
      // Z [ \ ] ^ instead, so the HUD advertised keys that did nothing.
      //
      // The hotkey is drawn at ten pixels because the bold cut at eight has
      // no waist: the raster is ####/##.##/##.##/##.##/##.##/####, which is
      // a D with a bar, not a B. The rank badge moved to the bottom-right
      // corner so the two never fight for the same pixels.
      drawSkillIcon(ctx,ch.cls,i,sx+1,sy+1,18);
      text(ctx, SKILL_KEYS[i], sx + 4, sy + 2,
        hot ? '#f7e6b0' : known ? '#c8a03c' : '#a39c8b', { size: 10, align: 'center' });
      if (known) {
        const cd = p.skillCds[sid] || 0;
        if (cd > 0) {
          ctx.fillStyle = 'rgba(0,0,0,0.6)';
          ctx.fillRect(sx + 1, sy + 1, SLOT_W - 2, SLOT_H - 2);
        }
        text(ctx, String(rank), sx + 19, sy + 12, '#cfc4a0', { size: 8, align: 'right' });
      }
    }

    // Blessings.
    if (ch.blessings && ch.blessings.length) {
      let bx = 8;
      for (const bid of ch.blessings) {
        const b = BLESSINGS[bid];
        if (!b) continue;
        const w = textWidth(b.name, 8) + 8;
        ctx.fillStyle = 'rgba(60,46,18,0.7)';
        ctx.fillRect(bx, 36, w, 11);
        text(ctx, b.name, bx + 4, 38, '#f0d070', { size: 8 });
        bx += w + 3;
      }
    }

    // Message.
    if (this.messageT > 0) {
      this.messageT--;
      ctx.globalAlpha = Math.min(1, this.messageT / 30);
      text(ctx, this.message, W / 2, 52, this.messageColor || '#cfc4a0', { size: 10, align: 'center' });
      ctx.globalAlpha = 1;
    }

    // Minimap.
    this.drawMinimap(ctx);

    if (this.showMap) this.drawBigMap(ctx);
    if (this.app.input.isTouch && this.app.input.touch.active) {
      const t=this.app.input.touch;const dx=t.mx-t.originX,dy=t.my-t.originY,len=Math.hypot(dx,dy)||1;
      ctx.save();ctx.strokeStyle='#d4b67b';ctx.fillStyle='rgba(30,35,32,0.55)';ctx.lineWidth=1;
      ctx.beginPath();ctx.arc(t.originX,t.originY,18,0,Math.PI*2);ctx.fill();ctx.stroke();
      ctx.beginPath();ctx.arc(t.originX+dx/len*Math.min(15,len),t.originY+dy/len*Math.min(15,len),7,0,Math.PI*2);ctx.fill();ctx.stroke();ctx.restore();
    }
    if (this.showInv && !this.app.interface?.available) this.drawInventory(ctx);
  }

  // Paints the floor plan. It used to draw the room rectangles only, so the
  // corridors between them were missing and the map read as a handful of
  // unrelated blocks.
  //
  // The plan is now baked into an offscreen canvas ONCE PER FLOOR and blitted.
  // Repainting every tile of the grid every frame cost 755 fillRect calls a
  // frame to redraw a picture that never changes.
  buildMapCanvas(f, cw, ch, floorCol, wallCol, step, offX, offY) {
    const c = makeCanvas(cw, ch);
    const g = c.getContext('2d');
    g.imageSmoothingEnabled = false;
    const tw = Math.max(1, Math.ceil(step));
    for (let y = 0; y < f.h; y++) {
      for (let x = 0; x < f.w; x++) {
        const t = f.tiles[y * f.w + x];
        if (t === 0) continue;
        g.fillStyle = t === 1 ? floorCol : wallCol;
        g.fillRect(offX + x * step, offY + y * step, tw, tw);
      }
    }
    return c;
  }

  drawMinimap(ctx) {
    const f = this.floor;
    const size = 64;
    const x0 = W - size - 6, y0 = 6;
    ctx.fillStyle = 'rgba(6,5,4,0.85)';
    ctx.fillRect(x0, y0, size, size);
    ctx.strokeStyle = '#2a2214';
    ctx.strokeRect(x0 + 0.5, y0 + 0.5, size - 1, size - 1);
    const step = size / Math.max(f.w, f.h);
    if (this._miniFloor !== f) {
      this._miniFloor = f;
      this._miniCanvas = this.buildMapCanvas(f, size, size, '#3e382c', '#26221a', step, 0, 0);
    }
    ctx.drawImage(this._miniCanvas, x0, y0);
    ctx.fillStyle = '#c8402f';
    ctx.fillRect(x0 + f.stairs.x * step, y0 + f.stairs.y * step, 2, 2);
    ctx.fillStyle = '#7fe8f2';
    ctx.fillRect(x0 + this.player.x * step - 1, y0 + this.player.y * step - 1, 2, 2);
  }

  drawBigMap(ctx) {
    const f = this.floor;
    panel(ctx, 60, 24, 360, 200, { title: 'Peta Lantai ' + this.depth });
    const step = Math.min(340 / f.w, 170 / f.h);
    const ox = 70 + (340 - f.w * step) / 2;
    const oy = 46 + (170 - f.h * step) / 2;
    if (this._bigFloor !== f) {
      this._bigFloor = f;
      this._bigCanvas = this.buildMapCanvas(f, 340, 170, '#7d766a', '#2e2a22', step,
        (340 - f.w * step) / 2, (170 - f.h * step) / 2);
    }
    ctx.drawImage(this._bigCanvas, 70, 46);
    ctx.fillStyle = '#c8402f';
    ctx.fillRect(ox + f.stairs.x * step - 2, oy + f.stairs.y * step - 2, 4, 4);
    ctx.fillStyle = '#7fe8f2';
    ctx.fillRect(ox + this.player.x * step - 2, oy + this.player.y * step - 2, 4, 4);
    text(ctx, 'Masuk: ' + f.entrance.x + ',' + f.entrance.y, 70, 218, '#cfc4a0', { size: 8 });
  }

  drink(kind) {
    const def=CONSUMABLES[kind], p=this.player;
    if(!def || !(this.char.potions[kind]>0)) {this.say('Obat habis.');return false;}
    if(kind==='obat' && p.hp>=p.stats.maxHp || kind==='bai' && p.mana>=p.stats.maxMana)return false;
    if(kind==='obat')p.heal(def.amount);else p.mana=Math.min(p.stats.maxMana,p.mana+def.amount);
    this.char.potions[kind]--;this.audio.play('pickup');this.app.persist();return true;
  }

  nearbyDroppedItem() {
    return this.pickups.find(p => !p.dead && p.manualPickup && Math.hypot(p.x-this.player.x, p.y-this.player.y) < 1.2);
  }

  recoverDroppedItem() {
    if (this.player.dead || this.showInv || this.showMap || this.char.pendingUpgrade) return;
    const pick = this.nearbyDroppedItem();
    if (pick) pick.dead = this.collect(pick) !== false;
  }

  dropInventory(item) {
    const i=this.char.inv.indexOf(item); if(i<0)return;
    this.char.inv.splice(i,1);
    const pick=new Pickup(this,{x:this.player.x,y:this.player.y,kind:'item',item,manualPickup:true});
    this.pickups.push(pick); this.app.persist();
  }

  drawTelegraphs(ctx) {
    for(const e of this.enemies) {
      if(e.dead || e.state!=='wind')continue;
      const atk=e.def.attack, p=this.cam.project(e.x,e.y);
      const progress=1-e.wind/atk.windup;
      ctx.save(); ctx.strokeStyle='#ffb36b';ctx.fillStyle='rgba(170,38,22,0.22)';ctx.lineWidth=0.7+progress;
      ctx.beginPath();
      if(atk.type==='ranged') {
        const target=this.cam.project(this.player.x,this.player.y);
        ctx.moveTo(p.x,p.y);ctx.lineTo(target.x,target.y);ctx.stroke();
        ctx.beginPath();ctx.arc(target.x,target.y,3,0,Math.PI*2);
      } else {
        const radius=atk.range+(atk.type==='melee'?0.5:0.6);
        ctx.ellipse(p.x,p.y,radius*14.142,radius*7.071,0,0,Math.PI*2);
      }
      ctx.fill();ctx.stroke();ctx.restore();
    }
  }

  drawInventory(ctx) {
    const ch = this.char;
    panel(ctx, 90, 30, 300, 210, { title: 'Lumbung Bawaan' });
    let y = 52;
    for (const it of ch.inv.slice(0, 10)) {
      const col = RARITY_COLOR[it.rarity] || '#d8d4c8';
      text(ctx, itemName(it), 100, y, col, { size: 9 });
      text(ctx, 'ilvl ' + it.ilvl, 380, y, '#8a8070', { size: 8, align: 'right' });
      y += 12;
    }
    if (!ch.inv.length) text(ctx, 'Kosong.', 100, y, '#a39c8b', { size: 9 });
    text(ctx, 'Koin: ' + (ch.gold || 0), 100, 200, '#e0b93c', { size: 9 });
    text(ctx, 'I / Tab untuk menutup', 100, 216, '#a39c8b', { size: 8 });
  }
}

const PAL_KERA = '#8a6a3c';
