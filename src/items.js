// DIOBLO — Loka Kadhaton · item engine.
//
// Rolls items from the tables in data/items.js and aggregates every stat a
// character ends up with. The engine only ever reads the stat keys listed in
// the AFFIX contract, so a bad affix cannot smuggle in an unknown stat.

import { BASE_ITEMS, AFFIXES, PAMOR, SET_ITEMS, RARITY, CONSUMABLES, SLOTS } from './data/items.js';
import { BLESSINGS } from './data/blessings.js';
import { CLASSES } from './classes.js';
import { nextUid } from './plain-item.js';
import { clamp } from './config.js';
import { applyBlessingStats } from './blessings-engine.js';
import { applyProgressionStats } from './progression.js';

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

export { nextUid };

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
      const p = PAMOR[Math.floor(rng() * PAMOR.length)];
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

// Introduce base pieces at their authored floor. Rarity and affixes are
// rolled independently, so even the first keris can have a distinctive pamor.
const dropBases = Object.keys(BASE_ITEMS).filter(id => SLOTS.includes(BASE_ITEMS[id].slot));
const tiers = [...new Set(dropBases.map(id => BASE_ITEMS[id].levelReq))].sort((a,b) => b-a);
const dropTables = tiers.map(level => {
  const eligible = dropBases.filter(id => BASE_ITEMS[id].levelReq <= level);
  const weapons = eligible.filter(id => BASE_ITEMS[id].slot === 'weapon');
  const armor = eligible.filter(id => BASE_ITEMS[id].slot !== 'weapon');
  const poolFor = (cls, pool) => pool.filter(id => canEquip({cls}, {base:id}));
  const personal = Object.fromEntries(Object.keys(CLASSES).map(cls =>
    [cls, {weapons:poolFor(cls,weapons), armor:poolFor(cls,armor)}]));
  return {level, weapons, armor, personal};
});

function dropTable(ilvl) {
  return dropTables.find(tier => tier.level <= Math.max(1, ilvl));
}

export function generateDrop(ilvl, rng = Math.random, cls = null) {
  const table = dropTable(ilvl);
  const personal = table.personal[cls];
  let pool;
  if (cls === 'pesilat') {
    pool = personal.armor;
  } else {
    const group = rng() < .42 ? 'weapons' : 'armor';
    pool = personal && rng() < .7 ? personal[group] : table[group];
  }
  return rollItem(pool[Math.floor(rng() * pool.length)], ilvl, rng);
}

// A treasure room should offer a piece the current hero can equip. Fill
// empty slots first; a fully dressed hero still finds wearable alternatives.
export function generateChestDrop(ilvl, char, rng = Math.random) {
  const personal = dropTable(ilvl).personal[char.cls];
  const wearable = [...personal.weapons,...personal.armor];
  const missing = wearable.filter(base => !char.equipped?.[BASE_ITEMS[base].slot]);
  const pool = missing.length ? missing : wearable;
  const base = pool[Math.floor(rng()*pool.length)];
  const rolled = pickRarity(ilvl,rng);
  return rollItem(base,ilvl,rng,rolled==='putih'?'biru':rolled);
}

// ── naming and stats ───────────────────────────────────────────────────────

// Prefix and suffix assemble into a Diablo-style item name.
export function itemName(item) {
  if (!item) return '';
  if (item.legendary && item.name) return item.name;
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
  // Read base IDs so older saved items and starter-shaped equipment work.
  // An item must actually be worn in its proper slot to count.
  const worn = new Set();
  for (const [slot,item] of Object.entries(equipped)) {
    if (item && BASE_ITEMS[item.base]?.slot === slot) worn.add(item.base);
  }
  for (const [id,set] of Object.entries(SET_ITEMS)) {
    const count = set.pieces.filter(base => worn.has(base)).length;
    if (count < 2) continue;
    const tier = Math.min(3,count);
    out.push({set:id,name:set.name,count,bonus:set['bonus'+tier],
      bonusEn:set['bonus'+tier+'En'],mods:set.tiers[tier]});
  }
  return out;
}

export function canEquip(char, item) {
  if (!char || !item) return false;
  const base = BASE_ITEMS[item.base];
  if (!base) return false;
  if (char.cls==='pesilat' && (base.slot==='weapon'||base.slot==='offhand')) return false;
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
    if (char.cls==='pesilat' && (slot==='weapon'||slot==='offhand')) continue;
    out.armor += BASE_ITEMS[it.base]?.armor || 0;
    if (slot === 'weapon') weapon = it;
    const s = itemStats(it);
    for (const k in s) out[k] += s[k];
  }
  const weaponBase = BASE_ITEMS[weapon?.base];
  [out.dmgMin,out.dmgMax] = weaponBase?.dmg || cls.base.dmg;
  const setEquipment = char.cls==='pesilat' ? {...equipped,weapon:null,offhand:null} : equipped;
  const bonuses = setBonuses(setEquipment);
  for (const {mods} of bonuses) {
    for (const [key,value] of Object.entries(mods)) out[key] += value;
  }

  // Unarmed damage grows with training in place of a weapon's base roll.
  if (char.cls==='pesilat') {
    const training=(lv-1)*g.dmg;
    out.dmgMin+=training;
    out.dmgMax+=training;
  }

  out.dmgMin += out.dmgFlat;
  out.dmgMax += out.dmgFlat;

  // Blessings
  for (const bid of char.blessings || []) {
    const b = BLESSINGS[bid];
    if (!b || !b.mods) continue;
    for (const k in b.mods) if (k in out) out[k] += b.mods[k];
  }
  applyBlessingStats(char, out);
  applyProgressionStats(char, out);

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
    atkSpeed: (weaponBase?.atkSpeed || 1) * (1 + out.atkSpeed / 100),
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
    setBonuses: bonuses,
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
