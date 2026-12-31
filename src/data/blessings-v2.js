// DIOBLO — Loka Kadhaton · Phase 2 data-driven blessing & synergy catalog.
// Pure data module: no runtime imports, deterministic, bilingual (ID/EN).
// Preserves all Phase 1 IDs (blood, hunt, storm, ember, spring, ward, wide,
// finisher, pierce, venom, bounce, thrift) for save & test compatibility.

export const BLESSING_CATEGORIES = [
  'offensive',
  'defensive',
  'mobility',
  'elemental',
  'summoning',
  'resource',
  'cursed',
  'legendary',
  'class',
];

// Each entry: { id, cls: null|'satria'|'pemburu'|'dukun'|'pesilat', cat, rarity,
//   tags: [...], name: [id, en], desc: [id, en], mods: {...} }
export const BLESSINGS_V2 = {
  // ── SHARED: OFFENSIVE ─────────────────────────────────────────────────────
  hunt: {
    id: 'hunt', cls: null, cat: 'offensive', rarity: 'biru',
    tags: ['damage', 'precision'],
    name: ['Mata Garuda', 'Garuda\'s Eye'],
    desc: ['Serangan +50% saat Darah di atas 70%.', 'Deal 50% more damage above 70% health.'],
    mods: { highHpDmgPct: 0.50, highHpThreshold: 0.70 },
  },
  ember: {
    id: 'ember', cls: null, cat: 'offensive', rarity: 'biru',
    tags: ['damage', 'fire', 'execute'],
    name: ['Bara Akhir', 'Last Ember'],
    desc: ['Serangan +80% ke musuh di bawah 35% Darah.', 'Deal 80% more damage to foes below 35% health.'],
    mods: { executeDmgPct: 0.80, executeThreshold: 0.35 },
  },
  keen_edge: {
    id: 'keen_edge', cls: null, cat: 'offensive', rarity: 'biru',
    tags: ['crit', 'damage'],
    name: ['Pamor Tajam', 'Razor Pamor'],
    desc: ['Peluang kritik +14% dan kerusakan kritik +30%.', 'Critical chance +14% and critical damage +30%.'],
    mods: { critChance: 14, critDamage: 30 },
  },

  // ── SHARED: DEFENSIVE ─────────────────────────────────────────────────────
  ward: {
    id: 'ward', cls: null, cat: 'defensive', rarity: 'biru',
    tags: ['defense', 'mitigation'],
    name: ['Kulit Batu', 'Stone Skin'],
    desc: ['Terima 20% lebih sedikit kerusakan.', 'Take 20% less damage.'],
    mods: { dmgTakenMult: 0.80 },
  },
  blood: {
    id: 'blood', cls: null, cat: 'defensive', rarity: 'biru',
    tags: ['heal', 'sustain'],
    name: ['Taring Kala', 'Kala\'s Fang'],
    desc: ['Tiap musuh tumbang memulihkan 4% Darah.', 'Restore 4% health per kill.'],
    mods: { killHealPct: 0.04 },
  },
  aegis_pulse: {
    id: 'aegis_pulse', cls: null, cat: 'defensive', rarity: 'kuning',
    tags: ['defense', 'retaliate'],
    name: ['Benteng Sukma', 'Soul Bulwark'],
    desc: ['Terima -12% kerusakan dan pantulkan 35% kerusakan ke penyerang dekat.', 'Take 12% less damage and reflect 35% to nearby attackers.'],
    mods: { dmgTakenMult: 0.88, thornPct: 0.35 },
  },

  // ── SHARED: MOBILITY ──────────────────────────────────────────────────────
  storm: {
    id: 'storm', cls: null, cat: 'mobility', rarity: 'biru',
    tags: ['dash', 'damage', 'dodge'],
    name: ['Kilat Balik', 'Storm Step'],
    desc: ['Selama 2 detik setelah elakan, serangan +65%.', 'Deal 65% more damage for 2s after a dash.'],
    mods: { postDashDmgPct: 0.65, postDashSec: 2.0 },
  },
  wind_stride: {
    id: 'wind_stride', cls: null, cat: 'mobility', rarity: 'biru',
    tags: ['dash', 'speed', 'dodge'],
    name: ['Langkah Bayu', 'Gale Stride'],
    desc: ['Kecepatan gerak +15% dan jeda elakan -22%.', 'Move speed +15% and dash cooldown -22%.'],
    mods: { moveSpeedPct: 15, dashCdrPct: 0.22 },
  },

  // ── SHARED: ELEMENTAL ─────────────────────────────────────────────────────
  cinder_brand: {
    id: 'cinder_brand', cls: null, cat: 'elemental', rarity: 'biru',
    tags: ['fire', 'elemental'],
    name: ['Cap Api', 'Ember Brand'],
    desc: ['Serangan memicu api tambahan (+20% kerusakan api).', 'Hits ignite foes for +20% bonus fire damage.'],
    mods: { fireBonusPct: 0.20 },
  },
  storm_spark: {
    id: 'storm_spark', cls: null, cat: 'elemental', rarity: 'kuning',
    tags: ['lightning', 'elemental'],
    name: ['Percik Guntur', 'Thunder Spark'],
    desc: ['Serangan kritik menyambar 1 musuh terdekat dengan petir (65% kerusakan).', 'Critical hits arc lightning to 1 nearby foe for 65% damage.'],
    mods: { critArcPct: 0.65, critArcTargets: 1 },
  },

  // ── SHARED: SUMMONING ─────────────────────────────────────────────────────
  wisp_pact: {
    id: 'wisp_pact', cls: null, cat: 'summoning', rarity: 'kuning',
    tags: ['summon', 'spirit'],
    name: ['Lentera Arwah', 'Spirit Lantern'],
    desc: ['Tiap 4 musuh tumbang, panggil roh penjaga selama 10 detik (maks 2).', 'Every 4 kills, summon a guardian wisp for 10s (max 2).'],
    mods: { killSummonEvery: 4, summonDur: 10, summonCap: 2 },
  },

  // ── SHARED: RESOURCE ──────────────────────────────────────────────────────
  spring: {
    id: 'spring', cls: null, cat: 'resource', rarity: 'biru',
    tags: ['spirit', 'resource'],
    name: ['Mata Air', 'Wellspring'],
    desc: ['Tiap serangan memulihkan 2 Roh.', 'Restore 2 spirit per hit.'],
    mods: { spiritOnHit: 2 },
  },
  ritual_flow: {
    id: 'ritual_flow', cls: null, cat: 'resource', rarity: 'kuning',
    tags: ['spirit', 'resource', 'cdr'],
    name: ['Aliran Mantra', 'Ritual Flow'],
    desc: ['Biaya Roh -15% dan jeda jurus -15%.', 'Spirit cost -15% and skill cooldowns -15%.'],
    mods: { manaCostPct: 15, cdrPct: 15 },
  },

  // ── SHARED: CURSED (HIGH RISK / HIGH REWARD) ──────────────────────────────
  blood_frenzy: {
    id: 'blood_frenzy', cls: null, cat: 'cursed', rarity: 'kuning',
    tags: ['cursed', 'damage', 'risk'],
    name: ['Kutukan Haus Darah', 'Bloodlust Curse'],
    desc: ['Serangan +45%, tetapi terima +20% kerusakan.', 'Deal +45% damage, but take +20% more damage.'],
    mods: { flatDmgPct: 0.45, dmgTakenMult: 1.20 },
  },
  glass_pamor: {
    id: 'glass_pamor', cls: null, cat: 'cursed', rarity: 'kuning',
    tags: ['cursed', 'crit', 'risk'],
    name: ['Pamor Kaca', 'Glass Pamor'],
    desc: ['Peluang kritik +30% dan kerusakan +30%, tetapi terima +25% kerusakan.', 'Crit chance +30% and damage +30%, but take +25% damage.'],
    mods: { critChance: 30, flatDmgPct: 0.30, dmgTakenMult: 1.25 },
  },

  // ── SHARED: LEGENDARY ─────────────────────────────────────────────────────
  pusaka_echo: {
    id: 'pusaka_echo', cls: null, cat: 'legendary', rarity: 'merah',
    tags: ['legendary', 'damage', 'cdr'],
    name: ['Gema Pusaka Agung', 'Echo of the High Relic'],
    desc: ['Serangan +25%, jeda jurus -20%, dan tiap 3 kill memulihkan 10% Darah & Roh.', 'Damage +25%, cooldowns -20%, and every 3 kills restore 10% Health & Spirit.'],
    mods: { flatDmgPct: 0.25, cdrPct: 20, tripleKillRestorePct: 0.10 },
  },
  celestial_ward: {
    id: 'celestial_ward', cls: null, cat: 'legendary', rarity: 'merah',
    tags: ['legendary', 'defense', 'dodge'],
    name: ['Payung Dewata', 'Canopy of Dewata'],
    desc: ['Elakan sempurna memulihkan 12% Darah dan menggandakan serangan berikutnya.', 'Perfect dodge restores 12% Health and doubles your next strike.'],
    mods: { perfectDodgeHealPct: 0.12, perfectDodgeEmpower: 1.0 },
  },

  // ── SATRIA CLASS BLESSINGS ────────────────────────────────────────────────
  wide: {
    id: 'wide', cls: 'satria', cat: 'class', rarity: 'biru',
    tags: ['melee', 'reach', 'aoe'],
    name: ['Lingkar Baja', 'Steel Arc'],
    desc: ['Jangkauan sabetan +25%.', 'Increase slash reach by 25%.'],
    mods: { reachPct: 0.25 },
  },
  finisher: {
    id: 'finisher', cls: 'satria', cat: 'class', rarity: 'biru',
    tags: ['melee', 'combo', 'damage'],
    name: ['Pamor Pemutus', 'Sever'],
    desc: ['Pukulan ketiga memberi +60% kerusakan.', 'Third hit deals 60% more damage.'],
    mods: { finisherPct: 0.60 },
  },
  flaming_blade: {
    id: 'flaming_blade', cls: 'satria', cat: 'class', rarity: 'kuning',
    tags: ['melee', 'fire', 'elemental'],
    name: ['Bilah Api', 'Flaming Blade'],
    desc: ['Sabetan menyalakan api (+30% kerusakan api) dan membakar musuh 3 detik.', 'Slashes ignite foes for +30% fire damage and burn for 3s.'],
    mods: { fireBonusPct: 0.30, burnSec: 3.0 },
  },
  retaliation: {
    id: 'retaliation', cls: 'satria', cat: 'class', rarity: 'kuning',
    tags: ['defense', 'retaliate', 'melee'],
    name: ['Balas Dendam Satria', 'Satria Retaliation'],
    desc: ['Saat terkena serangan, ledakkan gelombang balik sebesar 140% kerusakan senjata.', 'When hit, unleash a counter-shockwave for 140% weapon damage.'],
    mods: { retaliatePct: 1.40, retaliateRadius: 2.8, retaliateCd: 1.0 },
  },
  shield_reflect: {
    id: 'shield_reflect', cls: 'satria', cat: 'class', rarity: 'kuning',
    tags: ['defense', 'shield', 'retaliate'],
    name: ['Pantul Tameng', 'Shield Reflection'],
    desc: ['Tahan Diri memantulkan proyektil musuh dan memulihkan 12 Roh saat menangkis.', 'Tahan Diri reflects enemy projectiles and restores 12 spirit on block.'],
    mods: { reflectProj: true, blockSpirit: 12 },
  },
  whirlwind: {
    id: 'whirlwind', cls: 'satria', cat: 'class', rarity: 'kuning',
    tags: ['melee', 'aoe', 'wind'],
    name: ['Pusaran Keris', 'Whirlwind Blade'],
    desc: ['Pukulan ketiga memicu pusaran 360 derajat (+45% kerusakan area).', 'Third combo strike unleashes a 360-degree whirlwind (+45% AoE damage).'],
    mods: { whirlwindPct: 0.45, whirlwindRadius: 2.6 },
  },
  execution: {
    id: 'execution', cls: 'satria', cat: 'class', rarity: 'kuning',
    tags: ['execute', 'damage', 'melee'],
    name: ['Hukuman Keris', 'Execution'],
    desc: ['Musuh di bawah 25% Darah (non-boss) langsung tumbang dan memotong jeda jurus 2 dtk.', 'Non-boss foes below 25% health are executed and cut skill cooldowns by 2s.'],
    mods: { executeInstantPct: 0.25, executeCdr: 2.0 },
  },
  berserker_stance: {
    id: 'berserker_stance', cls: 'satria', cat: 'class', rarity: 'kuning',
    tags: ['berserker', 'damage', 'risk'],
    name: ['Kuda-kuda Amuk', 'Berserker Stance'],
    desc: ['Tiap 10% Darah yang hilang menambah +12% kerusakan dan +4% kecepatan serang.', 'Gain +12% damage and +4% attack speed per 10% missing health.'],
    mods: { missingHpDmgPer10: 0.12, missingHpAspdPer10: 4 },
  },

  // ── PEMBURU CLASS BLESSINGS ───────────────────────────────────────────────
  pierce: {
    id: 'pierce', cls: 'pemburu', cat: 'class', rarity: 'biru',
    tags: ['ranged', 'pierce'],
    name: ['Bilah Tembus', 'Throughshot'],
    desc: ['Proyektil utama menembus satu musuh tambahan.', 'Arrows pierce one more enemy.'],
    mods: { pierceAdd: 1 },
  },
  venom: {
    id: 'venom', cls: 'pemburu', cat: 'class', rarity: 'biru',
    tags: ['ranged', 'poison', 'elemental'],
    name: ['Racun Menetap', 'Lingering Venom'],
    desc: ['Racun berlangsung 2 detik lebih lama.', 'Poison lasts 2s longer.'],
    mods: { poisonSecAdd: 2.0 },
  },
  splitting_arrows: {
    id: 'splitting_arrows', cls: 'pemburu', cat: 'class', rarity: 'kuning',
    tags: ['ranged', 'split', 'multishot'],
    name: ['Panah Pecah', 'Splitting Arrows'],
    desc: ['Tembakan utama menembakkan +2 anak panah menyebar (75% kerusakan tiap panah).', 'Primary shots fire +2 spread arrows (75% damage each).'],
    mods: { extraProj: 2, multishotScale: 0.75 },
  },
  explosive_arrows: {
    id: 'explosive_arrows', cls: 'pemburu', cat: 'class', rarity: 'kuning',
    tags: ['ranged', 'fire', 'aoe'],
    name: ['Panah Bara', 'Explosive Arrows'],
    desc: ['Panah meledak saat mengenai musuh (+40% kerusakan api area).', 'Arrows detonate on hit for +40% AoE fire damage.'],
    mods: { explodePct: 0.40, explodeRadius: 1.9 },
  },
  poison_spread: {
    id: 'poison_spread', cls: 'pemburu', cat: 'class', rarity: 'kuning',
    tags: ['ranged', 'poison', 'elemental'],
    name: ['Wabah Rimba', 'Spreading Venom'],
    desc: ['Musuh beracun yang tumbang menularkan racun ke hingga 3 musuh sekitar.', 'Poisoned foes spread venom to up to 3 nearby enemies on death.'],
    mods: { spreadRadius: 3.4, spreadMax: 3 },
  },
  monkey_pack: {
    id: 'monkey_pack', cls: 'pemburu', cat: 'class', rarity: 'kuning',
    tags: ['summon', 'companion'],
    name: ['Kawanan Hutan', 'Monkey Companions'],
    desc: ['Tiap 6 serangan, panggil kera pemburu tambahan selama 12 detik (maks 2).', 'Every 6 shots, summon a hunter monkey for 12s (max 2).'],
    mods: { shotSummonEvery: 6, summonDur: 12, summonCap: 2 },
  },
  spectral_tiger: {
    id: 'spectral_tiger', cls: 'pemburu', cat: 'class', rarity: 'merah',
    tags: ['summon', 'companion', 'legendary'],
    name: ['Harimau Gaib', 'Spectral Tiger'],
    desc: ['Jurus memanggil terkaman Harimau Gaib yang menerjang garis depan (+150% kerusakan).', 'Skills unleash a Spectral Tiger lunge along your aim (+150% damage).'],
    mods: { tigerPct: 1.50, tigerRange: 5.0, tigerCd: 3.0 },
  },
  ricochet_shot: {
    id: 'ricochet_shot', cls: 'pemburu', cat: 'class', rarity: 'kuning',
    tags: ['ranged', 'bounce'],
    name: ['Panah Pantul', 'Ricocheting Projectiles'],
    desc: ['Panah memantul ke 2 musuh lain yang terlihat.', 'Projectiles ricochet to 2 additional visible enemies.'],
    mods: { bounceAdd: 2 },
  },

  // ── DUKUN CLASS BLESSINGS ─────────────────────────────────────────────────
  bounce: {
    id: 'bounce', cls: 'dukun', cat: 'class', rarity: 'biru',
    tags: ['spell', 'bounce'],
    name: ['Gema Jiwa', 'Soul Echo'],
    desc: ['Proyektil utama memantul ke satu musuh lain.', 'Main shots bounce to another foe.'],
    mods: { bounceAdd: 1 },
  },
  thrift: {
    id: 'thrift', cls: 'dukun', cat: 'class', rarity: 'biru',
    tags: ['spell', 'resource'],
    name: ['Napas Ritual', 'Ritual Breath'],
    desc: ['Biaya Roh jurus berkurang 20%.', 'Skills cost 20% less spirit.'],
    mods: { manaCostPct: 20 },
  },
  chain_lightning: {
    id: 'chain_lightning', cls: 'dukun', cat: 'class', rarity: 'kuning',
    tags: ['spell', 'lightning', 'elemental'],
    name: ['Petir Berantai', 'Chain Lightning'],
    desc: ['Serangan mantra memicu petir berantai ke hingga 3 musuh (50% kerusakan).', 'Spell hits chain lightning to up to 3 foes for 50% damage.'],
    mods: { chainTargets: 3, chainPct: 0.50, chainCd: 0.65 },
  },
  spirit_mult: {
    id: 'spirit_mult', cls: 'dukun', cat: 'class', rarity: 'kuning',
    tags: ['spell', 'multishot', 'spirit'],
    name: ['Ganda Roh', 'Spirit Multiplication'],
    desc: ['Panggil menembakkan +2 bola roh pelacak (70% kerusakan tiap bola).', 'Primary spells fire +2 homing spirit orbs (70% damage each).'],
    mods: { extraProj: 2, multishotScale: 0.70 },
  },
  life_drain: {
    id: 'life_drain', cls: 'dukun', cat: 'class', rarity: 'kuning',
    tags: ['spell', 'heal', 'sustain'],
    name: ['Sedot Nyawa', 'Life Draining'],
    desc: ['Kerusakan mantra memulihkan 6% sebagai Darah (maks 12 per pukulan).', 'Spell damage heals you for 6% of damage dealt (up to 12 per hit).'],
    mods: { drainPct: 0.06, drainCap: 12 },
  },
  summon_spirits: {
    id: 'summon_spirits', cls: 'dukun', cat: 'class', rarity: 'kuning',
    tags: ['summon', 'spirit'],
    name: ['Panggil Roh Pengawal', 'Summoned Spirits'],
    desc: ['Tiap jurus memanggil roh pengawal yang menyerang sekitar selama 12 dtk (maks 3).', 'Casting skills summons an orbiting guardian spirit for 12s (max 3).'],
    mods: { castSummonDur: 12, summonCap: 3 },
  },
  elemental_storm: {
    id: 'elemental_storm', cls: 'dukun', cat: 'class', rarity: 'merah',
    tags: ['spell', 'elemental', 'lightning', 'fire'],
    name: ['Badai Panca Elemen', 'Elemental Storm'],
    desc: ['Tiap jurus ketiga memicu badai api & petir di sekitar target (+135% kerusakan).', 'Every 3rd skill unleashes a fire and lightning storm (+135% damage).'],
    mods: { stormEvery: 3, stormPct: 1.35, stormRadius: 3.2 },
  },
  curse_explosion: {
    id: 'curse_explosion', cls: 'dukun', cat: 'class', rarity: 'kuning',
    tags: ['spell', 'cursed', 'aoe'],
    name: ['Ledakan Kutukan', 'Curse Explosions'],
    desc: ['Musuh yang terkena mantra menjadi terkutuk dan meledak saat mati (35% HP maks).', 'Spell-struck foes are cursed and explode on death for 35% max HP.'],
    mods: { curseExplodeHpPct: 0.35, curseRadius: 2.5 },
  },

  // ── PESILAT CLASS BLESSINGS ───────────────────────────────────────────────
  pesilat_wide: {
    id: 'wide', cls: 'pesilat', cat: 'class', rarity: 'biru',
    tags: ['melee', 'reach', 'combo'],
    name: ['Gelang Embun', 'Mist Ring'],
    desc: ['Jangkauan empat ketukan +18%.', 'Increase reach by 18%.'],
    mods: { reachPct: 0.18 },
  },
  pesilat_finisher: {
    id: 'finisher', cls: 'pesilat', cat: 'class', rarity: 'biru',
    tags: ['melee', 'combo', 'damage'],
    name: ['Dentang Keempat', 'Fourth Bell'],
    desc: ['Ketukan keempat memberi +45% kerusakan.', 'Fourth hit deals 45% more damage.'],
    mods: { finisherPct: 0.45 },
  },
  thunder_fists: {
    id: 'thunder_fists', cls: 'pesilat', cat: 'class', rarity: 'kuning',
    tags: ['melee', 'lightning', 'elemental'],
    name: ['Tinju Guntur', 'Thunder Fists'],
    desc: ['Tiap pukulan menyambar petir (+25% kerusakan petir) dan ketukan ke-4 menyetrum area.', 'Strikes crackle for +25% shock damage; 4th beat shocks nearby foes.'],
    mods: { shockBonusPct: 0.25, fourthShockRadius: 2.6 },
  },
  afterimage_strike: {
    id: 'afterimage_strike', cls: 'pesilat', cat: 'class', rarity: 'kuning',
    tags: ['melee', 'shadow', 'dodge'],
    name: ['Serangan Bayangan', 'Afterimage Attacks'],
    desc: ['Elakan meninggalkan bayangan yang memukul musuh terdekat (90% kerusakan).', 'Dashing leaves an afterimage that strikes nearby foes for 90% damage.'],
    mods: { afterimagePct: 0.90, afterimageRadius: 2.6, afterimageCd: 0.7 },
  },
  counter_strike: {
    id: 'counter_strike', cls: 'pesilat', cat: 'class', rarity: 'kuning',
    tags: ['melee', 'retaliate', 'defense'],
    name: ['Tangkis Balas', 'Counterattack'],
    desc: ['Cermin Batin membalas dengan pukulan balasan (+160% kerusakan & setrum).', 'Cermin Batin parries unleash a +160% shock counter-strike.'],
    mods: { counterPct: 1.60, counterRadius: 2.8 },
  },
  extended_combo: {
    id: 'extended_combo', cls: 'pesilat', cat: 'class', rarity: 'kuning',
    tags: ['melee', 'combo', 'speed'],
    name: ['Irama Lima Ketuk', 'Extended Combo'],
    desc: ['Kecepatan serang +18% dan setiap ketukan beruntun menambah +12% kerusakan (maks +48%).', 'Attack speed +18% and consecutive beats stack +12% damage (up to +48%).'],
    mods: { atkSpeedPct: 18, comboStackPct: 0.12, comboMaxStacks: 4 },
  },
  shockwave_punch: {
    id: 'shockwave_punch', cls: 'pesilat', cat: 'class', rarity: 'kuning',
    tags: ['melee', 'aoe', 'wind'],
    name: ['Tinju Gelombang', 'Shockwave Punches'],
    desc: ['Ketukan ke-3 & ke-4 melepaskan gelombang kejut ke depan (+55% kerusakan & dorongan).', '3rd and 4th beats fire a forward shockwave (+55% damage & knockback).'],
    mods: { wavePct: 0.55, waveRange: 3.4 },
  },
  dodge_retaliation: {
    id: 'dodge_retaliation', cls: 'pesilat', cat: 'class', rarity: 'merah',
    tags: ['dodge', 'retaliate', 'shadow'],
    name: ['Balasan Elak Sempurna', 'Perfect Dodge Retaliation'],
    desc: ['Elakan sempurna langsung memulihkan 15 Roh dan melepaskan serangan balasan 180%.', 'Perfect dodge restores 15 spirit and unleashes a 180% counter-burst.'],
    mods: { perfectDodgeSpirit: 15, perfectDodgeBurstPct: 1.80 },
  },
};

// Bounded cross-blessing synergies. Every synergy has explicit trigger caps
// enforced by blessings-engine.js so infinite loops cannot occur.
export const SYNERGIES = [
  {
    id: 'venom_inferno',
    name: ['Ledakan Bara Racun', 'Venom Inferno'],
    desc: ['Musuh beracun yang terkena api meledak (75% kerusakan api area, jeda 1,2 dtk/musuh).', 'Igniting a poisoned foe triggers a 75% fire AoE detonation (1.2s/foe cd).'],
    requiresTags: ['poison', 'fire'],
    cooldown: 1.2,
  },
  {
    id: 'storm_pierce',
    name: ['Tombak Kilat Tembus', 'Voltaic Skewer'],
    desc: ['Proyektil tembus memicu petir ke hingga 2 musuh sekitar (55% kerusakan).', 'Piercing hits arc lightning to up to 2 nearby foes (55% damage).'],
    requiresTags: ['pierce', 'lightning'],
    cooldown: 0.5,
  },
  {
    id: 'shadow_step',
    name: ['Bayangan Pembalas', 'Avenging Afterimage'],
    desc: ['Elakan sempurna memanggil bayangan ganda yang memukul 135% kerusakan.', 'Perfect dodge spawns a twin afterimage striking for 135% damage.'],
    requiresTags: ['dodge', 'shadow'],
    cooldown: 0.8,
  },
  {
    id: 'reaper_host',
    name: ['Pasukan Penjemput', 'Reaper Host'],
    desc: ['Eksekusi atau kill musuh sekarat memanggil roh sementara (maks 3 aktif).', 'Executing low-HP foes summons a temporary attacking spirit (max 3 active).'],
    requiresTags: ['summon', 'execute'],
    cooldown: 1.0,
  },
  {
    id: 'aegis_tempest',
    name: ['Balasan Badai', 'Aegis Tempest'],
    desc: ['Tangkisan atau balasan memicu gelombang elemen (+100% kerusakan area).', 'Blocks or retaliations release an elemental shockwave (+100% AoE).'],
    requiresTags: ['retaliate', 'elemental'],
    cooldown: 0.6,
  },
  {
    id: 'siphon_curse',
    name: ['Hisap Sukma', 'Soul Siphon'],
    desc: ['Musuh terkutuk yang tumbang memulihkan +6% Darah dan +8 Roh.', 'Slaying cursed foes restores +6% Health and +8 Spirit.'],
    requiresTags: ['heal', 'cursed'],
    cooldown: 0.3,
  },
  {
    id: 'cyclone_cadence',
    name: ['Badai Irama', 'Cyclone Cadence'],
    desc: ['Pukulan pamungkas melepaskan gelombang angin lebar (+60% kerusakan).', 'Combo finishers unleash a wide wind shockwave (+60% damage).'],
    requiresTags: ['wind', 'combo'],
    cooldown: 0.5,
  },
  {
    id: 'spirit_barrage',
    name: ['Hujan Pantul', 'Ricochet Barrage'],
    desc: ['Proyektil pantulan memberi +30% kerusakan roh tambahan.', 'Bounced projectiles deal +30% bonus spirit damage.'],
    requiresTags: ['multishot', 'bounce'],
    cooldown: 0.0,
  },
];

// Build archetype templates (3 per class) used by balancing simulator & UI hints.
export const BUILD_ARCHETYPES = {
  satria: [
    { id: 'pyro_vanguard', name: ['Satria Bara', 'Pyro Vanguard'], picks: ['flaming_blade', 'ember', 'wide', 'cinder_brand'] },
    { id: 'iron_retaliator', name: ['Benteng Balas', 'Iron Retaliator'], picks: ['retaliation', 'shield_reflect', 'ward', 'aegis_pulse'] },
    { id: 'berserker_exec', name: ['Amuk Pemutus', 'Berserker Executioner'], picks: ['berserker_stance', 'execution', 'finisher', 'whirlwind'] },
  ],
  pemburu: [
    { id: 'venom_volley', name: ['Wabah Panah', 'Venom Volley'], picks: ['venom', 'poison_spread', 'explosive_arrows', 'splitting_arrows'] },
    { id: 'beastmaster', name: ['Penguasa Rimba', 'Beastmaster'], picks: ['monkey_pack', 'spectral_tiger', 'ember', 'wisp_pact'] },
    { id: 'storm_ricochet', name: ['Kilat Pantul', 'Storm Ricochet'], picks: ['pierce', 'ricochet_shot', 'storm_spark', 'splitting_arrows'] },
  ],
  dukun: [
    { id: 'tempest_weaver', name: ['Penenun Badai', 'Tempest Weaver'], picks: ['chain_lightning', 'elemental_storm', 'thrift', 'ritual_flow'] },
    { id: 'soul_necromancer', name: ['Penguasa Arwah', 'Soul Necromancer'], picks: ['summon_spirits', 'spirit_mult', 'bounce', 'ember'] },
    { id: 'cursed_leech', name: ['Kutukan Sedot', 'Cursed Leech'], picks: ['curse_explosion', 'life_drain', 'blood_frenzy', 'blood'] },
  ],
  pesilat: [
    { id: 'thunder_cadence', name: ['Irama Guntur', 'Thunder Cadence'], picks: ['thunder_fists', 'extended_combo', 'finisher', 'shockwave_punch'] },
    { id: 'shadow_dancer', name: ['Penari Bayangan', 'Shadow Dancer'], picks: ['afterimage_strike', 'dodge_retaliation', 'storm', 'wind_stride'] },
    { id: 'iron_counter', name: ['Cermin Baja', 'Iron Counter'], picks: ['counter_strike', 'ward', 'wide', 'aegis_pulse'] },
  ],
};

// Helper: resolve blessing definition for a class (handles pesilat's wide/finisher overrides).
export function getBlessingDef(cls, id) {
  if (cls === 'pesilat' && (id === 'wide' || id === 'finisher')) {
    return BLESSINGS_V2['pesilat_' + id];
  }
  const def = BLESSINGS_V2[id];
  if (!def) return null;
  if (def.cls && def.cls !== cls) return null;
  return def;
}

// Helper: list all valid blessing IDs available to a given class.
export function classBlessingPool(cls) {
  const out = [];
  const seen = new Set();
  for (const key in BLESSINGS_V2) {
    const def = BLESSINGS_V2[key];
    if (def.cls && def.cls !== cls) continue;
    if (seen.has(def.id)) continue;
    seen.add(def.id);
    out.push(def.id);
  }
  return out;
}
