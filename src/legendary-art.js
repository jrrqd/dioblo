import {blessingArt} from './reward-art.js';
// DIOBLO — Loka Kadhaton · Custom Dark-Fantasy Blessing Emblems & Legendary Icon Art.
// Use the painted atlases for card art. Keep procedural SVGs for other IDs.
// Zero external dependencies; MIT-licensed original artwork.

const EMBLEM_PALETTES = {
  fire:      { bg: '#26100b', rim: '#d87a2e', hi: '#ffe08a', core: '#ff5d28' },
  lightning: { bg: '#0c1824', rim: '#6bb8e8', hi: '#e3f9ff', core: '#4ad6ff' },
  poison:    { bg: '#0e1d12', rim: '#6ca848', hi: '#d4f58c', core: '#49c452' },
  spirit:    { bg: '#0b1e20', rim: '#4cb8b0', hi: '#c9fff6', core: '#3de0d0' },
  shadow:    { bg: '#130f22', rim: '#8264b8', hi: '#dfd0ff', core: '#6845b8' },
  shield:    { bg: '#1d1810', rim: '#c89b44', hi: '#ffeab0', core: '#a87828' },
  blade:     { bg: '#1e1310', rim: '#c9723c', hi: '#ffdba0', core: '#d4482a' },
  blood:     { bg: '#220b0e', rim: '#b8383c', hi: '#ff9e96', core: '#d4222c' },
  wind:      { bg: '#0f1c1d', rim: '#78b8b2', hi: '#d8fff8', core: '#59d4c8' },
  cursed:    { bg: '#1c0b1c', rim: '#b54c8e', hi: '#ffc4eb', core: '#9e286e' },
  legendary: { bg: '#241808', rim: '#e6b44c', hi: '#fff4c2', core: '#ff9d2e' },
  summon:    { bg: '#141524', rim: '#9280d6', hi: '#e8e0ff', core: '#7e66e0' },
};

// Map every Phase 1 & Phase 2 blessing ID (plus route/event/legendary IDs) to a distinct motif.
const MOTIF_MAP = {
  // Phase 1 & Shared
  blood: ['blood', 'fang'],
  hunt: ['legendary', 'eye'],
  storm: ['lightning', 'bolt'],
  ember: ['fire', 'flame'],
  spring: ['spirit', 'drop'],
  ward: ['shield', 'aegis'],
  keen_edge: ['blade', 'keris'],
  aegis_pulse: ['shield', 'aegis'],
  wind_stride: ['wind', 'wing'],
  cinder_brand: ['fire', 'flame'],
  storm_spark: ['lightning', 'bolt'],
  wisp_pact: ['summon', 'lantern'],
  ritual_flow: ['spirit', 'mandala'],
  blood_frenzy: ['cursed', 'skull'],
  glass_pamor: ['cursed', 'keris'],
  pusaka_echo: ['legendary', 'keris'],
  celestial_ward: ['legendary', 'wing'],
  // Satria
  wide: ['blade', 'arc'],
  finisher: ['blade', 'keris'],
  flaming_blade: ['fire', 'keris'],
  retaliation: ['shield', 'aegis'],
  shield_reflect: ['legendary', 'aegis'],
  whirlwind: ['wind', 'arc'],
  execution: ['blood', 'keris'],
  berserker_stance: ['blood', 'flame'],
  // Pemburu
  pierce: ['blade', 'arrow'],
  venom: ['poison', 'drop'],
  splitting_arrows: ['wind', 'arrow'],
  explosive_arrows: ['fire', 'arrow'],
  poison_spread: ['poison', 'skull'],
  monkey_pack: ['summon', 'paw'],
  spectral_tiger: ['spirit', 'fang'],
  ricochet_shot: ['lightning', 'arrow'],
  // Dukun
  bounce: ['spirit', 'mandala'],
  thrift: ['spirit', 'drop'],
  chain_lightning: ['spirit', 'bolt'],
  spirit_mult: ['spirit', 'lantern'],
  life_drain: ['blood', 'drop'],
  summon_spirits: ['summon', 'lantern'],
  elemental_storm: ['fire', 'bolt'],
  curse_explosion: ['cursed', 'skull'],
  // Pesilat
  thunder_fists: ['lightning', 'fist'],
  afterimage_strike: ['shadow', 'wing'],
  counter_strike: ['shield', 'fist'],
  extended_combo: ['wind', 'fist'],
  shockwave_punch: ['spirit', 'fist'],
  dodge_retaliation: ['shadow', 'bolt'],
  // Routes & Events
  safe: ['spirit', 'mandala'],
  wild: ['fire', 'flame'],
  gauntlet: ['legendary', 'keris'],
  altar: ['cursed', 'skull'],
  merchant: ['legendary', 'lantern'],
  cache: ['wind', 'wing'],
  relic_forge: ['legendary', 'keris'],
  rest: ['spirit', 'drop'],
  // Five Legendaries
  keris_naga_sasra: ['legendary', 'keris'],
  tombak_guntur: ['lightning', 'spear'],
  busur_alas_purwo: ['poison', 'bow'],
  tongkat_nyai_roro_kidul: ['spirit', 'staff'],
  tameng_garuda: ['legendary', 'aegis'],
};

const svgCache = new Map();

function motifPath(motif, p) {
  switch (motif) {
    case 'keris':
      return `<path d="M32 10 L36 18 L29 25 L35 33 L29 41 L33 48 L30 55 L27 48 L31 41 L26 33 L32 25 L27 18 Z" fill="${p.hi}" stroke="${p.core}" stroke-width="1.4"/>` +
             `<path d="M24 47 L40 47 L36 51 L28 51 Z" fill="${p.rim}"/>`;
    case 'spear':
      return `<path d="M32 8 L39 22 L34 25 L34 56 L30 56 L30 25 L25 22 Z" fill="${p.hi}" stroke="${p.core}" stroke-width="1.2"/>` +
             `<path d="M22 24 L28 31 M42 24 L36 31 M24 38 L30 43 M40 38 L34 43" stroke="${p.core}" stroke-width="1.6" stroke-linecap="round"/>`;
    case 'bow':
      return `<path d="M22 13 C38 17 42 26 42 32 C42 38 38 47 22 51" fill="none" stroke="${p.rim}" stroke-width="3.6" stroke-linecap="round"/>` +
             `<line x1="22" y1="14" x2="22" y2="50" stroke="${p.hi}" stroke-width="1.1"/>` +
             `<path d="M18 32 L46 32 M40 27 L47 32 L40 37" fill="none" stroke="${p.core}" stroke-width="2" stroke-linecap="round"/>`;
    case 'staff':
      return `<line x1="32" y1="22" x2="32" y2="56" stroke="${p.rim}" stroke-width="3.2" stroke-linecap="round"/>` +
             `<circle cx="32" cy="18" r="7" fill="${p.core}" stroke="${p.hi}" stroke-width="1.8"/>` +
             `<path d="M19 20 C24 12 40 12 45 20" fill="none" stroke="${p.hi}" stroke-width="1.8"/>`;
    case 'aegis':
      return `<path d="M32 10 L48 17 L45 37 C43 46 37 52 32 55 C27 52 21 46 19 37 L16 17 Z" fill="${p.core}" stroke="${p.hi}" stroke-width="1.8"/>` +
             `<path d="M22 24 L32 30 L42 24 M24 33 L32 38 L40 33" fill="none" stroke="${p.hi}" stroke-width="1.8" stroke-linecap="round"/>`;
    case 'flame':
      return `<path d="M32 10 C42 22 46 30 43 41 C41 48 37 53 32 54 C27 53 23 48 21 41 C18 31 24 22 32 10 Z" fill="${p.core}" stroke="${p.hi}" stroke-width="1.4"/>` +
             `<path d="M32 25 C37 32 38 39 32 47 C26 39 27 32 32 25 Z" fill="${p.hi}"/>`;
    case 'bolt':
      return `<path d="M36 9 L19 33 L31 33 L26 55 L46 28 L33 28 Z" fill="${p.hi}" stroke="${p.core}" stroke-width="1.6" stroke-linejoin="round"/>`;
    case 'arrow':
      return `<path d="M16 48 L46 18 M35 17 L47 17 L47 29" fill="none" stroke="${p.hi}" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>` +
             `<path d="M15 41 L23 49 M22 34 L30 42" stroke="${p.core}" stroke-width="1.8" stroke-linecap="round"/>`;
    case 'drop':
      return `<path d="M32 11 C41 25 45 34 45 40 C45 48 39 54 32 54 C25 54 19 48 19 40 C19 34 23 25 32 11 Z" fill="${p.core}" stroke="${p.hi}" stroke-width="1.6"/>` +
             `<path d="M27 39 C27 44 30 47 33 48" fill="none" stroke="${p.hi}" stroke-width="1.8" stroke-linecap="round"/>`;
    case 'eye':
      return `<path d="M11 32 C18 20 46 20 53 32 C46 44 18 44 11 32 Z" fill="${p.core}" stroke="${p.hi}" stroke-width="1.8"/>` +
             `<circle cx="32" cy="32" r="7" fill="${p.bg}" stroke="${p.hi}" stroke-width="1.6"/>` +
             `<circle cx="32" cy="32" r="3" fill="${p.hi}"/>`;
    case 'fang':
      return `<path d="M18 14 C20 30 24 44 32 54 C29 41 29 28 31 16 Z M46 14 C44 30 40 44 32 54 C35 41 35 28 33 16 Z" fill="${p.hi}" stroke="${p.core}" stroke-width="1.4"/>`;
    case 'wing':
      return `<path d="M14 44 C18 26 30 16 49 14 C44 23 39 28 32 31 C40 31 44 34 47 38 C36 42 25 43 14 44 Z" fill="${p.hi}" stroke="${p.core}" stroke-width="1.5"/>`;
    case 'arc':
      return `<path d="M15 44 C16 24 31 13 49 18 C36 22 28 31 27 46 Z" fill="${p.hi}" stroke="${p.core}" stroke-width="1.5"/>`;
    case 'lantern':
      return `<path d="M25 18 L39 18 L43 32 L38 47 L26 47 L21 32 Z" fill="${p.core}" stroke="${p.hi}" stroke-width="1.6"/>` +
             `<circle cx="32" cy="32" r="5" fill="${p.hi}"/>` +
             `<line x1="32" y1="10" x2="32" y2="18" stroke="${p.rim}" stroke-width="2"/>`;
    case 'mandala':
      return `<circle cx="32" cy="32" r="16" fill="none" stroke="${p.rim}" stroke-width="1.6"/>` +
             `<polygon points="32,12 46,32 32,52 18,32" fill="${p.core}" stroke="${p.hi}" stroke-width="1.5"/>` +
             `<circle cx="32" cy="32" r="5" fill="${p.hi}"/>`;
    case 'skull':
      return `<path d="M20 30 C20 18 44 18 44 30 C44 38 40 42 38 45 L38 51 L26 51 L26 45 C24 42 20 38 20 30 Z" fill="${p.hi}" stroke="${p.core}" stroke-width="1.6"/>` +
             `<circle cx="27" cy="31" r="3.2" fill="${p.bg}"/><circle cx="37" cy="31" r="3.2" fill="${p.bg}"/>`;
    case 'paw':
      return `<ellipse cx="32" cy="39" rx="10" ry="8" fill="${p.hi}" stroke="${p.core}" stroke-width="1.4"/>` +
             `<circle cx="20" cy="26" r="4" fill="${p.hi}"/><circle cx="28" cy="21" r="4" fill="${p.hi}"/>` +
             `<circle cx="36" cy="21" r="4" fill="${p.hi}"/><circle cx="44" cy="26" r="4" fill="${p.hi}"/>`;
    case 'fist':
    default:
      return `<rect x="20" y="21" width="24" height="22" rx="4" fill="${p.core}" stroke="${p.hi}" stroke-width="1.8"/>` +
             `<path d="M26 21 V32 M32 21 V32 M38 21 V32" stroke="${p.hi}" stroke-width="1.5"/>` +
             `<path d="M16 32 L11 28 M48 32 L53 28 M32 14 L32 9" stroke="${p.hi}" stroke-width="1.8" stroke-linecap="round"/>`;
  }
}

// Returns a cached data-URI SVG medallion for any blessing, route, event, or legendary ID.
export function emblemDataUri(id) {
  const key = id || 'default';
  if (svgCache.has(key)) return svgCache.get(key);
  const [palKey, motif] = MOTIF_MAP[key] || ['legendary', 'mandala'];
  const p = EMBLEM_PALETTES[palKey] || EMBLEM_PALETTES.legendary;
  const svg =
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">` +
    `<defs><radialGradient id="g" cx="50%" cy="38%" r="62%">` +
    `<stop offset="0%" stop-color="${p.core}" stop-opacity="0.38"/>` +
    `<stop offset="100%" stop-color="${p.bg}" stop-opacity="1"/>` +
    `</radialGradient></defs>` +
    `<polygon points="32,2 56,12 62,32 56,52 32,62 8,52 2,32 8,12" fill="url(#g)" stroke="${p.rim}" stroke-width="2.4"/>` +
    `<polygon points="32,6 52,15 58,32 52,49 32,58 12,49 6,32 12,15" fill="none" stroke="${p.hi}" stroke-opacity="0.35" stroke-width="1"/>` +
    motifPath(motif, p) +
    `</svg>`;
  const uri = 'data:image/svg+xml;utf8,' + encodeURIComponent(svg);
  svgCache.set(key, uri);
  return uri;
}

export function applyEmblem(node,id,cls) {
  if (!node) return;
  const tile=blessingArt(cls,id);
  node.setAttribute('aria-hidden','true');
  if(tile){
    const cols=tile.cols??tile.n,rows=tile.rows??tile.n;
    node.classList.add('blessing-medal');
    node.style.backgroundImage='url("'+tile.url+'")';
    node.style.backgroundSize=cols*100+'% '+rows*100+'%';
    node.style.backgroundPosition=tile.col*100/(cols-1)+'% '+tile.row*100/(rows-1)+'%';
    node.style.backgroundRepeat='no-repeat';
    return;
  }
  node.classList.remove('blessing-medal');
  node.style.backgroundImage = `url("${emblemDataUri(id)}")`;
  node.style.backgroundSize = 'contain';
  node.style.backgroundPosition = 'center';
  node.style.backgroundRepeat = 'no-repeat';
}

export function emblemCount() {
  return Object.keys(MOTIF_MAP).length;
}
