// DIOBLO — Loka Kadhaton · Five Original Legendary Pusaka Items & Mechanics.
//
// Each legendary item has a signature mechanical identity AND an explicit
// build trade-off so well-rolled biru/kuning items remain competitive.
// Pesilat strictly retains its unarmed identity (never equips weapons/offhand).

import { nextUid } from './plain-item.js';
import { Projectile } from './entities/projectile.js';
import { arcLightning, emitGameplayEvent, spawnSplitProjectiles } from './blessings-engine.js';

export const LEGENDARY_IDS = [
  'keris_naga_sasra',
  'tombak_guntur',
  'busur_alas_purwo',
  'tongkat_nyai_roro_kidul',
  'tameng_garuda',
];

// Definitions map onto existing BASE_ITEMS bases so held-gear.js, wardrobe,
// and existing item icons work immediately while exposing unique `legendary`
// and `trialRelic` hooks for the Neon art & UI team.
export const LEGENDARIES = {
  keris_naga_sasra: {
    id: 'keris_naga_sasra',
    base: 'keris',
    trialRelic: 'naga',
    slot: 'weapon',
    cls: ['satria'],
    rarity: 'merah',
    name: ['Keris Naga Sasra', 'Keris Naga Sasra'],
    powerText: [
      'Tiap pukulan utama ketiga melepaskan naga api menembus 2 musuh. Trade-off: kecepatan serang -8%.',
      'Every 3rd primary strike releases a fiery serpent piercing 2 foes. Trade-off: -8% attack speed.',
    ],
    affixes: [
      { id: 'leg_naga_dmg', stat: 'dmgFlat', kind: 'prefix', name: 'Naga', value: 5 },
      { id: 'leg_naga_fire', stat: 'burnFlat', kind: 'suffix', name: 'Sasra', value: 4 },
      { id: 'leg_naga_slow', stat: 'atkSpeed', kind: 'tradeoff', name: 'Berbobot', value: -8 },
    ],
    pamor: { id: 'naga_sasra', name: 'Naga Sasra', stat: 'critChance', value: 6 },
    mechanic: { strikeEvery: 3, serpentDmgMult: 1.35, serpentPierce: 2, serpentSpeed: 8.8 },
  },

  tombak_guntur: {
    id: 'tombak_guntur',
    base: 'tombak',
    trialRelic: 'guntur',
    slot: 'weapon',
    cls: ['satria'],
    rarity: 'merah',
    name: ['Tombak Guntur', 'Thunderclap Spear'],
    powerText: [
      'Pukulan memicu petir berantai ke hingga 3 musuh (jeda 1 dtk). Trade-off: dua tangan, kecepatan serang -12%.',
      'Strikes trigger chain lightning to up to 3 foes (1s cd). Trade-off: two-handed, -12% attack speed.',
    ],
    affixes: [
      { id: 'leg_guntur_dmg', stat: 'dmgFlat', kind: 'prefix', name: 'Guntur', value: 7 },
      { id: 'leg_guntur_shock', stat: 'shockFlat', kind: 'suffix', name: 'Halilintar', value: 5 },
      { id: 'leg_guntur_slow', stat: 'atkSpeed', kind: 'tradeoff', name: 'Berat', value: -12 },
    ],
    pamor: null,
    mechanic: { chainTargets: 3, chainDmgMult: 0.72, chainRadius: 4.6, cd: 1.0 },
  },

  busur_alas_purwo: {
    id: 'busur_alas_purwo',
    base: 'panah',
    trialRelic: 'purwo',
    slot: 'weapon',
    cls: ['pemburu'],
    rarity: 'merah',
    name: ['Busur Alas Purwo', 'Bow of Alas Purwo'],
    powerText: [
      'Anak panah membelah menjadi 2 proyektil sekunder setelah mengenai target. Trade-off: kerusakan dasar -10%.',
      'Arrows split into 2 secondary projectiles after impact. Trade-off: -10% base damage.',
    ],
    affixes: [
      { id: 'leg_purwo_crit', stat: 'critChance', kind: 'prefix', name: 'Alas Purwo', value: 8 },
      { id: 'leg_purwo_poison', stat: 'poisonFlat', kind: 'suffix', name: 'Rimba', value: 3 },
      { id: 'leg_purwo_trade', stat: 'dmgPct', kind: 'tradeoff', name: 'Ringan', value: -10 },
    ],
    pamor: null,
    mechanic: { splitCount: 2, splitDmgScale: 0.55 },
  },

  tongkat_nyai_roro_kidul: {
    id: 'tongkat_nyai_roro_kidul',
    base: 'tongkat',
    trialRelic: 'kidul',
    slot: 'weapon',
    cls: ['dukun'],
    rarity: 'merah',
    name: ['Tongkat Nyai Roro Kidul', 'Staff of the Southern Sea'],
    powerText: [
      'Menggunakan jurus melepaskan ombak samudra gaib yang mendorong & memperlambat musuh (jeda 2,2 dtk). Trade-off: biaya Roh +15%.',
      'Casting skills releases a spectral tidal wave that slows and knocks back foes (2.2s cd). Trade-off: +15% spirit cost.',
    ],
    affixes: [
      { id: 'leg_kidul_mana', stat: 'manaFlat', kind: 'prefix', name: 'Samudra', value: 24 },
      { id: 'leg_kidul_dmg', stat: 'dmgPct', kind: 'suffix', name: 'Segara', value: 14 },
      { id: 'leg_kidul_cost', stat: 'manaCost', kind: 'tradeoff', name: 'Pasang', value: -15 },
    ],
    pamor: null,
    mechanic: { waveRange: 5.2, waveWidth: 2.2, waveDmgMult: 1.25, waveSlow: 0.45, waveKnockback: 1.4, cd: 2.2 },
  },

  tameng_garuda: {
    id: 'tameng_garuda',
    base: 'tameng',
    trialRelic: 'garuda',
    slot: 'offhand',
    cls: ['satria', 'pemburu', 'dukun'],
    rarity: 'merah',
    name: ['Tameng Garuda', 'Garuda Aegis'],
    powerText: [
      'Tangkisan sempurna memantulkan proyektil musuh (160% kerusakan) & memulihkan 10 Roh. Trade-off: gerak -5%.',
      'Perfect blocks reflect enemy projectiles (160% damage) and restore 10 spirit. Trade-off: -5% move speed.',
    ],
    affixes: [
      { id: 'leg_garuda_arm', stat: 'armor', kind: 'prefix', name: 'Garuda', value: 10 },
      { id: 'leg_garuda_crit', stat: 'critChance', kind: 'suffix', name: 'Surya', value: 6 },
      { id: 'leg_garuda_trade', stat: 'moveSpeed', kind: 'tradeoff', name: 'Kokoh', value: -5 },
    ],
    pamor: null,
    mechanic: { reflectMult: 1.60, reflectSpeed: 10.5, spiritRestore: 10 },
  },
};

export function rollLegendary(id, ilvl = 5) {
  const def = LEGENDARIES[id];
  if (!def) return null;
  const scale = 1 + Math.max(0, ilvl - 5) * 0.05;
  return {
    uid: nextUid(),
    base: def.base,
    name: def.name[0],
    legendary: def.id,
    trialRelic: def.trialRelic,
    slot: def.slot,
    ilvl,
    rarity: def.rarity,
    affixes: def.affixes.map(a => ({
      ...a,
      value: a.kind === 'tradeoff' ? a.value : Math.round(a.value * scale),
    })),
    pamor: def.pamor ? { ...def.pamor } : null,
    setId: null,
  };
}

export function legendaryPowerText(item, en = false) {
  const id = item?.legendary || relicToLegendaryId(item?.trialRelic);
  const def = id ? LEGENDARIES[id] : null;
  return def ? def.powerText[en ? 1 : 0] : '';
}

export function relicToLegendaryId(trialRelic) {
  if (!trialRelic) return null;
  if (trialRelic === 'naga') return 'keris_naga_sasra';
  if (trialRelic === 'guntur') return 'tombak_guntur';
  if (trialRelic === 'purwo') return 'busur_alas_purwo';
  if (trialRelic === 'kidul') return 'tongkat_nyai_roro_kidul';
  if (trialRelic === 'garuda') return 'tameng_garuda';
  return null;
}

export function hasLegendary(char, id) {
  if (!char || char.cls === 'pesilat') return false;
  const eq = char.equipped;
  if (!eq) return false;
  const wId = eq.weapon?.legendary || relicToLegendaryId(eq.weapon?.trialRelic);
  const oId = eq.offhand?.legendary || relicToLegendaryId(eq.offhand?.trialRelic);
  return wId === id || oId === id;
}

export function equippedLegendaryIds(char) {
  const out = [];
  if (!char || char.cls === 'pesilat' || !char.equipped) return out;
  const wId = char.equipped.weapon?.legendary || relicToLegendaryId(char.equipped.weapon?.trialRelic);
  const oId = char.equipped.offhand?.legendary || relicToLegendaryId(char.equipped.offhand?.trialRelic);
  if (wId) out.push(wId);
  if (oId) out.push(oId);
  return out;
}

function legReady(game, id, cd) {
  const map = (game._legCds ||= new Map());
  const now = game.floorT || 0;
  if (now < (map.get(id) || 0)) return false;
  map.set(id, now + cd);
  return true;
}

// 1. Keris Naga Sasra: every 3rd qualifying primary strike releases a fiery serpent.
export function onLegendaryPrimaryStrike(game, player, aim, baseDmg) {
  if (!hasLegendary(game.char, 'keris_naga_sasra')) return false;
  player._nagaCount = (player._nagaCount || 0) + 1;
  const m = LEGENDARIES.keris_naga_sasra.mechanic;
  if (player._nagaCount % m.strikeEvery !== 0) return false;
  const len = Math.hypot(aim.x, aim.y) || 1;
  const dx = aim.x / len, dy = aim.y / len;
  const proj = new Projectile(game, {
    x: player.x + dx * 0.6,
    y: player.y + dy * 0.6,
    dx, dy,
    speed: m.serpentSpeed,
    dmg: Math.round(baseDmg * m.serpentDmgMult),
    owner: 'player',
    kind: 'fire',
    color: '#ff7d32',
    life: 1.5,
    pierceCount: m.serpentPierce,
    knockback: 0.7,
  });
  proj.legendarySource = 'keris_naga_sasra';
  game.projectiles.push(proj);
  game.combatVfx?.emit('wake', player.x, player.y, { angle: Math.atan2(dy, dx), radius: 2.4, color: '#ff8a36', life: 0.4 });
  game.audio?.play('magic');
  emitGameplayEvent(game, 'legendary.naga_serpent', {
    itemId: 'keris_naga_sasra', x: player.x, y: player.y, dx, dy,
  });
  return true;
}

// 2. Tombak Guntur: qualifying strikes trigger chain lightning.
export function onLegendaryHit(game, enemy, dealt, opts = {}) {
  if (opts.isProc || !enemy || dealt <= 0) return false;
  if (!hasLegendary(game.char, 'tombak_guntur')) return false;
  const m = LEGENDARIES.tombak_guntur.mechanic;
  if (!legReady(game, 'tombak_guntur', m.cd)) return false;
  const hits = arcLightning(game, enemy, dealt * m.chainDmgMult, m.chainTargets, m.chainRadius, 'tombak_guntur');
  if (hits > 0) {
    emitGameplayEvent(game, 'legendary.guntur_chain', {
      itemId: 'tombak_guntur', x: enemy.x, y: enemy.y, targets: hits,
    });
    return true;
  }
  return false;
}

// 3. Busur Alas Purwo: arrows split into 2 secondary projectiles after impact.
export function onLegendaryProjectileImpact(game, proj, enemy) {
  if (!proj || proj.owner !== 'player' || !enemy) return 0;
  if (!hasLegendary(game.char, 'busur_alas_purwo')) return 0;
  if ((proj.splitDepth || 0) >= 1) return 0;
  const m = LEGENDARIES.busur_alas_purwo.mechanic;
  const spawned = spawnSplitProjectiles(game, proj, enemy, m.splitCount, m.splitDmgScale, '#8aff9e');
  if (spawned > 0) {
    emitGameplayEvent(game, 'legendary.purwo_split', {
      itemId: 'busur_alas_purwo', x: enemy.x, y: enemy.y, count: spawned,
    });
  }
  return spawned;
}

// 4. Tongkat Nyai Roro Kidul: casts release a spectral tidal wave.
export function onLegendarySkillCast(game, player, aim) {
  if (!hasLegendary(game.char, 'tongkat_nyai_roro_kidul')) return false;
  const m = LEGENDARIES.tongkat_nyai_roro_kidul.mechanic;
  if (!legReady(game, 'tongkat_nyai_roro_kidul', m.cd)) return false;
  const dx = aim?.x ?? player.faceX;
  const dy = aim?.y ?? player.faceY;
  const len = Math.hypot(dx, dy) || 1;
  const nx = dx / len, ny = dy / len;
  const avgDmg = (player.stats.dmgMin + player.stats.dmgMax) * 0.5 * (1 + player.stats.dmgPct / 100);
  let hitCount = 0;

  game.combatVfx?.emit('wake', player.x, player.y, {
    angle: Math.atan2(ny, nx), radius: m.waveRange, color: '#58e4d8', life: 0.5,
  });
  for (const e of game.enemies) {
    if (e.dead) continue;
    const ex = e.x - player.x, ey = e.y - player.y;
    const along = ex * nx + ey * ny;
    const across = Math.abs(ex * ny - ey * nx);
    if (along > 0 && along <= m.waveRange && across <= m.waveWidth) {
      game.damageEnemy(e, avgDmg * m.waveDmgMult, {
        kind: 'spirit', kx: nx, ky: ny, knockback: m.waveKnockback, isProc: true,
      });
      e.slowT = Math.max(e.slowT || 0, 2.5);
      e.slowAmt = Math.max(e.slowAmt || 0, m.waveSlow);
      hitCount++;
    }
  }
  emitGameplayEvent(game, 'legendary.kidul_wave', {
    itemId: 'tongkat_nyai_roro_kidul', x: player.x, y: player.y, dx: nx, dy: ny, hitCount,
  });
  return true;
}

// 5. Tameng Garuda: perfect block reflects qualifying enemy projectiles.
export function tryGarudaReflect(game, player, incomingProj) {
  const hasShield = hasLegendary(game.char, 'tameng_garuda');
  const hasReflectBlessing = !!(game.char?.runUpgrades?.includes('shield_reflect'));
  if (!hasShield && !hasReflectBlessing) return false;
  const guardActive = (game.guardUntil || 0) > (game.floorT || 0);
  if (!guardActive || !incomingProj || incomingProj.owner === 'player') return false;

  const m = LEGENDARIES.tameng_garuda.mechanic;
  game.guardUntil = 0;
  player.iframes = Math.max(player.iframes || 0, 12);
  player.mana = Math.min(player.stats.maxMana, player.mana + m.spiritRestore);

  // Reflect projectile back toward its origin (or nearest enemy along reverse vector).
  const rx = -incomingProj.dx;
  const ry = -incomingProj.dy;
  const len = Math.hypot(rx, ry) || 1;
  const reflected = new Projectile(game, {
    x: player.x + (rx / len) * 0.45,
    y: player.y + (ry / len) * 0.45,
    dx: rx / len,
    dy: ry / len,
    speed: Math.max(incomingProj.speed || 6, m.reflectSpeed),
    dmg: Math.max(10, Math.round((incomingProj.dmg || 10) * m.reflectMult)),
    owner: 'player',
    kind: 'fire',
    color: '#ffcf62',
    life: 1.8,
    knockback: 1.0,
  });
  reflected.legendarySource = 'tameng_garuda';
  game.projectiles.push(reflected);
  game.combatVfx?.emit('ring', player.x, player.y, { radius: 2.2, color: '#ffcf62', life: 0.42 });
  game.audio?.play('perfect');
  game.say?.('Garuda · Pantul!', '#ffcf62');
  emitGameplayEvent(game, 'legendary.garuda_reflect', {
    itemId: 'tameng_garuda', x: player.x, y: player.y, dx: rx / len, dy: ry / len,
  });
  return true;
}
