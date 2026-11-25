// DIOBLO — Loka Kadhaton · item engine.
//
// Rolls items from the tables in data/items.js and aggregates every stat a
// character ends up with. The engine only ever reads the stat keys listed in
// the AFFIX contract, so a bad affix cannot smuggle in an unknown stat.

import { BASE_ITEMS, AFFIXES, PAMOR, SET_ITEMS, RARITY, CONSUMABLES, SLOTS } from './data/items.js';
import { BLESSINGS } from './data/blessings.js';
import { CLASSES } from './classes.js';
import { clamp, rand, randInt } from './config.js';

// Stats that scale with item level as a flat amount.
const FLAT_STATS = new Set([
  'dmgFlat', 'armor', 'hpFlat', 'manaFlat', 'lifeOnHit', 'lifeOnKill',
  'poisonFlat', 'burnFlat', 'shockFlat', 'radius',
]);
// Stats that are percentages and scale only gently.
const PCT_STATS = new Set([
  'dmgPct', 'armorPct', 'hpPct', 'manaPct', 'atkSpeed', 'moveSpeed',
  'critChance', 'critDamage', 'aoePct', 'cdr', 'manaCost', 'resAll',
  'resPoison', 'resFire', 'resShock', 'luck', 'xpBonus', 'goldBonus',
]);

const ZERO_STATS = () => ({
  dmgFlat: 0, dmgPct: 0, armor: 0, armorPct: 0, hpFlat: 0, hpPct: 0,
  manaFlat: 0, manaPct: 0, critChance: 0, critDamage: 0, atkSpeed: 0,
  moveSpeed: 0, lifeOnHit: 0, lifeOnKill: 0, poisonFlat: 0, burnFlat: 0,
  shockFlat: 0, aoePct: 0, radius: 0, projAdd: 0, resAll: 0, resPoison: 0,
  resFire: 0, resShock: 0, manaCost: 0, cdr: 0, luck: 0, xpBonus: 0,
  goldBonus: 0,
});

let uidCounter = 1;
export function nextUid() { return 'i' + (uidCounter++) + '-' + Date.now().toString(36); }

export function baseById(id) { return BASE_ITEMS[id] || null; }
export function rarityOf(id) { return RARITY[id] || RARITY.putih; }

// ── rolling ────────────────────────────────────────────────────────────────

function pickRarity(ilvl, rng) {
  const w = {
    putih: Math.max(6, 46 - ilvl * 1.4),
    biru: 44,
    kuning: 10 + ilvl * 0.6,
    merah: 2 + ilvl * 0.28,
  };
  const total = w.putih + w.biru + w.kuning + w.merah;
  let r = rng() * total;
  if ((r -= w.putih) < 0) return 'putih';
  if ((r -= w.biru) < 0) return 'biru';
  if ((r -= w.kuning) < 0) return 'kuning';
  return 'merah';
}

function affixValue(a, ilvl, rng) {
  const base = a.min + rng() * Math.max(0, a.max - a.min);
  if (FLAT_STATS.has(a.stat)) return Math.max(1, Math.round(base * (1 + ilvl * 0.08)));
  if (PCT_STATS.has(a.stat)) return Math.round(base * (1 + Math.max(0, ilvl - a.ilvlMin) * 0.02));
  return Math.round(base);
}

// Rolls a complete item for a base type.
export function rollItem(baseId, ilvl, rng = Math.random, forcedRarity = null) {
  const base = BASE_ITEMS[baseId];
  if (!base) return null;
  const rarityId = forcedRarity || pickRarity(ilvl, rng);
  const rarity = rarityOf(rarityId);
  const count = rarity.affixes || 0;

  const pool = AFFIXES.filter((a) => {
    if (ilvl < a.ilvlMin || ilvl > a.ilvlMax) return false;
    if (!a.slots.includes(base.slot)) return false;
    return true;
  });

  const chosen = [];
  const usedStats = new Set();
  for (let i = 0; i < count && pool.length; i++) {
    const total = pool.reduce((s, a) => s + (usedStats.has(a.stat) ? 0 : a.weight), 0);
    if (total <= 0) break;
    let r = rng() * total;
    let pick = null;
    for (const a of pool) {
      if (usedStats.has(a.stat)) continue;
      r -= a.weight;
      if (r <= 0) { pick = a; break; }
    }
    if (!pick) {
      pick = pool.find((a) => !usedStats.has(a.stat));
      if (!pick) break;
    }
    usedStats.add(pick.stat);
    chosen.push({
      id: pick.id,
      stat: pick.stat,
      kind: pick.kind,
      name: pick.name,
      value: affixValue(pick, ilvl, rng),
    });
  }

  // A keris may carry a pamor: the layered metal pattern a blade-smith folds
  // into the steel. It is a passive, and it is the most class-defining affix
  // in the game.
  let pamor = null;
  const isKeris = baseId.includes('keris');
  if (isKeris && PAMOR.length) {
    const chance = rarityId === 'putih' ? 0.15 : rarityId === 'biru' ? 0.4 : 0.85;
    if (rng() < chance) {
      const p = PAMOR[randInt(0, PAMOR.length - 1)];
      pamor = { id: p.id, name: p.name, stat: p.stat, value: p.min + Math.floor(rng() * (p.max - p.min + 1)) };
    }
  }

  let setId = null;
  for (const [sid, s] of Object.entries(SET_ITEMS)) {
    if (s.pieces.includes(baseId)) { setId = sid; break; }
  }

  return {
    uid: nextUid(),
    base: baseId,
    name: base.name,
    slot: base.slot,
    ilvl,
    rarity: rarityId,
    affixes: chosen,
    pamor,
    setId,
  };
}

// A random drop appropriate to the current depth.
export function generateDrop(ilvl, rng = Math.random, cls = null) {
  const weapons = Object.entries(BASE_ITEMS)
    .filter(([, b]) => b.slot === 'weapon')
    .map(([k]) => k);
  const armour = Object.entries(BASE_ITEMS)
    .filter(([, b]) => ['chest', 'legs', 'helm', 'offhand', 'amulet', 'ring'].includes(b.slot))
    .map(([k]) => k);

  // A drop is more likely to be a weapon than a piece of armour, and slightly
  // more likely to be usable by the character's own class.
  let pool = rng() < 0.42 ? weapons : armour;
  if (cls) {
    const usable = pool.filter((id) => {
      const c = BASE_ITEMS[id].cls;
      return !c.length || c.includes(cls);
    });
    if (usable.length && rng() < 0.7) pool = usable;
  }
  const baseId = pool[randInt(0, pool.length - 1)];
  return rollItem(baseId, ilvl, rng);
}

// ── naming and stats ───────────────────────────────────────────────────────

// Prefix and suffix assemble into a Diablo-style item name.
export function itemName(item) {
  if (!item) return '';
  const base = BASE_ITEMS[item.base];
  if (!base) return item.name || '?';
  if (item.rarity === 'putih' && !item.pamor) return base.name;
  const pre = item.affixes.find((a) => a.kind === 'prefix');
  const suf = item.affixes.find((a) => a.kind === 'suffix');
  let n = base.name;
  if (pre) n = pre.name + ' ' + n;
  if (suf) n = n + ' ' + suf.name;
  if (item.pamor) n = n + ' ' + item.pamor.name;
  return n;
}

export function itemStats(item) {
  const s = ZERO_STATS();
  if (!item) return s;
  for (const a of item.affixes) {
    if (a.stat in s) s[a.stat] += a.value;
  }
  if (item.pamor && item.pamor.stat in s) s[item.pamor.stat] += item.pamor.value;
  return s;
}

// Set bonuses for the pieces a character is wearing.
export function setBonuses(equipped) {
  const out = [];
  const worn = Object.values(equipped).filter(Boolean);
  for (const [sid, s] of Object.entries(SET_ITEMS)) {
    const have = worn.filter((it) => it.setId === sid).length;
    if (have >= 2 && s.bonus2) out.push({ set: sid, name: s.name, count: have, bonus: s.bonus2 });
    if (have >= 3 && s.bonus3) out.push({ set: sid, name: s.name, count: have, bonus: s.bonus3 });
  }
  return out;
}

export function canEquip(char, item) {
  if (!char || !item) return false;
  const base = BASE_ITEMS[item.base];
  if (!base) return false;
  if (base.cls && base.cls.length && !base.cls.includes(char.cls)) return false;
  return true;
}

export function sellValue(item) {
  if (!item) return 0;
  const base = BASE_ITEMS[item.base];
  const tier = { putih: 1, biru: 3, kuning: 7, merah: 14 }[item.rarity] || 1;
  return Math.max(5, Math.round((item.ilvl * 6 + tier * 25) * 0.8));
}

// ── character sheet ────────────────────────────────────────────────────────

// Everything a character is, resolved into one flat stat block.
export function charStats(char) {
  const cls = CLASSES[char.cls];
  if (!cls) return null;
  const lv = Math.max(1, char.level);
  const g = cls.growth;
  const st = char.stats || { daya: 0, vitalitas: 0, fokus: 0 };

  const out = ZERO_STATS();
  out.dmgPct += st.daya * 8;
  out.armor += st.daya * 2;
  out.hpFlat += st.vitalitas * 6;
  out.manaFlat += st.fokus * 4;
  out.critChance += st.fokus * 0.6;

  // Equipment
  const equipped = char.equipped || {};
  let weapon = null;
  for (const slot of SLOTS) {
    const it = equipped[slot];
    if (!it) continue;
    if (slot === 'weapon') weapon = it;
    const s = itemStats(it);
    for (const k in s) out[k] += s[k];
  }
  if (weapon) {
    const wb = BASE_ITEMS[weapon.base];
    if (wb && wb.dmg) {
      out.dmgMin = wb.dmg[0];
      out.dmgMax = wb.dmg[1];
    }
    if (wb && wb.atkSpeed) out.atkSpeedPct = (out.atkSpeedPct || 0) + (wb.atkSpeed - 1) * 100;
  } else {
    out.dmgMin = cls.base.dmg[0];
    out.dmgMax = cls.base.dmg[1];
  }

  // Blessings
  for (const bid of char.blessings || []) {
    const b = BLESSINGS[bid];
    if (!b || !b.mods) continue;
    for (const k in b.mods) if (k in out) out[k] += b.mods[k];
  }

  const maxHp = Math.round((cls.base.hp + g.hp * (lv - 1) + st.vitalitas * 6) * (1 + out.hpPct / 100) + out.hpFlat);
  const maxMana = Math.round((cls.base.mana + g.mana * (lv - 1) + st.fokus * 4) * (1 + out.manaPct / 100) + out.manaFlat);
  const armor = Math.round((cls.base.armor + g.armor * (lv - 1) + st.daya * 2) * (1 + out.armorPct / 100) + out.armor);

  // Every stat is exposed directly on the returned object AND under `stats`.
  // Combat code reads them as `p.stats.dmgPct` and friends; returning only a
  // hand-picked subset once produced `undefined * number = NaN` damage that
  // silently zeroed out the whole game.
  return {
    ...out,
    stats: out,
    maxHp: Math.max(1, maxHp),
    maxMana: Math.max(0, maxMana),
    armor: Math.max(0, armor),
    dmgMin: out.dmgMin || cls.base.dmg[0],
    dmgMax: out.dmgMax || cls.base.dmg[1],
    critChance: clamp(out.critChance, 0, 85),
    critDamage: out.critDamage,
    atkSpeed: 1 + out.atkSpeed / 100,
    moveSpeed: clamp(cls.base.speed * (1 + out.moveSpeed / 100), 0.4, 2.2),
    lifeOnHit: out.lifeOnHit,
    lifeOnKill: out.lifeOnKill,
    poisonFlat: out.poisonFlat,
    burnFlat: out.burnFlat,
    shockFlat: out.shockFlat,
    resAll: out.resAll,
    resPoison: out.resPoison,
    resFire: out.resFire,
    resShock: out.resShock,
    manaCost: clamp(out.manaCost, -60, 70),
    cdr: clamp(out.cdr, 0, 70),
    luck: out.luck,
    xpBonus: out.xpBonus,
    goldBonus: out.goldBonus,
    projAdd: out.projAdd,
    aoePct: out.aoePct,
    radius: out.radius,
    setBonuses: setBonuses(equipped),
  };
}

// XP needed to reach the next level.
export function xpForLevel(level) {
  const base = 42;
  const grow = 1.34;
  return Math.round(base * Math.pow(grow, Math.max(0, level - 1)));
}

// Applies the class-specific passives.
export function applyPassives(clsId, stats, char) {
  if (clsId === 'satria') {
    stats.dodge = 8 + (char.skills?.benteng_karung ? (char.skills.benteng_karung - 1) * 2 : 0);
  }
  if (clsId === 'pemburu') {
    stats.critChance += (char.skills?.mata_elang ? (char.skills.mata_elang - 1) * 4 : 0);
  }
  return stats;
}

export { BASE_ITEMS, AFFIXES, PAMOR, SET_ITEMS, RARITY, CONSUMABLES, SLOTS };
