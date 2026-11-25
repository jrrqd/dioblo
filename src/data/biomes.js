// DIOBLO — Loka Kadhaton · depth bands.
//
// The dungeon changes every five floors so the descent has a visible rhythm
// instead of one long grey corridor.

export const BIOMES = [
  {
    id: 'reruntuhan_kuil', tile: 'reruntuhan_kuil', from: 1, to: 5,
    name: 'Reruntuhan Kuil',
    pool: [['tuyul', 3], ['jenglot', 2], ['pocong', 3], ['penanggalan', 1]],
    count: [4, 7],
    props: ['rubble', 'bones', 'urn', 'pillar', 'banner'],
    wallTorch: 0.11,
  },
  {
    id: 'goa_nangka', tile: 'goa_nangka', from: 6, to: 12,
    name: 'Goa Nangka',
    pool: [['pocong', 3], ['genderuwo', 2], ['penanggalan', 3], ['mamat', 1], ['tuyul', 2]],
    count: [6, 10],
    props: ['bones', 'rubble', 'urn', 'chest'],
    wallTorch: 0.09,
  },
  {
    id: 'sumur_abadi', tile: 'sumur_abadi', from: 13, to: 20,
    name: 'Sumur Abadi',
    pool: [['mamat', 3], ['sintren', 2], ['susuk', 3], ['genderuwo', 2], ['wewe_gombel', 1]],
    count: [7, 11],
    props: ['bones', 'urn', 'rubble'],
    wallTorch: 0.07,
  },
  {
    id: 'akar_prahara', tile: 'akar_prahara', from: 21, to: 30,
    name: 'Akar Prahara',
    pool: [['susuk', 3], ['wewe_gombel', 3], ['sintren', 3], ['genderuwo', 2], ['keong_emas', 1]],
    count: [8, 12],
    props: ['bones', 'urn', 'chest', 'banner'],
    wallTorch: 0.06,
  },
  {
    id: 'kadhaton_murni', tile: 'kadhaton_murni', from: 31, to: 999,
    name: 'Kadhaton Murni',
    pool: [['genderuwo', 3], ['sintren', 3], ['susuk', 3], ['wewe_gombel', 3], ['keong_emas', 2], ['mamat', 2]],
    count: [9, 14],
    props: ['bones', 'urn', 'chest', 'banner', 'pillar'],
    wallTorch: 0.08,
  },
];

export function biomeFor(depth) {
  for (const b of BIOMES) {
    if (depth >= b.from && depth <= b.to) return b;
  }
  return BIOMES[BIOMES.length - 1];
}

// Every fifth floor is a champion floor, every tenth a lord floor.
export function floorKind(depth) {
  if (depth % 10 === 0) return 'lord';
  if (depth % 5 === 0) return 'champion';
  return 'normal';
}

// Which boss guards a lord floor, cycling by depth.
export const LORD_BOSSES = ['sundel_bolong', 'bujang_ganong', 'nyai_roro_kidul', 'batara_kala'];

export function lordFor(depth) {
  const idx = Math.floor(depth / 10) - 1;
  return LORD_BOSSES[Math.min(LORD_BOSSES.length - 1, Math.max(0, idx))];
}
