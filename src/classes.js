// DIOBLO — Loka Kadhaton · player classes.
//
// Four classes, deliberately built around different verbs rather than
// different numbers: Satria closes and endures, Pemburu keeps distance and
// picks things apart, Dukun spends Roh and Pesilat builds a rhythm.
//
// Prose blurbs live in data/lore.js (CLASS_LORE) so there is one place for
// flavour text and no chance of the two drifting apart.

import { plainItem } from './plain-item.js';

export const STATS = {
  daya: { id: 'daya', name: 'Daya', desc: 'Menambah damage serangan dan armor.' },
  vitalitas: { id: 'vitalitas', name: 'Vitalitas', desc: 'Menambah HP maksimum.' },
  fokus: { id: 'fokus', name: 'Fokus', desc: 'Menambah Roh maksimum dan peluang kritik.' },
};

export const CLASSES = {
  satria: {
    id: 'satria',
    name: 'Satria',
    title: 'Penjaga Ambang',
    art: 'satria',
    color: '#41548c',
    accent: '#c8a03c',
    weaponHint: 'Keris, Tombak, Cakra',
    base: { hp: 120, mana: 40, armor: 24, dmg: [12, 16], speed: 1.00, reach: 1.15 },
    growth: { hp: 13, mana: 4, armor: 2.4, dmg: 1.5 },
    primary: { type: 'melee', cd: 0.55, arc: 2.7, dmgMult: 1.0, combo: 3 },
    skills: ['sabet_ganda', 'lunging_kaki', 'tahan_diri', 'sabuk_angin', 'kris_sembah'],
    passive: 'benteng_karung',
    startSkills: ['sabet'],
    startInv: ['keris', 'baju', 'obat', 'obat'],
    startGold: 120,
  },

  pemburu: {
    id: 'pemburu',
    name: 'Pemburu',
    title: 'Buruwan Rimba',
    art: 'pemburu',
    color: '#5d7a4a',
    accent: '#cfc4a0',
    weaponHint: 'Sumpit, Panah, Gada',
    base: { hp: 85, mana: 70, armor: 12, dmg: [9, 13], speed: 1.15, reach: 7.0 },
    growth: { hp: 9, mana: 8, armor: 1.6, dmg: 1.2 },
    primary: { type: 'ranged', cd: 0.28, projectile: 'dart', dmgMult: 1.0, speed: 9.0 },
    skills: ['biji_ular', 'lompat_pohon', 'jaring_laba_laba', 'panah_angin', 'kawanan_kera'],
    passive: 'mata_elang',
    startSkills: ['tembak'],
    startInv: ['sumpit', 'celana', 'obat', 'bai'],
    startGold: 120,
  },

  dukun: {
    id: 'dukun',
    name: 'Dukun',
    title: 'Pengikat Roh',
    art: 'dukun',
    color: '#55604a',
    accent: '#8b5a9c',
    weaponHint: 'Jimat, Kalung, Pusaka',
    base: { hp: 75, mana: 150, armor: 10, dmg: [16, 24], speed: 0.95, reach: 7.5 },
    growth: { hp: 8, mana: 16, armor: 1.4, dmg: 1.8 },
    primary: { type: 'spell', cd: 0.70, projectile: 'soul', dmgMult: 1.0, speed: 6.5, homing: true },
    skills: ['kembang_api', 'teluk', 'rantai_roh', 'jangkar', 'panggil_penanggalan'],
    passive: 'jimat_aktif',
    startSkills: ['panggil'],
    startInv: ['jimat', 'celana', 'bai', 'bai'],
    startGold: 140,
  },

  pesilat: {
    id:'pesilat', name:'Pesilat', title:'Penari Guntur', art:'pesilat',
    color:'#18655f', accent:'#77e8ce', weaponHint:'Tangan kosong, irama empat ketuk',
    base:{hp:99,mana:58,armor:16,dmg:[8,12],speed:1.1,reach:1.5},
    growth:{hp:10,mana:6,armor:1.9,dmg:.21},
    primary:{type:'melee',cd:.32,arc:1.3,dmgMult:1,combo:4},
    skills:['gema_telapak','langkah_kabut','cermin_batin','pusar_bayu','gong_langit'],
    passive:'napas_laras', startSkills:['rentak_empat'],
    startInv:['baju','celana','obat','bai'],startGold:120,
  },
};

export function classById(id) {
  return CLASSES[id] || null;
}

// Builds a fresh, level-1 character sheet.
export function makeCharacter(clsId, name, gender = 'male') {
  const c = classById(clsId);
  if (!c) return null;
  const ch = {
    cls: clsId,
    gender: gender === 'female' ? 'female' : 'male',
    name: (name || '').trim() || randomName(clsId,gender),
    level: 1,
    xp: 0,
    hp: c.base.hp,
    mana: c.base.mana,
    stats: { daya: 0, vitalitas: 0, fokus: 0 },
    skillPoints: 1,
    skills: {},
    gold: c.startGold,
    inv: [],
    equipped: { weapon: null, offhand: null, chest: null, legs: null, helm: null, amulet: null, ring: null },
    belt: [null, null, null, null],
    blessings: [],
    floor: 1,
    deepest: 0,
    kills: 0,
    bosses: 0,
    potions: { obat: 2, bai: 2 },
    time: 0,
  };
  if (clsId === 'pesilat') {
    ch.equipped.chest=plainItem('baju');
    ch.equipped.legs=plainItem('celana');
  }
  for (const s of c.startSkills) ch.skills[s] = 1;
  ch.skills[c.skills[0]] = 1;
  ch.runUpgrades = [];
  ch.upgradeFloors = [];
  ch.pendingUpgrade = false;
  return ch;
}

const NAMES = {
  satria: ['Wijaya', 'Gatotkaca', 'Kresna', 'Bima', 'Arjuna'],
  pemburu: ['Bagas', 'Krisna', 'Tromo', 'Danu', 'Wira'],
  dukun: ['Ki Ageng', 'Sangkara', 'Wartu', 'Made', 'Jatmiko'],
  pesilat: ['Jaka','Banyu','Raka','Bayu','Gilang'],
};

const FEMALE_NAMES = {
  satria:['Larasati','Sekar','Srikandi','Dyah','Ratih'],
  pemburu:['Rimba','Ratri','Kemuning','Wulan','Kirana'],
  dukun:['Ningsih','Melati','Lestari','Sri','Anggraini'],
  pesilat:['Laras','Ayu','Citra','Sari','Puspita'],
};

export function randomName(clsId, gender='male') {
  const list = (gender==='female'?FEMALE_NAMES:NAMES)[clsId] || ['Namaku'];
  return list[Math.floor(Math.random() * list.length)];
}
