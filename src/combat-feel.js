// DIOBLO — Loka Kadhaton · Phase 2 combat feel, weapon rhythm, stagger & elite reactions.
// Pure deterministic helpers with zero hot-loop heap allocations.

import { emitGameplayEvent } from './blessings-engine.js';

// Weapon-specific rhythm profiles: windup timing, base knockback, stagger impulse,
// and hitstop frames on heavy/crit hits.
export const WEAPON_RHYTHM = {
  keris:   { windup: 0.095, knockback: 0.45, stagger: 1.0, hitstop: 2 },
  belati:  { windup: 0.075, knockback: 0.25, stagger: 0.7, hitstop: 1 },
  cakra:   { windup: 0.085, knockback: 0.35, stagger: 0.85, hitstop: 2 },
  tombak:  { windup: 0.125, knockback: 0.85, stagger: 1.5, hitstop: 3 },
  gada:    { windup: 0.145, knockback: 1.15, stagger: 1.9, hitstop: 4 },
  sumpit:  { windup: 0.070, knockback: 0.15, stagger: 0.4, hitstop: 1 },
  panah:   { windup: 0.105, knockback: 0.40, stagger: 0.8, hitstop: 2 },
  tongkat: { windup: 0.110, knockback: 0.30, stagger: 0.75, hitstop: 2 },
  unarmed: { windup: 0.080, knockback: 0.50, stagger: 1.1, hitstop: 2 },
};

export const COMBAT_FEEL = {
  attackBufferSec: 0.115,
  dashBufferSec: 0.105,
  skillBufferSec: 0.110,
  perfectDodgeWindowSec: 0.14,
  perfectBlockWindowSec: 0.25,
  regularPoise: 2.2,
  elitePoise: 4.5,
  regularStaggerSec: 0.34,
  eliteStaggerSec: 0.22,
};

export function weaponRhythm(char) {
  if (!char || char.cls === 'pesilat') return WEAPON_RHYTHM.unarmed;
  const base = char.equipped?.weapon?.base;
  if (!base) return char.cls === 'dukun' ? WEAPON_RHYTHM.tongkat : char.cls === 'pemburu' ? WEAPON_RHYTHM.sumpit : WEAPON_RHYTHM.keris;
  if (base.startsWith('keris')) return WEAPON_RHYTHM.keris;
  if (base.startsWith('panah')) return WEAPON_RHYTHM.panah;
  if (base.startsWith('tongkat')) return WEAPON_RHYTHM.tongkat;
  return WEAPON_RHYTHM[base] || WEAPON_RHYTHM.keris;
}

// Compute hitstop frames (respects reducedMotion accessibility setting).
export function hitstopFrames(game, { crit = false, isFinisher = false, heavy = false } = {}) {
  if (game.app?.data?.settings?.reducedMotion) return 0;
  if (!game.trial && !crit && !isFinisher) return 0;
  const r = weaponRhythm(game.char);
  let frames = 0;
  if (crit) frames = Math.max(frames, r.hitstop);
  if (isFinisher) frames = Math.max(frames, r.hitstop + 1);
  if (heavy) frames = Math.max(frames, 3);
  return Math.min(4, frames);
}

// Apply poise damage and trigger stagger / elite reaction.
// Bosses and Kumbookarno are immune to regular micro-staggers.
export function applyEnemyStagger(game, enemy, opts = {}) {
  if (!enemy || enemy.dead || enemy.isBoss || enemy.type === 'kumbookarno') return false;
  const r = weaponRhythm(game.char);
  const impulse = (opts.stagger ?? r.stagger) * (opts.crit ? 1.5 : 1) * (opts.isFinisher ? 1.35 : 1);
  if (impulse <= 0) return false;

  const maxPoise = enemy.isChampion ? COMBAT_FEEL.elitePoise : COMBAT_FEEL.regularPoise;
  enemy._poise = (enemy._poise ?? maxPoise) - impulse;
  if (enemy._poise > 0) return false;

  // Poise broken! Reset poise bar and apply brief stagger.
  enemy._poise = maxPoise;
  const dur = enemy.isChampion ? COMBAT_FEEL.eliteStaggerSec : COMBAT_FEEL.regularStaggerSec;
  enemy.staggerT = Math.max(enemy.staggerT || 0, dur);
  if (enemy.state === 'wind' && !enemy.isBoss) {
    enemy.state = 'chase';
    enemy.cast = null;
    enemy.cd = Math.max(enemy.cd || 0, 0.45);
  }
  emitGameplayEvent(game, 'combat.stagger', {
    x: enemy.x, y: enemy.y, elite: !!enemy.isChampion, dur,
  });

  // Elite enraged counter-telegraph when staggered below 55% HP (once per elite).
  if (enemy.isChampion && !enemy._eliteFury && enemy.hp > 0 && enemy.hp / enemy.maxHp <= 0.55) {
    enemy._eliteFury = true;
    enemy.speed *= 1.15;
    game.combatVfx?.emit('ring', enemy.x, enemy.y, { radius: 2.0, color: '#ff5d47', life: 0.4 });
    emitGameplayEvent(game, 'enemy.elite_fury', {
      enemyType: enemy.type, x: enemy.x, y: enemy.y,
    });
  }
  return true;
}
