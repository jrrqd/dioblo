// DIOBLO — Loka Kadhaton · persistence.
//
// Under hard permadeath the character record is destroyed by death, not by
// closing the tab. So the live character IS persisted, and death simply
// deletes it. What genuinely outlives a character is the Lumbung granary
// (items only) and the Cakra ledger (honour only — it grants no power).

import { SAVE_KEY, SETTINGS_KEY } from './config.js';
import { ensureProgression } from './progression.js';

export const SAVE_VERSION = 1;

function blankSave() {
  return {
    v: SAVE_VERSION,
    character: null,
    stash: [],
    cakra: [],
    encounters: [],
    defeated: [],
    settings: {
      muted: false,
      language: 'id',
      unlockMaxStats: false,
      introSeenVersion: 0,
      difficulty: 'biasa',
      assist: false,
      bestFloor: 0,
      // Text size preference: 1 normal, 1.15 large, 1.3 very large.
      textScale: 1,
    },
  };
}

function safeParse(raw) {
  try {
    const o = JSON.parse(raw);
    if (!o || typeof o !== 'object') return null;
    return o;
  } catch {
    return null;
  }
}

export function load() {
  const base = blankSave();
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (raw) {
      const o = safeParse(raw);
      if (o && o.v === SAVE_VERSION) {
        return {
          v: SAVE_VERSION,
          character: o.character && typeof o.character==='object'
            ? (()=>{const c={...o.character, gender:o.character.gender==='female'?'female':'male'};if(c.level>=15 || c.progression) ensureProgression(c);return c;})() : null,
          stash: Array.isArray(o.stash) ? o.stash : [],
          defeated: Array.isArray(o.defeated) ? [...new Set(o.defeated.filter(id=>typeof id==='string'))] : [],
          encounters: Array.isArray(o.encounters) ? [...new Set(o.encounters.filter(id => typeof id === 'string'))] : [],
          cakra: Array.isArray(o.cakra) ? o.cakra : [],
          settings: { ...base.settings, ...(o.settings || {}) },
        };
      }
    }
  } catch {
    // Private-mode browsers throw on localStorage access. The game must still
    // run; it just cannot remember anything.
  }
  return base;
}

export function save(data) {
  try {
    localStorage.setItem(SAVE_KEY, JSON.stringify({ ...data, v: SAVE_VERSION }));
    return true;
  } catch {
    return false;
  }
}

// Mutates the save in place and persists it.
export function saveUpdate(fn) {
  const d = load();
  fn(d);
  save(d);
  return d;
}

export function saveSettings(patch) {
  try {
    const raw = localStorage.getItem(SETTINGS_KEY);
    const cur = raw ? (safeParse(raw) || {}) : {};
    localStorage.setItem(SETTINGS_KEY, JSON.stringify({ ...cur, ...patch }));
  } catch {
    // ignore
  }
}

// ── death ──────────────────────────────────────────────────────────────────

// Hard permadeath: the character is erased, the granary and the ledger are
// not. This is the one function that decides the whole game's tone.
export function destroyCharacter() {
  return saveUpdate((d) => {
    d.character = null;
  });
}

// Records a finished run on the honour ledger, then erases the character.
export function recordRun(run) {
  return saveUpdate((d) => {
    d.cakra.unshift({
      cls: run.cls, gender:run.gender, level:run.level, dodges:run.dodges,
      name: run.name,
      deepest: run.deepest || 0,
      kills: run.kills || 0,
      bosses: run.bosses || 0,
      gold: run.gold || 0,
      time: run.time || 0,
      cause: run.cause || '', upgrades: run.upgrades || [],
      clean: !!run.clean,
      at: Date.now(),
    });
    d.cakra = d.cakra.slice(0, 40);
    if ((run.deepest || 0) > (d.settings.bestFloor || 0)) {
      d.settings.bestFloor = run.deepest || 0;
    }
    d.character = null;
  });
}

export function resetAll() {
  try {
    localStorage.removeItem(SAVE_KEY);
    localStorage.removeItem(SETTINGS_KEY);
  } catch {
    // ignore
  }
  return blankSave();
}
