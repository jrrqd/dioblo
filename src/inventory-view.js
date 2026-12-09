// Values come from the same resolved stat block used by the player. Multipliers
// are displayed as percentage points relative to the class movement baseline.
import { charStats } from './items.js';
import { CLASSES } from './classes.js';

const fields = [
  ['dmgMin','Serangan min.','Min. damage'], ['dmgMax','Serangan maks.','Max. damage'],
  ['dmgPct','Bonus serangan','Damage bonus','%'], ['armor','Zirah','Armor'],
  ['maxHp','Darah maks.','Max. health'], ['maxMana','Roh maks.','Max. spirit'],
  ['critChance','Peluang kritis','Critical chance','%'], ['critDamage','Serangan kritis','Critical damage','%'],
  ['atkSpeed','Kecepatan serang','Attack speed','%',100], ['moveSpeed','Kecepatan gerak','Move speed','%',100],
  ['lifeOnHit','Darah saat mengenai','Health on hit'], ['lifeOnKill','Darah saat mengalahkan','Health on kill'],
  ['poisonFlat','Racun','Poison'], ['burnFlat','Bara','Burn'], ['shockFlat','Kejut','Shock'],
  ['resAll','Tahan semua unsur','All resistance','%'], ['resFire','Tahan api','Fire resist','%'],
  ['resPoison','Tahan racun','Poison resist','%'], ['resShock','Tahan kejut','Shock resist','%'],
  ['manaCost','Hemat Roh','Spirit cost reduction','%'], ['cdr','Pemulihan jurus','Cooldown reduction','%'],
  ['aoePct','Luas serangan','Area of effect','%'], ['radius','Jangkauan','Reach'], ['projAdd','Proyektil','Projectiles'],
  ['xpBonus','Bonus XP','XP bonus','%'], ['goldBonus','Bonus koin','Coin bonus','%'], ['luck','Keberuntungan','Luck','%'],
];

export function equipmentChanges(char, slot, candidate, before, english) {
  const after = charStats({...char, equipped:{...char.equipped,[slot]:candidate}});
  const changes = [];
  for (const [key,id,en,unit='',scale=1] of fields) {
    const unitScale = key==='moveSpeed' ? 100/CLASSES[char.cls].base.speed : scale;
    const value = Math.round(((after[key] || 0) - (before[key] || 0)) * unitScale * 10) / 10;
    if (value) changes.push({label:english?en:id, value, display:(value>0?'+':'-')+Math.abs(value)+unit});
  }
  return changes;
}
