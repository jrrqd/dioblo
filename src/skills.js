// DIOBLO — Loka Kadhaton · skills.
//
// Every skill is data plus a small effect descriptor. The game scene reads
// these; nothing here knows how to draw anything.
//
// Display names and descriptions live in data/skills_text.js so the mechanics
// table and the prose table can never drift apart.

export const SKILLS = {
  // ── SATRIA ────────────────────────────────────────────────────────────────
  sabet: {
    id: 'sabet', name: 'Sabet', cls: 'satria', kind: 'primary', cd: 0.55,
  },
  sabet_ganda: {
    id: 'sabet_ganda', name: 'Sabet Ganda', cls: 'satria', kind: 'active', cd: 0.9, mana: 6,
  },
  lunging_kaki: {
    id: 'lunging_kaki', name: 'Lunging Kaki', cls: 'satria', kind: 'active', cd: 5.0, mana: 8,
    dash: 1.1, iFrames: 8,
  },
  tahan_diri: {
    id: 'tahan_diri', name: 'Tahan Diri', cls: 'satria', kind: 'active', cd: 12, mana: 10, dur: 4,
    mods: { armorPct: 60 }, reflect: 0.25,
  },
  sabuk_angin: {
    id: 'sabuk_angin', name: 'Sabuk Angin', cls: 'satria', kind: 'active', cd: 8, mana: 12, dur: 0.45,
    pull: 1.4,
  },
  kris_sembah: {
    id: 'kris_sembah', name: 'Kris Sembah', cls: 'satria', kind: 'active', cd: 30, mana: 20, dur: 8,
    costHpPct: 12, mods: { dmgPct: 60, atkSpeed: 25 },
  },
  benteng_karung: {
    id: 'benteng_karung', name: 'Benteng Karung', cls: 'satria', kind: 'passive',
    mods: { dodge: 8 }, panic: 20,
  },

  // ── PEMBURU ───────────────────────────────────────────────────────────────
  tembak: {
    id: 'tembak', name: 'Tembak', cls: 'pemburu', kind: 'primary', cd: 0.28,
  },
  biji_ular: {
    id: 'biji_ular', name: 'Biji Ular', cls: 'pemburu', kind: 'active', cd: 1.2, mana: 5,
    poison: 12, slow: 0.4,
  },
  lompat_pohon: {
    id: 'lompat_pohon', name: 'Lompat Pohon', cls: 'pemburu', kind: 'active', cd: 6, mana: 6,
    decoy: 3,
  },
  jaring_laba_laba: {
    id: 'jaring_laba_laba', name: 'Jaring Laba-laba', cls: 'pemburu', kind: 'active', cd: 9, mana: 10, dur: 3,
    snare: 3.5,
  },
  panah_angin: {
    id: 'panah_angin', name: 'Panah Angin', cls: 'pemburu', kind: 'active', cd: 5, mana: 8,
    pierce: true, knockback: 4,
  },
  kawanan_kera: {
    id: 'kawanan_kera', name: 'Kawanan Kera', cls: 'pemburu', kind: 'active', cd: 25, mana: 15, dur: 30,
    summon: 'kera',
  },
  mata_elang: {
    id: 'mata_elang', name: 'Mata Elang', cls: 'pemburu', kind: 'passive',
    mods: { critChance: 18 }, critPoison: 2,
  },

  // ── DUKUN ─────────────────────────────────────────────────────────────────
  panggil: {
    id: 'panggil', name: 'Panggil', cls: 'dukun', kind: 'primary', cd: 0.70, mana: 3,
  },
  kembang_api: {
    id: 'kembang_api', name: 'Kembang Api', cls: 'dukun', kind: 'active', cd: 2.2, mana: 8,
    cone: 2.6, burn: 8,
  },
  teluk: {
    id: 'teluk', name: 'Teluk', cls: 'dukun', kind: 'active', cd: 5, mana: 10, dur: 5,
    pool: 2.4, slow: 0.45,
  },
  rantai_roh: {
    id: 'rantai_roh', name: 'Rantai Roh', cls: 'dukun', kind: 'active', cd: 6, mana: 12,
    chain: 5,
  },
  jangkar: {
    id: 'jangkar', name: 'Jangkar', cls: 'dukun', kind: 'active', cd: 10, mana: 14,
    root: 2.5, pull: 3,
  },
  panggil_penanggalan: {
    id: 'panggil_penanggalan', name: 'Panggil Penanggalan', cls: 'dukun', kind: 'active', cd: 28, mana: 20, dur: 25,
    summon: 'penanggalan',
  },
  jimat_aktif: {
    id: 'jimat_aktif', name: 'Jimat Aktif', cls: 'dukun', kind: 'passive',
  },

  // PESILAT
  rentak_empat: {id:'rentak_empat',name:'Rentak Empat',cls:'pesilat',kind:'primary',cd:.32},
  gema_telapak: {id:'gema_telapak',name:'Gema Telapak',cls:'pesilat',kind:'active',cd:2.35,mana:7,unlockAt:1},
  langkah_kabut: {id:'langkah_kabut',name:'Langkah Kabut',cls:'pesilat',kind:'active',cd:5.6,mana:8,unlockAt:4},
  cermin_batin: {id:'cermin_batin',name:'Cermin Batin',cls:'pesilat',kind:'active',cd:7,mana:9,dur:.68,unlockAt:9},
  pusar_bayu: {id:'pusar_bayu',name:'Pusar Bayu',cls:'pesilat',kind:'active',cd:9,mana:13,unlockAt:14},
  gong_langit: {id:'gong_langit',name:'Gong Langit',cls:'pesilat',kind:'active',cd:24,mana:22,unlockAt:20},
  napas_laras: {id:'napas_laras',name:'Napas Laras',cls:'pesilat',kind:'passive'},
};

export function skillById(id) {
  return SKILLS[id] || null;
}

// Skills unlock at these levels.
export const UNLOCK_LEVEL = { 1: 1, 4: 2, 9: 3, 14: 4, 20: 5 };

export function skillsForClass(clsId) {
  return Object.values(SKILLS).filter((s) => s.cls === clsId);
}

// Ranks a skill can reach.
export const MAX_RANK = 5;
