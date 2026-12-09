// DIOBLO — Loka Kadhaton · bestiary.
//
// Inspired by regional tales, performance traditions and modern urban legends.
// See data/lore.js and docs/bestiary.md for context and fictional adaptations.
// Behaviour is tuned for an action-RPG: readable windups, punishable tells,
// and a distinct threat profile per creature.

export const MONSTERS = {
  tuyul: {
    id: 'tuyul', name: 'Tuyul', tier: 1,
    hp: 24, dmg: [3, 6], armor: 0, speed: 1.55,
    ai: 'chase', attack: { type: 'melee', range: 1.0, cd: 1.0, windup: 0.30 },
    resist: {}, xp: 7, gold: [2, 8], traits: ['steals_gold'],
    source: 'Jawa',
  },
  jenglot: {
    id: 'jenglot', name: 'Jenglot', tier: 1,
    hp: 18, dmg: [2, 5], armor: 0, speed: 1.7,
    ai: 'chase', attack: { type: 'melee', range: 0.9, cd: 0.85, windup: 0.22 },
    resist: {}, xp: 8, gold: [1, 6], traits: ['drains_hp'],
    source: 'Jawa',
  },
  pocong: {
    id: 'pocong', name: 'Pocong', tier: 1,
    hp: 58, dmg: [6, 11], armor: 6, speed: 0.75,
    ai: 'chase', attack: { type: 'melee', range: 1.1, cd: 1.5, windup: 0.45 },
    resist: { poison: 0.5 }, xp: 14, gold: [3, 12], traits: ['slow_aura'],
    source: 'Melayu, Jawa',
  },
  genderuwo: {
    id: 'genderuwo', name: 'Genderuwo', tier: 2,
    hp: 130, dmg: [12, 20], armor: 12, speed: 1.15,
    ai: 'chase', attack: { type: 'melee', range: 1.5, cd: 1.9, windup: 0.65 },
    resist: { poison: 0.35 }, xp: 42, gold: [14, 40], traits: ['hurls_rock'],
    source: 'Jawa',
  },
  penanggalan: {
    id: 'penanggalan', name: 'Penanggalan', tier: 2,
    hp: 64, dmg: [8, 14], armor: 3, speed: 1.35,
    ai: 'flanker', attack: { type: 'drain', range: 1.2, cd: 1.4, windup: 0.40 },
    resist: {}, xp: 30, gold: [10, 28], traits: ['flies', 'drains_hp'],
    source: 'Melayu, Indonesia',
  },
  mamat: {
    id: 'mamat', name: 'Mamat', tier: 3,
    hp: 88, dmg: [9, 16], armor: 5, speed: 1.0,
    ai: 'caster', attack: { type: 'ranged', range: 6.5, cd: 2.2, windup: 0.70 },
    resist: { poison: 0.5 }, xp: 46, gold: [16, 46], traits: ['casts_curse'],
    source: 'Melayu',
  },
  sintren: {
    id: 'sintren', name: 'Sintren', tier: 3,
    hp: 96, dmg: [10, 17], armor: 6, speed: 1.5,
    ai: 'support', attack: { type: 'melee', range: 1.2, cd: 1.3, windup: 0.35 },
    resist: {}, xp: 54, gold: [18, 50], traits: ['summons_minions'],
    source: 'Jawa',
  },
  susuk: {
    id: 'susuk', name: 'Susuk', tier: 3,
    hp: 104, dmg: [11, 19], armor: 8, speed: 1.25,
    ai: 'chase', attack: { type: 'melee', range: 1.2, cd: 1.4, windup: 0.50 },
    resist: { poison: 0.6 }, xp: 58, gold: [20, 55], traits: ['curse_dmg'],
    source: 'Melayu, Indonesia',
  },
  wewe_gombel: {
    id: 'wewe_gombel', name: 'Wewe Gombel', tier: 4,
    hp: 190, dmg: [15, 26], armor: 14, speed: 0.9,
    ai: 'chase', attack: { type: 'immobilise', range: 1.3, cd: 3.0, windup: 0.75 },
    resist: { poison: 0.3 }, xp: 92, gold: [34, 84], traits: ['immobilises'],
    source: 'Jawa',
  },
  keong_emas: {
    id: 'keong_emas', name: 'Keong Emas', tier: 4,
    hp: 150, dmg: [14, 24], armor: 20, speed: 0.85,
    ai: 'charger', attack: { type: 'melee', range: 1.6, cd: 2.4, windup: 0.60 },
    resist: { shock: 0.5 }, xp: 105, gold: [40, 120], traits: ['treasure_warden'],
    source: 'Jawa',
  },

  babi_ngepet: {
    id: 'babi_ngepet', name: 'Babi Ngepet', tier: 1,
    hp: 32, dmg: [4, 8], armor: 3, speed: 1.35,
    ai: 'charger', attack: { type: 'rush', range: 3.4, cd: 1.65, windup: 0.66 },
    resist: {}, xp: 10, gold: [4, 14], traits: ['charge'],
    source: 'Jawa',
  },
  kuntilanak: {
    id: 'kuntilanak', name: 'Kuntilanak', tier: 1,
    hp: 34, dmg: [5, 9], armor: 1, speed: 1.2,
    ai: 'flanker', attack: { type: 'blink', range: 3.8, cd: 1.85, windup: 0.83 },
    resist: { poison: 0.25 }, xp: 13, gold: [5, 12], traits: ['blink'],
    source: 'Indonesia',
  },
  hantu_jeruk_purut: {
    id: 'hantu_jeruk_purut', name: 'Hantu Jeruk Purut', tier: 1,
    hp: 28, dmg: [4, 7], armor: 0, speed: 1.1,
    ai: 'caster', attack: { type: 'twins', range: 5.5, cd: 2.1, windup: 0.72 },
    resist: {}, xp: 14, gold: [4, 14], traits: ['twin_shot'],
    source: 'Jakarta',
  },
  cindaku: {
    id: 'cindaku', name: 'Cindaku', tier: 2,
    hp: 75, dmg: [8, 14], armor: 6, speed: 1.62,
    ai: 'flanker', attack: { type: 'pounce', range: 3.3, cd: 1.6, windup: 0.61 },
    resist: {}, xp: 29, gold: [11, 26], traits: ['pounce'],
    source: 'Jambi',
  },
  ahool: {
    id: 'ahool', name: 'Ahool', tier: 2,
    hp: 76, dmg: [9, 15], armor: 3, speed: 1.18,
    ai: 'ranged', attack: { type: 'echo', range: 4.1, cd: 2.1, windup: 0.96 },
    resist: {}, xp: 33, gold: [10, 30], traits: ['flies', 'sonic_ring'],
    source: 'Jawa Barat',
  },
  orang_bati: {
    id: 'orang_bati', name: 'Orang Bati', tier: 2,
    hp: 60, dmg: [8, 13], armor: 2, speed: 1.55,
    ai: 'flanker', attack: { type: 'dive', range: 4.6, cd: 1.9, windup: 0.65 },
    resist: {}, xp: 31, gold: [10, 28], traits: ['flies', 'dive'],
    source: 'Maluku',
  },
  banaspati: {
    id: 'banaspati', name: 'Banaspati', tier: 2,
    hp: 70, dmg: [10, 17], armor: 4, speed: 1.05,
    ai: 'caster', attack: { type: 'flare', range: 5.3, cd: 2.2, windup: 0.95 },
    resist: { fire: 0.65 }, xp: 37, gold: [12, 32], traits: ['fire_burst'],
    source: 'Jawa',
  },
  leak: {
    id: 'leak', name: 'Leak', tier: 3,
    hp: 92, dmg: [9, 16], armor: 5, speed: 1.25,
    ai: 'caster', attack: { type: 'fan', range: 6, cd: 2.25, windup: 0.8 },
    resist: { fire: 0.4 }, xp: 49, gold: [18, 48], traits: ['fire_fan'],
    source: 'Bali',
  },
  kuyang: {
    id: 'kuyang', name: 'Kuyang', tier: 3,
    hp: 82, dmg: [9, 15], armor: 4, speed: 1.48,
    ai: 'flanker', attack: { type: 'siphon', range: 3.1, cd: 2, windup: 0.78 },
    resist: { poison: 0.35 }, xp: 48, gold: [16, 44], traits: ['flies', 'drains_hp'],
    source: 'Kalimantan',
  },
  palasik: {
    id: 'palasik', name: 'Palasik', tier: 3,
    hp: 84, dmg: [8, 14], armor: 5, speed: 1.15,
    ai: 'caster', attack: { type: 'wither', range: 5.2, cd: 2.3, windup: 0.86 },
    resist: { poison: 0.4 }, xp: 50, gold: [18, 48], traits: ['drains_mana'],
    source: 'Sumatra Barat',
  },
  // ── bosses ───────────────────────────────────────────────────────────────
  buto_ijo: {
    id: 'buto_ijo', name: 'Buto Ijo', tier: 5, boss: true, phases: 2,
    hp: 430, dmg: [18, 28], armor: 16, speed: 1.05,
    ai: 'boss', attack: { type: 'quake', range: 4.6, cd: 1.85, windup: 0.93 },
    resist: { poison: 0.5 }, xp: 230, gold: [100, 260], traits: ['charge', 'stomp'],
    source: 'Jawa',
  },
  rangda: {
    id: 'rangda', name: 'Rangda', tier: 5, boss: true, phases: 2,
    hp: 910, dmg: [24, 38], armor: 20, speed: 1.2,
    ai: 'boss', attack: { type: 'hex', range: 6.3, cd: 2.1, windup: 1.02 },
    resist: { fire: 0.35, poison: 0.5 }, xp: 510, gold: [220, 490], traits: ['curse_seal', 'volley'],
    source: 'Bali',
  },
  sundel_bolong: {
    id: 'sundel_bolong', name: 'Sundel Bolong', tier: 5, boss: true,
    hp: 720, dmg: [21, 34], armor: 18, speed: 1.25,
    ai: 'boss', attack: { type: 'pattern', range: 5.3, cd: 1.8, windup: 0.60 },
    resist: { poison: 0.5 }, xp: 420, gold: [180, 420], traits: ['veilstep', 'spirit_drain'],
    phases: 2,
    source: 'Jawa',
  },
  bujang_ganong: {
    id: 'bujang_ganong', name: 'Bujang Ganong', tier: 5, boss: true,
    hp: 1120, dmg: [26, 41], armor: 24, speed: 0.95,
    ai: 'boss', attack: { type: 'pattern', range: 6.4, cd: 2.4, windup: 0.80 },
    resist: { fire: 0.4 }, xp: 560, gold: [240, 520], traits: ['fire_fan', 'dance'],
    phases: 2,
    source: 'Jawa',
  },
  nyai_roro_kidul: {
    id: 'nyai_roro_kidul', name: 'Nyi Roro Kidul', tier: 5, boss: true,
    hp: 1520, dmg: [30, 49], armor: 22, speed: 1.35,
    ai: 'boss', attack: { type: 'pattern', range: 5.6, cd: 1.9, windup: 0.65 },
    resist: { shock: 0.5, poison: 0.5 }, xp: 900, gold: [420, 900], traits: ['soul_drain', 'tides'],
    phases: 3,
    source: 'Sunda, Jawa',
  },
  batara_kala: {
    id: 'batara_kala', name: 'Batara Kala', tier: 5, boss: true,
    hp: 2200, dmg: [34, 56], armor: 30, speed: 1.0,
    ai: 'boss', attack: { type: 'pattern', range: 5.9, cd: 2.0, windup: 0.75 },
    resist: {}, xp: 1500, gold: [900, 1800], traits: ['devours', 'eclipse'],
    phases: 3,
    source: 'Jawa',
  },
};

// Champion modifiers — the Diablo 1 "unique monster" trick.
export const CHAMPION_MODS = {
  cepat: { id: 'cepat', name: 'Cepat', desc: 'Bergerak jauh lebih cepat.', speed: 1.45, color: '#7fe8f2' },
  tahan: { id: 'tahan', name: 'Tahan', desc: 'Jauh lebih tough.', hp: 2.2, armor: 1.8, color: '#e0b93c' },
  kebas: { id: 'kebas', name: 'Kebas Sihir', desc: 'Menangkis sihir.', magicRes: 0.7, color: '#7b6bb0' },
  beracun: { id: 'beracun', name: 'Kebal Racun', desc: 'Acuan racun tidak berkutuk.', poisonRes: 1.0, color: '#6a9a3c' },
  aura_api: { id: 'aura_api', name: 'Aura Api', desc: 'Membakar yang mendekat.', aura: 'fire', color: '#ff9a3c' },
 berubah: { id: 'berubah', name: 'Berubah-ubah', desc: 'Tingkahnya tidak tertebak.', erratic: true, color: '#f0d070' },
};

export const CHAMPION_TITLES = [
  'Peni Arang', 'Si Keras', 'Mata Tunggal', 'Rambut Basah', 'Tanpa Nama',
  'Bunga Mawar', 'Lidah Api', 'Bayangan Panjang', 'Taring Emas', 'Jari Hitam',
];

// Which champions can appear, by tier.
export const CHAMPION_POOL = {
  1: ['cepat'],
  2: ['cepat', 'tahan'],
  3: ['tahan', 'kebas', 'beracun'],
  4: ['kebas', 'beracun', 'aura_api', 'berubah'],
  5: ['cepat', 'tahan', 'aura_api'],
};

export function monsterById(id) {
  return MONSTERS[id] || null;
}
