// DIOBLO — Loka Kadhaton · Phase 2 Visual Event Adapter & Material/Elemental VFX.
// Consumes gameplay events defined in docs/PHASE2-GAMEPLAY-CONTRACT.md and
// dispatches readable, budgeted VFX + procedural audio without altering gameplay rules.

import { playLayeredCue } from './audio-polish.js';

export const MATERIAL_PALETTES = {
  flesh: { primary: '#c82820', secondary: '#ff705c', count: 8,  ring: false, cue: 'mat_flesh' },
  bone:  { primary: '#e8dfc4', secondary: '#b8aa8c', count: 7,  ring: false, cue: 'mat_bone' },
  metal: { primary: '#fff0b2', secondary: '#ffae42', count: 10, ring: true,  cue: 'mat_metal' },
  wood:  { primary: '#b57b42', secondary: '#6e4522', count: 8,  ring: false, cue: 'mat_wood' },
  stone: { primary: '#9a9588', secondary: '#524e46', count: 9,  ring: false, cue: 'mat_stone' },
  water: { primary: '#78eef2', secondary: '#2c9fb0', count: 8,  ring: true,  cue: 'mat_water' },
};

export const ELEMENT_PALETTES = {
  fire:      { core: '#fff5b8', mid: '#ff9632', edge: '#b82414' },
  lightning: { core: '#f0fdff', mid: '#6ee6ff', edge: '#2a72d4' },
  poison:    { core: '#dbff8a', mid: '#65c444', edge: '#245c20' },
  spirit:    { core: '#d8fff8', mid: '#48e0cf', edge: '#1b7a78' },
  shadow:    { core: '#d6c2ff', mid: '#6d48b8', edge: '#1f1238' },
  water:     { core: '#e0ffff', mid: '#4dd4e0', edge: '#17667a' },
};

const BURSTS = Object.freeze({
  'blessing.pusaka_echo': ['rise','#65ffe1','blessing_pick',1.4],
  'blessing.aegis_pulse': ['ring','#a8daff','mat_metal',2.4],
  'blessing.fourth_shock': ['ring','#a1edff','leg_guntur',2.6],
  'blessing.shockwave': ['ring','#78f5e8','leg_guntur',1.8],
  'blessing.explosion': ['ring','#ff8a3d','leg_naga',2],
  'blessing.whirlwind': ['ring','#ffd480','mat_metal',2],
  'blessing.execute': ['impact','#ff573d','mat_flesh',1],
  'blessing.poison_spread': ['rise','#a1ef44','leg_purwo',2],
  'blessing.curse_explosion': ['ring','#c47dff','elite_fury',2],
  'blessing.spectral_tiger': ['wake','#8effc8','leg_kidul',5],
  'blessing.elemental_storm': ['ring','#ff9642','leg_guntur',2],
  'blessing.afterimage': ['ring','#6ff7e8','mat_water',2],
  'blessing.perfect_dodge_burst': ['ring','#70f8ff','leg_garuda',2],
  'blessing.retaliation': ['ring','#ffad54','mat_metal',2],
  'blessing.summon': ['rise','#82edce','leg_kidul',1],
  'trial.objective_claimed': ['rise','#ffd966','blessing_pick',1.6],
});

function budgetScale(game) {
  const s = game?.app?.data?.settings;
  if (s?.reducedMotion) return 0.35;
  if (s?.lowQuality) return 0.5;
  return 1.0;
}

// Material-specific impact burst (flesh, bone, metal, wood, stone, water).
export function emitMaterialImpact(game, x, y, material = 'flesh', opts = {}) {
  const mat = MATERIAL_PALETTES[material] || MATERIAL_PALETTES.flesh;
  const scale = budgetScale(game);
  const count = Math.max(2, Math.round(mat.count * scale * (opts.crit ? 1.4 : 1)));
  if (game?.cam && game?.fx) {
    const p = game.cam.project(x, y);
    if (material === 'flesh') {
      game.fx.blood?.(p.x, p.y - 10, count, opts.dx || 0, opts.dy || 0);
    } else if (material === 'metal' || material === 'water') {
      game.fx.sparks?.(p.x, p.y - 8, count, mat.primary);
    } else {
      game.fx.dust?.(p.x, p.y - 6, count);
      game.fx.sparks?.(p.x, p.y - 8, Math.max(2, count >> 1), mat.primary);
    }
  }
  if (mat.ring && game?.combatVfx) {
    game.combatVfx.emit('ring', x, y, {
      radius: material === 'water' ? 1.35 : 0.75,
      color: mat.primary,
      life: material === 'water' ? 0.42 : 0.22,
    });
  }
  playLayeredCue(game, mat.cue, x);
  return { material, count };
}

// Attach visual handler to a game scene's gameplay event hook.
export function attachVisualEventAdapter(game) {
  if (!game || game._visualAdapterAttached) return;
  game._visualAdapterAttached = true;
  const prev = game.onGameplayEvent;
  game.onGameplayEvent = (evt) => {
    if (typeof prev === 'function') prev(evt);
    handleGameplayEvent(game, evt);
  };
}

// Pure event dispatcher (also callable directly by visual tests & mock fixtures).
export function handleGameplayEvent(game, evt) {
  if (!game || !evt || !evt.type) return false;
  const vfx = game.combatVfx;
  const reduced = !!game.app?.data?.settings?.reducedMotion;
  const x = evt.x ?? game.player?.x ?? 0;
  const y = evt.y ?? game.player?.y ?? 0;

  const burst = BURSTS[evt.type];
  if (burst) {
    const [effect, color, cue, radius] = burst;
    vfx?.emit(effect, x, y, {angle: Math.atan2(evt.dy ?? 0, evt.dx ?? 1),
      radius: evt.radius ?? radius, color, life: .4});
    playLayeredCue(game, cue, x);
    return true;
  }
  switch (evt.type) {
    case 'legendary.naga_serpent':
      vfx?.emit('wake', x, y, { angle: Math.atan2(evt.dy || 0, evt.dx ?? 1), radius: 3.0, color: ELEMENT_PALETTES.fire.mid, life: 0.45 });
      vfx?.emit('rise', x, y, { radius: 1.4, color: ELEMENT_PALETTES.fire.core, life: 0.38 });
      playLayeredCue(game, 'leg_naga', x);
      return true;

    case 'legendary.guntur_chain':
    case 'combat.chain_lightning':
      vfx?.emit('ring', x, y, { radius: 1.6, color: ELEMENT_PALETTES.lightning.mid, life: 0.32 });
      playLayeredCue(game, 'leg_guntur', x);
      return true;

    case 'legendary.purwo_split':
      vfx?.emit('impact', x, y, { radius: 1.1, color: ELEMENT_PALETTES.poison.mid, life: 0.3 });
      playLayeredCue(game, 'leg_purwo', x);
      return true;

    case 'legendary.kidul_wave':
      vfx?.emit('wake', x, y, { angle: Math.atan2(evt.dy || 0, evt.dx ?? 1), radius: 5.2, color: ELEMENT_PALETTES.water.mid, life: 0.52 });
      vfx?.emit('ring', x, y, { radius: 2.2, color: ELEMENT_PALETTES.spirit.mid, life: 0.44 });
      playLayeredCue(game, 'leg_kidul', x);
      return true;

    case 'legendary.garuda_reflect':
      vfx?.emit('ring', x, y, { radius: 2.4, color: '#ffdf78', life: 0.45 });
      emitMaterialImpact(game, x, y, 'metal', { crit: true });
      playLayeredCue(game, 'leg_garuda', x);
      return true;

    case 'synergy.trigger': {
      const col = evt.id === 'venom_inferno' ? '#ff7030'
        : evt.id === 'storm_pierce' ? '#6ee6ff'
        : evt.id === 'shadow_step' ? '#9e7aff'
        : evt.id === 'reaper_host' ? '#58e8d4'
        : '#ffe07a';
      vfx?.emit('ring', x, y, { radius: evt.radius || 2.6, color: col, life: 0.44 });
      if (!reduced) game.fx?.shake?.(2.4);
      playLayeredCue(game, 'synergy', x);
      return true;
    }

    case 'combat.stagger':
      emitMaterialImpact(game, x, y, evt.elite ? 'stone' : 'bone');
      vfx?.emit('impact', x, y, { radius: evt.elite ? 1.1 : 0.75, color: '#ffe4a8', life: 0.28 });
      return true;

    case 'enemy.elite_fury':
      vfx?.emit('ring', x, y, { radius: 2.3, color: '#ff4e3b', life: 0.48 });
      vfx?.emit('rise', x, y, { radius: 1.8, color: '#ff8a4c', life: 0.65 });
      if (!reduced) game.fx?.shake?.(3.0);
      playLayeredCue(game, 'elite_fury', x);
      return true;

    case 'trial.legendary_granted':
      vfx?.emit('rise', x, y, { radius: 2.4, color: '#ffd966', life: 0.9 });
      playLayeredCue(game, 'leg_discovery', x);
      return true;

    case 'trial.blessing_picked':
      vfx?.emit('rise', x, y, { radius: 1.7, color: '#ffdc82', life: 0.68 });
      playLayeredCue(game, 'blessing_pick', x);
      return true;

    case 'trial.ended':
      vfx?.emit('rise', x, y, {radius: 2, color: evt.won ? '#ffd966' : '#a22d27', life: .7});
      playLayeredCue(game, evt.won ? 'leg_discovery' : 'elite_fury', x);
      return true;
    default:
      return false;
  }
}

// Mock event fixtures for standalone visual QA without depending on gameplay branch.
export const MOCK_GAMEPLAY_EVENTS = [
  { type: 'legendary.naga_serpent', itemId: 'keris_naga_sasra', x: 10, y: 10, dx: 1, dy: 0 },
  { type: 'legendary.guntur_chain', itemId: 'tombak_guntur', x: 11, y: 10, targets: 3 },
  { type: 'legendary.purwo_split', itemId: 'busur_alas_purwo', x: 12, y: 10, count: 2 },
  { type: 'legendary.kidul_wave', itemId: 'tongkat_nyai_roro_kidul', x: 10, y: 11, dx: 1, dy: 0, hitCount: 3 },
  { type: 'legendary.garuda_reflect', itemId: 'tameng_garuda', x: 10, y: 10, dx: 1, dy: 0 },
  { type: 'synergy.trigger', id: 'venom_inferno', x: 12, y: 11, radius: 2.6 },
  { type: 'combat.stagger', x: 11, y: 11, elite: true, dur: 0.22 },
  { type: 'enemy.elite_fury', enemyType: 'genderuwo', x: 11, y: 11 },
  { type: 'trial.legendary_granted', itemId: 'keris_naga_sasra', cls: 'satria' },
  { type: 'trial.blessing_picked', id: 'flaming_blade', cls: 'satria', count: 1 },
];
