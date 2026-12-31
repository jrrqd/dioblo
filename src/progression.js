// DIOBLO — Loka Kadhaton · Level 60 Progression & Specialization System.
//
// Aligns with docs/ROADMAP.md milestones while keeping strict isolation:
// - Campaign permanent progression lives under char.progression
// - Temporary Uji Pusaka upgrades live under char.runUpgrades
// - Online multiplayer mastery bitmask (char.mastery, Lv. 2..14) is untouched
// - Existing v1 saves migrate safely with zero data loss

import { CLASSES } from './classes.js';

export const PROGRESSION_VERSION = 1;

export const MILESTONES = [
  { level: 1,  id: 'fundamentals', name: ['Dasar Keprajuritan', 'Fundamentals'] },
  { level: 15, id: 'specialization', name: ['Spesialisasi', 'Specialization'] },
  { level: 25, id: 'mutation', name: ['Mutasi Jurus', 'Skill Mutation'] },
  { level: 35, id: 'ultimate', name: ['Puncak Jurus', 'Ultimate Empowerment'] },
  { level: 45, id: 'legendary_passive', name: ['Pasif Legendaris', 'Legendary Passive'] },
  { level: 60, id: 'awakening', name: ['Kebangkitan Pusaka', 'Pusaka Awakening'] },
];

export const SPECIALIZATIONS = {
  satria: [
    {
      id: 'panglima_perang',
      name: ['Panglima Perang', 'War Commander'],
      desc: ['Kerusakan +15%, jangkauan sabetan +15%.', 'Damage +15%, slash reach +15%.'],
      mods: { dmgPct: 15, aoePct: 15 },
    },
    {
      id: 'penjaga_kraton',
      name: ['Penjaga Kraton', 'Kraton Sentinel'],
      desc: ['Armor +25%, Darah maksimum +15%, ketahanan +10%.', 'Armor +25%, max health +15%, all resistances +10%.'],
      mods: { armorPct: 25, hpPct: 15, resAll: 10 },
    },
    {
      id: 'kesatria_api',
      name: ['Kesatria Api', 'Flame Knight'],
      desc: ['Kerusakan api +8, peluang kritik +10%, jeda jurus -10%.', 'Fire damage +8, crit chance +10%, cooldown reduction +10%.'],
      mods: { burnFlat: 8, critChance: 10, cdr: 10 },
    },
  ],
  pemburu: [
    {
      id: 'penembak_jitu',
      name: ['Penembak Jitu', 'Marksman'],
      desc: ['Peluang kritik +14%, kerusakan kritik +35%.', 'Crit chance +14%, crit damage +35%.'],
      mods: { critChance: 14, critDamage: 35 },
    },
    {
      id: 'penguasa_rimba',
      name: ['Penguasa Rimba', 'Jungle Lord'],
      desc: ['Kecepatan gerak +12%, kecepatan serang +12%, proyektil +1.', 'Move speed +12%, attack speed +12%, +1 projectile.'],
      mods: { moveSpeed: 12, atkSpeed: 12, projAdd: 1 },
    },
    {
      id: 'pemburu_racun',
      name: ['Pemburu Racun', 'Venom Stalker'],
      desc: ['Kerusakan racun +10, biaya Roh -15%, jeda jurus -10%.', 'Poison damage +10, spirit cost -15%, cooldowns -10%.'],
      mods: { poisonFlat: 10, manaCost: 15, cdr: 10 },
    },
  ],
  dukun: [
    {
      id: 'pemanggil_arwah',
      name: ['Pemanggil Arwah', 'Spirit Caller'],
      desc: ['Roh maksimum +25%, biaya Roh -15%, jeda jurus -12%.', 'Max spirit +25%, spirit cost -15%, cooldowns -12%.'],
      mods: { manaPct: 25, manaCost: 15, cdr: 12 },
    },
    {
      id: 'penguasa_badai',
      name: ['Penguasa Badai', 'Storm Sovereign'],
      desc: ['Kerusakan petir +10, peluang kritik +12%, kerusakan +12%.', 'Shock damage +10, crit chance +12%, damage +12%.'],
      mods: { shockFlat: 10, critChance: 12, dmgPct: 12 },
    },
    {
      id: 'ilmu_hitam',
      name: ['Ilmu Hitam', 'Dark Arts'],
      desc: ['Kerusakan +20%, sedot nyawa +4 per pukulan.', 'Damage +20%, +4 life on hit.'],
      mods: { dmgPct: 20, lifeOnHit: 4 },
    },
  ],
  pesilat: [
    {
      id: 'pukulan_guntur',
      name: ['Pukulan Guntur', 'Thunder Fist'],
      desc: ['Kerusakan petir +9, kecepatan serang +15%, kerusakan +12%.', 'Shock damage +9, attack speed +15%, damage +12%.'],
      mods: { shockFlat: 9, atkSpeed: 15, dmgPct: 12 },
    },
    {
      id: 'bayangan_maut',
      name: ['Bayangan Maut', 'Lethal Shadow'],
      desc: ['Peluang kritik +15%, kecepatan gerak +14%, kerusakan kritik +25%.', 'Crit chance +15%, move speed +14%, crit damage +25%.'],
      mods: { critChance: 15, moveSpeed: 14, critDamage: 25 },
    },
    {
      id: 'tenaga_dalam',
      name: ['Tenaga Dalam', 'Inner Force'],
      desc: ['Darah +15%, Roh +20%, jeda jurus -15%.', 'Health +15%, spirit +20%, cooldowns -15%.'],
      mods: { hpPct: 15, manaPct: 20, cdr: 15 },
    },
  ],
};

// Level 25 skill mutations (2 choices per class).
export const SKILL_MUTATIONS = {
  satria: [
    { id: 'sabet_bara', skill: 'sabet_ganda', name: ['Sabetan Bara', 'Blazing Twin Slash'], mods: { burnFlat: 6, dmgPct: 10 } },
    { id: 'sabuk_badai', skill: 'sabuk_angin', name: ['Sabuk Badai', 'Tempest Sash'], mods: { aoePct: 20, cdr: 8 } },
  ],
  pemburu: [
    { id: 'biji_wabah', skill: 'biji_ular', name: ['Biji Wabah', 'Plague Seed'], mods: { poisonFlat: 8, aoePct: 15 } },
    { id: 'panah_guntur', skill: 'panah_angin', name: ['Panah Guntur', 'Storm Gale Arrow'], mods: { shockFlat: 7, critChance: 8 } },
  ],
  dukun: [
    { id: 'rantai_halilintar', skill: 'rantai_roh', name: ['Rantai Halilintar', 'Lightning Tether'], mods: { shockFlat: 9, cdr: 10 } },
    { id: 'kembang_neraka', skill: 'kembang_api', name: ['Kembang Neraka', 'Inferno Bloom'], mods: { burnFlat: 9, dmgPct: 12 } },
  ],
  pesilat: [
    { id: 'gema_gempa', skill: 'gema_telapak', name: ['Gema Gempa', 'Quake Palm'], mods: { shockFlat: 7, aoePct: 18 } },
    { id: 'cermin_surya', skill: 'cermin_batin', name: ['Cermin Surya', 'Solar Mirror'], mods: { critChance: 10, cdr: 10 } },
  ],
};

// Level 35 Ultimate Empowerment, Level 45 Legendary Passive, Level 60 Awakening.
export const CAPSTONE_BONUSES = {
  ultimate: { level: 35, mods: { dmgPct: 15, cdr: 10 } },
  legendary_passive: { level: 45, mods: { hpPct: 15, critChance: 8, resAll: 8 } },
  awakening: { level: 60, mods: { dmgPct: 25, hpPct: 20, manaPct: 20, atkSpeed: 12, moveSpeed: 8 } },
};

export function blankProgression() {
  return {
    v: PROGRESSION_VERSION,
    specialization: null,
    mutation: null,
    ultimateUnlocked: false,
    legendaryPassiveUnlocked: false,
    awakened: false,
  };
}

// Safe migration: attaches default progression without touching existing stats,
// skills, mastery bitmask, or inventory.
export function ensureProgression(char) {
  if (!char || typeof char !== 'object') return null;
  if (!char.progression || typeof char.progression !== 'object') {
    char.progression = blankProgression();
  }
  const p = char.progression;
  const lv = Math.max(1, char.level || 1);
  if (lv >= 35) p.ultimateUnlocked = true;
  if (lv >= 45) p.legendaryPassiveUnlocked = true;
  if (lv >= 60) p.awakened = true;
  return p;
}

export function unlockedMilestones(level) {
  const lv = Math.max(1, level || 1);
  return MILESTONES.filter(m => lv >= m.level);
}

export function chooseSpecialization(char, specId) {
  if (!char || !Object.hasOwn(CLASSES, char.cls)) return false;
  if ((char.level || 1) < 15) return false;
  const list = SPECIALIZATIONS[char.cls];
  if (!list || !list.some(s => s.id === specId)) return false;
  const p = ensureProgression(char);
  if (p.specialization) return false; // locked once chosen in campaign
  p.specialization = specId;
  return true;
}

export function chooseMutation(char, mutId) {
  if (!char || !Object.hasOwn(CLASSES, char.cls)) return false;
  if ((char.level || 1) < 25) return false;
  const list = SKILL_MUTATIONS[char.cls];
  if (!list || !list.some(m => m.id === mutId)) return false;
  const p = ensureProgression(char);
  if (p.mutation) return false;
  p.mutation = mutId;
  return true;
}

function addMods(out, mods) {
  if (!mods) return;
  for (const [k, v] of Object.entries(mods)) {
    if (k in out) out[k] += v;
  }
}

// Applies permanent campaign progression bonuses to charStats().
// Ignored during Uji Pusaka (where level starts at 1 and progression is blank).
export function applyProgressionStats(char, out) {
  const p = char?.progression;
  if (!p) return;
  const lv = Math.max(1, char.level || 1);
  if (p.specialization && lv >= 15) {
    const spec = SPECIALIZATIONS[char.cls]?.find(s => s.id === p.specialization);
    if (spec) addMods(out, spec.mods);
  }
  if (p.mutation && lv >= 25) {
    const mut = SKILL_MUTATIONS[char.cls]?.find(m => m.id === p.mutation);
    if (mut) addMods(out, mut.mods);
  }
  if (lv >= 35 && p.ultimateUnlocked) addMods(out, CAPSTONE_BONUSES.ultimate.mods);
  if (lv >= 45 && p.legendaryPassiveUnlocked) addMods(out, CAPSTONE_BONUSES.legendary_passive.mods);
  if (lv >= 60 && p.awakened) addMods(out, CAPSTONE_BONUSES.awakening.mods);
}
