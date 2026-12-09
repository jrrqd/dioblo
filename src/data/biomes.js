// DIOBLO — Loka Kadhaton · depth bands.
//
// Specific landmarks take priority over the wider regions beneath them.

export const BIOMES = [
  {
    id: 'reruntuhan_kuil', tile: 'reruntuhan_kuil', from: 1, to: 1,
    name: 'Reruntuhan Kuil',
    pool: [['babi_ngepet', 2], ['tuyul', 3], ['jenglot', 2], ['pocong', 3], ['penanggalan', 1]],
    count: [4, 7],
    props: ['rubble', 'bones', 'urn', 'pillar', 'banner'],
    wallTorch: 0.11,
  },
  {
    id: 'makam_jeruk_purut', tile: 'sumur_abadi', from: 2, to: 3,
    name: 'Makam Jeruk Purut',
    pool: [['kuntilanak', 3], ['hantu_jeruk_purut', 2], ['pocong', 3], ['jenglot', 1]],
    count: [4, 6], props: ['bones', 'urn', 'rubble'], wallTorch: .08,
  },
  {
    id: 'hutan_larangan', tile: 'akar_prahara', from: 4, to: 5,
    name: 'Hutan Larangan',
    pool: [['cindaku', 2], ['babi_ngepet', 3], ['genderuwo', 1], ['kuntilanak', 1]],
    count: [4, 7], props: ['bones', 'rubble', 'pillar'], wallTorch: .06,
  },
  {
    id: 'kawah_bara', tile: 'goa_nangka', from: 8, to: 9,
    name: 'Kawah Bara',
    pool: [['banaspati', 3], ['leak', 2], ['orang_bati', 2], ['genderuwo', 2]],
    count: [5, 8], props: ['rubble', 'bones', 'pillar'], wallTorch: .17,
  },
  {
    id: 'pura_senja', tile: 'kadhaton_murni', from: 15, to: 15,
    name: 'Pura Senja',
    pool: [['leak', 3], ['banaspati', 1], ['sintren', 1], ['palasik', 1]],
    count: [5, 8], props: ['pillar', 'banner', 'urn'], wallTorch: .14,
  },
  {
    id: 'goa_nangka', tile: 'goa_nangka', from: 6, to: 12,
    name: 'Goa Nangka',
    pool: [['ahool', 3], ['orang_bati', 2], ['kuyang', 2], ['palasik', 2], ['pocong', 3], ['genderuwo', 2], ['penanggalan', 3], ['mamat', 1], ['tuyul', 2]],
    count: [6, 10],
    props: ['bones', 'rubble', 'urn', 'chest'],
    wallTorch: 0.09,
  },
  {
    id: 'sumur_abadi', tile: 'sumur_abadi', from: 13, to: 20,
    name: 'Sumur Abadi',
    pool: [['kuyang', 2], ['palasik', 2], ['hantu_jeruk_purut', 2], ['mamat', 3], ['sintren', 2], ['susuk', 3], ['genderuwo', 2], ['wewe_gombel', 1]],
    count: [7, 11],
    props: ['bones', 'urn', 'rubble'],
    wallTorch: 0.07,
  },
  {
    id: 'akar_prahara', tile: 'akar_prahara', from: 21, to: 30,
    name: 'Akar Prahara',
    pool: [['cindaku', 3], ['orang_bati', 2], ['ahool', 2], ['susuk', 3], ['wewe_gombel', 3], ['sintren', 3], ['genderuwo', 2], ['keong_emas', 1]],
    count: [8, 12],
    props: ['bones', 'urn', 'chest', 'banner'],
    wallTorch: 0.06,
  },
  {
    id: 'kadhaton_murni', tile: 'kadhaton_murni', from: 31, to: 999,
    name: 'Kadhaton Murni',
    pool: [['leak', 3], ['banaspati', 2], ['palasik', 2], ['genderuwo', 3], ['sintren', 3], ['susuk', 3], ['wewe_gombel', 3], ['keong_emas', 2], ['mamat', 2]],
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

// First appearances are scheduled so every run introduces each threat.
export const DEBUTS = {
  1: 'babi_ngepet', 2: 'kuntilanak', 3: 'hantu_jeruk_purut', 4: 'cindaku',
  6: 'ahool', 7: 'orang_bati', 8: 'banaspati', 9: 'leak', 11: 'kuyang', 12: 'palasik',
};
const specialLords = {5: 'buto_ijo', 15: 'rangda'};
export function floorKind(depth) {
  if (specialLords[depth] || depth % 10 === 0) return 'lord';
  if (depth % 5 === 0) return 'champion';
  return 'normal';
}

// Which boss guards a lord floor, cycling by depth.
export const LORD_BOSSES = ['sundel_bolong', 'bujang_ganong', 'nyai_roro_kidul', 'batara_kala'];

export function lordFor(depth) {
  return specialLords[depth] || LORD_BOSSES[Math.max(0, Math.floor(depth / 10) - 1) % LORD_BOSSES.length];
}
