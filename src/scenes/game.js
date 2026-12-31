import { frameGiant, giantEffects, giantWarning } from '../kum-stage.js';
import { paintGiant } from '../kum-art.js';
import { KUM, KUM_HEALS, kumPlan, kumSpawn, wakeKum, insideKum, kumWall } from '../kumbookarno.js';
import { getLanguage } from '../i18n.js';
import {drawBank} from '../forest-edge.js';
import {resetEnvironment,breakScenery,advanceEnvironment} from '../environment-feedback.js';
import {sweepScenery} from '../fractures.js';
import {drawFractures} from '../fracture-art.js';
import {placeHazards,insideHazard,hazardDamage,HAZARDS,PERIOD} from '../hazards.js';
import {visibleVents,drawVents,drawEruptions} from '../hazard-art.js';
import { drawAim } from '../precision-aim.js';
import { environment } from '../painted.js';
import { drawBiomeAir } from '../biome-air.js';
import { drawBiomeDetails } from '../biome-details.js';
import { drawTirta, placeTirta, tirtaArt } from '../tirta.js';
import { floorHunt, claimHunt, drawHunt } from '../kraton-hunt.js';
import { drawFloorChart, routeDescription, selectRoute, updateChart } from '../floor-chart.js';
import { strike, castSilat, resetSilat } from '../pesilat.js';
import { drawForestCasts } from '../forest-cast-art.js';
import { drawFarewell } from '../guardian-farewell.js';
import { warmRewards, drawDropLight } from '../reward-art.js';
import { warmHero } from '../hero-motion.js';
import { CanvasCourt } from '../court-canvas.js';
import { drawHeroCastArt, warmHeroCastArt } from '../hero-cast-art.js';
import { drawSorcery, loadSorcery } from '../sorcery.js';
import { warmFloor } from '../monster-motion.js';
import { showMark } from '../floor-marks.js';
import { templeRenderer } from '../temple-renderer.js';
import { brazierFire, stairBeacon } from '../environment.js';
import { CombatVfx, ELEMENT_COLORS } from '../combat-vfx.js';
import { awardRelic, drawRelicNotice } from '../boss-relics.js';
import { drawCast, releaseCast } from '../encounter.js';
import { CombatHud } from '../combat-hud.js';
import { CONSUMABLES } from '../data/items.js';
import {claimObjectiveReward} from '../trial-encounters.js';
import {checkpoint, endTrial, trialDamage, trialKill} from '../trial.js';
import {
  modifyPrimaryVolley, onBlessingHit, onBlessingKill,
} from '../blessings-engine.js';
import {
  onLegendaryPrimaryStrike, onLegendaryHit, onLegendaryProjectileImpact, tryGarudaReflect,
} from '../legendaries.js';
import { applyEnemyStagger, hitstopFrames } from '../combat-feel.js';
import { ensureProgression } from '../progression.js';
import {attachVisualEventAdapter} from '../visual-events.js';
import { BASE_POISON_SECONDS, upgradeValue } from '../run-upgrades.js';
// DIOBLO — Loka Kadhaton · the dungeon scene.
//
// Owns the floor, the entities on it, the combat resolution and the HUD.
// Everything else (item rolling, dungeon generation, art) lives elsewhere.

import { W, H, TILE_W, TILE_H, WALL_H, COMBAT, RARITY_COLOR, clamp, rand, randInt, choice, DIFFICULTIES } from '../config.js';
import { generateFloor, isFloorAt, FLOOR, WALL } from '../dungeon.js';
import { Camera } from '../iso.js';
import { ACTIVE_RANGE } from '../creature-pack.js';
import { Fx } from '../fx.js';
import { Lighting, torchColor } from '../lighting.js';
import { Player } from '../entities/player.js';
import { Enemy } from '../entities/enemy.js';
import { Projectile } from '../entities/projectile.js';
import { Pickup } from '../entities/pickup.js';
import { drawFloor, drawWall, drawPropAt, drawSprite, drawShadow, tileHash } from '../gfx.js';
import { moveWithSlide, pushOut, blockedAt, bodyBlocked } from '../collision.js';
import { drawCell, drawFootShadow, makeCanvas, FRAMES } from '../art.js';
import { CLASSES } from '../classes.js';
import { generateDrop, generateChestDrop, itemName, xpForLevel } from '../items.js';
import { ZONE_LORE, AMBIENT } from '../data/lore.js';
import { text, textLines, panel, vignette, drawTouchStick } from '../ui.js';

const MOVE_R = 0.30;
const PROP_RADIUS = {rubble:.19, pillar:.32, chest:.30, urn:.23, banner:.13};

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
    this.trial=payload.trial;
    attachVisualEventAdapter(this);
    this.char = this.trial?.hero || app.character;
    this.char.runUpgrades ||= [];
    this.audio = app.audio;
    this.depth = payload.depth || this.char.floor || 1;
    this.seed = this.trial?.seed ?? (payload.seed !== undefined ? payload.seed : (Date.now() >>> 0)) >>> 0;

    const lock=!payload.online && !app.practiceId && this.char.kumLock;
    if(lock && Number.isInteger(lock.depth) && lock.depth>=3 && Number.isInteger(lock.seed)){
      this.depth=lock.depth;
      this.seed=lock.seed;
    }
    this.floor = generateFloor(this.depth, this.seed);
    this.cam = new Camera();
    this.fx = new Fx();
    this.combatVfx = new CombatVfx(this.audio);
    this.lighting = new Lighting();
    this.hud = new CombatHud();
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

    if(!payload.online) {
      if(!app.practiceId)this.rewardReady=warmRewards();
      warmHeroCastArt(this.char.cls);
      this.heroReady=warmHero(this.char.cls,this.char.gender);
    }
    this.player = new Player(this, this.char);
    if(!app.practiceId && this.char.hasSavedVitals) {
      if(Number.isFinite(this.char.hp))this.player.hp=clamp(this.char.hp,1,this.player.stats.maxHp);
      if(Number.isFinite(this.char.mana))this.player.mana=clamp(this.char.mana,0,this.player.stats.maxMana);
    }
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
    this.lastMouseMove = -Infinity;
    // Which skill slot the mouse is on, or -1. The slots are buttons.
    this.hoverSlot = -1;
    this._slotRect = { x: 0, y: 0, w: 0, h: 0 };
    this.paused = false;
    this.pendingFloor = false;

    this.difficulty = DIFFICULTIES[this.app.data.settings.difficulty] || DIFFICULTIES.biasa;
    this.spawnFloor();
    if(this.trial)checkpoint(this);
    if(!this.trial && !payload.online && !app.practiceId)app.analytics?.event('floor_entered',this.char,this.depth);

    this.audio.setMusic('dungeon', this.floor.kind === 'lord' ? 2 : 1, this.floor.biome.id);
  }

  // ── setup ────────────────────────────────────────────────────────────────

  spawnFloor() {
    this._legCds?.clear();
    this._blessingCds?.clear();
    this.packVolley = 0;
    if(this.player.isPesilat)resetSilat(this.player);
    const f = this.floor;
    this.enemies = [];
    this.projectiles = [];
    this.pickups = [];
    this.zones = [];
    this.allies = [];
    this.decoys = [];
    this.hud.activeElite = null;
    this.discovery=null;
    this.bossCue=null;
    this.kumRoom=null;
    this.kumPlan=kumPlan(f);
    this.goldGain=null;
    this.canvasCourt=null;
    this.hazards=placeHazards(f);
    resetEnvironment(this);
    this.tirta=placeTirta(f);
    this._springFloor=f;
    this.tirtaSpent=this.char.tirtaFloors?.includes(this.depth) || false;
    if(this.tirta)tirtaArt();
    this.fx.reset();
    this.combatVfx.reset();
    this.pursuit = null;
    this.perfectDodgeT = 0;
    this.player.attackBuffer = this.player.dashBuffer = 0;
    this.player.bufferedAim = null;
    this.player.pendingAttack = null;
    this.player.heroCast = null;
    if(this.player.anim==='cast')this.player.anim='idle';
    this.player.perfectWindow = this.player.dashT = 0;
    this.cam.bounds = {minX:0, maxX:f.w-1, minY:0, maxY:f.h-1};

    for (const m of f.monsters) {
      if (!isFloorAt(f, m.x, m.y) || this.kumPlan && !kumWall(this.kumPlan,m.x,m.y)) continue;
      this.enemies.push(new Enemy(this, m));
    }
    this.hunt=floorHunt(this);
    if(this.trial && this.hunt){
      const guard=this.hunt.target;
      guard.maxHp=guard.hp=Math.round(guard.maxHp*2);
      guard.isChampion=true;
      this.hunt.accepted=true;
      this.sealKills=this.sealWarning=0;
    }
    this.settleEntity(this.player);
    for (const enemy of this.enemies) this.settleEntity(enemy);
    if(this.trial && this.hunt)selectRoute(this,'hunt');
    // Fetch only the active cast near spawn and the guardian on this floor.
    if(!this.app.data.settings.reducedMotion)for(const e of this.enemies)if(e.isBoss)loadSorcery(e.type);
    warmFloor(this.enemies.filter(e=>e.isBoss || (e.x-this.player.x)**2+(e.y-this.player.y)**2<100));
    for (const it of f.items) {
      if (!isFloorAt(f, it.x, it.y)) continue;
      if (it.chest) {
        const box = generateChestDrop(it.ilvl,this.char);
        this.pickups.push(new Pickup(this, { x: it.x + 0.5, y: it.y + 0.5, kind: 'item', item: box }));
        this.pickups.push(new Pickup(this, { x: it.x + 0.5, y: it.y + 0.9, kind: 'gold', value: randInt(40, 140) * it.ilvl }));
      } else {
        const drop = generateDrop(it.ilvl, Math.random, this.char.cls);
        if (drop) this.pickups.push(new Pickup(this, { x: it.x + 0.5, y: it.y + 0.5, kind: 'item', item: drop }));
      }
    }
    this.floorT = 0;
    this.pelita = 0;
    const lock=this.char.kumLock;
    if(lock){
      if(insideKum(this.kumPlan,lock,1) && isFloorAt(f,Math.floor(lock.x),Math.floor(lock.y))){
        this.player.x=lock.x;this.player.y=lock.y;
        this.kumRoom=this.kumPlan;
        this.settleEntity(this.player);
        this.cam.x=this.player.x;this.cam.y=this.player.y;
        this.awakenGiant(lock);
      }else delete this.char.kumLock;
    }
  }

  awakenGiant(lock=null) {
    const room=this.kumPlan,p=this.player;
    if(!room || p.dead || !lock && !insideKum(room,p,1))return;
    const spawn=kumSpawn(this.floor,room,[p],[...this.sceneryBodies(),...this.enemies,p,...this.allies]);
    if(!spawn){this.kumRoom=null;return;}
    const e=new Enemy(this,{type:KUM,x:spawn.x-.5,y:spawn.y-.5});
    wakeKum(e,this.depth);
    if(lock && Number.isFinite(lock.hp))e.hp=clamp(lock.hp,1,e.maxHp);
    if(Number.isInteger(lock?.healsUsed)){
      e.healsUsed=clamp(lock.healsUsed,0,KUM_HEALS);
      if(e.healsUsed)e.phase=2;
    }
    this.enemies.push(e);
    this.kumRoom=room;
    // Seal out projectiles that originated on the other side of the door.
    for(const shot of this.projectiles)if(shot.owner==='enemy' && !insideKum(room,shot))shot.dead=true;
    this.kumPlan=null;
    // Resume from the trigger position with a fresh windup and checkpointed
    // HP. Do not regenerate a different floor to escape an active seal.
    this.char.kumLock=lock || {depth:this.depth,seed:this.seed,x:p.x,y:p.y,hp:e.hp};
    const seen=this.app.data.encounters;
    const first=seen && !seen.includes(KUM);
    if(first)seen.push(KUM);
    if(!lock || first)this.app.persist();
    if(!lock && !this.practice)this.app.analytics?.event('giant_encounter',this.char,this.depth);
  }

  // ── helpers ──────────────────────────────────────────────────────────────

  sx(wx) { return this.cam.project(wx, this.player.y).x; }
  sy(wy) { return this.cam.project(this.player.x, wy).y; }

  floorSolid(x, y) { return isFloorAt(this.floor, x, y); }

  breakScenery(id) { breakScenery(this,id); }

  breakArea(center,radius,aim,cos) {
    for(const id of sweepScenery(this.floor,center,radius,aim,cos))this.breakScenery(id);
  }

  sceneryBodies() {
    if (this._collisionFloor !== this.floor) {
      this._collisionFloor = this.floor;
      this._scenery = [];
      for (const prop of this.floor.props || []) {
        const radius = PROP_RADIUS[prop.kind];
        if (radius) this._scenery.push({x:prop.x+.5, y:prop.y+.5, radius});
      }
      for (const torch of this.floor.torches || []) {
        if (this.floorSolid(torch.x, torch.y))
          this._scenery.push({x:torch.x+.5, y:torch.y+.5, radius:.15});
      }
      if (this.tirta && this._springFloor === this.floor)
        this._scenery.push({...this.tirta, radius:.32});
    }
    return this._scenery;
  }

  collisionBodies(ent, x=ent.x, y=ent.y) {
    const nearby = this._nearbyBodies || (this._nearbyBodies = []);
    nearby.length = 0;
    const margin = (ent.radius ?? MOVE_R) + (this.kumRoom ? .6 : .4) + Math.hypot(x-ent.x,y-ent.y);
    const left = Math.min(ent.x,x)-margin, right = Math.max(ent.x,x)+margin;
    const top = Math.min(ent.y,y)-margin, bottom = Math.max(ent.y,y)+margin;
    const add = body => {
      if (body !== ent && !body.dead && body.x >= left && body.x <= right &&
          body.y >= top && body.y <= bottom) nearby.push(body);
    };
    this.sceneryBodies().forEach(add);
    // Preserve floor order for equal-time contacts. During pursuit the pack
    // pass already collected all simulated enemies and a two-tile margin.
    // A long sweep outside that window still needs the full floor.
    const pack=this.creaturePack;
    const bodies=this._enemyStep && pack?.tick===this.floorT && pack.list===this.enemies &&
      pack.count===this.enemies.length && left>=pack.left && right<=pack.right &&
      top>=pack.top && bottom<=pack.bottom ? pack.bodies : this.enemies;
    for(let i=0;i<bodies.length;i++){
      const body=bodies[i];
      if(body!==ent && !body.dead && body.x>=left && body.x<=right &&
         body.y>=top && body.y<=bottom)nearby.push(body);
    }
    for(const ally of this.allies)if(ally.radius)add(ally);
    add(this.player);
    return nearby;
  }

  canStand(x, y, ent) {
    const radius = ent?.radius ?? MOVE_R;
    return !blockedAt((tx,ty)=>this.solidTile(tx,ty) ||
      (this.kumRoom && (!ent || ent===this.player || ent.type===KUM) && kumWall(this.kumRoom,tx,ty)), x,y,radius) &&
      !bodyBlocked(ent ? this.collisionBodies(ent,x,y) : this.sceneryBodies(), ent,x,y,radius);
  }

  settleEntity(ent) {
    return pushOut((x,y)=>this.solidTile(x,y) || (this.kumRoom && ent===this.player && kumWall(this.kumRoom,x,y)), ent,ent.radius ?? MOVE_R,
      [...this.sceneryBodies(), ...this.enemies, ...this.allies.filter(a=>a.radius), this.player]);
  }

  // The walkable test used by collision: a tile is solid when it is not floor.
  solidTile(tx, ty) {
    if (tx < 0 || ty < 0 || tx >= this.floor.w || ty >= this.floor.h) return true;
    return this.floor.tiles[ty * this.floor.w + tx] !== FLOOR;
  }

  moveEntity(ent, dx, dy, slide=true) {
    const lock=this.kumRoom && (ent===this.player || ent.type===KUM);
    return moveWithSlide((x,y)=>this.solidTile(x,y) || (lock && kumWall(this.kumRoom,x,y)), ent,dx,dy,ent.radius ?? MOVE_R,
      this.collisionBodies(ent, ent.x+dx,ent.y+dy), slide);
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
    if(p.isPesilat)return strike(p,aim);
    const cls = CLASSES[p.char.cls];
    const st = p.stats;
    const base = rand(st.dmgMin, st.dmgMax) * (1 + st.dmgPct / 100);

    if (cls.primary.type === 'melee') {
      this.audio.play('swing');
      const reach = (cls.base.reach + 0.45 + st.radius * 0.1) * (1+st.aoePct/100) * (1+upgradeValue(this.char,'wide'));
      const arc = cls.primary.arc;
      const direction = Math.atan2(aim.y, aim.x);
      const wide = p.combo === 0 ? arc * 1.25 : arc;
      const threshold = Math.cos(Math.min(Math.PI, wide));
      for (const e of this.enemies) {
        if (e.dead) continue;
        const dx = e.x - p.x, dy = e.y - p.y;
        const d = Math.hypot(dx, dy);
        if (d > reach) continue;
        if (d > 0.01) {
          const c = (dx / d) * aim.x + (dy / d) * aim.y;
          if (c < threshold) continue;
        }
        const isFinisher = p.combo === 0;
        this.damageEnemy(e, base * (isFinisher ? 1 + upgradeValue(this.char, 'finisher') : 1), {
          kind: 'physical', isFinisher,
        });
      }
      onLegendaryPrimaryStrike(this, p, aim, base);
      this.breakArea(p,reach,aim,threshold);
      this.combatVfx.emit('slash',p.x,p.y,{skill:'sabet',radius:reach,angle:direction,arc:Math.min(Math.PI, wide),life:.26,color:p.combo===0?'#ffc376':'#faebce'});
      // Swing arc visual.
      const pp = this.cam.project(p.x + aim.x * reach, p.y + aim.y * reach);
      this.fx.sparks(pp.x, pp.y - 8, 3, '#d8d2c4');
    } else {
      this.audio.play(cls.primary.type === 'spell' ? 'magic' : 'bow');
      const volley = modifyPrimaryVolley(
        this,
        1 + (st.projAdd || 0),
        base,
        upgradeValue(this.char, 'pierce'),
        upgradeValue(this.char, 'bounce')
      );
      const count = volley.count;
      const spread = cls.primary.type === 'spell' ? 0.10 : 0.16;
      for (let i = 0; i < count; i++) {
        const off = count === 1 ? 0 : (i - (count - 1) / 2) * spread;
        const cos = Math.cos(off), sin = Math.sin(off);
        const dx = aim.x * cos - aim.y * sin;
        const dy = aim.x * sin + aim.y * cos;
        const color = cls.primary.type === 'spell' ? '#c9a0ff' : '#d8d2a0';
        this.projectiles.push(new Projectile(this, {
          x: p.x + dx * 0.5, y: p.y + dy * 0.5,
          dx, dy, speed: cls.primary.speed, dmg: volley.dmg,
          owner: 'player', color, homing: cls.primary.homing, castArt: cls.primary.type==='spell'?'panggil':null,
          poison: st.poisonFlat + (this.char.cls==='pemburu'?2:0),
          pierceCount: volley.pierce, bounces: volley.bounce,
        }));
      }
    }
  }

  damageEnemy(e, amount, opts = {}) {
    const p = this.player;
    const st = p.stats;
    let dmg = this.trial && !opts.isProc ? amount*trialDamage(this,e) : amount;
    let crit = false;
    if (!opts.isProc && Math.random() * 100 < st.critChance) {
      crit = true;
      dmg *= (1 + st.critDamage / 100);
    }
    if (this.char.runUpgrades?.includes('curse_explosion')) e._cursed = true;
    const dealt = e.damage(dmg, opts);
    if(dealt>0)this.combatVfx.emit('impact',e.x,e.y,{radius:crit?.7:.4,color:ELEMENT_COLORS[opts.kind]||ELEMENT_COLORS.physical,life:crit?.35:.22});
    const pp = this.cam.project(e.x, e.y);
    this.fx.number(pp.x, pp.y - 29*this.cam.zoom, Math.round(dealt), crit ? '#ffd86a' : '#efe7cf', crit);
    const attacker = this.cam.project(p.x,p.y);
    const distance = Math.hypot(pp.x-attacker.x,pp.y-attacker.y) || 1;
    this.fx.blood(pp.x, pp.y - 10, crit ? 12 : 6, (pp.x-attacker.x)/distance, (pp.y-attacker.y)/distance);
    if(crit && !e.dead)this.fx.decal(e.x,e.y,3);
    if(crit || !opts.silat)this.audio.play(crit ? 'crit' : 'hit');
    const hs = hitstopFrames(this, { crit, isFinisher: !!opts.isFinisher });
    if (crit) {
      this.fx.shake(2.2);
    }
    if (hs > 0) this.hitStop = Math.max(this.hitStop || 0, hs);

    if (dealt > 0 && !opts.isProc) {
      onBlessingHit(this, e, dealt, { ...opts, crit });
      onLegendaryHit(this, e, dealt, opts);
      applyEnemyStagger(this, e, { ...opts, crit });
      if (!e.dead && st.burnFlat > 0) e.damage(st.burnFlat, {kind:'fire'});
      if (!e.dead && st.shockFlat > 0) e.damage(st.shockFlat, {kind:'shock'});
    }
    if (!opts.isProc && st.lifeOnHit > 0) p.heal(st.lifeOnHit);
    if (opts.poison && e.slowT <= 0) { /* poison DoT handled below */ }
    return dealt;
  }

  playerHitEnemy(e, proj) {
    const st = this.player.stats;
    const p = this.player;
    const opts = {
      kind: proj.kind, kx: proj.dx, ky: proj.dy, knockback: proj.knockback,
      fromProjectile: true, bounced: !!proj.bounced, pierced: proj.hitSet.size > 1, poisoned: proj.poison > 0,
    };
    this.damageEnemy(e, proj.dmg, opts);
    onLegendaryProjectileImpact(this, proj, e);

    if (proj.poison > 0) {
      e.slowT = 2.5;
      e.slowAmt = Math.max(e.slowAmt, 0.25);
      e.poisonT = BASE_POISON_SECONDS + upgradeValue(this.char,'venom');
      e.poisonDps = proj.poison;
      e.poisonTick = 0;
    }


    // The Kera companion picks loot up for you.
    for (const a of this.allies) {
      if (a.kind === 'kera') {
        const d = Math.hypot(a.x - e.x, a.y - e.y);
        if (d < 1.2) { e.damage(2, { kind: 'physical' }); break; }
      }
    }
  }

  enemyAttack(e) {
    if (e.cast) return releaseCast(e);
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
        x: e.x, y: e.y, dx: e.aimX ?? nx, dy: e.aimY ?? ny, speed: 5.2,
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
        if (p.hurt(rand(e.dmgMin, e.dmgMax), e.x, e.y, e.def.name)) p.slowT = 1.6;
      }
    }
  }

  enemyHitPlayer(proj) {
    const p = this.player;
    if (tryGarudaReflect(this, p, proj)) return;
    const dealt=p.hurt(proj.dmg, proj.x, proj.y, proj.sourceName || 'Kutukan');
    if(dealt && proj.drillCast)this.recordHit(proj.drillCast);
  }

  // ── skills ───────────────────────────────────────────────────────────────

  useSkill(p, def, rank, manual) {
    if(p.isPesilat)return castSilat(p,def,rank,manual);
    const st = p.stats;
    const scale = 1 + (rank - 1) * 0.22;
    const aim = { x: p.faceX, y: p.faceY };
    const target = !manual && this.nearestEnemy(p.x, p.y, 12);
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
        const reach = (CLASSES[p.char.cls].base.reach + 0.8)*(1+st.aoePct/100);
        this.breakArea(p,reach);
        this.combatVfx.emit('ring',p.x,p.y,{skill:def.id,angle:Math.atan2(aim.y,aim.x),radius:reach,color:'#eee0c0',life:.38});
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
        const start = {x:p.x,y:p.y};
        const len = 4.2 * scale;
        const steps = 14;
        const struck = new Set();
        for (let i = 0; i < steps; i++) {
          this.moveEntity(p, aim.x * (len / steps), aim.y * (len / steps));
          for (const e of this.enemies) {
            if (e.dead || struck.has(e)) continue;
            if (Math.hypot(e.x - p.x, e.y - p.y) < 1.0) {
              struck.add(e);
              this.damageEnemy(e, rand(st.dmgMin, st.dmgMax) * 1.3 * scale, { kind: 'physical', kx: aim.x, ky: aim.y, knockback: 1.2 });
            }
          }
        }
        this.combatVfx.emit('wake',start.x,start.y,{skill:def.id,angle:Math.atan2(aim.y,aim.x),radius:Math.hypot(p.x-start.x,p.y-start.y),color:'#ffdb98',life:.4});
        p.iframes = Math.max(p.iframes, 12);
        this.fx.dust(pp.x, pp.y, 8);
        break;
      }
      case 'tahan_diri': {
        if(this.trial && (p.char.equipped.offhand?.trialRelic==='garuda' || p.char.runUpgrades.includes('shield_reflect')))this.guardUntil=this.floorT+.25;
        this.combatVfx.emit('ring',p.x,p.y,{skill:def.id,angle:Math.atan2(aim.y,aim.x),radius:1.2,color:'#d8b671',life:.7});
        this.audio.play('equip');
        p.effects.push({ id: 'tahan_diri', t: def.dur, dur: def.dur, mods: def.mods, reflect: def.reflect });
        this.fx.sparks(pp.x, pp.y - 12, 10, '#c8a03c');
        break;
      }
      case 'sabuk_angin': {
        this.breakArea(p,3.2*scale);
        this.combatVfx.emit('ring',p.x,p.y,{skill:def.id,radius:3.2*scale,color:'#dfebe4',life:.6});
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
        this.combatVfx.emit('ring',p.x,p.y,{skill:def.id,radius:1.6,color:'#dc6150',life:.65});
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
        this.decoys.push({ x: p.x + aim.x * 2, y: p.y + aim.y * 2, t: def.decoy, art: CLASSES[p.char.cls].art, char:p.char,faceX:aim.x,faceY:aim.y });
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
        this.combatVfx.emit('rise',p.x,p.y+1,{radius:1.3,color:'#b1e688',life:.55});
        this.audio.play('magic');
        for (let i = 0; i < 2; i++) {
          const ally = {
            kind: 'kera', radius:.19, x: p.x + (i - 0.5) * 1.2, y: p.y + 1,
            t: def.dur, dur: def.dur, cd: 0, frame: i, animT: i*9,faceX:aim.x,faceY:aim.y,
          };
          this.settleEntity(ally);
          if(this.canStand(ally.x,ally.y,ally))this.allies.push(ally);
        }
        break;
      }
      case 'kembang_api': {
        this.audio.play('fire');
        const range = def.cone * scale * (1+st.aoePct/100);
        this.breakArea(p,range,aim,.55);
        this.combatVfx.emit('cone',p.x,p.y,{skill:def.id,radius:range,angle:Math.atan2(aim.y,aim.x),arc:Math.acos(.55),color:ELEMENT_COLORS.fire,life:.6});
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
        this.combatVfx.emit('ring',p.x+aim.x*2.6,p.y+aim.y*2.6,{skill:def.id,radius:def.pool*scale,color:ELEMENT_COLORS.poison,life:.8});
        this.audio.play('poison');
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
          this.combatVfx.emit('bolt',from.x,from.y,{skill:def.id,to:best,color:ELEMENT_COLORS.shock,life:.38});
          hit.add(best);
          this.damageEnemy(best, dmg, { kind: 'shock' });
          this.fx.sparks(this.cam.project(best.x, best.y).x, this.cam.project(best.x, best.y).y - 10, 6, '#c9d4e0');
          from = { x: best.x, y: best.y };
          dmg *= 0.85;
        }
        break;
      }
      case 'jangkar': {
        this.audio.play('spirit');
        for (const e of this.enemies) {
          if (e.dead) continue;
          const d = Math.hypot(e.x - p.x, e.y - p.y);
          if (d > 7) continue;
          this.combatVfx.emit('bolt',p.x,p.y,{skill:def.id,to:e,color:ELEMENT_COLORS.spirit,life:.5});
          e.rootT = def.root;
          // Pull through the same interruption path as other displacements.
          // Otherwise a volley could fire from outside its displayed lanes.
          this.damageEnemy(e, rand(st.dmgMin, st.dmgMax) * 0.7 * scale, {
            kind:'physical', kx:p.x-e.x, ky:p.y-e.y, knockback:d*.18,
          });
        }
        break;
      }
      case 'panggil_penanggalan': {
        this.audio.play('spirit');
        this.combatVfx.emit('ring',p.x,p.y,{skill:def.id,radius:1.9,color:ELEMENT_COLORS.spirit,life:.7});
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
    this.pelita += 1;
    if (this.pelita >= 5) {
      this.pelita = 0;
      p.mana = Math.min(p.stats.maxMana, p.mana + Math.ceil(p.stats.maxMana * 0.25));
      this.combatVfx.emit('impact', p.x, p.y, {radius: 1.4, color: '#ffd68c', life: 0.5});
      this.say('Pelita menyala · +25% Roh', '#ffd68c');
    }
    this.char.kills = (this.char.kills || 0) + 1;
    if (e.isBoss) this.char.bosses = (this.char.bosses || 0) + 1;
    if(e.type===KUM && !this.practice)this.app.analytics?.event('giant_defeated',this.char,this.depth);

    const px = this.cam.project(e.x, e.y).x;
    const py = this.cam.project(e.x, e.y).y;
    this.fx.blood(px, py - 10, 18);
    this.fx.decal(e.x, e.y, randInt(4, 8));
    this.fx.shake(e.isBoss ? 6 : 2);
    this.audio.play('die');

    if(this.trial){
      trialKill(this);
      if(this.hunt && !this.hunt.target.dead && ++this.sealKills===10){
        this.routeStop=null;
        this.say(getLanguage()==='en'?'Seal broken · Find the stairs':'Segel pecah · Cari tangga','#8affed');
        this.audio.play('treasure');
      }
    }
    onBlessingKill(this, e);
    if (p.stats.lifeOnKill > 0) p.heal(p.stats.lifeOnKill);

    // A ranged kill can precede aggro. The first victory still earns a seal.
    const {encounters,defeated}=this.app.data;
    if(defeated && !defeated.includes(e.type)) {
      if(!encounters.includes(e.type))encounters.push(e.type);
      defeated.push(e.type);
      if(!e.isBoss)this.app.persist();
    }
    if (e.isBoss && this.trial && this.depth===5)return;
    if (e.isBoss) awardRelic(this, e);
    else claimHunt(this,e);

    // Fan the two magnetic pickups to the sides of the equipment. Both
    // rendering paths and the magnet use the same walkable landing point.
    const spread=e.isBoss?.72:.49;
    const landing=(side)=>{
      for(let k=spread;k>.1;k*=.5){
        const x=e.x+k*side,y=e.y-k*side;
        if(this.canStand(x,y))return {x,y};
      }
      return {x:e.x,y:e.y};
    };
    // Experience shard.
    this.pickups.push(new Pickup(this, { fresh:true, ...landing(1), kind: 'xp', value: e.xpValue }));

    // Gold.
    const g = Math.round(rand(e.def.gold[0], e.def.gold[1]) * (1 + p.stats.goldBonus / 100));
    if (g > 0) this.pickups.push(new Pickup(this, { fresh:true, ...landing(-1), kind: 'gold', value: g }));

    // Item drop.
    const luck = p.stats.luck || 0;
    const chance = 0.14 + luck / 400 + (e.isChampion ? 0.5 : 0) + (e.isBoss ? 1 : 0);
    if (Math.random() < chance) {
      const drop = generateDrop(this.depth, Math.random, this.char.cls);
      if (drop) this.pickups.push(new Pickup(this, { fresh:true, x: e.x, y: e.y, kind: 'item', item: drop }));
    }
  }

  collect(pick) {
    const ch = this.char;
    if (pick.kind === 'gold') {
      ch.gold = (ch.gold || 0) + pick.value;
      const last=this.goldGain;
      this.goldGain={at:this.floorT,value:pick.value+(last && this.floorT-last.at<.72?last.value:0)};
      this.audio.play('coin');
    } else if (pick.kind === 'xp') {
      this.gainXp(pick.value);
      this.audio.play('pickup');
    } else if (pick.kind === 'item') {
      if (ch.inv.length < 20) {
        ch.inv.push(pick.item);
        this.audio.play(pick.item.rarity==='putih' ? 'equip' : 'treasure');
        this.say('Didapat: ' + itemName(pick.item), RARITY_COLOR[pick.item.rarity] || '#cfc4a0');
      } else {
        this.say('Lumbung penuh (20/20).');
        return false;
      }
    }
    this.combatVfx.emit('gather',this.player.x,this.player.y,{radius:.75,color:pick.color || '#efcc82',life:.32});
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
      ensureProgression(ch);
      const p = this.player;
      p.refreshStats();
      p.hp = p.stats.maxHp;
      p.mana = p.stats.maxMana;
      this.audio.play('levelup');
      this.audio.hero?.(ch,'level');
      this.say('Naik ke level ' + ch.level + '!', '#f0d070');
      this.combatVfx.emit('rise',p.x,p.y,{radius:1.8,color:'#ffdc85',life:.9});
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
    if(this.trial)return endTrial(this,false);
    if (this.deathSummary) return;
    const ch = this.char;
    // The Kraton gate can take a hero directly to their next unexplored floor.
    const deepest = Math.max(ch.deepest || 0, this.depth);
    const run = {
      cls: ch.cls, gender: ch.gender==='female'?'female':'male', name: ch.name, deepest,
      kills: ch.kills || 0, bosses: ch.bosses || 0, gold: ch.gold || 0,
      time: ch.time || 0, clean: !ch.died, level:ch.level,
      lastHit:this.lastHit, dodges:ch.perfectDodges||0,
      record:deepest>(this.app.data.settings.bestFloor||0),
    };
    this.deathSummary = {...run, cause:this.lastDamageSource || 'Makhluk Kadhaton', upgrades:[...ch.runUpgrades]};
    if(!this.practice)this.app.analytics?.event('hero_defeated',ch,this.depth);
    this.app.recordRun(this.deathSummary);
    if (!this.app.interface?.available) this.app.go('title');
  }

  nextFloor() {
    if (this.pendingFloor || this.kumRoom) return;
    if(this.trial){
      if(this.trial.phase || this.player.dead || this.depth===5)return;
      if(this.hunt && !this.hunt.target.dead && this.sealKills<10){
        if(this.floorT>=(this.sealWarning||0)){
          this.sealWarning=this.floorT+2;
          selectRoute(this,'hunt');
          this.say(getLanguage()==='en'?'Sealed · Hunt the marked foe or defeat 10':'Terkunci · Buru sasaran atau kalahkan 10 musuh','#ffe2a1');
        }
        return;
      }
      claimObjectiveReward(this,this.depth);
      this.trial.phase=this.depth===1?'route':'event';
      checkpoint(this);
      return;
    }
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
    this.enterFloor(completed);
  }

  enterFloor(completed) {
    this.floor = generateFloor(this.depth, this.seed);
    this.player.x = this.floor.entrance.x + 0.5;
    this.player.y = this.floor.entrance.y + 0.5;
    this.cam.x = this.player.x;
    this.cam.y = this.player.y;
    this.spawnFloor();
    this.app.persist();
    if(!this.practice && !this.trial){
      this.app.analytics?.event('floor_cleared',this.char,completed);
      this.app.analytics?.event('floor_entered',this.char,this.depth);
    }
    this.audio.play('descend');
    this.audio.setMusic('dungeon', this.floor.kind === 'lord' ? 2 : 1, this.floor.biome.id);
    this.say('Lantai ' + this.depth + ' — ' + (ZONE_LORE[this.floor.biome.id]?.name || this.floor.biome.name));
    this.pendingFloor = false;
  }

  // ── update ───────────────────────────────────────────────────────────────

  update(input) {
    if(this.trial?.phase)return;
    // A fresh input cancels the two-frame impact pause.
    if(this.hitStop>0){
      if(!input.clicked && !input.justPressed.size){this.hitStop--;return;}
      this.hitStop=0;
    }
    const dt = 1 / 60;
    this.combatVfx.update(dt);

    if (input.mouse.inside && (input.clicked || input.mouse.x !== this.lastMouseX || input.mouse.y !== this.lastMouseY)) {
      this.lastMouseMove = performance.now();
      this.lastMouseX = input.mouse.x;
      this.lastMouseY = input.mouse.y;
    }

    if (this.deathT > 0) {
      this.deathT += dt * 60;
      this.fx.update();
      if (this.deathT > 110) this.finishDeath();
      return;
    }

    if (this.pendingFloor || this.char.pendingUpgrade && this.app.interface?.available) return;

    // Panels toggle.
    if (input.pressed('map')) {
      if (this.showInv) this.showInv=false;
      else {
        this.showMap=!this.showMap;
        if(this.showMap)input.cancelSticks?.();
      }
    }
    if (input.pressed('inventory')) this.showInv = !this.showInv;
    if (input.pressed('menu')) {
      if(this.showMap){this.showMap=false;return;}
      if(this.kumRoom){
        this.say(getLanguage()==='en'?'Defeat Kumbookarno to break the seal':'Kalahkan Kumbookarno untuk membuka segel','#ffb072');
        return;
      }
      if(this.trial){this.trial.phase='pause';return;}
      this.app.go('hub');
      return;
    }

    if (this.showMap || this.showInv) {
      if(this.showMap && !this.showInv)updateChart(this,input);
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
    advanceEnvironment(this,dt);
    if (this.messageT > 0) this.messageT--;
    if (this.relicNotice && (this.relicNotice.time -= dt) <= 0) this.relicNotice = null;
    this.perfectDodgeT = Math.max(0, this.perfectDodgeT - dt);
    this.char.time = (this.char.time || 0) + dt;

    if (input.pressed('potion') || input.pressed('belt1')) this.drink('obat');
    if (input.pressed('interact')) {
      if (this.canDescend()) return this.nextFloor();
      if(this.nearbyDroppedItem())this.recoverDroppedItem();
      else this.drinkTirta();
    }
    if (input.pressed('belt2')) this.drink('bai');
    this.player.update(input, dt);
    if(this.kumPlan && !this.app.pending)this.awakenGiant();
    // A strike occupies a single simulation frame, even during a long burst.
    const frame=Math.round(this.floorT*60);
    if(frame%3===0)for(const h of this.hazards){
      if((frame/3+h.offset)%PERIOD===0 && insideHazard(h,this.player))
        this.player.hurt(hazardDamage(this.player.stats.maxHp),h.x,h.y,HAZARDS[h.type].name);
    }
    this.player.slowT = Math.max(0, (this.player.slowT || 0) - dt);

    // Only simulate what the player can plausibly see or hear. A deep floor
    // holds well over a hundred creatures and updating every one of them each
    // frame is the single easiest way to lose the 60fps budget.
    const p = this.player;
    this._enemyStep=true;
    for (const e of this.enemies) {
      if (!e.dead && e.poisonT>0) { e.poisonT-=dt; e.poisonTick=(e.poisonTick||0)+dt; if(e.poisonTick>=0.5){ e.poisonTick-=0.5; e.damage(e.poisonDps*0.5,{kind:'poison'}); } }
      if (Math.abs(e.x - p.x) > ACTIVE_RANGE || Math.abs(e.y - p.y) > ACTIVE_RANGE) continue;
      if(this.kumRoom && !e.dead && e.type!==KUM && !insideKum(this.kumRoom,e)){
        // An outside pursuer cannot follow or fire through a sealed gate.
        e.state=e.anim='idle';e.wind=0;e.cast=null;e.leapHeight=0;
        continue;
      }
      // If knockback carries the active area beyond the snapshot, disable
      // it before an unindexed creature could move or blink into range.
      const pack=this.creaturePack;
      if(pack?.tick===this.floorT && (e.x<pack.left || e.x>pack.right ||
        e.y<pack.top || e.y>pack.bottom))this._enemyStep=false;
      e.update(dt);
    }
    this._enemyStep=false;
    for (const pr of this.projectiles) if(!pr.dead) pr.update(dt);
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
        if (a.dmg && a.cd <= 0) {
          const target = this.nearestEnemy(a.x,a.y,5);
          a.cd = target ? 1 : .2;
          if (target) {
            this.combatVfx.emit('bolt',a.x,a.y,{tx:target.x,ty:target.y,color:'#8affed',life:.22});
            this.audio.play('spirit');
            target.damage(a.dmg,{kind:'spirit',isProc:true});
          }
        }
      } else {
        a.anim=a.cd>.68?'attack':'idle';
        const e = this.nearestEnemy(a.x, a.y, 8);
        if (e) {
          const dx = e.x - a.x, dy = e.y - a.y;
          const len = Math.hypot(dx, dy) || 1;
          a.faceX=dx/len;a.faceY=dy/len;
          if(a.anim!=='attack')a.anim='walk';
          this.moveEntity(a, (dx / len) * 2.2 * dt, (dy / len) * 2.2 * dt);
          if (a.cd <= 0 && len < 5) {
            a.cd = 0.9;
            a.anim='attack';
            this.combatVfx.emit('dart',a.x,a.y,{to:e,life:.16,color:'#ebd294'});
            e.damage(a.dmg ?? (3 + this.depth * 0.6), { kind: 'physical' });
          }
        }else{
          // An idle companion yields when its owner approaches a narrow passage.
          const dx=a.x-this.player.x,dy=a.y-this.player.y,d=Math.hypot(dx,dy);
          if(d>0 && d<.85 && dx*this.player.faceX+dy*this.player.faceY>0){
            this.moveEntity(a,dx/d*3.2*dt,dy/d*3.2*dt);
            a.anim='walk';
          }
        }
      }
      // The Kera picks up loot.
      if (a.kind === 'kera') {
        for (const pk of this.pickups) {
          if (pk.dead || pk.manualPickup || pk.blockedBagSize != null) continue;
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

    this.hud.update(this, dt);

    // Measure the camera delta once for every transient particle.
    const before = this.cam.project(p.x,p.y,this._scratch);
    // Lead toward the opponent enough to see the start of each move.
    // Keep the hero inside the central third, even during a long dash.
    const boss=this.hud.activeElite;
    const lead=boss?.isBoss && !boss.dead && !this.app.data.settings.reducedMotion
      ? Math.min(.34,2.3/(Math.hypot(boss.x-p.x,boss.y-p.y)||1)) : 0;
    this.cam.x += (p.x+(lead?(boss.x-p.x)*lead:0)-this.cam.x)*.14;
    this.cam.y += (p.y+(lead?(boss.y-p.y)*lead:0)-this.cam.y)*.14;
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
    const after = this.cam.project(p.x,p.y,this._scratch2);
    this.fx.update(after.x-before.x,after.y-before.y);

    // A dodge or a knockback onto the stairs must not end an active duel.
    if (p.dead) return this.die();
    if(this.trial && this.depth===5){
      if(!this.enemies.some(e=>e.isBoss && !e.dead))endTrial(this,true);
      return;
    }
    if (this.nearStairs(.8) && !this.engagedLord()) this.nextFloor();
  }

  nearStairs(reach) {
    const st=this.floor.stairs;
    return (this.player.x-st.x-.5)**2+(this.player.y-st.y-.5)**2 < reach*reach;
  }

  engagedLord() {
    return this.floor.kind==='lord' && this.enemies.some(e=>e.isBoss && !e.dead && e.state!=='idle');
  }

  // Context action for keyboard, controller and touch. Ordinary floors and
  // defeated lords retain automatic descent. Practice cannot enter a floor.
  canDescend() {
    return !this.trial && !this.kumRoom && !this.practice && !this.pendingFloor && !this.player.dead && !this.showMap &&
      !this.showInv && !this.char.pendingUpgrade && this.nearStairs(1.1) && this.engagedLord();
  }

  // ── draw ─────────────────────────────────────────────────────────────────

  draw(ctx) {
    const f = this.floor;
    const gpu = templeRenderer();
    this.cam.zoom = gpu && !gpu.gl.isContextLost() ? 1.65 : 1;
    this.cam.canvasScale=1;
    frameGiant(this);
    if (gpu?.render(ctx, f, this.cam, this.player, this.floorT, this)) {
      this.rendererName = 'WebGL';
      giantEffects(ctx,this);
      drawBiomeAir(ctx,this);
      this.fx.drawParticles(ctx);
      this.combatVfx.draw(ctx,this.cam,this.app.data.settings,true);
      drawHeroCastArt(ctx,this);
      drawForestCasts(ctx,this);
      drawDropLight(ctx,this);
      drawFarewell(ctx,this);
    }else{
      // Keep the fallback painter in native tile units. Only the world is
      // enlarged. Interface controls, safe insets and type stay at 1:1.
      this.rendererName='Canvas';
      const scale=this.cam.canvasScale=1.48;
      ctx.save();
      ctx.translate(W*.5,H*.5);ctx.scale(scale,scale);ctx.translate(-W*.5,-H*.5);
      this.drawCanvas(ctx,f);
      giantEffects(ctx,this);
      drawBiomeAir(ctx,this);
      this.combatVfx.draw(ctx,this.cam,this.app.data.settings,false);
      drawHeroCastArt(ctx,this);
      drawForestCasts(ctx,this);
      drawDropLight(ctx,this);
      drawFarewell(ctx,this);
      ctx.restore();
    }
    drawFractures(ctx,this);
    drawEruptions(ctx,this,text);
    ctx.save();
    const scale=this.cam.canvasScale;
    if(scale!==1){
      ctx.translate(W*.5,H*.5);ctx.scale(scale,scale);ctx.translate(-W*.5,-H*.5);
    }
    this.fx.drawNumbers(ctx,text);
    ctx.restore();
    this.drawCombatOverlay(ctx);
  }

  // Cache the static masonry in a small overscanned window. Actors, marks,
  // water and lighting still update every frame. Repaint on artwork arrival.
  drawPaving(ctx,f) {
    const origin=this.cam.project(0,0,this._scratch);
    const cache=this.paving ||= {canvas:makeCanvas((W+128)*2,(H+128)*2)};
    if(cache.floor!==f || cache.art!==environment ||
       Math.abs(origin.x-cache.x)>60 || Math.abs(origin.y-cache.y)>60){
      cache.floor=f;cache.art=environment;
      cache.x=Math.round(origin.x);cache.y=Math.round(origin.y);
      const g=cache.canvas.getContext('2d');
      g.setTransform(2,0,0,2,128,128);
      g.clearRect(-64,-64,W+128,H+128);
      for(let y=0;y<f.h;y++)for(let x=0;x<f.w;x++){
        if(f.tiles[y*f.w+x]!==FLOOR)continue;
        const px=cache.x+(x-y)*TILE_W/2,py=cache.y+(x+y+1)*TILE_H/2;
        if(px< -74 || py< -69 || px>W+74 || py>H+69)continue;
        drawFloor(g,f.biome.tile,x,y,px,py);
      }
    }
    ctx.drawImage(cache.canvas,origin.x-cache.x-64,origin.y-cache.y-64,W+128,H+128);
  }

  drawCanvas(ctx,f) {
    const court=this.canvasCourt ||= new CanvasCourt(f);
    court.begin(ctx,this.cam);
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

    // The fallback magnifies the world around screen centre. Cull the
    // hidden margins before queuing tile draws, retaining lifted wall faces.
    const insetX=W*.5*(1-1/this.cam.canvasScale);
    const insetY=H*.5*(1-1/this.cam.canvasScale);
    for (let y = r.minY; y <= r.maxY; y++) {
      for (let x = r.minX; x <= r.maxX; x++) {
        const t = f.tiles[y * f.w + x];
        if (t !== WALL) continue;
        const p = this.cam.project(x + 0.5, y + 0.5, this._scratch);
        if (p.x < insetX-TILE_W/2 || p.x > W-insetX+TILE_W/2) continue;
        if (p.y < insetY-TILE_H/2 || p.y > H-insetY+TILE_H/2+WALL_H) continue;
        const it = take();
        it.d = x + y; it.kind = 'tile'; it.x = x; it.y = y; it.t = t;
        it.p.x = p.x; it.p.y = p.y;
        list.push(it);
      }
    }
    // Props.
    for (const pr of f.props) {
      if (pr.kind==='bones' || !isFloorAt(f, pr.x, pr.y)) continue;
      if (pr.x < r.minX || pr.x > r.maxX || pr.y < r.minY || pr.y > r.maxY) continue;
      const p = this.cam.project(pr.x + 0.5, pr.y + 0.5, this._scratch);
      if (p.x < -TILE_W / 2 || p.x > W + TILE_W / 2) continue;
      if (p.y < -TILE_H * 2 || p.y > H + TILE_H / 2) continue;
      const it = take();
      it.d = pr.x + pr.y + 0.01; it.kind = 'prop'; it.prop = pr;
      it.p.x = p.x; it.p.y = p.y;
      list.push(it);
    }
    if(court.near)for(const s of f.sentinels || []){
      const it=take();
      it.d=s.x+s.y+.01;it.kind='sentinel';
      this.cam.project(s.x+.5,s.y+.5,it.p);
      list.push(it);
    }
    if(this.tirta){
      const spring=this.tirta;
      const it=take();
      it.d=spring.x+spring.y-.15;it.kind='tirta';
      this.cam.project(spring.x,spring.y,it.p);
      list.push(it);
    }
    // Torches.
    for (const t of f.torches) {
      if (!f.tiles[t.y*f.w+t.x]) continue;
      if (t.x < r.minX || t.x > r.maxX || t.y < r.minY || t.y > r.maxY) continue;
      const p = this.cam.project(t.x + 0.5, t.y + 0.5, this._scratch);
      // Include the flame and rising sparks when clipping a tall brazier.
      if (p.x < insetX-16 || p.x > W-insetX+16) continue;
      if (p.y < insetY-8 || p.y > H-insetY+56) continue;
      const it = take();
      // Two neighbouring wall faces share the torch's vertical seam.
      // Paint after both halves, still behind the next row of actors.
      it.d = t.x + t.y + 1.02; it.kind = 'torch';it.x=t.x;it.y=t.y;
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

    this.drawPaving(ctx,f);
    drawBiomeDetails(ctx,f,this.cam,this.floorT,this.app.data.settings,this.player);
    court.seal(ctx,this);
    this.fx.drawDecals(ctx, this.cam);
    visibleVents(this);
    this.drawTelegraphs(ctx);
    const heroScreen=this.cam.project(this.player.x,this.player.y,this._heroScreen ||= {});
    for (const it of list) {
      switch (it.kind) {
        case 'tile':
          if (it.t === WALL) {
            const hides= Math.abs(it.p.x-heroScreen.x)<30 && it.p.y>heroScreen.y-5 && it.p.y<heroScreen.y+WALL_H;
            ctx.globalAlpha=hides?0.22:1;
            if(court.local(it.x,it.y)){
              ctx.save();ctx.translate(it.p.x,it.p.y);ctx.scale(1,.55);
              drawWall(ctx,biome,it.x,it.y,0,4);ctx.restore();
            }else drawWall(ctx, biome, it.x, it.y, it.p.x, it.p.y);
            if(f.biome.id==='hutan_larangan')drawBank(ctx,f,it.x,it.y,it.p.x,it.p.y);
            if(f.breakables?.has(it.y*f.w+it.x)){
              ctx.save();ctx.translate(it.p.x,it.p.y-WALL_H);
              const shift=(it.x*7+it.y*3)%5-2;
              ctx.beginPath();ctx.moveTo(-6,-1);ctx.lineTo(shift,-1);ctx.lineTo(shift-1,1);
              ctx.lineTo(3,2);ctx.lineTo(2+shift,7);ctx.lineTo(4,12);
              ctx.moveTo(2+shift,7);ctx.lineTo(1,8);ctx.lineTo(-2,7);
              ctx.strokeStyle='#21110a';ctx.lineWidth=2;ctx.stroke();
              ctx.strokeStyle='#bc703b';ctx.lineWidth=.6;ctx.stroke();ctx.restore();
            }
            ctx.globalAlpha=1;
          }
          break;
        case 'prop':
          drawPropAt(ctx, it.prop.kind, it.p.x, it.p.y);
          break;
        case 'sentinel':
          court.stand(ctx,it.p,true);
          break;
        case 'torch': {
          if(court.local(it.x,it.y) && court.stand(ctx,it.p,false,this.floorT,this.app.data.settings,it.x*2.37+it.y*5.18))break;
          const base=it.p.y+TILE_H/2;
          drawPropAt(ctx, 'torch', it.p.x, base);
          const seed=it.x*2.371+it.y*5.183;
          brazierFire(ctx,it.p.x,base-19,this.floorT,seed,this.app.data.settings);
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
        case 'tirta':
          drawTirta(ctx,it.p.x,it.p.y,this.tirtaSpent);
          break;
        case 'enemy':
          if(it.e.type==='kumbookarno')paintGiant(ctx,it.e,this.cam,this.floorT);
          else it.e.draw(ctx, this.cam);
          break;
        case 'ally': {
          const a = it.a;
          const p = this.cam.project(a.x, a.y, this._scratch);
          drawFootShadow(ctx, 'penanggalan', p.x, p.y);
          drawCell(ctx,a.kind,a.anim||'idle',a.frame,p.x,p.y,false,{x:a.faceX??1,y:a.faceY??0},a);
          break;
        }
        case 'decoy': {
          const p = this.cam.project(it.dc.x, it.dc.y, this._scratch2);
          ctx.globalAlpha = 0.45;
          drawCell(ctx,it.dc.art,'idle',0,p.x,p.y,false,{x:it.dc.faceX,y:it.dc.faceY},it.dc);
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
    this.lighting.begin(court.near?'#787687':this.ambientColour());
    if(court.near)this.lighting.add(court.p.x,court.p.y,132,court.sky,.52);
    const lightOwner=this.watching||this.player;
    const pp = this.cam.project(lightOwner.x, lightOwner.y, this._scratch);
    this.lighting.add(pp.x, pp.y - 10, 118 + 8 * this.pelita, 'rgba(255,196,132,0.62)', 1);
    for (const t of f.torches) {
      if (t.x < r.minX - 2 || t.x > r.maxX + 2 || t.y < r.minY - 2 || t.y > r.maxY + 2) continue;
      const tp = this.cam.project(t.x + 0.5, t.y + 0.5, this._scratch2);
      const ph = (this.app.data.settings.reducedMotion?0:this.floorT * 7) + t.x*2.371+t.y*5.183;
      const c = torchColor(ph);
      if(court.local(t.x,t.y))this.lighting.add(tp.x,tp.y-23,55,court.tint,.49);
      else this.lighting.add(tp.x, tp.y+TILE_H/2-21, 90, c + '0.9)', 1);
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
    drawSorcery(ctx,this.cam,this);
    court.atmosphere(ctx,this.cam,this.floorT,this.app.data.settings);
  }

  drawCombatOverlay(ctx) {
    vignette(ctx, 0.40);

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
    drawHunt(ctx,this);
    drawAim(ctx,this);
    this.hud.draw(ctx,this);
    if (this.relicNotice) drawRelicNotice(ctx,this.relicNotice);
    if (this.showMap) this.drawBigMap(ctx);
    drawTouchStick(ctx,this.app.input);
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

  mapDirections() { return routeDescription(this); }

  drawBigMap(ctx) {
    drawFloorChart(ctx,this);
  }

  canDrinkTirta() {
    const p=this.player,s=this.tirta;
    return !!s && !this.tirtaSpent && !p.dead && !this.practice && !this.showInv && !this.showMap &&
      !this.char.pendingUpgrade && Math.hypot(p.x-s.x,p.y-s.y)<1.6 &&
      (p.hp<p.stats.maxHp || p.mana<p.stats.maxMana);
  }

  drinkTirta() {
    if(!this.canDrinkTirta())return false;
    const p=this.player;
    p.heal(Math.ceil(p.stats.maxHp*.3));
    p.mana=Math.min(p.stats.maxMana,p.mana+Math.ceil(p.stats.maxMana*.3));
    (this.char.tirtaFloors ||= []).push(this.depth);
    this.tirtaSpent=true;
    this.combatVfx.emit('gather',p.x,p.y,{color:'#9aefdb',life:.55});
    this.audio.play('tirta');
    this.say('Tirta memulihkan Darah dan Roh.','#b3efda');
    this.app.persist();
    return true;
  }

  drink(kind) {
    const def=CONSUMABLES[kind], p=this.player;
    if(!def || !(this.char.potions[kind]>0)) {this.say('Obat habis.');return false;}
    if(kind==='obat' && p.hp>=p.stats.maxHp || kind==='bai' && p.mana>=p.stats.maxMana)return false;
    if(kind==='obat')p.heal(def.amount);else p.mana=Math.min(p.stats.maxMana,p.mana+def.amount);
    this.combatVfx.emit('rise',p.x,p.y,{radius:.8,color:kind==='obat'?'#83e3a0':'#85d5ff',life:.58});
    this.char.potions[kind]--;this.audio.play('potion');this.app.persist();return true;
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
    drawVents(ctx,this);
    for(const e of this.enemies) {
      if(!showMark(e))continue;
      const atk=e.def.attack;
      const progress=clamp(1-e.wind/(e.cast?.windup ?? atk.windup),0,1);
      if(e.type==='kumbookarno'){
        giantWarning(ctx,this,e,progress);
        continue;
      }
      if(e.cast) {
        drawCast(ctx,this.cam,e,progress,this._scratch);
        continue;
      }
      const p=this.cam.project(e.x,e.y,this._scratch);
      const zoom=this.cam.zoom;
      const color={melee:'#ffc080',ranged:'#ff9677',drain:'#eaa5ff',immobilise:'#9fdedb'}[atk.type];
      ctx.save();
      ctx.strokeStyle=color;
      ctx.lineWidth=1;
      ctx.fillStyle='rgba(40,15,20,.20)';
      ctx.beginPath();
      if(atk.type==='ranged') {
        const length=e.aimDistance ?? 1;
        const target=this.cam.project(e.x+(e.aimX??e.faceX)*length,e.y+(e.aimY??e.faceY)*length);
        ctx.moveTo(p.x,p.y);ctx.lineTo(target.x,target.y);ctx.stroke();
        // Converging sight corners show the instant the committed shot releases.
        const r=(3+4*(1-progress))*zoom;
        ctx.beginPath();
        for(const x of [-1,1])for(const y of [-1,1]){
          ctx.moveTo(target.x+x*r*.5,target.y+y*r);
          ctx.lineTo(target.x+x*r,target.y+y*r);
          ctx.lineTo(target.x+x*r,target.y+y*r*.5);
        }
        ctx.stroke();
      } else {
        const radius=atk.range+(atk.type==='melee'?.5:.6);
        const rx=radius*14.142*zoom, ry=radius*7.071*zoom;
        ctx.ellipse(p.x,p.y,rx,ry,0,0,Math.PI*2);ctx.fill();ctx.stroke();
        // The fixed rim marks reach; the thicker segment counts down to contact.
        ctx.lineWidth=2;
        ctx.beginPath();
        ctx.ellipse(p.x,p.y,rx,ry,0,-Math.PI/2,-Math.PI/2+progress*Math.PI*2);
        ctx.stroke();
        if(atk.type==='immobilise' || atk.type==='drain'){
          ctx.beginPath();
          for(const sign of [-1,1]){
            const edge=p.x+rx*sign;
            ctx.moveTo(edge-sign*4,p.y-3);
            ctx.lineTo(edge-sign*(atk.type==='drain'?8:4),p.y);
            ctx.lineTo(edge-sign*4,p.y+3);
          }
          ctx.stroke();
        }
      }
      ctx.restore();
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
