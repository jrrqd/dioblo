/**
 * DIOBLO - Loka Kadhaton
 * Data statis item: tipe dasar, tabel afiks, pamor, set, rarity, dan consumable.
 * Modul ini murni data - tanpa import, tanpa logika.
 */

export const SLOTS = ['weapon', 'offhand', 'chest', 'legs', 'helm', 'amulet', 'ring'];

export const BASE_ITEMS = {
  // ---------- SENJATA ----------
  keris: {
    id: 'keris',
    name: 'Keris',
    slot: 'weapon',
    cls: ['satria'],
    icon: 'keris',
    levelReq: 1,
    twoHanded: false,
    dmg: [8, 14],
    atkSpeed: 1.0,
    armor: 0,
    flavor: 'Bilah berliku yang menyembunyikan roh patron di dalam lempengnya.'
  },
  tombak: {
    id: 'tombak',
    name: 'Tombak',
    slot: 'weapon',
    cls: ['satria'],
    icon: 'tombak',
    levelReq: 1,
    twoHanded: true,
    dmg: [12, 20],
    atkSpeed: 0.85,
    armor: 0,
    flavor: 'Panjang, lurus, dan tidak suka mundur.'
  },
  cakra: {
    id: 'cakra',
    name: 'Cakra',
    slot: 'weapon',
    cls: ['satria'],
    icon: 'cakra',
    levelReq: 3,
    twoHanded: false,
    dmg: [9, 16],
    atkSpeed: 1.3,
    armor: 0,
    flavor: 'Cakram logam yang berputar dan kembali ke tangan pemakainya.'
  },
  sumpit: {
    id: 'sumpit',
    name: 'Sumpit',
    slot: 'weapon',
    cls: ['pemburu'],
    icon: 'sumpit',
    levelReq: 1,
    twoHanded: false,
    dmg: [5, 9],
    atkSpeed: 1.6,
    armor: 0,
    flavor: 'Pipa kayu sipit yang menegakkan anak panah beracun.'
  },
  panah: {
    id: 'panah',
    name: 'Panah',
    slot: 'weapon',
    cls: ['pemburu'],
    icon: 'panah',
    levelReq: 3,
    twoHanded: true,
    dmg: [11, 18],
    atkSpeed: 0.9,
    armor: 0,
    flavor: 'Busur dan anak panah bambu yang ringan untuk jarak jauh.'
  },
  gada: {
    id: 'gada',
    name: 'Gada',
    slot: 'weapon',
    cls: [],
    icon: 'gada',
    levelReq: 1,
    twoHanded: true,
    dmg: [10, 17],
    atkSpeed: 0.9,
    armor: 0,
    flavor: 'Batu berat yang diikat rantai, menyakitkan sekali ayunan saja.'
  },
  belati: {
    id: 'belati',
    name: 'Belati',
    slot: 'weapon',
    cls: ['satria'],
    icon: 'belati',
    levelReq: 1,
    twoHanded: false,
    dmg: [6, 11],
    atkSpeed: 1.2,
    armor: 0,
    flavor: 'Pisau pendek untuk tusukan cepat di sela-sela lengan.'
  },
  tongkat: {
    id: 'tongkat',
    name: 'Tongkat',
    slot: 'weapon',
    cls: ['dukun'],
    icon: 'tongkat',
    levelReq: 1,
    twoHanded: true,
    dmg: [10, 16],
    atkSpeed: 0.9,
    armor: 0,
    flavor: 'Tongkat kayu berukir mantra yang memanggil roh ke ujungnya.'
  },

  // ---------- TANGAN KEDUAAN / ALAT PELINDUNG ----------
  tameng: {
    id: 'tameng',
    name: 'Tameng',
    slot: 'offhand',
    cls: [],
    icon: 'tameng',
    levelReq: 1,
    twoHanded: false,
    armor: 12,
    flavor: 'Perisai bulat kulit kerbau yang menahan tebasan.'
  },
  jimat: {
    id: 'jimat',
    name: 'Jimat',
    slot: 'amulet',
    cls: [],
    icon: 'jimat',
    levelReq: 1,
    twoHanded: false,
    armor: 0,
    flavor: 'Batu kecil dan akar kering yang dijaga dengan rapi.'
  },
  cincin: {
    id: 'cincin',
    name: 'Cincin',
    slot: 'ring',
    cls: [],
    icon: 'cincin',
    levelReq: 1,
    twoHanded: false,
    armor: 0,
    flavor: 'Cincin perak sederhana yang pernah dipakai penjaga gerbang.'
  },
  kalung: {
    id: 'kalung',
    name: 'Kalung',
    slot: 'amulet',
    cls: [],
    icon: 'kalung',
    levelReq: 2,
    twoHanded: false,
    armor: 0,
    flavor: 'Kalung tempat seorang dukun menyimpan doa-doanya.'
  },

  // ---------- BUSANA ----------
  baju: {
    id: 'baju',
    name: 'Baju',
    slot: 'chest',
    cls: [],
    icon: 'baju',
    levelReq: 1,
    twoHanded: false,
    armor: 18,
    flavor: 'Baju dagang dari katun indigo, kaku oleh jahitan ritual.'
  },
  celana: {
    id: 'celana',
    name: 'Celana',
    slot: 'legs',
    cls: [],
    icon: 'celana',
    levelReq: 1,
    twoHanded: false,
    armor: 14,
    flavor: 'Celana kain tebal yang dilipat hingga lutut.'
  },
  topi: {
    id: 'topi',
    name: 'Topi',
    slot: 'helm',
    cls: [],
    icon: 'topi',
    levelReq: 2,
    twoHanded: false,
    armor: 10,
    flavor: 'Topi blangkon dari kain yang dijahit rapat.'
  },
  sandal: {
    id: 'sandal',
    name: 'Sandal',
    slot: 'legs',
    cls: [],
    icon: 'sandal',
    levelReq: 1,
    twoHanded: false,
    armor: 4,
    flavor: 'Sandal kulit yang meninggalkan jejak di tanah lembap.'
  },

  // ---------- ANGGOTA SET: WARISAN KADHATON ----------
  keris_gelap: {
    id: 'keris_gelap',
    name: 'Keris Kelam',
    slot: 'weapon',
    cls: ['satria'],
    icon: 'keris_gelap',
    levelReq: 12,
    twoHanded: false,
    dmg: [10, 17],
    atkSpeed: 1.0,
    armor: 0,
    flavor: 'Keris pusaka yang menyerap cahaya obor di dalam Kadhaton.'
  },
  baju_gelap: {
    id: 'baju_gelap',
    name: 'Baju Kelam',
    slot: 'chest',
    cls: [],
    icon: 'baju_gelap',
    levelReq: 12,
    twoHanded: false,
    armor: 22,
    flavor: 'Baju yang menyerap suara langkah pemakainya.'
  },
  kalung_gelap: {
    id: 'kalung_gelap',
    name: 'Kalung Kelam',
    slot: 'amulet',
    cls: [],
    icon: 'kalung_gelap',
    levelReq: 12,
    twoHanded: false,
    armor: 0,
    flavor: 'Kalung dengan huruf-huruf yang tak berani dibaca.'
  },

  // ---------- ANGGOTA SET: WARISAN RIMBA ----------
  panah_rimba: {
    id: 'panah_rimba',
    name: 'Panah Rimba',
    slot: 'weapon',
    cls: ['pemburu'],
    icon: 'panah_rimba',
    levelReq: 12,
    twoHanded: true,
    dmg: [12, 20],
    atkSpeed: 0.95,
    armor: 0,
    flavor: 'Busur yang dianyam oleh akar dan menghafal jalur di rimba.'
  },
  baju_rimba: {
    id: 'baju_rimba',
    name: 'Baju Rimba',
    slot: 'chest',
    cls: [],
    icon: 'baju_rimba',
    levelReq: 12,
    twoHanded: false,
    armor: 16,
    flavor: 'Jaket dari daun dan kulit yang disamarkan dengan lumut hijau.'
  },
  sandal_rimba: {
    id: 'sandal_rimba',
    name: 'Sandal Rimba',
    slot: 'legs',
    cls: [],
    icon: 'sandal_rimba',
    levelReq: 12,
    twoHanded: false,
    armor: 7,
    flavor: 'Sandal anyaman serat wijen agar langkahnya tak bersuara.'
  },

  // ---------- ANGGOTA SET: WARISAN RO-ROH ----------
  tongkat_ro: {
    id: 'tongkat_ro',
    name: 'Tongkat Ro-roh',
    slot: 'weapon',
    cls: ['dukun'],
    icon: 'tongkat_ro',
    levelReq: 12,
    twoHanded: true,
    dmg: [11, 18],
    atkSpeed: 0.9,
    armor: 0,
    flavor: 'Tongkat yang bergetar halus dengan bisikan roh.'
  },
  jimat_ro: {
    id: 'jimat_ro',
    name: 'Jimat Ro-roh',
    slot: 'amulet',
    cls: [],
    icon: 'jimat_ro',
    levelReq: 12,
    twoHanded: false,
    armor: 0,
    flavor: 'Jimat dari tulang kecil dan bara dupa yang menyala.'
  },
  cincin_ro: {
    id: 'cincin_ro',
    name: 'Cincin Ro-roh',
    slot: 'ring',
    cls: ['dukun'],
    icon: 'cincin_ro',
    levelReq: 12,
    twoHanded: false,
    armor: 0,
    flavor: 'Batu biru di antara sulur perunggu bersinar saat roh menjawab.'
  },
  kalung_ro: {
    id: 'kalung_ro',
    name: 'Kalung Ro-roh',
    slot: 'amulet',
    cls: [],
    icon: 'kalung_ro',
    levelReq: 12,
    twoHanded: false,
    armor: 0,
    flavor: 'Rantai batu bertuliskan nama-nama roh yang telah disegel.'
  }
};

export const AFFIXES = [
  // ---------- AFIX DAYA (senjata) ----------
  {
    id: 'dmg_flat',
    name: 'Tajam',
    kind: 'prefix',
    stat: 'dmgFlat',
    min: 2,
    max: 6,
    ilvlMin: 1,
    ilvlMax: 40,
    slots: ['weapon'],
    weight: 10,
    tier: 'common'
  },
  {
    id: 'dmg_flat_besi',
    name: 'Besi Ambes',
    kind: 'suffix',
    stat: 'dmgFlat',
    min: 3,
    max: 9,
    ilvlMin: 6,
    ilvlMax: 40,
    slots: ['weapon'],
    weight: 8,
    tier: 'magic'
  },
  {
    id: 'dmg_pct',
    name: 'Galak',
    kind: 'prefix',
    stat: 'dmgPct',
    min: 8,
    max: 18,
    ilvlMin: 8,
    ilvlMax: 40,
    slots: ['weapon'],
    weight: 7,
    tier: 'rare'
  },
  {
    id: 'crit_chance',
    name: 'Cermat',
    kind: 'prefix',
    stat: 'critChance',
    min: 3,
    max: 8,
    ilvlMin: 5,
    ilvlMax: 40,
    slots: ['weapon'],
    weight: 9,
    tier: 'common'
  },
  {
    id: 'crit_chance_bilah',
    name: 'Pembedil',
    kind: 'suffix',
    stat: 'critChance',
    min: 4,
    max: 10,
    ilvlMin: 10,
    ilvlMax: 40,
    slots: ['weapon', 'amulet'],
    weight: 5,
    tier: 'magic'
  },
  {
    id: 'crit_damage',
    name: 'Melahap',
    kind: 'prefix',
    stat: 'critDamage',
    min: 12,
    max: 35,
    ilvlMin: 14,
    ilvlMax: 40,
    slots: ['weapon'],
    weight: 6,
    tier: 'rare'
  },
  {
    id: 'atk_speed',
    name: 'Cepat',
    kind: 'prefix',
    stat: 'atkSpeed',
    min: 5,
    max: 12,
    ilvlMin: 4,
    ilvlMax: 40,
    slots: ['weapon'],
    weight: 9,
    tier: 'common'
  },
  {
    id: 'poison_flat',
    name: 'Racun',
    kind: 'prefix',
    stat: 'poisonFlat',
    min: 2,
    max: 6,
    ilvlMin: 3,
    ilvlMax: 40,
    slots: ['weapon'],
    weight: 7,
    tier: 'common'
  },
  {
    id: 'burn_flat',
    name: 'Api',
    kind: 'prefix',
    stat: 'burnFlat',
    min: 2,
    max: 6,
    ilvlMin: 3,
    ilvlMax: 40,
    slots: ['weapon'],
    weight: 7,
    tier: 'common'
  },
  {
    id: 'shock_flat',
    name: 'Kilat',
    kind: 'prefix',
    stat: 'shockFlat',
    min: 2,
    max: 7,
    ilvlMin: 6,
    ilvlMax: 40,
    slots: ['weapon'],
    weight: 6,
    tier: 'common'
  },
  {
    id: 'proj_add',
    name: 'Ganda',
    kind: 'prefix',
    stat: 'projAdd',
    min: 1,
    max: 1,
    ilvlMin: 16,
    ilvlMax: 40,
    slots: ['weapon'],
    weight: 2,
    tier: 'rare'
  },
  {
    id: 'aoe_pct',
    name: 'Lebar',
    kind: 'prefix',
    stat: 'aoePct',
    min: 8,
    max: 20,
    ilvlMin: 9,
    ilvlMax: 40,
    slots: ['weapon', 'offhand'],
    weight: 5,
    tier: 'magic'
  },
  {
    id: 'radius',
    name: 'Besar',
    kind: 'prefix',
    stat: 'radius',
    min: 1,
    max: 3,
    ilvlMin: 7,
    ilvlMax: 40,
    slots: ['weapon', 'offhand'],
    weight: 5,
    tier: 'magic'
  },
  {
    id: 'life_on_hit',
    name: 'Pengisap',
    kind: 'suffix',
    stat: 'lifeOnHit',
    min: 1,
    max: 4,
    ilvlMin: 4,
    ilvlMax: 40,
    slots: ['weapon'],
    weight: 7,
    tier: 'common'
  },
  {
    id: 'life_on_kill',
    name: 'Pemburu',
    kind: 'prefix',
    stat: 'lifeOnKill',
    min: 3,
    max: 10,
    ilvlMin: 5,
    ilvlMax: 40,
    slots: ['weapon', 'amulet'],
    weight: 6,
    tier: 'magic'
  },

  // ---------- AFIX KETAHANAN (busana) ----------
  {
    id: 'armor_flat',
    name: 'Benteng',
    kind: 'prefix',
    stat: 'armor',
    min: 5,
    max: 14,
    ilvlMin: 1,
    ilvlMax: 40,
    slots: ['chest', 'legs', 'helm'],
    weight: 10,
    tier: 'common'
  },
  {
    id: 'armor_flat_pelat',
    name: 'Pelat',
    kind: 'prefix',
    stat: 'armor',
    min: 8,
    max: 20,
    ilvlMin: 8,
    ilvlMax: 40,
    slots: ['offhand', 'chest'],
    weight: 5,
    tier: 'magic'
  },
  {
    id: 'armor_pct',
    name: 'Baja',
    kind: 'prefix',
    stat: 'armorPct',
    min: 6,
    max: 18,
    ilvlMin: 10,
    ilvlMax: 40,
    slots: ['chest', 'legs', 'helm'],
    weight: 6,
    tier: 'rare'
  },
  {
    id: 'hp_flat',
    name: 'Tahan',
    kind: 'prefix',
    stat: 'hpFlat',
    min: 10,
    max: 28,
    ilvlMin: 1,
    ilvlMax: 40,
    slots: ['chest', 'legs', 'helm'],
    weight: 10,
    tier: 'common'
  },
  {
    id: 'hp_pct',
    name: 'Sembuh',
    kind: 'prefix',
    stat: 'hpPct',
    min: 5,
    max: 15,
    ilvlMin: 12,
    ilvlMax: 40,
    slots: ['chest', 'legs', 'helm'],
    weight: 5,
    tier: 'rare'
  },
  {
    id: 'res_all',
    name: 'Kokoh',
    kind: 'prefix',
    stat: 'resAll',
    min: 5,
    max: 15,
    ilvlMin: 12,
    ilvlMax: 40,
    slots: ['chest', 'legs', 'helm', 'offhand'],
    weight: 5,
    tier: 'rare'
  },
  {
    id: 'res_poison',
    name: 'Anti Racun',
    kind: 'suffix',
    stat: 'resPoison',
    min: 10,
    max: 30,
    ilvlMin: 6,
    ilvlMax: 40,
    slots: ['chest', 'legs', 'helm', 'offhand'],
    weight: 7,
    tier: 'magic'
  },
  {
    id: 'res_fire',
    name: 'Anti Api',
    kind: 'suffix',
    stat: 'resFire',
    min: 10,
    max: 30,
    ilvlMin: 6,
    ilvlMax: 40,
    slots: ['chest', 'legs', 'helm', 'offhand'],
    weight: 6,
    tier: 'magic'
  },
  {
    id: 'res_shock',
    name: 'Anti Listrik',
    kind: 'suffix',
    stat: 'resShock',
    min: 10,
    max: 30,
    ilvlMin: 8,
    ilvlMax: 40,
    slots: ['chest', 'legs', 'helm', 'offhand'],
    weight: 6,
    tier: 'magic'
  },

  // ---------- AFIX GUNA (jimat dan cincin) ----------
  {
    id: 'mana_flat',
    name: 'Suci',
    kind: 'prefix',
    stat: 'manaFlat',
    min: 8,
    max: 22,
    ilvlMin: 1,
    ilvlMax: 40,
    slots: ['amulet', 'ring', 'offhand'],
    weight: 9,
    tier: 'common'
  },
  {
    id: 'mana_pct',
    name: 'Abadi',
    kind: 'prefix',
    stat: 'manaPct',
    min: 6,
    max: 18,
    ilvlMin: 11,
    ilvlMax: 40,
    slots: ['amulet', 'ring'],
    weight: 5,
    tier: 'rare'
  },
  {
    id: 'mana_cost',
    name: 'Hemat',
    kind: 'prefix',
    stat: 'manaCost',
    min: 5,
    max: 15,
    ilvlMin: 7,
    ilvlMax: 40,
    slots: ['amulet', 'ring', 'offhand'],
    weight: 6,
    tier: 'magic'
  },
  {
    id: 'cdr',
    name: 'Segera',
    kind: 'prefix',
    stat: 'cdr',
    min: 5,
    max: 14,
    ilvlMin: 14,
    ilvlMax: 40,
    slots: ['amulet', 'ring', 'offhand'],
    weight: 4,
    tier: 'rare'
  },
  {
    id: 'move_speed',
    name: 'Lincah',
    kind: 'prefix',
    stat: 'moveSpeed',
    min: 5,
    max: 12,
    ilvlMin: 4,
    ilvlMax: 40,
    slots: ['legs', 'helm'],
    weight: 7,
    tier: 'common'
  },
  {
    id: 'luck',
    name: 'Nasib',
    kind: 'prefix',
    stat: 'luck',
    min: 4,
    max: 12,
    ilvlMin: 6,
    ilvlMax: 40,
    slots: ['amulet', 'ring'],
    weight: 5,
    tier: 'magic'
  },
  {
    id: 'xp_bonus',
    name: 'Cerdas',
    kind: 'prefix',
    stat: 'xpBonus',
    min: 6,
    max: 18,
    ilvlMin: 5,
    ilvlMax: 40,
    slots: ['amulet', 'ring'],
    weight: 5,
    tier: 'magic'
  },
  {
    id: 'gold_bonus',
    name: 'Melimpah',
    kind: 'prefix',
    stat: 'goldBonus',
    min: 8,
    max: 25,
    ilvlMin: 5,
    ilvlMax: 40,
    slots: ['amulet', 'ring'],
    weight: 5,
    tier: 'magic'
  }
];

export const PAMOR = [
  {
    id: 'wos_wutah',
    name: 'Pamor Wos Wutah',
    stat: 'lifeOnHit',
    min: 1,
    max: 3,
    desc: 'Setiap pukulan memulihkan 1 HP.'
  },
  {
    id: 'wos_gnar',
    name: 'Pamor Wos Gnar',
    stat: 'lifeOnHit',
    min: 2,
    max: 5,
    desc: 'Darah pohon yang mengalir memulihkan HP di setiap pukulan.'
  },
  {
    id: 'larat',
    name: 'Pamor Larat',
    stat: 'poisonFlat',
    min: 1,
    max: 3,
    desc: 'Bilah merembes racun ke luka musuh.'
  },
  {
    id: 'kebes',
    name: 'Pamor Kebes',
    stat: 'shockFlat',
    min: 1,
    max: 3,
    desc: 'Petir menyambar dari bilah setiap kali pukulan mendarat.'
  },
  {
    id: 'sumbing',
    name: 'Pamor Sumbing',
    stat: 'burnFlat',
    min: 1,
    max: 3,
    desc: 'Serat merah pamor menyala saat bilah menghantam.'
  },
  {
    id: 'wukir',
    name: 'Pamor Wukir',
    stat: 'armor',
    min: 3,
    max: 9,
    desc: 'Ujung bilah yang terukir mengeraskan kulit pemakainya.'
  },
  {
    id: 'sumur_madya',
    name: 'Pamor Sumur Madya',
    stat: 'hpFlat',
    min: 4,
    max: 10,
    desc: 'Sumur dalam bilah menyimpan cadangan napas yang tak habis.'
  },
  {
    id: 'kutuk',
    name: 'Pamor Kutuk',
    stat: 'dmgPct',
    min: 6,
    max: 15,
    desc: 'Kutukan lama menempel pada musuh yang dilukai.'
  },
  {
    id: 'ladrang',
    name: 'Pamor Ladrang',
    stat: 'atkSpeed',
    min: 5,
    max: 12,
    desc: 'Goresan diagonal membuat bilah berayun lebih cepat.'
  },
  {
    id: 'bonceng',
    name: 'Pamor Bonceng',
    stat: 'critChance',
    min: 4,
    max: 10,
    desc: 'Belah pamor menyisakan celah untuk serangan kritis.'
  },
  {
    id: 'wangsa',
    name: 'Pamor Wangsa',
    stat: 'lifeOnKill',
    min: 2,
    max: 6,
    desc: 'Pamor wangsa mengisap nyawa musuh yang jatuh.'
  },
  {
    id: 'miring',
    name: 'Pamor Miring',
    stat: 'moveSpeed',
    min: 4,
    max: 10,
    desc: 'Serat pamor yang melintang membuat langkah lebih ringan.'
  }
];

export const SET_ITEMS = {
  warisan_kadhaton: {
    id: 'warisan_kadhaton',
    name: 'Warisan Kadhaton',
    pieces: ['keris_gelap', 'baju_gelap', 'kalung_gelap'],
    bonus2: 'Kuat +20% damage',
    bonus3: 'Kuat +35% damage, +15% attack speed',
    tiers: {
      2: {dmgPct:20}, 3: {dmgPct:35,atkSpeed:15}
    },
    bonus2En: '+20% damage',
    bonus3En: '+35% damage, +15% attack speed'
  },
  warisan_rimba: {
    id: 'warisan_rimba',
    name: 'Warisan Rimba',
    pieces: ['panah_rimba', 'baju_rimba', 'sandal_rimba'],
    bonus2: 'Pemburu +15% attack speed, +1 proyektil',
    bonus3: 'Pemburu +30% attack speed, +2 proyektil, +10% kecepatan gerak',
    tiers: {
      2: {atkSpeed:15,projAdd:1}, 3: {atkSpeed:30,projAdd:2,moveSpeed:10}
    },
    bonus2En: '+15% attack speed, +1 projectile',
    bonus3En: '+30% attack speed, +2 projectiles, +10% movement speed'
  },
  warisan_roro_roh: {
    id: 'warisan_roro_roh',
    name: 'Warisan Ro-roh',
    pieces: ['tongkat_ro', 'jimat_ro', 'kalung_ro', 'cincin_ro'],
    bonus2: 'Dukun +25% Roh maksimum, +15% kebal semua',
    bonus3: 'Dukun +50% Roh maksimum, +30% kebal semua, +20% cooldown lebih singkat',
    tiers: {
      2: {manaPct:25,resAll:15}, 3: {manaPct:50,resAll:30,cdr:20}
    },
    bonus2En: '+25% maximum Spirit, +15% all resistance',
    bonus3En: '+50% maximum Spirit, +30% all resistance, 20% shorter cooldowns'
  }
};

export const RARITY = {
  putih: { id: 'putih', name: 'Putih', affixes: 0, color: '#d8d4c8' },
  biru: { id: 'biru', name: 'Biru', affixes: 2, color: '#5b8fd6' },
  kuning: { id: 'kuning', name: 'Kuning', affixes: 4, color: '#e0b93c' },
  merah: { id: 'merah', name: 'Merah', affixes: 6, color: '#c8402f' }
};

export const CONSUMABLES = {
  obat: {
    id: 'obat',
    name: 'Obat Darah',
    kind: 'hp',
    amount: 45,
    price: 120,
    stack: 10,
    flavor: 'Racikan jamu Kiai yang terasa pahit di lidah.'
  },
  obat_besar: {
    id: 'obat_besar',
    name: 'Obat Darah Agung',
    kind: 'hp',
    amount: 120,
    price: 320,
    stack: 5,
    flavor: 'Wajannya kental seperti getah, satu tegukan sudah cukup.'
  },
  bai: {
    id: 'bai',
    name: 'Obat Roh',
    kind: 'mana',
    amount: 40,
    price: 150,
    stack: 10,
    flavor: 'Cairan kebiruan yang mengisi kepala dengan bisikan.'
  },
  bai_besar: {
    id: 'bai_besar',
    name: 'Bai Agung',
    kind: 'mana',
    amount: 110,
    price: 380,
    stack: 5,
    flavor: 'Dukun menyebut namanya tiga kali sebelum meletakkannya di tangan.'
  },
  penawar: {
    id: 'penawar',
    name: 'Penawar',
    kind: 'cure',
    cure: 'poison',
    amount: 1,
    price: 90,
    stack: 10,
    flavor: 'Daun sirih dan garam yang menetralkan racun dalam darah.'
  },
  tikar: {
    id: 'tikar',
    name: 'Tikar Berkat',
    kind: 'buff',
    buff: 'strength',
    amount: 25,
    duration: 45,
    price: 220,
    stack: 5,
    flavor: 'Tikar anyaman yang dibakar dengan dupa di awal malam turun.'
  },
  jurus: {
    id: 'jurus',
    name: 'Jurus Kembang Api',
    kind: 'scroll',
    skill: 'kembang_api',
    price: 400,
    stack: 5,
    flavor: 'Lontar bertuliskan gerakan tangan dan doa untuk api yang membelah malam.'
  }
};
