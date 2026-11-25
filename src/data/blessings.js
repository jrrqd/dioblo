// DIOBLO — Loka Kadhaton · blessings (Berkat).
//
// A run-only blessing chosen from three at the Kiai before a descent. They
// are declared as stat modifiers rather than functions so a run's blessing
// list stays JSON-serialisable in the save file.

export const BLESSINGS = {
  darah_flow: { id: 'darah_flow', name: 'Darah Alir', mods: { hpPct: 30 } },
  nyawa_panjang: { id: 'nyawa_panjang', name: 'Nyawa Panjang', mods: { hpPct: 45, moveSpeed: -8 } },
  bayangan_ganda: { id: 'bayangan_ganda', name: 'Bayangan Ganda', mods: { projAdd: 1 } },
  pelars: { id: 'pelars', name: 'Pelars', mods: { goldBonus: 40 } },
  tajam: { id: 'tajam', name: 'Tajam', mods: { dmgPct: 15 } },
  naga: { id: 'naga', name: 'Naga', mods: { dmgPct: 20, resPoison: 50 } },
  kilat: { id: 'kilat', name: 'Kilat', mods: { critChance: 10, shockFlat: 4 } },
  racun: { id: 'racun', name: 'Racun', mods: { poisonFlat: 6, resPoison: 100 } },
  beku: { id: 'beku', name: 'Beku', mods: { resFire: 60, aoePct: 20 } },
  cahaya: { id: 'cahaya', name: 'Cahaya', mods: { radius: 1, resAll: 10 } },
  ringan: { id: 'ringan', name: 'Ringan', mods: { moveSpeed: 20, armorPct: -15 } },
  kulit_keras: { id: 'kulit_keras', name: 'Kulit Keras', mods: { armorPct: 30 } },
  roh_melimpah: { id: 'roh_melimpah', name: 'Roh Melimpah', mods: { manaPct: 40, manaCost: -25 } },
  penghancur_bos: { id: 'penghancur_bos', name: 'Penghancur', mods: { dmgPct: 10, critDamage: 40 } },
  sang_pembunuh: { id: 'sang_pembunuh', name: 'Sang Pembunuh', mods: { lifeOnKill: 3 } },
  berkah_pusaka: { id: 'berkah_pusaka', name: 'Berkah Pusaka', mods: { luck: 25 } },
  penyerap: { id: 'penyerap', name: 'Menyerap', mods: { lifeOnHit: 3 } },
  bisu: { id: 'bisu', name: 'Bisu', mods: { cdr: 20 } },
};

// The three offered at random before a descent.
export const BLESSING_IDS = Object.keys(BLESSINGS);

export function blessingById(id) {
  return BLESSINGS[id] || null;
}

export function rollBlessings(rng, count = 3) {
  const pool = BLESSING_IDS.slice();
  const out = [];
  for (let i = 0; i < count && pool.length; i++) {
    const idx = Math.floor((rng ? rng() : Math.random()) * pool.length);
    out.push(pool.splice(idx, 1)[0]);
  }
  return out;
}
