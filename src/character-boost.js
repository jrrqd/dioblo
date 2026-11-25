import { COMBAT } from './config.js';
import { CLASSES } from './classes.js';
import { charStats } from './items.js';

// Attributes have no progression cap in the original game. This explicit
// sandbox preset uses the level cap as its attribute target, never Infinity.
export const MAX_ATTRIBUTE = COMBAT.levelCap;
export const MAX_SKILL_RANK = 5;
export function maximizeCharacter(ch) {
  const cls = ch && CLASSES[ch.cls];
  if (!cls) return ch;
  ch.level = COMBAT.levelCap;
  ch.xp = 0;
  ch.stats ||= {};
  for (const id of ['daya', 'vitalitas', 'fokus']) ch.stats[id] = Math.max(ch.stats[id] || 0, MAX_ATTRIBUTE);
  ch.skills ||= {};
  for (const id of [...cls.startSkills, ...cls.skills, cls.passive]) ch.skills[id] = MAX_SKILL_RANK;
  ch.skillPoints = 0;
  ch.maxStatsUnlocked = true;
  const stats = charStats(ch);
  ch.hp = stats.maxHp;
  ch.mana = stats.maxMana;
  return ch;
}
