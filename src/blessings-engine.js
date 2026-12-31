// DIOBLO — Loka Kadhaton · Phase 2 blessing, synergy & gameplay event engine.
// Bounded, deterministic, allocation-conscious, zero external dependencies.

import { BLESSINGS_V2, SYNERGIES, getBlessingDef, classBlessingPool } from './data/blessings-v2.js';
import { mulberry32 } from './dungeon.js';
import { Projectile } from './entities/projectile.js';

// Hard safety caps to guarantee zero infinite loops or runaway projectile storms.
export const SYNERGY_CAPS = {
  maxRecursionDepth: 1,
  maxProjectilesPerShot: 5,
  maxSplitChildren: 2,
  maxSplitDepth: 1,
  maxTempSpirits: 3,
  maxEventLog: 64,
};

// Lightweight gameplay event bus documented in docs/PHASE2-GAMEPLAY-CONTRACT.md.
// Neon art/UI/audio teams can subscribe via game.onGameplayEvent or read game.gameplayEvents.
export function emitGameplayEvent(game, type, payload) {
  if (!game) return;
  const log = (game.gameplayEvents ||= []);
  const evt = { ...payload, type, t: game.floorT || 0 };
  log.push(evt);
  if (log.length > SYNERGY_CAPS.maxEventLog) log.shift();
  if (typeof game.onGameplayEvent === 'function') game.onGameplayEvent(evt);
}

export function isValidBlessing(cls, id) {
  return !!getBlessingDef(cls, id);
}

export function blessingText(cls, id, en) {
  const def = getBlessingDef(cls, id);
  if (!def) return [id, ''];
  return [def.name[en ? 1 : 0], def.desc[en ? 1 : 0]];
}

export function blessingInfo(cls, id, en) {
  const def = getBlessingDef(cls, id);
  if (!def) return null;
  return {
    id: def.id,
    cat: def.cat,
    rarity: def.rarity,
    tags: def.tags,
    name: def.name[en ? 1 : 0],
    desc: def.desc[en ? 1 : 0],
  };
}

// Collects all active tags from blessings + equipped legendary items.
export function activeTags(char) {
  const tags = new Set();
  const list = char?.runUpgrades || [];
  for (let i = 0; i < list.length; i++) {
    const def = getBlessingDef(char.cls, list[i]);
    if (!def) continue;
    for (let j = 0; j < def.tags.length; j++) tags.add(def.tags[j]);
  }
  const eq = char?.equipped;
  if (eq) {
    const w = eq.weapon?.legendary || eq.weapon?.trialRelic;
    const o = eq.offhand?.legendary || eq.offhand?.trialRelic;
    if (w === 'keris_naga_sasra' || w === 'naga') tags.add('fire');
    if (w === 'tombak_guntur') tags.add('lightning');
    if (w === 'busur_alas_purwo') { tags.add('pierce'); tags.add('multishot'); }
    if (w === 'tongkat_nyai_roro_kidul') { tags.add('elemental'); tags.add('spirit'); }
    if (o === 'tameng_garuda' || o === 'garuda') { tags.add('retaliate'); tags.add('shield'); }
  }
  return tags;
}

export function activeSynergies(char) {
  const tags = activeTags(char);
  const out = [];
  for (let i = 0; i < SYNERGIES.length; i++) {
    const s = SYNERGIES[i];
    let ok = true;
    for (let j = 0; j < s.requiresTags.length; j++) {
      if (!tags.has(s.requiresTags[j])) { ok = false; break; }
    }
    if (ok) out.push(s);
  }
  return out;
}

export function hasBlessing(char, id) {
  return !!(char?.runUpgrades && char.runUpgrades.includes(id));
}

// Seeded deterministic 3-card blessing draft with class identity, category variety,
// and synergy weighting. Keeps Phase 1 invariant: 3 distinct unpicked IDs.
export function draftBlessings(trial, count = 3) {
  const ch = trial.hero;
  const picked = ch.runUpgrades || [];
  const all = classBlessingPool(ch.cls).filter(id => !picked.includes(id));
  if (all.length <= count) return all.slice(0, count);

  const stageSalt = (ch.floor || 1) * 0x9e3779b1 + picked.length * 0x85ebca6b;
  const rng = mulberry32((trial.seed ^ 0x2154 ^ stageSalt) >>> 0);
  const ownedTags = activeTags(ch);
  const depth = ch.floor || 1;

  // Score candidates: favor class-defining cards on stage 1, synergy-completers later,
  // and legendary/cursed offers from stage 2+.
  const scored = all.map(id => {
    const def = getBlessingDef(ch.cls, id);
    let w = 10;
    if (def.cls === ch.cls) w += picked.length === 0 ? 14 : 6;
    if (def.cat === 'legendary') w = depth >= 4 ? 8 : 3;
    if (def.cat === 'cursed') w = depth >= 2 ? 7 : 3;
    // Boost if this card completes a synergy with an already-owned tag.
    for (let i = 0; i < SYNERGIES.length; i++) {
      const syn = SYNERGIES[i];
      const hasOne = syn.requiresTags.some(t => ownedTags.has(t));
      const completes = hasOne && syn.requiresTags.some(t => !ownedTags.has(t) && def.tags.includes(t));
      if (completes) w += 12;
    }
    return { id, def, w };
  });

  const chosen = [];
  const usedCats = new Set();
  // Guarantee at least 1 class-specific blessing when available.
  const classPool = scored.filter(x => x.def.cls === ch.cls);
  if (classPool.length) {
    const pick = weightedPick(classPool, rng);
    chosen.push(pick.id);
    usedCats.add(pick.def.cat);
  }
  while (chosen.length < count) {
    const rem = scored.filter(x => !chosen.includes(x.id));
    if (!rem.length) break;
    // Prefer distinct categories when possible for meaningful build tension.
    const diverse = rem.filter(x => !usedCats.has(x.def.cat));
    const pool = diverse.length ? diverse : rem;
    const pick = weightedPick(pool, rng);
    chosen.push(pick.id);
    usedCats.add(pick.def.cat);
  }
  return chosen;
}

function weightedPick(list, rng) {
  let total = 0;
  for (let i = 0; i < list.length; i++) total += list[i].w;
  let r = rng() * total;
  for (let i = 0; i < list.length; i++) {
    r -= list[i].w;
    if (r <= 0) return list[i];
  }
  return list[list.length - 1];
}

// Aggregate passive stat bonuses from run blessings into charStats().
export function applyBlessingStats(char, out) {
  const list = char?.runUpgrades;
  if (!list || !list.length) return;
  for (let i = 0; i < list.length; i++) {
    const def = getBlessingDef(char.cls, list[i]);
    if (!def?.mods) continue;
    const m = def.mods;
    if (m.critChance) out.critChance += m.critChance;
    if (m.critDamage) out.critDamage += m.critDamage;
    if (m.moveSpeedPct) out.moveSpeed += m.moveSpeedPct;
    if (m.manaCostPct && def.id!=='thrift') out.manaCost = Math.min(60, out.manaCost + m.manaCostPct);
    if (m.cdrPct) out.cdr = Math.min(60, out.cdr + m.cdrPct);
    if (m.atkSpeedPct) out.atkSpeed += m.atkSpeedPct;
  }
}

function missingHealthSteps(p) {
  const max=p.stats.maxHp;
  return max>0 ? Math.floor(10*Math.max(0,max-p.hp)/max) : 0;
}

export function blessingAttackSpeed(p) {
  return p.char.runUpgrades?.includes('berserker_stance') ? 1+.04*missingHealthSteps(p) : 1;
}

// Damage multiplier applied in game.damageEnemy().
export function blessingDamageMult(game, enemy) {
  const ch = game.char;
  const p = game.player;
  const list = ch?.runUpgrades;
  let bonus = game.trial?.route === 'wild' ? 0.35 : 0;
  if (game.trial?.pact) bonus += 0.30;
  if (game.trial?.challengeDmgBonus) bonus += game.trial.challengeDmgBonus;
  if (p.nextStrikeEmpower > 0) {
    bonus += p.nextStrikeEmpower;
    p.nextStrikeEmpower = 0;
  }
  if (!list || !list.length) return 1 + bonus;

  const hpFrac = p.stats.maxHp > 0 ? p.hp / p.stats.maxHp : 1;
  const enemyHpFrac = enemy && enemy.maxHp > 0 ? enemy.hp / enemy.maxHp : 1;

  for (let i = 0; i < list.length; i++) {
    const id = list[i];
    if (id === 'hunt' && hpFrac > 0.70) bonus += 0.50;
    else if (id === 'storm' && game.stormUntil > game.floorT) bonus += 0.65;
    else if (id === 'ember' && enemyHpFrac < 0.35) bonus += 0.80;
    else if (id === 'blood_frenzy') bonus += 0.45;
    else if (id === 'glass_pamor') bonus += 0.30;
    else if (id === 'pusaka_echo') bonus += 0.25;
    else if (id === 'berserker_stance') {
      const missing10 = missingHealthSteps(p);
      bonus += missing10 * 0.12;
    } else if (id === 'extended_combo' && p.pendingAttack?.beat) {
      bonus += Math.min(4, p.pendingAttack.beat) * 0.12;
    }
  }
  return 1 + bonus;
}

// Damage-taken multiplier applied in player.hurt().
export function blessingTakenMult(game) {
  const ch = game.char;
  const list = ch?.runUpgrades;
  let mult = 1;
  if (game.trial && game.depth === 4) mult *= 1.25;
  if (!list || !list.length) return mult;
  for (let i = 0; i < list.length; i++) {
    const def = getBlessingDef(ch.cls, list[i]);
    if (def?.mods?.dmgTakenMult) mult *= def.mods.dmgTakenMult;
  }
  return mult;
}

// Dash cooldown multiplier.
export function blessingDashCdMult(game) {
  let mult = game.trial?.haste ? 0.70 : 1;
  if (hasBlessing(game.char, 'wind_stride')) mult *= 0.78;
  return mult;
}

// Modifies primary projectile volley config safely within hard caps.
export function modifyPrimaryVolley(game, baseCount, baseDmg, basePierce, baseBounce) {
  const ch = game.char;
  if (hasBlessing(ch, 'monkey_pack')) {
    game.packVolley = ((game.packVolley || 0) + 1) % 6;
    if (!game.packVolley) spawnTempSpirit(game, game.player.x, game.player.y, 12, 2);
  }
  let count = baseCount;
  let dmg = baseDmg;
  let pierce = basePierce;
  let bounce = baseBounce;

  if (hasBlessing(ch, 'splitting_arrows')) {
    count += 2;
    dmg *= 0.75;
  }
  if (hasBlessing(ch, 'spirit_mult')) {
    count += 2;
    dmg *= 0.70;
  }
  if (hasBlessing(ch, 'ricochet_shot')) {
    bounce += 2;
  }
  count = Math.min(SYNERGY_CAPS.maxProjectilesPerShot, count);
  return { count, dmg, pierce, bounce };
}

// Internal cooldown check (zero heap churn via Map on game).
function readyCd(game, key, cd) {
  if (cd <= 0) return true;
  const map = (game._blessingCds ||= new Map());
  const now = game.floorT || 0;
  const until = map.get(key) || 0;
  if (now < until) return false;
  map.set(key, now + cd);
  return true;
}

// Bounded helper: apply secondary proc damage without infinite recursion.
function procDamage(game, target, amount, kind) {
  if (!target || target.dead || amount <= 0) return 0;
  const depth = game._synergyDepth || 0;
  if (depth >= SYNERGY_CAPS.maxRecursionDepth) return 0;
  game._synergyDepth = depth + 1;
  try {
    return game.damageEnemy(target, amount, { kind, isProc: true });
  } finally {
    game._synergyDepth = depth;
  }
}

// Called after a hit lands in game.damageEnemy().
export function onBlessingHit(game, enemy, dealt, opts = {}) {
  if (!enemy || dealt <= 0 || opts.isProc) return;
  const ch = game.char;
  const p = game.player;
  if (!ch || !p || p.dead) return;
  const list = ch.runUpgrades;
  if (!list || !list.length) return;
  const synIds = activeSynergies(ch).map(s => s.id);

  if (opts.bounced && synIds.includes('spirit_barrage') && !enemy.dead) {
    procDamage(game, enemy, dealt * .30, 'spirit');
    emitGameplayEvent(game, 'synergy.trigger', {id:'spirit_barrage', x:enemy.x, y:enemy.y});
  }
  // Resource: Wellspring
  if (list.includes('spring')) {
    p.mana = Math.min(p.stats.maxMana, p.mana + 2);
  }
  // Dukun: Life Drain
  if (list.includes('life_drain') && (opts.kind === 'spirit' || opts.kind === 'shock' || opts.kind === 'fire' || ch.cls === 'dukun')) {
    p.heal(Math.min(12, Math.max(1, dealt * 0.06)));
  }
  // Dukun: Curse mark
  if (list.includes('curse_explosion')) {
    enemy._cursed = true;
  }
  // Elemental: Ember Brand / Flaming Blade / Thunder Fists
  let appliedFire = opts.kind === 'fire';
  let appliedShock = opts.kind === 'shock';
  if (list.includes('cinder_brand') && !enemy.dead) {
    procDamage(game, enemy, dealt * 0.20, 'fire');
    appliedFire = true;
  }
  if (list.includes('flaming_blade') && ch.cls === 'satria' && !enemy.dead) {
    procDamage(game, enemy, dealt * 0.30, 'fire');
    enemy.burnT = 3.0;
    enemy.burnDps = Math.max(enemy.burnDps || 0, Math.max(3, dealt * 0.12));
    appliedFire = true;
  }
  if (list.includes('thunder_fists') && ch.cls === 'pesilat' && !enemy.dead) {
    procDamage(game, enemy, dealt * 0.25, 'shock');
    appliedShock = true;
  }

  // Each beat may hit multiple enemies. Discharge once for the entire finisher.
  if (opts.isFinisher && list.includes('thunder_fists') && readyCd(game,'fourth_shock',.35)) {
    const radius=2.6;
    emitGameplayEvent(game,'blessing.fourth_shock',{x:p.x,y:p.y,radius});
    for(const other of game.enemies){
      if(other.dead || other===enemy)continue;
      if((other.x-p.x)**2+(other.y-p.y)**2<=radius*radius)
        procDamage(game,other,dealt*.25,'shock');
    }
  }

  // Pemburu: Explosive Arrows
  if (list.includes('explosive_arrows') && opts.fromProjectile && readyCd(game, 'explosive_' + enemy.x.toFixed(1), 0.15)) {
    const r = 1.9;
    appliedFire = true;
    emitGameplayEvent(game, 'blessing.explosion', { id: 'explosive_arrows', x: enemy.x, y: enemy.y, radius: r });
    for (const other of game.enemies) {
      if (other.dead || other === enemy) continue;
      if ((other.x - enemy.x) ** 2 + (other.y - enemy.y) ** 2 <= r * r) {
        procDamage(game, other, dealt * 0.40, 'fire');
      }
    }
  }

  // Shared: Thunder Spark on crit
  if (opts.crit && list.includes('storm_spark') && readyCd(game, 'storm_spark', 0.35)) {
    arcLightning(game, enemy, dealt * 0.65, 1, 4.2, 'storm_spark');
    appliedShock = true;
  }

  // Dukun: Chain Lightning
  if (list.includes('chain_lightning') && readyCd(game, 'chain_lightning', 0.65)) {
    arcLightning(game, enemy, dealt * 0.50, 3, 4.5, 'chain_lightning');
    appliedShock = true;
  }

  // Satria: Whirlwind / Pesilat: Shockwave Punch on combo finisher
  if (opts.isFinisher && list.includes('whirlwind') && readyCd(game, 'whirlwind', 0.4)) {
    const r = 2.6;
    emitGameplayEvent(game, 'blessing.whirlwind', { id: 'whirlwind', x: p.x, y: p.y, radius: r });
    for (const other of game.enemies) {
      if (other.dead || other === enemy) continue;
      if ((other.x - p.x) ** 2 + (other.y - p.y) ** 2 <= r * r) {
        procDamage(game, other, dealt * 0.45, 'physical');
      }
    }
  }
  if (opts.isFinisher && list.includes('shockwave_punch') && readyCd(game, 'shockwave_punch', 0.35)) {
    const r = 3.4;
    emitGameplayEvent(game,'blessing.shockwave',{x:p.x+p.faceX*1.4,y:p.y+p.faceY*1.4,radius:1.8});
    for (const other of game.enemies) {
      if (other.dead || other === enemy) continue;
      const dx = other.x - p.x, dy = other.y - p.y;
      if (dx * dx + dy * dy <= r * r && dx * p.faceX + dy * p.faceY > 0) {
        procDamage(game, other, dealt * 0.55, 'shock');
      }
    }
  }

  // Satria: Execution threshold on non-boss
  if (!enemy.dead && !enemy.isBoss && list.includes('execution') && enemy.hp / enemy.maxHp <= 0.25) {
    enemy._executed = true;
    enemy.damage(Math.ceil(enemy.hp * (100 + enemy.armor) / 100) + 1, { kind: 'physical' });
    for (const k in p.skillCds) p.skillCds[k] = Math.max(0, p.skillCds[k] - 2.0);
    emitGameplayEvent(game, 'blessing.execute', { id: 'execution', x: enemy.x, y: enemy.y });
  }

  // ── BOUNDED CROSS-BLESSING SYNERGIES ──────────────────────────────────────
  // 1. Venom Inferno: Poison + Fire -> AoE detonation
  if (synIds.includes('venom_inferno') && appliedFire && (enemy.poisonT > 0 || opts.poisoned)) {
    const key = 'syn_vi_' + (enemy._uid || (enemy._uid = Math.random()));
    if (readyCd(game, key, 1.2)) {
      const r = 2.6;
      emitGameplayEvent(game, 'synergy.trigger', { id: 'venom_inferno', x: enemy.x, y: enemy.y, radius: r });
      for (const other of game.enemies) {
        if (other.dead) continue;
        if ((other.x - enemy.x) ** 2 + (other.y - enemy.y) ** 2 <= r * r) {
          procDamage(game, other, dealt * 0.75, 'fire');
        }
      }
    }
  }

  // 2. Voltaic Skewer: Piercing + Lightning -> chain lightning
  if (synIds.includes('storm_pierce') && (opts.pierced || appliedShock) && readyCd(game, 'syn_sp', 0.5)) {
    arcLightning(game, enemy, dealt * 0.55, 2, 4.5, 'storm_pierce');
    emitGameplayEvent(game, 'synergy.trigger', { id: 'storm_pierce', x: enemy.x, y: enemy.y });
  }

  // 7. Cyclone Cadence: Wind + Combo -> wide wind shockwave on finisher
  if (synIds.includes('cyclone_cadence') && opts.isFinisher && readyCd(game, 'syn_cc', 0.5)) {
    const r = 3.2;
    emitGameplayEvent(game, 'synergy.trigger', { id: 'cyclone_cadence', x: p.x, y: p.y, radius: r });
    for (const other of game.enemies) {
      if (other.dead || other === enemy) continue;
      if ((other.x - p.x) ** 2 + (other.y - p.y) ** 2 <= r * r) {
        procDamage(game, other, dealt * 0.60, 'physical');
      }
    }
  }
}

// Called on enemy death in game.onEnemyDeath().
export function onBlessingKill(game, enemy) {
  const ch = game.char;
  const p = game.player;
  if (!ch || !p || p.dead) return;
  const list = ch.runUpgrades;
  if (!list || !list.length) return;
  const synIds = activeSynergies(ch).map(s => s.id);

  // Poison Spread (Pemburu)
  if (list.includes('poison_spread') && enemy.poisonT > 0) {
    let spread = 0;
    for (const other of game.enemies) {
      if (other.dead || other === enemy) continue;
      if ((other.x - enemy.x) ** 2 + (other.y - enemy.y) ** 2 <= 3.4 * 3.4) {
        other.poisonT = Math.max(other.poisonT || 0, 3.0);
        other.poisonDps = Math.max(other.poisonDps || 0, enemy.poisonDps || 5);
        other.slowT = Math.max(other.slowT || 0, 2.0);
        other.slowAmt = Math.max(other.slowAmt || 0, 0.25);
        if (++spread >= 3) break;
      }
    }
    if (spread > 0) emitGameplayEvent(game, 'blessing.poison_spread', { x: enemy.x, y: enemy.y, count: spread });
  }

  // Curse Explosion (Dukun)
  if (list.includes('curse_explosion') && enemy._cursed && !game._synergyDepth) {
    const r = 2.5;
    const dmg = Math.max(12, enemy.maxHp * 0.35);
    emitGameplayEvent(game, 'blessing.curse_explosion', { x: enemy.x, y: enemy.y, radius: r });
    for (const other of game.enemies) {
      if (other.dead || other === enemy) continue;
      if ((other.x - enemy.x) ** 2 + (other.y - enemy.y) ** 2 <= r * r) {
        procDamage(game, other, dmg, 'spirit');
      }
    }
    if (synIds.includes('siphon_curse') && readyCd(game, 'syn_sc', 0.3)) {
      p.heal(p.stats.maxHp * 0.06);
      p.mana = Math.min(p.stats.maxMana, p.mana + 8);
      emitGameplayEvent(game, 'synergy.trigger', { id: 'siphon_curse', x: p.x, y: p.y });
    }
  }

  // Echo of the High Relic: every 3 kills restore 10% HP & Spirit
  if (list.includes('pusaka_echo') && ch.kills % 3 === 0) {
    emitGameplayEvent(game,'blessing.pusaka_echo',{x:p.x,y:p.y});
    p.heal(p.stats.maxHp * 0.10);
    p.mana = Math.min(p.stats.maxMana, p.mana + p.stats.maxMana * 0.10);
  }

  // Spirit Lantern: every 4 kills summon guardian wisp (capped)
  if (list.includes('wisp_pact') && ch.kills % 4 === 0) {
    spawnTempSpirit(game, enemy.x, enemy.y, 10, 2);
  }

  // Synergy 4: Reaper Host (Summon + Execute -> temporary spirit on executed/low-HP kill)
  if (synIds.includes('reaper_host') && (enemy._executed || list.includes('ember')) && readyCd(game, 'syn_rh', 1.0)) {
    spawnTempSpirit(game, enemy.x, enemy.y, 10, SYNERGY_CAPS.maxTempSpirits);
    emitGameplayEvent(game, 'synergy.trigger', { id: 'reaper_host', x: enemy.x, y: enemy.y });
  }
}

// Called when player casts an active skill.
export function onBlessingSkillCast(game, player, def) {
  const ch = game.char;
  const list = ch?.runUpgrades;
  if (!list || !list.length) return;
  const avgDmg = (player.stats.dmgMin + player.stats.dmgMax) * 0.5 * (1 + player.stats.dmgPct / 100);

  if (list.includes('summon_spirits')) {
    spawnTempSpirit(game, player.x, player.y, 12, SYNERGY_CAPS.maxTempSpirits);
  }
  if (list.includes('spectral_tiger') && readyCd(game, 'spectral_tiger', 3.0)) {
    const dx = player.faceX, dy = player.faceY;
    emitGameplayEvent(game, 'blessing.spectral_tiger', { x: player.x, y: player.y, dx, dy });
    for (const e of game.enemies) {
      if (e.dead) continue;
      const ex = e.x - player.x, ey = e.y - player.y;
      const proj = ex * dx + ey * dy;
      if (proj > 0 && proj <= 5.0 && Math.abs(ex * dy - ey * dx) <= 1.2) {
        procDamage(game, e, avgDmg * 1.50, 'spirit');
      }
    }
  }
  if (list.includes('elemental_storm')) {
    game._stormCastCount = (game._stormCastCount || 0) + 1;
    if (game._stormCastCount % 3 === 0) {
      const target = game.nearestEnemy(player.x, player.y, 7) || player;
      const r = 3.2;
      emitGameplayEvent(game, 'blessing.elemental_storm', { x: target.x, y: target.y, radius: r });
      for (const e of game.enemies) {
        if (e.dead) continue;
        if ((e.x - target.x) ** 2 + (e.y - target.y) ** 2 <= r * r) {
          procDamage(game, e, avgDmg * 1.35, 'shock');
        }
      }
    }
  }
}

// Called on dash start (Afterimage Attacks).
export function onBlessingDash(game, player) {
  const ch = game.char;
  if (!hasBlessing(ch, 'afterimage_strike') || !readyCd(game, 'afterimage', 0.7)) return;
  const avgDmg = (player.stats.dmgMin + player.stats.dmgMax) * 0.5 * (1 + player.stats.dmgPct / 100);
  const r = 2.6;
  emitGameplayEvent(game, 'blessing.afterimage', { x: player.x, y: player.y, radius: r });
  for (const e of game.enemies) {
    if (e.dead) continue;
    if ((e.x - player.x) ** 2 + (e.y - player.y) ** 2 <= r * r) {
      procDamage(game, e, avgDmg * 0.90, 'shock');
    }
  }
}

// Called on perfect dodge.
export function onBlessingPerfectDodge(game, player) {
  const ch = game.char;
  const list = ch?.runUpgrades;
  if (!list || !list.length) return;
  const avgDmg = (player.stats.dmgMin + player.stats.dmgMax) * 0.5 * (1 + player.stats.dmgPct / 100);
  const synIds = activeSynergies(ch).map(s => s.id);

  if (list.includes('celestial_ward')) {
    player.heal(player.stats.maxHp * 0.12);
    player.nextStrikeEmpower = 1.0;
  }
  if (list.includes('dodge_retaliation')) {
    player.mana = Math.min(player.stats.maxMana, player.mana + 15);
    const r = 3.0;
    emitGameplayEvent(game, 'blessing.perfect_dodge_burst', { x: player.x, y: player.y, radius: r });
    for (const e of game.enemies) {
      if (e.dead) continue;
      if ((e.x - player.x) ** 2 + (e.y - player.y) ** 2 <= r * r) {
        procDamage(game, e, avgDmg * 1.80, 'shock');
      }
    }
  }
  if (synIds.includes('shadow_step') && readyCd(game, 'syn_ss', 0.8)) {
    const r = 3.2;
    emitGameplayEvent(game, 'synergy.trigger', { id: 'shadow_step', x: player.x, y: player.y, radius: r });
    for (const e of game.enemies) {
      if (e.dead) continue;
      if ((e.x - player.x) ** 2 + (e.y - player.y) ** 2 <= r * r) {
        procDamage(game, e, avgDmg * 1.35, 'spirit');
      }
    }
  }
}

// Called when player takes damage (Retaliation & Soul Bulwark).
export function onBlessingHurt(game, player, taken) {
  const ch = game.char;
  const list = ch?.runUpgrades;
  if (!list || !list.length) return;
  const avgDmg = (player.stats.dmgMin + player.stats.dmgMax) * 0.5 * (1 + player.stats.dmgPct / 100);
  const synIds = activeSynergies(ch).map(s => s.id);

  if (list.includes('retaliation') && readyCd(game, 'retaliation', 1.0)) {
    const r = 2.8;
    emitGameplayEvent(game, 'blessing.retaliation', { x: player.x, y: player.y, radius: r });
    for (const e of game.enemies) {
      if (e.dead) continue;
      if ((e.x - player.x) ** 2 + (e.y - player.y) ** 2 <= r * r) {
        procDamage(game, e, avgDmg * 1.40, 'physical');
      }
    }
  }
  if (list.includes('aegis_pulse') && readyCd(game, 'aegis_pulse', 0.5)) {
    emitGameplayEvent(game,'blessing.aegis_pulse',{x:player.x,y:player.y,radius:2.4});
    const r = 2.4;
    for (const e of game.enemies) {
      if (e.dead) continue;
      if ((e.x - player.x) ** 2 + (e.y - player.y) ** 2 <= r * r) {
        procDamage(game, e, Math.max(4, taken * 0.35), 'spirit');
      }
    }
  }
  if (synIds.includes('aegis_tempest') && readyCd(game, 'syn_at', 0.6)) {
    const r = 3.0;
    emitGameplayEvent(game, 'synergy.trigger', { id: 'aegis_tempest', x: player.x, y: player.y, radius: r });
    for (const e of game.enemies) {
      if (e.dead) continue;
      if ((e.x - player.x) ** 2 + (e.y - player.y) ** 2 <= r * r) {
        procDamage(game, e, avgDmg, 'shock');
      }
    }
  }
}

// Helper: bounded lightning chain.
export function arcLightning(game, origin, dmg, maxTargets, radius, sourceId) {
  let from = origin;
  const hit = new Set([origin]);
  const r2 = radius * radius;
  const targets = [];
  for (let i = 0; i < maxTargets; i++) {
    let best = null, bestD = r2;
    for (const e of game.enemies) {
      if (e.dead || hit.has(e)) continue;
      const d = (e.x - from.x) ** 2 + (e.y - from.y) ** 2;
      if (d < bestD) { bestD = d; best = e; }
    }
    if (!best) break;
    hit.add(best);
    targets.push({ x: best.x, y: best.y });
    procDamage(game, best, dmg, 'shock');
    game.combatVfx?.emit('bolt', from.x, from.y, { tx: best.x, ty: best.y, color: '#8cf0ff', life: 0.25 });
    from = best;
  }
  if (targets.length) {
    emitGameplayEvent(game, 'combat.chain_lightning', { sourceId, x: origin.x, y: origin.y, targets });
  }
  return targets.length;
}

// Helper: bounded temporary spirit summon using existing game.allies pool.
function spawnTempSpirit(game, x, y, dur, cap) {
  if (!Array.isArray(game.allies)) return;
  let active = 0;
  for (let i = 0; i < game.allies.length; i++) {
    if (game.allies[i].kind === 'penanggalan' || game.allies[i].kind === 'kera') active++;
  }
  if (active >= cap) return;
  const kind = game.char.cls === 'pemburu' ? 'kera' : 'penanggalan';
  if (kind === 'kera' && game.canStand) {
    let place = false;
    for (let i=0; i<8; i++) {
      x = game.player.x + Math.cos(i*Math.PI/4);
      y = game.player.y + Math.sin(i*Math.PI/4);
      if (game.canStand(x,y,{kind,radius:.19})) {place=true;break;}
    }
    if (!place) return;
  }
  game.allies.push({
    kind, x, y, t: dur, dur, cd: .4, orbit: active*2.4, radius: kind==='kera' ? .19 : 0,
    dmg: Math.max(6, (game.player.stats.dmgMin + game.player.stats.dmgMax) * 0.4),
  });
  emitGameplayEvent(game, 'blessing.summon', { kind, x, y, dur });
}

// Helper: split projectile safely (used by Busur Alas Purwo & multishot synergies).
export function spawnSplitProjectiles(game, sourceProj, hitEnemy, count, dmgScale, color) {
  const depth = sourceProj.splitDepth || 0;
  if (depth >= SYNERGY_CAPS.maxSplitDepth) return 0;
  const n = Math.min(SYNERGY_CAPS.maxSplitChildren, count);
  const baseAngle = Math.atan2(sourceProj.dy, sourceProj.dx);
  let spawned = 0;
  for (let i = 0; i < n; i++) {
    const sign = i % 2 === 0 ? 1 : -1;
    const spread = 0.42 * sign;
    const ang = baseAngle + spread;
    const child = new Projectile(game, {
      x: hitEnemy.x, y: hitEnemy.y,
      dx: Math.cos(ang), dy: Math.sin(ang),
      speed: sourceProj.speed * 0.95,
      dmg: Math.max(2, sourceProj.dmg * dmgScale),
      owner: 'player',
      kind: sourceProj.kind,
      color: color || sourceProj.color,
      life: 1.1,
      poison: sourceProj.poison,
    });
    child.splitDepth = depth + 1;
    child.hitSet.add(hitEnemy);
    game.projectiles.push(child);
    spawned++;
  }
  return spawned;
}
