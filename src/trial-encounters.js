// DIOBLO — Loka Kadhaton · Uji Pusaka procedural room objectives & risk-reward encounters.
// Deterministic per seed + floor; exploit-resistant via trial.claimed tracking.

import { mulberry32 } from './dungeon.js';
import { rollLegendary } from './legendaries.js';
import { emitGameplayEvent } from './blessings-engine.js';

export const STAGE_OBJECTIVES = [
  {
    id: 'hunt',
    name: ['Buru Penjaga Bertanda', 'Hunt Marked Warden'],
    desc: ['Kalahkan penjaga bertanda atau 10 musuh untuk membuka tangga.', 'Defeat the marked warden or 10 foes to unseal the stairs.'],
    rewardText: ['+30 koin', '+30 gold'],
    goldBonus: 30,
  },
  {
    id: 'elite_duel',
    name: ['Tantangan Elit', 'Elite Gauntlet'],
    desc: ['Tumbangkan sasaran elit (atau 10 musuh) untuk bonus +15% kerusakan hingga akhir ujian.', 'Slay the elite target (or 10 foes) for +15% damage for the rest of the trial.'],
    rewardText: ['+15% kerusakan + 45 koin', '+15% damage + 45 gold'],
    goldBonus: 45,
    dmgBonus: 0.15,
  },
  {
    id: 'shrine_purge',
    name: ['Sucikan Altar Terkutuk', 'Purify Cursed Shrine'],
    desc: ['Kalahkan penjaga altar (atau 10 musuh) untuk bonus 1 obat & 35 koin.', 'Slay the shrine warden (or 10 foes) for 1 bonus potion & 35 gold.'],
    rewardText: ['+1 obat + 35 koin', '+1 potion + 35 gold'],
    goldBonus: 35,
    potionBonus: 1,
  },
  {
    id: 'treasure_ward',
    name: ['Ruang Harta Terkunci', 'Sealed Treasure Vault'],
    desc: ['Kalahkan penjaga harta (atau 10 musuh) untuk membuka peti pusaka kelas.', 'Defeat the vault warden (or 10 foes) to claim a class relic chest.'],
    rewardText: ['Pusaka kelas + 50 koin', 'Class relic + 50 gold'],
    goldBonus: 50,
    grantRelic: true,
  },
];

export const CLASS_LEGENDARY_MAP = {
  satria: 'tombak_guntur',
  pemburu: 'busur_alas_purwo',
  dukun: 'tongkat_nyai_roro_kidul',
  pesilat: null, // Pesilat stays strictly unarmed
};

export function stageObjectiveFor(trial, depth) {
  if (!trial || depth === 5) return null;
  const rng = mulberry32(((trial.seed || 1) ^ (depth * 0x45d9f3b)) >>> 0);
  return STAGE_OBJECTIVES[Math.floor(rng() * STAGE_OBJECTIVES.length)];
}

export function canForge(ch) {
  const id=CLASS_LEGENDARY_MAP[ch.cls];
  return !!id && ch.equipped.weapon?.legendary!==id && !ch.inv.some(it=>it.legendary===id)
    && ch.inv.length<20;
}

export function grantClassLegendary(game) {
  const ch = game.char;
  const legId = CLASS_LEGENDARY_MAP[ch.cls];
  if (!legId) {
    // Pesilat remains unarmed: grant gold + spirit potions instead.
    ch.gold = (ch.gold || 0) + 60;
    ch.potions.bai = (ch.potions.bai || 0) + 2;
    return null;
  }
  const item = rollLegendary(legId, Math.max(5, game.depth || 5));
  if (!item) return null;
  if (ch.equipped.weapon?.legendary === legId || ch.inv.some(it=>it.legendary===legId) ||
      ch.inv.length >= 20) {
    ch.gold += 60;
    return null;
  }
  if (ch.equipped.weapon || (legId==='tombak_guntur' && ch.equipped.offhand)) ch.inv.push(item);
  else ch.equipped.weapon = item;
  game.player?.refreshStats?.(false);
  emitGameplayEvent(game, 'trial.legendary_granted', { itemId: legId, cls: ch.cls });
  return item;
}

// Exploit-resistant one-time reward claim per stage objective.
export function claimObjectiveReward(game, depth) {
  const r = game.trial;
  if (!r) return false;
  r.claimed ||= [];
  const claimKey = 'obj_' + depth;
  if (r.claimed.includes(claimKey)) return false;
  const obj = stageObjectiveFor(r, depth);
  if (!obj) return false;
  r.claimed.push(claimKey);

  const ch = game.char;
  if (obj.goldBonus) ch.gold = (ch.gold || 0) + obj.goldBonus;
  if (obj.dmgBonus) r.challengeDmgBonus = Math.min(0.45, (r.challengeDmgBonus || 0) + obj.dmgBonus);
  if (obj.healPct && game.player) game.player.heal(game.player.stats.maxHp * obj.healPct);
  if (obj.potionBonus) ch.potions.obat = (ch.potions.obat || 0) + obj.potionBonus;
  if (obj.grantRelic) grantClassLegendary(game);

  emitGameplayEvent(game, 'trial.objective_claimed', { id: obj.id, depth });
  return true;
}
